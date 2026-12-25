// V6-R-37: what the app asks about one class, on its plan and only where the lessons wait for it: how old the children are, when neither the class's name nor their ages say it, and what kit it has.
// Each can be left alone (then only the careful lessons are offered), is asked per class, and is changed in the same place.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { ExpertisePack } from '../../curriculum';
import { Btn, Chip, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Chips, Label, Quiet } from '../../ui/v6/parts';
import { localParts } from '../../classes/model';
import { useShell } from '../shell/context';
import type { OneClass } from './model';
import { freezeTaught } from './lesson';
import { BANDS, bandOfBatch } from './month';
import { kitToAsk, type ClassFacts } from './picked';
import { problem, saveAges, saveKit } from './service';
import type { Classes } from './useClasses';

const AGES = { '3-5': 'plan.ages-3-5', '6-8': 'plan.ages-6-8', '9-12': 'plan.ages-9-12', '13+': 'plan.ages-13' } as const;
export function ClassQuestions({ data, c, pack, facts }: { data: Classes; c: OneClass; pack: ExpertisePack; facts: ClassFacts }) {
  const { t, coach } = useLook(), shell = useShell(), [busy, setBusy] = useState(false), [again, setAgain] = useState(''), teach = data.rows?.teach;
  if (!teach?.asks || !data.teaches) return null;
  const save = async (work: () => Promise<unknown>) => { if (busy) return; setBusy(true); try { await freezeTaught({ owner: data.userId, academy: data.academyId }, teach, c.batchId, pack, coach.subjects ?? [coach.subject]); await work(); setAgain(''); data.reload(); } catch (e) { const why = problem(e); if (why === 'classes.changed-meanwhile') { setAgain(''); data.reload(); } shell.toast(t(why === 'classes.not-allowed' || why === 'classes.changed-meanwhile' ? why : 'prep.not-saved')); } finally { setBusy(false); } };
  const agesOpen = !bandOfBatch({ ...teach, ages: undefined }, c.batchId, localParts(c.session.starts_at, teach.timezone).date);
  // "No" stands in words, never only in a colour; taking it back asks the question again, so that kit is there only after a clear yes (QA-DEF-13556, 13563).
  const ask = !pack.physical ? [] : again && facts.lacks?.includes(again) ? [again] : kitToAsk(pack, facts), said = pack.physical ? [...(facts.equipment ?? []).map(item => ({ item, have: true })), ...(facts.lacks ?? []).map(item => ({ item, have: false }))] : [];
  // The database gets the answer this screen shows with the new one: one that was given meanwhile is never undone unseen.
  const answer = (items: string[], have: boolean) => save(() => saveKit(c.batchId, items, have, said.find(k => items.some(i => i.toLowerCase() === k.item.toLowerCase()))?.have ?? null));
  const words = ask.length > 1 ? `${ask.slice(0, -1).join(', ')} & ${ask[ask.length - 1]}` : ask[0];
  return <>{agesOpen && <View testID="v6-ages"><Card style={{ marginBottom: 11 }}><Label>{t('plan.ages-of-this-class')}</Label><T style={{ marginTop: 4 }}>{t('plan.ages-question')}</T>
    <Chips>{BANDS.map(b => <Chip key={b} title={t(AGES[b])} on={teach.ages?.[c.batchId] === b} onPress={() => { void save(() => saveAges(c.batchId, b, teach.ages?.[c.batchId] ?? null)); }} />)}</Chips></Card></View>}
  {(ask.length > 0 || said.length > 0) && <View testID="v6-kit"><Card style={{ marginBottom: 11 }}><Label>{t('plan.kit-of-this-class')}</Label>
    {said.length > 0 && <><Chips>{said.map(k => <Chip key={k.item} title={k.have ? k.item : t('plan.kit-none', { kit: k.item })} on={k.have} onPress={() => { if (k.have) void answer([k.item], false); else setAgain(k.item); }} />)}</Chips><Quiet>{t('plan.kit-tap')}</Quiet></>}
    {ask.length > 0 && <><T style={{ marginTop: said.length ? 10 : 4 }}>{t('plan.kit-question', { kit: words })}</T>
      <View style={{ marginTop: 10, gap: 10 }}><Btn title={t('plan.kit-yes')} disabled={busy} onPress={() => { void answer(ask, true); }} /><Btn title={t('plan.kit-no')} disabled={busy} onPress={() => { void answer(ask, false); }} /></View></>}
  </Card></View>}</>;
}
