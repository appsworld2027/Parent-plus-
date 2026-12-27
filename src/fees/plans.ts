// Fee plan calculator (FP-01..05). Proposes an amount only; the coach confirms and the existing batch-fee / invoice paths save it.
import { shipped, type Words } from '../library';
import { parseFee } from '../roster/model';
export type FeePlan =
  | { kind: 'monthly'; rupees: string; siblingPercent?: number }
  | { kind: 'perClass'; rupees: string; siblingPercent?: number }
  | { kind: 'term'; rupees: string; months: number; siblingPercent?: number };
export type PlanContext = { classesInMonth?: number; monthIndex?: number; siblingNumber?: number };
export type PlanResult = { ok: true; paise: number } | { ok: false; message: string };
export const MAX_PLAN_PAISE = 100_000_000; // 10 lakh rupees
const fail = (message: string): PlanResult => ({ ok: false, message });
export function planAmount(plan: FeePlan, ctx: PlanContext, t: Words = shipped): PlanResult {
  const paise = parseFee(plan.rupees);
  if (paise === null || paise <= 0 || paise > MAX_PLAN_PAISE) return fail(t('feerecords.plan-amount'));
  const pct = plan.siblingPercent ?? 0;
  if (!Number.isInteger(pct) || pct < 0 || pct > 50) return fail(t('feerecords.plan-sibling'));
  let amount: number;
  if (plan.kind === 'monthly') amount = paise;
  else if (plan.kind === 'perClass') {
    const n = ctx.classesInMonth;
    if (n === undefined || !Number.isInteger(n) || n < 1 || n > 62) return fail(t('feerecords.plan-classes'));
    amount = paise * n;
  } else {
    const { months } = plan, i = ctx.monthIndex;
    if (!Number.isInteger(months) || months < 1 || months > 24) return fail(t('feerecords.plan-term'));
    if (i === undefined || !Number.isInteger(i) || i < 0 || i >= months) return fail(t('feerecords.plan-outside-term'));
    // Split in whole rupees when possible; the remainder goes to the first month so the parts add up exactly.
    const unit = paise % 100 === 0 ? 100 : 1, units = paise / unit, base = Math.floor(units / months), rest = units - base * months;
    amount = (base + (i === 0 ? rest : 0)) * unit;
  }
  if (pct > 0 && (ctx.siblingNumber ?? 1) >= 2) amount = Math.round(amount * (100 - pct) / 100);
  return { ok: true, paise: amount };
}
