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
import { StaffView } from '../../ui/StaffView';
import { Body, Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { academyMembers, type Member } from './academyRead';

const SHORT: Record<string, AppTextKey> = { drawing: 'shell.subject-drawing', phonetics: 'shell.subject-phonetics', gymnastics: 'shell.subject-gymnastics', football: 'shell.subject-football' };
export const Academy: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), { toast, go } = shell, { academy, spaces, selectSpace } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const [link, setLink] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), lock = useRef(false), straight = params.part === 'staff', [managing, setManaging] = useState(straight); // from Notifications: Back then leaves
  const id = academy?.id;
  useEffect(() => {
    let live = true; setMembers(null); setFailed(false); setLink('');
    if (id) void academyMembers(supabase, id).then(m => { if (!live) return; if (m) setMembers(m); else setFailed(true); });
    return () => { live = false; };
  }, [id, again]);
  // LinkRequests draws nothing while nobody asks, so its card stays hidden until its own read finds somebody. A decision reads the members again.
  const [asking, setAsking] = useState(false);
  const requests = useMemo(() => ({ rpc: async (name: string, args?: Record<string, unknown>) => {
    const r = await supabase!.rpc(name, args);
    if (name === 'list_academy_link_requests') setAsking(!r.error && Array.isArray(r.data) && r.data.length > 0);
    else if (!r.error && id) void academyMembers(supabase, id).then(m => { if (m) setMembers(m); });
    return r;
  } }), [id]);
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
    let full = false; // the service keeps its reason to itself; the screen says the true one
    const asking = supabase && { rpc: async (name: string, args?: Record<string, unknown>) => { const a = await supabase!.rpc(name, args); full = /too many open invites/i.test(a.error?.message ?? ''); return a; } };
    const r = await inviteService.create(asking, { academy: id, classId: null, profile: null, email: '' });
    lock.current = false; setBusy(false);
    if (!r.ok) { setError(t(full ? 'academy.link-too-many' : 'academy.link-failed')); return; }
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
  if (managing && owner) { const back = () => { if (straight) { shell.back(); return; } setManaging(false); setAgain(n => n + 1); }; return <View style={{ flex: 1 }}><TitleBar title={t('academy.staff-title')} onBack={back} /><Body><StaffView academy={academy} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>; }
  // V6 draws no way from one academy to another (P280 finding 5; ruling P125, 23 Dec 2026): shown only to a coach who belongs to two or more.
  const mine = spaces.length > 1 && <View testID="v6-academies" style={{ marginBottom: 14 }}><Title>{t('academy.your-academies')}</Title>{spaces.map(s => { const open = s.id === academy.id;
    return <ListRow key={s.id} plain={s.role === 'coach' ? t('academy.coach-no-subject', { name: s.name }) : t(`academy.${s.role}-line`, { name: s.name })} label={open ? undefined : t('academy.open-name', { name: s.name })} onPress={open ? undefined : () => { shell.tab('today'); selectSpace(s.id); } /* nothing of the other academy stays behind Back */} right={open ? <Chip on title={t('academy.open-now')} /> : undefined} />; })}</View>;
  return <Page title={t('academy.academy')} sub={academy.name}>
    {mine}
    {failed ? <ErrorCard onRetry={() => setAgain(n => n + 1)} /> : !members ? <Loading /> : <>
      {owner && !!supabase && <Card style={asking ? { marginBottom: 6 } : { display: 'none' }}><LinkRequests key={academy.id} client={requests} academyId={academy.id} /></Card>}
      {members.map((m, i) => <ListRow key={i} plain={words(m)} onPress={owner ? () => setManaging(true) : undefined} />)}
      {/* Only the owner invites (founder decision D-04); the database refuses everyone else. */}
      {owner && <><View style={{ height: 10 }} /><Btn kind="main" title={t('academy.invite-a-coach')} disabled={busy} onPress={() => { void invite(); }} /></>}
      {!!error && <ErrorText message={error} style={{ marginTop: 8 }} />}
      {!!link && <View testID="v6-invite-link"><Card><Title>{t('academy.link-title')}</Title><T selectable size={13} style={{ marginTop: 6 }}>{link}</T><Quiet style={{ marginVertical: 6 }}>{t('academy.link-note')}</Quiet><Btn kind="accent" small title={t(Platform.OS === 'web' ? 'academy.copy-link' : 'academy.share-link')} onPress={() => { void send(); }} /></Card></View>}
      <Quiet style={{ marginTop: 8 }}>{t('academy.you-can-own-an-academy-and-also-join-others')}</Quiet>
    </>}
  </Page>;
};
