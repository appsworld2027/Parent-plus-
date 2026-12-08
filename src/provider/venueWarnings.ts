// V6 lane L6: venue rental-end warning (S-36). Pure, coach-only, no child or fee data.
// Registered into My Week through the shell's registry (P31); this module never edits shell files. Fictional data only.
export const RENTAL_WARN_DAYS = 45;
const DAY = 86_400_000;
const dayNumber = (ymd: string) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / DAY);
export type RentalWarning = { level: 'none' | 'soon' | 'ended'; daysLeft: number | null; text: string };
/** `endsOn` and `today` are calendar dates (YYYY-MM-DD) in the academy's own time zone. A rental ending 45 days out warns; 46 does not. */
export function rentalWarning(endsOn: string | null | undefined, today: string): RentalWarning {
  if (!endsOn || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return { level: 'none', daysLeft: null, text: '' };
  const left = dayNumber(endsOn) - dayNumber(today);
  if (left < 0) return { level: 'ended', daysLeft: left, text: `The hall rental ended ${-left === 1 ? 'yesterday' : `${-left} days ago`}. Check the venue before the next class.` };
  if (left <= RENTAL_WARN_DAYS) return { level: 'soon', daysLeft: left, text: left === 0 ? 'The hall rental ends today. Confirm the venue for the next class.' : `The hall rental ends in ${left} day${left === 1 ? '' : 's'}. Confirm the venue or find a new one.` };
  return { level: 'none', daysLeft: left, text: '' };
}
// G6 F4 (P118): clash and travel warnings for My Week live in src/classes/weekClash.ts (the one My Week uses). The copy that
// was here had no caller in the app and is retired; BR-07 tests now target weekClash (testing/v4/unit/l6/venue-and-week.test.ts).
