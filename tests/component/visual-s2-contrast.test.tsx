// QA visual audit S2, V1-03: the attendance "Safety notes" card must be readable (WCAG AA, 4.5:1 for normal text).
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SAFETY_CARD_COLORS } from '../../src/safety/ClassSafetyCard';

const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('V1-03 Safety notes card contrast', () => {
  it('title, note lines and the failed-load message all reach 4.5:1 on the card background', () => {
    for (const k of ['title', 'line', 'error'] as const) expect(ratio(SAFETY_CARD_COLORS[k], SAFETY_CARD_COLORS.background), k).toBeGreaterThanOrEqual(4.5);
  });
});
