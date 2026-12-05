// UPI payment link (S-29, CP-I3). A plain `upi://pay` link: the app never moves money and never marks anything paid.
// Pure. Stores no card or bank data; only the coach's public UPI id (VPA) and display name are used.
export const MAX_UPI_PAISE = 10_000_000_000; // 10 crore rupees, same ceiling as the fee ledger
export const MAX_NOTE = 50;
// name@handle, letters digits . _ - only, 3 to 80 characters, exactly one @.
export const validVpa = (vpa: string) => typeof vpa === 'string' && vpa.length <= 80 && /^[A-Za-z0-9._-]{2,50}@[A-Za-z][A-Za-z0-9.-]{1,29}$/.test(vpa);

export type UpiInput = { vpa: string; payee: string; amountPaise: number; note?: string };

export function upiLink({ vpa, payee, amountPaise, note }: UpiInput): string | null {
  if (!validVpa(vpa)) return null;
  const name = typeof payee === 'string' ? payee.trim() : '';
  if (!name || name.length > 60) return null;
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise >= MAX_UPI_PAISE) return null;
  const rupees = `${Math.floor(amountPaise / 100)}.${String(amountPaise % 100).padStart(2, '0')}`;
  const e = encodeURIComponent;
  const tn = typeof note === 'string' ? Array.from(note.trim()).slice(0, MAX_NOTE).join('').trim() : '';
  return `upi://pay?pa=${e(vpa)}&pn=${e(name)}&am=${rupees}&cu=INR${tn ? `&tn=${e(tn)}` : ''}`;
}
// Default note: class and month only, never a child's name (R-G2).
export const defaultUpiNote = (batchName: string, month: string) => `${batchName} ${month}`.trim();
