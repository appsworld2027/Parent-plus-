// Public entry of the Public Profile module (MODULE-CONTRACTS module 21). THE shared public-text validator: every surface that shows
// coach text to parents or the public (page, FAQ, creatives, sharing, learning) checks it here; the server runs the same rules
// (coach_private.public_text_error, supabase/candidates/202612141826_coach_page_snapshot_b.sql). Pure functions only: importing this file
// never loads the Supabase client (the page service stays in ./service).
import { learnerTokens, validatePublic, type PublicTextError } from './validate';
export { PUBLIC_TEXT_MESSAGES, crossFieldContact, foldText, learnerTokens, nameKey, validatePublic, type PublicTextError, type PublicTextKind } from './validate';
export { PAGE_FIELDS, publicView, publishBlockers, validatePage, type PageValues, type PublicPage } from './page';
// One call for any public text: null when safe, otherwise { kind: 'contact' | 'address' | 'claim' | 'child', message }.
export function checkPublicText(text: string, roster: string[]): PublicTextError | null {
  return validatePublic(text ?? '', { learnerTokens: learnerTokens(roster ?? []), coachIdentity: '' });
}
