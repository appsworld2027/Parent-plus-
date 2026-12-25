// The one set of words and facts every format shows: the same character, accent and facts on the page, card, poster and brochure.
import { parentName, toParents } from '../shell/called';
import { useLook } from '../shell';
import { dayList, daysOf, batchNames, hourList, minutesOf, placeOf, venueOf } from './facts';
import { gainsOf } from './gains';
import type { Identity } from './useIdentity';

const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];
export function useFacts(data: Identity) {
  const { lib, t, coach } = useLook(), v = data.published ?? data.my.v1, modes = data.published?.teaching_modes ?? data.my.v2.teaching_modes;
  const drawn = DRAWN.includes(coach.subject), days = daysOf(data.timings), batches = batchNames(data.timings);
  const venue = venueOf(modes);
  return {
    /** `parentName` and `withCoach`: as parents read it. */
    name: coach.called || coach.name, parentName: parentName(coach, t), withCoach: toParents(coach, n => t('common.with-coach-name', n)), subject: coach.subjectName,
    tag: drawn ? t(`card.tag-${coach.subject}` as never) : coach.subjectName,
    headline: toParents(coach, n => lib.themeText('page.headline', n)), about: lib.themeText('page.about'),
    gains: gainsOf(coach.subject, t).split(' · '),
    age: v.age_group.trim(), area: v.area.trim(), place: placeOf(v.area),
    venue: venue ? t(venue) : '',
    days: dayList(days), daysAWeek: days.length, hours: hourList(data.timings), batches, minutes: minutesOf(data.timings),
  };
}
export type Facts = ReturnType<typeof useFacts>;
