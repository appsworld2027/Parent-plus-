// W2.4 plan studio: "Your suggested session" (V4+ prototype screens 01, 02, 11). Requirements 1.07, 11.09, 12.07.
// UI state only; the plan comes from the Session Planning Engine through src/space/studio.ts. The host saves the plan
// (lane L3 sessionPlansService, wired after PR #447) and remembers age and equipment (onSafety).
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { packReleaseState, type Activity, type AgeBand, type ExpertisePack, type ReleaseOptions } from '../curriculum';
import { tr, type Language } from '../identity';
import { editStage, type SessionPlan } from '../teaching';
import { AGE_BANDS, ageLabel, packEquipment, PLAN_LENGTHS, reuseTargets, studioPlan, type Safety } from './studio';
import { Alert, Btn, Card, Chip, Chips, Eyebrow, Field, H3, P, Screen, Small, Tag, Title, studioColors } from './StudioParts';
import { Text } from '../ui/Typography';

// VIS-05 #7: the prototype capitalises each "Look for" item ("Water control · Colour blending").
const upFirst = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

// A batch may carry its own age group and equipment (asked once per batch); switching batch uses that batch's own.
export type StudioBatch = { id: string; name: string; when?: string; pack?: ExpertisePack; ageBand?: AgeBand; equipment?: string[]; sessionId?: string };
export type PlanStudioProps = {
  pack: ExpertisePack; batches: StudioBatch[]; batchId?: string; minutes?: number; ageBand?: AgeBand; equipment?: string[];
  // saved: true, or the plan last saved (shown as saved only while the screen still shows that same plan).
  idea?: Activity | null; saved?: boolean | SessionPlan | null; continuity?: string;
  // 11.12: per batch, the engine's "follows" line and the template it suggests next (first suggestion only).
  continuityOf?: Record<string, { note: string; templateId?: string }>; message?: string; error?: string; busy?: boolean;
  // G+5 (C-3): real-family release gate; default leaves behaviour unchanged. language picks the held-state wording.
  release?: ReleaseOptions; language?: Language;
  onUse: (plan: SessionPlan) => void; onSafety?: (s: Safety) => void; onReuse?: (plan: SessionPlan, batchIds: string[]) => void; onBack?: () => void;
};
type Edit = { index: number; title: string };

export function PlanStudio(props: PlanStudioProps) {
  const [batchId, setBatchId] = useState(props.batchId ?? props.batches[0]?.id);
  const [minutes, setMinutes] = useState(props.minutes ?? 60);
  const [another, setAnother] = useState(0);
  const first = props.batches.find(b => b.id === (props.batchId ?? props.batches[0]?.id));
  const [ageBand, setAge] = useState<AgeBand | undefined>(props.ageBand ?? first?.ageBand);
  const [equipment, setEquipment] = useState<string[]>(props.equipment ?? first?.equipment ?? []);
  const [edits, setEdits] = useState<Edit[]>([]);
  const batch = props.batches.find(b => b.id === batchId);
  const pack = batch?.pack ?? props.pack;
  const cont = batchId ? props.continuityOf?.[batchId] : undefined;
  const base = useMemo(() => studioPlan({ pack, minutes, another, ageBand, equipment, idea: props.idea, batchId, sessionId: batch?.sessionId, preferredTemplateId: cont?.templateId }), [pack, minutes, another, ageBand, equipment, props.idea, batchId, batch?.sessionId, cont?.templateId]);
  // Stage edits sit on top of the engine plan; an edit the engine refuses keeps the last good title and shows why.
  let plan = base.plan; const fieldErrors: Record<number, string> = {};
  if (plan) for (const e of edits) { try { plan = editStage(plan, e.index, { title: e.title }); } catch (err) { fieldErrors[e.index] = err instanceof Error ? err.message : 'This title cannot be used.'; } }
  const gated = base.gated;
  const held = packReleaseState(pack, props.release);
  const reset = () => setEdits([]);
  const safety = (next: Safety) => { props.onSafety?.(next); };
  const setTitle = (index: number, title: string) => setEdits([...edits.filter(e => e.index !== index), { index, title }]);
  const shown = (i: number) => edits.find(e => e.index === i)?.title ?? plan?.stages[i].title ?? '';
  const eq = packEquipment(pack);
  const isSaved = props.saved === true || (!!props.saved && typeof props.saved === 'object' && !!plan && JSON.stringify(props.saved) === JSON.stringify(plan));
  const reuse = plan ? reuseTargets(plan, pack, props.batches.filter(b => b.id !== batchId)) : [];
  const eyebrow = [pack.label, batch?.name, batch?.when].filter(Boolean).join(' · ').toUpperCase();

  if (!held.usable) return <Screen title="Your suggested session" onBack={props.onBack}>
    <Card warn><H3>{tr('pack.awaitingSignOff.title', props.language ?? 'en')}</H3><P muted>{tr('pack.awaitingSignOff.body', props.language ?? 'en', { subject: pack.label.toLowerCase() })}</P></Card>
    <Btn label="Waiting for coach review" disabled onPress={() => undefined} />
  </Screen>;

  return <Screen title="Your suggested session" onBack={props.onBack}>
    <Card banner accent={pack.theme.accent}>
      <Eyebrow dark>{eyebrow}</Eyebrow>
      {plan ? <><Title dark>{plan.title}</Title><P dark>{plan.minutes} minutes · {plan.objective}</P></> : <P dark>{minutes} minutes</P>}
    </Card>
    {props.batches.length > 1 && <Chips label="For batch">{props.batches.map(b => <Chip key={b.id} label={b.name} on={b.id === batchId} onPress={() => { setBatchId(b.id); setAge(b.ageBand); setEquipment(b.equipment ?? []); reset(); }} />)}</Chips>}
    <Chips label="Class length">{PLAN_LENGTHS.map(m => <Chip key={m} label={String(m)} a11y={`${m} minutes`} on={m === minutes} onPress={() => { setMinutes(m); reset(); }} />)}</Chips>
    {pack.physical && <Card warn={gated}>
      {gated ? <><H3>Specific exercises after two details</H3>
        <P muted>Add your learners’ age group and the {pack.label.toLowerCase()} equipment you have. Until then this plan uses safe, ground-level activities only.</P></>
        : <><H3>Your group and equipment</H3><P muted>Activities are chosen from the safety rules for this age group and equipment.</P></>}
      <Chips label="Age group">{AGE_BANDS.map(a => <Chip key={a} label={ageLabel(a)} on={a === ageBand} onPress={() => { const next = a === ageBand ? undefined : a; setAge(next); reset(); safety({ ageBand: next, equipment }); }} />)}</Chips>
      <Chips label={`${pack.label} equipment (choose all you have)`}>{eq.map(x => <Chip key={x} label={x} on={equipment.includes(x)} onPress={() => {
        const next = equipment.includes(x) ? equipment.filter(y => y !== x) : [...equipment, x]; setEquipment(next); reset(); safety({ ageBand, equipment: next });
      }} />)}</Chips>
    </Card>}
    {!!base.ideaError && <Alert>{base.ideaError}</Alert>}
    {(props.continuity || (another === 0 && cont?.note)) && <Tag>{props.continuity || cont!.note}</Tag>}
    {!!base.blockedReason && <Card warn><Alert>{base.blockedReason}</Alert></Card>}
    {plan && plan.stages.map((st, i) => <View key={`${plan.templateId}-${i}`} style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {/* VIS-05 #4: the prototype numbers each stage in a circle (decorative: the field's label already says "Stage n"). */}
        <View aria-hidden testID="stage-number" style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: studioColors.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: studioColors.ink, fontWeight: '800', fontSize: 13 }}>{i + 1}</Text>
        </View>
        <View style={{ flex: 1 }}><Field label={`Stage ${i + 1} (editable)`} value={shown(i)} onChange={v => setTitle(i, v)} error={fieldErrors[i]} /></View>
      </View>
      <Small>{st.minutes} min · edit to make it yours</Small>
      {st.steps.filter(x => x.startsWith('Try this: ')).map(x => <P key={x}>{x}</P>)}
    </View>)}
    {plan && <Card>
      <H3>Have these ready</H3><P muted>{plan.materials.length ? plan.materials.join(', ') : 'Nothing special'}</P>
      <H3>Look for</H3><P muted>{plan.observe.map(upFirst).join(' · ')}</P>
    </Card>}
    {pack.physical && <P muted>Confirm abilities and supervision before using this plan.</P>}
    {!!props.message && <P muted>{props.message}</P>}
    {!!props.error && <Alert>{props.error}</Alert>}
    <Btn label={isSaved && base.usable ? 'Saved to your next class ✓' : gated ? 'Add age and equipment to use this plan' : 'Use this plan'} disabled={!base.usable || !plan || !!props.busy} onPress={() => { if (plan && base.usable) props.onUse(plan); }} />
    <Btn label="Another idea" kind="secondary" onPress={() => { setAnother(another + 1); reset(); }} />
    {props.onReuse && base.usable && plan && reuse.length > 0 && <Btn label="Reuse for my other batches" kind="quiet" onPress={() => props.onReuse!(plan!, reuse)} />}
  </Screen>;
}
