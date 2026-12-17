// W2.6 wiring (lane L2, after #447): the studios with storage. Containers only: they load and save through lane L3's
// services (src/teaching index) with an injected client and pass plain props to the presentational screens, which hold
// no storage code. Requirements 11.10, 11.11, 12.06, 12.08. Coach-only data; nothing here reaches parents.
import React, { useEffect, useState } from 'react';
import type { Activity, ExpertisePack } from '../curriculum';
import {
  loadIdeaHistory, loadSavedIdeas, loadSessionPlan, reuseSavedPlan, savePlan, saveIdeaState, type IdeaHistory, type IdeaState, type SessionPlan,
} from '../teaching';
import type { EventBus } from '../experience';
import { approveRoadmapPath, shareRoadmapPath } from '../teachingpath/bridge';
import { markShared, parentView, type TeachingPath } from '../teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../teachingpath/store';
import type { MonthRoadmap } from '../teaching';
import { PlanStudio, type PlanStudioProps } from './PlanStudio';
import { reuseTargets } from './studio';
import { RoadmapStudio, type RoadmapStudioProps } from './RoadmapStudio';
import { TryThisScreen, type TryThisScreenProps } from './TryThisScreen';
import { Btn, Card, H3, P, Screen, Small, Alert } from './StudioParts';

type Res = { data: unknown; error: { message?: string } | null };
export type StudioClient = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<Res>; from: (table: string) => unknown };

const plural = (n: number) => `${n} other batch${n === 1 ? '' : 'es'}`;

export function PlanStudioLive({ client, ...props }: Omit<PlanStudioProps, 'onUse' | 'onReuse' | 'saved' | 'message' | 'error' | 'busy'> & { client: StudioClient }) {
  const [saved, setSaved] = useState<SessionPlan | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstSession = props.batches.find(b => b.id === (props.batchId ?? props.batches[0]?.id))?.sessionId;
  useEffect(() => {
    let on = true;
    if (firstSession) void loadSessionPlan(client, firstSession).then(r => {
      if (!on) return;
      if (!r.ok) setMessage('Could not check for a plan already saved for this class.');
      else if (r.saved?.status === 'approved') setMessage(`A plan is already saved for this class (version ${r.saved.version}).`);
    });
    return () => { on = false; };
  }, [client, firstSession]);

  async function use(plan: SessionPlan) {
    if (busy) return;
    setBusy(true); setError('');
    const r = await savePlan(client, plan, 'approved');
    setBusy(false);
    if (r.ok) { setSaved(plan); setMessage(''); } else setError(r.error ?? 'Could not save the plan. Try again.');
  }
  // 11.11: the targets are already safety-checked by the studio (reuseTargets); each lands as a draft for its next class.
  async function reuse(plan: SessionPlan, batchIds: string[]) {
    if (busy || !plan.sessionId) return;
    setBusy(true); setError('');
    const src = await loadSessionPlan(client, plan.sessionId);
    if (!src.ok || src.saved?.status !== 'approved') { setBusy(false); setError('Use this plan first, then reuse it.'); return; }
    // QA-482 HIGH 1: the plan copied is the STORED approved plan, which can differ from the plan on screen. Re-run the safety
    // gate on that exact plan for every target batch; a target it does not fit is never given a draft.
    const stored = src.saved.plan;
    const safe = new Set(reuseTargets(stored, props.pack, props.batches.filter(b => batchIds.includes(b.id))));
    let done = 0, failed = 0, skipped = 0, unsafe = 0;
    for (const id of batchIds) {
      const b = props.batches.find(x => x.id === id);
      if (!safe.has(id)) { unsafe++; continue; }
      if (!b?.sessionId) { skipped++; continue; }
      const r = await reuseSavedPlan(client, src.saved.id, { batchId: b.id, sessionId: b.sessionId, pack: plan.pack });
      if (r.ok) done++; else failed++;
    }
    setBusy(false);
    setMessage(`Saved as a draft for ${plural(done)}.${skipped ? ' Batches without an upcoming class were skipped.' : ''}${unsafe ? ` Not copied to ${plural(unsafe)}: the saved plan does not fit its age group or equipment.` : ''}`);
    if (failed) setError(`${plural(failed)} could not be saved. Try again.`);
  }
  return <PlanStudio {...props} saved={saved} message={message} error={error} busy={busy} onUse={p => { void use(p); }} onReuse={(p, ids) => { void reuse(p, ids); }} />;
}

export function TryThisLive({ client, userId, ...props }: Omit<TryThisScreenProps, 'history' | 'onMark' | 'notice'> & { client: StudioClient; userId: string; onMarked?: (id: string, state: IdeaState) => void }) {
  const [history, setHistory] = useState<IdeaHistory | null>(null);
  const [notice, setNotice] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let on = true;
    void loadIdeaHistory(client, userId).then(r => { if (!on) return; setHistory(r.ok ? r.history : []); setLoadFailed(!r.ok); setNotice(r.ok ? '' : r.error ?? 'Could not load your ideas.'); });
    return () => { on = false; };
  }, [client, userId, attempt]);
  if (!history) return <Screen title="Try this out" onBack={props.onBack}><P muted>Loading your ideas…</P></Screen>;
  const mark = async (id: string, state: IdeaState) => {
    const r = await saveIdeaState(client, id, state, props.date);
    if (r.ok) { setNotice(''); props.onMarked?.(id, state); } else setNotice(r.error);
  };
  // Remount on a fresh load so the screen picks from the history it was given.
  return <>
    <TryThisScreen key={attempt} {...props} history={history} notice={notice} onMark={(id, state) => { void mark(id, state); }} />
    {loadFailed && <Btn kind="secondary" label="Try again" onPress={() => { setHistory(null); setAttempt(a => a + 1); }} />}
  </>;
}

// 12.06 "My ideas": saved ideas newest first, 25 a page. An id no longer in any pack is left out.
export type SavedPage = { ok: boolean; ids: string[]; more: boolean; error?: string };
// `load` replaces the client read when the host already owns storage (the mounted studios' deps).
export function SavedIdeasScreen({ client, userId, packs, onOpen, onBack, load }: { client?: StudioClient; userId?: string; packs: ExpertisePack[]; onOpen?: (idea: Activity) => void; onBack?: () => void; load?: (page: number) => Promise<SavedPage> }) {
  const [ids, setIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let on = true;
    void (load ? load(page).catch((): SavedPage => ({ ok: false, ids: [], more: false, error: 'Could not load your ideas.' })) : loadSavedIdeas(client!, userId!, page)).then(r => {
      if (!on) return;
      if (!r.ok) { setError(r.error ?? 'Could not load your ideas.'); setIds(x => x ?? []); return; }
      setError(''); setIds(x => [...(page ? x ?? [] : []), ...r.ids]); setMore(r.more);
    });
    return () => { on = false; };
  }, [client, userId, page, attempt, load]);
  const byId = new Map(packs.flatMap(p => p.activities.map(a => [a.id, a] as const)));
  const ideas = (ids ?? []).map(id => byId.get(id)).filter((a): a is Activity => !!a);
  return <Screen title="Your saved ideas" onBack={onBack}>
    {!!error && <><Alert>{error}</Alert><Btn kind="secondary" label="Try again" onPress={() => setAttempt(a => a + 1)} /></>}
    {!ids ? <P muted>Loading your ideas…</P> : ideas.length ? ideas.map((a, i) => <Card key={`${a.id}-${i}`}>
      <H3>{a.title}</H3><Small>Saved for your next class · {a.minutes} minutes</Small>
      {onOpen && <Btn kind="quiet" label="Open idea" a11y={`Open ${a.title}`} onPress={() => onOpen(a)} />}
    </Card>) : <Card><P muted>Save ideas you love and find them here.</P></Card>}
    {more && <Btn kind="secondary" label="Show more ideas" onPress={() => setPage(page + 1)} />}
  </Screen>;
}

// 13.08 / 13.10: approving stores a teaching path version on the device (curriculum version kept), shares it with parents
// in the app (approved versions only, never a draft) and emits RoadmapApproved. A failed share keeps the version on the
// device and is retried by approving again. A device read failure blocks approval (nothing is overwritten).
export function RoadmapStudioLive({ client, storage, academy, bus, now = () => new Date(), ...props }: Omit<RoadmapStudioProps, 'onApprove' | 'approvedThemes' | 'approving' | 'error' | 'message'> & {
  client: StudioClient | null; storage: KV; academy: string; bus?: EventBus; now?: () => Date;
}) {
  const [path, setPath] = useState<TeachingPath | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const batchId = props.roadmap.batchId;
  useEffect(() => {
    let on = true;
    void loadPath(storage, academy, batchId).then(p => { if (on) setPath(p); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [storage, academy, batchId]);
  if (failed) return <Screen title="Your next four weeks" onBack={props.onBack}><Alert>Your teaching path could not be loaded, so nothing was changed. Leave this batch and open it again.</Alert></Screen>;
  if (!path) return <Screen title="Your next four weeks" onBack={props.onBack}><P muted>Loading…</P></Screen>;
  async function approve(roadmap: MonthRoadmap) {
    if (busy || !path) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const r = approveRoadmapPath(path, roadmap, props.pack, now());
      await savePathLocal(storage, academy, r.path);
      setPath(r.path);
      bus?.emit(r.event);
      const shared = await shareRoadmapPath(client, r.path);
      if (shared.ok) { const next = markShared(r.path, r.event.pathVersion); await savePathLocal(storage, academy, next); setPath(next); setMessage('Shared with parents of this batch in the app.'); }
      else setError(`Roadmap approved and kept on this device. ${shared.reason} Approve again to retry.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not approve. Try again.'); }
    setBusy(false);
  }
  const themes = parentView(path)?.stages.map(x => x.name) ?? null;
  return <RoadmapStudio {...props} approvedThemes={themes} approving={busy} message={message} error={error} onApprove={r => { void approve(r); }} />;
}
