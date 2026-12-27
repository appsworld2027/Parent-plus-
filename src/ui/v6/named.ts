/** The name of a control that shows several words: those words, in their order, and then what it does (QA-DEF-504, 05-DECISIONS section 24). Who speaks to the phone says what stands there. */
export const named = (...words: (string | undefined | false)[]): string => words.filter((w): w is string => !!w).reduce((all, w) => (all ? `${all}${/[.!?…]$/.test(all) ? '' : ','} ${w}` : w), '');
