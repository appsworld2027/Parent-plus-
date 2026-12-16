// Mount of the V4+ Feedback studio inside the V4 Post update screen (W4 lane L11; P125 approved the one-line insert in
// ObservationsScreen.tsx). Flag off → renders nothing, so the V4 screen is unchanged. Picks the class (active classes only),
// the pack from the class name (curriculum classifier), and that class's eligible children. A studio draft is saved with the
// existing saveObservation(…, 'draft') for one child; approval stays in the V4 flow. Changing class remounts the studio, so a
// prepared draft never moves to another class's child. Approved-plan source (parent-engagement lane, 14.03 and 14.05): the class's
// newest approved session plan (src/observations/approvedPlan.ts) orders the areas and prompts ("From your approved plan") and
// feeds the optional Home practice card, which saves an UNAPPROVED in-app draft for the one chosen child (a normal draft
// observation; the V4 approval flow still decides what a family sees). No plan or a failed lookup: pack areas, no home practice
// card. Family cards (src/learning UI entry): this week's
// updates for the class, and what the chosen child's parent sees (delivered updates only, via the V4 families service).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { classifyExpertise, getPack, loadPack, peekPack, PACKS } from '../curriculum';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { FeedbackStudio } from './FeedbackStudio';
import { ReportPreviewStudio } from './ReportPreviewStudio';
import { eligibleRecipients, type ObservationContext } from './model';
import { saveObservation } from './service';
import { toObservationDraft } from './ui';
import { loadApprovedPlanForBatch } from './approvedPlan';
import type { SessionPlan } from '../teaching';
import { supabase } from '../auth/client';
import { HomePracticeCard, ParentPreviewCard, WeeklyPlanCard } from '../learning/ui';
import type { PreviewItem } from '../learning';
import type { FamilyStatus } from '../roster/families';
import { familiesFailure, loadDeliveredUpdates, loadFamilies } from '../roster/familiesService';

type Kid = { id: string; name: string };
// Monday of this week in the academy's time zone (YYYY-MM-DD).
function mondayOf(now: Date, timeZone: string): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const t = Date.parse(`${day}T00:00:00Z`); const dow = new Date(t).getUTCDay();
  return new Date(t - ((dow + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
}

// What one parent would see: the V4 delivered updates for this child (available to the parent, in the app).
function FamilyPreview({ academyId, child, students }: { academyId: string; child: Kid; students: Kid[] }) {
  const [state, setState] = useState<{ status: FamilyStatus; items: PreviewItem[] } | 'loading' | { error: string }>('loading');
  // P147 (#476): only the latest request for the current child may update the card; a slow reply for an earlier child (or
  // an earlier Try again) is ignored, and nothing is set after unmount.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++latest.current;
    const current = () => mine === latest.current;
    setState('loading');
    try {
      const rows = await loadFamilies(academyId);
      if (!current()) return;
      const status = rows.find(r => r.student_id === child.id)?.status ?? 'not_invited';
      const items: PreviewItem[] = status === 'connected'
        ? (await loadDeliveredUpdates(academyId, child.id)).map(u => ({ childId: child.id, kind: 'feedback', channel: 'in_app', approved: true, text: u.text })) : [];
      if (current()) setState({ status, items });
    } catch (e) { if (current()) setState({ error: familiesFailure(e) }); }
  }, [academyId, child.id]);
  useEffect(() => { void load(); return () => { latest.current++; }; }, [load]);
  if (state === 'loading') return <Text style={s.small}>Loading what this family sees…</Text>;
  if ('error' in state) return <View style={s.wrap}>
    <Text accessibilityRole="alert" style={s.small}>{state.error}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Try again: what this family sees" onPress={() => { void load(); }} style={s.btn}><Text style={s.btnText}>Try again</Text></Pressable>
  </View>;
  return <ParentPreviewCard child={child} items={state.items} status={state.status} students={students} />;
}

type Props = { academy: { id: string; name?: string; timezone: string }; context: ObservationContext; onSaved: () => void };

export function FeedbackStudioMount({ academy, context, onSaved }: Props) {
  const active = context.batches.filter(b => !b.archived_at);
  const [batchId, setBatchId] = useState('');
  const [found, setFound] = useState<{ batch: string; plan: SessionPlan | null } | null>(null);
  const enabled = personalisedSpaceEnabled({ env: spaceEnv(), prefs: null }) && active.length > 0;
  const batch = active.find(b => b.id === batchId) ?? active[0];
  // A later-subject pack loads lazily (Today loads the coach's other subjects after its first paint), and getPack falls back to the
  // general pack until it is in: wait for this batch's own pack instead of showing the wrong one.
  const code = batch ? classifyExpertise(batch.name).code : null;
  const [loadedPack, setLoadedPack] = useState<string | null>(null);
  useEffect(() => {
    if (!code || code in PACKS || peekPack(code)) return; let alive = true;
    void loadPack(code).then(() => { if (alive) setLoadedPack(code); }, () => { if (alive) setLoadedPack(code); });
    return () => { alive = false; };
  }, [code]);
  const packReady = !!code && (code in PACKS || !!peekPack(code) || loadedPack === code);
  const pack = batch && code && packReady ? getPack(code) : null;
  const wantBatch = enabled ? batch?.id : undefined, wantPack = pack?.code;
  // Only the newest lookup for the chosen class may set the plan: a slow reply for an earlier class is ignored.
  useEffect(() => {
    if (!wantBatch || !wantPack) return; let alive = true;
    void loadApprovedPlanForBatch(supabase as unknown as { from: (t: string) => unknown } | null, wantBatch, wantPack).then(plan => { if (alive) setFound({ batch: wantBatch, plan }); }, () => { if (alive) setFound({ batch: wantBatch, plan: null }); });
    return () => { alive = false; };
  }, [wantBatch, wantPack]);
  if (!enabled || !batch || !pack) return null;
  const approvedPlan = found && found.batch === batch.id ? found.plan : null;
  const students = eligibleRecipients(context, batch.id, '', academy.timezone).map(s => ({ id: s.id, name: s.name }));
  const month = new Date().toISOString().slice(0, 7);
  return <View style={s.wrap}>
    {active.length > 1 ? <View style={s.row}>{active.map(b => {
      const on = b.id === batch.id;
      return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Class: ${b.name}`} accessibilityState={{ selected: on }} aria-pressed={on}
        onPress={() => setBatchId(b.id)} style={[s.btn, on && s.on]}><Text style={on ? s.onText : s.btnText}>{b.name}</Text></Pressable>;
    })}</View> : null}
    <FeedbackStudio key={batch.id} pack={pack} approvedPlan={approvedPlan} students={students} roster={context.students.map(x => ({ id: x.id, name: x.name }))} batchId={batch.id} makeId={() => Crypto.randomUUID()}
      onSaveDraft={async d => { await saveObservation(academy.id, d, 'draft'); onSaved(); }}>
      {child => <>
        {approvedPlan ? <HomePracticeCard plan={approvedPlan} pack={pack} student={child}
          onSaveDraft={async item => { await saveObservation(academy.id, toObservationDraft({ id: Crypto.randomUUID(), batch: batch.id, session: '', studentId: item.childId, note: item.text }), 'draft'); onSaved(); }} /> : null}
        <WeeklyPlanCard input={{ weekStart: mondayOf(new Date(), academy.timezone), pack, roadmap: null, newFamilies: false, hasChildren: students.length > 0, roster: context.students.map(x => x.name) }}
          childNames={context.students.map(x => x.name)} />
        <FamilyPreview key={child.id} academyId={academy.id} child={child} students={context.students.map(x => ({ id: x.id, name: x.name }))} />
      </>}
    </FeedbackStudio>
    <ReportPreviewStudio month={month} academy={academy.name ?? 'Your academy'} areas={pack.observationDimensions.slice(0, 2)} known={pack.observationDimensions} timezone={academy.timezone} />
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { minHeight: 44, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.raised, borderWidth: 1, borderColor: c.outline, justifyContent: 'center' },
  on: { backgroundColor: c.sun, borderColor: c.sun }, small: { fontSize: 12.5, lineHeight: 18, color: c.muted }, btnText: { fontSize: 13.5, fontWeight: '800', color: c.text }, onText: { fontSize: 13.5, fontWeight: '800', color: '#102030' },
});
