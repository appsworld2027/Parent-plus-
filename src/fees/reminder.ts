import { exact, shipped, type Words } from '../library';
import { formatFee } from '../roster/model';
import type { Invoice } from './model';

export type ReminderLevel = 1 | 2 | 3;
export const daysOverdue = (due: string, today: string) => Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86_400_000);
// Gentle ladder (FRM-01..04): 1-7 days friendly nudge, 8-21 polite reminder, 22+ kind but clear. Never threatening.
export function canRemind(invoice: Invoice, today: string) { return !invoice.voided_at && invoice.balance_paise > 0 && invoice.due_on < today; }
export function reminder(academy: string, invoice: Invoice, today: string, t: Words = shipped): { level: ReminderLevel; text: string } | null {
  if (!canRemind(invoice, today)) return null;
  const days = daysOverdue(invoice.due_on, today), amount = formatFee(invoice.balance_paise), month = invoice.billing_month.slice(0, 7);
  const level: ReminderLevel = days <= 7 ? 1 : days <= 21 ? 2 : 3;
  const head = `${academy}\n`;
  const about = { name: invoice.student_name, month, amount, day: invoice.due_on };
  const body = exact(t, level === 1 ? 'feerecords.reminder-gentle' : level === 2 ? 'feerecords.reminder-polite' : 'feerecords.reminder-clear', about);
  return { level, text: `${head}${body}\n\n${t('feerecords.reminder-sign')}` };
}
