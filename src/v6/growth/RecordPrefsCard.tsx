// Settings, "Recording" (V6.6-CHG-53): what the Record button starts with, and whether the browser writes the coach's words down while they talk. The second is off until the coach wants it, and not shown where the browser has none (OPEN-6).
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { useLook } from '../../ui/v6/look';
import { Chip } from '../../ui/v6/kit';
import { Card, Chips, Label, Title } from '../../ui/v6/parts';
import { useStill } from '../../ui/v6/still';
import { SwitchRow } from '../record/parts';
import { canWriteAlong, setRecordPrefs, tryWriteAlong, useRecordPrefs } from '../record/prefs';
import { useShell } from '../shell/context';

const WAYS = [['', 'settings.record-ask'], ['audio', 'settings.record-audio'], ['video', 'settings.record-video'], ['photo', 'settings.record-photo']] as const;
export function RecordPrefsCard() {
  const { t } = useLook(), { toast } = useShell(), user = useAuth().session?.user.id ?? '', prefs = useRecordPrefs(user), still = useStill(user);
  const along = async (on: boolean) => { setRecordPrefs(user, { words: on }); if (!on) return; const here = still(); if (await tryWriteAlong()) return; setRecordPrefs(user, { words: false }); if (here()) toast(t('settings.words-not-here')); };
  return <Card><Label>{t('settings.recording')}</Label><Title style={{ marginVertical: 4 }}>{t('settings.record-starts')}</Title>
    <View role="group" aria-label={t('settings.record-starts')}><Chips>{WAYS.map(([mode, name]) => <Chip key={name} title={t(name)} on={prefs.mode === mode} onPress={() => setRecordPrefs(user, { mode })} />)}</Chips></View>
    {canWriteAlong() && <SwitchRow title={t('settings.words')} sub={t('settings.words-sub')} on={prefs.words} onChange={on => void along(on)} />}
  </Card>;
}
