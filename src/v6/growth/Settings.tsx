// V6-SCR-49 Settings, route `settings`. The rows look as V6 draws them; three of them open what the product needs behind them.
import React, { useRef, useState } from 'react';
import { isPractice } from '../../auth/googleAuth';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { BottomBar } from '../../ui/v6/bars';
import { Btn, TitleBar } from '../../ui/v6/kit';
import { useStill } from '../../ui/v6/still';
import { useLook } from '../../ui/v6/look';
import { Banner, ListRow } from '../../ui/v6/parts';
import { Ask } from '../../ui/v6/Sheet';
import { Body, Page } from '../shell/Frame';
import { pictureWaits } from '../picture/waits';
import { useShell } from '../shell/context';
import type { V6Screen } from '../shell/lane';
import { CoachTypeRow } from './CoachType';
import { Found } from './Found';
import { PARTS, SettingsPart, type Part } from './settingsParts';
import { RecordPrefsCard } from './RecordPrefsCard';
import { askedAs, hasUnsentDrafts } from './settingsSignOut';

const TITLES = { reminders: 'settings.reminders-title', support: 'settings.support-title', privacy: 'settings.privacy-title' } as const;
export const Settings: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), { logout, session } = useAuth();
  const asked = PARTS.find(p => p === params.part) ?? null; // opened straight at a part, for example from Notifications: Back then leaves
  const [part, setPart] = useState<Part | null>(asked), [asking, setAsking] = useState(false), [what, setWhat] = useState<'phone' | 'drafts'>('drafts'), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), lock = useRef(false), still = useStill(part);
  const once = async (work: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); try { await work(); } finally { lock.current = false; setBusy(false); } };
  const leave = async () => { setAsking(false); setFailed(false); if (await logout()) setFailed(true); };
  if (part) {
    const back = () => (asked ? shell.back() : shell.leave(() => setPart(null)));
    return <View style={{ flex: 1 }}><TitleBar title={t(TITLES[part])} sub={part === 'privacy' ? t('settings.privacy-sub') : undefined} onBack={back} /><Body key={part}><SettingsPart part={part} onBack={back} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>;
  }
  return <Page title={t('settings.settings')}>
    <ListRow plain={t('settings.language-english')} />
    <ListRow plain={t('settings.notifications-class-reminders')} onPress={() => setPart('reminders')} />
    <ListRow plain={t('settings.support-message-us')} onPress={() => setPart('support')} />
    <ListRow plain={t('settings.privacy-parents-only-see-what-you-approve')} onPress={() => setPart('privacy')} />
    <CoachTypeRow />
    <Found />
    <RecordPrefsCard />
    {failed && <Banner>{t('settings.signed-out-failed')}</Banner>}
    <Btn title={t('settings.sign-out')} disabled={busy} style={{ marginTop: 10 }} onPress={() => void once(async () => { const here = still(), [unsent, as] = await Promise.all([hasUnsentDrafts(session?.user.id), askedAs(session?.user.id)]), ask = isPractice(session) || unsent; if (!here()) return; setWhat(as); if (ask) setAsking(true); else await leave(); })} />
    <Ask visible={asking} title={t(isPractice(session) ? 'auth.practice-title' : `settings.${what}-title`)} message={isPractice(session) ? t('auth.practice-message') : `${pictureWaits() ? `${t('picture.sign-out')} ` : ''}${t(`settings.${what}-message`)}`} yes={t(isPractice(session) ? 'settings.sign-out' : `settings.${what}-yes`)} no={t('settings.drafts-no')} busy={busy} onNo={() => setAsking(false)} onYes={() => void once(leave)} />
  </Page>;
};
