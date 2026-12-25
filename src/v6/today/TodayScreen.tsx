// V6-SCR-15, route `today`: reads the coach's facts and wires every control to where V6 sends it.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { sharingEntitlements, type ShareRole } from '../../sharing';
import { appRole } from '../../auth/role';
import { useLook } from '../../ui/v6/look';
import { ErrorCard, Loading } from '../../ui/v6/states';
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
import { useToday } from './useToday';

export function TodayScreen() {
  const auth = useAuth(), shell = useShell(), { t } = useLook();
  const academy = auth.academy, role = appRole(academy), userId = auth.session?.user.id ?? '';
  const { view, rows, failed, reload, later } = useToday(academy?.id ?? null, userId, academy?.timezone ?? 'Asia/Kolkata', role === 'Owner');
  // Worked out from these facts, never asked (V6-R-36). Its words are here before the cards are, so none changes in front of the coach.
  const type = useMemo(() => (rows && view ? typeOfRows(rows, role, view.facts.daysAway, new Date()) : null), [rows, view, role]), { entry, ready } = useCoachEntry(type);
  useEffect(() => { if (rows && academy && role === 'Owner') keepGuess(userId, academy.id, guessOfRows(rows, new Date())); }, [rows, academy?.id, role, userId]); // eslint-disable-line react-hooks/exhaustive-deps -- an academy is told by its id
  useEffect(() => { if (rows && view && academy) keepType(userId, academy.id, type); }, [type, rows, view, academy?.id, userId]); // eslint-disable-line react-hooks/exhaustive-deps -- an academy is told by its id
  const [busy, setBusy] = useState(false), lock = useRef(false), [ended, setEnded] = useState<readonly string[]>([]);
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
  // The coach may open the review, or leave, while the names are read: then nothing goes.
  const here = useRef(true); useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const approve = () => once(async () => {
    if (!academy || !rows) return;
    // Not read yet: a moment for the answer. Not known after that, for whatever reason: only Review can say so (QA-DEF-13780).
    const before = lastSpellings.get(academy.id), known = before && !before.unread ? before : (await newestSpellings(academy.id)).s; if (!here.current) return; if (known.unread) { shell.go('review'); return; }
    if (rows.forOwner?.length) seen.drop(`notes ${academy.id} true`); // what Review remembers of them
    const r = await sendAll({ academyId: academy.id, drafts: rows.drafts, saved: rows.forOwner, kids: rows.draftKids, everyone: rows.everyone, owner: appRole(academy) === 'Owner', spellings: known, t });
    if (r.ok) { reload(); shell.go('sent', { kids: r.children.join() }); }
    else if ('review' in r) shell.go('review');
    else { shell.toast(r.message ?? t(r.partly ? 'today.partly-sent' : 'today.send-failed')); reload(); }
  });
  const end = (sessionId: string) => once(async () => {
    if ((await endClass(sessionId)).ok) setEnded(e => [...e, sessionId]); else shell.toast(t('today.end-failed'));
    reload();
  });
  return <TabScreen>
    {failed ? <ErrorCard onRetry={reload} /> : !view || (type && !ready) ? <Loading />
      : <TodayBody reload={reload} view={view} entry={type && entry} teach={rows!.teach} userId={userId} owns={role === 'Owner'} grows={role !== 'Coach'} busy={busy} ended={ended} go={shell.go} tab={shell.tab} onApprove={() => void approve()} onEnd={id => void end(id)} onLater={() => { if (academy && !view.next) putOffBare.add(userId, academy.id, localParts(new Date().toISOString(), academy.timezone).date); later(); shell.go('notif'); shell.toast(t('today.will-ask-again')); }} />}
  </TabScreen>;
}
