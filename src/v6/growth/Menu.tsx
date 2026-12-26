// V6-SCR-46 Menu, route `menu`: who the coach is, and the seven ways on.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { appRole } from '../../auth/role';
import { v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { useLook } from '../../ui/v6/look';
import { Card, LinkCard, Quiet, Title } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { guessFor } from '../coachType';
import { KIND_WORDS, loadKind } from './kind';
import { useRead } from './notifRead';
import { countEnquiries } from './notifWaiting';
import { useCalm } from './useCalm';

export function Menu() {
  const own = useCalm(), { t, coach } = useLook(), home = v6Home([coach.subject]), { go } = useShell(), auth = useAuth();
  const enquiries = useRead(auth.session?.user.id ?? '', () => countEnquiries(), 'enquiries').value ?? 0; // unknown: no number, never a wrong one
  const role = appRole(auth.academy), user = auth.session?.user.id ?? '', type = useRead(`${user}-${auth.academy?.id ?? ''}-${role}`, async () => loadKind(user, auth.academy?.id ?? '', role, supabase as unknown as Parameters<typeof loadKind>[3], guessFor(user, auth.academy?.id ?? '')), 'kind');
  const words = type.value ? t(KIND_WORDS[type.value.kind]) : ' '; // a space keeps the line while it is read, and when it cannot be: never a guess (QA-DEF-14440)
  const items = [['menu.your-page', 'page'], ['menu.enquiries', 'inbox'], [own('common.marketing-kit'), 'kit'], ['menu.growth', 'growth'], ['menu.fees', 'fees'], ['menu.academy', 'academy'], ['menu.settings', 'settings']] as const;
  const offered = items.filter(([, route]) => role !== 'Coach' || route === 'academy' || route === 'settings'); // the rest is the academy owner's (QA-DEF-13435)
  return <Page title={coach.name || t('common.menu')} sub={words}>
    <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><CoachAvatar size={56} /><View style={{ flexShrink: 1 }}><Title>{coach.name}</Title><Quiet>{v6SubjectLabel(coach.subject) ?? t(`b_profile.${home}`)}</Quiet></View></View></Card>
    {offered.map(([title, route]) => <LinkCard key={route} title={route === 'inbox' && enquiries ? t('menu.enquiries-count', { count: enquiries }) : t(title)} onPress={() => go(route)} />)}
  </Page>;
}
