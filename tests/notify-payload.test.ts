import { describe, expect, it } from 'vitest';
import { pushPayload } from '../supabase/functions/notify-batch/payload';

describe('content-free push payload', () => {
  it('is the fixed generic payload', () => {
    expect(pushPayload()).toEqual({ title: 'Parent Plus', body: 'New update from your coach', url: '/parent' });
  });
  it('ignores any input (batch name, coach text)', () => {
    const p = (pushPayload as (...a: unknown[]) => unknown)('Maths Batch A', 'Aarav has a fever');
    expect(p).toEqual({ title: 'Parent Plus', body: 'New update from your coach', url: '/parent' });
  });
});
