import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ProductEvent } from '../analytics';
import type { ClassSession } from '../classes/model';
import { missingAttendance } from '../classes/scheduleView';
import { loadScheduleOverview } from '../classes/service';
import { appRole } from '../auth/role';
import type { MenuRole } from '../ui/menuRows';
import type { Batch } from '../roster/model';
import { behaviourFromPrefs, buildContext, composeFeed, dismissCard, loadFirstTaughtAt, markCelebrated, markSeen, saveDismissal, type ApprovedAction, type Behaviour, type CardType, type ContextInput, type DismissMode, type OperationalKind } from '../experience';
import { TodayFeed, TodayFeedError, TodayFeedLoading, type ArtRenderer } from '../experience/ui';
import { V4_THEME } from '../identity';
import { ActivityArt, Avatar, avatarPropFor } from '../identity/avatars';
import { derivePersona, loadPersona, type Persona, type PersonaClient, type PersonaInput } from '../persona';
import { loadRoster } from '../roster/service';
import { listStaff } from '../staff/roleService';
import { getPack, loadPack } from '../curriculum';
import { nextSession } from '../teaching';
import { ensurePrivatePageDraft, type EnsureDraftOutcome } from '../space';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import type { WeekWarningCounts } from './myWeek';
import { setHomeEditing } from './homeEditing';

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
  /** 1.05: does this owner have admins or coaches? Asked for owners only; any failure means "no" (independent). */
  hasStaff?: (academyId: string) => Promise<boolean>;
  // 3.07: the coach's own page state (shared = published, draft = a private draft exists). A failed read degrades to 'none'.
  page?: (academyId: string) => Promise<'none' | 'draft' | 'shared'>;
  // 3.02: make sure a PRIVATE page draft exists (never published, never overwrites). Runs only for a readable persona, is time-bounded,
  // and any failure leaves Today as it was (degrades alone).
  ensurePageDraft?: (persona: Persona) => Promise<EnsureDraftOutcome>;
};
// P204: User Timing marks so a browser run can split Today into boot, reads and engines (no text, no ids). Never throws.
const mark = (name: string) => { try { performance.mark(name); } catch { /* no User Timing here */ } };
const ENSURE_DRAFT_MS = 4000;
export const DEFAULT_PERSONAL_DEPS: PersonalDeps = { roster: loadRoster, sessions: loadScheduleOverview };
const ROLE: Record<MenuRole, 'owner' | 'admin' | 'coach'> = { Owner: 'owner', Admin: 'admin', Coach: 'coach' };
const EMPTY_BEHAVIOUR: Behaviour = { opened: [], dismissed: [], ideas: [] };
const quiet = async <T,>(fn: (() => Promise<T> | T) | undefined, fallback: T): Promise<T> => { if (!fn) return fallback; try { return await fn(); } catch { return fallback; } };

export async function loadPersonalInput({ academy, coachName, now, heldUpdates, overdueFees }: {
  academy: { id: string; timezone?: string | null; role?: 'owner' | 'admin' | 'coach' }; coachName: string; now: Date; heldUpdates: number; overdueFees: number;
}, deps: PersonalDeps = DEFAULT_PERSONAL_DEPS): Promise<ContextInput> {
  const timezone = academy.timezone || 'Asia/Kolkata';
  const [roster, sessions] = await Promise.all([deps.roster(academy.id), deps.sessions(academy.id, now.toISOString())]);
  mark('v4plus:today-roster-sessions');
  const role = ROLE[appRole(academy)];
  const hasStaff = role === 'owner' ? await quiet<boolean>(deps.hasStaff && (() => deps.hasStaff!(academy.id)), false) : false;
  const base = { profileName: coachName, batches: roster.batches, role, hasStaff };
  const packsFor = (p: Persona) => {
    const upcoming = nextSession(sessions.filter(x => roster.batches.some(b => b.id === x.batch_id && !b.archived_at)), now);
    const needed = [...new Set([p.primary, p.batchExpertise[upcoming?.batch_id ?? ''] ?? p.primary])];
    return { needed, later: [...new Set(p.expertise)].filter(code => !needed.includes(code)) };
  };
  // Start the chunks the derived persona needs now, in parallel with the persona, page and staff reads (loadPack shares one fetch per pack);
  // a stored override that picks another primary just loads that one below.
  void quiet<unknown>(() => Promise.all(packsFor(derivePersona(base)).needed.map(code => loadPack(code))), null);
  // QA #454: class_sessions has no coach column and an academy coach cannot read their batch assignment, so the first
  // class taught would be academy-wide; for an academy coach it is not read (never "established" from colleagues' history).
  const employed = base.role !== 'owner';
  const [stored, firstTaughtAt] = await Promise.all([
    quiet<LoadedPersonaLike | null>(deps.persona && (() => deps.persona!(base)), null),
    employed ? Promise.resolve(null) : quiet<string | null>(deps.firstTaughtAt && (() => deps.firstTaughtAt!(academy.id, now.toISOString())), null),
  ]);
  mark('v4plus:today-persona');
  const page = await quiet<'none' | 'draft' | 'shared'>(deps.page && (() => deps.page!(academy.id)), 'none');
  const extra = await quiet<Partial<Behaviour>>(deps.behaviour && stored ? () => deps.behaviour!(stored.prefs ?? {}, now) : undefined, {});
  // QA #454 (fails open otherwise): when the stored persona could not be read we cannot know whether the first-batch
  // celebration was already shown, so it is not shown (treated as celebrated now). No persona source at all keeps it.
  const unreadable = !!deps.persona && (!stored || !!stored.error);
  if (unreadable) extra.celebratedAt = now.toISOString();
  const persona = stored?.persona ?? derivePersona(base);
  // 16.02 (QA P137 M5): later-subject packs load lazily; load this coach's before the context is built (a failed load falls back inside loadPack).
  // P204 perf: the first paint reads only the primary pack (Try This, roadmap teaser) and the next class's batch pack (its plan title)
  // (src/experience/context.ts). Wait for those; the coach's other subjects load behind the paint (each is a network chunk, ~150 ms
  // round trip on slow 4G, so ten subjects used to hold Today back ~350 ms at 4x CPU). A failed background load falls back inside loadPack.
  await quiet<unknown>(() => Promise.all(packsFor(persona).needed.map(code => loadPack(code))), null);
  void quiet<unknown>(() => Promise.all(packsFor(persona).later.map(code => loadPack(code))), null);
  mark('v4plus:today-packs');
  // 3.02: a private page draft for a coach who has none. Not when the stored persona could not be read (fail closed); a slow or failing
  // stage is abandoned after ENSURE_DRAFT_MS and never delays or breaks Today.
  let draft: EnsureDraftOutcome | null = null;
  if (deps.ensurePageDraft && !unreadable) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    draft = await Promise.race([quiet<EnsureDraftOutcome | null>(() => deps.ensurePageDraft!(persona), null), new Promise<null>(res => { timer = setTimeout(() => res(null), ENSURE_DRAFT_MS); })]);
    clearTimeout(timer);
  }
  return {
    coachId: academy.id, now, timezone, batches: roster.batches, sessions, holidays: [],
    studentCount: roster.students.filter(x => !x.archived_at).length, page: page === 'none' && (draft === 'created' || draft === 'exists') ? 'draft' : page,
    operational: [
      { kind: 'attendance_unmarked', count: missingAttendance(sessions, now.toISOString(), timezone).length },
      { kind: 'update_held', count: heldUpdates }, { kind: 'fee_overdue', count: overdueFees },
    ],
    persona,
    declaredCoachType: stored?.declaredCoachType ?? undefined,
    profileSaved: stored?.prefs?.profileSaved === true,
    firstTaughtAt,
    behaviour: { ...EMPTY_BEHAVIOUR, ...extra, opened: extra.opened ?? [], dismissed: extra.dismissed ?? [], ideas: extra.ideas ?? [] },
  };
}

// QA M1: where choices are stored (L3's experience service once #447 merges). Each returns false or throws on failure;
// the card then stays visible (fail safe). `seen` runs once per successful visit, after the context was read.
export type PersonalPersist = {
  seen?: (now: Date) => Promise<unknown>;
  celebrated?: (now: Date) => Promise<boolean>;
  dismiss?: (type: CardType, now: Date, behaviour: Behaviour, mode?: DismissMode) => Promise<boolean>;
};
// After #447: the real L3 functions behind the injected sources and stores (one client, the signed-in coach).
export function personalDepsFor(client: PersonaClient, userId: string): Pick<PersonalDeps, 'persona' | 'behaviour' | 'firstTaughtAt' | 'page' | 'hasStaff' | 'ensurePageDraft'> {
  let ensured = false; // 3.02: once a draft exists in this session, later loads skip the read
  return {
    ensurePageDraft: async persona => {
      if (ensured) return 'exists';
      const r = await ensurePrivatePageDraft(client, persona, getPack(persona.primary));
      if (r === 'created' || r === 'exists') ensured = true;
      return r;
    },
    hasStaff: async academyId => { const r = await listStaff(client, academyId); return r.ok && r.rows.length > 0; },
    page: async () => {
      const r = await client.rpc('get_my_coach_page') as { data: { status?: unknown } | null; error: unknown };
      const st = r.error || !r.data ? null : r.data.status;
      return st === 'shared' ? 'shared' : st === 'off' ? 'draft' : 'none';
    },
    persona: async base => { const r = await loadPersona(client, userId, base); return { persona: r.persona, declaredCoachType: r.declaredCoachType, prefs: r.prefs, error: r.error }; },
    behaviour: (prefs, now) => behaviourFromPrefs(prefs, now),
    firstTaughtAt: async (academyId, nowIso) => { const r = await loadFirstTaughtAt(client, academyId, new Date(nowIso)); return r.ok ? r.firstTaughtAt : null; },
  };
}
export function personalPersistFor(client: PersonaClient): PersonalPersist {
  return {
    seen: now => markSeen(client, now),
    celebrated: async now => (await markCelebrated(client, now)).ok,
    dismiss: async (type, now, behaviour, mode = 'not_now') => (await saveDismissal(client, behaviour, type, mode, now)).ok,
  };
}
export type PersonalSpaceTopProps = {
  enabled: boolean; load: () => Promise<ContextInput>; onAction: (a: ApprovedAction) => void; onUrgent: (k: OperationalKind) => void;
  onDismissed?: (type: CardType) => void; reloadKey?: unknown; persist?: PersonalPersist;
  // W2.5 "Personalize" (was "Make it yours"): the persona settings screen (L3 PersonaSettings), shown in place of the feed until Back.
  settings?: (onBack: () => void, base: Omit<PersonaInput, 'overrides'>) => React.ReactNode;
  // QA #454 r2: a load (e.g. a persona read) that never resolves shows the error card after this long.
  loadTimeoutMs?: number;
  // FB19 C26: told when the profile editor opens or closes, so the host can hide the rest of Today while it is open.
  onEditingChange?: (editing: boolean) => void;
  // 16.11: product analytics call (closed event list; card type and pack only, never text). Fire and forget: a throw is swallowed.
  track?: (event: ProductEvent, card?: CardType, pack?: string) => void;
};
const LOAD_TIMEOUT_MS = 15_000;
export function PersonalSpaceTop(props: PersonalSpaceTopProps) {
  return props.enabled ? <PersonalSpaceLive {...props} /> : null;
}
const SAVE_FAILED = 'Could not save. The card stays for now.';
function PersonalSpaceLive({ load, onAction, onUrgent, onDismissed, reloadKey, persist, settings, loadTimeoutMs = LOAD_TIMEOUT_MS, track, onEditingChange }: PersonalSpaceTopProps) {
  const [editing, setEditing] = useState(false);
  // FB19 C16: the home date line is for the Home feed only; hide it while the profile screen replaces the feed (and restore on leaving).
  useEffect(() => { setHomeEditing(editing); return () => setHomeEditing(false); }, [editing]);
  const [input, setInput] = useState<ContextInput | null>(null);
  const [behaviour, setBehaviour] = useState<Behaviour | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const showEditor = editing && !!settings && !!input;
  useEffect(() => { onEditingChange?.(showEditor); return () => { if (showEditor) onEditingChange?.(false); }; }, [showEditor]); // eslint-disable-line react-hooks/exhaustive-deps
  // QA #454: one visit = one lifecycle. The last visit is read once (before "seen" is stored) and kept for every reload
  // in this visit; "seen" is stored once; the celebration is stored as shown the first time it appears.
  // QA #454 r2: celebratedAt is kept for the visit too (else the card vanishes on a reload after it was stored as shown);
  // "Got it" in this visit still hides it.
  const visit = useRef<{ lastSeenAt?: string; celebratedAt?: string; gotIt?: string; read: boolean; seen: boolean; celebrated: boolean; opened: boolean; shown: Set<string> }>({ read: false, seen: false, celebrated: false, opened: false, shown: new Set() });
  const emit = (event: ProductEvent, card?: CardType, pack?: string) => { try { track?.(event, card, pack); } catch { /* analytics never blocks Today */ } };
  useEffect(() => {
    let live = true;
    setStatus('loading'); mark('v4plus:today-load-start');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), loadTimeoutMs); });
    Promise.race([load(), timeout]).finally(() => clearTimeout(timer)).then(raw => {
      if (!live) return;
      const v = visit.current;
      if (!v.read) { v.read = true; v.lastSeenAt = raw.behaviour.lastSeenAt; v.celebratedAt = raw.behaviour.celebratedAt; }
      const i: ContextInput = { ...raw, behaviour: { ...raw.behaviour, lastSeenAt: v.lastSeenAt, celebratedAt: v.gotIt ?? v.celebratedAt } };
      mark('v4plus:today-data-ready');
      setInput(i); setBehaviour(i.behaviour); setStatus('ready');
      if (!v.opened) { v.opened = true; emit('today_opened'); }
      if (!v.seen && persist?.seen) { v.seen = true; persist.seen(i.now).catch(() => {}); }
      if (!v.celebrated) {
        try {
          const f = composeFeed(buildContext(i));
          if (f.sections.some(c => c.type === 'celebration')) {
            // 3.01: the first-batch celebration is stored as shown once; first_batch_saved is reported with it (once per visit, no text).
            v.celebrated = true; emit('first_batch_saved', undefined, f.primary);
            if (persist?.celebrated) Promise.resolve(persist.celebrated(i.now)).catch(() => false);
          }
        } catch { /* the feed error card shows below */ }
      }
    }, () => { if (live) { setInput(null); setStatus('error'); } });
    return () => { live = false; };
  }, [reloadKey, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const retry = () => setAttempt(n => n + 1);
  // P204 perf: compose once per (input, behaviour); a note, a retry banner or any other state change must not re-run the engines.
  const composed = useMemo(() => {
    if (!input || !behaviour) return null;
    try { return composeFeed(buildContext({ ...input, behaviour })); } catch { return 'error' as const; }
  }, [input, behaviour]);
  if (editing && settings && input) {
    const role = input.persona.coachType === 'academy_employed' ? 'coach' : 'owner';
    return <>{settings(() => { setEditing(false); retry(); }, { profileName: input.persona.displayName, batches: input.batches, role, hasStaff: input.persona.coachType === 'academy_owner' })}</>;
  }
  // QA M2: loading shows skeleton cards; a failed load shows one error card with "Try again" (the V4 Today below still works).
  if (status === 'loading') return <TodayFeedLoading theme={V4_THEME} />;
  if (status === 'error' || !input || !behaviour || !composed || composed === 'error') return <TodayFeedError theme={V4_THEME} onRetry={retry} />;
  const feed = composed;
  // Each card type is reported as shown once per visit (a reload or a re-render never repeats it).
  for (const c of feed.sections) if (!visit.current.shown.has(c.type)) { visit.current.shown.add(c.type); emit('card_shown', c.type, feed.primary); }
  const store = async (type: CardType, mode: DismissMode): Promise<boolean> => {
    try { return type === 'celebration' ? (persist?.celebrated ? await persist.celebrated(input.now) : true) : (persist?.dismiss ? await persist.dismiss(type, input.now, behaviour!, mode) : true); }
    catch { return false; }
  };
  const dismiss = async (type: CardType, mode: DismissMode = 'not_now') => {
    if (!(await store(type, mode))) { setNote(SAVE_FAILED); return; }
    setNote(null);
    if (type === 'celebration') visit.current.gotIt = input.now.toISOString();
    setBehaviour(b => (type === 'celebration' ? { ...b!, celebratedAt: input.now.toISOString() } : dismissCard(b!, type, mode, input.now)));
    emit('card_dismissed', type, feed.primary);
    onDismissed?.(type);
  };
  return <View>
    {note ? <Text accessibilityRole="alert" style={s.body}>{note}</Text> : null}
    <TodayFeed feed={feed} onAction={onAction} onUrgent={onUrgent} onRetry={retry} onDismiss={t => { void dismiss(t); }} onFewer={t => { void dismiss(t, 'fewer'); }} onOpenCard={t => emit('card_opened', t, feed.primary)} art={personalArt(input.persona, feed.theme.accent)}
      onMakeItYours={settings ? () => setEditing(true) : undefined} profileSaved={input.profileSaved === true} />
  </View>;
}
