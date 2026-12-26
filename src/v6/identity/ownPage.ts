// The coach's own page as parents read it, out of what the identity screens have read: the published one while it is live, else what Publish would show. It can send and count nothing (V6-R-69).
import type { LookCoach } from '../../ui/v6/look';
import { assemble, draftPage, type ParentPage } from '../parent/page';
import type { Identity } from './useIdentity';

export function ownPage(data: Identity, coach: LookCoach): ParentPage {
  const { v1, v2 } = data.my, page = data.published ?? draftPage(v1, { slug: v2.slug, philosophy: v2.philosophy, teaching_modes: v2.teaching_modes, programmes: v2.programmes, contact_channels: v2.contact_channels }, coach.name);
  const address = (data.url ?? `${data.origin}/c/${v2.slug || '…'}`).replace(/^https?:\/\//, '');
  return { ...assemble({ ...page, timings: data.timings }, null, { ref: null, address, answers: null }), name: coach.name, called: coach.called, subject: coach.subject, gender: coach.gender ?? '' };
}
