// Module M2 hero copy (requirements 2.04, 2.07, 3.03). Daily rotation by a stable hash, never randomness.
import { fnv1a, type ExpertisePack } from '../curriculum/lessons';
import { packHeadline } from './headlines';
import { resolveLanguage, tr, type Language } from './strings';

export type HeroCopy = { greeting: string; headline: [string, string]; status: string };
export type HeroInput = { persona: { displayName: string }; pack: ExpertisePack; coachId: string; date: string; hasClasses: boolean; language?: Language };

export function heroCopy(input: HeroInput): HeroCopy {
  const lang = resolveLanguage(input.language);   // 1.09: English default; headlines come from the pack; a pair with a Hindi translation is translated, else English
  const name = input.persona.displayName.trim().split(/\s+/)[0];
  const lines = input.pack.copy.headlines;
  const headline = lines.length ? lines[fnv1a(`${input.coachId}|${input.date}|hero`) % lines.length] : (['Every class.', 'A little step.'] as [string, string]);
  return {
    greeting: name ? tr('hero.greetingNamed', lang, { name }) : tr('hero.greeting', lang),
    headline: packHeadline(headline, lang),
    status: input.hasClasses ? tr('hero.ready', lang) : tr('hero.addDays', lang),
  };
}
