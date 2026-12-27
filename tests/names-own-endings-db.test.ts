// QA-DEF-14913, 14963: the child's own exact spelling with a listed everyday ending is their own, also beside a near name (सुमितने for Sumit, beside Sumeet, सुमीत); nothing else goes that 202612253500 stops (14909, A8); and no ending with -ही or -च behind it hides another child.
// QA-DEF-14979, 14980, 14981: 202612253700_v6_names_particles.sql on top of it. SHARED_RED=1 leaves that file out.
// supabase/candidates/202612253600_v6_own_name_endings.sql on a DISPOSABLE in-memory database, beside the same rule of the app. OWN_ENDING_RED=1 leaves the file out. Fictional names only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ENDINGS, TAILS, childNamesOf, forgetNames, knowSpellings, namesIn, ownNameOf } from '../src/shared/childNames';
import { academy, namesDatabase } from './support/namesDatabase';

const FILES = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', ...(process.env.OWN_ENDING_RED ? [] : ['202612253600_v6_own_name_endings', ...(process.env.SHARED_RED ? [] : ['202612253700_v6_names_particles'])])];
let db: PGlite, key = 20000;
beforeAll(async () => { ({ db } = await namesDatabase(FILES)); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { forgetNames(); await db.exec('rollback; reset role'); });
const next = () => `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`;
const AND = String.fromCharCode(3);
type Kid = { id: string; name: string; written?: string; first?: string };
const know = (kids: Kid[]) => knowSpellings(kids.filter(k => k.written).map(k => ({ student: k.id, script: 'devanagari', written: k.written! })), academy);
const stops = (text: string, names: ReturnType<typeof childNamesOf>, own: string) => { const r = namesIn(text, names, own); return r.certain || r.ask.length > 0; };
const inDb = async (text: string, names: string[], own: string) => (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [text, names, [own]])).rows[0];

/** As 202612253500 leaves it, under another name, to compare within one database. */
const PIECES = [...FILES.filter(f => /^202612253[67]00/.test(f)).map(f => readFileSync(`supabase/candidates/${f}.sql`, 'utf8')).join('\n').matchAll(/\(\$p\$([\s\S]*?)\$p\$, \$p\$([\s\S]*?)\$p\$\)/g)].map(m => [m[1], m[2]] as const);
const as3500 = async () => { let f = (await db.query<{ f: string }>("select pg_get_functiondef('coach_private.name_check(text, text[], text[])'::regprocedure) f")).rows[0].f; for (const [was, becomes] of [...PIECES].reverse()) f = f.replace(becomes, () => was); await db.exec(f.replace('coach_private.name_check(', 'coach_private.name_check_3500(')); };
const PAIRS = [['Sumit', 'सुमित', 'Sumeet', 'सुमीत'], ['Dilip', 'दिलिप', 'Dileep', 'दिलीप'], ['Anita', 'अनिता', 'Aneeta', 'अनीता'], ['Ravi', 'रवि', 'Ravee', 'रवी'], ['Mila', 'मिला', 'Meela', 'मीला']] as const, SAID = ['ने', 'चा', 'साठी', 'पासून', 'जी'];
/** Many texts for one class in one call: each as `both` answers. */
const bothOf = async (texts: string[], kids: Kid[]) => { const name = ownNameOf(kids[0], kids), names = childNamesOf(kids.slice(1)), rows = (await db.query<{ s: boolean }>('select c.certain or cardinality(c.ask) > 0 s from unnest($1::text[]) with ordinality u(t, i), coach_private.name_check(t, $2, $3) c order by i', [texts, names, [name]])).rows; return texts.map((t, i) => [t, stops(t, names, name), rows[i].s]); };
const both = async (text: string, kids: Kid[]) => { const name = ownNameOf(kids[0], kids), names = childNamesOf(kids.slice(1)), d = await inDb(text, names as string[], name); return [stops(text, names, name), d.certain || d.ask.length > 0]; };
const class_ = async (...rows: [string, string?][]) => { const kids: Kid[] = rows.map(([name, written]) => ({ id: next(), name, ...(written && { written }) })); know(kids); return kids; };
describe('beside a near name, in both directions', () => {
  for (const [a, wa, b, wb] of PAIRS) for (const [me, mine, them, theirs] of [[a, wa, b, wb], [b, wb, a, wa]]) it(`${mine} beside ${theirs}`, async () => {
    const kids = await class_([`${me} Shah`, `${mine} शाह`], [`${them} Rao`, `${theirs} राव`]);
    const said = (w: string, e: string) => `${w}${e} आज छान गायले`, free = SAID.map(e => said(mine, e)), asked = [...[...SAID, 'नेही', 'भाई', 'सोबतच'].map(e => said(theirs, e)), `${mine}ने ${theirs}ला मदत केली`];
    expect(await bothOf([...free, ...asked], kids)).toEqual([...free.map(t => [t, false, false]), ...asked.map(t => [t, true, true])]);
  });
  it('the classmate has no spelling yet', async () => { const kids = await class_(['Sumit Shah', 'सुमित शाह'], ['Sumeet Rao']); expect(await both('सुमितने गायले', kids)).toEqual([false, false]); });
  it('the child has no spelling of their own: asked about as before', async () => { const kids = await class_(['Sumit Shah'], ['Sumeet Rao', 'सुमीत राव']); expect(await both('सुमीतने गायले', kids)).toEqual([true, true]); });
});
describe('-ही and -च behind an ending hide no child (QA-DEF-14963; P304\u2019s silent cases)', () => {
  const kid = async (own: [string, string?] | null, others: [string, string?][]) => { const all: Kid[] = [...(own ? [own] : []), ...others].map(([name, written]) => ({ id: next(), name, ...(written && { written }) })); know(all); const o = own ? ownNameOf(all[0], all) : null, names = childNamesOf(own ? all.slice(1) : all) as string[];
    return async (word: string) => { const got: boolean[] = []; for (const rest of ['छान गायले', 'गाया']) { const text = `${word} ${rest}`, d = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [text, names, o ? [o] : []])).rows[0], a = namesIn(text, names, o); got.push(a.certain || a.ask.length > 0, d.certain || d.ask.length > 0); } return got; }; };
  for (const [own, others, asked, free] of [
    [null, [['Nisha Rao', 'निशा राव']], ['निशानेही', 'निशानेच', 'निशानही'], ['रविवारही', 'रविवारच']], [null, [['Nisha Rao']], ['निशानेही', 'निशानेच', 'निशानही'], []], [null, [['Isha Rao']], ['ईशानेही', 'ईशानेच'], []], [null, [['Isha Rao', 'ईशा राव']], ['ईशानेही'], []],
    [['Ishaan Das', 'ईशान दास'], [['Isha Rao', 'ईशा राव']], ['ईशानेही', 'ईशानेच'], ['ईशान', 'ईशानही', 'ईशानने']], [['Ravina Das', 'रविना दास'], [['Ravi Rao', 'रवि राव']], ['रविनेही', 'रविनेच'], ['रविना', 'रविनाही', 'रविनाने', 'रविनानेही']],
    [['Raveena Das', 'रवीना दास'], [['Ravi Rao', 'रवि राव']], ['रविनेही', 'रवीनेही'], ['रवीनाही', 'रवीनानेही']], [['Bhavna Das', 'भावना दास'], [['Bhav Rao', 'भाव राव']], ['भावनेही', 'भावनेच'], ['भावनाही', 'भावनाने']],
    [['Devika Das', 'देविका दास'], [['Devi Rao', 'देवी राव']], ['देवीका', 'देवीनेही'], ['देविका', 'देविकाने', 'देविकाही']], [null, [['Nisha Rao', 'નિશા રાવ']], ['નિશાનેજ', 'નિશાનેય'], []], [['Ravina Das', 'રવિના દાસ'], [['Ravi Rao', 'રવિ રાવ']], ['રવિનેજ', 'રવિનેય'], ['રવિના', 'રવિનાએ']],
    [['Sumit Das', 'सुमित दास'], [['Sumeet Rao', 'सुमीत राव']], ['सुमीतनेही', 'सुमीतनेच'], ['सुमितनेही', 'सुमितनेच', 'सुमितही']],
  ] as [[string, string] | null, [string, string?][], string[], string[]][]) it(`${own ? `in a note for ${own[1]}` : 'to the class'}, beside ${others[0][1] ?? others[0][0]}`, async () => { const said = await kid(own, others); for (const w of asked) expect([w, ...await said(w)]).toEqual([w, true, true, true, true]); for (const w of free) expect([w, ...await said(w)]).toEqual([w, false, false, false, false]); });
});
describe('the child\u2019s bare own word is a classmate\u2019s too: an ending does not make it theirs alone (QA-DEF-14965, 14966, P311)', () => {
  for (const [what, mine, others, bare, words] of [
    ['Tanu Anne beside Ann', ['Tanu Anne Nair', 'तनू ऐन नायर'], [['Ann Tara', 'ऐन तारा']], 'ऐन', ['ऐनशी', 'ऐनने', 'ऐनही', 'ऐनला']],
    ['Atula Roy, last name first, beside three more', ['Atula Roy', 'रॉय अतुला'], [['Atula Sen', 'अतुला सेन'], ['Atul Rao', 'अतुल राव'], ['Atula Das', 'अतुला दास']], 'अतुला', ['अतुलाही', 'अतुलाने', 'अतुलानेही']],
    ['Sumit Ravi beside Ravi', ['Sumit Ravi', 'सुमित रवि'], [['Ravi Rao', 'रवि राव']], 'रवि', ['रविसोबत', 'रविही', 'रविने', 'रविनेही', 'रविनेहीच']],
  ] as [string, [string, string], [string, string?][], string, string[]][]) it(what, async () => { const kids = await class_(mine, ...others); expect(await bothOf([bare, ...words].map(w => `${w} आज छान गायले`), kids)).toEqual([bare, ...words].map(w => [`${w} आज छान गायले`, true, true])); });
  it('where the bare word is theirs, two particles are too; and they hide nobody', async () => { const kids = await class_(['Sumit Das', 'सुमित दास'], ['Sumeet Rao', 'सुमीत राव']); expect(await bothOf(['सुमितनेहीच गायले', 'सुमीतनेहीच गायले', 'सुमितहीच आला'], kids)).toEqual([['सुमितनेहीच गायले', false, false], ['सुमीतनेहीच गायले', true, true], ['सुमितहीच आला', false, false]]); });
});
describe('a word of the child\u2019s own that is a classmate\u2019s name too protects no longer word (QA-DEF-14980, P307)', () => {
  const MORE = ['मुळे', 'भाई', 'सारखे', 'ऐवजी', 'पर्यंत', 'बरोबर', 'विषयी', 'देखील', 'सुद्धा', 'कुमार', 'ने', 'ही'], rest = (w: string) => `${w} आज मजा आली`;
  for (const [f, w] of [['Ravi', 'रवि'], ['Kiran', 'किरण']]) it(`Sumit ${f} beside ${f}`, async () => {
    const kids = await class_([`Sumit ${f}`, `सुमित ${w}`], [`${f} Rao`, `${w} राव`]), asked = MORE.map(e => rest(w + e)), free = ['सुमित', 'सुमितमुळे', 'सुमितभाई', 'सुमितने', `सुमित ${w}`].map(rest);
    expect(await bothOf([...asked, ...free], kids)).toEqual([...asked.map(t => [t, true, true]), ...free.map(t => [t, false, false])]);
  });
  it('typed in English, and in Gujarati and Tamil', async () => {
    const one = await class_(['Sumit Ravi'], ['Ravi Rao']); expect(await bothOf(['Ravibhai sang', 'Raviji sang', 'रविमुळे मजा आली', 'Sumit Ravi sang', 'Sumit Ravi\u2019s drawing', 'Sumitbhai sang'], one)).toEqual([['Ravibhai sang', true, true], ['Raviji sang', true, true], ['रविमुळे मजा आली', true, true], ['Sumit Ravi sang', false, false], ['Sumit Ravi\u2019s drawing', false, false], ['Sumitbhai sang', false, false]]);
    const gu = await class_(['Sumit Isha', 'સુમિત ઇશા'], ['Isha Rao', 'ઇશા રાવ']); expect(await bothOf(['ઇશાભાઈ સરસ', 'ઇશાપણ સરસ', 'ઇશાનેજ સરસ', 'સુમિતનેજ સરસ', 'સુમિતપણ સરસ'], gu)).toEqual([['ઇશાભાઈ સરસ', true, true], ['ઇશાપણ સરસ', true, true], ['ઇશાનેજ સરસ', true, true], ['સુમિતનેજ સરસ', false, false], ['સુમિતપણ સરસ', false, false]]);
    const ta = await class_(['Sumit Ravi', 'சுமித் ரவி'], ['Ravi Rao', 'ரவி ராவ்']); expect(await bothOf(['ரவியால் நன்று', 'சுமித் நன்று'], ta)).toEqual([['ரவியால் நன்று', true, true], ['சுமித் நன்று', false, false]]);
  });
  it('a longer word of the child\u2019s own, and a first name two children share, stay theirs', async () => {
    const one = await class_(['Tina Ann Annika', 'टीना ऐन ऐनिका'], ['Ann Rao', 'ऐन राव']); expect(await bothOf(['ऐनिकाने मजा आली', 'ऐनिकाही आली', 'ऐनमुळे मजा आली'], one)).toEqual([['ऐनिकाने मजा आली', false, false], ['ऐनिकाही आली', false, false], ['ऐनमुळे मजा आली', true, true]]);
    const two = await class_(['Ravi Shah', 'रवि शाह'], ['Ravi Rao', 'रवि राव'], ['Meera Shah', 'मीरा शाह']); expect(await bothOf(['रविमुळे मजा आली', 'Ravibhai sang', 'शाहमुळे मजा आली'], two)).toEqual([['रविमुळे मजा आली', false, false], ['Ravibhai sang', false, false], ['शाहमुळे मजा आली', false, false]]);
  });
});
describe('Gujarati -\u0a9c and -\u0aaf hide no child (QA-DEF-14981); -ही behind a classmate\u2019s word with an ending neither (14979)', () => {
  it('to the class, and in a note', async () => {
    const kids = await class_(['Omkar Bose'], ['Isha Patel'], ['Maya Shah'], ['Raj Das'], ['Om Rao'], ['Sam Sen'], ['Lata Roy'], ['Saanvi Nair']), end = (w: string) => `${w} આજે મદદ કરી`;
    const asked = ['ઇશાને', 'ઇશાજ', 'ઇશાનેજ', 'ઇશાનેયજ', 'ઇશાનેય', 'ઇશાસાથેજ', 'ઇશામાંજ', 'માયાનેજ', 'માયાનીય', 'રાજનેજ', 'રાજનોય', 'ઓમનીજ', 'ઓમથીય', 'લતામાટેજ', 'સમનેજ'].map(end), free = ['સમય', 'રાજય', 'સાંજ', 'ચાય', 'વિષય', 'સમયનોજ', 'મનેય', 'તેનેજ', 'બધાનેય', 'રોજ', 'તેમજ', 'ઘરમાંજ'].map(end);
    expect(await bothOf([...asked, ...free], kids)).toEqual([...asked.map(t => [t, true, true]), ...free.map(t => [t, false, false])]);
  });
  it('the child\u2019s own stay free', async () => { const kids = await class_(['Isha Das', 'ઇશા દાસ'], ['Eesha Rao', 'ઈશા રાવ'], ['Ish Sen']); expect(await bothOf(['ઇશા સરસ', 'ઇશાનેજ સરસ', 'ઈશાનેજ સરસ'], kids)).toEqual([['ઇશા સરસ', false, false], ['ઇશાનેજ સરસ', false, false], ['ઈશાનેજ સરસ', true, true]]); });
  it('देवीकाही for Devika beside Devi', async () => { const kids = await class_(['Devika Das', 'देविका दास'], ['Devi Rao', 'देवी राव']), asked = ['देवीका', 'देवीकाही', 'देवीकाच', 'देवीकाहीच'], free = ['देविका', 'देविकाही', 'देविकाने']; expect(await bothOf([...asked, ...free].map(w => `${w} नाच`), kids)).toEqual([...asked.map(w => [`${w} नाच`, true, true]), ...free.map(w => [`${w} नाच`, false, false])]); });
  it('म्य्राला for Myra: the database asks, as the app does', async () => { const kids = await class_(['Omkar Bose'], ['Myra Roy']); expect(await bothOf(['म्य्राला मदत केली', 'म्य्राने गायले'], kids)).toEqual([['म्य्राला मदत केली', true, true], ['म्य्राने गायले', true, true]]); });
  it('-च that belongs to an everyday word is left there (रंगमंच, stage, beside Rangam)', async () => { const kids = await class_(['Omkar Bose', 'ओमकार बोस'], ['Rangam Rao', 'रंगम राव']); expect(await bothOf(['रंगमंच छान होता', 'रंगमच छान गायला'], kids)).toEqual([['रंगमंच छान होता', false, false], ['रंगमच छान गायला', true, true]]); });
});
describe('everyday words are not asked about more than before (QA-DEF-14969, P307)', () => {
  it('beside Sam, Raj, Asha and thirty-seven more', async () => {
    const names = 'Aarav,Aditi,Aditya,Amit,Ananya,Anika,Arjun,Asha,Ayaan,Dev,Devi,Diya,Ishaan,Isha,Jai,Kabir,Kavya,Kiran,Krish,Lata,Manav,Maya,Meera,Mohan,Neha,Nisha,Om,Pari,Pooja,Raj,Ravi,Riya,Rohan,Saanvi,Sachin,Sam,Sara,Sunita,Tara,Uma'.split(',');
    const said = 'આજે બધાએ સરસ ગાયું;સમય પર આવજો;રોજ અભ્યાસ કરો;કાલેય વર્ગ છે;ઘરેય અભ્યાસ કરો;પાણીય લાવજો;વિજય મેળવ્યો;સાંજે પાંચ વાગ્યે આવજો;કાગળ લાવજો;બધાજ બાળકો આવ્યા;સૂરજ દોર્યો;રાજય વિશે શીખ્યા;ચાય ન આપશો;જય બોલો;પરિચય આપ્યો;आज सगळ्यांनीच छान चित्र काढले;वेळेवरच या;आजही वर्ग चार वाजताच आहे;सर्वांनीही मदत केली;पाणीही आणा;पाचच मिनिटे उशीर;सोमवारीच फी द्या;आज सभी ने बहुत अच्छा गाया;यही गाना कल भी गाएँगे;सच में बहुत मेहनत की;मंच पर खड़े होकर बोले;वही किताब लाएँ;सही जवाब दिया'.split(';'); await as3500();
    const rows = (await db.query<{ was: boolean; now: boolean }>('select w.certain or cardinality(w.ask) > 0 was, n.certain or cardinality(n.ask) > 0 as now from unnest($1::text[]) with ordinality u(t, i), coach_private.name_check_3500(t, $2, $3) w, coach_private.name_check(t, $2, $3) n order by i', [said, names, []])).rows;
    expect(said.filter((t, i) => rows[i].now && !rows[i].was)).toEqual([]); expect(said.filter((t, i) => stops(t, names as never, '') !== rows[i].now)).toEqual([]);
  });
  it('not everyday: "only Asha" is asked about in a class with an Asha, whose bare name is refused', async () => { const kids: Kid[] = [{ id: next(), name: 'Asha Rao' }]; know(kids); for (const w of ['आशा', 'आशाच']) { const d = await inDb(`${w} छान गायली`, ['Asha Rao'], ''); expect([w, stops(`${w} छान गायली`, ['Asha Rao'], ''), d.certain || d.ask.length > 0]).toEqual([w, true, true]); } });
});
describe('a word that can be both is asked about', () => {
  for (const [what, mine, others, word] of [
    ['रविना is Ravi with an ending and a child', ['Ravi Das', 'रवि दास'], [['Ravina Rao', 'रविना राव']], 'रविना'], ['the same, Ravina not written yet', ['Ravi Das', 'रवि दास'], [['Ravina Rao']], 'रविना'],
    ['a near name beside a longer one', ['Ravi Das', 'रवि दास'], [['Ravee Rao', 'रवी राव'], ['Ravina Sen']], 'रविना'],
    ['दीपको is Dip and Deepak', ['Dip Dev', 'देव दीप'], [['Deepak Dev'], ['Deepa Dev', 'देव दीपा'], ['Deep Dipak Nair']], 'दीपको'], ['મનનાં is Man and Manan', ['Man', 'મન'], [['Manan', 'મનન'], ['Minu Isha', 'મિનુ ઇશા']], 'મનનાં'],
    ['a name in two words', ['Ravi Das', 'रवि दास'], [['Ravi Na', 'रवि ना']], 'रविना'],
  ] as [string, [string, string], [string, string?][], string][]) it(what, async () => { const kids = await class_(mine, ...others); expect(await both(`${word} आज गायले`, kids)).toEqual([true, true]); });
});
describe('random classes', () => {
  const FIRST: [string, string[]][] = [['Amit', ['अमित']], ['Ameet', ['अमीत']], ['Sumit', ['सुमित']], ['Sumeet', ['सुमीत']], ['Riya', ['रिया', 'रीया']], ['Ria', ['रिया']], ['Riyan', ['रियान']], ['Mira', ['मिरा', 'मीरा']], ['Meera', ['मीरा']], ['Dev', ['देव']], ['Devika', ['देविका']], ['Ish', ['ईश']], ['Isha', ['ईशा']], ['Ishaan', ['ईशान']], ['Aman', ['अमन']], ['Amaan', ['अमान']], ['Kay', ['के']], ['Kai', ['काई']], ['Ravi', ['रवि']], ['Ravee', ['रवी']], ['Ravina', ['रविना']], ['Anu', ['अनु']], ['Anuj', ['अनुज']], ['Sai', ['सई', 'साई']], ['Mila', ['मिला']], ['Meela', ['मीला']]];
  const LAST: [string, string][] = [['Patel', 'पटेल'], ['Shah', 'शाह'], ['Dev', 'देव'], ['Ravi', 'रवि'], ['Roy', 'रॉय'], ['Tara', 'तारा'], ['Amit', 'अमित'], ['Das', 'दास']], WRITTEN = [...new Set([...ENDINGS, ...TAILS])].filter(e => /^[\u0900-\u097F]+$/.test(e)), OTHER = ['नेही', 'नेही', 'नेच', 'लाही', 'भाई', 'सोबतच', 'और', 'न', 'ता', 'ज'];
  let seed = Number(process.env.SEED ?? 11); const pick = <T,>(of: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return of[Math.floor(seed / 65536) % of.length]; };
  const make = (n: number): Kid[] => Array.from({ length: n }, () => { const [f, ws] = pick(FIRST), [l, lw] = pick(LAST), first = pick(ws); return { id: next(), name: `${f} ${l}`, first, ...(pick([true, true, false]) && { written: `${first} ${lw}` }) }; });
  /** Three classes of four: a child with a spelling beside one with a near name. */
  const NEAR = [['Sumit', 'सुमित', 'Sumeet', 'सुमीत'], ['Ravi', 'रवि', 'Ravina', 'रविना'], ['Ravi', 'रवि', 'Ravee', 'रवी'], ['Isha', 'ईशा', 'Ishaan', 'ईशान'], ['Mila', 'मिला', 'Meela', 'मीला'], ['Riya', 'रिया', 'Riyan', 'रियान'], ['Devi', 'देवी', 'Devika', 'देविका'], ['Bhav', 'भाव', 'Bhavna', 'भावना'], ['Dilip', 'दिलिप', 'Dileep', 'दिलीप']];
  const near = (all: Kid[]) => { const [a, wa, b, wb] = pick(NEAR), turned = pick([true, false]), put = (k: Kid, f: string, w: string, spelled: boolean) => { k.name = `${f} ${pick(LAST)[0]}`; k.first = w; k.written = spelled ? `${w} दास` : undefined; }; put(all[0], turned ? b : a, turned ? wb : wa, true); put(all[1], turned ? a : b, turned ? wa : wb, pick([true, true, false])); };
  const show = (kids: Kid[]) => kids.map(k => `${k.name} ${k.written ?? '-'}`).join(', ');
  it('the database: what 202612253500 stops and this file lets go is the own exact spelling with a listed ending, and no other child\u2019s; the app answers the same', async () => {
    const wrong: string[] = []; let freed = 0, more = 0;
    await as3500();
    expect((await db.query<{ m: string }>("select md5(prosrc) m from pg_proc where proname = 'name_check_3500'")).rows[0].m).toBe('d3117fd9da6d84230eb69f9195716f9a');
    for (let i = 0; i < Number(process.env.RUNS ?? 40); i++) {
      forgetNames(); const all = make(2 + (i % 4)), me = all[0]; if (i % 4) near(all); know(all); const own = ownNameOf(me, all), names = childNamesOf(all.slice(1)) as string[], word = `${pick([me, me, all[1], ...all]).first}${pick([pick(WRITTEN), pick(WRITTEN), pick(OTHER), ''])}`, text = `${word} आज गायले`;
      const was = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check_3500($1,$2,$3)', [text, names, [own]])).rows[0], now = await inDb(text, names, own), app = namesIn(text, names, own), stopped = (r: { certain: boolean; ask: string[] }) => r.certain || r.ask.length > 0;
      if (now.certain !== app.certain || [...now.ask].sort().join() !== [...app.ask].sort().join()) wrong.push(`differ, ${show(all)}: ${text}: ${JSON.stringify(now)} / ${JSON.stringify(app)}`);
      if (!stopped(was) && stopped(now)) { more++; const base = word.replace(/(?:ही|च)$/, ''), b = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check_3500($1,$2,$3)', [base, names, [own]])).rows[0];
        const bare = own.split(AND).flatMap(n => n.split(' ')).some(q => /[\u0900-\u097F]/.test(q) && word.startsWith(q) && stops(q, names as never, own));
        // A later word of this child's name is a classmate's first name, and nobody wrote this child's in these letters (QA-DEF-14980).
        const shared = all.slice(1).some(o => word.startsWith(o.first!) && me.name.split(' ').slice(1).includes(o.name.split(' ')[0]));
        if (!(base !== word && stopped(b)) && !bare && !shared && !all.slice(1).some(o => o.written?.split(' ').some(w => word.startsWith(w)))) wrong.push(`stopped more, ${show(all)}: ${text}`); }
      if (stopped(await inDb(word.replace(/(?:ही|च)$/, ''), names, own)) && !stopped(now)) wrong.push(`silent with its particle, ${show(all)}: ${text}`);
      if (stopped(was) && !stopped(now)) { freed++; for (const q of own.split(AND).flatMap(n => n.split(' '))) if (/[\u0900-\u097F]/.test(q) && word.startsWith(q) && WRITTEN.includes(word.slice(q.length)) && stopped(await inDb(q, names, own))) wrong.push(`the bare word is stopped, ${show(all)}: ${text}`);
        const exact = own.split(AND).flatMap(n => n.split(' ')).filter(w => /[\u0900-\u097F]/.test(w)); if (!exact.some(q => word.startsWith(q) && WRITTEN.includes(word.slice(q.length)))) wrong.push(`not own, ${show(all)}: ${text}`);
        for (const o of all.slice(1)) for (const w of [o.first!, ...(o.written?.split(' ') ?? [])]) if (!exact.includes(w) && (word === w || (word.startsWith(w) && WRITTEN.includes(word.slice(w.length))))) wrong.push(`${o.name}'s, ${show(all)}: ${text}`); }
    }
    expect(wrong.slice(0, 6)).toEqual([]); expect(freed + more).toBeGreaterThan(2); // the classes do meet both rules
  }, 150_000);
});
it('children who all have a spelling, a long note with an emphasised word in every sentence: not slower than 202612253500 (KIDS=400: the worst case)', async () => {
  const kids: Kid[] = Array.from({ length: Number(process.env.KIDS ?? 60) }, (_, i) => ({ id: next(), name: `${['Sumit', 'Sumeet', 'Ravi', 'Anita'][i % 4]} K${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + (i % 25))}t`, written: `${['सुमित', 'सुमीत', 'रवि', 'अनिता'][i % 4]} ${'कखगघचछजझ'[i % 8]}${'टठडढतथद'[i % 7]}र` })); know(kids);
  const name = ownNameOf(kids[0], kids), names = childNamesOf(kids.slice(1)) as string[], more = ['आजही', 'तोच', 'खूपच', 'चित्रही', 'रंगही', 'मुलेही', 'सगळेच', 'तसेच'], text = Array.from({ length: process.env.KIDS ? 45 : 12 }, (_, i) => `सुमितने आज छान चित्र काढले आणि ${more[i % 8]} रंगवले.`).join(' ');
  await as3500(); const time = async (fn: string) => { let best = 1e9; for (let i = 0; i < 2; i++) { const t = performance.now(); await db.query(`select certain, ask from coach_private.${fn}($1,$2,$3)`, [text, names, [name]]); best = Math.min(best, performance.now() - t); } return Math.round(best); };
  const was = await time('name_check_3500'), now = await time('name_check'), t = performance.now(); namesIn(text, names, name); const app = Math.round(performance.now() - t); if (process.env.SHOW) process.stderr.write(`${kids.length} children: 3500 ${was} ms, 3600 ${now} ms, app ${app} ms\n`); expect(now).toBeLessThan(was * 1.6 + 500);
}, 100_000);
it('the last file runs twice, and stops on a database that is not as tested', async () => {
  const file = readFileSync(`supabase/candidates/${FILES.at(-1)}.sql`, 'utf8'); await db.exec(file); await db.exec("savepoint x; create or replace function coach_private.name_twins(said text, others text[], owns text[]) returns text[] language sql immutable set search_path = '' as $$ select '{}'::text[] $$"); await expect(db.exec(file)).rejects.toThrow(/not as/); await db.exec('rollback to savepoint x');
  expect((await db.query<{ n: number }>("select count(*)::int n from information_schema.routine_privileges where routine_name in ('name_ended', 'names_classmate', 'name_bases', 'name_only') and grantee in ('anon','authenticated','PUBLIC')")).rows[0].n).toBe(0);
});
