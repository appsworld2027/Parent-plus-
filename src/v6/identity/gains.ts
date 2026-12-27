// What children gain: the one line the public page, the page snapshot and the brochure share. Every subject has its own in the library; one without a course of its own, or whose course nobody has read yet, has the line for every class.
import { ALL_PACK_CODES, courseHeld, type PackCode } from '../../curriculum/lessons';
import type { Library } from '../../library';

/** The subjects V6 drew itself, each with its own words on the page and the card ("Drawing & Art"). Every other one is called by its name. */
const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];
export const tagOf = (coach: { subject: string; subjectName: string }, t: Library['text']): string => (DRAWN.includes(coach.subject) ? t(`card.tag-${coach.subject}` as 'card.tag-drawing') : coach.subjectName);
export const gainsOf = (subject: string, t: Library['text']): string => t(`profprev.gains-${ALL_PACK_CODES.includes(subject as PackCode) && !courseHeld(subject as PackCode) ? subject : 'general'}` as 'profprev.gains-general');
