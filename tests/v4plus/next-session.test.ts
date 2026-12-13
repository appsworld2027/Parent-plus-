// V4P-W0-14: requirement 11.01.
import { describe, expect, it } from 'vitest';
import { nextSession } from '../../src/teaching';
import { NOW, session } from './fixtures';

describe('nextSession', () => {
  it('earliest future scheduled class, skipping past, cancelled and completed', () => {
    const past = session('b', '2026-12-13', '16:00');
    const cancelled = session('b', '2026-12-14', '16:00', 60, 'cancelled');
    const completed = session('b', '2026-12-14', '10:00', 60, 'completed');
    const later = session('b', '2026-12-16', '16:00');
    const next = session('b', '2026-12-15', '16:00');
    expect(nextSession([later, past, cancelled, completed, next], NOW)?.id).toBe(next.id);
  });
  it('a class that already started is not next', () => {
    expect(nextSession([session('b', '2026-12-14', '08:30')], NOW)).toBeNull();
  });
  it('nothing scheduled → null', () => { expect(nextSession([], NOW)).toBeNull(); });
});
