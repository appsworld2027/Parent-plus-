// P339: neighbours of W5: places whose own name looks like somebody's home. P330_OUT=<folder> npx vitest run -c testing/v6/p339/places.vitest.mts
import { appendFileSync, writeFileSync } from 'node:fs';
import { test, vi } from 'vitest';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-secure-store', () => ({})); vi.mock('expo-audio', () => ({}));
import { classRows, parseWeek } from '../../../src/v6/week/week';
const F = `${process.env.P330_OUT}/places.txt`; writeFileSync(F, '');
test('places', () => { for (const p of ['House of Joy School', 'House of Music', 'House of Little Stars', 'House of Joy', 'Home of Football', 'House of Krishna Academy', 'House of Arts and Crafts', 'Rose and Lily Hall', 'Lotus and Tulip Hall', 'Hall and Terrace', 'Green Park and Club House', 'Rose Garden Club House', 'Little Stars and Big Dreams Hall', 'Tanvi’s society', 'Tanvi’s building', 'Tanvi’s colony', 'Tanvi’s apartment', 'Tanvi’s bungalow', 'Tanvi’s terrace', 'Tanvi’s garage', 'Tanvi’s school']) appendFileSync(F, `${p} -> ${classRows(parseWeek(`Beginners Monday 4 pm at ${p}`)).map(r => `${r.name} @ ${r.place ?? '-'}`).join(' ; ')}\n`); });
