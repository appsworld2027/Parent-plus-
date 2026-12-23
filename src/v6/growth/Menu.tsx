// V6-SCR-46 Menu, route `menu`: who the coach is, and the seven ways on.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { useLook } from '../../ui/v6/look';
import { Card, LinkCard, Quiet, Title } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { ROLE_WORDS } from './menuRole';
import { useRead } from './notifRead';
import { countEnquiries } from './notifWaiting';

export function Menu() {
  const { t, coach } = useLook(), home = v6Home([coach.subject]), { go } = useShell(), auth = useAuth();
  const enquiries = useRead(auth.session?.user.id ?? '', () => countEnquiries()).value ?? 0; // unknown: no number, never a wrong one
  const items = [['menu.your-page', 'page'], ['menu.enquiries', 'inbox'], ['common.marketing-kit', 'kit'], ['menu.growth', 'growth'], ['menu.fees', 'fees'], ['menu.academy', 'academy'], ['menu.settings', 'settings']] as const;
  return <Page title={coach.name || t('common.menu')} sub={t(ROLE_WORDS[appRole(auth.academy)])}>
    <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><CoachAvatar size={56} /><View style={{ flexShrink: 1 }}><Title>{coach.name}</Title><Quiet>{v6SubjectLabel(coach.subject) ?? t(`b_profile.${home}`)}</Quiet></View></View></Card>
    {items.map(([words, route]) => <LinkCard key={route} title={route === 'inbox' && enquiries ? t('menu.enquiries-count', { count: enquiries }) : t(words)} onPress={() => go(route)} />)}
  </Page>;
}
