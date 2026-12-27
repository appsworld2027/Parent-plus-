// Public entry of the Public Profile module (MODULE-CONTRACTS module 21). THE shared public-text validator: every surface that shows
// coach text to parents or the public (page, FAQ, creatives, sharing, learning) checks it here; the server runs the same rules
// (coach_private.public_text_error, supabase/candidates/202612141826_coach_page_snapshot_b.sql). Pure functions only: importing this file
// never loads the Supabase client (the page service stays in ./service).
import { learnerTokens, validatePublic, type PublicTextError } from './validate';
export { PUBLIC_TEXT_MESSAGES, crossFieldContact, foldText, learnerTokens, nameKey, validateCoachName, validatePublic, type PublicTextError, type PublicTextKind } from './validate';
export { PAGE_FIELDS, publicView, publishBlockers, validatePage, type PageValues, type PublicPage } from './page';
// One call for any public text: null when safe, otherwise { kind: 'contact' | 'address' | 'claim' | 'child', message }.
export function checkPublicText(text: string, roster: string[]): PublicTextError | null {
  return validatePublic(text ?? '', { learnerTokens: learnerTokens(roster ?? []), learnerNames: roster ?? [], coachIdentity: '' });
}
// W3.1 page v2 (D-V4P-03 slug; 8.05-8.09, 8.13, 10.12): pure rules shared by the editor, the public page and L9's link check.
export { addRoadmapProgramme, programmeFromRoadmap } from './programmes';
export { CHANNEL_LABELS, CONTACT_CHANNELS, MODE_LABELS, RESERVED_SLUGS, SLUG_SHAPE, TEACHING_MODES, addressError, emptyV2, flattenV2, pageHead, pageSections, refFromPath, slugError, validatePageV2,
  type ContactChannel, type PageRef, type PageTiming, type PageV2Values, type Programme, type PublicPageV2, type TeachingMode } from './pageV2';
