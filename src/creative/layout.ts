// Text layout for SVG templates: word wrap and shortening by an estimated glyph width (no font metrics on the device).
// The estimate is deliberately wide (0.6 em per character) so real text is never wider than the box we reserve.
import { xml } from './guard';
import type { PlacedText } from './types';

// 'Noto Sans Devanagari', 'Nirmala UI' (Windows) and Mangal give Hindi real glyphs where system-ui has none; the device text engine still falls back.
export const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Devanagari', 'Nirmala UI', Mangal, sans-serif";
const DEVANAGARI = /[\u0900-\u097F]/;
const EM = 0.6;
export const textWidth = (s: string, size: number) => [...s].length * size * EM;

export function wrap(text: string, size: number, maxW: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean), lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (textWidth(next, size) <= maxW) { cur = next; continue; }
    if (cur) lines.push(cur);
    cur = w;
  }
  if (cur) lines.push(cur);
  const ell = (s: string) => { let c = [...s]; while (c.length > 1 && textWidth(`${c.join('').trimEnd()}…`, size) > maxW) c = c.slice(0, -1); return `${c.join('').trimEnd()}…`; };
  const fit = (s: string) => textWidth(s, size) <= maxW ? s : ell(s);
  if (lines.length > maxLines) { const kept = lines.slice(0, maxLines).map(fit); kept[maxLines - 1] = ell(kept[maxLines - 1].replace(/…$/, '')); return kept; }
  return lines.map(fit);
}

export type TextSpec = { text: string; size: number; fill: string; bg: string; weight?: 400 | 600 | 700; anchor?: 'start' | 'middle' };

// One text line: baseline at y; x is the left edge ('start') or the centre ('middle'). Returns the SVG and its box.
export function line(spec: TextSpec, x: number, y: number): { svg: string; placed: PlacedText } {
  const w = textWidth(spec.text, spec.size), anchor = spec.anchor ?? 'start';
  const left = anchor === 'middle' ? x - w / 2 : x;
  const svg = `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${spec.size}" font-weight="${spec.weight ?? 400}" fill="${spec.fill}"${DEVANAGARI.test(spec.text) ? ' lang="hi"' : ''}${anchor === 'middle' ? ' text-anchor="middle"' : ''}>${xml(spec.text)}</text>`;
  return { svg, placed: { text: spec.text, x: left, y: y - spec.size * 0.85, w, h: spec.size * 1.1, size: spec.size, fill: spec.fill, bg: spec.bg } };
}
