// G10 RS-1..RS-3: Coach Plus pastel palette, WCAG contrast, Parent files untouched.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { coachColors } from '../../src/ui/coachTheme';
import { prototypeColors } from '../../src/ui/prototypeTheme';

const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const accents = ['sun', 'rose', 'mint', 'grape', 'tangerine', 'blue'] as const;
const softened = ['sun', 'rose', 'mint', 'grape', 'tangerine'] as const;
// Files shared with (or owned by) the Parent workspace: must stay on prototypeColors.
const parentOrShared = ['src/ErrorBoundary.tsx', 'src/auth/AuthGate.tsx', 'src/auth/SignOutButton.tsx', 'src/messages/MessageThread.tsx', 'src/parent/ParentApp.tsx', 'src/parent/ParentDecor.tsx', 'src/ui/ActionFeedback.tsx', 'src/ui/ConfirmDialog.tsx', 'src/ui/FontLicense.tsx', 'src/ui/PrototypeFrame.tsx', 'src/ui/SelectField.tsx', 'src/ui/Typography.tsx', 'src/ui/WorkspaceSwitcher.tsx', 'src/ui/prototypeTheme.ts'];
const coachOnly = [
  'src/start/Arriving.tsx', // the page App.tsx drew itself
  'src/earlier/EarlierApp.tsx',
  'src/account/AccountDataCard.tsx',
  'src/auth/AccountSettings.tsx',
  'src/checkins/CheckInCard.tsx',
  'src/checkins/CheckinsCard.tsx',
  'src/class-media/ClassMediaPanel.tsx',
  'src/classes/AttendanceCorrection.tsx',
  'src/classes/ClassesScreen.tsx',
  'src/classes/MakeupCard.tsx',
  'src/classes/RepeatClassesCard.tsx',
  'src/classes/TodayClasses.tsx',
  'src/classes/UnwellCard.tsx',
  'src/classes/VenueCards.tsx',
  'src/classshare/ClassCloseKit.tsx',
  'src/coachpage/CoachPageCard.tsx',
  'src/coachpage/PublicCoachPage.tsx',
  'src/fees/FeePlanCard.tsx',
  'src/fees/FeesScreen.tsx',
  'src/followups/FollowupsCard.tsx',
  'src/holidays/HolidaysCard.tsx',
  'src/messages/CoachThread.tsx',
  'src/observations/ObservationsScreen.tsx',
  'src/observations/OpenParentFeedback.tsx',
  'src/observations/ParentModuleReview.tsx',
  'src/onboarding/CoachSetupCard.tsx',
  'src/onboarding/ScanRosterScreen.tsx',
  'src/parent/ParentConnectionApprovals.tsx',
  'src/photos/PhotoControl.tsx',
  'src/provider/ListingScreen.tsx',
  'src/provider/ProviderProfileScreen.tsx',
  'src/quickstart/QuickStart.tsx',
  'src/reports/AcademyReportCard.tsx',
  'src/reports/MonthlyReportCard.tsx',
  'src/reports/ReportsCard.tsx',
  'src/roster/ParentLinkCard.tsx',
  'src/roster/RosterScreen.tsx',
  'src/safety/ClassSafetyCard.tsx',
  'src/safety/SafetyNote.tsx',
  'src/settings/DataRequestsCard.tsx',
  'src/support/SupportCasesCard.tsx',
  'src/teachingpath/TeachingPathCard.tsx',
  'src/today/CoachAnnounce.tsx',
  'src/today/CoachAttendanceAlerts.tsx',
  'src/today/CoachReactions.tsx',
  'src/today/CoachSignals.tsx',
  'src/today/CoachWrapUp.tsx',
  'src/today/MyWeekCard.tsx',
  'src/today/NeedsYou.tsx',
  'src/today/Spotlight.tsx',
  'src/today/SpotlightView.tsx',
  'src/trials/TrialRequestsCard.tsx',
  'src/visitors/VisitorForm.tsx',
  'src/visitors/VisitorRequestsCard.tsx',
];
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : []; });

describe('coachColors (RS-1)', () => {
  it('uses the Coach Plus pastel accents', () => expect({ sun: coachColors.sun, rose: coachColors.rose, mint: coachColors.mint, grape: coachColors.grape, tangerine: coachColors.tangerine, blue: coachColors.blue, sky: coachColors.sky }).toEqual({ sun: '#F2D58A', rose: '#F1B9C7', mint: '#AEDFC8', grape: '#CDBBEB', tangerine: '#F5C6A2', blue: '#B2D4F0', sky: '#3ABEFF' }));
  it('has every prototypeColors key (plus blue) and keeps every non-softened value', () => {
    expect(Object.keys(coachColors).sort()).toEqual([...Object.keys(prototypeColors), 'blue'].sort());
    for (const k of Object.keys(prototypeColors) as (keyof typeof prototypeColors)[]) if (!(softened as readonly string[]).includes(k)) expect(coachColors[k]).toBe(prototypeColors[k]);
  });
  it('does not change the Parent palette', () => expect(prototypeColors.sun).toBe('#FFD23F'));
});
describe('contrast (RS-3)', () => {
  it.each(accents)('black text on %s is at least 4.5:1', k => expect(ratio(coachColors[k], coachColors.black)).toBeGreaterThanOrEqual(4.5));
  it.each(accents)('%s as text on the dark background is at least 4.5:1', k => expect(ratio(coachColors[k], coachColors.background)).toBeGreaterThanOrEqual(4.5));
  it('body and muted text on the dark surface meet AA', () => { expect(ratio(coachColors.text, coachColors.surface)).toBeGreaterThanOrEqual(4.5); expect(ratio(coachColors.muted, coachColors.surface)).toBeGreaterThanOrEqual(4.5); });
});
describe('Coach screens use coachColors (RS-1)', () => {
  it.each(coachOnly)('%s imports coachColors, not prototypeColors', f => { const s = readFileSync(f, 'utf8'); expect(s).toMatch(/import \{[^}]*coachColors as c/); expect(s).not.toMatch(/import[^;]*prototypeColors/); });
});
describe('Today stat cards (RS-1)', () => {
  it('take their pastel from the palette, not old literals', () => expect(readFileSync('src/classes/TodayClasses.tsx', 'utf8')).not.toMatch(/#AEDEC6|#AFD5F0|#F2D58A/i));
});
describe('Parent isolation (RS-2)', () => {
  it.each(parentOrShared)('%s does not import coachColors', f => expect(readFileSync(f, 'utf8')).not.toContain('coachColors'));
  it('files that use coachColors no longer import prototypeColors', () => {
    for (const f of walk('src').filter(f => !f.endsWith('coachTheme.ts'))) { const s = readFileSync(f, 'utf8'); if (s.includes('coachColors')) expect(s, f).not.toMatch(/import[^;]*prototypeColors/); }
  });
});
