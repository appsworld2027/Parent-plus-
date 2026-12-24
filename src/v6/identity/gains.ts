// What children gain: the one line the public page, the page snapshot and the brochure share. Every subject has its own in the library; one without a course of its own, or whose course nobody has read yet, has the line for every class.
import { ALL_PACK_CODES, courseHeld, type PackCode } from '../../curriculum';
import type { Library } from '../../library';

export const gainsOf = (subject: string, t: Library['text']): string => t(`profprev.gains-${ALL_PACK_CODES.includes(subject as PackCode) && !courseHeld(subject as PackCode) ? subject : 'general'}` as 'profprev.gains-general');
