// Review and approve for a message an invited coach saved: the owner reads the exact words and sends them or gives them back; the coach reads what was not sent.
import React, { useEffect, useState } from 'react';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Label, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useStill } from '../../ui/v6/still';
import { useShell } from '../shell/context';
import { justMoved } from '../shell/moved';
import { messageWent, seen, useReturned } from '../shell/seen';
import { feedbackForms } from './forms';
import { emptyForm } from './model';
import { NameUnanswered } from '../../voice/service';
import { NameQuestion, useNameAnswers, useRefusal } from '../names/NameQuestion';
import { newestSpellings } from '../names/known';
import { NotChecked, uncheckedIn, type Spelt } from '../names/Spelling';
import { Held, useLate } from '../names/late';
import { TooLong } from '../names/TooLong';
import { tooManyLetters } from '../../shared/noteLimit';
import { giveBack, giveBackSeen, namesInSaved, returnedToMe, savedForOwner, sendSaved, type Kid, type SavedNote } from './ownerReview';

export type SavedProps = { spelt: Spelt; academy: string; userId: string; owner: boolean; everyone: Kid[]; /** Who is paused today in a class. */ pausedIn?: (batch: string) => string[]; /** The one to open; without it the oldest. */ id?: string; /** What to show when there is none. */ none: React.ReactNode; /** `sure`: it may say that no child is named. */ audience: (child: Kid | null, sure: boolean) => React.ReactNode };
export function SavedNotes({ spelt, academy, userId, owner, everyone, pausedIn, id: asked, none, audience }: SavedProps) {
  const { t } = useLook(), shell = useShell(), still = useStill(), answers = useNameAnswers(), refusal = useRefusal(), [notes, setNotes] = useState<SavedNote[] | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), [busy, setBusy] = useState(false), late = useLate(busy), [problem, setProblem] = useState('');
  // Once a message has been answered this screen is about that one: if the answer was lost, the next message is never shown as "not sent".
  const [tried, setTried] = useState<string | undefined>(), id = asked ?? tried, key = `notes ${academy} ${owner}`, returned = useReturned();
  useEffect(() => {
    let live = true; setFailed(false); if (!academy) { setNotes([]); return; }
    seen.read(key, () => (owner ? savedForOwner : returnedToMe)(academy)).then(n => { if (live) setNotes(n); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, owner, key, again, returned]);
  if (failed) return <ErrorCard onRetry={() => setAgain(n => n + 1)} />;
  if (!notes) return <Loading />;
  const note = id ? notes.find(n => n.id === id) : notes[0];
  if (!note) return id ? <EmptyCard icon="💬" title={t('review.nothing-waiting')} message={t('review.already-answered')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} /> : <>{none}</>;
  const child = note.oneChild ? everyone.find(k => k.id === note.kids[0] && !k.left) ?? null : null, gone = note.oneChild && !child, names = answers.of(note.text, owner ? namesInSaved(note, everyone) : { certain: false, ask: [] }, child?.id), away = pausedIn?.(note.batch) ?? [], nobody = !note.oneChild && note.kids.every(k => away.includes(k));
  const run = async (job: () => Promise<void>, sorry: string) => { if (busy || justMoved()) return; setBusy(true); setProblem(''); setTried(note.id); seen.drop(key); try { await job(); messageWent(); } catch (e) {
    // The server knows a name this phone could not read: the spellings are read once more, so that the word can be shown (QA-DEF-13797).
    const named = /names another child|cannot name a child/.test(String((e as { message?: unknown } | null)?.message ?? '')); if (named) { await newestSpellings(academy); spelt.nowRead?.(); }
    setProblem(named ? t('review.names-a-child') : sorry); setAgain(n => n + 1); } finally { setBusy(false); } };
  const send = () => run(async () => { const to = await sendSaved(academy, note, everyone, undefined, away, names.ordinary, still()).catch(e => { if (e instanceof NameUnanswered) answers.add(note.text, e.words, child?.id); throw e; }); shell.replace('sent', { message: note.id, kids: to.join() }); }, t('review.not-sent-read-again'));
  const place = late(`${note.id} ${note.text}`, !names.ready, !uncheckedIn(spelt, [{ text: note.text }], everyone).length), stops = owner && <><NameQuestion text={note.text} to={child?.id} names={names} answers={answers} />{names.stopped && <Banner>{refusal(t('review.names-a-child'), names.named)}</Banner>}</>;
  const unchecked = (under: boolean) => owner && <NotChecked spelt={spelt} under={under} items={[{ text: note.text, child: child?.id }]} everyone={everyone} />;
  const back = () => run(async () => { await giveBack(note.id); shell.toast(t('review.given-back')); shell.tab('today'); }, t('student.not-saved'));
  const rewrite = () => run(async () => {
    feedbackForms.again(userId, academy, note.batch, { form: { ...emptyForm(child?.id ?? ''), mode: 'type', text: note.text }, openedFor: '', replaces: note.id }); shell.replace('feedback', { batch: note.batch });
  }, t('student.not-saved'));
  const leave = () => run(async () => { await giveBackSeen(note.id); shell.tab('today'); }, t('student.not-saved'));
  return <>
    <Card><Label>{t(owner ? 'common.draft' : 'review.not-sent-label')}</Label><T style={{ marginTop: 6 }}>{note.text}</T></Card>
    <TooLong text={note.text} theirs={owner} />
    {gone ? <Quiet style={{ marginTop: 11 }}>{t('review.child-has-left')}</Quiet> : (child || !owner || names.ready || place.under) && <Held key={note.id}>{audience(child, place.sure && problem !== t('review.names-a-child') /* the server knows a name this screen does not (QA-DEF-13493) */)}</Held>}
    {owner && !!note.coach && <Quiet>{t('review.written-by', { coach: note.coach })}</Quiet>}
    {unchecked(false)}
    {!place.under && stops}
    {owner && nobody && <Quiet>{t('feedback.all-paused')}</Quiet>}
    {!owner && <Banner>{t('review.owner-did-not-send')}</Banner>}
    {!!problem && !(names.stopped && problem === t('review.names-a-child')) && <Banner>{problem}</Banner>}
    {owner ? <><Btn kind="main" title={t(busy ? 'review.sending' : 'review.approve-and-send')} disabled={busy || !names.ready || gone || nobody || tooManyLetters(note.text) > 0} onPress={() => { void send(); }} style={{ marginTop: 10 }} /><Btn title={t('review.give-back')} disabled={busy} onPress={() => { void back(); }} style={{ marginTop: 10 }} /></>
      : <><Btn kind="main" title={t('review.write-it-again')} disabled={busy || gone} onPress={() => { void rewrite(); }} style={{ marginTop: 10 }} /><Btn title={t('review.leave-it')} disabled={busy} onPress={() => { void leave(); }} style={{ marginTop: 10 }} /></>}
    {place.under && stops}{unchecked(true)}
  </>;
}
