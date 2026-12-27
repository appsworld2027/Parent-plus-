import { mergeConfig } from 'vitest/config';
import base from '../w7/courses-gate.vitest.mts';
const c = mergeConfig(base, {}); c.test!.include = ['testing/v6/p339/places.check.ts']; export default c;
