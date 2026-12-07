// The one phone rule for the app and the server (P28 review of #360/#380). Byte-for-byte the rule in coach_private.text_has_phone
// (P102 #353, candidate 202612061520_support_case_no_phone): normalise as below (two pg_catalog.translate calls), then an Indian
// mobile shape: optional +91 / 91 (optional space or hyphen) or 0, then 10 digits starting 6-9 with at most one space or hyphen
// between digits, not preceded by a digit or + and not followed by a digit.
// Used by support case summaries (src/support/rules.ts) and group class updates (src/classshare/plan.ts).
// tests/phone-rule-shared.test.ts runs the same allow/refuse table through this and through PostgreSQL so they cannot drift.
// Widened 7 Dec (P28 go), mirrored from P102 #353 @ bfaea29: (1) digits from full-width, Devanagari, Bengali, Tamil, Gujarati,
// Gurmukhi, Kannada, Telugu, Malayalam and Odia become 0-9; (2) Unicode spaces become a plain space, and brackets, dots and
// zero-width characters are deleted (a translate with no partner character); then the unchanged regex.
export const PHONE_REGEX_SQL = '(^|[^0-9+])((\\+91|91)[ -]?|0)?[6-9]([ -]?[0-9]){9}([^0-9]|$)';
export const DIGITS_FROM = '\uff10\uff11\uff12\uff13\uff14\uff15\uff16\uff17\uff18\uff19\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f\u09e6\u09e7\u09e8\u09e9\u09ea\u09eb\u09ec\u09ed\u09ee\u09ef\u0be6\u0be7\u0be8\u0be9\u0bea\u0beb\u0bec\u0bed\u0bee\u0bef\u0ae6\u0ae7\u0ae8\u0ae9\u0aea\u0aeb\u0aec\u0aed\u0aee\u0aef\u0a66\u0a67\u0a68\u0a69\u0a6a\u0a6b\u0a6c\u0a6d\u0a6e\u0a6f\u0ce6\u0ce7\u0ce8\u0ce9\u0cea\u0ceb\u0cec\u0ced\u0cee\u0cef\u0c66\u0c67\u0c68\u0c69\u0c6a\u0c6b\u0c6c\u0c6d\u0c6e\u0c6f\u0d66\u0d67\u0d68\u0d69\u0d6a\u0d6b\u0d6c\u0d6d\u0d6e\u0d6f\u0b66\u0b67\u0b68\u0b69\u0b6a\u0b6b\u0b6c\u0b6d\u0b6e\u0b6f';
export const DIGITS_TO = '0123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789';
export const SPACES_FROM = '\u00a0\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000';
export const DELETED = '().\u200b\ufeff';
const PHONE = new RegExp(PHONE_REGEX_SQL);
const MAP = new Map<string, string>([...[...DIGITS_FROM].map((ch, i) => [ch, DIGITS_TO[i]] as [string, string]), ...[...SPACES_FROM].map(ch => [ch, ' '] as [string, string]), ...[...DELETED].map(ch => [ch, ''] as [string, string])]);
export const toAsciiDigits = (t: string): string => [...t].map(ch => MAP.get(ch) ?? ch).join('');
export const hasPhone = (t: string): boolean => PHONE.test(toAsciiDigits(t ?? ''));
