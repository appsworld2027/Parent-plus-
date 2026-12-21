// ONB W3b (A11, R15): Step 3 of 3, "Bring {Academy} to life". Two direct-tap cards (no radio, no Skip, no Finish). Saving either one passes the Home gate:
// a 1 second check pulse (still when the person asked for reduced motion; no confetti), then onDone. Forms reuse the existing save services
// (saveBatch, saveStudent, planWeekdays + saveClass); nothing here talks to the database except through them (injectable for tests).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { Stepper } from '../ui/Stepper';
import { StickyActionBar } from '../ui/StickyActionBar';
import { SmallBackButton } from '../ui/SmallBackButton';
import { FieldError, fieldA11y } from '../ui/FieldError';
import { saveBatch as saveBatchLive, saveStudent as saveStudentLive } from '../roster/service';
import { saveClass as saveClassLive } from '../classes/service';
import { createRepeats, planWeekdays } from '../classes/repeat';
import { whatsappShareLink } from '../outbound/familyWhatsapp';
import type { BatchDraft, StudentDraft } from '../roster/model';
import type { ClassDraft } from '../classes/model';
import { WEEK_ORDER, classPreview, newUuid, dayLabels, inviteMessage, parseStudentNames, previewInitials } from './launchpadModel';

export type LaunchpadKind = 'class' | 'students';
export type LaunchpadServices = {
  saveBatch: (academy: string, d: BatchDraft) => Promise<void>;
  saveStudent: (academy: string, d: StudentDraft) => Promise<void>;
  saveClass: (academy: string, d: ClassDraft, timezone: string) => Promise<unknown>;
  openUrl: (url: string) => Promise<unknown>;
};
const LIVE: LaunchpadServices = { saveBatch: saveBatchLive, saveStudent: saveStudentLive, saveClass: saveClassLive, openUrl: u => Linking.openURL(u) };
export const PULSE_MS = 1000;
const DAY_CHIPS: { day: number; label: string }[] = WEEK_ORDER.map(d => ({ day: d, label: dayLabels([d])[0] }));
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const addMinutes = (t: string, m: number) => { const [h, mm] = t.split(':').map(Number), total = h * 60 + mm + m; return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`; };
const todayIn = (tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** True when the person asked the system for less motion (native setting, or the browser media query on web). */
export function useReducedMotion(override?: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    try { void AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live && v) setOn(true); }).catch(() => undefined); } catch { /* unknown: keep motion on */ }
    const sub = (() => { try { return AccessibilityInfo.addEventListener('reduceMotionChanged', v => { if (live) setOn(!!v); }); } catch { return null; } })();
    if (Platform.OS === 'web' && typeof matchMedia === 'function') { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) setOn(true); } catch { /* ignore */ } }
    return () => { live = false; sub?.remove?.(); };
  }, []);
  return override ?? on;
}

function Pulse({ reduced, label }: { reduced: boolean; label: string }) {
  const scale = useRef(new Animated.Value(reduced ? 1 : 0.6)).current;
  useEffect(() => { if (!reduced) Animated.spring(scale, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 5 }).start(); }, [reduced, scale]);
  return <View style={s.pulseWrap} accessibilityLiveRegion="polite" testID="launchpad-pulse" {...({ dataSet: { reduced: reduced ? 'true' : 'false' } } as object)}>
    <Animated.View style={[s.pulseDot, { transform: [{ scale }] }]}><Text style={s.pulseCheck} accessibilityElementsHidden importantForAccessibility="no">✓</Text></Animated.View>
    <Text style={s.pulseText}>{label}</Text>
  </View>;
}

export function Launchpad({ academyId, academyName, timezone = 'Asia/Kolkata', subject = '', coachName = '', onDone, onBack, reducedMotion, pulseMs = PULSE_MS, services = LIVE, newId = newUuid }: {
  academyId: string; academyName: string; timezone?: string; subject?: string; coachName?: string; onDone: (kind: LaunchpadKind) => void; onBack?: () => void;
  reducedMotion?: boolean; pulseMs?: number; services?: LaunchpadServices; newId?: () => string;
}) {
  const reduced = useReducedMotion(reducedMotion);
  const [view, setView] = useState<'cards' | LaunchpadKind | 'pulse'>('cards');
  const [kind, setKind] = useState<LaunchpadKind>('class');
  const [className, setClassName] = useState(subject.trim() ? `${subject.trim()} class` : '');
  const [days, setDays] = useState<number[]>([1, 3]);
  const [startTime, setStartTime] = useState('16:00');
  const [namesText, setNamesText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(true);
  const ids = useRef<{ batch: string; students: string[] }>({ batch: '', students: [] });
  const doneSteps = useRef<Set<string>>(new Set());
  useEffect(() => { live.current = true; return () => { live.current = false; if (timer.current) clearTimeout(timer.current); }; }, []);

  const preview = classPreview(subject, days);
  const parsed = useMemo(() => parseStudentNames(namesText), [namesText]);
  const classValid = className.trim().length > 0 && className.trim().length <= 100 && days.length > 0 && TIME.test(startTime.trim());
  const studentsValid = parsed.error === null;

  const finish = useCallback((k: LaunchpadKind) => {
    setView('pulse');
    timer.current = setTimeout(() => { if (live.current) onDone(k); }, pulseMs);
  }, [onDone, pulseMs]);
  const step = async (key: string, fn: () => Promise<unknown>) => { if (doneSteps.current.has(key)) return; await fn(); doneSteps.current.add(key); };

  async function saveClass() {
    if (busy || !classValid) return;
    setBusy(true); setError('');
    try {
      ids.current.batch ||= newId();
      const batchId = ids.current.batch, name = className.trim(), start = startTime.trim();
      await step('batch', () => services.saveBatch(academyId, { id: batchId, name, room: '', fee: '' }));
      // The first dated classes are best effort: the class itself is saved, so the gate passes even if a session cannot be scheduled yet.
      try {
        const from = todayIn(timezone);
        const plan = planWeekdays({ batch: batchId, days, from, until: addDays(from, 27), startTime: start, endTime: addMinutes(start, 60), room: '' }, { timezone, existing: [], newId });
        if (plan.ok) await step('sessions', async () => { await createRepeats(academyId, plan.items, timezone, services.saveClass); });
      } catch { /* the class can be scheduled from Classes later */ }
      if (live.current) { setBusy(false); finish('class'); }
    } catch (e) {
      const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
      if (live.current) { setBusy(false); setError(code === '23505' ? 'A class with this name already exists. Choose a different name.' : 'Your class could not be saved. Your entries are still here; try again.'); }
    }
  }
  async function saveStudents() {
    if (busy || !studentsValid) return;
    setBusy(true); setError('');
    try {
      for (let i = 0; i < parsed.names.length; i++) {
        ids.current.students[i] ||= newId();
        const id = ids.current.students[i], name = parsed.names[i];
        await step(`student:${i}:${name}`, () => services.saveStudent(academyId, { id, name, age: '', guardian: '', email: '', phone: '', batches: [] }));
      }
      if (live.current) { setBusy(false); finish('students'); }
    } catch {
      if (live.current) { setBusy(false); setError('Some students could not be saved. Your entries are still here; try again.'); }
    }
  }
  function inviteOnWhatsApp() { const url = whatsappShareLink(inviteMessage(academyName, coachName)); if (url) void services.openUrl(url).catch(() => undefined); }
  const open = (k: LaunchpadKind) => { setKind(k); setError(''); setView(k); };
  const toggleDay = (d: number) => { setError(''); setDays(p => p.includes(d) ? p.filter(x => x !== d) : [...p, d]); };

  if (view === 'pulse') return <SafeAreaView style={s.safe}><View style={s.center}><Pulse reduced={reduced} label={kind === 'class' ? 'Class saved' : 'Students saved'} /></View></SafeAreaView>;

  const inForm = view === 'class' || view === 'students';
  return <SafeAreaView style={s.safe}>
    <View style={s.header} testID="launchpad-header">
      {inForm ? <SmallBackButton label="Back" onPress={() => { if (!busy) { setError(''); setView('cards'); } }} /> : onBack ? <SmallBackButton label="Back" onPress={onBack} /> : <View style={s.backSpace} />}
      <Stepper step={3} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <Text accessibilityRole="header" style={s.title}>{inForm ? (view === 'class' ? 'Create your first class' : 'Add your first students') : `Bring ${academyName} to life`}</Text>
      {!inForm && <>
        <Text style={s.sub}>Pick one to unlock your dashboard.</Text>
        <Pressable testID="launchpad-class" accessibilityRole="button" accessibilityLabel="Create your first class" onPress={() => open('class')} style={({ pressed }) => [s.card, s.cardMain, pressed && s.pressed]}>
          <View style={s.cardTop}><Text style={s.cardTitle}>Create your first class</Text><Text style={s.tag}>Recommended</Text></View>
          <View style={s.previewRow}><Text style={s.previewIcon}>▦</Text><Text testID="launchpad-class-preview" style={s.previewText}>{preview}</Text></View>
        </Pressable>
        <Pressable testID="launchpad-students" accessibilityRole="button" accessibilityLabel="Add your first students" onPress={() => open('students')} style={({ pressed }) => [s.card, pressed && s.pressed]}>
          <View style={s.cardTop}><Text style={s.cardTitle}>Add your first students</Text></View>
          <View style={s.previewRow}>
            <View style={s.avatars}>{previewInitials([]).map((l, i) => <View key={l} style={[s.avatar, i > 0 && { marginLeft: -8 }]}><Text style={s.avatarText}>{l}</Text></View>)}</View>
            <Text style={s.previewText}>Invite parents on WhatsApp</Text>
          </View>
        </Pressable>
        <Text style={s.footer}>Your dashboard unlocks after this step.</Text>
      </>}
      {view === 'class' && <View style={s.form}>
        <Text style={s.label}>Class name</Text>
        <TextInput accessibilityLabel="Class name" value={className} onChangeText={v => { setClassName(v); setError(''); }} placeholder="e.g. Phonetics" editable={!busy} style={s.input} maxLength={100} />
        <Text style={s.label}>Days</Text>
        <View style={s.chips} accessibilityRole="toolbar">{DAY_CHIPS.map(d => { const on = days.includes(d.day); return <Pressable key={d.day} accessibilityRole="button" accessibilityLabel={d.label} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => toggleDay(d.day)} style={[s.chip, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{on ? `✓ ${d.label}` : d.label}</Text></Pressable>; })}</View>
        <Text style={s.label}>Starts at (24-hour)</Text>
        <TextInput accessibilityLabel="Start time" value={startTime} onChangeText={v => { setStartTime(v); setError(''); }} placeholder="16:00" editable={!busy} style={s.input} {...({ inputMode: 'numeric' } as object)} />
        <Text style={s.hint}>{preview}. Classes for the next four weeks are added; you can change them later.</Text>
        <FieldError id="launchpad-error" message={error} announce />
      </View>}
      {view === 'students' && <View style={s.form}>
        <Text style={s.label}>First names, one per line</Text>
        <TextInput accessibilityLabel="Student names, one per line" value={namesText} onChangeText={v => { setNamesText(v); setError(''); }} multiline placeholder={'Aarav\nBela'} editable={!busy} style={[s.input, { minHeight: 110, textAlignVertical: 'top' }]} {...fieldA11y('launchpad-error', error)} />
        <View style={s.avatars} testID="launchpad-avatars">{previewInitials(parsed.names).map((l, i) => <View key={`${l}${i}`} style={[s.avatar, i > 0 && { marginLeft: -8 }]}><Text style={s.avatarText}>{l}</Text></View>)}</View>
        <Pressable accessibilityRole="button" accessibilityLabel="Invite parents on WhatsApp" onPress={inviteOnWhatsApp} style={s.whatsapp}><Text style={s.whatsappText}>Invite parents on WhatsApp</Text></Pressable>
        <Text style={s.hint}>The message names {academyName} and you. It never includes a child's name.</Text>
        <FieldError id="launchpad-error" message={error} announce />
      </View>}
    </ScrollView>
    {view === 'class' && <StickyActionBar valid={classValid} busy={busy} label="Save class" onPress={() => { void saveClass(); }} />}
    {view === 'students' && <StickyActionBar valid={studentsValid} busy={busy} label="Save students" onPress={() => { void saveStudents(); }} />}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { paddingHorizontal: 16, paddingTop: 8, gap: 4, width: '100%', maxWidth: 520, alignSelf: 'center' }, backSpace: { height: 4 },
  page: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 12, flexGrow: 1 },
  title: { color: c.white, fontSize: 24, lineHeight: 29, fontWeight: '800', letterSpacing: -0.5 }, sub: { color: c.muted, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12, minHeight: 88 }, cardMain: { borderColor: c.sky }, pressed: { opacity: 0.8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }, cardTitle: { color: c.white, fontSize: 17, fontWeight: '800', flexShrink: 1 },
  tag: { color: c.black, backgroundColor: c.sky, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 10, fontSize: 11.5, fontWeight: '800', overflow: 'hidden' },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.raised, borderRadius: 12, padding: 10 }, previewIcon: { color: c.sky, fontSize: 16 }, previewText: { color: c.muted, fontSize: 13, flexShrink: 1 },
  avatars: { flexDirection: 'row', alignItems: 'center' }, avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: c.outline, borderWidth: 2, borderColor: c.surface, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: c.white, fontSize: 12, fontWeight: '800' },
  footer: { color: c.muted, fontSize: 12.5, textAlign: 'center', marginTop: 4 },
  form: { gap: 8 }, label: { color: c.muted, fontSize: 12, fontWeight: '700', marginTop: 4 }, hint: { color: c.muted, fontSize: 12, lineHeight: 17 },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 14, color: c.white, backgroundColor: c.raised },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { minHeight: 44, minWidth: 52, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: c.white, borderColor: c.white }, chipText: { color: c.white, fontSize: 13, fontWeight: '700' }, chipTextOn: { color: c.black },
  whatsapp: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }, whatsappText: { color: c.white, fontSize: 13.5, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' }, pulseWrap: { alignItems: 'center', gap: 14 },
  pulseDot: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.mint, alignItems: 'center', justifyContent: 'center' }, pulseCheck: { color: c.black, fontSize: 36, fontWeight: '800' }, pulseText: { color: c.white, fontSize: 16, fontWeight: '700' },
});
