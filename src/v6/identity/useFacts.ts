// The one set of words and facts every format shows: the same character, accent and facts on the page, card, poster and brochure.
import { useLook } from '../shell';
import { dayList, daysOf, batchNames, hourList, minutesOf, placeOf, venueOf } from './facts';
import type { Identity } from './useIdentity';

const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];
export function useFacts(data: Identity) {
  const { lib, t, coach } = useLook(), v = data.published ?? data.my.v1, modes = data.published?.teaching_modes ?? data.my.v2.teaching_modes;
  const drawn = DRAWN.includes(coach.subject), days = daysOf(data.timings), batches = batchNames(data.timings);
  const venue = venueOf(modes);
  return {
    name: coach.name, subject: coach.subjectName,
    tag: drawn ? t(`card.tag-${coach.subject}` as never) : coach.subjectName,
    headline: lib.themeText('page.headline', { name: coach.name }), about: lib.themeText('page.about'),
    gains: t(drawn ? `profprev.gains-${coach.subject}` as never : 'brochure.gains-any').split(' · '),
    safety: coach.subject === 'gymnastics' ? t('profprev.safety-gymnastics') : '',
    age: v.age_group.trim(), area: v.area.trim(), place: placeOf(v.area),
    venue: venue === 'studio' ? t('profprev.studio') : venue === 'home' ? t('page.home') : t('page.online'),
    days: dayList(days), daysAWeek: days.length, hours: hourList(data.timings), batches, minutes: minutesOf(data.timings),
  };
}
export type Facts = ReturnType<typeof useFacts>;
