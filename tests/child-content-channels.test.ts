import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { childContentOutsideAppAllowed } from '../src/privacy/childContentChannels';

// W0-T1/T3: child content (feedback, monthly report, class update, media, make-up, alerts, check-ins) stays inside the app.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
describe('child content channels', () => {
  it('CCC-01 child content outside the app is not allowed', () => { expect(childContentOutsideAppAllowed()).toBe(false); });
  // Screens that name a child or carry progress must not build a wa.me link at all.
  it.each([
    'src/observations/ObservationsScreen.tsx', 'src/reports/MonthlyReportCard.tsx', 'src/classshare/ClassCloseKit.tsx',
    'src/classes/MakeupCard.tsx', 'src/today/CoachAttendanceAlerts.tsx', 'src/checkins/CheckinsCard.tsx',
  ])('CCC-02 %s builds no WhatsApp link and does not render WhatsAppReview', f => {
    expect(read(f)).not.toMatch(/whatsappLink\(|shareLink\(|wa\.me|<WhatsAppReview/);
  });
  it('CCC-03 kept channels (fees, trial and visitor replies) still use WhatsApp by recorded default', () => {
    for (const f of ['src/fees/FeesScreen.tsx', 'src/trials/TrialRequestsCard.tsx', 'src/visitors/VisitorRequestsCard.tsx']) expect(read(f)).toMatch(/whatsappLink\(/);
  });
  it('CCC-04 media setup message no longer points to WhatsApp', () => { expect(read('src/class-media/service.ts')).not.toMatch(/WhatsApp/i); });
});
