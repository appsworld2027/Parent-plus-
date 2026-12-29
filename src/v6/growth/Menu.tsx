// V6-SCR-46 Menu, route `menu`: who the coach is, and the nine ways on (V6.6-CHG-53).
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { appRole } from '../../auth/role';
import { drawnSubject, v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { useLook } from '../../ui/v6/look';
import { Card, LinkCard, Quiet, Title } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { guessFor } from '../coachType';
import { KIND_WORDS, loadKind } from './kind';
import { useRead } from './notifRead';
import { countEnquiries } from './notifWaiting';

export function Menu() {
  const { t, coach } = useLook(), home = v6Home([coach.subject]), { go } = useShell(), auth = useAuth();
  const enquiries = useRead(auth.session?.user.id ?? '', () => countEnquiries(), 'enquiries').value ?? 0; // unknown: no number, never a wrong one
  const role = appRole(auth.academy), user = auth.session?.user.id ?? '', type = useRead(`${user}-${auth.academy?.id ?? ''}-${role}`, async () => loadKind(user, auth.academy?.id ?? '', role, supabase as unknown as Parameters<typeof loadKind>[3], guessFor(user, auth.academy?.id ?? '')), 'kind');
  const words = type.value ? t(KIND_WORDS[type.value.kind]) : ' '; // a space keeps the line while it is read, and when it cannot be: never a guess (QA-DEF-14440)
  const items = [['menu.your-page', 'page'], ['menu.enquiries', 'inbox'], ['common.marketing-kit', 'kit'], ['menu.growth', 'growth'], ['menu.my-teaching', 'teach'], ['menu.recordings', 'recs'], ['menu.fees', 'fees'], ['menu.academy', 'academy'], ['menu.settings', 'settings']] as const;
  const offered = items.filter(([, route]) => role !== 'Coach' || (['academy', 'settings', 'teach', 'recs'] as string[]).includes(route)); // the rest is the academy owner's (QA-DEF-13435); My teaching and Recordings are every coach's own (V6-R-85)
  const subject = v6SubjectLabel(coach.subject) ?? (drawnSubject(coach.subject) ? t(`b_profile.${home}`) : ''); // not known: no subject's name
  return <Page title={coach.name || t('common.menu')} sub={words}>
    <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><CoachAvatar size={56} /><View style={{ flexShrink: 1 }}><Title>{coach.name}</Title>{!!subject && <Quiet>{subject}</Quiet>}</View></View></Card>
    {offered.map(([title, route]) => <LinkCard key={route} title={route === 'inbox' && enquiries ? t('menu.enquiries-count', { count: enquiries }) : t(title)} onPress={() => go(route)} />)}
  </Page>;
}
