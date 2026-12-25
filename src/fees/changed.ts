import { seen } from '../v6/shell/seen';
/** The database answered a change: no fee read before it is shown again as if it were still so (QA-DEF-13524). Without an answer nothing is known yet; the pending save says so. */
/** A claim, a credit, a plan: the same, also when the database refused it, because it refuses what changed meanwhile. */
export const feesAnswered = (error: unknown) => { if (!error || (error as { code?: unknown }).code) feesChanged(); };
export const feesChanged = () => seen.dropAll('fees ');
