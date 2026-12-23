// V6's day and the class's clock in the sheets and messages about one class: the academy's own, the same words on every phone.
import { expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { when } from '../../src/v6/classes/service';

it('a class is named by V6’s day and the academy’s clock', () => {
  expect(when('2026-09-07T10:30:00Z', 'Asia/Kolkata')).toBe('Mon, 7 Sep at 16:00');
  expect(when('2026-09-07T20:00:00Z', 'Asia/Kolkata')).toBe('Tue, 8 Sep at 01:30');
});
