// Features the product needs and V6 does not draw (05-DECISIONS section 3), opened from the Settings rows: reminders, support cases, password, devices and data.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { reminderSyncClient } from '../../space/mount';
import { useLook } from '../../ui/v6/look';
import { SupportMail } from '../extra/parts';
import { Privacy } from '../extra/Privacy';
import { Reminders } from '../extra/Reminders';
import { Support } from '../extra/Support';
import { DataRequests, FullBackup } from '../extra/YourData';

/** The same place on the phone as before (App.tsx), so a coach's choices are kept. A missing store throws and saving says so. */
const kept = {
  getItem: async (k: string) => globalThis.localStorage?.getItem(k) ?? null,
  setItem: async (k: string, v: string) => { if (!globalThis.localStorage) throw new Error('no storage'); globalThis.localStorage.setItem(k, v); },
  removeItem: async (k: string) => { globalThis.localStorage?.removeItem(k); },
};
export const PARTS = ['reminders', 'support', 'privacy'] as const;
export type Part = typeof PARTS[number];
export function SettingsPart({ part, onBack }: { part: Part; onBack: () => void }) {
  const { academy } = useAuth(), { t } = useLook();
  if (part === 'reminders') return academy ? <Reminders key={academy.id} academy={academy.id} kv={kept} syncClient={reminderSyncClient()} /> : null;
  if (part === 'support') return <><SupportMail screen={t('settings.settings')} />{academy && <Support key={academy.id} academy={academy.id} />}</>;
  return <Privacy onBack={onBack}>{academy && <View testID="v6-your-data"><DataRequests key={`req-${academy.id}`} academy={academy.id} academyName={academy.name} timezone={academy.timezone ?? 'Asia/Kolkata'} /><FullBackup key={academy.id} academy={academy.id} academyName={academy.name} /></View>}</Privacy>;
}
