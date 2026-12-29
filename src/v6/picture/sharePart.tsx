// "Share a picture with parents" in Check and choose (V6.6-CHG-42, section 4.6), in the shape the check step asks for (SharePart in src/v6/record/check/CheckView.tsx). The step keeps `Share` with the coach's other answers; the picture itself is in inMemory.ts.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { shipped, type AppTextKey, type Words } from '../../library';
import { useOnline } from '../../ui/useOnline';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ListRow, Mark } from '../../ui/v6/parts';
import { PictureCard } from '../../ui/v6/PictureCard';
import { NameQuestion, useNameAnswers } from '../names/NameQuestion';
import { useSpellings } from '../names/Spelling';
import type { SharePart } from '../record/check/CheckView';
import type { Around, CheckValues, Taken } from '../record/check/types';
import { SwitchRow } from '../record/parts';
import { ShellContext } from '../shell/context';
import { familiesOf } from '../students/service';
import { usePeople } from '../students/usePeople';
import { closed, dropUnsent, heldOf, opened, sendHeld, setPicture, useHeld } from './inMemory';
import { drawPicture, type Grabbed } from './jpeg';
import { captionNames, cutCaption, firstName, preview, standing, suggestCaption, type Facts, type MomentForShare } from './model';
import { NotYet } from './NotYet';
import { loadAgreements } from './service';

/** Plain data for the coach's draft. `audience`: whom it was switched on for. The rest from `checked` on is what the box found out about this caption. */
type Share = { id: string; mode: 'photo' | 'video'; academy: string; audience: string; caption: string; checked: string; names: 'free' | 'ask' | 'stopped'; ordinary: string[]; online: boolean; /** The picture is in memory: said here so that the step's own button hears of it. */ picture: boolean };
const audienceOf = (v: CheckValues, a: Around) => `${v.who.join()} ${v.none} ${v.purpose === 'keep' ? '' : a.class?.sessionId ?? ''}`;
/** "Others" is linked to no class, so it has nobody to go to. */
function momentOf(id: string, mode: Taken['mode'], academy: string, v: CheckValues, a: Around): MomentForShare | null {
  if (mode !== 'photo' && mode !== 'video') return null; const who = v.who.flatMap(k => a.kids.filter(x => x.id === k).map(x => ({ id: x.id, name: x.name })));
  return who.length !== v.who.length ? null : { id, mode, academy, session: v.purpose === 'keep' ? null : a.class?.sessionId ?? null, batch: a.class?.batchId ?? null, className: a.class?.name ?? '', activity: v.activity?.name ?? null, who, nobody: v.none, words: v.words, good: v.skills.some(s => s.value === 'up') && !v.skills.some(s => s.value === 'work'), points: v.points.filter(p => p.on).map(p => ({ body: p.body, student: p.student, work: p.skills.some(s => s.value === 'work'), idea: p.source === 'ai_idea', safety: !!p.safety })) };
}
async function grab(taken: Taken, film: () => HTMLVideoElement | null): Promise<Grabbed | null> {
  if (taken.mode === 'photo') { if (!taken.blob || typeof createImageBitmap !== 'function') return null; const image = await createImageBitmap(taken.blob, { imageOrientation: 'from-image' }); return { image, width: image.width, height: image.height }; }
  const v = film(); if (!v?.videoWidth || v.readyState < 2 /* no picture of it is there yet: it would come out black */) return null; v.pause(); return { image: v, width: v.videoWidth, height: v.videoHeight };
}

type Read = { key: string; agreements: Facts['agreements']; connected: Facts['connected'] };
const Box: SharePart['Box'] = ({ taken, values, around, film, onChange }) => {
  const { t, c, coach } = useLook(), online = useOnline(), auth = useAuth(), academy = auth.academy?.id ?? '', owner = !!auth.academy && appRole(auth.academy) === 'Owner', { people } = usePeople(), answers = useNameAnswers(), { id } = taken, picture = useHeld(id)?.picture;
  useSpellings(owner ? academy : null); // the name rule then knows how a child is written in other scripts too
  const share = values.share as Share | null, m = momentOf(id, taken.mode, academy, values, around), session = m?.session, key = owner && session ? `${academy} ${session}` : '', [read, setRead] = useState<Read | null>(null), [problem, setProblem] = useState<AppTextKey | null>(null), kept = useRef('');
  const now = useRef({ share, onChange }); now.current = { share, onChange };
  useEffect(() => {
    if (!key || !session || !online) return; let here = true; // without a connection the last answer for this class stays: Save waits, and the server asks again
    // Not known is not agreed: then the switch is not offered.
    void Promise.all([loadAgreements(academy, session).catch(() => null), familiesOf(academy)]).then(([agreements, families]) => { if (here) setRead(was => { const old = was?.key === key ? was : null; return { key, agreements: agreements ?? old?.agreements ?? null, connected: families ? families.filter(f => f.status === 'connected').map(f => f.student_id) : old?.connected ?? null }; }); });
    return () => { here = false; };
  }, [key, academy, session, online]);
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; dropUnsent(id); }; }, [id]);

  const everyone = useMemo(() => (people?.roster.students ?? []).map(s => ({ id: s.id, name: s.name, ...(s.archived_at ? { left: true } : {}) })), [people]);
  const known = read?.key === key ? read : null, settled = !key || (!!known && !!people), stands = people ? standing(m, { owner, agreements: known?.agreements ?? null, connected: known?.connected ?? null }) : 'none', audience = audienceOf(values, around), child = m?.who[0] ?? null, on = !!share && stands === 'ok' && !!m;
  const caption = share?.caption ?? '', said = caption.trim(), names = answers.of(said, on ? captionNames(m, said, everyone) : { certain: false, ask: [] }, child?.id), found = names.stopped ? 'stopped' as const : names.next ? 'ask' as const : 'free' as const, ordinary = names.ordinary.join('\n');
  // Off by itself: for other people than it was switched on for, no longer allowed, or a draft from before whose picture is gone. The coach may switch it on again.
  const drafted = useRef(!!share && !heldOf(id)?.picture), off = !!share && (share.audience !== audience || share.id !== id || (settled && stands !== 'ok') || drafted.current);
  useEffect(() => { if (off) { drafted.current = false; now.current.onChange(null); } }, [off]);
  useEffect(() => { const s = now.current.share; if (s && on && !off && (s.checked !== said || s.names !== found || s.ordinary.join('\n') !== ordinary || s.online !== online || s.picture !== !!picture)) now.current.onChange({ ...s, checked: said, names: found, ordinary: ordinary ? ordinary.split('\n') : [], online, picture: !!picture } satisfies Share); }, [on, off, said, found, ordinary, online, picture, share]);

  const take = async (failed: AppTextKey) => {
    setProblem(null); let next = null; try { const got = await grab(taken, film); next = got && await drawPicture(got); } catch { /* said below */ }
    if (!alive.current) { if (next) URL.revokeObjectURL(next.url); return; } if (next) return setPicture(id, next); setProblem(failed); if (taken.mode === 'photo') now.current.onChange(null);
  };
  const write = (words: string) => { kept.current = cutCaption(words); onChange({ ...share!, caption: kept.current }); };
  const turn = (next: boolean) => {
    setProblem(null); if (!next || !m || !m.session) { onChange(null); return; } const words = share?.caption || (kept.current.trim() && kept.current) || suggestCaption(m, everyone);
    onChange({ id, mode: m.mode, academy, audience, caption: words, checked: '', names: 'ask', ordinary: [], online, picture: !!picture } satisfies Share); if (m.mode === 'photo' && !picture) void take('picture.cannot-be-shared');
  };

  if (!m || stands === 'none') return null;
  const name = child ? firstName(child.name) : '', { className } = m, small = (words: string, top = 8, color: string = c.muted, alert = false) => <T role={alert ? 'alert' : undefined} size={12} line={1.5} color={color} style={{ marginTop: top }}>{words}</T>;
  const box = (inside: React.ReactNode) => <View testID="v6-share" style={{ marginTop: 10, borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}>{inside}</View>, reason = (words: string) => box(<><T weight={700}>{t('picture.share-with-parents')}</T>{small(words)}</>);
  if (stands === 'two') return reason(t('picture.only-one-child'));
  if (stands === 'not-agreed') return reason(t(m.mode === 'video' ? 'picture.not-agreed-video' : 'picture.not-agreed', { name }));
  if (stands === 'not-connected') return reason(child ? t('picture.not-connected', { name }) : t('picture.none-connected'));
  return box(<><SwitchRow on={on} title={t('picture.share-with-parents')} sub={child ? t('picture.off-and-on-one', { name: child.name }) : t('picture.off-and-on-class', { className })} onChange={turn} />
    {!!problem && small(t(problem), 8, c.warn, true)}
    {on && <>
      {m.mode === 'video' && <>{small(t('picture.pause-the-video'), 10)}<Btn small title={t(picture ? 'picture.use-this-instead' : 'picture.use-this')} onPress={() => { void take('picture.pause-first'); }} /></>}
      {small(t('picture.caption'), 10)}
      <FieldBox showLabel={false} label={t('picture.caption')} placeholder={t('picture.caption-hint')} value={caption} onChangeText={write} multiline numberOfLines={2} style={{ marginTop: 4, minHeight: 63.2, marginBottom: 3.3 }} />
      {names.stopped && small(names.named ? t('picture.take-out', { word: names.named }) : t('picture.take-out-names'), 8, c.warn, true)}
      <NameQuestion text={said} to={child?.id} names={names} answers={answers} />
      {picture && <>{small(t('picture.what-the-parent-sees'), 10)}<View style={{ marginTop: 6 }}><PictureCard line={preview(m, coach.name, everyone)} caption={said || t('picture.your-caption')}><Image source={{ uri: picture.url }} accessibilityLabel={t('picture.picture-to-share')} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></PictureCard></View></>}
      {small(t(m.mode === 'photo' ? 'picture.only-these-leave-photo' : 'picture.only-these-leave-video'))}
    </>}</>);
};
function missing(value: unknown, v: CheckValues, a: Around): AppTextKey | null {
  const s = value as Share, said = s.caption.trim();
  if (!s.online) return 'picture.needs-a-connection'; if (!s.picture || !heldOf(s.id)?.picture) return 'picture.choose-the-picture'; if (!said) return 'picture.add-a-caption';
  if (s.checked === said && s.names === 'stopped') return 'picture.take-the-name-out'; // the box has not looked at these words yet, or there is a question: nothing goes before the answer
  return s.checked !== said || s.names !== 'free' || s.audience !== audienceOf(v, a) ? 'names.answer-first' : null;
}
/** Never for more than was checked: what `missing` still asks for is not sent. The recording has to be saved first. */
async function send(capture: string, value: unknown, v: CheckValues, a: Around): Promise<void> {
  const s = value as Share, m = momentOf(capture, s.mode, s.academy, v, a), waits = missing({ ...s, online: true }, v, a); if (!m || s.id !== capture || waits) return; await sendHeld(m, s.caption.trim(), s.ordinary);
}
const Line: SharePart['Line'] = ({ share, values, around }) => {
  const { t } = useLook(), { id } = share as Share, result = useHeld(id)?.result, tell = useRef<(waits: 'not-yet' | 'not-known') => void>(() => undefined), toast = useContext(ShellContext)?.toast;
  tell.current = waits => toast?.(t(waits === 'not-yet' ? 'picture.waits-on-feedback' : 'picture.look-on-feedback'), 6000);
  // Closed before it went: it stays in memory and waits on Feedback, and the coach is told.
  useEffect(() => { opened(id); return () => { const waits = closed(id); if (waits) tell.current(waits); }; }, [id]); if (!result) return null;
  if (typeof result === 'object' && result.state === 'shared') return <ListRow lead={<Mark>📤</Mark>} title={t('picture.shared-with', { who: to(values, around, t) })} sub={t('picture.you-can-take-it-back')} />;
  return <NotYet id={id} />;
};
/** "Aarav’s parent", "all Beginners parents". Give it the screen's own `t` for wording the founders published. */
const to = (v: CheckValues, a: Around, t: Words = shipped): string => { const kid = a.kids.find(k => k.id === v.who[0]); return kid ? t('picture.to-one', { name: kid.shown }) : t('picture.to-class', { className: a.class?.name ?? '' }); };
export const sharePart = { Box, missing, send, Line, to } satisfies SharePart;
