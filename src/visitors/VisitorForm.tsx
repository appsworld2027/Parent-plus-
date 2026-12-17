import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { batchIdForLabel, validRef, checkEnquiryConsent, checkVisitor, loadPublishedCoachName, checkVisitorV4, loadPageBatches, preferredPick, submitVisitor, submitVisitorV4, type PageBatch, type RpcLike, type VisitorKind } from './rules';

// Visitor form on the shared coach page (G9, v4 per QA-DEF-2407). No sign-in. Each batch offers "Ask for a trial" when seats
// are open or "Join the waitlist" when full. With no batches (or if they cannot load) the simple request form stays available.
const fieldId = (label: string) => `visitor-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const Btn = ({ label, text, onPress, disabled, soft }: { label: string; text: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{text}</Text></Pressable>;
// V4+ W3.8 (lane L10, additive, flag personalisedSpace): a consent line is required (10.09) and a batch tapped on the page
// opens the form for that batch (10.10). With the flag off the V4 form is unchanged.
export function VisitorForm({ token, client = supabase as unknown as RpcLike | null, v4plus = personalisedSpaceEnabled({ env: spaceEnv() }), coachName = '', preferredBatch, preferredLabel }:
  { token: string; client?: RpcLike | null; v4plus?: boolean; coachName?: string; preferredBatch?: string; preferredLabel?: string }) {
  const [batches, setBatches] = useState<PageBatch[] | null>(null), [pick, setPick] = useState<{ b: PageBatch; kind: VisitorKind } | null>(null);
  const [child, setChild] = useState(''), [age, setAge] = useState(''), [parent, setParent] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState<string | null>(null), [consent, setConsent] = useState(false), [pubName, setPubName] = useState('');
  const lock = useRef(false), refOk = v4plus ? validRef : undefined;
  useEffect(() => { let alive = true; void loadPageBatches(client, token, refOk).then(r => { if (!alive) return; setBatches(r.batches); if (v4plus) { const p = preferredPick(r.batches, preferredBatch ?? batchIdForLabel(r.batches, preferredLabel)); if (p) setPick(p); } }); return () => { alive = false; }; }, [client, token, v4plus, preferredBatch, preferredLabel]);
  useEffect(() => { if (!v4plus || coachName.trim()) return; let alive = true; void loadPublishedCoachName(client, token, refOk).then(n => { if (alive) setPubName(n); }); return () => { alive = false; }; }, [client, token, v4plus, coachName]);
  const coach = coachName.trim() || pubName;
  async function send() {
    if (busy || lock.current) return;
    const bad = (pick ? checkVisitorV4({ child, age, parent, phone, note }) : checkVisitor({ child, phone, note })) ?? (v4plus ? checkEnquiryConsent(consent, coach) : null); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError('');
    const r = pick ? await submitVisitorV4(client, token, { batch: pick.b.id, kind: pick.kind, child, age, parent, phone, note }, refOk) : await submitVisitor(client, token, { child, phone, note }, refOk);
    if (r.ok) setSent(pick?.kind === 'waitlist' ? `Thank you. ${child.trim()} is on the waitlist for ${pick.b.name}. The coach will contact you on the number you gave if a seat opens.` : 'Thank you. The coach will contact you on the number you gave.');
    else setError(r.reason); lock.current = false; setBusy(false);
  }
  if (sent) return <View style={s.box}><Text accessibilityRole="alert" style={s.bold}>{sent}</Text></View>;
  if (batches === null) return <View style={s.box}><Text style={s.small}>Loading classes…</Text></View>;
  const field = (label: string, value: string, set: (v: string) => void, max: number, placeholder: string, kb?: 'phone-pad' | 'number-pad') =>
    <View style={s.fieldWrap}>{/* V1-04: a visible label above each box, tied to it for screen readers (not only a placeholder). */}
      <Text nativeID={fieldId(label)} style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} aria-labelledby={fieldId(label)} value={value} onChangeText={v => { set([...v].slice(0, max).join('')); setError(''); }} placeholder={placeholder} keyboardType={kb} style={s.input} /></View>;
  const consentLine = `I agree to share these details with ${coach || 'the coach'} only.`;
  const contact = <>{field('Your phone number', phone, setPhone, 20, 'Your phone number', 'phone-pad')}{field('Note for the coach', note, setNote, 200, 'Anything the coach should know (optional)')}
    {v4plus && <Pressable accessibilityRole="checkbox" accessibilityLabel={consentLine} accessibilityState={{ checked: consent }} aria-checked={consent} onPress={() => { setConsent(v => !v); setError(''); }} style={s.check}>
      <Text style={s.box2}>{consent ? '☑' : '☐'}</Text><Text style={s.checkText}>{consentLine}</Text></Pressable>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}</>;
  if (!batches.length) return <View style={s.box}>
    <Text accessibilityRole="header" style={s.bold}>Ask for a trial class</Text>
    <Text style={s.small}>Only the coach sees this. Please do not add emails or links.</Text>
    {field('Child first name', child, setChild, 80, "Child's first name")}{contact}
    <Btn label="Send trial request" text="Send request" disabled={busy} onPress={() => { void send(); }} />
  </View>;
  if (!pick) return <View style={s.box}>
    <Text accessibilityRole="header" style={s.bold}>Classes</Text>
    {batches.map(b => <View key={b.id} style={s.row}>
      <Text style={s.bold}>{b.name}</Text><Text style={s.small}>{b.seats === 'open' ? 'Seats open' : 'Full'}</Text>
      {b.seats === 'open' ? <Btn label={`Ask for a trial in ${b.name}`} text="Ask for a trial" onPress={() => { setPick({ b, kind: 'trial' }); setError(''); }} />
        : <Btn label={`Join the waitlist for ${b.name}`} text="Join the waitlist" soft onPress={() => { setPick({ b, kind: 'waitlist' }); setError(''); }} />}
    </View>)}
  </View>;
  return <View style={s.box}>
    <Text accessibilityRole="header" style={s.bold}>{pick.kind === 'waitlist' ? 'Join the waitlist' : 'Ask for a trial'} · {pick.b.name}</Text>
    <Text style={s.small}>Only the coach sees this. Please do not add emails or links.</Text>
    {field('Child first name', child, setChild, 80, "Child's first name")}{field('Child age', age, setAge, 2, "Child's age (2 to 17)", 'number-pad')}{field('Your first name', parent, setParent, 40, 'Your first name')}{contact}
    <Btn label="Send request" text="Send request" disabled={busy} onPress={() => { void send(); }} />
    <Btn label="Choose another class" text="Choose another class" soft disabled={busy} onPress={() => { setPick(null); setError(''); }} />
  </View>;
}
const s = StyleSheet.create({ fieldWrap: { gap: 3 }, label: { color: c.text, fontSize: 13, fontWeight: '600' }, box: { marginTop: 14, gap: 6 }, bold: { color: c.text, fontWeight: '700', fontSize: 16 }, small: { color: c.muted, fontSize: 13 }, err: { color: '#B3261E' }, row: { marginTop: 8, gap: 4 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' },
  soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }, box2: { color: c.text, fontSize: 20 }, checkText: { color: c.text, flexShrink: 1 } });
