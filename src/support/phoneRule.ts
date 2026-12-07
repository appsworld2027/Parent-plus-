// The one phone rule for the app and the server (P28 review of #360/#380). Byte-for-byte the rule in coach_private.text_has_phone
// (P102 #353, candidate 202612061520_support_case_no_phone): map full-width, Devanagari, Bengali and Tamil digits to 0-9 (as
// pg_catalog.translate), then an Indian mobile shape: optional +91 / 91 (then an optional space or hyphen) or 0, then 10 digits
// starting 6-9 with at most one space or hyphen between digits, not preceded by a digit or + and not followed by a digit.
// Used by support case summaries (src/support/rules.ts) and group class updates (src/classshare/plan.ts).
// tests/phone-rule-shared.test.ts runs the same allow/refuse table through this and through PostgreSQL so they cannot drift.
export const PHONE_REGEX_SQL = '(^|[^0-9+])((\\+91|91)[ -]?|0)?[6-9]([ -]?[0-9]){9}([^0-9]|$)';
export const DIGITS_FROM = '０１２３４５６７８９०१२३४५६७८९০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯';
export const DIGITS_TO = '0123456789012345678901234567890123456789';
const PHONE = new RegExp(PHONE_REGEX_SQL);
const MAP = new Map([...DIGITS_FROM].map((ch, i) => [ch, DIGITS_TO[i]]));
export const toAsciiDigits = (t: string): string => [...t].map(ch => MAP.get(ch) ?? ch).join('');
export const hasPhone = (t: string): boolean => PHONE.test(toAsciiDigits(t ?? ''));
