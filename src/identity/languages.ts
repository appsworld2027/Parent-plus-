// Apart from strings.ts: whoever only asks which languages there are does not bring every sentence.
export const LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof LANGUAGES)[number];
