// W3.0 (8.12, 16.09): ONE case table for the public-text validator, used by both the client mirror
// (tests/v4plus/coachpage-validate.test.ts → src/coachpage/validate.ts) and the server check
// (tests/v4plus/coach-page-snapshot-db.test.ts → coach_private.public_text_error in
// supabase/candidates/202612141825_coach_page_snapshot.sql). Rows marked README come from the V4+ prototype README
// "Validator limits" list (the known bypasses of the prototype's pattern validator). Fictional data only.
export const ROSTER = ['Aarav Sharma', 'Meera-Jo D’Souza', 'Kabir'];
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
];
export const ALLOWED: string[] = [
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
