// V6-SCR-29, route `review`: the exact words before any parent reads them. V6-ACT-51 and 52, V6-R-24, V6-R-26.
// From the form there is one message. From Today, the bell or Voice there is a waiting draft: one message for each child and one for the group, each shown whole.
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { appRole } from '../../auth/role';
import type { Words } from '../../library';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Label, LaterLink, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { FirstMessage, NameUnanswered, approveVoiceDraft, defaultReviewClient, discardVoiceNote, isSafetyFlag, mayHaveGone, namesInNote, type PendingDraft, type ReviewItem } from '../../voice/service';
import { Page } from '../shell/Frame';
import { Left, useStill } from '../../ui/v6/still';
import { useShell } from '../shell/context';
import { justMoved } from '../shell/moved';
import { messageWent, seen } from '../shell/seen';
import type { Params } from '../shell/nav';
import { NameQuestion, useNameAnswers, useRefusal } from '../names/NameQuestion';
import { NotChecked, uncheckedIn, useSpellings, type Spelt } from '../names/Spelling';
import { Held, useLate } from '../names/late';
import { TooLong } from '../names/TooLong';
import { noAnswer } from '../../shared/noAnswer';
import { NOTE_BOX, tooManyLetters } from '../../shared/noteLimit';
import { WhoIsIt } from './WhoIsIt';
import { isHere, onlyHarm } from './onPhone';
import { feedbackForms, forget, written } from './forms';
import { compose, inClassToday, tellApart } from './model';
import { oneNumber } from './oneSend';
import { saveForOwner, sendApproved } from './send';
import { dayIn, foresee } from './service';
import { choosePane } from './feedbackPane';
import { SavedNotes } from './SavedNotes';
import { askOwner, giveBackSeen } from './ownerReview';
import { usePeople } from './usePeople';

type Kid = { id: string; name: string; left?: boolean };
/** Something may have gone: the title no longer says that nothing is sent. */
const Perhaps = createContext<(on: boolean) => void>(() => undefined);
export function ReviewScreen({ params }: { params: Params }) {
  const { t } = useLook(), here = usePeople(params.from === 'form'), spelt = useSpellings(here.academy), [perhaps, setPerhaps] = useState(false); // settled before a button is drawn
  const owns = appRole(here.role) === 'Owner'; useEffect(() => { if (owns && here.academy) foresee(here.academy); }, [owns, here.academy]);
  return <Perhaps.Provider value={setPerhaps}><Page title={t('review.review-and-approve')} sub={t(perhaps ? 'review.read-below' : 'review.nothing-is-sent-yet')}>
    {here.failed ? <ErrorCard onRetry={here.reload} /> : !here.people || !spelt.settled ? <Loading /> : params.from === 'form' ? <FromForm params={params} here={here} spelt={spelt} /> : params.saved || params.returned ? <Saved here={here} spelt={spelt} id={params.saved ?? params.returned} /> : <Waiting params={params} here={here} spelt={spelt} />}
  </Page></Perhaps.Provider>;
}
type Here = ReturnType<typeof usePeople>;
/** `onRefused`: before the reason is shown. */
const useSending = (onRefused?: (e: unknown) => void) => {
  const { t } = useLook(), { toast } = useShell(), still = useStill(), perhaps = useContext(Perhaps), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), lock = useRef(false);
  const run = async (job: (still: () => boolean) => Promise<void>) => { if (lock.current || justMoved()) return; lock.current = true; setBusy(true); setProblem(''); const here = still(); try { await job(here); perhaps(false); } catch (e) { /* the coach has left: said only where something may have gone */ if (!here()) { if (!(e instanceof Left) && !(e instanceof NameUnanswered && !e.partly)) toast((e as Error).message || t('review.not-sent'), TO_READ_MS); return; } onRefused?.(e); perhaps(mayHaveGone(e)); setProblem((e instanceof Error && e.message) || t('review.not-sent')); } finally { lock.current = false; setBusy(false); } };
  return { busy, problem, run };
};
const TO_READ_MS = 8000;
/** The server knows a name that this screen does not: then nobody says that no child is named (QA-DEF-13493). */
const namesSaid = (problem: string, t: Words) => (['review.group-names-a-child', 'names.unclear'] as const).some(k => problem.includes(t(k)));
/** Families this message waits for: not connected yet. Nothing is said when it could not be read. */
/** Every child of the academy, those who left too: a message may name none of the others. */
const everyoneOf = (here: Here): Kid[] => here.people!.roster.students.map(s => ({ id: s.id, name: s.name, ...(s.archived_at ? { left: true } : {}) }));
function Audience({ child, here, sure = true }: { child: Kid | null; here: Here; /** false: some names could not be checked, so nobody can say that no child is named (QA-DEF-13769). */ sure?: boolean }) { const { t } = useLook(); return <Quiet style={{ marginTop: 11 }}>{child ? t('review.private-to', { student: tellApart(here.people!.roster, { today: dayIn(here.timezone), timezone: here.timezone }, t)(child.id) }) : t(sure ? 'review.group-message-no-child-is-named-parents-must' : 'review.group-message')}</Quiet>; }
/** Said to an invited coach. `waits`: this server shows it to the owner; else the coach has to tell them. */
function ForOwner({ waits }: { waits: boolean }) { const { t } = useLook(), { tab } = useShell(); return <EmptyCard icon="📝" title={t('review.saved-for-the-owner')} message={t(waits ? 'review.owner-sees-it' : 'review.no-parent-has-seen-it')} action={t('common.back-to-today')} onPress={() => tab('today')} />; }
function Nothing() { const { t } = useLook(), { tab } = useShell(); return <EmptyCard icon="💬" title={t('review.nothing-waiting')} message={t('review.nothing-waiting-message')} action={t('feedback.write-feedback')} onPress={() => { choosePane('msg'); tab('feedback'); }} />; }

/** Messages an invited coach saved: for the owner to send, or for that coach to hear about. */
function Saved({ here, spelt, id, none = <Nothing /> }: { here: Here; spelt: Spelt; id?: string; none?: React.ReactElement }) {
  const academy = here.academy ?? '';
  return <SavedNotes spelt={spelt} academy={academy} userId={here.userId} owner={appRole(here.role) === 'Owner'} everyone={everyoneOf(here)} pausedIn={batch => inClassToday(here.people!.roster, batch, dayIn(here.timezone), true).filter(k => k.paused).map(k => k.id)} id={id} none={none} audience={(child, sure) => <Audience child={child} here={here} sure={sure} />} />;
}
function FromForm({ params, here, spelt }: { params: Params; here: Here; spelt: Spelt }) {
  const { t } = useLook(), shell = useShell(), answers = useNameAnswers(), refusal = useRefusal(), [first, setFirst] = useState<FirstMessage['how'] | null>(null), { busy, problem, run } = useSending(e => { if (e instanceof FirstMessage) setFirst(e.how); if (e instanceof NameUnanswered && message) answers.add(message.text, e.words, child?.id); }), late = useLate(busy), { userId, timezone } = here, academy = here.academy ?? '', roster = here.people!.roster, today = dayIn(timezone);
  const sends = appRole(here.role) === 'Owner', [saved, setSaved] = useState<'' | 'waits' | 'tell'>('');
  const stands = written(userId, academy, params.batch ?? ''), /** The way of writing Preview was pressed in: words that are heard meanwhile turn the form to Voice (QA-DEF-15080). */ way = params.way === 'type' || params.way === 'quick' ? params.way : stands.form.mode, now = { ...stands, form: { ...stands.form, mode: way } }, kids = inClassToday(roster, params.batch ?? '', today), child = kids.find(k => k.id === now.form.who) ?? null;
  // Exactly what the form showed: nothing is chosen again here (V6-R-24).
  const message = now.offered ? compose(now.form, now.offered, child?.name ?? null, t) : null;
  if (saved) return <ForOwner waits={saved === 'waits'} />;
  // The child left the class while the message was being written: it is not turned into a group message.
  if (!message || !kids.length || (now.form.who && !child)) return <Nothing />;
  // A word that may be a child's name is asked before anything can be approved (V6-R-27).
  const names = answers.of(message.text, namesInNote({ scope: child ? 'student' : 'batch', studentId: child?.id ?? null, text: message.text }, everyoneOf(here), message.starts, message.own), child?.id);
  const unchecked = (under: boolean) => <NotChecked spelt={spelt} under={under} items={[{ text: message.text, child: child?.id }]} everyone={everyoneOf(here)} />;
  const about = `${child?.id ?? ''} ${message.text}`, place = late(about, !names.ready, !uncheckedIn(spelt, [{ text: message.text }], everyoneOf(here)).length);
  const stops = <><NameQuestion text={message.text} to={child?.id} names={names} answers={answers} />{names.stopped && <Banner>{refusal(t(child ? 'review.names-another-child' : 'review.group-names-a-child'), names.named)}</Banner>}</>;
  /** `anyway`: the coach has read what became of the first message, and sends these words as one of their own. */
  const send = (anyway = false) => run(async still => {
    if (names.next) throw new Error(t('names.answer-first'));
    setFirst(null); const quick = way !== 'type';
    const words = { academy, batch: params.batch, child: child?.id ?? null, text: message.text, starts: message.starts, own: message.own, inClass: kids, everyone: everyoneOf(here), skills: quick ? now.form.skills : [], milestone: quick ? now.form.milestone : '', ordinary: names.ordinary };
    const sendId = await oneNumber(feedbackForms, { user: userId, place: academy, batch: params.batch ?? '', now }, words, { anyway, sends }, undefined, t); if (!still()) throw new Left();
    const going = feedbackForms.approve(userId, academy, params.batch ?? '', now, sendId), outgoing = { ...words, id: sendId.id };
    /** What became of the first message is said in the form's own words: here the new ones can still go. */
    const plainly = (e: unknown) => { if (e instanceof FirstMessage && e.how === 'went') feedbackForms.over(userId, academy, sendId.id, { batch: params.batch ?? '', w: now }); else feedbackForms.failed(userId, academy, sendId.id, sends && !mayHaveGone(e)); throw e instanceof FirstMessage ? new FirstMessage(t(e.how === 'went' ? 'review.first-went' : 'review.first-not-known'), e.how) : e; };
    if (!sends) { await saveForOwner(outgoing, undefined, t, still).catch(plainly); if (!still()) { feedbackForms.failed(userId, academy, sendId.id, false); throw new Left(); } const waits = await askOwner(sendId.id, undefined, academy).catch(e => { feedbackForms.failed(userId, academy, sendId.id, false); throw new Error(t(noAnswer(e) ? 'review.owner-not-known' : 'review.not-for-owner')); }); for (const old of [quick ? undefined : now.replaces, sendId.after]) if (old) await giveBackSeen(old).catch(() => undefined); forget(userId, academy, params.batch, going); setSaved(waits ? 'waits' : 'tell'); return; }
    await sendApproved(outgoing, undefined, t, still).catch(plainly);
    forget(userId, academy, params.batch, going); shell.replace('sent', { message: sendId.id, kids: (child ? [child.id] : kids.map(k => k.id)).join() });
  });
  const cannot = busy || !!(names.next ?? names.undo) || tooManyLetters(message.text) > 0;
  return <>
    <Card><Label>{t('common.draft')}</Label><T style={{ marginTop: 6 }}>{message.text}</T></Card>
    <TooLong text={message.text} />
    {(child || names.ready || place.under) && <Held key={about}><Audience child={child} here={here} sure={place.sure && !namesSaid(problem, t)} /></Held>}
    {unchecked(false)}
    {!sends && <Banner>{t('review.the-owner-sends')}</Banner>}
    {!place.under && stops}{(!names.stopped || place.under) && !!problem && problem !== t('names.answer-first') && <Banner>{problem}</Banner>}
    {/* The first message has gone: only a correction is left to send. Nobody knows: the coach may look again, or go on anyway. */}
    <Btn kind="main" title={t(first === 'went' ? 'review.approve-correction' : !sends ? 'review.approve-and-save' : busy ? 'review.sending' : 'review.approve-and-send')} disabled={cannot} onPress={() => { void send(first === 'went'); }} style={{ marginTop: 10 }} />
    {first === 'unknown' && <Btn title={t('review.approve-anyway')} disabled={cannot} onPress={() => { void send(true); }} style={{ marginTop: 10 }} />}
    <Btn title={t('review.edit')} disabled={busy} onPress={shell.back} style={{ marginTop: 10 }} />
    {place.under && stops}{unchecked(true)}
  </>;
}

function Waiting({ params, here, spelt }: { params: Params; here: Here; spelt: Spelt }) {
  const { t } = useLook(), shell = useShell(), academy = here.academy ?? '', /** Heard on this phone: nothing of it is on the server. */ [spoken] = useState(() => { const d = academy && params.batch ? written(here.userId, academy, params.batch).voice?.draft : undefined; return isHere(d) && d.draftId === params.draft ? d : null; }), [drafts, setDrafts] = useState<PendingDraft[] | null>(spoken && [spoken]), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  /** What went, over all drafts of this visit: the last screen speaks of every family, not only of the last draft's (QA-DEF-14605). */
  const went = useRef<{ message: string; kids: string[] } | null>(null), sends = appRole(here.role) === 'Owner', [kept, setKept] = useState<boolean | null>(null), told = useRef(true);
  useEffect(() => {
    if (spoken) return; let live = true; setFailed(false); if (!academy) { setDrafts([]); return; }
    Promise.all([defaultReviewClient().pending(), feedbackForms.waiting(here.userId, academy)]).then(both => both.flat()).then(all => { if (live) setDrafts(all.filter(d => d.academyId === academy && d.items.length).sort((a, b) => Number(b.draftId === params.draft) - Number(a.draftId === params.draft))); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, params.draft, again, spoken]); // eslint-disable-line react-hooks/exhaustive-deps -- the coach is the same as long as the screen stands
  if (failed) return <ErrorCard onRetry={() => setAgain(n => n + 1)} />;
  if (kept !== null) return <ForOwner waits={kept} />;
  if (!drafts) return <Loading />;
  // Lines about harm wait last: neither another note nor the owner's saved messages stand behind them.
  const harm = drafts.filter(d => isHere(d) && onlyHarm(d)), notes = drafts.filter(d => !harm.includes(d)), asked = harm.filter(d => d.draftId === params.draft);
  const remove = (d: PendingDraft) => { feedbackForms.gone(here.userId, academy, d.draftId); seen.outdate('today '); if (asked.length) shell.tab('today'); else setDrafts(drafts.filter(x => x !== d)); };
  const mine = (all: PendingDraft[]) => all.map(d => <React.Fragment key={d.draftId}>{d.items.map(i => <OnlyForYou key={i.id} text={i.text} sends={sends} here />)}<Btn title={t('rev.remove')} onPress={() => remove(d)} style={{ marginTop: 10 }} /></React.Fragment>);
  if (asked.length) return <>{mine(asked)}</>;
  if (!notes[0]) return <><Saved here={here} spelt={spelt} none={harm.length ? <></> : undefined} />{mine(harm)}</>;
  const done = (d: PendingDraft, result: Done | null) => {
    if (isHere(d)) { feedbackForms.sent(here.userId, academy, d.draftId); /* what is about harm in it waits on */ seen.outdate('today '); /* Home counts it no longer */ } else feedbackForms.gone(here.userId, academy, d.draftId); /* what is typed in that class stays */ const left = notes.length - 1;
    if (result) went.current = { message: result.message, kids: [...new Set([...(went.current?.kids ?? []), ...result.kids])] };
    if (result && !result.waits) told.current = false;
    // Voice opened its own draft; "one by one" goes on to the next.
    if (params.draft || !left) { if (went.current && !sends) setKept(told.current); else if (went.current) shell.replace('sent', { message: went.current.message, kids: went.current.kids.join() }); else shell.tab('today'); return; }
    setDrafts(drafts.filter(x => x !== d)); if (result) shell.toast(left === 1 ? t(sends ? 'review.one-more' : 'review.saved-one-more') : t(sends ? 'review.count-more' : 'review.saved-count-more', { count: left }));
  };
  return <OneDraft key={notes[0].draftId} draft={notes[0]} here={here} spelt={spelt} onDone={r => done(notes[0], r)} />;
}
/** `here`: it is on this phone and nowhere else. */
function OnlyForYou({ text, sends, here }: { text: string; sends: boolean; here: boolean }) {
  const { t } = useLook(); return <View><Card><Label>{t('review.only-for-you')}</Label><T style={{ marginTop: 6 }}>{text}</T></Card><Banner>{sends ? t('review.never-sent') : `${t('review.never-sent')} ${t('review.tell-the-owner')}`}</Banner>{here && <Quiet style={{ marginTop: 6 }}>{t('review.harm-stays')}</Quiet>}</View>;
}

/** `waits`: an invited coach's words are shown to the owner by this server. */
type Done = { message: string; kids: string[]; waits: boolean };
/** The words as they were approved, by draft: a note that was saved but not sent (left, or no answer) goes only with those very words, so they are shown again. */
const approved = new Map<string, Record<string, string>>(); seen.onForget(() => approved.clear());
type Row = { id: string; text: string; child: string | null | undefined; skip: boolean };
function OneDraft({ draft, here, spelt, onDone }: { draft: PendingDraft; here: Here; spelt: Spelt; onDone: (sent: Done | null) => void }) {
  const { t } = useLook(), answers = useNameAnswers(), refusal = useRefusal(), [gone, setGone] = useState<string[]>([]), { busy, problem, run } = useSending(e => { if (e instanceof FirstMessage && e.how === 'went') setGone(all => [...all, e.item]); const about = e instanceof NameUnanswered && rows.find(r => r.id === e.item); if (about) answers.add(about.text.trim(), (e as NameUnanswered).words, about.child); }), late = useLate(busy), academy = here.academy ?? '', kids = useMemo(() => inClassToday(here.people!.roster, draft.batchId, dayIn(here.timezone), true), [here.people, here.timezone, draft.batchId]);
  const [rows, setRows] = useState<Row[]>(() => { const settled = written(here.userId, academy, draft.batchId).voice; const known = settled?.draft.draftId === draft.draftId ? settled.settled : {};
    return draft.items.map(i => ({ id: i.id, text: approved.get(draft.draftId)?.[i.id] ?? i.text, child: i.scope === 'batch' ? null : known[i.id] ?? i.studentId ?? undefined, skip: isSafetyFlag(i.flag) })); });
  const sends = appRole(here.role) === 'Owner', [editing, setEditing] = useState(false), change = (id: string, part: Partial<Row>) => setRows(all => all.map(r => r.id === id ? { ...r, ...part } : r));
  const going = rows.filter(r => !r.skip), unsettled = going.some(r => r.child === undefined || (r.child !== null && !kids.some(k => k.id === r.child)));
  const namesOf = (r: Row) => answers.of(r.text.trim(), r.child === undefined ? { certain: false, ask: [] } : namesInNote({ scope: r.child ? 'student' : 'batch', studentId: r.child, text: r.text.trim() }, everyoneOf(here)), r.child), asking = going.some(r => { const n = namesOf(r); return !!(n.next ?? n.undo); });
  const send = () => run(async still => {
    if (going.some(r => namesOf(r).next)) throw new Error(t('names.answer-first'));
    if (unsettled) throw new Error(t('review.choose-who-first'));
    const items: ReviewItem[] = rows.map(r => { const was = draft.items.find(i => i.id === r.id)!; return { id: r.id, studentId: r.child ?? null, text: r.text, scope: was.scope, flag: was.flag, decision: r.skip ? 'skip' : 'approve', assign: !isHere(draft) && !r.skip && was.scope !== 'batch' && was.studentId !== r.child }; });
    let waits = true; approved.set(draft.draftId, Object.fromEntries(going.map(r => [r.id, r.text])));
    await approveVoiceDraft({ academy, batch: draft.batchId, draftId: isHere(draft) ? null : draft.draftId, items, batchStudents: kids, everyone: everyoneOf(here), ordinary: Object.fromEntries(going.map(r => [r.id, namesOf(r).ordinary])), t, still,
      ...(!sends && { saveOnly: true, saved: async (id: string) => { if (!await askOwner(id, undefined, academy)) waits = false; } }) }); // only the owner sends to families (V6-R-24)
    approved.delete(draft.draftId); messageWent(); onDone({ waits, message: going[0].id, kids: going.some(r => r.child === null) ? kids.filter(k => !k.paused || going.some(r => r.child === k.id)).map(k => k.id) : going.map(r => r.child!) });
  });
  const unchecked = (under: boolean) => <NotChecked spelt={spelt} under={under} items={going} everyone={everyoneOf(here)} />;
  const placeOf = (r: Row, names: ReturnType<typeof namesOf>) => late(`${r.id} ${r.child ?? ''} ${r.text}`, !names.ready, !uncheckedIn(spelt, [{ text: r.text }], everyoneOf(here)).length);
  const stops = (r: Row, names: ReturnType<typeof namesOf>) => <React.Fragment key={r.id}>{!editing && <NameQuestion text={r.text.trim()} to={r.child} names={names} answers={answers} />}{names.stopped && <Banner>{refusal(t(r.child ? 'review.names-another-child' : 'review.group-names-a-child'), names.named)}</Banner>}</React.Fragment>;
  const close = () => run(async () => { if (!isHere(draft)) await discardVoiceNote(draft.noteId, undefined, t); onDone(null); });
  return <>
    {rows.map(r => { const item = draft.items.find(i => i.id === r.id)!, child = kids.find(k => k.id === r.child) ?? null, names = namesOf(r), place = placeOf(r, names);
      if (isSafetyFlag(item.flag)) return <OnlyForYou key={r.id} text={item.text} sends={sends} here={isHere(draft)} />;
      if (r.skip) return <Card key={r.id} onPress={() => change(r.id, { skip: false })}><Quiet>{t(gone.includes(r.id) ? 'review.left-out-gone' : 'review.left-out')}</Quiet></Card>;
      return <View key={r.id}><Card><Label>{t('common.draft')}</Label>
        {editing ? <View style={{ marginTop: 6 }}><FieldBox showLabel={false} label={child ? t('review.message-for', { student: tellApart(here.people!.roster, { today: dayIn(here.timezone), timezone: here.timezone }, t)(child.id) }) : t('common.whole-group')} value={r.text} onChangeText={text => change(r.id, { text })} multiline numberOfLines={5} maxLength={NOTE_BOX} editable={!busy} /><LaterLink top={6} title={t('review.leave-out')} onPress={() => change(r.id, { skip: true })} /></View>
          : <T style={{ marginTop: 6 }}>{r.text}</T>}</Card>
        <TooLong text={r.text} />{!!item.flag && <Banner>{t('review.check-the-wording')}</Banner>}
        {r.child === null || child ? (child || names.ready || place.under) && <Held key={r.text}><Audience child={child} here={here} sure={place.sure && !namesSaid(problem, t)} /></Held> : <WhoIsIt text={r.text} kids={kids} shown={tellApart(here.people!.roster, { today: dayIn(here.timezone), timezone: here.timezone }, t)} onPick={id => change(r.id, { child: id })} />}
        {!place.under && stops(r, names)}</View>; })}
    {!editing && unchecked(false)}
    {!!problem && problem !== t('names.answer-first') && <Banner>{problem}</Banner>}
    {!sends && !!going.length && <Banner>{t('review.the-owner-sends')}</Banner>}
    {going.length ? <Btn kind="main" title={t(!sends ? 'review.approve-and-save' : busy ? 'review.sending' : 'review.approve-and-send')} disabled={busy || editing || asking || going.some(r => tooManyLetters(r.text) > 0)} onPress={() => { void send(); }} style={{ marginTop: 10 }} />
      : <><Quiet style={{ marginTop: 11 }}>{t('review.nothing-to-send')}</Quiet><Btn kind="main" title={t('review.close')} disabled={busy} onPress={() => { void close(); }} style={{ marginTop: 10 }} /></>}
    {rows.some(r => !isSafetyFlag(draft.items.find(i => i.id === r.id)!.flag)) && <Btn title={t(editing ? 'review.done' : 'review.edit')} disabled={busy} onPress={() => setEditing(v => !v)} style={{ marginTop: 10 }} />}
    {going.map(r => { const names = namesOf(r); return placeOf(r, names).under && stops(r, names); })}{!editing && unchecked(true)}
  </>;
}
