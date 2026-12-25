// The month report says who has left, so an ordinary word in small letters does not take a note out (P267 on #826; V6-R-26). Fictional names only.
import { expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: {} })); vi.mock('expo-crypto', () => ({ randomUUID: () => 'u' }));
import { loadFacts } from '../../src/reports/MonthlyReportCard';
import { monthlyReport } from '../../src/reports/monthlyReport';
import { fakeSupabase } from '../support/fakeSupabase';

const at = '2026-12-10T10:00:00Z', NOTE = 'She is a joy to teach.';
const told = async (archived_at: string | null) => {
  const db = fakeSupabase(c => ({ data: c.table === 'observations' ? [{ id: 'o1', recorded_at: at, note: NOTE, audience: 'student' }] : c.table === 'observation_recipients' ? [{ observation_id: 'o1', student_id: 's' }] : c.table === 'students' ? [{ id: 'k', name: 'Joy Thomas', archived_at }] : [] })).client;
  const f = await loadFacts(db as never, 'a', 's', '2026-12', 'Asia/Kolkata'); expect(f.notes).toHaveLength(1);
  return monthlyReport('Fictional Academy', 'Mira', '2026-12', 'Asia/Kolkata', f.marks, f.notes, '', f.others).text.includes(NOTE.slice(0, -1));
};
it('Joy has left: the note stays; Joy is here: it is kept out', async () => { expect(await told('2026-11-01')).toBe(true); expect(await told(null)).toBe(false); });
