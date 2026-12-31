// The piece of the hour that is compared, in seconds of the class.
import type { Piece } from '../core/types';

export type Span = { from: number; to: number };
/** The longest any engine gets. */
export const MOST = 180;
/** As long as asked, at most three minutes, moved back when the class ends before. Null: there is nothing to hear. */
export function pieceOf(from: number, long: number, total: number): Span | null {
  if (!(total > 0) || !(long > 0) || !Number.isFinite(from)) return null;
  const size = Math.min(long, MOST, total), start = Math.min(Math.max(0, from), total - size); return { from: start, to: start + size };
}
export const secondsIn = (pieces: readonly Piece[]): number => pieces.reduce((most, p) => Math.max(most, p.to), 0);
export function clock(seconds: number): string { const s = Math.floor(seconds), two = (n: number) => String(n).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; }
/** "12:34", "1:02:05", or minutes alone. Null: not a time. */
export function secondsOf(text: string): number | null { const m = /^\s*(?:(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)|(\d{1,3}))\s*$/.exec(text); return !m ? null : m[4] !== undefined ? Number(m[4]) * 60 : Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]); }
export const same = (a: Span, b: Span): boolean => Math.abs(a.from - b.from) < 0.05 && Math.abs(a.to - b.to) < 0.05;
