// @vitest-environment happy-dom
// The parent's bottom bar with larger text (QA-DEF-13745). How it looks: testing/v6/parent-bar.spec.ts.
import { expect, it } from 'vitest';
import { labelsFit } from '../../src/parent/ParentBottomNav';

it.each([[300, 52, true], [300, 60, false], [370, 52, true], [370, 104, false], [600, 104, true], [0, 104, true]] as const)('a bar of %d, its longest word %d wide: words shown %s', (bar, longest, fits) => {
  expect(labelsFit(bar, longest)).toBe(fits);
});
