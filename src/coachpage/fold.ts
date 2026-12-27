// The letters under a text: what the page validator (validate.ts) and the rule for names (src/shared/childNames.ts) both read. On its own, because each of them asks the other's side.
import { CONFUSABLES_PACKED, DIGIT_ZEROS, STRIP_RANGES } from './unicodeData';

// 1. Fold (same steps as coach_private.fold_text): odd spaces → space; NFKD; every Default_Ignorable_Code_Point and every Mark removed
//    (STRIP_RANGES, generated); NFKC; a small supplement of lookalikes UTS #39 does not map to Latin (IPA, small capitals); every
//    non-ASCII decimal digit → 0-9 (DIGIT_ZEROS, generated). Data: src/coachpage/unicodeData.ts (the server holds the same tables).
const ODD_SPACES = /[   -   　]/g;
const range = (a: number, b: number) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`;
const STRIP = new RegExp(`[${STRIP_RANGES.map(([a, b]) => range(a, b)).join('')}]`, 'gu');
const strip = (s: string) => s.normalize('NFKD').replace(STRIP, '');
// Supplement: lookalikes that UTS #39 leaves out or maps to a non-Latin letter. Must equal the translate() pair in fold_text and conf_round.
export const CONFUSABLES_FROM = 'аеорсухіјкмнтвѕԁһӏԛԝАЕОРСУХІКМНТВЅοαειικνρτυΑΒΕΙΚΜΝΟΡΤΧɑɐıɩɡʏʙᴄᴅᴇɪᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡᴢᴀĸ';
export const CONFUSABLES_TO = 'aeopcyxijkmhtbsdhlqwAEOPCYXIKMHTBSoaeiikvptuABEIKMNOPTXaaiigybcdeiklmnoprstuvwzak';
const SUPPLEMENT = new Map([...CONFUSABLES_FROM].map((c, i) => [c, CONFUSABLES_TO[i]]));
const supplement = (s: string) => { let o = ''; for (const ch of s) o += SUPPLEMENT.get(ch) ?? ch; return o; };
const digitValue = (c: number) => { for (const z of DIGIT_ZEROS) if (c >= z && c <= z + 9) return String(c - z); return null; };
export function foldText(text: string): string {
  const t = supplement(strip(String(text ?? '').replace(ODD_SPACES, ' ')).normalize('NFKC'));
  let out = ''; for (const ch of t) out += digitValue(ch.codePointAt(0)!) ?? ch; return out;
}
// UTS #39 skeleton for name matching (coach_private.name_key): map confusables, supplement, NFKD, strip; twice, lower-casing between.
let CONF: Map<string, string> | null = null;
const confusables = () => CONF ??= new Map(CONFUSABLES_PACKED.split(';').map(r => { const [s, t] = r.split(':'); return [String.fromCodePoint(parseInt(s, 16)), t.split(' ').map(h => String.fromCodePoint(parseInt(h, 16))).join('')]; }));
const confRound = (s: string) => { const m = confusables(); let o = ''; for (const ch of s) o += m.get(ch) ?? ch; return strip(supplement(o)); };
export const nameKey = (text: string) => confRound(confRound(foldText(text)).toLowerCase()).toLowerCase();

export const SEPARATOR_RANGES: [number, number][] = [[0x09, 0x0d], [0x20, 0x40], [0x5b, 0x60], [0x7b, 0x7e], [0xa0, 0xbf], [0x964, 0x965], [0x2000, 0x206f], [0x20a0, 0x20cf], [0x2100, 0x214f], [0x2190, 0x2bff], [0x3000, 0x303f], [0x1f000, 0x1faff]];
export const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SINGLES = new RegExp(`(?<![^${SEP}])[^${SEP}](?:[-._\u00b7\\s]+[^${SEP}](?![^${SEP}])){2,}`, 'gu');
export const joinSingleLetters = (key: string) => key.replace(SINGLES, m => m.replace(/[-._\u00b7\s]+/g, ''));
