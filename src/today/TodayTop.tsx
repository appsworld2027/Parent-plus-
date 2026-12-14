import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { loadScheduleOverview } from '../classes/service';
import { buildContext, composeFeed, dismissCard, type ApprovedAction, type Behaviour, type CardType, type ContextInput, type OperationalItem, type OperationalKind } from '../experience';
import { TodayFeed, type ArtRenderer } from '../experience/ui';
import { ActivityArt, Avatar, avatarPropFor } from '../identity/avatars';
import { derivePersona, type Persona } from '../persona';
import { loadRoster } from '../roster/service';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import type { WeekWarningCounts } from './myWeek';

// v4 Today top block (prototype V.today): Run one-minute class, Timing clash, Speak feedback. Class names and counts only.
export function OneMinuteCard({ next, onRun }: { next: { id: string; label: string; batchName: string } | null; onRun: (id: string) => void }) {
  if (!next) return null;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{next.batchName} · {next.label}</Text>
    <Text style={s.body}>Attendance, today's topics and a few children, in one flow. Attendance comes first, so notes only go to children who were there.</Text>
    <Pressable accessibilityRole="button" onPress={() => onRun(next.id)} style={s.button}><Text style={s.label}>Run one-minute class</Text></Pressable>
  </View>;
}
export function TimingClashRow({ counts, onOpen }: { counts: WeekWarningCounts; onOpen: () => void }) {
  if (!counts.clash && !counts.travel) return null;
  const title = counts.clash ? 'Timing clash today' : 'Short travel gap today';
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Check My Week`} onPress={onOpen} style={s.row}><Text style={s.title}>{title}</Text><Text style={s.body}>Check My Week</Text></Pressable>;
}
export function SpeakFeedbackCard({ onOpen }: { onOpen: () => void }) {
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>🎙 Speak your feedback</Text>
    <Text style={s.body}>Talk about the class. We split it by child. You approve.</Text>
    <Pressable accessibilityRole="button" onPress={onOpen} style={s.button}><Text style={s.label}>Speak feedback</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  card: { borderRadius: v4.radius.button, padding: 12, marginTop: 8, gap: 6, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  row: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, marginTop: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, body: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  button: { minHeight: v4.size.tap, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised }, label: { color: c.white, fontSize: 13.5, fontWeight: '800' },
});

// ---- Coach Plus V4+ personalised Today (W2.3; MODULE-CONTRACTS modules 16, 17, 19). Mounted only behind the
// personalisedSpace flag (src/space/flag.ts, default off). Flag off: this renders nothing and loads nothing, so the V4 Today
// above is unchanged. A failed load also renders nothing (fail closed); the V4 Today below keeps working.

// 2.03 / 2.06: hero key → the coach's avatar (declared style and pack prop; default neutral); other keys → the pack's activity art.
export function personalArt(persona: Pick<Persona, 'avatar' | 'primary'>, accent: string): ArtRenderer {
  return (key, size) => {
    const [pack, slot] = key.split('/') as [Persona['primary'], string];
    return slot === 'hero'
      ? <Avatar style={persona.avatar.style} prop={avatarPropFor(pack, persona.avatar.prop)} accent={accent} size={size} />
      : <ActivityArt prop={avatarPropFor(pack, undefined)} accent={accent} size={size} />;
  };
}

// Interim loader. TODO(L3 P129, W2.6): replace with loadContextInput from the experience service once it merges (persona
// with declared coach type and look from coach_persona, behaviour and dismissals, page state, holidays, staff count, full
// teaching history for the established lifecycle). Until then: roster + the ±30-day schedule window, persona derived as in W0.
export async function loadPersonalInput({ academy, coachName, now, operational }: {
  academy: { id: string; timezone?: string | null; role?: 'owner' | 'admin' | 'coach' }; coachName: string; now: Date; operational: OperationalItem[];
}): Promise<ContextInput> {
  const [roster, sessions] = await Promise.all([loadRoster(academy.id), loadScheduleOverview(academy.id, now.toISOString())]);
  return {
    coachId: academy.id, now, timezone: academy.timezone || 'Asia/Kolkata', batches: roster.batches, sessions, holidays: [],
    studentCount: roster.students.filter(x => !x.archived_at).length, operational, page: 'none',
    persona: derivePersona({ profileName: coachName, batches: roster.batches, role: academy.role ?? 'owner' }),
    behaviour: { opened: [], dismissed: [], ideas: [] },
  };
}

export type PersonalSpaceTopProps = {
  enabled: boolean; load: () => Promise<ContextInput>; onAction: (a: ApprovedAction) => void; onUrgent: (k: OperationalKind) => void;
  onDismissed?: (type: CardType) => void; reloadKey?: unknown;
};
export function PersonalSpaceTop(props: PersonalSpaceTopProps) {
  return props.enabled ? <PersonalSpaceLive {...props} /> : null;
}
function PersonalSpaceLive({ load, onAction, onUrgent, onDismissed, reloadKey }: PersonalSpaceTopProps) {
  const [input, setInput] = useState<ContextInput | null>(null);
  const [behaviour, setBehaviour] = useState<Behaviour | null>(null);
  useEffect(() => {
    let live = true;
    load().then(i => { if (live) { setInput(i); setBehaviour(i.behaviour); } }, () => { if (live) setInput(null); });
    return () => { live = false; };
  }, [reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!input || !behaviour) return null;
  let feed;
  try { feed = composeFeed(buildContext({ ...input, behaviour })); } catch { return null; }
  // In-session dismissal (3.13). TODO(L3 P129, W2.6): persist through the behaviour store.
  const dismiss = (type: CardType) => {
    setBehaviour(b => (type === 'celebration' ? { ...b!, celebratedAt: input.now.toISOString() } : dismissCard(b!, type, 'not_now', input.now)));
    onDismissed?.(type);
  };
  return <TodayFeed feed={feed} onAction={onAction} onUrgent={onUrgent} onDismiss={dismiss} art={personalArt(input.persona, feed.theme.accent)} />;
}
