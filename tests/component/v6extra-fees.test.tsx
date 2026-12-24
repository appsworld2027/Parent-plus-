// @vitest-environment happy-dom
// V6-XSC-32 to 37: the V6 look over the same engine. Every behaviour test written for the earlier fee screens runs here again on the V6 ones, word for word:
// the earlier component is swapped for the V6 one, nothing else changes. The parent's side of the UPI card keeps its own drawing.
import { describe, expect, it, vi } from 'vitest';
type Part = React.ComponentType<Record<string, unknown>>;
const v6 = vi.hoisted(() => ({ drawn: {} as Record<string, number>, part: {} as Record<string, unknown> }));
// Each test file brings its own mocks, and its own set-up around each test, so each gets a group, fresh modules and its own set of V6 parts.
const swap = vi.hoisted(() => async (names: Record<string, string>, actual: () => Promise<Record<string, unknown>>, mine: (props: Record<string, unknown>) => boolean = () => true) => {
  const React = await import('react'), old = await actual(), part = v6.part;
  return { ...old, ...Object.fromEntries(Object.entries(names).map(([was, name]) => [was, (props: Record<string, unknown>) => { if (!mine(props)) return React.createElement(old[was] as Part, props); v6.drawn[name] = (v6.drawn[name] ?? 0) + 1; return React.createElement(part[name] as Part, props); }])) };
});
const MONEY_PANEL = '../../src/fees/MoneyPanel';
const parts = async () => {
  const React = await import('react'), { View } = await import('react-native'), { TitleBar } = await import('../../src/ui/v6/kit'), { useLook } = await import('../../src/ui/v6/look');
  const { useFeeRecords } = await import('../../src/fees/FeesScreen'), { FeeViews, feeTitle } = await import('../../src/v6/extra/FeeViews'), { PaymentDetails, PlanVersion, Reconcile, PlanHelper, Claim, MoneyCards } = await import('../../src/v6/extra/FeeMoney');
  const Fees = (p: import('../../src/fees/FeesScreen').FeeRecordsProps) => { const fee = useFeeRecords(p), { t } = useLook(); return React.createElement(View, { ref: fee.screen }, React.createElement(TitleBar, feeTitle(fee, t)), React.createElement(FeeViews, { fee, academy: p.academy, owner: p.owner })); };
  return { Fees, PaymentDetails, PlanVersion, Reconcile, PlanHelper, Claim, MoneyCards };
};
const SHARED = ['../../src/fees/service', '../../src/fees/moneyService'];
const again = async (load: () => Promise<unknown>) => {
  (globalThis as { V6_LOOK?: boolean }).V6_LOOK = true;
  for (const m of SHARED) vi.doUnmock(m);
  vi.doMock('expo-crypto', () => ({ randomUUID: () => globalThis.crypto.randomUUID() })); vi.doMock('../../src/auth/client', () => ({ supabase: null })); vi.doMock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } })); // what every file needs; its own mocks come after and win
  // Swapped again for each file: vitest keeps a mocked module when modules are reset.
  vi.doMock('../../src/fees/FeesScreen', actual => swap({ FeesScreen: 'Fees' }, actual));
  vi.doMock('../../src/fees/MoneyScreens', actual => swap({ PaymentSettingsForm: 'PaymentDetails', FeePlanVersionCard: 'PlanVersion', ReconciliationCard: 'Reconcile' }, actual));
  vi.doMock('../../src/fees/FeePlanCard', actual => swap({ FeePlanCard: 'PlanHelper' }, actual));
  vi.doMock('../../src/fees/UpiPayCard', actual => swap({ UpiPayCard: 'Claim' }, actual, p => p.role === 'coach'));
  vi.doMock(MONEY_PANEL, actual => swap({ MoneyPanel: 'MoneyCards' }, actual)); // a file that leaves the money panel out says so itself, after this
  vi.doMock('../../src/v6/extra/FeeMoney', async actual => { const real = await actual<Record<string, unknown>>(), panel = await import('../../src/fees/MoneyPanel'); return 'useMoneyPanel' in panel ? real : { ...real, MoneyCards: () => null }; });
  vi.resetModules(); const mine: Record<string, unknown> = v6.part = {};
  await load(); Object.assign(mine, await parts());
};
describe('FeesCreditSettled.test', () => again(() => import('./FeesCreditSettled.test')));
describe('FeesFocus.test', () => again(() => import('./FeesFocus.test')));
describe('FeesMonthAndOverdue.interact.test', () => again(() => import('./FeesMonthAndOverdue.interact.test')));
describe('FeesP101.interact.test', () => again(() => import('./FeesP101.interact.test')));
describe('FeesReceiptBalance.test', () => again(() => import('./FeesReceiptBalance.test')));
describe('FeesReceiptDates.test', () => again(() => import('./FeesReceiptDates.test')));
describe('FeePlanSiblingBlank.test', () => again(() => import('./FeePlanSiblingBlank.test')));
describe('MoneyScreens.test', () => again(() => import('./MoneyScreens.test')));
describe('MoneyPanel.test', () => again(() => import('./MoneyPanel.test')));
describe('UpiPayCard.test', () => again(() => import('./UpiPayCard.test')));

it('the tests above drew the V6 parts', () => { for (const name of ['Fees', 'PaymentDetails', 'PlanVersion', 'Reconcile', 'PlanHelper', 'Claim', 'MoneyCards']) expect(v6.drawn[name], name).toBeGreaterThan(1); });
