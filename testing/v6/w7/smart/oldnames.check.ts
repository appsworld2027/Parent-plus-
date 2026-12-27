// P296 round 8: 13701, 13702, 13719, 13720, 13583, asked of the app's rule and of the rule in the local database. The lines of the findings, and pairs of my own. Fictional names. Expected: expected-oldlist.ts.
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { namesIn } from '../../../../src/shared/childNames';
import { EVERYDAY, EVERYDAY_NAMES } from '../../../../tests/names-tester-cases';
import { csv } from './kit';

type Case = [child: string, text: string];
const both = (list: string, first: string, second: string): Case[] => list.split('|').flatMap(pair => {
  const [a, b] = pair.trim().split(/\s+/);
  return [[a, second.replace('X', b)], [b, first.replace('X', a)]] as Case[];
});
const EN = 'X sang well', HI = 'X ने अच्छा गाया';
const SETS: Record<string, Case[]> = {
  '13701 lines of the finding': [['Rohan', 'रोहन ने अच्छा गाया'], ['Mira', 'मीरा ने अच्छा गाया'], ['Priya', 'প্রিয়া ভালো গেয়েছে'], ['Diya', 'દિયાએ સરસ ગાયું'], ['Kavin', 'கவின் நன்றாகப் பாடினான்'], ['रिया', 'Riya sang well']],
  '13701 my pairs, Devanagari': both('Aarav आरव|Aditi अदिति|Ananya अनन्या|Arjun अर्जुन|Ayaan अयान|Dhruv ध्रुव|Gauri गौरी|Harsh हर्ष|Isha ईशा|Ishaan ईशान|Kabir कबीर|Kiran किरण|Krish कृष|Lakshmi लक्ष्मी|Manav मानव|Meera मीरा|Nandini नंदिनी|Neha नेहा|Nikhil निखिल|Pooja पूजा|Rahul राहुल|Reyansh रेयांश|Sanya सान्या|Shreya श्रेया|Siddharth सिद्धार्थ|Tanvi तन्वी|Varun वरुण|Vihaan विहान|Yash यश|Zoya ज़ोया', EN, HI),
  '13701 my pairs, Bengali': both('Riya রিয়া|Ankita অঙ্কিতা|Sourav সৌরভ', EN, 'X ভালো গেয়েছে'),
  '13701 my pairs, Gujarati': both('Hetal હેતલ|Jiya જિયા|Krishna કૃષ્ણ', EN, 'X સરસ ગાયું'),
  '13701 my pairs, Tamil': both('Arun அருண்|Nila நிலா|Kavya காவ்யா', EN, 'X நன்றாகப் பாடினார்'),
  '13701 my pairs, Telugu': both('Ramya రమ్య|Sravani శ్రావణి|Karthik కార్తీక్', EN, 'X బాగా పాడారు'),
  '13701 my pairs, Punjabi': both('Simran ਸਿਮਰਨ|Harpreet ਹਰਪ੍ਰੀਤ', EN, 'X ਨੇ ਸੋਹਣਾ ਗਾਇਆ'),
  '13701 my pairs, Malayalam': both('Devika ദേവിക|Nikhil നിഖിൽ', EN, 'X നന്നായി പാടി'),
  '13701 my pairs, Kannada': both('Ananya ಅನನ್ಯ|Chandan ಚಂದನ್', EN, 'X ಚೆನ್ನಾಗಿ ಹಾಡಿದರು'),
  '13702': [['সুজিৎ', 'সুজিতের গান সুন্দর'], ['অভিজিৎ', 'অভিজিতের ছবি সুন্দর'], ['অভিজিৎ', 'অভিজিতকে শাবাশ'], ['সুজিৎ', 'সুজিতকে শাবাশ'], ['বিশ্বজিৎ', 'বিশ্বজিতের গান'], ['ইন্দ্রজিৎ', 'ইন্দ্রজিতও ভালো'], ['ज्योत्स्ना', 'ज्योत्सना ने अच्छा गाया']],
  '13719': [['Rohit Das', 'दास ने गाया'], ['Rahul Rao', 'राव ने गाया'], ['Isha Sen', 'सेन ने गाया'], ['Neha Rai', 'राय ने गाया'], ['Sam Dey', 'দের গান সুন্দর'], ['रोहित दास', 'Das sang well'], ['राहुल राव', 'Rao sang well']],
  '13720 Urdu and Devanagari': both('عائشہ आयशा|فاطمہ फ़ातिमा|احمد अहमद|زویا ज़ोया|سارا सारा|علی अली|حمزہ हमज़ा|ریحان रेहान|مریم मरियम|یوسف यूसुफ़|ثنا सना|عمر उमर', 'X نے اچھا گایا', HI),
  '13720 other Indian pairs': [['ആദി', 'ஆதி நன்றாகப் பாடினான்'], ['રિયા', 'रिया ने अच्छा गाया'], ['রিয়া', 'रिया ने अच्छा गाया'], ['कविता', 'கவிதா நன்றாகப் பாடினாள்'], ['రవి', 'रवि ने अच्छा गाया'], ['ಅನಿಕಾ', 'అనికా బాగా పాడింది'], ['ਸਿਮਰਨ', 'सिमरन ने अच्छा गाया'], ['ദേവിക', 'देविका ने अच्छा गाया']],
};
/** The rule of the local database: true for certain, and the words it asks about. */
function database(rows: Case[]): { certain: boolean; ask: string }[] {
  const values = rows.map(([child, text], i) => `(${i}, $q$${child}$q$, $q$${text}$q$)`).join(',');
  const query = `select r.i, c.certain, array_to_string(c.ask, ',') from (values ${values}) r(i, child, said), lateral coach_private.name_check(r.said, string_to_array(r.child, ',')) c order by 1;`;
  const text = execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-F', '\t', '-v', 'ON_ERROR_STOP=1'], { encoding: 'utf8', input: query });
  return text.split('\n').filter(Boolean).map(line => { const [, certain, ask] = line.split('\t'); return { certain: certain === 't', ask }; });
}
const verdict = (certain: boolean, ask: string) => (certain ? 'refused' : ask ? `asked: ${ask}` : 'SILENT');

it('names of the old list', () => {
  const out: Record<string, unknown>[] = [];
  for (const [set, cases] of Object.entries(SETS)) {
    const theirs = database(cases), silent: string[] = []; let app0 = 0, db0 = 0;
    cases.forEach(([child, text], i) => {
      const found = namesIn(text, [child]), app = verdict(found.certain, found.ask.join(',')), db = verdict(theirs[i].certain, theirs[i].ask);
      if (app === 'SILENT') app0++; if (db === 'SILENT') db0++; if (app === 'SILENT' || db === 'SILENT') silent.push(`${child} / ${text} [app ${app}, database ${db}]`);
      out.push({ set, child, text, app, database: db });
    });
    console.log(`${set}: ${cases.length} lines; silent in the app ${app0}, in the database ${db0} ${silent.join(' | ')}`);
  }
  let lines = 0, refused = 0, asked = 0, dbRefused = 0, dbAsked = 0; const which: string[] = [];
  for (const [language, texts] of Object.entries(EVERYDAY)) {
    const kids = EVERYDAY_NAMES[language], theirs = database(texts.map(t => [kids, t]));
    texts.forEach((text, i) => {
      const found = namesIn(text, kids.split(',')); lines++;
      if (found.certain) { refused++; which.push(`${language}: ${text}`); } else if (found.ask.length) asked++;
      if (theirs[i].certain) dbRefused++; else if (theirs[i].ask) dbAsked++;
      out.push({ set: `13583 ${language}`, child: '20 names', text, app: verdict(found.certain, found.ask.join(',')), database: verdict(theirs[i].certain, theirs[i].ask) });
    });
  }
  console.log(`13583: ${lines} everyday sentences; app refused ${refused}, asked ${asked}; database refused ${dbRefused}, asked ${dbAsked}`); which.forEach(w => console.log(`  refused ${w}`));
  const plain: Case[] = [['Rohit Das', 'दस मिनट अभ्यास करें'], ['અનુ', 'પાણીની બોટલ અને ટુવાલ લાવજો'], ['அனு', 'அனைவரும் நன்றாக ஆடினார்கள்'], ['परी', 'परीक्षेनंतर भेटू'], ['மாலா', 'மாலை ஐந்து மணிக்கு'], ['மணி', 'ஐந்து மணிக்கு வாருங்கள்']], theirs = database(plain);
  plain.forEach(([child, text], i) => { const found = namesIn(text, [child]); console.log(`  ordinary words, ${child} / ${text}: app ${verdict(found.certain, found.ask.join(','))}, database ${verdict(theirs[i].certain, theirs[i].ask)}`); });
  csv('old-names.csv', out); expect(out.length).toBeGreaterThan(150);
});
