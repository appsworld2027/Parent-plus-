// A home tutor teaches a few children: Growth speaks to them of classes, not of business (QA-DEF-13437). The same cards in the same places; only V6's words for a business give way to the library's calm ones.
import type { CoachTypeId } from '../../curriculum';
import type { AppTextKey } from '../../library';

export const CALM = {
  'common.expand-your-classes': 'growth.calm-expand', 'growth.at-a-glance': 'growth.calm-at-a-glance', 'glance.your-coaching-business': 'growth.calm-your-classes',
  'growth.business-growth-simulator': 'growth.calm-simulator', 'growth.business-expansion-opportunities': 'growth.calm-opportunities', 'common.marketing-kit': 'growth.calm-kit',
  'opps.expansion-opportunities': 'growth.calm-opportunities-title', 'sim.growth-simulator': 'growth.calm-simulator-title',
} as const satisfies Partial<Record<AppTextKey, AppTextKey>>;
/** The words of this place for this type of coach; a type that is not known reads V6's own. */
export const calmly = (type: CoachTypeId | null | undefined, key: keyof typeof CALM): AppTextKey => (type === 'home_tutor' ? CALM[key] : key);
