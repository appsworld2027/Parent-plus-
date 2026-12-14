import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ClassSession } from '../classes/model';
import { missingAttendance } from '../classes/scheduleView';
import { loadScheduleOverview } from '../classes/service';
import { appRole } from '../auth/role';
import type { MenuRole } from '../ui/menuRows';
import type { Batch } from '../roster/model';
import { behaviourFromPrefs, buildContext, composeFeed, dismissCard, loadFirstTaughtAt, markCelebrated, markSeen, saveDismissal, type ApprovedAction, type Behaviour, type CardType, type ContextInput, type OperationalKind } from '../experience';
import { TodayFeed, TodayFeedError, TodayFeedLoading, type ArtRenderer } from '../experience/ui';
import { V4_THEME } from '../identity';
import { ActivityArt, Avatar, avatarPropFor } from '../identity/avatars';
import { getPack } from '../curriculum';
import { buildRoadmap } from '../teaching';
import { derivePersona, loadPersona, type Persona, type PersonaClient, type PersonaInput } from '../persona';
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

// Loader for the personalised Today (W2.3; QA M1, M3). Every source is injected so it can be tested and swapped:
// roster and schedule are required (a failure fails the load, and the caller shows the error card); the stored persona
// (L3 loadPersona), behaviour from prefs (celebrated, last seen, dismissals) and the first class taught are optional and
// each degrades alone. Role follows appRole (missing or unknown → Coach), so the two can never disagree.
export type LoadedPersonaLike = { persona: Persona | null; declaredCoachType: unknown; prefs: Record<string, unknown>; error?: string };
export type PersonalDeps = {
  roster: (academyId: string) => Promise<{ batches: Batch[]; students: { archived_at: string | null }[] }>;
  sessions: (academyId: string, nowIso: string) => Promise<ClassSession[]>;
  persona?: (base: Omit<PersonaInput, 'overrides'>) => Promise<LoadedPersonaLike>;
  behaviour?: (prefs: Record<string, unknown>, now: Date) => Partial<Behaviour>;
  firstTaughtAt?: (academyId: string, nowIso: string) => Promise<string | null>;
};
export const DEFAULT_PERSONAL_DEPS: PersonalDeps = { roster: loadRoster, sessions: loadScheduleOverview };
const ROLE: Record<MenuRole, 'owner' | 'admin' | 'coach'> = { Owner: 'owner', Admin: 'admin', Coach: 'coach' };
const EMPTY_BEHAVIOUR: Behaviour = { opened: [], dismissed: [], ideas: [] };
const quiet = async <T,>(fn: (() => Promise<T> | T) | undefined, fallback: T): Promise<T> => { if (!fn) return fallback; try { return await fn(); } catch { return fallback; } };

export async function loadPersonalInput({ academy, coachName, now, heldUpdates, overdueFees }: {
  academy: { id: string; timezone?: string | null; role?: 'owner' | 'admin' | 'coach' }; coachName: string; now: Date; heldUpdates: number; overdueFees: number;
}, deps: PersonalDeps = DEFAULT_PERSONAL_DEPS): Promise<ContextInput> {
  const timezone = academy.timezone || 'Asia/Kolkata';
  const [roster, sessions] = await Promise.all([deps.roster(academy.id), deps.sessions(academy.id, now.toISOString())]);
  const base = { profileName: coachName, batches: roster.batches, role: ROLE[appRole(academy)] };
  // QA #454: class_sessions has no coach column and an academy coach cannot read their batch assignment, so the first
  // class taught would be academy-wide; for an academy coach it is not read (never "established" from colleagues' history).
  const employed = base.role !== 'owner';
  const [stored, firstTaughtAt] = await Promise.all([
    quiet<LoadedPersonaLike | null>(deps.persona && (() => deps.persona!(base)), null),
    employed ? Promise.resolve(null) : quiet<string | null>(deps.firstTaughtAt && (() => deps.firstTaughtAt!(academy.id, now.toISOString())), null),
  ]);
  const extra = await quiet<Partial<Behaviour>>(deps.behaviour && stored ? () => deps.behaviour!(stored.prefs ?? {}, now) : undefined, {});
  // QA #454 (fails open otherwise): when the stored persona could not be read we cannot know whether the first-batch
  // celebration was already shown, so it is not shown (treated as celebrated now). No persona source at all keeps it.
  const unreadable = !!deps.persona && (!stored || !!stored.error);
  if (unreadable) extra.celebratedAt = now.toISOString();
  return {
    coachId: academy.id, now, timezone, batches: roster.batches, sessions, holidays: [],
    studentCount: roster.students.filter(x => !x.archived_at).length, page: 'none',
    operational: [
      { kind: 'attendance_unmarked', count: missingAttendance(sessions, now.toISOString(), timezone).length },
      { kind: 'update_held', count: heldUpdates }, { kind: 'fee_overdue', count: overdueFees },
    ],
    persona: stored?.persona ?? derivePersona(base),
    declaredCoachType: stored?.declaredCoachType ?? undefined,
    firstTaughtAt,
    behaviour: { ...EMPTY_BEHAVIOUR, ...extra, opened: extra.opened ?? [], dismissed: extra.dismissed ?? [], ideas: extra.ideas ?? [] },
  };
}

// QA M1: where choices are stored (L3's experience service once #447 merges). Each returns false or throws on failure;
// the card then stays visible (fail safe). `seen` runs once per successful visit, after the context was read.
export type PersonalPersist = {
  seen?: (now: Date) => Promise<unknown>;
  celebrated?: (now: Date) => Promise<boolean>;
  dismiss?: (type: CardType, now: Date, behaviour: Behaviour) => Promise<boolean>;
};
// After #447: the real L3 functions behind the injected sources and stores (one client, the signed-in coach).
export function personalDepsFor(client: PersonaClient, userId: string): Pick<PersonalDeps, 'persona' | 'behaviour' | 'firstTaughtAt'> {
  return {
    persona: async base => { const r = await loadPersona(client, userId, base); return { persona: r.persona, declaredCoachType: r.declaredCoachType, prefs: r.prefs, error: r.error }; },
    behaviour: (prefs, now) => behaviourFromPrefs(prefs, now),
    firstTaughtAt: async (academyId, nowIso) => { const r = await loadFirstTaughtAt(client, academyId, new Date(nowIso)); return r.ok ? r.firstTaughtAt : null; },
  };
}
export function personalPersistFor(client: PersonaClient): PersonalPersist {
  return {
    seen: now => markSeen(client, now),
    celebrated: async now => (await markCelebrated(client, now)).ok,
    dismiss: async (type, now, behaviour) => (await saveDismissal(client, behaviour, type, 'not_now', now)).ok,
  };
}
export type PersonalSpaceTopProps = {
  enabled: boolean; load: () => Promise<ContextInput>; onAction: (a: ApprovedAction) => void; onUrgent: (k: OperationalKind) => void;
  onDismissed?: (type: CardType) => void; reloadKey?: unknown; persist?: PersonalPersist;
  // W2.5 "Make it yours": the persona settings screen (L3 PersonaSettings), shown in place of the feed until Back.
  settings?: (onBack: () => void, base: Omit<PersonaInput, 'overrides'>) => React.ReactNode;
  // QA #454 r2: a load (e.g. a persona read) that never resolves shows the error card after this long.
  loadTimeoutMs?: number;
  // D2: L2's studios (src/space/ui.ts), passed in by the app (V4 files import only public module entries). A studio
  // action opens its studio in place; Back returns to Today. Without studios the action goes to onAction as before.
  studios?: PersonalStudios;
};
// Typed loosely on purpose: TodayTop may not import src/space (boundary rule); App.tsx passes the real components.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PersonalStudios = { PlanStudio: React.ComponentType<any>; TryThisScreen: React.ComponentType<any>; RoadmapStudio: React.ComponentType<any>; InsightsScreen: React.ComponentType<any> };
type StudioAction = Extract<ApprovedAction, { type: 'open:plan' | 'open:tryThis' | 'open:roadmap' | 'open:insights' }>;
const isStudioAction = (a: ApprovedAction): a is StudioAction => a.type === 'open:plan' || a.type === 'open:tryThis' || a.type === 'open:roadmap' || a.type === 'open:insights';

// D2: one studio, built from the same context as Today (pack per batch, batch safety, idea history, glance). null = nothing
// to open (e.g. no glance yet), so the caller falls back to onAction.
function studioFor(a: StudioAction, input: ContextInput, studios: PersonalStudios, onBack: () => void, open: (a: StudioAction) => void): React.ReactNode | null {
  const ctx = buildContext(input);
  const active = input.batches.filter(b => !b.archived_at);
  const packOf = (batchId: string) => getPack(input.persona.batchExpertise[batchId] ?? input.persona.primary);
  const safety = (id: string) => input.batchSafety?.[id] ?? {};
  if (a.type === 'open:plan') {
    const s = input.sessions.find(x => x.id === a.sessionId);
    const batchId = s?.batch_id ?? ctx.nextSession?.batchId ?? active[0]?.id;
    if (!batchId) return null;
    const minutes = s ? Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000) : ctx.nextSession?.minutes;
    return <studios.PlanStudio pack={packOf(batchId)} batchId={batchId} minutes={minutes} {...safety(batchId)}
      batches={active.map(b => ({ id: b.id, name: b.name, pack: packOf(b.id), ...safety(b.id) }))} onUse={onBack} onBack={onBack} />;
  }
  if (a.type === 'open:tryThis') {
    // TODO(L3 saved items, W2.6): persist marks; in-session until then.
    return <studios.TryThisScreen pack={getPack(input.persona.primary)} coachId={input.coachId} date={ctx.today} history={input.behaviour.ideas}
      onMark={() => {}} onAddToNextClass={onBack} onBack={onBack} />;
  }
  if (a.type === 'open:roadmap') {
    const batch = active.find(b => b.id === a.batchId);
    if (!batch) return null;
    const roadmap = buildRoadmap({ pack: packOf(batch.id), batchId: batch.id, sessions: input.sessions, now: input.now, timezone: input.timezone, ageBand: safety(batch.id).ageBand });
    return <studios.RoadmapStudio pack={packOf(batch.id)} roadmap={roadmap} batchName={batch.name} {...safety(batch.id)}
      onApprove={onBack} onOpenPlan={() => { const next = ctx.nextSession?.batchId === batch.id ? ctx.nextSession : null; if (next) open({ type: 'open:plan', sessionId: next.sessionId }); else onBack(); }} onBack={onBack} />;
  }
  return ctx.glance ? <studios.InsightsScreen glance={ctx.glance} onBack={onBack} /> : null;
}
const LOAD_TIMEOUT_MS = 15_000;
export function PersonalSpaceTop(props: PersonalSpaceTopProps) {
  return props.enabled ? <PersonalSpaceLive {...props} /> : null;
}
const SAVE_FAILED = 'Could not save. The card stays for now.';
function PersonalSpaceLive({ load, onAction, onUrgent, onDismissed, reloadKey, persist, settings, loadTimeoutMs = LOAD_TIMEOUT_MS, studios }: PersonalSpaceTopProps) {
  const [studio, setStudio] = useState<StudioAction | null>(null);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState<ContextInput | null>(null);
  const [behaviour, setBehaviour] = useState<Behaviour | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  // QA #454: one visit = one lifecycle. The last visit is read once (before "seen" is stored) and kept for every reload
  // in this visit; "seen" is stored once; the celebration is stored as shown the first time it appears.
  // QA #454 r2: celebratedAt is kept for the visit too (else the card vanishes on a reload after it was stored as shown);
  // "Got it" in this visit still hides it.
  const visit = useRef<{ lastSeenAt?: string; celebratedAt?: string; gotIt?: string; read: boolean; seen: boolean; celebrated: boolean }>({ read: false, seen: false, celebrated: false });
  useEffect(() => {
    let live = true;
    setStatus('loading');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), loadTimeoutMs); });
    Promise.race([load(), timeout]).finally(() => clearTimeout(timer)).then(raw => {
      if (!live) return;
      const v = visit.current;
      if (!v.read) { v.read = true; v.lastSeenAt = raw.behaviour.lastSeenAt; v.celebratedAt = raw.behaviour.celebratedAt; }
      const i: ContextInput = { ...raw, behaviour: { ...raw.behaviour, lastSeenAt: v.lastSeenAt, celebratedAt: v.gotIt ?? v.celebratedAt } };
      setInput(i); setBehaviour(i.behaviour); setStatus('ready');
      if (!v.seen && persist?.seen) { v.seen = true; persist.seen(i.now).catch(() => {}); }
      if (!v.celebrated && persist?.celebrated) {
        try {
          if (composeFeed(buildContext(i)).sections.some(c => c.type === 'celebration')) { v.celebrated = true; persist.celebrated(i.now).catch(() => false); }
        } catch { /* the feed error card shows below */ }
      }
    }, () => { if (live) { setInput(null); setStatus('error'); } });
    return () => { live = false; };
  }, [reloadKey, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const retry = () => setAttempt(n => n + 1);
  if (studio && studios && input && behaviour) {
    let view: React.ReactNode | null = null;
    try { view = studioFor(studio, { ...input, behaviour }, studios, () => setStudio(null), setStudio); } catch { view = null; }
    if (view) return <>{view}</>;
  }
  if (editing && settings && input) {
    const role = input.persona.coachType === 'academy_employed' ? 'coach' : 'owner';
    return <>{settings(() => { setEditing(false); retry(); }, { profileName: input.persona.displayName, batches: input.batches, role, hasStaff: input.persona.coachType === 'academy_owner' })}</>;
  }
  // QA M2: loading shows skeleton cards; a failed load shows one error card with "Try again" (the V4 Today below still works).
  if (status === 'loading') return <TodayFeedLoading theme={V4_THEME} />;
  if (status === 'error' || !input || !behaviour) return <TodayFeedError theme={V4_THEME} onRetry={retry} />;
  let feed;
  try { feed = composeFeed(buildContext({ ...input, behaviour })); } catch { return <TodayFeedError theme={V4_THEME} onRetry={retry} />; }
  const store = async (type: CardType): Promise<boolean> => {
    try { return type === 'celebration' ? (persist?.celebrated ? await persist.celebrated(input.now) : true) : (persist?.dismiss ? await persist.dismiss(type, input.now, behaviour!) : true); }
    catch { return false; }
  };
  const dismiss = async (type: CardType) => {
    if (!(await store(type))) { setNote(SAVE_FAILED); return; }
    setNote(null);
    if (type === 'celebration') visit.current.gotIt = input.now.toISOString();
    setBehaviour(b => (type === 'celebration' ? { ...b!, celebratedAt: input.now.toISOString() } : dismissCard(b!, type, 'not_now', input.now)));
    onDismissed?.(type);
  };
  return <View>
    {note ? <Text accessibilityRole="alert" style={s.body}>{note}</Text> : null}
    <TodayFeed feed={feed} onAction={a => {
      if (studios && isStudioAction(a)) {
        let ok = false;
        try { ok = studioFor(a, { ...input, behaviour }, studios, () => {}, () => {}) !== null; } catch { ok = false; }
        if (ok) { setStudio(a); return; }
      }
      onAction(a);
    }} onUrgent={onUrgent} onRetry={retry} onDismiss={t => { void dismiss(t); }} art={personalArt(input.persona, feed.theme.accent)}
      onMakeItYours={settings ? () => setEditing(true) : undefined} />
  </View>;
}
