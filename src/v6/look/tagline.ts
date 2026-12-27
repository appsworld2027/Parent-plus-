// The short line of each tone, for the subject taught: Library shows all three, Make it yours the chosen one.
import { createLibrary, subjectInLine, type AppTextKey, type Tone } from '../../library';
import { useLook } from '../../ui/v6/look';

/** Subjects V6 drew its own short lines for. */
const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];
export function useInTone() {
  const { lib, coach, chosen } = useLook(), subject = subjectInLine(coach.subjectName), drawn = DRAWN.includes(coach.subject);
  const inTone = (id: Tone) => createLibrary({ subject: coach.subject, lookSubject: coach.home, subjectName: coach.subjectName, release: lib.release, saved: { ...chosen, tone: id } });
  const tagline = (id: Tone) => {
    const words = inTone(id);
    if (id === 'professional') return words.text(drawn && coach.subject === 'phonetics' ? 'library.tagline-professional-phonetics' : 'library.tagline-professional', { subject });
    return drawn ? words.text(`library.tagline-${id}-${coach.subject}` as AppTextKey) : words.themeText('page.headline');
  };
  /** As a headline: V6 begins a new line after the first half of its own lines. */
  const headline = (id: Tone) => (drawn || id === 'professional' ? tagline(id).replace(/([.,]) /, '$1\n') : tagline(id));
  return { inTone, tagline, headline };
}
