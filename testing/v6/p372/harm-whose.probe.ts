// Fault 2, reproduced on ad7ceaf80, FIXED by P378: tests/v66-harm-whose.test.ts. The lines of Q363d and Q363f are asked today, in both scripts, when a child of the class is named.
// Still under the class without a question: two children who are BOTH of another class ("Aarav and Zoya were fighting.", "आरव ने ज़ोया को मारा।"). One such child alone is asked (unknown).
// Cause: sortWords (src/v6/review/sort.ts), the safety branch: `several` holds only children of the class, and when it is empty the bare class line is taken although refs has two people. The server's safetyLine (_shared/review/sort.ts) not yet checked.
// Besides: "लड़ा" and "लड़ी" (fought, one person) are no harm at all: LAD in safe.ts has only the forms ने ना ते ता ती े ाई. "रेहान आरव से लड़ा" gives two ordinary lines.
// Run from the root: mkdir -p tests/tmp/p372, copy this file there as x.test.ts, PROBE_OUT=/tmp/out.txt npx vitest run tests/tmp/p372; then remove tests/tmp.
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { sortWords } from '../../../src/v6/review/sort';
it('probe', () => {
  const mk = (...n: string[]) => n.map(name => ({ id: name.split(' ')[0].toLowerCase(), name })), out: string[] = [];
  const A = mk('Rehan Khan','Tanmay Rao','Aarav Patil','Mira Shah'), B = mk('Rehan Khan','Asha Rao'), O = mk('Aarav Patil','Zoya Ali','Meera Das');
  for (const [tag, children, everyone] of [['all in class', [...A, ...mk('Asha Rao')], []], ['some elsewhere', B, O]] as const)
  for (const way of ['said','wrote'])
  for (const w of ['Rehan said uncle Aarav hits him.','Rehan hit Aarav.','Aarav pushed Asha and she fell.','Rehan ke uncle ne usko maara.','रेहान के चाचा ने उसे मारा।','Coach Meera hit Rehan.','Rehan said papa beats Asha.','Zoya hit Rehan.','रेहान ने आशा को मारा।','रेहान ने आरव को मारा।','आरव ने ज़ोया को मारा।','ज़ोया रो रही थी।','Zubin hit Rehan.','ज़ुबिन ने रेहान को मारा।','He hit him.','उसने उसे मारा।','Two boys fought.','zubin was crying','ज़ुबिन रो रहा था','Aarav and Zoya were fighting.','rehan ko asha ne maara','asha ro rahi thi','आशा रो रही थी','रेहान से आशा लड़ी'])
    out.push([tag, way, w].join(' | ') + ' => ' + JSON.stringify(sortWords(w, { children, everyone, activities: [], skills: [], way } as never).map(l => [l.section, l.student, l.ask, l.unknown, l.safety, l.text])));
  writeFileSync(process.env.PROBE_OUT!, out.join('\n'));
});
