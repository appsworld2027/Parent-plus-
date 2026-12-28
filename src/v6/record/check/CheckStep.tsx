// Check and choose, as Record anything shows it: the screen of CheckView.tsx with the class, the parents' answers, the store on this phone and the services behind it. See types.ts for what the capture step hands over.
import React, { useEffect, useRef, useState } from 'react';
import { Quiet } from '../../../ui/v6/parts';
import { useLook } from '../../../ui/v6/look';
import { childNotes, forChildPage, memoryChanged, thenAndNow } from '../../memory';
import { ThenNowCard } from '../../memory/parts';
import { captureLater, keepCapture, useKept } from '../../outbox';
import { useHeld } from '../../picture/inMemory';
import { sharePart } from '../../picture/sharePart';
import { recordingsChanged } from '../recordings/changed';
import type { RecordAsk } from '../../shell/sheets';
import { CaptureSheet } from '../parts';
import { CheckView, type CheckViewProps, type SharePart } from './CheckView';
import { notesIO } from './ai';
import { renewed, startValues } from './model';
import { saveCheck, type Later, type SoundStore } from './save';
import { useSounds } from './sounds';
import type { Around, CheckValues, Taken } from './types';
import { useAround, useOwns } from './useAround';

export type CheckStepProps = Pick<CheckViewProps, 'onForget' | 'onDiscard' | 'onAgain' | 'onChangeWay' | 'onClose' | 'onReview' | 'onDone' | 'onSee' | 'onSaved' | 'notice'> & {
  taken: Taken; ask: Omit<RecordAsk, 'class'> & { /** null: no class, and none is looked for. */ class?: RecordAsk['class'] | null }; /** null: nothing chosen yet. Kept by whoever keeps the unfinished draft. */ values: CheckValues | null; onValues: (v: CheckValues) => void; store?: Pick<SoundStore, 'keepSound' | 'removeSound'>; /** The class this recording belongs to, told once: a draft that is finished tomorrow stays with it. */ onClass?: (c: { sessionId: string; batchId: string; name: string } | null) => void; /** Lane G's box; null: none here. */ share?: SharePart | null;
};
/** Give it `key={taken.id}`: another recording is another check. */
export function CheckStep({ taken, ask, values, onValues, store, share = sharePart, onClass, ...on }: CheckStepProps) {
  const { t } = useLook(), begun = useRef<{ values: string | null; session: string | null; remembered: boolean } | null>(null), ended = useRef(false), last = useRef<Around | null>(null), plain = (v: CheckValues) => JSON.stringify({ ...v, share: null }),
    read = useAround(ask, () => ({ touched: !!values && plain(values) !== begun.current?.values, activity: values?.activity?.key, skills: values?.skills.map(s => s.skill) })), owns = useOwns(), own = useSounds(), sounds = store ?? own, sent = useHeld(taken.id)?.result;
  const waits = useKept('capture', taken.id), [later, setLater] = useState<Later | null>(null); useEffect(() => { let live = true; void captureLater(read.owner, taken.id).then(l => { if (live) setLater(l); }, () => undefined); return () => { live = false; }; }, [waits, read.owner, taken.id]);
  // While it is saved, and on the page Saved, the class stays the one that was saved.
  if (read.around && !(ended.current && last.current)) last.current = read.around; const around = last.current;
  useEffect(() => {
    if (!around || ended.current) return; const look = { session: around.class?.sessionId ?? null, remembered: read.remembered }, put = (v: CheckValues) => { begun.current = { values: plain(v), ...look }; onValues(v); };
    if (!values) { put(startValues(taken, around, ask)); return; } if (around.unread) return; begun.current ??= { values: null, ...look }; // a draft taken up again
    const { values: started } = begun.current, next = renewed(values, started, taken, around, ask, begun.current); if (plain(values) === started && next !== values) put(next); else { begun.current = { values: started, ...look }; if (next !== values) onValues(next); }
  }, [around, !values, read.remembered]); // eslint-disable-line react-hooks/exhaustive-deps -- filled in when the class is known, and looked over when it is read again
  useEffect(() => { if (around && !around.unread && !read.settling) onClass?.(around.class && { sessionId: around.class.sessionId, batchId: around.class.batchId, name: around.class.name }); }, [!around || !!around.unread || read.settling]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the server has said it: "could not be read" is not "no class"
  if (!around || !values) return <CaptureSheet size="full" title={t('check.title')} step={1} testID="v6-check" onClose={on.onClose}><Quiet center style={{ marginTop: 40 }}>{t('check.finding-class')}</Quiet></CaptureSheet>;
  const save: CheckViewProps['save'] = async (data, sound, name) => {
    ended.current = true; const end = await saveCheck(data, sound, { keepSound: sounds.keepSound, removeSound: sounds.removeSound, save: d => keepCapture({ owner: read.owner, academy: read.academy, ...d }) }, name);
    if ('problem' in end) ended.current = false; else { recordingsChanged(); memoryChanged(); } return end;
  };
  const progress: CheckViewProps['progress'] = (child, skills) => { const pair = read.days && thenAndNow(childNotes(read.days, child), skills), on = (n: NonNullable<typeof pair>['then']) => forChildPage(n, read.everyone, child, t); return pair ? <ThenNowCard pair={{ ...pair, then: on(pair.then), now: on(pair.now) }} timeZone={read.timezone} /> : null; };
  return <CheckView settling={read.settling || (!read.remembered && (taken.mode === 'audio' || taken.mode === 'text')) /* a review, or about a class that has one */} later={later} progress={progress} taken={taken} around={around} values={values} onValues={onValues} agreement={read.agreement(taken.mode === 'photo' ? 'photo' : 'video')} aiAgreed={read.aiAgreed} everyone={read.everyone} academy={read.academy} timezone={read.timezone} course={read.course} save={save} notes={notesIO} share={owns ? share : null} pictureShared={typeof sent === 'object' && sent.state !== 'failed' ? sent.state : undefined} {...on} />;
}
