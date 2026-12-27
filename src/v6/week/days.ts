// The days of a week, apart from the reading of one (week.ts): what forgets a typed week at sign-out needs no more (QA-DEF-1101).
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof DAYS)[number];
