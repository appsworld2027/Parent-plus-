// MODULE-CONTRACTS 5.2: the studio reads only the published record. Input is the guest view of the page (get_shared_coach_page,
// module 21: exactly what parents see) and the page's public link; the coach's draft is never an input.
import type { PublicPage } from '../coachpage/page';
import type { ShareSnapshot } from './types';

export function shareSnapshotFrom(published: Pick<PublicPage, 'coach_name' | 'activity'> | null, url: string | null): ShareSnapshot {
  const link = url?.trim() ?? '';
  if (!published || !link) return { published: false, url: null, coachName: '', subject: '' };
  return { published: true, url: link, coachName: published.coach_name, subject: published.activity };
}
