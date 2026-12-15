// QA M1 (P137 on #462): the sharing studio reads only the published snapshot (MODULE-CONTRACTS 5.2). shareSnapshotFrom maps the
// guest view (get_shared_coach_page, the same record parents see) to the studio input; it never reads the draft.
import { describe, expect, it } from 'vitest';
import { shareSnapshotFrom } from '../../src/sharing';

const pub = { coach_name: 'Fictional Ananya', activity: 'Drawing', about: 'x', age_group: '6 to 9', area: 'Sample Area', price_note: '' };

describe('9.11 9.12 9.13 published-snapshot mapping', () => {
  it('9.12 a published page with a link maps coach name, subject and link', () => {
    expect(shareSnapshotFrom(pub, 'https://coachplus.in/c/tok')).toEqual({ published: true, url: 'https://coachplus.in/c/tok', coachName: 'Fictional Ananya', subject: 'Drawing' });
  });
  it('9.12 no published record (unpublished, wrong token or load failure) means nothing to share', () => {
    expect(shareSnapshotFrom(null, 'https://coachplus.in/c/tok')).toEqual({ published: false, url: null, coachName: '', subject: '' });
    expect(shareSnapshotFrom(pub, null)).toEqual({ published: false, url: null, coachName: '', subject: '' });
    expect(shareSnapshotFrom(pub, '  ')).toEqual({ published: false, url: null, coachName: '', subject: '' });
  });
  it('9.12 only the fields the share text needs are carried (no about, area or price)', () => {
    const s = shareSnapshotFrom(pub, 'https://coachplus.in/c/tok'); expect(Object.keys(s).sort()).toEqual(['coachName', 'published', 'subject', 'url']);
  });
});
