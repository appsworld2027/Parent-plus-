// V6-SCR-48 Academy: who teaches here, and the private invite link (OD-8: nobody is added by e-mail address).
// For the owner a line also opens roles, classes, open invites and assistants, which V6 does not draw (05-DECISIONS section 3).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import type { AppTextKey } from '../../library';
import { LinkRequests } from '../../onboarding/LinkRequests';
import { v6SubjectLabel } from '../../onboarding/v6Subjects';
import { buildCoachInviteLink, inviteService } from '../../spaces/links';
import { BottomBar } from '../../ui/v6/bars';
import { Btn, Chip, ErrorText, T, TitleBar } from '../../ui/v6/kit';
import { PICTURE_BASE, useLook } from '../../ui/v6/look';
import { Card, ListRow, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { Staff } from '../extra/Staff';
import { Body, Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { loadMembers, type Member } from './academyRead';
import { isOnline } from '../../ui/useOnline';
import { seen, useReturned } from '../shell/seen';
import { lostConnection } from '../shell/seenStore';

const SHORT: Record<string, AppTextKey> = { drawing: 'shell.subject-drawing', phonetics: 'shell.subject-phonetics', gymnastics: 'shell.subject-gymnastics', football: 'shell.subject-football' };
export const Academy: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), { toast, go } = shell, { academy, spaces, selectSpace } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const [link, setLink] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), lock = useRef(false), straight = params.part === 'staff', [managing, setManaging] = useState(straight); // from Notifications: Back then leaves
  const id = academy?.id, returned = useReturned(), read = useCallback((to: string) => seen.read(`members ${to}`, () => loadMembers(supabase, to)), []);
  useEffect(() => { setMembers(null); setLink(''); }, [id, again]);
  useEffect(() => {
    let live = true; setFailed(false);
    if (id) read(id).then(m => { if (live) setMembers(m); }, () => { if (live) setFailed(true); }); // when the connection returns, what is shown stays until the new answer
    return () => { live = false; };
  }, [id, again, returned, read]);
  // LinkRequests draws nothing while nobody asks, so its card stays hidden until its own read finds somebody. A decision reads the members again.
  const [asking, setAsking] = useState<boolean | 'failed'>(false), [askAgain, setAskAgain] = useState(0);
  const requests = useMemo(() => ({ rpc: async (name: string, args?: Record<string, unknown>) => {
    if (name === 'list_academy_link_requests') { // remembered as the members are; the card is for a server that refused, a lost connection has its own line (review P267)
      const data = await seen.read(`asks ${id}`, async () => { const r = await supabase!.rpc(name, args); if (r.error) throw r.error; return r.data as unknown; }).catch((e: { code?: string }) => { setAsking(e?.code !== 'PGRST202' /* not in this database yet: nobody can ask */ && isOnline(typeof navigator === 'undefined' ? undefined : navigator) && !lostConnection(e) && 'failed'); return null; });
      if (data) setAsking(Array.isArray(data) && data.length > 0); return { data, error: null };
    }
    const r = await supabase!.rpc(name, args);
    if (!r.error && id) { seen.drop(`asks ${id}`); seen.drop(`members ${id}`); void read(id).then(setMembers, () => undefined); }
    return r;
  } }), [id, read]);
  const nameless = (members ?? []).filter(m => m.role === 'assistant' && !m.name); // nobody asks an assistant for a name; a number tells two of them apart
  const words = (m: Member) => {
    if (m.role === 'assistant' && !m.name) return t('academy.assistant-number', { number: nameless.indexOf(m) + 1 });
    const name = m.name || t('academy.no-name');
    if (m.role !== 'coach') return t(`academy.${m.role}-line`, { name });
    const teaches = Object.hasOwn(SHORT, m.subject) ? t(SHORT[m.subject]) : v6SubjectLabel(m.subject) ?? '';
    return teaches ? `${name} · ${teaches}` : t('academy.coach-no-subject', { name });
  };
  const invite = useCallback(async () => {
    if (!id || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    const r = await inviteService.create(supabase, { academy: id, classId: null, profile: null, email: '' });
    lock.current = false; setBusy(false);
    if (!r.ok) { setError(t(r.why === 'limit' ? 'academy.link-too-many' : 'academy.link-failed')); return; }
    setLink(buildCoachInviteLink(PICTURE_BASE || globalThis.location.origin, r.token)); toast(t('academy.invite-link-created'));
  }, [id, t, toast]);
  const send = async () => {
    setError('');
    try {
      if (Platform.OS === 'web') { await globalThis.navigator.clipboard.writeText(link); toast(t('academy.link-copied')); } else await Share.share({ message: link });
    } catch { setError(t('academy.link-not-copied')); }
  };
  if (!academy) return <Page title={t('academy.academy')}><EmptyCard icon="🏫" title={t('academy.no-academy')} message={t('academy.no-academy-message')} action={t('b_academy.name-your-academy')} onPress={() => go('b_academy')} /></Page>;
  const owner = academy.role === 'owner';
  if (managing && owner) { const back = () => { if (straight) { shell.back(); return; } setManaging(false); setAgain(n => n + 1); }; return <View style={{ flex: 1 }}><TitleBar title={t('academy.staff-title')} onBack={() => shell.leave(back)} /><Body><Staff academy={academy} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>; }
  // V6 draws no way from one academy to another (P280 finding 5; ruling P125, 23 Dec 2026): shown only to a coach who belongs to two or more.
  const mine = spaces.length > 1 && <View testID="v6-academies" style={{ marginBottom: 14 }}><Title>{t('academy.your-academies')}</Title>{spaces.map(s => { const open = s.id === academy.id;
    return <ListRow key={s.id} plain={s.role === 'coach' ? t('academy.coach-no-subject', { name: s.name }) : t(`academy.${s.role}-line`, { name: s.name })} label={open ? undefined : t('academy.open-name', { name: s.name })} onPress={open ? undefined : () => { shell.tab('today'); selectSpace(s.id); } /* nothing of the other academy stays behind Back */} right={open ? <Chip on title={t('academy.open-now')} /> : undefined} />; })}</View>;
  return <Page title={t('academy.academy')} sub={academy.name}>
    {mine}
    {failed ? <ErrorCard onRetry={() => setAgain(n => n + 1)} /> : !members ? <Loading /> : <>
      {asking === 'failed' && <ErrorCard part onRetry={() => { setAsking(false); setAskAgain(n => n + 1); }} />}
      {owner && !!supabase && <Card style={asking === true ? { marginBottom: 6 } : { display: 'none' }}><LinkRequests key={`${academy.id} ${askAgain} ${returned}`} client={requests} academyId={academy.id} /></Card>}
      {members.map((m, i) => <ListRow key={i} plain={words(m)} onPress={owner ? () => setManaging(true) : undefined} />)}
      {/* Only the owner invites (founder decision D-04); the database refuses everyone else. */}
      {owner && <><View style={{ height: 10 }} /><Btn kind="main" title={t('academy.invite-a-coach')} disabled={busy} onPress={() => { void invite(); }} /></>}
      {!!error && <ErrorText message={error} style={{ marginTop: 8 }} />}
      {!!link && <View testID="v6-invite-link"><Card><Title>{t('academy.link-title')}</Title><T selectable size={13} style={{ marginTop: 6 }}>{link}</T><Quiet style={{ marginVertical: 6 }}>{t('academy.link-note')}</Quiet><Btn kind="accent" small title={t(Platform.OS === 'web' ? 'academy.copy-link' : 'academy.share-link')} onPress={() => { void send(); }} /></Card></View>}
      <Quiet style={{ marginTop: 8 }}>{t('academy.you-can-own-an-academy-and-also-join-others')}</Quiet>
    </>}
  </Page>;
};
