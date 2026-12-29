// The words of the courses that no other list knows. A coach's line with one of them may start a message to a parent (src/v6/memory/names.ts, maybeSomebody).
// After a course has changed: UPDATE_COURSE_WORDS=1 npx vitest run tests/v66-course-words.test.ts
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { ENGLISH_NAMES } from '../src/shared/englishNames';
import { COURSE_WORDS } from '../src/v6/memory/courseWords';
import { alsoAName, doesIt, isRole, nobodysName } from '../supabase/functions/_shared/review/names';
import { isThing, isWay } from '../supabase/functions/_shared/review/doer';

const FILE = 'src/v6/memory/courseWords.ts', files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : /\.ts$/.test(f) ? [p] : []; });
/** Words of a course that children are called as well: a name first. */
const NAMES = new Set('mina meena sam don nan rod ray adi asha ravi rakhi sita akbar birbal jacques kamal kiran maya anya dev ria robin jay kit max ben tom james thomas olive misty art guy pat bill bob basil amber coral crystal ginger holly iris ivy olivia ruby violet aman suman naman raman bud chase chip dayan dot echo harmony hunter journey lane peg reef scarlet skip sruti sunshine surya swara van west'.split(' '));
/** Only words that stand in small letters somewhere: with a capital alone it may be a name. */
function wordsOfCourses(): string[] {
  const out = new Set<string>(); const go = (n: ts.Node): void => { if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && / /.test(n.text) && !ts.isImportDeclaration(n.parent)) for (const w of n.text.match(/(?<![\p{L}\p{M}'’])[a-z]{3,}(?![\p{L}\p{M}'’])/gu) ?? []) if (!NAMES.has(w) && !alsoAName(w) && !nobodysName(w) && !doesIt(w) && !isRole(w) && !isThing(w) && !isWay(w)) out.add(w); ts.forEachChild(n, go); };
  for (const f of files('src/curriculum/packs')) go(ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true)); return [...out].sort();
}
test('the list holds the words of the courses as they are today', () => {
  const now = wordsOfCourses(), lines: string[] = []; for (const w of now) { const last = lines[lines.length - 1]; if (last !== undefined && last.length + w.length < 180) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w); }
  if (process.env.UPDATE_COURSE_WORDS) writeFileSync(FILE, `// Written by tests/v66-course-words.test.ts from src/curriculum/packs: do not change by hand. Words of the courses that are nobody's name.\nexport const COURSE_WORDS: ReadonlySet<string> = new Set((''\n${lines.map(l => `  + ' ${l}'`).join('\n')}).trim().split(' '));\n`);
  else expect([...COURSE_WORDS].sort()).toEqual(now);
});
test('no common first name is in it', () => { for (const n of 'rehan aarav mira meera diya khushi zoya kabir vihaan ishaan ananya aditya arjun advik reyansh sai krishna dhruv rudra ayaan atharv myra anika navya kiara saanvi pari riya tanvi neha priya pooja rahul rohan rohit karan varun nikhil amit ankit sneha shreya simran tara asha maya zara sara noor ali omar yusuf ibrahim fatima aisha john peter paul mary anna david daniel joseph samuel ryan kevin jason aaron ethan liam noah emma sophia swara surya sruti hunter chase scarlet harmony journey'.split(' ').concat(ENGLISH_NAMES.map(x => x.toLowerCase()))) expect(COURSE_WORDS.has(n), n).toBe(false); });
