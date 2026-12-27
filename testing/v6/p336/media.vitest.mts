import { mergeConfig } from 'vitest/config';
import base from '../../../vitest.component.config.mts';
const c = mergeConfig(base, {}); c.test!.include = ['testing/v6/p336/media.check.tsx']; export default c;
