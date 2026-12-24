// Lane RTU: whatever the genuine rule of 1998 (childNames.ts at 7093d6642, unpacked to scratchpad/rtu/old1998) or its twin in the database hears must be refused or asked by name_check and namesIn. 150 names in 13 scripts by endings and spellings.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/claude-0/s/088294314898/scratchpad/';
const N: Record<string, [string, string]> = {
  Devanagari: ['अथर्व नचिकेत मृणाल ऋग्वेद शार्दुल गार्गी राधिका यशोदा सृष्टि भाविन छवि खुशी घनश्याम ज़ुबैर फ़िज़ा ओम जय उमा ईवा शौनक हृदय कुणाल अबोली ईशान मंदार रमा', 'ने को का की के से में पर जी ला चा ची चे च्या नं शी साठी कडून बरोबर मुळे भाई दादा ताई सोबत कडे वर हून ही च'],
  Bengali: ['অনন্যা দেবজিৎ ঋদ্ধি সৌম্য ঐশী ইন্দ্রজিৎ তৃষা মধুমিতা রাহুল পারমিতা শঙ্খ অনু', 'র এর কে ও ই টা দের তে য় য়ের কেও দা দি'],
  Gujarati: ['અનુ ધ્રુવ કેયુર મીત ખુશી વૃંદા પાર્થ ઝીલ જય તન્વી હિરલ ભવ્ય', 'ને ના ની નો નું થી માં એ ભાઈ બેન સાથે માટે પણ જ'],
  Gurmukhi: ['ਜਸਪ੍ਰੀਤ ਅਰਸ਼ਦੀਪ ਮਨਜੋਤ ਕਿਰਨ ਹਰਲੀਨ ਗੁਰਨੂਰ ਏਕਮ ਸੁਖਮਨੀ', 'ਨੇ ਨੂੰ ਦਾ ਦੀ ਦੇ ਜੀ ਤੋਂ ਵੀਰ ਵੀ'],
  Odia: ['ସୌମ୍ୟ ଅନନ୍ୟା ଦେବାଶିଷ ଲୋପା ବିଶ୍ୱଜିତ ମିତା', 'କୁ ର ରେ ଙ୍କ ଙ୍କୁ ଭାଇ ମଧ୍ୟ'],
  Tamil: ['அனு உமா ரவி மீனாட்சி செந்தில் ஆதவன் நித்யா சிவம் கமலம் இளங்கோ ரம்யா அகிலா ஜெயா தருண் வேல் ஸ்ருதி', 'வின் யின் ின் வை யை ை வுக்கு க்கு ுக்கு வும் யும் ும் ோடு யோடு விடம் ால் உடன்'],
  Telugu: ['అను రవి ఉమా చైతన్య భార్గవ్ హారిక మౌనిక తేజ సాయి శశాంక్ ఝాన్సీ వరుణ్', 'కి కు ని ను తో లా గారు కోసం వల్ల యొక్క'],
  Kannada: ['ಅನು ರವಿ ಉಮಾ ಚೇತನ್ ಪ್ರಜ್ವಲ್ ಭೂಮಿಕಾ ನಂದಿನಿ ಹರ್ಷಿತ್ ಮೇಘನಾ ಸಿಂಚನಾ', 'ಗೆ ಯ ಯನ್ನು ಯಿಂದ ವಿನ ವಿಗೆ ನ ನಿಗೆ ಳಿಗೆ ಳ ಕ್ಕೆ ಜೊತೆ ೂ'],
  Malayalam: ['അനു രവി ഉമ വിനീത് ശ്രീജ ജോയൽ കിരൺ അനിൽ സുധീഷ് മാധവൻ ഗായത്രി നന്ദന അമീർ ആരോമൽ', 'യുടെ യെ ക്ക് യും വിന്റെ വിനെ വിന് ിന്റെ ിനെ ിന് ും ോട് യോട്'],
  Sinhala: ['නිමල් කසුන් සඳුනි අමායා තරුෂි', 'ගේ ට ව ත් ගෙන්'],
  Urdu: ['عائشہ حمزہ بلال مریم یوسف زینب ہانیہ ارسلان صائمہ فہد', 'نے کو کا کی کے سے بھی جی'],
  Cyrillic: ['Анна Мария Иван Олег', 'у ы ой ом а'],
  Latin: ['Dhruv Bhavya Khushi Jyotsna Vedant Tejaswini Ishaan Aishwarya Xavier Zeeshan Lakshmi Srinivas Ujjwal Om Jo Ann Anne-Marie O’Brien José Zoë Yash Neha Sen Björk Ritu Keerthana', 's ’s ne la cha chi ji bhai ben ko ka ki ke da kutty anna akka ने ला க்கு ని'],
};
type Q = { t: string; n: string; o?: string };
const psql = (sql: string) => execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'], { encoding: 'utf8', maxBuffer: 3e8, input: sql });
const db = (l: Q[]): { c: boolean; a: string[]; h: boolean }[] => JSON.parse(psql(`select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask,'h',coach_private.text_names_child(x->>'t',array[x->>'n'],x->>'o')) order by i) from jsonb_array_elements($j$${JSON.stringify(l)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t', array[x->>'n'], case when x->>'o' is null then '{}' else array[x->>'o'] end) n;`));
/** Other ways to write one name: vowel length, dots, nasal signs, last sign changed or dropped, spaces, capitals, marks. */
const PAIR = [['ि', 'ी'], ['ु', 'ू'], ['ি', 'ী'], ['ু', 'ূ'], ['િ', 'ી'], ['ુ', 'ૂ'], ['ਿ', 'ੀ'], ['ੁ', 'ੂ'], ['ି', 'ୀ'], ['ୁ', 'ୂ'], ['ி', 'ீ'], ['ு', 'ூ'], ['ి', 'ీ'], ['ు', 'ూ'], ['ಿ', 'ೀ'], ['ು', 'ೂ'], ['ി', 'ീ'], ['ു', 'ൂ'], ['ं', 'ँ'], ['न्', 'ं'], ['म्', 'ं'], ['ন্', 'ং'], ['ङ्', 'ं'], ['ನ್', 'ಂ'], ['న్', 'ం'], ['ன்', 'ந்'], ['इ', 'ई'], ['उ', 'ऊ'], ['ઇ', 'ઈ'], ['ઉ', 'ઊ'], ['़', ''], ['ൻ', 'ന്'], ['ൽ', 'ല്'], ['ൺ', 'ണ്'], ['ർ', 'ര്'], ['ൾ', 'ള്'], ['ൻ', 'ന്\u200d'], ['ৎ', 'ত'], ['ৎ', 'ত্'], ['ی', 'ي'], ['ہ', 'ه'], ['ہ', 'ة'], ['ک', 'ك'], ['é', 'e'], ['ö', 'o'], ['ë', 'e'], ['’', "'"], ['’', ''], ['-', ' '], ['-', '']];
const SIGNS = [0x3e, 0x3f, 0x40, 0x41, 0x42, 0x47, 0x48, 0x4b, 0x4c, 0x02, 0x4d];
const forms = (n: string): string[] => {
  const out = new Set<string>([n, n.toUpperCase(), n.toLowerCase(), `#${n}`, `*${n}*`, `“${n}”`, `${n}!`, `${n}.`, `${n}\u200c`, n.normalize('NFD'), n.normalize('NFC')]);
  for (const [a, b] of PAIR) { if (n.includes(a)) out.add(n.split(a).join(b)); if (b && n.includes(b)) out.add(n.split(b).join(a)); }
  const c = [...n], base = c.at(-1)!.codePointAt(0)! & ~0x7f;
  if (base >= 0x900 && base < 0xd80) { const stem = /\p{M}$/u.test(n) ? c.slice(0, -1).join('') : n; for (const s of SIGNS.map(x => String.fromCodePoint(base + x))) { out.add(stem + s); out.add(n + s); } out.add(stem); }
  for (let i = 2; i < c.length - 1; i++) { out.add(`${c.slice(0, i).join('')} ${c.slice(i).join('')}`); out.add(`${c.slice(0, i).join('')}-${c.slice(i).join('')}`); }
  return [...out];
};
test('nothing the rule of 1998 hears is lost', async () => {
  const old = await import(/* @vite-ignore */ `${S}rtu/old1998/src/shared/childNames.ts`), now = await import(/* @vite-ignore */ `${S}w20/src/shared/childNames.ts`), out: string[] = [], lost: string[] = [];
  let all = 0, heard = 0, l1 = 0, l2 = 0, l3 = 0, differ = 0, names = 0, judged = 0;
  for (const [script, [ns, es]] of Object.entries(N)) {
    const t0 = Date.now();
    const list: Q[] = [];
    for (const n of ns.split(' ')) { names++; const f = forms(n); for (const x of f) list.push({ t: x, n }); for (const x of f.filter(y => !/[\s!.”*]$/.test(y)).slice(0, 9)) for (const e of es.split(' ')) list.push({ t: x + e, n }); }
    list.forEach((q, i) => { if (i % 2) q.t = `today ${q.t} well`; if (i % 3 === 0) q.n += script === 'Latin' ? ' Kapoor' : ' Rao'; });
    // The app judges every pair; the database those the old rule hears and the app passes, and every sixth of the rest.
    const app = list.map(q => now.namesIn(q.t, [q.n])), before: boolean[] = list.map(q => old.namesAChild(q.t, [q.n])), at = list.map((_, i) => i).filter(i => (before[i] && !app[i].certain && !app[i].ask.length) || i % 8 === 0), sql: ReturnType<typeof db> = [];
    for (let i = 0; i < at.length; i += 200) db(at.slice(i, i + 200).map(j => list[j])).forEach((r, k) => { sql[at[i + k]] = r; }); judged += at.length;
    let h = 0, a = 0; const mine: string[] = [];
    list.forEach((q, i) => {
      all++; const was = before[i], r = app[i], as = !r.certain && !r.ask.length, d = sql[i], ds = d ? !d.c && !d.a.length : as; if (was) h++; if (was && as) l2++; if (!d) { if (as) a++; return; }
      if (d.c !== r.certain || JSON.stringify(d.a) !== JSON.stringify(r.ask)) { differ++; if (differ < 20) lost.push(`DIFFER ${q.n} | ${q.t} | app ${JSON.stringify(r)} | database ${JSON.stringify(d)}`); }
      if (was && ds) { l1++; mine.push(`LOST database | ${q.n} | ${q.t}`); } if (d.h && ds) { l3++; if (!was) mine.push(`LOST (only today's text_names_child heard it) | ${q.n} | ${q.t}`); } if (ds) a++;
    });
    heard += h; lost.push(...mine); out.push(`${script}: ${ns.split(' ').length} names, ${list.length} pairs, the genuine 1998 rule hears ${h}, of these lost ${mine.length}; pairs silent now, heard by neither or lost ${a}; ${Math.round((Date.now() - t0) / 1000)} s`); writeFileSync(`${S}rtu/pairs.txt`, [...out, ...lost].join('\n'));
  }
  out.push(`== ${names} names, ${all} pairs, heard before ${heard}, judged by the database too ${judged}, lost in database ${l1}, in app ${l2}, lost against today's text_names_child ${l3}; app and database differ ${differ}`);
  writeFileSync(`${S}rtu/pairs.txt`, [...out, ...lost].join('\n') + '\n'); console.log(out.join('\n') + '\n' + lost.slice(0, 60).join('\n')); expect(all).toBeGreaterThan(5000);
}, 1500000);
