// V6-R-37: the one question about kit, on the plan of a sport class whose other lessons wait for it. It can be left alone (then only lessons that need no more are offered), is asked per class, and is changed in the same place.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { ExpertisePack } from '../../curriculum';
import { Btn, Chip, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Chips, Label, Quiet } from '../../ui/v6/parts';
import { useShell } from '../shell/context';
import type { OneClass } from './model';
import { kitToAsk, type ClassFacts } from './picked';
import { saveKit } from './service';
import type { Classes } from './useClasses';

export function KitCard({ data, c, pack, facts }: { data: Classes; c: OneClass; pack: ExpertisePack; facts: ClassFacts }) {
  const { t } = useLook(), shell = useShell(), [busy, setBusy] = useState(false), teach = data.rows?.teach;
  if (!teach?.asks || !data.teaches || !pack.physical) return null;
  const ask = kitToAsk(pack, facts), said = [...(facts.equipment ?? []).map(item => ({ item, have: true })), ...(facts.lacks ?? []).map(item => ({ item, have: false }))]; if (!ask.length && !said.length) return null;
  const answer = async (items: string[], have: boolean) => { if (busy) return; setBusy(true); try { await saveKit(c.batchId, items, have); data.reload(); } catch { shell.toast(t('prep.not-saved')); } finally { setBusy(false); } };
  const words = ask.length > 1 ? `${ask.slice(0, -1).join(', ')} & ${ask[ask.length - 1]}` : ask[0];
  return <View testID="v6-kit"><Card style={{ marginBottom: 11 }}><Label>{t('plan.kit-of-this-class')}</Label>
    {said.length > 0 && <><Chips>{said.map(k => <Chip key={k.item} title={k.item} on={k.have} onPress={() => { void answer([k.item], !k.have); }} />)}</Chips><Quiet>{t('plan.kit-tap')}</Quiet></>}
    {ask.length > 0 && <><T style={{ marginTop: said.length ? 10 : 4 }}>{t('plan.kit-question', { kit: words })}</T>
      <View style={{ marginTop: 10, gap: 10 }}><Btn title={t('plan.kit-yes')} disabled={busy} onPress={() => { void answer(ask, true); }} /><Btn title={t('plan.kit-no')} disabled={busy} onPress={() => { void answer(ask, false); }} /></View></>}
  </Card></View>;
}
