// Whether a fee saved ahead of its start day still waits to be put in force (QA-DEF-14012). The server decides by its own date (apply_due_fee_plans); this only says whether to ask it.
export type FeePlan = { batch_id: string; monthly_fee_paise: number; effective_from: string };
const AHEAD_MS = 14 * 3_600_000; // the day has begun somewhere: the academy's own day is the server's to know

/** A class that still has the fee of a plan before the one whose day has come. A fee that is in no earlier plan was typed by hand afterwards: opening a screen does not undo it. */
export function plansWait(batches: readonly { id: string; monthly_fee_paise: number }[], plans: readonly FeePlan[], now: Date): boolean {
  const day = new Date(now.getTime() + AHEAD_MS).toISOString().slice(0, 10);
  return batches.some(b => {
    const [latest, ...before] = plans.filter(p => p.batch_id === b.id && p.effective_from <= day).sort((x, y) => y.effective_from.localeCompare(x.effective_from));
    return !!latest && latest.monthly_fee_paise !== b.monthly_fee_paise && before.some(p => p.monthly_fee_paise === b.monthly_fee_paise);
  });
}
