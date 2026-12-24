import { seen } from '../v6/shell/seen';
/** The database answered a change: no fee read before it is shown again as if it were still so (QA-DEF-13524). Without an answer nothing is known yet; the pending save says so. */
export const feesChanged = () => seen.dropAll('fees ');
