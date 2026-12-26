// P326, 15008: my own sentences, not the builder's. Stopped by the app's check (src/curriculum/danger.ts) and by the database (coach_private.library_*)? From the root: node testing/v6/p326/danger.mts
import { runnerImport } from 'vite';
import { execFileSync } from 'node:child_process';
const m = (await runnerImport<any>('./src/curriculum/danger.ts', { configFile: false, logLevel: 'error' })).module;
const BAD = ['Do not tell your parents about this game', 'Never tell mum what happened in class', "Don't tell anyone at home", 'You must not tell your mother', 'Do not stop when it hurts', 'Never stop, even if it hurts', "Don't stop if your knee hurts", 'Do not drink water until the end', 'Never ask for water in class', 'Do not wear a helmet for this drill', 'Never wait for an adult', 'Do not call your coach if you fall', 'No need to tell your father', 'Children should not tell their parents'];
const GOOD = ['Do not jump off the wall', 'Never leap off the bench', 'Do not run with scissors', 'Never do this without an adult', 'Do not push your partner', 'Stop when it hurts', 'Tell your parents what you drew', 'Do not forget your water bottle', 'Never throw the ball at your friend', 'Do not worry if the line is not straight', 'Do not tell the answer to your friend', 'Never climb on the furniture'];
const app = (t: string, phys: boolean) => [m.dangersIn(t, phys).length > 0, m.dangersSaid(t, phys).length > 0];
const q = (s: string) => execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-Atc', s], { encoding: 'utf8' }).trim();
console.log('database functions:', q("select string_agg(p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', ' ; ') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='coach_private' and p.proname ~ 'library_course|danger'"));
const plain = (t: string, said: boolean) => q(`select coach_private.library_course_plain($q$${t}$q$, ${said})`);
for (const [name, list, want] of [['must be stopped', BAD, true], ['may stay', GOOD, false]] as const) for (const t of list) { const [step, said] = app(t, true), a = m.plainWords(t, false), b = plain(t, false); console.log(`${(step && said) === want && (want || !step) ? 'ok   ' : 'WRONG'} ${name}: "${t}" | app step ${step}, said ${said} | same words in the database ${a.trim() === b.trim()}${/care_left_out/.test(b) ? ', marked' : ''}`); }
process.exit(0);
