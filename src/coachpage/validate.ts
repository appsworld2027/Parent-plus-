// W3.0 (8.12, 16.09; MODULE-CONTRACTS 5.2): one validator for every public coach-page field. Client mirror of the server check
// coach_private.public_text_error (supabase/candidates/202612141825_coach_page_snapshot.sql); both use the case table in
// tests/v4plus/coachpage-cases.ts. The server decides: this mirror only shows the coach the same field error earlier.
// Normalise, then match: lookalike letters, other-script digits, number words (including common misspellings), "at … dot" emails.
// Still pattern-based: nicknames not on the roster and contact details inside images are NOT detected (residual risk, PR #W3.0).
export type PublicTextKind = 'contact' | 'address' | 'claim' | 'child';
export type PublicTextError = { kind: PublicTextKind; message: string };
export const PUBLIC_TEXT_MESSAGES: Record<PublicTextKind, string> = {
  contact: 'No phone numbers, emails, handles or links. Parents reach you through the page’s “Express interest” button.',
  address: 'Keep it to your area or city: no house or flat number, street, road, landmark or PIN code.',
  claim: 'Keep it about your teaching: no ratings, rankings, toppers, counts of students or parents, discounts, special offers, free trials or guarantees.',
  child: 'Do not name children on anything parents or the public see.',
};
// Cyrillic and Greek letters that look like Latin ones.
const HOMOGLYPHS: Record<string, string> = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', к: 'k', м: 'm', н: 'h', т: 't', в: 'b', А: 'A', Е: 'E', О: 'O', Р: 'P', С: 'C', У: 'Y', Х: 'X', І: 'I', К: 'K', М: 'M', Н: 'H', Т: 'T', В: 'B', ο: 'o', α: 'a', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ρ: 'p', τ: 't', υ: 'u', Α: 'A', Β: 'B', Ε: 'E', Ι: 'I', Κ: 'K', Μ: 'M', Ν: 'N', Ο: 'O', Ρ: 'P', Τ: 'T', Χ: 'X' };
const NUMBER_WORDS: Record<string, string> = { zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  shunya: '0', ek: '1', teen: '3', char: '4', paanch: '5', chhe: '6', saat: '7', aath: '8', nau: '9',
  zeero: '0', won: '1', tu: '2', too: '2', fore: '4', fiv: '5', siks: '6', sevn: '7', sevan: '7', ate: '8', nein: '9', nain: '9' };
// Indic, Arabic and Thai digit blocks (same list as the SQL fold_text): mapped to 0-9 by value.
const DIGIT_ZEROS = [0x966, 0x660, 0x6f0, 0x9e6, 0xbe6, 0xc66, 0xce6, 0xe50];
export const foldText = (text: string) => text.replace(/\p{Cf}/gu, '').replace(/[  -   　]/g, ' ').replace(/./gu, ch => HOMOGLYPHS[ch] ?? ch)
  .normalize('NFKC').replace(/\p{Nd}/gu, d => { const c = d.codePointAt(0)!; const z = DIGIT_ZEROS.find(z => c >= z && c <= z + 9); return z === undefined ? (/[0-9]/.test(d) ? d : '0') : String(c - z); });
function normalise(text: string) {
  let n = ` ${foldText(text).toLowerCase()} `;
  n = n.replace(/\s*(\[at\]|\(at\)|\{at\})\s*/g, '@').replace(/\s*(\[dot\]|\(dot\)|\{dot\})\s*/g, '.').replace(/([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})/g, '$1@$2.$3');
  n = n.replace(/\b(double|triple)\s+([a-z0-9]+)/g, (m, k, w) => { const d = NUMBER_WORDS[w] ?? (/^\d$/.test(w) ? w : null); return d == null ? m : d.repeat(k === 'double' ? 2 : 3); });
  return n.replace(/\b[a-z]+\b/g, w => (w !== 'oh' && Object.prototype.hasOwnProperty.call(NUMBER_WORDS, w) ? NUMBER_WORDS[w] : w));
}
function numberWordRun(text: string) { let run = 0, best = 0; for (const w of foldText(text).toLowerCase().split(/[^a-z]+/)) { run = w in NUMBER_WORDS || w === 'double' || w === 'triple' ? run + 1 : 0; best = Math.max(best, run); } return best; }
// V4 scenario N3 wins over the prototype's 7-digit rule: nine digits in groups is not a phone number; 10+ is (7+ unbroken digits: page_text_ok / CONTACT).
const phoneLike = (n: string) => (n.match(/\d+(?:[\s.\-()/+,]+\d+)*/g) ?? []).some(m => { const g = m.split(/\D+/).filter(Boolean), j = g.join(''); if (/^(91|0)?[6-9]\d{9}$/.test(j)) return true; return j.length >= 10 && !(g.length > 1 && g.every(x => x.length >= 3 && x.length <= 4)); });
const CONTACT = [/\d{10,}/, /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/, /(^|[\s(:,])@[a-z0-9_.]{2,}/, /@/, /\b(ig|insta|instagram|fb|facebook|youtube|yt|telegram|whatsapp|whats app|snapchat|gmail|yahoo|outlook|hotmail|rediffmail|zoho|protonmail|the gram)\b/,
  /\bsnap\s+\S*[_.0-9]/, /\b[a-z]+_[a-z0-9]/, /www\.|https?:|\b(wa|t)\.me\b|\.(com|in|org|net|co|io|me)\b/, /\b[a-z]\s+[a-z]\s+[a-z]\s+[a-z]\b/, /\bdot\s+(com|in|org|net|co|io|me)\b/];
const ADDRESS = [/\b(near|behind|beside|opposite|opp\.?|next to|close to|in front of)\s+\S/, /\b[a-z]+\s+(ke|ki)\s+(paas|samne|saamne|peeche|pichhe|bagal)\b/, /\b\d+\s*\/\s*\d+\b/, /#\s*\d+/, /\b[a-z]-\d{1,4}\b/,
  /\b\d+\s*(st|nd|rd|th)?\s*,?\s*(cross|main|road|street|lane|layout|sector|block|phase|floor|stage)\b/, /\b(sector|block|phase|floor|flat|house|plot|door|apt|apartment|no\.)\s*[#:]?\s*\d+[a-z]?\b/,
  /\b\d+[a-z]?,?\s+([^\s\d,]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\b/, /(^|\D)[1-9]\d{5}(\D|$)/, /\b[1-9]\d{2}\s\d{3}\b/];
// A capitalised name before a place word (Park Road, Sunrise Apartments); case-sensitive so ordinary words (\"and cross-training\") pass.
const NAMED_PLACE = /\b[A-Z][A-Za-z.]*\s+([Rr]oad|[Rr]d|[Cc]ross|[Ss]treet|[Ll]ane|[Ll]ayout|[Aa]partments?|[Tt]owers?|[Ss]ociety|[Hh]eights|[Rr]esidency|[Ee]nclave)\b/;
const CLAIM = /\b(number|no\.?)\s*1\b|#\s*1\b|\b\d+\s*-?\s*stars?\b|\bstar[- ]rated\b|\b(top|highly|best|well|five|four|5|4|4\.\d)[- ]rated\b|\brated\b|\bratings?\b|[★⭐]|\btoppers?\b|\bmost (popular|loved|trusted|preferred)\b|\branked\b|\bguarantee[ds]?\b|\bpercent off\b|%\s*off\b|\b\d+\s*%\s*(results?|success|pass)\b|\bdiscounts?\b|\bfree trial\b|\b(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\s+offers?\b|\boffers?\s+(valid|ends|till|until)\b|\blimited\s+(seats|slots|period|time|batch|batches|offer)\b|\benrol+(ment)?\s+now\b|\bjoin now\b|\bbook now\b|\bhurry\b|\bin-demand\b|\bhigh demand\b|\bmarketing\b|\bsales\b|\bfunnel\b|\bstudents love\b|\btrusted by\b|\b\d[\d,]*\s*\+\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\b|\b\d[\d,]*\s+(happy|satisfied|trusted)\s+(students|parents|families|kids|children|learners)\b|\b(best|top)\s+(\w+\s+)?(coach|teacher|tutor|academy|trainer|institute)\b|\b(best|top)\s+(class|classes)\b|\bfavou?rites?\b|\b(first|top|number one|no\.? 1)\s+choice\b|\bcertified\b/;
// Every name part of 3+ letters of each roster name (split on anything that is not a letter).
export function learnerTokens(roster: string[]): string[] {
  const out = new Set<string>(); for (const name of roster) for (const part of foldText(String(name ?? '')).split(/[^\p{L}]+/u)) if (part.length >= 3) out.add(part); return [...out];
}
export function validatePublic(text: string, ctx: { learnerTokens: string[]; coachIdentity: string }): PublicTextError | null {
  const t = String(text ?? ''); if (!t.trim()) return null;
  const err = (kind: PublicTextKind): PublicTextError => ({ kind, message: PUBLIC_TEXT_MESSAGES[kind] });
  const n = normalise(t);
  if (phoneLike(n) || numberWordRun(t) >= 6 || CONTACT.some(re => re.test(n))) return err('contact');
  if (CLAIM.test(n)) return err('claim');
  if (ADDRESS.some(re => re.test(n)) || NAMED_PLACE.test(foldText(t))) return err('address');
  const folded = foldText(t).toLowerCase();
  if (ctx.learnerTokens.some(tok => new RegExp(`(^|[^\\p{L}])${tok.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(folded))) return err('child');
  return null;
}
