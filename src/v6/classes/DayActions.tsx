// The actions of one chosen class, used by Classes and by Change a class (V6-R-21, V6-R-22, V6-FIX-12), and the sheets they open.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { CANCEL_REASON_MAX, CANCEL_REASON_MIN } from '../../classes/cancel';
import { eligibleStudents, localParts, wallTime } from '../../classes/model';
import { noticeKey } from '../../classes/unwell';
import type { AppTextKey } from '../../library';
import { Btn, Chip, ErrorText, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Chips, Label, ListRow, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { Left, always, useStill } from '../../ui/v6/still';
import { useShell } from '../shell/context';
import { classTime } from '../today/model';
import { dayText } from '../week/text';
import { TimeBox, TimeRow, useTimeRow } from '../week/TimeRow';
import { asksForAnswer, tooMany, unanswered } from '../../shared/nameAnswers';
import { newestSpellings } from '../names/known';
import { NotChecked, useSpellings, type Spelt } from '../names/Spelling';
import { notChecked } from '../../shared/ownSpelling';
import { NameQuestion, useNameAnswers, useAskOnPress, useRefusal } from '../names/NameQuestion';
import { actionsFor, addDays, clashAt, reviewedBy, namesForGroup, classesOf, dateNumber, dayOf, type ClassAction, type OneClass } from './model';
import { classWhen, familiesWhen } from '../../classes/scheduleNotice';
import { type Attempt, type Sent, askedByServer, cancelOne, cancelWords, moveOne, moveWords, NotKnown, openMessage, openPost, problem, restoreOne, restoreWords, sendToFamilies, tellFamilies } from './service';
import type { Classes } from './useClasses';

const NAMES: Record<ClassAction, AppTextKey> = { feedback: 'classes.provide-feedback', broadcast: 'classes.send-broadcast-message', cancel: 'classes.cancel-the-class', move: 'classes.reschedule', tell: 'classes.tell-parents', restore: 'classes.put-it-back' };
const MESSAGE_MAX = 500, DAYS_AHEAD = 14;
type Props = { c: OneClass; data: Classes };

type Opened = Exclude<ClassAction, 'feedback'>;
export function DayActions({ c, data, top = 11, onOpen }: Props & { top?: number; onOpen: (action: Opened, c: OneClass) => void }) {
  const { t } = useLook(), shell = useShell(), list = actionsFor(c, data.manages).filter(a => a !== 'broadcast' || data.teaches);
  const feedback = () => { const of = data.rows && reviewedBy(classesOf(data.rows, data.now), c); if (of) shell.review({ class: { sessionId: of.id, batchId: of.batchId } }); else shell.go('feedback', { batch: c.batchId, session: c.id }); };
  return <Card item={c.id} top={top}><Label>{t('classes.change-name-time', { name: c.name, time: c.hours })}</Label><Quiet style={{ marginTop: 2, marginBottom: 6 }}>{t(c.untold && !c.over && !c.begun ? 'classes.parents-not-told-yet' : 'classes.parents-are-told-only-after')}</Quiet>
    {list.map((a, i) => <ListRow key={a} title={t(NAMES[a])} right="›" last={i === list.length - 1} onPress={() => (a === 'feedback' ? feedback() : onOpen(a, c))} />)}</Card>;
}
const SHEETS: Record<Opened, (p: SheetProps) => React.ReactElement> = { broadcast: MessageSheet, cancel: CancelSheet, move: MoveSheet, tell: TellSheet, restore: RestoreSheet };
/** The sheet of a chosen class. A screen draws it beside its list, never inside: a class that is moved leaves its day, and its sheet, with what the coach still has to hear, must not go with it (review P267).
 *  The sheet follows the class as it is read, so parents never hear a time that another phone has changed. From the press on it keeps the class as it was, until it is known what became of it. */
export function useSheets(data: Classes) {
  const spelt = useSpellings(data.academyId || null), [open, setOpen] = useState<{ action: Opened; c: OneClass; on: string; held: boolean } | null>(null), shut = useCallback(() => setOpen(null), []);
  const now = open && !open.held && data.rows ? classesOf(data.rows, data.now).find(x => x.id === open.c.id) : null, c = now ?? open?.c, shown = useRef(c); shown.current = c;
  const hold = useCallback((held: boolean) => setOpen(o => o && { ...o, c: shown.current ?? o.c, held }), []), One = open && SHEETS[open.action];
  return { /** The day a sheet was opened on, '' when none is. */ on: open?.on ?? '', open: (action: Opened, of: OneClass) => setOpen({ action, c: of, on: data.today, held: false }), sheet: One && c ? <One c={c} data={data} spelt={spelt} onClose={shut} hold={hold} /> : null };
}

/** Every child of the academy, those who left too: a message to a class names none of them. */
const everyone = (data: Classes) => data.rows?.students ?? [];
/** What is said instead where a message did not reach the parents of every child: nobody, or some (QA-DEF-14600). */
const REACHED = {
  'classes.cancelled-and-told': ['classes.cancelled-nobody', 'classes.cancelled-some'], 'classes.moved-and-told': ['classes.moved-nobody', 'classes.moved-some'],
  'classes.back-and-told': ['classes.back-nobody', 'classes.back-some'], 'classes.sent-to-parents': ['classes.sent-nobody', 'classes.sent-some'],
} as const satisfies Partial<Record<AppTextKey, readonly [AppTextKey, AppTextKey]>>;
const TO_READ_MS = 8000; // it asks the coach to do something
/** One write at a time; a refusal keeps the sheet and what was typed. */
function useWork({ c, data, onClose, hold }: SheetProps) {
  const { t } = useLook(), { toast } = useShell(), [busy, setBusy] = useState(false), [error, setError] = useState(''), [opened] = useState(() => Date.now()), [say] = useState(() => t), lock = useRef(false), [attempt] = useState<Attempt>(() => ({ unsure: false })), { reload } = data;
  const still = useStill(), backs = useRef(0), pause = useCallback(() => { backs.current++; }, []);
  useEffect(() => () => { if (attempt.unsure) reload(); }, [attempt, reload]); // put away without knowing: the class is read again

  const run = async (change: ((attempt: Attempt, still: () => boolean) => Promise<boolean>) | null, tell: ((still: () => boolean) => Promise<Sent>) | null, done: keyof typeof REACHED | 'classes.cancelled' | 'classes.moved' | 'classes.back', /** When the server asks about a word: finds the word. false: it does not say which. */ ask?: () => Promise<boolean>, /** How many children the message is for. */ all = c.students.length, /** The words that go to families, judged once more with the newest spellings before anything is changed. */ check?: { texts: string[]; ordinary: string[]; ask: () => void; /** The coach typed them on this sheet and can change them. */ typed?: true }) => {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); const open = still(), at = backs.current, here = () => open() && at === backs.current, free = () => { lock.current = false; setBusy(false); };
    /** Why the words may not go, by what is known now: the screen then shows the word itself. */
    const stops = async () => {
      if (!check) return ''; const { s, fresh } = await newestSpellings(data.academyId), kids = everyone(data).filter(k => !k.archived_at), found = check.texts.map(x => namesForGroup(x, everyone(data)));
      if (found.some(f => f.certain)) return 'named'; if (unanswered(found.flatMap(f => f.ask), check.ordinary).length) { check.ask(); return 'ask'; }
      return !fresh && check.texts.some(x => notChecked(x, kids, s).length) ? 'unread' : ''; // what somebody may have written for these children is not known
    };
    // A class is not cancelled or moved with words that parents then cannot be told (QA-DEF-13759), nor after "Not now".
    if (change && tell) { const why = await stops(); if (!here()) { free(); return; } if (why) { if (why === 'unread') setError(t('names.not-read-yet')); else reload(); free(); return; } } // read again: a class named after a child is "your class" from now on
    if (change) hold(true);
    try {
      const owed = change ? await change(attempt, here) : true; let told = true, full = false, sent: Sent = {}; // not owed: another phone has told them already
      // Once the class is changed its families hear it, also after "Not now". If the message fails, the class says so and offers it again.
      if (tell && owed) try { sent = await tell(change ? always : here); } catch (e) { if (!change) throw e; told = false; full = tooMany(e); }
      if (sent.told === false && sent.recipients) told = false; // an older message was found under this key: what the class is now still has to be told
      if (open()) onClose(); /* else another sheet may be open by now */ const few = told && done in REACHED && sent.recipients != null && sent.recipients < all ? REACHED[done as keyof typeof REACHED][sent.recipients ? 1 : 0] : null;
      const unknown = !!tell && owed && told && sent.recipients == null; // the answer was lost: nobody knows how many have it (QA-DEF-13772)
      if (few) toast(t(few, { told: sent.recipients!, all }), TO_READ_MS); else if (unknown) toast(t('classes.told-how-many-unknown'), TO_READ_MS); else if (full) toast(t('classes.changed-but-too-many'), TO_READ_MS); else toast(t(told ? done : 'classes.changed-but-not-told')); reload();
    } catch (e) {
      if (open() && e instanceof Left) { if (attempt.unsure) setError(t('classes.not-known')); else if (change) hold(false); free(); return; } // the coach was asked whether to leave, and stays
      if (!open()) { if (e instanceof NotKnown) toast(t(problem(e)), TO_READ_MS); if (change) reload(); return; } // put away: only what may have gone all the same is said
      const word = asksForAnswer(e) && !!ask && await ask(); const why = problem(e), shown = why === 'classes.names-a-child' && await stops() === 'named'; if (shown && !change) reload(); setError(shown ? '' : t(asksForAnswer(e) && !word ? 'names.unclear' : why === 'classes.names-a-child' && !change && !check?.typed ? 'classes.notice-names-a-child' : why)); if (change) { if (!attempt.unsure) hold(false); reload(); } } // what stands behind the sheet is true again
    free();
  };
  // `say`: the wording as it was when the sheet opened. New wording that arrives meanwhile would change the key, and a retry would send twice.
  return { busy, error, opened, say, run, pause };
}
/** What parents will read, word for word, above the button that approves it. */
function Exactly({ text }: { text: string }) { const { t } = useLook(); return <Card top={12}><Label>{t('classes.parents-will-read')}</Label><Quiet style={{ marginTop: 4 }}>{text}</Quiet></Card>; }
/** Whose names could not be checked in these words. Known before the buttons are drawn it stands above them, else under them, so that none moves (P284). */
function Unchecked({ text, place = text, spelt, data, children }: React.PropsWithChildren<{ text: string; /** The words as they were before anything stopped them: their room under the buttons stays (QA-DEF-13795). */ place?: string; spelt: Spelt; data: Classes }>) {
  const [late] = useState(!spelt.settled || spelt.late), line = (under: boolean) => !!(under ? place : text) && <NotChecked keep={under} silent={!text} spelt={{ ...spelt, late: late || spelt.late }} under={under} items={[{ text: under ? place : text }]} everyone={everyone(data).map(k => ({ id: k.id, name: k.name, left: !!k.archived_at }))} />;
  return <>{line(false)}{children}{line(true)}</>;
}
function Answers({ yes, onYes, disabled, error, onNo }: { yes: string; onYes: () => void; disabled: boolean; error: string; onNo: () => void }) {
  const { t } = useLook();
  return <View style={{ marginTop: 14, gap: 10 }}>{!!error && error !== t('names.answer-first') && <Banner top={0}>{error}</Banner>}<Btn kind="main" title={yes} disabled={disabled} onPress={onYes} /><Btn title={t('classes.not-now')} onPress={onNo} /></View>;
}
type SheetProps = Props & { spelt: Spelt; onClose: () => void; /** true: keep the class as it is shown now. */ hold: (held: boolean) => void };

/** One key per opened sheet and text: a retry after a lost answer never sends twice, and changed words are a new message. */
function MessageSheet(props: SheetProps) {
  const { c, data, spelt, onClose } = props;
  const { t } = useLook(), [text, setText] = useState(() => openPost(c.batchId)), work = useWork(props), answers = useNameAnswers(), refusal = useRefusal(), clean = text.trim(), names = answers.of(clean, namesForGroup(clean, everyone(data))), named = names.stopped, gap = /\{[^{}]*\}/.test(clean), nobody = !c.students.length, press = useAskOnPress(clean, names);
  // It goes to the children of today, who need not be those of the day of this class.
  const rows = data.rows!, today = eligibleStudents(rows, { ...c.session, starts_at: data.now.toISOString() }, data.timezone);
  return <Sheet visible onClose={onClose} onAsk={work.pause} unsaved={!!clean} title={t('classes.send-broadcast-message')}>
    <Quiet style={{ marginTop: 6, marginBottom: 12 }}>{nobody ? t('classes.no-family-yet') : t('classes.goes-to-every-family', { name: c.name })}</Quiet>
    <FieldBox label={t('classes.your-message')} value={text} onChangeText={setText} multiline numberOfLines={4} maxLength={MESSAGE_MAX} error={named ? refusal(t('classes.names-a-child'), names.named) : gap ? t('classes.fill-the-gap') : null} />
    {!!clean && !named && !gap && <Exactly text={clean} />}
    {!gap && (press.asking || !!names.undo) && <NameQuestion text={clean} names={names} answers={answers} />}
    <Unchecked text={clean && !named && !gap ? clean : ''} place={gap ? '' : clean} spelt={spelt} data={data}><Answers yes={t('classes.approve-and-send')} disabled={work.busy || !clean || named || press.waits || gap || nobody} error={work.error} onNo={onClose} onYes={() => { if (press.press()) void work.run(null, still => sendToFamilies(c.batchId, clean, noticeKey(c.batchId, `${c.id}|${work.opened}`, clean), data.academyId, names.ordinary, still), 'classes.sent-to-parents', async () => { const found = await askedByServer(c.batchId, clean); answers.add(clean, found); press.ask(); return found.length > 0; }, today.length, { texts: [clean], ordinary: names.ordinary, ask: press.ask, typed: true }); }} /></Unchecked>
  </Sheet>;
}
function CancelSheet(props: SheetProps) {
  const { c, data, spelt, onClose } = props;
  const { t } = useLook(), [reason, setReason] = useState(''), work = useWork(props), answers = useNameAnswers(), refusal = useRefusal(), words = cancelWords(c, reason, data.timezone, data.now, work.say, everyone(data)), about = words || reason.trim();
  // One question for a word that stands in the reason and in the message. A name in the reason has to go; one only in the message (the class's own name) stops the message, not the change.
  const inReason = namesForGroup(reason, everyone(data)), inWords = namesForGroup(words, everyone(data)), names = answers.of(about, { certain: inReason.certain || inWords.certain, word: inReason.word ?? inWords.word, ask: [...new Set([...inReason.ask, ...inWords.ask])] });
  const named = names.stopped && (inReason.certain || (!inWords.certain && inReason.ask.includes(names.named ?? ''))), stopped = names.stopped && !named, press = useAskOnPress(about, names), ok = reason.trim().length >= CANCEL_REASON_MIN && !named && !c.begun, tell = !!words && !stopped && !!c.students.length;
  return <Sheet visible onClose={onClose} onAsk={work.pause} unsaved={!!reason.trim()} title={t('classes.cancel-the-class')}>
    <Quiet style={{ marginTop: 6, marginBottom: 12 }}>{t('classes.only-this-date', { when: classWhen(c.session.starts_at, data.timezone) })}</Quiet>
    <FieldBox label={t('classes.reason-for-parents')} value={reason} onChangeText={setReason} maxLength={CANCEL_REASON_MAX} error={named ? refusal(t('classes.names-a-child'), names.named) : null} />
    {ok && tell && <Exactly text={words} />}{ok && stopped && <Banner>{refusal(t('classes.notice-names-a-child'), names.named)}</Banner>}
    {reason.trim().length >= CANCEL_REASON_MIN && !c.begun && (press.asking || !!names.undo) && <NameQuestion text={about} names={names} answers={answers} />}
    <Unchecked text={ok && tell ? words : ''} place={reason.trim().length >= CANCEL_REASON_MIN && !c.begun && c.students.length ? about : ''} spelt={spelt} data={data}><Answers yes={t(tell ? 'classes.cancel-and-tell' : 'classes.cancel-the-class')} disabled={work.busy || !ok || (press.waits && !!names.next)} error={work.error} onNo={onClose} onYes={() => { if (!names.next || press.press()) void work.run((a, still) => cancelOne(c, reason, a, still), tell ? () => tellFamilies(c, words, work.opened, { status: 'cancelled' }, data.academyId, names.ordinary) : null, tell ? 'classes.cancelled-and-told' : 'classes.cancelled', undefined, undefined, { texts: [reason, words], ordinary: names.ordinary, ask: press.ask }); }} /></Unchecked>
  </Sheet>;
}
function MoveSheet(props: SheetProps) {
  const { c, data, spelt, onClose } = props;
  const { t, lib } = useLook(), tz = data.timezone, today = localParts(data.now.toISOString(), tz).date, work = useWork(props), answers = useNameAnswers(), refusal = useRefusal();
  const [date, setDate] = useState(c.date), [start, setStart] = useState(() => localParts(c.session.starts_at, tz).time), time = useTimeRow(start, setStart);
  const length = Date.parse(c.session.ends_at) - Date.parse(c.session.starts_at);
  let from = ''; try { from = wallTime(date, start, tz); } catch { /* a time the clocks skip */ }
  const to = from ? new Date(Date.parse(from) + length).toISOString() : '', same = !!from && Date.parse(from) === Date.parse(c.session.starts_at), past = !!from && Date.parse(from) <= data.now.getTime();
  const clash = from && !same ? clashAt(classesOf(data.rows!, data.now), c.id, from, to) : null, words = from && !same && !past ? moveWords(c, from, tz, data.now, work.say, everyone(data)) : '', names = answers.of(words, c.students.length ? namesForGroup(words, everyone(data)) : { certain: false, ask: [] }), stopped = names.stopped, press = useAskOnPress(words, names), tell = !!words && !stopped && !!c.students.length;
  return <Sheet visible onClose={onClose} title={t('classes.reschedule')}>
    <Quiet style={{ marginTop: 6, marginBottom: 8 }}>{t('classes.only-this-date', { when: classWhen(c.session.starts_at, tz) })}</Quiet>
    <Label>{t('classes.new-day')}</Label>
    <Chips style={{ marginTop: -4, marginBottom: 12 }}>{Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).map(d => <Chip key={d} roomy role="radio" title={`${dayText(lib, dayOf(d))} ${dateNumber(d)}`} on={d === date} onPress={() => setDate(d)} />)}</Chips>
    {/* Picked, never typed (V6-R-61). */}<Label style={{ marginBottom: 6 }}>{t('classes.new-time')}</Label>
    <TimeBox time={time} /><TimeRow time={time} top={10} bottom={0} />
    {(!from || past) && <ErrorText message={t(!from ? 'b_schedule.use-a-time' : 'classes.time-has-gone')} style={{ marginTop: 4 }} />}
    {!!clash && <Banner>{t('classes.clashes-with', { name: clash.name, time: clash.hours })}</Banner>}
    {tell && <Exactly text={words} />}{stopped && <Banner>{refusal(t('classes.notice-names-a-child'), names.named)}</Banner>}{(press.asking || !!names.undo) && <NameQuestion text={words} names={names} answers={answers} />}
    <Unchecked text={tell ? words : ''} place={c.students.length ? words : ''} spelt={spelt} data={data}><Answers yes={t(c.students.length && !stopped ? 'classes.move-and-tell' : 'classes.move-the-class')} disabled={work.busy || !words || (press.waits && !!names.next)} error={work.error} onNo={onClose} onYes={() => { if (!names.next || press.press()) void work.run((a, still) => moveOne(c, from, to, a, still), tell ? () => tellFamilies(c, words, work.opened, { starts_at: from }, data.academyId, names.ordinary) : null, tell ? 'classes.moved-and-told' : 'classes.moved', undefined, undefined, { texts: [words], ordinary: names.ordinary, ask: press.ask }); }} /></Unchecked>
    {!!from && !same && <Quiet center size={12} style={{ marginTop: 8 }}>{`${dayText(lib, dayOf(date))} ${dateNumber(date)} · ${classTime(from, to, tz)}`}</Quiet>}
  </Sheet>;
}
function TellSheet(props: SheetProps) {
  const { c, data, spelt, onClose } = props;
  // A saved reason that names a child is left out: this goes to every family (V6-R-26).
  const { t } = useLook(), work = useWork(props), answers = useNameAnswers(), refusal = useRefusal(), reason = c.session.cancel_reason ?? '', withReason = c.cancelled ? cancelWords(c, reason, data.timezone, data.now, work.say, everyone(data)) : work.say('classes.moved-words', { name: c.toFamilies, when: familiesWhen(c.session.starts_at, data.timezone, everyone(data)) });
  // The reason is judged first: a name in it, by the rule or by the coach, and the message goes without the reason, which cannot be changed here.
  const inReason = namesForGroup(reason, everyone(data)), first = answers.of(withReason, inReason), plain = c.cancelled && !!reason && first.stopped, sentBefore = openMessage(c), words = sentBefore ?? (plain ? cancelWords(c, '', data.timezone, data.now, work.say, everyone(data)) : withReason), names = answers.of(words, namesForGroup(words, everyone(data))), press = useAskOnPress(words, names);
  return <Sheet visible onClose={onClose} title={t('classes.tell-parents')}><Exactly text={words} />{names.stopped && <Banner>{refusal(t('classes.notice-names-a-child'), names.named)}</Banner>}{(press.asking || !!names.undo) && <NameQuestion text={words} names={names} answers={answers} />}
    <Unchecked text={names.stopped ? '' : words} place={words} spelt={spelt} data={data}><Answers yes={t('classes.approve-and-send')} disabled={work.busy || !words || names.stopped || press.waits} error={work.error} onNo={onClose} onYes={() => { if (press.press()) void work.run(null, still => tellFamilies(c, words, work.opened, {}, data.academyId, names.ordinary, undefined, still), 'classes.sent-to-parents', async () => { const found = await askedByServer(c.batchId, words); answers.add(words, found); press.ask(); return found.length > 0; }, undefined, { texts: [words], ordinary: names.ordinary, ask: press.ask }); }} /></Unchecked></Sheet>;
}
function RestoreSheet(props: SheetProps) {
  const { c, data, spelt, onClose } = props;
  // Families hear it is on again only if they were told it was off, or may have been: a message that got no answer (review P267).
  const { t } = useLook(), work = useWork(props), answers = useNameAnswers(), refusal = useRefusal(), told = (c.untold && openMessage(c) === null) || !c.students.length ? '' : restoreWords(c, data.timezone, data.now, work.say, everyone(data)), names = answers.of(told, namesForGroup(told, everyone(data))), stopped = names.stopped, words = stopped ? '' : told, press = useAskOnPress(told, names);
  return <Sheet visible onClose={onClose} title={t('classes.put-it-back')}>
    <Quiet style={{ marginTop: 6 }}>{t('classes.only-this-date', { when: classWhen(c.session.starts_at, data.timezone) })}</Quiet>{!!words && <Exactly text={words} />}{stopped && <Banner>{refusal(t('classes.notice-names-a-child'), names.named)}</Banner>}{(press.asking || !!names.undo) && <NameQuestion text={told} names={names} answers={answers} />}
    <Unchecked text={words} place={told} spelt={spelt} data={data}><Answers yes={t(words ? 'classes.put-back-and-tell' : 'classes.put-it-back')} disabled={work.busy || (press.waits && !!names.next)} error={work.error} onNo={onClose} onYes={() => { if (!names.next || press.press()) void work.run((a, still) => restoreOne(data.academyId, c, data.timezone, a, still), words ? () => tellFamilies(c, words, work.opened, { status: 'scheduled' }, data.academyId, names.ordinary) : null, words ? 'classes.back-and-told' : 'classes.back', undefined, undefined, { texts: [words], ordinary: names.ordinary, ask: press.ask }); }} /></Unchecked></Sheet>;
}
