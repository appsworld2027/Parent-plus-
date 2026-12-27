// V6-SCR-45 Enquiries. A family that writes from the page has no account yet, so an answer goes to the phone number they gave: the coach reads and
// approves the words here, then copies them (a phone: the share sheet) or calls. The app opens no chat itself. Never a child's name, progress or picture.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Share, View } from 'react-native';
import { supabase } from '../../auth/client';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { PICTURE_BASE, useLook } from '../../ui/v6/look';
import { named } from '../../ui/v6/named';
import { Banner, Card, Quiet, Together } from '../../ui/v6/parts';
import { Ask, Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { DraftNotice } from '../classes/DraftNotice';
import { useEmptyLine } from '../coachType/useEmptyLine';
import { useCourse } from '../classes/lesson';
import { useStill } from '../../ui/v6/still';
import { useShell } from '../shell/context';
import { seen, useReturned } from '../shell/seen';
import { Page } from '../shell/Frame';
import { draftAnswer } from './courseAnswers';
import { NameQuestion, useAskOnPress, useNameAnswers, useRefusal } from '../names/NameQuestion';
import { NotChecked, useSpellings, type Spelt } from '../names/Spelling';
import { newestSpellings } from '../names/known';
import { usePeople } from '../students/usePeople';
import { namesForEnquiry } from './enquiryNames';
import { answered, dismiss, loadEnquiries, withCountry, type EnquiryClient, type Row } from './enquiries';

const client = supabase as unknown as EnquiryClient | null, STEP = 20;
type Open = { row: Row; kind: 'reply' | 'invite' };
export function Inbox() {
  const { t } = useLook(), own = useEmptyLine('inbox'), shell = useShell(), [rows, setRows] = useState<Row[] | null>(null), [failed, setFailed] = useState(false), [open, setOpen] = useState<Open | null>(null), [shown, setShown] = useState(STEP), [removing, setRemoving] = useState<Row | null>(null), [busy, setBusy] = useState(false), [kept, setKept] = useState(false);
  const list = usePeople(), spelt = useSpellings(list.academy); // read here, so that the check is ready when a reply opens
  const returned = useReturned(), load = useCallback(() => { setFailed(false); seen.read('inbox', () => loadEnquiries(client)).then(setRows).catch(() => setFailed(true)); }, []);
  useEffect(load, [load, returned]);
  const first = (r: Row) => r.parent_first_name?.trim() || r.child_name;
  // V6 draws no way to take junk off the list (P280 finding 18): one more small button in the row, which asks first.
  const remove = async (r: Row) => {
    setBusy(true); const done = await dismiss(client, r); setBusy(false); setRemoving(null); setKept(!done);
    if (done) { seen.drop('inbox'); setRows(old => old?.filter(x => x.id !== r.id) ?? old); load(); }
  };
  return <Page title={t('inbox.enquiries')} sub={t('inbox.from-your-page')}>
    {kept && <Banner>{t('inbox.not-removed')}</Banner>}
    {failed && !rows ? <ErrorCard onRetry={load} /> : !rows ? <Loading /> : !rows.length ? <EmptyCard icon="💬" title={own?.title ?? t('inbox.none-title')} message={own?.text ?? t('inbox.none')} action={t('inbox.see-my-page')} onPress={() => shell.go('page')} />
      : rows.slice(0, shown).map(r => <Card key={r.id}>
        <T weight={700}>{r.parent_first_name ? t('inbox.name-parent', { name: first(r) }) : first(r)}</T><Quiet>{r.note?.trim() || t('inbox.asked')}</Quiet>
        <Together style={{ marginTop: 10, gap: 4 }}><Btn small rows title={t('inbox.reply')} label={t('inbox.reply-to', { name: first(r) })} onPress={() => setOpen({ row: r, kind: 'reply' })} />
          <Btn small rows kind="main" title={t('inbox.invite-to-connect')} label={named(t('inbox.invite-to-connect'), first(r))} onPress={() => setOpen({ row: r, kind: 'invite' })} />
          <Btn small rows title={t('inbox.remove')} label={t('inbox.remove-name', { name: first(r) })} onPress={() => { setKept(false); setRemoving(r); }} /></Together></Card>)}
    {!!rows && rows.length > shown && <Btn style={{ marginTop: 11 }} title={t('inbox.more')} onPress={() => setShown(n => n + STEP)} />}
    <Ask visible={!!removing} title={removing ? t('inbox.remove-name', { name: first(removing) }) : ''} message={t('inbox.remove-note')} yes={t('inbox.remove')} no={t('inbox.keep')} busy={busy} onNo={() => setRemoving(null)} onYes={() => { if (removing) void remove(removing); }} />
    {open && <Answer key={`${open.row.id}-${open.kind}`} {...open} list={list} spelt={spelt} name={first(open.row)} onClose={(sent, copied) => { setOpen(null); if (copied) shell.toast(t('inbox.copied')); if (sent) void answered(client, open.row).then(load); }} />}
  </Page>;
}
function Answer({ row, kind, name, list, spelt, onClose }: Open & { list: ReturnType<typeof usePeople>; spelt: Spelt; name: string; onClose: (sent: boolean, copied?: boolean) => void }) {
  const { t, coach } = useLook(), phone = withCountry(row.guardian_phone), link = `${globalThis.location?.origin || PICTURE_BASE}/parent`;
  // A question the coach's course knows brings its answer into the draft; the coach reads it, changes it and sends it.
  // An enquiry does not say which class it is about, so a coach of several subjects gets V6's ordinary draft.
  const { pack } = useCourse(), answer = kind === 'reply' && (coach.subjects?.length ?? 1) < 2 ? draftAnswer(row.note ?? '', pack) : null, draft = t(answer ? 'inbox.reply-answer' : kind === 'reply' ? 'inbox.reply-draft' : 'inbox.invite-draft', { name: row.parent_first_name?.trim() || '', subject: coach.subjectName, link, answer: answer ?? '' }).replace(' ,', ',');
  const [typed, setWords] = useState<string | null>(null), words = typed ?? draft, [problem, setProblem] = useState(false);
  const web = Platform.OS === 'web';
  // No child of the academy is named to somebody who is no family here (V6-R-26): refused, or asked about when the button is pressed, as in every message.
  const kids = list.people?.roster.students.map(k => ({ id: k.id, name: k.name, ...(k.archived_at ? { left: true } : {}) })) ?? null, text = words.trim(), judged = () => (kids ? namesForEnquiry(text, row, kids) : { certain: true, ask: [] });
  const answers = useNameAnswers(), refusal = useRefusal(), names = answers.of(text, judged(), row.id), press = useAskOnPress(text, names), [late] = useState(!spelt.settled || spelt.late), [checking, setChecking] = useState(false), [unread, setUnread] = useState<boolean | null>(null) /* the coach's spellings: null not asked again yet */;
  const there = useStill(), backs = useRef(0), still = () => { const open = there(), at = backs.current; return () => open() && at === backs.current; }; // the question whether to leave stops it too (QA-DEF-14901)
  /** The coach's spellings once more. Not known: nothing goes, as with an unread list, because no server checks these words. False also when the coach has left meanwhile. */
  const known = async () => { const here = still(); setChecking(true); const { s } = await newestSpellings(list.academy!); setChecking(false); if (!here()) return false; setUnread(!!s.unread); return !s.unread; };
  const unchecked = (under: boolean) => !!kids && !!text && (under || !names.stopped) && <NotChecked keep={under} silent={names.stopped} spelt={{ ...spelt, late: late || spelt.late }} under={under} items={[{ text }]} everyone={kids} />;
  const approve = async () => {
    if (!kids || !press.press()) return; const here = still();
    // The coach's spellings came late or not at all: once more, just before the words go. Else nothing is waited for: a phone copies only right after the tap.
    if ((!spelt.settled || spelt.late) && unread !== false && list.academy) { if (!await known()) return; if (!answers.of(text, judged(), row.id).ready) { press.ask(); return; } }
    try {
      if (web) { await globalThis.navigator.clipboard.writeText(words.trim()); if (here()) onClose(true, true); } else if ((await Share.share({ message: words.trim() })).action !== Share.dismissedAction) onClose(true);
    } catch { setProblem(true); }
  };
  const call = () => { void Promise.resolve().then(() => Linking.openURL(`tel:${phone}`)).then(() => onClose(true), () => setProblem(true)); };
  return <Sheet visible onAsk={() => { backs.current++; }} unsaved={typed !== null && typed.trim() !== draft.trim() && !!typed.trim()} onClose={() => onClose(false)} title={t(kind === 'reply' ? 'inbox.reply-to' : 'inbox.invite-name', { name })}>
    <Quiet style={{ marginTop: 6 }}>{[row.child_age ? t('inbox.child-age', { age: row.child_age }) : '', phone].filter(Boolean).join(' · ')}</Quiet>
    <View style={{ height: 10 }} /><FieldBox label={t('inbox.draft')} value={words} onChangeText={setWords} multiline numberOfLines={5} maxLength={600} editable={!checking} error={kids && names.stopped ? refusal(t('inbox.names-a-child'), names.named) : null} />{!!answer && <DraftNotice pack={pack} />}<Quiet style={{ marginTop: 8, marginBottom: 12 }}>{t(kind === 'reply' ? 'inbox.reply-note' : 'inbox.invite-note')}</Quiet>
    {list.failed && <><Banner>{t('inbox.names-unread')}</Banner><Btn small title={t('shell.try-again')} onPress={list.reload} style={{ marginBottom: 10 }} /></>}
    {!!kids && unread && <><Banner>{t('inbox.spellings-unread')}</Banner><Btn small title={t('shell.try-again')} disabled={checking} onPress={() => { void known(); }} style={{ marginBottom: 10 }} /></>}
    {!!kids && (press.asking || !!names.undo) && <NameQuestion text={text} to={row.id} names={names} answers={answers} />}{unchecked(false)}
    <Btn kind="main" title={t(web ? 'inbox.approve-copy' : 'inbox.approve-share')} disabled={!text || !kids || names.stopped || press.waits || checking || !!unread} onPress={() => { void approve(); }} />{unchecked(true)}
    <Btn style={{ marginTop: 10 }} title={t('inbox.call', { phone })} onPress={call} />
    <Btn style={{ marginTop: 10 }} kind="ghost" title={t('inbox.not-yet')} onPress={() => onClose(false)} />
    {/* Its room is always kept: the sheet stands on the bottom edge, so a line that comes would move every button (QA-DEF-13793). */}<Quiet style={{ marginTop: 8 }}>{checking || (!kids && !list.failed) ? t('inbox.names-checking') : '\u00a0'}</Quiet>
    {problem && <Quiet style={{ marginTop: 8 }}>{t('inbox.could-not-open', { phone })}</Quiet>}
  </Sheet>;
}
