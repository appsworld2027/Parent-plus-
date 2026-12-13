// Module M2 hero copy (requirements 2.04, 2.07, 3.03). Daily rotation by a stable hash, never randomness.
import { fnv1a, type ExpertisePack } from '../curriculum';

export type HeroCopy = { greeting: string; headline: [string, string]; status: string };
export type HeroInput = { persona: { displayName: string }; pack: ExpertisePack; coachId: string; date: string; hasClasses: boolean };

export function heroCopy(input: HeroInput): HeroCopy {
  const name = input.persona.displayName.trim().split(/\s+/)[0];
  const lines = input.pack.copy.headlines;
  const headline = lines.length ? lines[fnv1a(`${input.coachId}|${input.date}|hero`) % lines.length] : (['Every class.', 'A little step.'] as [string, string]);
  return {
    greeting: name ? `Hi ${name}` : 'Hi there',
    headline: [headline[0], headline[1]],
    status: input.hasClasses ? 'Your classes are ready' : 'Add your class days to see your next plan',
  };
}
