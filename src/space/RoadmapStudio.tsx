// W2.4 roadmap studio: "Your next four weeks" (V4+ prototype roadmap screen). Requirements 13.05, 13.07; approval (13.08)
// and the parent summary (13.10) come from the host through src/teachingpath/bridge.ts. UI state only.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { AgeBand, ExpertisePack, Level } from '../curriculum';
import { editRoadmap, type MonthRoadmap, type RoadmapEdit, type SessionPlan } from '../teaching';
import { AGE_BANDS, ageLabel, holidayName, roadmapRowPlan, roadmapSessionCount, withoutHolidays, type HolidayDay } from './studio';
import { Alert, Btn, Card, Chip, Chips, Eyebrow, Field, H3, P, Screen, Small, Tag, Title } from './StudioParts';

export type RoadmapStudioProps = {
  pack: ExpertisePack; roadmap: MonthRoadmap; batchName: string; ageBand?: AgeBand; equipment?: string[];
  approvedThemes?: string[] | null; approving?: boolean; error?: string; message?: string;
  // The host blocks approval (for example while some rows are unsafe for the group, P144 #487); the reason is shown and linked.
  approveDisabled?: boolean; approveDisabledReason?: string;
  // VIS-07: the coach's own holidays; fixed-date national holidays are always skipped too. Skipped rows are struck through.
  holidays?: HolidayDay[];
  // 13.09: shown when the coach has taught classes of the last four weeks; continues the next roadmap from them.
  onContinue?: () => void; continuedNote?: string;
  // "Adapt for age and level" (prototype roadmap screen): the host rebuilds the roadmap for the group chosen; level is the one chosen.
  level?: Level; adaptOpen?: boolean; onAdapt?: (a: { ageBand?: AgeBand; level?: Level }) => void;
  onApprove: (roadmap: MonthRoadmap) => void; onOpenPlan: (plan: SessionPlan) => void; onBack?: () => void;
};
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];
export const UNSAFE_PLAN = 'This class plan does not fit your group’s age or equipment. Open the plan studio to add them, or choose another theme for this week.';
// 13.06: the pack has no roadmap made for this age group (never another age's roadmap).
export const NO_ROADMAP_FOR_AGE = 'There is no roadmap for this age group yet. Plan classes one at a time in the plan studio.';
export const UNSAFE_ROW = 'Not for this group’s age or equipment yet. Add them in the plan studio, or choose another theme for this week.';
export const REMOVED_PLAN = 'This class plan is no longer in your curriculum. Choose the suggested theme for this week or another theme, then open it again.';

export function RoadmapStudio(props: RoadmapStudioProps) {
  const [roadmap, setRoadmap] = useState(props.roadmap);
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [adapting, setAdapting] = useState(!!props.adaptOpen);
  const [notice, setNotice] = useState<{ sessionId: string; text: string } | null>(null);
  const variant = props.pack.roadmaps.find(r => r.id === roadmap.variantId);
  const apply = (edit: RoadmapEdit) => { setRoadmap(editRoadmap(roadmap, edit, props.pack)); setTyped({}); setErrors({}); setNotice(null); };
  const rename = (week: number, theme: string) => {
    setTyped({ ...typed, [week]: theme });
    try { setRoadmap(editRoadmap(roadmap, { kind: 'rename', week, theme }, props.pack)); const { [week]: _gone, ...rest } = errors; setErrors(rest); }
    catch (e) { setErrors({ ...errors, [week]: e instanceof Error ? e.message : 'This theme cannot be used.' }); }
  };
  const open = (sessionId: string) => {
    const r = roadmapRowPlan(roadmap, sessionId, props.pack, { ageBand: props.ageBand, equipment: props.equipment });
    if (r.kind === 'plan') { setNotice(null); props.onOpenPlan(r.plan); } else setNotice({ sessionId, text: r.kind === 'unsafe' ? UNSAFE_PLAN : REMOVED_PLAN });
  };
  // VIS-07: a class on a holiday is struck through and skipped: no plan button, not counted, not approved.
  const holiday = (date: string) => holidayName(date, props.holidays);
  const classes = withoutHolidays(roadmap, props.holidays);
  // Physical rows whose plan does not fit the group are greyed with the reason before any tap (QA-452).
  const unsafe = new Set(classes.weeks.flatMap(w => w.sessions).filter(x => roadmapRowPlan(roadmap, x.sessionId, props.pack, { ageBand: props.ageBand, equipment: props.equipment }).kind === 'unsafe').map(x => x.sessionId));
  const themes = roadmap.weeks.map(w => w.theme);
  const approved = props.approvedThemes ?? null;
  const same = !!approved && approved.length === themes.length && approved.every((t, i) => t === themes[i]);
  const empty = !roadmap.weeks.length;
  const blocked = Object.keys(errors).length > 0 || !!props.approving || !!props.approveDisabled || empty;
  const last = roadmap.weeks.length - 1;

  return <Screen title="Your next four weeks" onBack={props.onBack}>
    <Card banner accent={props.pack.theme.accent}>
      <Title dark>{roadmap.title}</Title>
      <P dark>{roadmapSessionCount(classes)} suggested sessions for {props.pack.label} · {props.batchName}</P>
    </Card>
    {empty && <Card warn><P>{roadmap.unavailable === 'age' ? NO_ROADMAP_FOR_AGE : 'There is no roadmap for this batch yet.'}</P></Card>}
    {roadmap.weeks.map((w, i) => {
      const suggested = variant?.weeks[Math.min(i, (variant?.weeks.length ?? 1) - 1)];
      return <Card key={i}>
        <Eyebrow>WEEK {i + 1}{i === 0 && w.sessions.length ? ' · YOUR NEXT CLASS' : ''}</Eyebrow>
        <Field label={`Week ${i + 1} theme`} value={typed[i] ?? w.theme} onChange={v => rename(i, v)} error={errors[i]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="↑" a11y={`Move week ${i + 1} up`} disabled={i === 0} onPress={() => apply({ kind: 'reorder', from: i, to: i - 1 })} />
          <Chip label="↓" a11y={`Move week ${i + 1} down`} disabled={i === last} onPress={() => apply({ kind: 'reorder', from: i, to: i + 1 })} />
        </View>
        {suggested && (typed[i] ?? w.theme) !== suggested.theme && <Btn kind="quiet" label={`Use the suggested theme for week ${i + 1}`} onPress={() => apply({ kind: 'replace', week: i, withWeek: Math.min(i, variant!.weeks.length - 1) })} />}
        {w.sessions.length ? w.sessions.map(x => holiday(x.date) ? <View key={x.sessionId} accessible accessibilityLabel={`${x.label}, ${holiday(x.date)}, skipped`}>
          <Small><Small struck>{x.label}</Small> ({holiday(x.date)}, skipped)</Small>
        </View> : <View key={x.sessionId}>
          <Small>{x.label}</Small>
          <Btn kind="quiet" label="Open session plan" a11y={`Open session plan for ${x.label}`} disabled={unsafe.has(x.sessionId)} describedBy={unsafe.has(x.sessionId) ? `unsafe-${x.sessionId}` : undefined} onPress={() => open(x.sessionId)} />
          {unsafe.has(x.sessionId) && <P muted id={`unsafe-${x.sessionId}`}>{UNSAFE_ROW}</P>}
          {notice?.sessionId === x.sessionId && <Alert>{notice.text}</Alert>}
        </View>) : <P muted>No class this week</P>}
      </Card>;
    })}
    {!!props.continuedNote && <Tag>{props.continuedNote}</Tag>}
    <P muted>A proposed {props.pack.label.toLowerCase()} roadmap, not an assessment of student abilities.</P>
    {approved && !same && <Card warn><H3>Changed since you approved it</H3><P muted>Parents still see the approved themes below until you approve again.</P></Card>}
    {!!props.onAdapt && <Btn kind="secondary" label="Adapt for age and level" onPress={() => setAdapting(!adapting)} />}
    {!!props.onAdapt && adapting && <Card>
      <Chips label="Age group">{AGE_BANDS.map(a => <Chip key={a} label={ageLabel(a)} on={a === props.ageBand} onPress={() => props.onAdapt!({ ageBand: a === props.ageBand ? undefined : a, level: props.level })} />)}</Chips>
      <Chips label="Level">{LEVELS.map(l => <Chip key={l} label={l[0].toUpperCase() + l.slice(1)} on={l === props.level} onPress={() => props.onAdapt!({ ageBand: props.ageBand, level: l === props.level ? undefined : l })} />)}</Chips>
    </Card>}
    {!!props.onContinue && <Btn kind="secondary" label="Continue from my last four weeks" onPress={props.onContinue} />}
    {!!props.message && <P muted>{props.message}</P>}
    {!!props.error && <Alert>{props.error}</Alert>}
    <Btn label={same ? 'Roadmap approved ✓ (teaching path)' : props.approving ? 'Approving…' : 'Approve my roadmap'} disabled={blocked || same} describedBy={props.approveDisabled && props.approveDisabledReason ? 'approve-blocked' : undefined} onPress={() => { if (!blocked) props.onApprove(classes); }} />
    {props.approveDisabled && !!props.approveDisabledReason && <P muted id="approve-blocked">{props.approveDisabledReason}</P>}
    {approved && <Card><H3>What parents will see (in the app)</H3><P muted>This month we explore: {approved.join(', ')}.</P></Card>}
  </Screen>;
}
