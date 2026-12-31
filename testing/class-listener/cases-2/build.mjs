#!/usr/bin/env node
// Second set: makes words.json from talk.txt with the reader of the first set (../cases/README.md, ../cases/build.mjs).
//   node testing/class-listener/cases-2/build.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { read, write } from '../cases/build.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const classes = () => readdirSync(HERE).filter(id => existsSync(join(HERE, id, 'talk.txt'))).sort();
export const made = id => read(readFileSync(join(HERE, id, 'talk.txt'), 'utf8'), id);
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const id of classes()) { const t = made(id); writeFileSync(join(HERE, id, 'words.json'), write(t)); console.log(id, t.utterances.length, 'utterances', t.utterances.reduce((n, u) => n + u.words.length, 0), 'words', t.to / 60, 'minutes'); }
