// V6-SCR-06 Your week: one row per class (V6-R-12). V6-ACT-27 (Remove).
import React from 'react';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Quiet, Space, Title } from '../../ui/v6/parts';
import { ClassLine, Remove } from './ClassLine';
import { ScrollInside } from '../../ui/v6/body';
import { Page } from '../shell/Frame';
import { sameTimeAs } from './clash';
import { dayText, heardText } from './text';
import { classRows, rowKey, timeLabel, type Missed, type Sitting } from './week';

export function ReviewScreen({ week, missed = [], there = [], making = [], unsure = false, unfinished = [], onRemove, onAdd, onConfirm }: { week: Sitting[]; /** What the coach named without a time (QA-DEF-13487) or without a day (QA-DEF-14402). */ missed?: Missed[]; /** Classes already, made by a save the coach went back from; shown, not to be removed here. */ there?: Sitting[]; /** Being made now, or `unsure`: not known whether they were made. */ making?: Sitting[]; unsure?: boolean; /** Some of its weeks are there, some are missing: not to be removed here, and Confirm finishes it (S2-1). */ unfinished?: Sitting[]; onRemove: (next: Sitting[]) => void; onAdd: () => void; onConfirm: () => void }) {
  const { lib } = useLook(), rows = classRows(week), made = classRows(there), now = classRows(making), half = classRows(unfinished), all = [...rows, ...made, ...half, ...now], says = (i: number) => i < made.length ? 'b_schedule.already-in-week' : i < made.length + half.length ? 'b_review.not-finished' : unsure ? null : 'b_review.being-saved', unclear = missed.filter(m => m.unclear), untimed = missed.filter(m => !m.unclear && !m.time), dayless = missed.filter(m => !m.unclear && m.time), named = (m: Missed) => m.name || (m.time ? timeLabel(m.time) : m.days.map(d => dayText(lib, d)).join(' · '));
  return <Page title={lib.text('common.your-week')}>
    {untimed.length > 0 && <Banner>{lib.text('b_review.no-time-given', { classes: untimed.map(named).join(', ') })}</Banner>}
    {dayless.length > 0 && <Banner>{lib.text('b_review.no-day-given', { classes: dayless.map(named).join(', ') })}</Banner>}
    {unclear.map(m => <Banner key={`${m.name}|${m.days.join()}|${m.of ?? m.time ?? ''}|${m.unclear}`}>{lib.text(m.of ? 'b_review.not-understood' : 'b_review.not-understood-add' /* no class was made of it */, { words: m.unclear!, classes: m.of ? named(m) : m.name || lib.text('b_schedule.my-class') })}</Banner>)}
    {/* It scrolls inside itself when the screen is full, so that Confirm stays in sight (V6.5 CHG-29). */}
    {all.length > 0 && <ScrollInside min={104} label={lib.text('b_review.classes-in-your-week')}>{[...rows.map(r => <ClassLine key={r.key} name={r.name} when={heardText(lib, r)} same={sameTimeAs(r, all)}
      side={<Remove name={r.name} onPress={() => onRemove(week.filter(s => rowKey(s) !== r.key))} />} />),
      ...[...made, ...half, ...now].map((r, i) => { const word = says(i); return <ClassLine key={`there|${i}|${r.key}`} name={r.name} when={heardText(lib, r)} same={sameTimeAs(r, all)} side={word ? <Quiet>{lib.text(word)}</Quiet> : undefined} />; })]}</ScrollInside>}
    {!all.length && <Card><Title>{lib.text('b_review.no-classes-yet')}</Title><Quiet>{lib.text('b_review.add-your-week-again')}</Quiet></Card>}
    <Space />
    <Btn small kind="ghost" title={lib.text('b_review.add-a-class')} onPress={onAdd} style={{ alignSelf: 'flex-start' }} />
    <Space />
    <Btn kind="main" title={lib.text('b_review.confirm-my-week')} disabled={!rows.length && !half.length && !(unsure && now.length)} onPress={onConfirm} />
  </Page>;
}
