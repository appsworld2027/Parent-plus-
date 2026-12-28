// "Share a picture with parents" in the check step of Record (V6.6-CHG-42, section 4.6). One hook holds all of it, in memory only: the switch, the picture, the caption, the parent's card, sending, and what became of it.
// Record (src/v6/record) draws `part` where V6.6 has it, lets Save wait for `why`, calls `send` once the recording itself is saved, and shows `line` under "Saved".
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { useOnline } from '../../ui/useOnline';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { PictureCard } from '../../ui/v6/PictureCard';
import { NameQuestion, useNameAnswers } from '../names/NameQuestion';
import { useSpellings } from '../names/Spelling';
import { SwitchRow } from '../record/parts';
import { useShell } from '../shell/context';
import { newId } from '../students/newId';
import { familiesOf } from '../students/service';
import { usePeople } from '../students/usePeople';
import { drawPicture, type Grabbed, type Picture } from './jpeg';
import { captionNames, cutCaption, firstName, preview, standing, suggestCaption, type Facts, type MomentForShare } from './model';
import { loadAgreements, sharePicture, type ShareResult } from './service';
import { sharesChanged } from './shares';

export type ShareLine = { icon: string; title: string; sub: string; /** Tries again; only when that may help. */ again?: () => void };
export type Share = { part: React.ReactElement | null; /** Why Save waits; '' when it does not. */ why: string; /** After save_capture came back. Does nothing with the switch off, never throws, may be repeated. */ send: () => Promise<ShareResult | null>; line: ShareLine | null };
type Job = { moment: MomentForShare; bytes: Uint8Array; caption: string; ordinary: string[]; ids: { media: string; share: string } };
type Read = { key: string; agreements: Facts['agreements']; connected: Facts['connected'] };

export function useShare(moment: MomentForShare | null, /** The photo, or the video standing still where the coach stopped it; null when there is no picture yet. */ grab: () => Promise<Grabbed | null>, /** Says a short line in the sheet; left out, over the screen. */ say?: (words: string) => void): Share {
  const { t, c, coach } = useLook(), { toast } = useShell(), online = useOnline(), auth = useAuth(), owner = appRole(auth.academy) === 'Owner' && !!auth.academy, { people } = usePeople(), answers = useNameAnswers();
  useSpellings(owner ? moment?.academy ?? null : null); // the name rule then knows how a child is written in other scripts too
  const [on, setOn] = useState(false), [picture, setPicture] = useState<Picture | null>(null), [caption, setCaption] = useState(''), [read, setRead] = useState<Read | null>(null), [result, setResult] = useState<ShareResult | 'sending' | null>(null);
  const live = useRef(true), shown = useRef<Picture | null>(null), job = useRef<Job | null>(null), sending = useRef<Promise<ShareResult> | null>(null), latest = useRef(moment); latest.current = moment;
  const put = useCallback((next: Picture | null) => { if (shown.current && shown.current !== next) URL.revokeObjectURL(shown.current.url); shown.current = next; if (live.current) setPicture(next); }, []);
  useEffect(() => { live.current = true; return () => { live.current = false; put(null); }; }, [put]);

  const academy = moment?.academy, session = moment?.session, key = owner && academy && session && (moment.mode === 'photo' || moment.mode === 'video') ? `${academy} ${session}` : '';
  useEffect(() => {
    if (!key || !academy || !session) return; let here = true;
    // Not known is not agreed: then the switch is not offered.
    void Promise.all([loadAgreements(academy, session).catch(() => null), familiesOf(academy)]).then(([agreements, families]) => { if (here) setRead({ key, agreements, connected: families && families.filter(f => f.status === 'connected').map(f => f.student_id) }); });
    return () => { here = false; };
  }, [key, academy, session, online]);

  const everyone = useMemo(() => (people?.roster.students ?? []).map(s => ({ id: s.id, name: s.name, ...(s.archived_at ? { left: true } : {}) })), [people]);
  const known = read?.key === key ? read : null, stands = people ? standing(moment, { owner, agreements: known?.agreements ?? null, connected: known?.connected ?? null }) : 'none', child = moment?.who[0] ?? null, active = on && stands === 'ok' && !!moment;
  // Another child, or nobody: it would go to other people, so the coach switches it on again.
  const audience = `${moment?.id} ${moment?.who.map(k => k.id).join()} ${moment?.nobody} ${session}`, was = useRef(audience), last = useRef(moment?.id);
  useEffect(() => { if (was.current === audience) return; was.current = audience; if (!moment) return; /* saved: the line stays */ setOn(false); setCaption(''); if (last.current !== moment.id) { last.current = moment.id; put(null); job.current = null; sending.current = null; setResult(null); } }, [audience, moment, put]);

  const names = answers.of(caption.trim(), active ? captionNames(moment, caption, everyone) : { certain: false, ask: [] }, child?.id);
  const missing = !active ? '' : !picture ? t('picture.choose-the-picture') : !caption.trim() ? t('picture.add-a-caption') : names.stopped ? t('picture.take-the-name-out') : names.next ? t('names.answer-first') : '', why = active && !online ? t('picture.needs-a-connection') : missing;

  const take = async (failed: 'picture.cannot-be-shared' | 'picture.pause-first') => {
    const about = audience; let next: Picture | null = null; try { const got = await grab(); next = got && await drawPicture(got); } catch { /* said below */ }
    if (!live.current || was.current !== about) { if (next) URL.revokeObjectURL(next.url); return false; }
    if (!next) { (say ?? toast)(t(failed)); return false; } put(next); return true;
  };
  const turn = (next: boolean) => {
    setOn(next); if (!next || !moment) return; if (!caption.trim()) setCaption(suggestCaption(moment, everyone));
    if (moment.mode === 'photo' && !picture) void take('picture.cannot-be-shared').then(ok => { if (!ok && live.current) setOn(false); });
  };

  const now = useRef({ goes: false, caption, ordinary: names.ordinary }); now.current = { goes: active && !missing, caption, ordinary: names.ordinary };
  const send = useCallback(async (): Promise<ShareResult | null> => {
    if (sending.current) return sending.current; const m = latest.current, bytes = shown.current?.bytes;
    // What was saved is what goes, also when it is tried again: the same picture, words and numbers.
    if (!job.current) { if (!now.current.goes || !m || !bytes) return null; job.current = { moment: m, bytes, caption: now.current.caption, ordinary: now.current.ordinary, ids: { media: newId(), share: newId() } }; }
    if (live.current) setResult('sending'); const mine = job.current, going = sharePicture(mine); sending.current = going;
    const r = await going; if (r.state === 'shared') sharesChanged(); if (job.current === mine) { if (r.state === 'failed') sending.current = null; if (live.current) setResult(r); } return r;
  }, []);

  const to = job.current?.moment, toChild = to?.who[0];
  const name = child ? firstName(child.name) : '', className = moment?.className ?? '';
  const line: ShareLine | null = !result ? null : result === 'sending' ? { icon: '📤', title: t('picture.sharing'), sub: '' } : result.state === 'shared' ? { icon: '📤', title: toChild ? t('picture.shared-with-one', { name: toChild.name }) : t('picture.shared-with-class', { className: to?.className ?? '' }), sub: t('picture.you-can-take-it-back') }
    : { icon: '📤', title: t('picture.not-shared-title'), sub: t(result.why), ...(result.again && { again: () => { void send(); } }) };

  const small = (words: string, top = 8, color: string = c.muted, alert = false) => <T role={alert ? 'alert' : undefined} size={12} line={1.5} color={color} style={{ marginTop: top }}>{words}</T>;
  const box = (inside: React.ReactNode) => <View testID="v6-share" style={{ marginTop: 10, borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}>{inside}</View>;
  const reason = (words: string) => box(<><T weight={700}>{t('picture.share-with-parents')}</T>{small(words)}</>);
  const part = !moment || stands === 'none' ? null : stands === 'two' ? reason(t('picture.only-one-child')) : stands === 'not-agreed' ? reason(t(moment.mode === 'video' ? 'picture.not-agreed-video' : 'picture.not-agreed', { name })) : stands === 'not-connected' ? reason(child ? t('picture.not-connected', { name }) : t('picture.none-connected'))
    : box(<><SwitchRow on={active} title={t('picture.share-with-parents')} sub={child ? t('picture.off-and-on-one', { name: child.name }) : t('picture.off-and-on-class', { className })} onChange={turn} />
      {active && <>
        {moment.mode === 'video' && <>{small(t('picture.pause-the-video'), 10)}<Btn small title={t(picture ? 'picture.use-this-instead' : 'picture.use-this')} onPress={() => { void take('picture.pause-first'); }} /></>}
        {small(t('picture.caption'), 10)}
        <FieldBox showLabel={false} label={t('picture.caption')} placeholder={t('picture.caption-hint')} value={caption} onChangeText={v => setCaption(cutCaption(v))} multiline numberOfLines={2} style={{ marginTop: 4, minHeight: 63.2, marginBottom: 3.3 }} />
        {names.stopped && small(names.named ? t('picture.take-out', { word: names.named }) : t('picture.take-out-names'), 8, c.warn, true)}
        <NameQuestion text={caption.trim()} to={child?.id} names={names} answers={answers} />
        {picture && <>{small(t('picture.what-the-parent-sees'), 10)}<View style={{ marginTop: 6 }}><PictureCard line={preview(moment, coach.name, everyone)} caption={caption.trim() || t('picture.your-caption')}><Image source={{ uri: picture.url }} accessibilityLabel={t('picture.picture-to-share')} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></PictureCard></View></>}
        {small(t(moment.mode === 'photo' ? 'picture.only-these-leave-photo' : 'picture.only-these-leave-video'))}
      </>}</>);
  return { part, why, send, line };
}
