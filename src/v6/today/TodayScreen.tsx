// V6-SCR-15, route `today`: reads the coach's facts and wires every control to where V6 sends it.
import { feedbackForms } from '../students/forms';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { sharingEntitlements } from '../../sharing/entitlements';
import type { ShareRole } from '../../sharing/types';
import { appRole } from '../../auth/role';
import { useLook } from '../../ui/v6/look';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { useStill } from '../../ui/v6/still';
import { TabScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import { seen } from '../shell/seen';
import { lastSpellings, newestSpellings } from '../names/known';
import { useSpellings } from '../names/Spelling';
import { offRead } from '../growth/offRead';
import { anythingWaits, loadWaiting } from '../growth/notifWaiting';
import { guessOfRows, keepGuess, keepType, typeOfRows, useCoachEntry } from '../coachType';
import { endClass, sendAll } from './actions';
import { localParts } from '../../classes/model';
import { putOffBare } from './putOff';
import { TodayBody } from './TodayBody';
import { useDuring } from './useDuring';
import { foresee } from '../students/service';
import { ownRow } from '../memory/days';
import { DraftCard, ReviewCard } from '../memory/parts';
import { drafts, useDraftReview } from '../review/drafts';
import { homeStands } from '../../start/stands';
import { buildToday } from './model';
import { useToday } from './useToday';

export function TodayScreen() {
  const auth = useAuth(), shell = useShell(), still = useStill(), { t } = useLook();
  const academy = auth.academy, role = appRole(academy), userId = auth.session?.user.id ?? '';
  const { view: plain, rows, failed, reload, later, sure, over } = useToday(academy?.id ?? null, userId, academy?.timezone ?? 'Asia/Kolkata', role === 'Owner');
  const during = useDuring(plain, userId, academy?.id ?? '', useCallback(() => shell.toast(t('today.tick-not-saved')), [shell, t])), ended = plain?.lately ? plain.ended!.id : null, saved = !!ended && !!during.rows && !!ownRow(during.rows, ended)?.review;
  const draft = useDraftReview(userId, academy?.id ?? '');
  /** The card of the class that just ended: to review, begun, or reviewed. */
  const reviewCard = () => {
    if (draft) return <DraftCard top={12} name={draft.class.name} startsAt={draft.class.startsAt} timeZone={rows!.timezone} onContinue={() => shell.review({ class: { sessionId: draft.class.session, batchId: draft.class.batch }, start: 'resume' })} onDiscard={() => void drafts.discard(userId)} />;
    const c = plain!.ended!, at = { class: { sessionId: c.id, batchId: c.batch_id } }, row = during.rows ? ownRow(during.rows, c.id) : null;
    return <ReviewCard top={12} name={rows!.batches.find(b => b.id === c.batch_id)?.name ?? ''} startsAt={c.starts_at} timeZone={rows!.timezone} notes={row?.review ? row.notes.length + row.reflections.length : null} waits={row?.waits} moments={new Set(row?.notes.map(n => n.capture ?? n.id)).size}
      onReview={() => shell.review(at)} onTalk={() => shell.review({ ...at, start: 'talk' })} onOpen={() => shell.go('crec', { session: c.id })} />;
  };
  // With what is known about its review, a class that just ended stays until it is reviewed and the parents were told.
  const view = useMemo(() => (plain && rows && ended && during.rows ? buildToday(rows, new Date(), new Set(saved ? [ended] : [])) : plain), [plain, rows, ended, during.rows, saved]);
  // Worked out from these facts, never asked (V6-R-36). Its words are here before the cards are, so none changes in front of the coach.
  const type = useMemo(() => (rows && view ? typeOfRows(rows, role, view.facts.daysAway, new Date()) : null), [rows, view, role]), { entry, ready } = useCoachEntry(type);
  useEffect(() => { if (rows && academy && role === 'Owner') keepGuess(userId, academy.id, guessOfRows(rows, new Date())); }, [rows, academy?.id, role, userId]); // eslint-disable-line react-hooks/exhaustive-deps -- an academy is told by its id
  useEffect(() => { if (rows && view && academy) keepType(userId, academy.id, type); }, [type, rows, view, academy?.id, userId]); // eslint-disable-line react-hooks/exhaustive-deps -- an academy is told by its id
  const [busy, setBusy] = useState(false), lock = useRef(false), [endedHere, setEnded] = useState<readonly string[]>([]), [ending, setEnding] = useState<string | null>(null);
  useSpellings( /* read ahead of the button */ academy && role === 'Owner' && (rows?.forOwner?.length || rows?.drafts.some(d => d.items.length)) ? academy.id : null);
  // The bell asks the same question as Notifications. Updates already on this screen light it at once, whatever becomes of the other reads;
  // a failed read otherwise leaves it as it was.
  useEffect(() => {
    if (!academy || !rows) return;
    let live = true;
    const here = rows.drafts.some(d => d.items.length) || !!rows.forOwner?.length;
    if (here) shell.setWaiting(true);
    loadWaiting(academy.id, appRole(academy) === 'Owner', undefined, sharingEntitlements(academy.role as ShareRole).identityAssets, off => offRead.fresh(userId, off)).then(w => { if (live) shell.setWaiting(here || anythingWaits(w)); }, () => undefined);
    return () => { live = false; };
  }, [academy?.id, rows]); // eslint-disable-line react-hooks/exhaustive-deps -- asked again whenever Today reads afresh
  const once = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await work(); } finally { lock.current = false; setBusy(false); }
  };
  const approve = () => once(async () => {
    if (!academy || !rows) return; const here = still(), asked = JSON.stringify([rows.drafts, rows.forOwner]);
    // Still what Home showed before: only what the server has now may go, and only what the coach has read.
    const now = await sure(); if (!here()) return; if (!now) { shell.toast(t('today.send-failed')); return; }
    if (JSON.stringify([now.drafts, now.forOwner]) !== asked) { if (now.drafts.some(d => d.items.length) || now.forOwner?.length) shell.go('review'); return; }
    // Not read yet: a moment for the answer. Not known after that, for whatever reason: sendAll opens Review where that has to be said (QA-DEF-13780).
    const before = lastSpellings.get(academy.id), known = before && !before.unread ? before : (await newestSpellings(academy.id)).s; if (!here()) return;
    if (rows.forOwner?.length) seen.drop(`notes ${academy.id} true`); // what Review remembers of them
    foresee(academy.id);
    const r = await sendAll({ academyId: academy.id, drafts: now.drafts, saved: now.forOwner, kids: now.draftKids, everyone: now.everyone, owner: appRole(academy) === 'Owner', spellings: known, t, still: here, gone: draft => feedbackForms.gone(userId, academy.id, draft) });
    if ('left' in r) return;
    if (r.ok) { reload(); shell.go('sent', { kids: r.children.join() }); }
    else if ('review' in r) shell.go('review');
    else { shell.toast(r.message ?? t(r.partly ? 'today.partly-sent' : 'today.send-failed')); reload(); }
  });
  const end = (sessionId: string) => once(async () => {
    setEnding(sessionId);
    if ((await endClass(sessionId)).ok) { setEnded(e => [...e, sessionId]); over(sessionId); } else shell.toast(t('today.end-failed'));
    setEnding(null); reload();
  });
  useEffect(() => { if (failed) homeStands(); }, [failed]); // else TodayBody says it, with its lesson
  return <TabScreen>
    {failed ? <ErrorCard onRetry={reload} /> : !view || (type && !ready) || !during.ready ? <Loading />
      : <>{/* It may be another coach's class: none is offered until that is known. */ view.unsure && <ErrorCard part onRetry={reload} />}<TodayBody reload={reload} view={view} asked={rows!.asked ?? 0} entry={type && entry} teach={rows!.teach} userId={userId} owns={role === 'Owner'} grows={role !== 'Coach'} busy={busy} ending={ending} ended={endedHere} during={during} record={shell.record} review={{ card: ended ? reviewCard() : null, saved }} go={shell.go} tab={shell.tab} onApprove={() => void approve()} onEnd={id => void end(id)} onLater={() => { if (academy && !view.next) putOffBare.add(userId, academy.id, localParts(new Date().toISOString(), academy.timezone).date); later(); shell.go('notif'); shell.toast(t('today.will-ask-again')); }} /></>}
  </TabScreen>;
}
