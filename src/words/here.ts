// The words that are here (QA-DEF-1101). At first those that can be shown before the app itself (scripts/first-words.mjs finds them); guest.ts adds those of a visitor's page, late.ts all of them.
import first from '../library/data/copy/first.en.json';

export const words: Record<string, string> = { ...first };
