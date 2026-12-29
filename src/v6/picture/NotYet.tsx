// A picture that has not gone to the parent: what became of it, and what the coach can do. Under "Saved" (sharePart.tsx) and, once that is closed, on Feedback (src/v6/students/FeedbackHeading.tsx).
// The server may ask about a word the phone let pass (QA-DEF-15097): the recording is saved by then, so the picture and the caption stay here until they went or the coach lets them go. Only the coach's own answer is sent.
import React, { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { unanswered } from '../../shared/nameAnswers';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, ListRow, Mark, Quiet } from '../../ui/v6/parts';
import { PictureCard } from '../../ui/v6/PictureCard';
import { NameQuestion, useNameAnswers } from '../names/NameQuestion';
import { useSpellings } from '../names/Spelling';
import { usePeople } from '../students/usePeople';
import { drop, sendAgain, sendChanged, useClosed, useHeld, writeHeld, type Held } from './inMemory';
import { captionNames, cutCaption, preview } from './model';

const Row = ({ title, sub }: { title: string; sub?: string }) => <ListRow lead={<Mark>📤</Mark>} title={title} sub={sub} />;
export function NotYet({ id }: { id: string }) {
  const { t } = useLook(), held = useHeld(id), result = held?.result; if (!held?.job || !result) return null;
  if (result === 'sending') return <Row title={t('picture.sharing')} />; if (result.state === 'shared') return null;
  const again = <Btn small title={t('shell.try-again')} onPress={() => sendAgain(id)} />;
  if (result.state === 'unknown') return <><Row title={t('picture.not-known-title')} sub={t('picture.not-known')} />{again}</>;
  return <><Row title={t('picture.not-shared-title')} sub={t(result.why)} />{result.ask !== undefined ? <Asked key={held.tries} id={id} held={held} job={held.job} words={result.ask} /> : result.again && again}</>;
}
/** `words`: what the server asks about in the caption it refused. None: it names a child for certain, and only another caption can go. null: they could not be read. */
function Asked({ id, held, job, words }: { id: string; held: Held; job: NonNullable<Held['job']>; words: string[] | null }) {
  const { t, c, coach } = useLook(), { people } = usePeople(), answers = useNameAnswers(), { moment: m } = job, child = m.who[0]; useSpellings(m.academy);
  const everyone = useMemo(() => (people?.roster.students ?? []).map(s => ({ id: s.id, name: s.name, ...(s.archived_at ? { left: true } : {}) })), [people]);
  const caption = held.written ?? job.caption, said = caption.trim(), same = said === job.caption.trim();
  // An answer belongs to its caption. What the server asks about again is asked again, also when the coach answered before.
  const before = same ? unanswered(job.ordinary, words ?? []) : [], found = captionNames(m, said, everyone), names = answers.of(said, { ...found, ask: [...new Set([...unanswered(found.ask, before), ...(same ? words ?? [] : [])])] }, child?.id);
  const waits = !people || !said || !names.ready || (same && !words?.length), small = (line: string, color: string = c.muted, alert = false) => <T role={alert ? 'alert' : undefined} size={12} line={1.5} color={color} style={{ marginTop: 8 }}>{line}</T>;
  return <View testID="v6-share-asked" style={{ marginTop: 6, marginBottom: 10, borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}>
    <T size={12} line={1.5} color={c.muted}>{t('picture.caption')}</T>
    <FieldBox showLabel={false} label={t('picture.caption')} placeholder={t('picture.caption-hint')} value={caption} onChangeText={v => writeHeld(id, cutCaption(v))} multiline numberOfLines={2} style={{ marginTop: 4, minHeight: 63.2, marginBottom: 3.3 }} />
    {!said && small(t('picture.add-a-caption'), c.warn, true)}
    {names.stopped && small(names.named ? t('picture.take-out', { word: names.named }) : t('picture.take-out-names'), c.warn, true)}
    {same && !names.stopped && !words?.length && small(t(words ? 'names.unclear' : 'picture.words-not-read'), c.warn, true)}
    <NameQuestion text={said} to={child?.id} names={names} answers={answers} />
    {!!held.picture && <View style={{ marginTop: 10 }}><PictureCard line={preview(m, coach.name, everyone)} caption={said || t('picture.your-caption')}><Image source={{ uri: held.picture.url }} accessibilityLabel={t('picture.picture-to-share')} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></PictureCard></View>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}><Btn small kind="main" title={t('picture.share-it')} disabled={waits} onPress={() => { if (!waits) void sendChanged(id, said, [...before, ...names.ordinary]); }} />{same && !words && <Btn small title={t('shell.try-again')} onPress={() => sendAgain(id)} />}</View>
  </View>;
}

/** Those whose "Saved" was closed before they went. */
export function WaitingPictures() { return <>{useClosed().map(id => <Waits key={id} id={id} />)}</>; }
function Waits({ id }: { id: string }) {
  const { t } = useLook(), held = useHeld(id), [asking, setAsking] = useState(false), m = held?.job?.moment, result = held?.result; if (!m || !result) return null;
  const sure = result !== 'sending' && result.state === 'failed'; // while it goes, or when it may have gone, nothing can be promised about it
  return <Card><Quiet>{t('picture.for-who', { who: m.who[0] ? t('picture.to-one', { name: m.who[0].name }) : t('picture.to-class', { className: m.className }) })}</Quiet><NotYet id={id} />
    {sure && (asking ? <><Quiet style={{ marginTop: 10 }}>{t('picture.let-go-question')}</Quiet><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}><Btn small title={t('picture.let-go')} onPress={() => drop(id)} /><Btn small kind="main" title={t('shr1.leave-it')} onPress={() => setAsking(false)} /></View></>
      : <Btn small title={t('picture.do-not-share')} style={{ marginTop: 10 }} onPress={() => setAsking(true)} />)}</Card>;
}
