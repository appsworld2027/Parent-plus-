// Where a Today card tap goes in the app shell (pure; App.tsx applies it). 3.07: the page card opens the Class Page section of
// the listing screen (draft or shared preview). 3.08: the identity card opens Settings with the asset and sharing studio.
// Anything else is handled by the studio router or the plain screen routes in App.tsx (null).
import type { ApprovedAction } from '../../experience';

export type TodayTarget = { screen: 'Listing'; listingSection: 'page' } | { screen: 'Support'; menuView: 'settings'; assets: true };
export function todayActionTarget(a: ApprovedAction): TodayTarget | null {
  if (a.type === 'open:page') return { screen: 'Listing', listingSection: 'page' };
  if (a.type === 'open:sharing') return { screen: 'Support', menuView: 'settings', assets: true };
  return null;
}
