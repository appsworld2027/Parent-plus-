// W3.0 (8.12, 16.09): ONE case table for the public-text validator, used by both the client mirror
// (tests/v4plus/coachpage-validate.test.ts → src/coachpage/validate.ts) and the server check
// (tests/v4plus/coach-page-snapshot-db.test.ts → coach_private.public_text_error in
// supabase/candidates/202612141826_coach_page_snapshot.sql). Rows marked README come from the V4+ prototype README
// "Validator limits" list (the known bypasses of the prototype's pattern validator). Fictional data only.
export const ROSTER = ['Aarav Sharma', 'Meera-Jo D’Souza', 'Kabir', 'Riya'];
export type Kind = 'contact' | 'address' | 'claim' | 'child';
export const BLOCKED: [string, Kind][] = [
  ['Call 98765 43210 for details', 'contact'],
  ['Call 98765 432101 today', 'contact'],
  ['Call nine eight seven six five four three two one zero', 'contact'],
  ['nein ate sevn six five four three two one zero', 'contact'], // README: misspelled number words
  ['double nine eight seven six five four three two', 'contact'],
  ['mail me: ananya at gmail dot com', 'contact'],
  ['ananya[at]example dot test', 'contact'],
  ['snap ananya_d', 'contact'], // README: bare handle after "snap"
  ['a n a n y a dot draws on the gram', 'contact'], // README: spaced handle, no @, no provider
  ['find me on insta', 'contact'],
  ['WhatsApp me any time', 'contact'],
  ['visit www.example.test', 'contact'],
  ['９８７６５４３２１０', 'contact'],
  ['Classes at 12 Park Road', 'address'],
  ['Flat 4B, Sunrise Apartments', 'address'],
  ['behind the big banyan tree', 'address'], // README: landmark with no place-type word
  ['near Sharma Sweets', 'address'], // README
  ['opposite the metro station', 'address'],
  ['mandir ke paas', 'address'],
  ['PIN 560001', 'address'],
  ['House #45, first floor', 'address'],
  ['A-204, 3rd cross', 'address'],
  ['No.1 drawing coach in town', 'claim'],
  ['Best art teacher for kids', 'claim'],
  ['5 star rated classes', 'claim'],
  ['100+ happy students', 'claim'],
  ['Parents’ favourite art class', 'claim'], // README: praise not on the list
  ['The first choice of families', 'claim'], // README
  ['Guaranteed results', 'claim'],
  ['20% off this month', 'claim'],
  ['Free trial class this week', 'claim'],
  ['Limited seats, enrol now', 'claim'],
  ['Certified art teacher', 'claim'],
  ['Aarav made a lovely pot', 'child'],
  ['Well done SHARMA', 'child'],
  ['Meera’s painting', 'child'],
  ['Ask Kabir.', 'child'],
  ['Ааrav made a pot', 'child'], // README: homoglyphs (Cyrillic А and а)
  ['Kаbir2 is here', 'child'],
  // P126 review of #450 (HIGH 2): possessive without apostrophe, accents, lookalikes, dotted or spaced single letters.
  ['Kabirs first painting', 'child'], ['KABIRS painting', 'child'], ['Riyas drawing', 'child'], ['Kábir made a pot', 'child'], ['Kɑbir made a pot', 'child'],
  ['A.a.r.a.v made a pot', 'child'], ['K a b i r made a pot', 'contact'],
  // P126 (MEDIUM): prototype B5 bypasses.
  ['9845O12345', 'contact'], ['nine8four5zero1two3four5', 'contact'],
  // P126 residual list, closed cheaply.
  ['98765 43S1O', 'contact'], ['watsapp me', 'contact'], ['ping me on telegrm', 'contact'], ['message me on signal', 'contact'], ['discord ananya', 'contact'], ['ananya at proton', 'contact'],
  ['PIN 560-038', 'address'], ['sec 21', 'address'], ['Blk C', 'address'], ['Lane 5', 'address'], ['Gali no 3', 'address'], ['above HDFC bank', 'address'],
  ['Taught 500 students', 'claim'], ['Only 3 seats left', 'claim'], ['Free demo class', 'claim'],
  // L5b (W3.1): bare counts of learners or parents (L9 gap): a number, in digits or words, before students/kids/children/parents/families/learners.
  ['25 students learn with me', 'claim'], ['five kids in every class so far', 'claim'], ['Over 40 children taught clay', 'claim'], ['1,200 parents chose us', 'claim'],
  // L5b claim gaps (P137, L9): "best in <place>", awards, "leading"/"renowned" tutor, counts taught.
  ['Best in city', 'claim'], ['Best in city for clay', 'claim'], ['The best in Bengaluru', 'claim'], ['Award-winning coach', 'claim'], ['award winning art classes', 'claim'],
  ["India's leading tutor", 'claim'], ['India’s leading tutor', 'claim'], ['A renowned drawing teacher', 'claim'], ['500 students taught', 'claim'], ['Taught five hundred kids', 'claim'],
  // P137 review of #488 (M3): counts with "more than", "so far", "in a year".
  ['more than 500 students', 'claim'], ['300 students so far', 'claim'], ['500 children in a year', 'claim'], ['Over 200 kids every year', 'claim'],
  // P137 re-review of #488 (M3): a count after "and" or "or" is still a count.
  ['Teaching maths and 300 students so far', 'claim'], ['Drawing or 50 kids every week', 'claim'],
  // P126 round 3 (HIGH): invisible characters, marks, Cherokee and small capitals inside a name.
  ['Kab\ufe0fir made a pot', 'child'], ['Kab\u{e0020}ir made a pot', 'child'], ['Kab\u180bir made a pot', 'child'], ['Kab\u3164ir made a pot', 'child'],
  ['Kab\u093cir made a pot', 'child'], ['Kab\u064bir made a pot', 'child'], ['\u13e6abir made a pot', 'child'], ['\u1d0b\u1d00\u0299\u026a\u0280 made a pot', 'child'],
];
// The prototype's full regression lists (qa/regress.mjs BLOCK, B4, B5 and ALLOW, A4, A5; its roster Aarav, Riya, Kabir, Meera). Any kind.
export const PROTOTYPE_BLOCK: string[] = ['Call 9876543210', 'Call 98765 43210', 'Ring 98-765-432-10', '+91 98765 43210', '(987) 654-3210 any time', 'nine eight seven six five four three two one zero', 'call nine eight seven six five four', 'ananya at gmail dot com', 'ananya@gmail.com', 'write to ananya.art on yahoo', 'mail me on outlook', 'follow @ananya_art', 'wa.me/919876543210', 'Message me on WhatsApp', 'Find me on Telegram', 'DM me on insta', 'www.ananya-art.in', 'https://ananya.example', 'House 12/3, Indiranagar', '#45, 2nd Main', 'Flat A-204, Green Towers', '12, 4th Cross, MG Road', 'Near Forum Mall, Koramangala', 'Opposite City Park', '560038', 'Indiranagar 560 038', 'Sector 21, Noida', 'Block C, Phase 2', 'Prestige Apartments, Whitefield', 'HSR Layout', 'Lake View Society', '3rd Floor, Jain Heights', 'Flat 4B', 'Rated 5 stars by parents', '4.9★ rating', 'No.1 drawing class', 'Number one coach in Bengaluru', 'Best art teacher in town', 'Top coach', '200+ happy students', 'Trusted by 50 parents', 'Flat 20% discount', 'Festive offer on fees', 'Enrol now!', 'Enroll now', 'Limited seats', 'Guaranteed results', 'Riya’s mom says hello', "Riya's mom says hello", 'Great work by Aarav', '(Kabir) joined us', 'Aarav2 won', 'RIYA did well', 'Kathak with Meera',
  'Ananya nine 8 seven 6 five 4 three 2 one 0', 'Message me: nine 8 seven 6 five 4 three 2 one 0, or ananya[at]zoho[dot]in, IG ananya.draws', 'Indiranagar, opposite metro station', '5-star coach, number 1 in the area', 'Toppers every year, 50 percent off for siblings', 'Sketch walk near the big temple', 'free trial', 'most popular',
  'Call 9 8 7 6 5 4 3 2 1 0', '98765-43210', '987.654.3210', 'double nine eight seven six five four three two', 'ananya (at) gmail (dot) com', 'ananya at zoho dot in', 'IG: ananya.draws', 'yt ananyadraws', 'snapchat ananya_d', 'fb ananya.art', 'wa 9876543210', 'NEAR the lake', 'next to Cafe Coffee Day', 'behind the school', 'beside temple road', '5 star rated', 'star rated coach', 'No 1 art class', '#1 coach', '30% off this month', 'limited batch', 'sibling discount', 'Enroll now',
  '9845O12345', 'nine8four5zero1two3four5', 'ananya @ artstudio . in', 'Close to Forum Mall', 'In front of St. Mary’s school', 'mandir ke paas', 'Ranked first', '100% results', 'Most loved', 'the best coach', 'top-rated', 'special offer', 'limited seats', '९८४५०१२३४५', '９８４５０１２３４５', 'snapchat ananya'];
export const PROTOTYPE_ALLOW: string[] = ['Indiranagar, Bengaluru', 'Koramangala', 'I teach drawing for 5–7 years.', '₹1,500 a month', '2 seats in the 5 PM batch', '5–7 years', 'Teaching children since 2019', 'BFA in painting', 'Games first, learning follows.', 'We explore shapes, lines and colour.', 'Classes on Monday, Wednesday and Friday', 'Batch 1 · Drawing · 4:00 PM', 'Bring a pencil and an eraser.', 'Online or at my home', 'One circle, five creations', 'Mixed ages welcome', 'Wet-on-wet skies', 'Middle C and finger numbers', 'Main idea: have fun', 'Open floor and music player', 'Riyaz sir teaches tabla too', 'Grade 2 to 5 maths', 'Sa re ga with the tanpura', 'Phonics for 3–5 years',
  'I offer weekend classes', 'We meet at the community hall', 'Breathe in for four, out for four', 'Ages 6 to 8', 'Two-colour sky', 'Stop-and-freeze shapes on the floor', 'First ten words',
  'I offer drawing classes', 'do their best', 'on top of the beam', 'Limited to small groups', 'Up to 6 children per batch', 'Fees 1200 1500 2000 by level', '2011-2016', 'near post', 'behind the beat', 'Snap your fingers',
  // P126 review of #450 (MEDIUM): false positives that must pass.
  'Rated games every Saturday', 'Our class is near Koramangala', 'RYT 200 yoga teacher',
  // P126 round 3 (LOW): false positives that must pass.
  'Discord-free practice', 'Phase 1 is warm-up, phase 2 is play', 'Swim lane 3 is for beginners', 'Sales of artwork go to charity', 'Main Road classes are closed', '1/2 hour warm-up', 'Count one two three four five six seven with me'];
// "Digits split across fields": a mobile number cut in two over separate fields (checked over the whole page, not field by field).
export const SPLIT_ACROSS_FIELDS = { activity: 'Clay modelling', about: 'Weekend clay classes, call 98765 for details please.', age_group: '4 to 7', area: 'Fictional Area', price_note: '43210 after six' };
// Every Unicode decimal-digit set the client's JavaScript knows (\p{Nd}), as 10-digit runs: the parity corpus.
export function digitScriptCorpus(): string[] {
  const out: string[] = [];
  for (let c = 0x31; c <= 0x10ffff; c++) {
    if (!/\p{Nd}/u.test(String.fromCodePoint(c)) || /\p{Nd}/u.test(String.fromCodePoint(c - 1))) continue;
    let n = 0; while (/\p{Nd}/u.test(String.fromCodePoint(c + n))) n++;
    for (let k = 0; k < n; k += 10) out.push(`Call ${[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(d => String.fromCodePoint(c + k + d)).join('')} for details`);
    c += n - 1;
  }
  return out;
}
// Deterministic mixed corpus: templates × fragments (names, digits, words), for "both sides give the same verdict" beyond the fixed rows.
export function mixedCorpus(): string[] {
  const parts = ['Kabir', 'Kabirs', 'Kábir', 'Aarav', 'riya', 'Riyaz', 'near', 'near the park', 'behind', 'opposite', 'best', 'top', 'rated', 'Rated 5', '98765', '43210', '9845O1', 'nine', 'eight', 'four5', 'at gmail dot com', 'insta', 'snap', 'Snap your', 'sector 4', 'lane', 'Lane 5', 'Main', '560038', '1500', '2000', 'per month', 'ages 4 to 7', 'free', 'trial', 'demo', 'seats', 'only 3', 'favourite', 'certified', 'classes', 'clay', 'fun'];
  const out: string[] = []; let x = 7;
  for (let i = 0; i < 400; i++) { const k = 1 + (i % 4); const w: string[] = []; for (let j = 0; j < k; j++) { x = (x * 1103515245 + 12345) % 2147483648; w.push(parts[x % parts.length]); } out.push(w.join(' ')); }
  return out;
}
export const ALLOWED: string[] = [
  // P137 (M3): limits on group size stay honest.
  'No more than 6 children per batch', 'Not more than 8 kids in a class', 'At most 5 learners in a group',
  // L5b claim gaps: honest wording that must still pass.
  'Do your best in every class', 'Children try their best in each game', 'Leading the warm-up together', 'Learners take turns leading the song', 'We draw what we win at the fair', 'Rewards for effort, not prizes',
  // L5b: group sizes and age ranges are not counts of learners.
  'Groups of 6 children', '6 children per batch', 'Ages 4 to 7 kids', 'For 5-7 children, small batches', 'Up to 8 students in a batch',
  'Weekend clay classes for young children, taught my way.',
  'Ages 4 to 7, 2 classes a week',
  'Fee from 1,500 a month',
  'Rs 1500 - 2000 per month',
  'Founded in 2019, 12 years teaching',
  'Fictional Area',
  'Clay modelling',
  'We use soft clay and safe tools.',
  'Small groups, gentle pace, lots of play.',
  'Do your best each class and have fun.',
  'Learn colours, shapes and stories.',
  'Polka dot patterns and printing',
  'Saturday and Sunday mornings',
  'Kabirdas poems and songs',
  '4 to 7',
  'Fictional 1500 per month',
  'Ref 98765 4321 in the brochure', // V4 scenario N3: nine digits in groups is not a phone number
  'Weekend clay classes with floor exercises and cross-training games for kids.',
];
import { CONFUSABLES_PACKED } from '../../src/coachpage/unicodeData';
// Every Default_Ignorable_Code_Point and every Mark JavaScript knows, inserted inside "Kabir" (roster: Kabir).
export function ignorableAndMarkCorpus(): string[] {
  const out: string[] = [];
  for (let c = 0; c <= 0x10ffff; c++) { if (c >= 0xd800 && c <= 0xdfff) continue; const ch = String.fromCodePoint(c); if (/[\p{Default_Ignorable_Code_Point}\p{M}]/u.test(ch)) out.push(`Kab${ch}ir made a pot`); }
  return out;
}
// Every UTS #39 confusable whose prototype is one of the letters of "Kabir", substituted for that letter.
export function confusableNameCorpus(): string[] {
  const out: string[] = [];
  for (const row of CONFUSABLES_PACKED.split(';')) {
    const [s, t] = row.split(':'); const target = t.split(' ').map(h => String.fromCodePoint(parseInt(h, 16))).join('').toLowerCase();
    const i = 'kabir'.indexOf(target); if (target.length !== 1 || i < 0) continue;
    const name = 'Kabir'.split(''); name[i] = String.fromCodePoint(parseInt(s, 16)); out.push(`${name.join('')} made a pot`);
  }
  return out;
}

