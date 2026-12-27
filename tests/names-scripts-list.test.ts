// Which everyday words are asked about beside a list typed in English, by name: a change of the sound form shows itself here (P280, P125: about one sentence in ten).
import { expect, it } from 'vitest';
import { namesIn } from '../src/shared/childNames';
import { EVERYDAY, EVERYDAY_NAMES } from './names-tester-cases';

it('the words asked about in 100 everyday sentences', () => {
  const names = EVERYDAY_NAMES.English.split(','), asked = Object.values(EVERYDAY).flat().flatMap(t => namesIn(t, names).ask);
  // The first line holds words that are a child's name as well (Asha, Diya, Sara, Tara).
  expect(asked.sort()).toEqual(['आशा', 'दिया', 'सारा', 'આશા', 'તારા', 'સારા',
    'निळा', 'परीक्षेनंतर', 'அனுபவம்', 'நிலாவும்', 'பரிசளிப்பு', 'பரிசு'].sort());
});
