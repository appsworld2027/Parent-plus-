// Lane RTU, last round's: names with the everyday endings of their own language, made by a list of names times a list of endings. Two questions: is it neither refused nor asked, and did the rule of the round before (namesAChild) still stop it.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/claude-0/s/088294314898/scratchpad/', W = process.env.W7_BUILD ?? `${S}w21`, V = '\u0D4D';
/** Malayalam: a chillu before an ending becomes its letter; before റെ it stays a consonant with a virama (രാജൻ, രാജന്റെ). */
const ml = (n: string) => { const last = [...n].at(-1)!, base = ({ 'ൻ': 'ന', 'ർ': 'റ', 'ൽ': 'ല', 'ൾ': 'ള', 'ൺ': 'ണ' } as Record<string, string>)[last], stem = n.slice(0, -1);
  if (last === 'ൻ') return [`${stem}ന${V}റെ`, `${stem}നെ`, `${stem}നോട്`, `${stem}ന്`, `${stem}നും`, `${stem}നുമായി`];
  if (base) return [`${stem}${base}ിന${V}റെ`, `${stem}${base}ിനെ`, `${stem}${base}ിന്`, `${stem}${base}ും`];
  if (/[ാെേിീുൂ]$/.test(n) || !/\p{M}$/u.test(n)) return [`${n}യുടെ`, `${n}യെ`, `${n}ക്ക്`, `${n}യും`]; return []; };
const plus = (ends: string) => (n: string) => ends.split(' ').map(e => n + e);
const bn = (n: string) => (n.endsWith('ৎ') ? ['তের', 'তকে', 'তও'].map(e => n.slice(0, -1) + e) : [...plus('কে ও ই দের টা')(n), n + (/[ািীুূেোৃ]$/.test(n) ? 'র' : 'ের')]);
const ta = (n: string) => { const s = n.replace(/்$/, ''), v = n.endsWith('்'); return n.endsWith('ம்') ? [n.slice(0, -2) + 'த்தின்', n.slice(0, -2) + 'த்துக்கு'] : v ? ['ின்', 'ை', 'ுக்கு', 'ுடன்', 'ும்', 'ிடம்', 'ோடு'].map(e => s + e) : /[ிீைே]$/.test(n) ? ['யின்', 'யை', 'க்கு', 'யுடன்', 'யும்'].map(e => n + e) : ['வின்', 'வை', 'வுக்கு', 'வுடன்', 'வும்'].map(e => n + e); };
const L: Record<string, [string, (n: string) => string[]]> = {
  Malayalam: ['രാജൻ സച്ചിൻ രോഹൻ അർജുൻ ആദിത്യൻ നിഥിൻ വിവാൻ മോഹൻ അശ്വിൻ ജീവൻ നന്ദൻ കിരൺ അരുൺ വരുൺ നിഖിൽ രാഹുൽ അമൽ സുധീർ സമീർ മീര ദിയ ശ്രേയ ഗൗരി മാളവിക അനു അഞ്ജലി ലക്ഷ്മി ഹരിത ദേവിക', ml],
  Bengali: ['অভিজিৎ সুজিৎ বিশ্বজিৎ সত্যজিৎ রোহন প্রিয়া দিয়া ঋতু সৌরভ অর্ণব অনির্বাণ তিথি সঞ্জয় মৌ রিয়া শুভ অয়ন পূজা কৃষ্ণা সায়ন্তিকা', bn],
  Tamil: ['கவின் கார்த்திக் அருண் முருகன் சரவணன் விக்ரம் செல்வம் சண்முகம் பிரியா மீனா திவ்யா யாழினி அபிராமி ஹரிணி தமிழ் வேலு மணி கண்ணன் ரோஹன் விஷ்ணு சஞ்சய் கிருஷ்', ta],
  Hindi: ['रोहन प्रिया दिया सिद्धार्थ ऋषभ श्रेया आर्यन कृति लक्ष्मी संजय पंकज अंकित गौरव विष्णु मधु उत्कर्ष ज़ोया अमृत वैष्णवी ऋत्विक ओजस ईश्वरी', plus('ने को का की के से में पर जी भैया दीदी वाला')],
  Marathi: ['रोहन प्रिया तन्मय मुक्ता सिद्धार्थ ज्ञानेश्वरी शंतनू विठ्ठल अथर्व सोनाली स्वानंदी मंगेश कौस्तुभ संकेत पंढरी', plus('ला चा ची चे च्या ने नं शी ताई दादा साठी कडून बरोबर मुळे')],
  Gujarati: ['રોહન પ્રિયા દિયા હાર્દિક ધ્રુવી પંક્તિ સંજય ઋત્વિક કૃતિ જીગ્નેશ હેત્વી અંકિત મૌલિક', plus('ને ના ની નો નું થી માં ભાઈ બેન સાથે માટે એ')],
  Telugu: ['రాము సిరి అంజలి లక్ష్మి కృష్ణ వంశీ అరుణ్ కార్తీక్ శ్రీను సౌమ్య రోహన్', plus('కి ని తో గారు లా కోసం')],
  Kannada: ['ಅರುಣ್ ಸುಮಂತ್ ಗೌತಮ್ ಅನಿಕಾ ಪಲ್ಲವಿ ಸಿರಿ ರೋಹನ್ ಲಕ್ಷ್ಮಿ', n => (n.endsWith('್') ? ['ನ', 'ನಿಗೆ', 'ಗೆ', 'ನನ್ನು'].map(e => (e === 'ಗೆ' ? n : n.slice(0, -1)) + e) : ['ಗೆ', 'ಯ', 'ಯನ್ನು', 'ಯಿಂದ'].map(e => n + e))],
  Punjabi: ['ਗੁਰਪ੍ਰੀਤ ਸਿਮਰਨ ਜਸਲੀਨ ਹਰਮਨ ਪ੍ਰਿਆ ਅੰਮ੍ਰਿਤ', plus('ਨੇ ਨੂੰ ਦਾ ਦੀ ਜੀ ਵੀਰ')],
  Odia: ['ରୋହନ ପ୍ରିୟା ଲିପିକା ଅଙ୍କିତା ଶୁଭମ', plus('କୁ ର ଙ୍କର ଠାରୁ ଭାଇ')],
  Latin: ['Rohan Priya Aarav Zoya Om Dev Joy Anu Ria Krishna Harpreet Meenakshi Mohammed Christopher Zainab', plus('bhai ben ji la ne cha chi ko s da di garu anna akka chettan kutty')],
};
type Q = { text: string; name: string }; type A = { certain: boolean; ask: string[] };
const db = (list: Q[]): A[] => JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt'], { encoding: 'utf8', maxBuffer: 1e8, input: `select jsonb_agg(jsonb_build_object('certain',n.certain,'ask',n.ask) order by i) from jsonb_array_elements($j$${JSON.stringify(list)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'text', array[x->>'name']) n;` }));
test('names with their endings', async () => {
  const { mayNameAChild, namesAChild } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`); const out: string[] = [];
  for (const [l, [names, ends]] of Object.entries(L)) {
    const list = names.split(' ').flatMap(name => ends(name).map(text => ({ name, text }))), sql = db(list); let silent = 0, worse = 0, differ = 0;
    list.forEach((q, i) => { const d = sql[i].certain || sql[i].ask.length > 0, app = mayNameAChild(q.text, [q.name]); if (d !== app) differ++; if (!d) { silent++; const before = namesAChild(q.text, [q.name]); if (before) worse++; out.push(`SENT | ${l} | ${q.name} | ${q.text}${before ? ' | the rule before stopped it' : ''}`); } });
    out.push(`== ${l}: ${list.length} forms, ${silent} sent in silence, ${worse} of them stopped by the rule before; app and database differ ${differ}`);
  }
  writeFileSync(`${S}rtu/fuzz.txt`, out.join('\n') + '\n'); expect(out.length).toBeGreaterThan(5);
});
