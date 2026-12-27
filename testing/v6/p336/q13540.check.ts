// P336, 13540: the app's own answer to the sentences of q13540.py, children who left and who are there.
import { appendFileSync, readFileSync } from 'node:fs';
import { test, vi } from 'vitest';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
import { namesIn } from '../../../src/shared/childNames';
const say = (...x: unknown[]) => appendFileSync(process.env.P330_OUT + '/q13540-app.txt', x.join(' ') + '\n');
test('13540 in the app', () => { const C = JSON.parse(readFileSync('testing/v6/p336/q13540.json', 'utf8')) as [string, string][]; let bad = 0; for (const left of [true, false]) for (const [t, w] of C) { const r = namesIn(t, ['Joy Das', 'Rose Paul', 'Will Roy', 'May Lobo'].map(name => ({ name, left })), 'Mira Rao'), said = r.certain ? 'stop' : r.ask.length ? 'asks' : 'pass'; if (w !== 'see' && said !== w) bad++; say(w === 'see' ? 'now ' : said === w ? 'ok  ' : 'LOOK', left ? 'left' : 'here', w, said, '|', t); } say('app, not as expected:', bad); });
