// Reads the twelve classes from disk.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClassInfo, Transcript } from '../../../listener/core/types';
import type { Answers } from './types';

export type Case = { id: string; info: ClassInfo; words: Transcript; answers: Answers };
export function cases(folder = join(process.cwd(), 'testing/class-listener/cases')): Case[] {
  const read = (id: string, name: string) => JSON.parse(readFileSync(join(folder, id, `${name}.json`), 'utf8'));
  return readdirSync(folder).filter(id => existsSync(join(folder, id, 'talk.txt'))).sort().map(id => ({ id, info: read(id, 'class'), words: read(id, 'words'), answers: read(id, 'answers') }));
}
