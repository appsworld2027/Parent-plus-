// Features the product needs and V6 does not draw (05-DECISIONS section 3), opened from the Settings rows: reminders, support cases, password, devices and data.
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { AccountSettings } from '../../auth/AccountSettings';
import { AccountDataCard } from '../../account/AccountDataCard';
import { DataRequestsCard } from '../../settings/DataRequestsCard';
import { RemindersHost, SpaceFlagProvider, reminderSyncClient } from '../../space/mount';
import { SupportCasesCard } from '../../support/SupportCasesCard';
import { SupportLink } from '../../ui/SupportLink';

/** The same place on the phone as before (App.tsx), so a coach's choices are kept. A missing store throws and saving says so. */
const kept = {
  getItem: async (k: string) => globalThis.localStorage?.getItem(k) ?? null,
  setItem: async (k: string, v: string) => { if (!globalThis.localStorage) throw new Error('no storage'); globalThis.localStorage.setItem(k, v); },
  removeItem: async (k: string) => { globalThis.localStorage?.removeItem(k); },
};
export const PARTS = ['reminders', 'support', 'privacy'] as const;
export type Part = typeof PARTS[number];
export function SettingsPart({ part, onBack }: { part: Part; onBack: () => void }) {
  const { academy } = useAuth();
  if (part === 'reminders') return academy ? <SpaceFlagProvider><RemindersHost key={academy.id} academy={academy.id} kv={kept} syncClient={reminderSyncClient()} /></SpaceFlagProvider> : null;
  if (part === 'support') return <><SupportLink screen="settings" />{academy && <SupportCasesCard key={academy.id} academy={academy.id} />}</>;
  return <AccountSettings onBack={onBack}>{academy && <><DataRequestsCard key={`req-${academy.id}`} academy={academy.id} academyName={academy.name} timezone={academy.timezone ?? 'Asia/Kolkata'} /><AccountDataCard key={academy.id} academy={academy.id} academyName={academy.name} /></>}</AccountSettings>;
}
