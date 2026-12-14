// W2.1 avatar library (requirements 2.02, 2.03, 2.06; MODULE-CONTRACTS module 17). Original vector illustrations, drawn
// from the V4+ prototype's own artwork (docs/product/coach-v4plus/prototype/src/ui.js). No photos, no likeness, no AI face.
// Presentation (style, skin) never changes theme or content: only the hair layer follows style, only skin layers follow skin,
// and every accent colour comes from the theme passed in (never from the style). Pure: no React, clock or randomness.
import { getPack, type PackCode } from '../../curriculum';

export const AVATAR_STYLES = ['neutral', 'female', 'male'] as const;
export type AvatarStyleKey = (typeof AVATAR_STYLES)[number];
export const AVATAR_STYLE_LABELS: Record<AvatarStyleKey, string> = { neutral: 'Not set (neutral)', female: 'Female', male: 'Male' };
export const SKIN_TONES = { light: ['#F6D3B5', '#E5B48F'], medium: ['#E0A47C', '#B87652'], deep: ['#9A6244', '#6E4430'] } as const;
export type SkinTone = keyof typeof SKIN_TONES;

export type AvatarPart = 'glow' | 'spark' | 'body' | 'neck' | 'hair' | 'face' | 'fringe' | 'collar' | 'hands' | 'prop';
export type AvatarLayer =
  | { part: AvatarPart; kind: 'path'; d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
  | { part: AvatarPart; kind: 'circle'; cx: number; cy: number; r: number; fill: string; opacity?: number }
  | { part: AvatarPart; kind: 'rect'; x: number; y: number; width: number; height: number; rx: number; fill: string; rotate?: number };
export type AvatarArt = { viewBox: string; label: string; layers: AvatarLayer[] };

// Fixed prop colours (wood, paper, ink); they are part of the prop, not of the theme.
const WOOD = '#B98751', PAPER = '#F9E7C6', INK = '#323752', CHALK = '#F5F6EE', BLUSH = '#E6B7CC', GOLD = '#F2D58A', ROSE = '#F1B9C7';
const p = (d: string, fill?: string, stroke?: string, strokeWidth?: number): AvatarLayer => ({ part: 'prop', kind: 'path', d, fill, stroke, strokeWidth });

// One shape per prop a launch pack names (src/curriculum/packs/*.ts avatarProps).
export const PROP_SHAPES: Record<string, AvatarLayer[]> = {
  brush: [p('M49 186L22 104M66 173L58 85', undefined, WOOD, 8), p('M16 104Q0 80 17 64Q33 84 29 105M51 87Q41 59 60 45Q72 69 64 87', BLUSH)],
  palette: [p('M10 190Q8 150 50 148Q92 150 88 180Q84 196 64 190Q52 186 50 200Q46 214 26 210Q10 206 10 190Z', PAPER), p('M30 168a6 6 0 1 0 0.1 0', ROSE), p('M52 162a6 6 0 1 0 0.1 0', GOLD), p('M70 172a6 6 0 1 0 0.1 0', '#AEDFC8')],
  easel: [p('M20 214L48 120L76 214M48 120v94', undefined, WOOD, 6), { part: 'prop', kind: 'rect', x: 22, y: 130, width: 52, height: 44, rx: 4, fill: PAPER }],
  pencil: [p('M20 210L60 110l14 6-40 100z', GOLD), p('M20 210l4-14 10 4z', INK)],
  star: [p('M45 140l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z', GOLD)],
  book: [p('M8 150l40 8 40-8v52l-40 8-40-8z', CHALK), p('M48 158v52', undefined, '#9EB2C4', 3)],
  'balance-beam': [p('M43 172L9 172M17 153v38M39 153v38', undefined, GOLD, 8)],
  cone: [p('M44 140L66 206H22Z', '#F7A35C'), p('M30 182h28M36 164h16', undefined, CHALK, 5), { part: 'prop', kind: 'rect', x: 14, y: 204, width: 60, height: 8, rx: 3, fill: '#F7A35C' }],
  mat: [{ part: 'prop', kind: 'rect', x: 4, y: 196, width: 96, height: 18, rx: 6, fill: '#3ABEFF' }, p('M28 196v18M52 196v18M76 196v18', undefined, '#1C2F40', 2)],
  ribbon: [p('M20 210Q40 150 20 120Q0 90 30 70', undefined, ROSE, 7), { part: 'prop', kind: 'circle', cx: 20, cy: 212, r: 6, fill: WOOD }],
  'letter-card': [{ part: 'prop', kind: 'rect', x: 15, y: 145, width: 83, height: 72, rx: 8, fill: PAPER, rotate: -12 }, p('M34 196l10-30 10 30M38 186h12M62 178a8 8 0 1 0 0.1 0M70 170v18', undefined, INK, 4)],
  'alphabet-blocks': [{ part: 'prop', kind: 'rect', x: 8, y: 176, width: 36, height: 36, rx: 5, fill: ROSE }, { part: 'prop', kind: 'rect', x: 48, y: 176, width: 36, height: 36, rx: 5, fill: GOLD }, { part: 'prop', kind: 'rect', x: 28, y: 138, width: 36, height: 36, rx: 5, fill: '#AEDFC8' }, p('M18 204l8-20 8 20M56 184v20h8a5 5 0 0 0 0-10h-8M54 160a8 8 0 1 0 0 0.1', undefined, INK, 3)],
};
// Measured bounds of each prop shape (x0, y0, x1, y1 in avatar units, strokes and the letter card's rotation included).
// activityArt fits the prop into its 160 × 140 card from these, so no prop is clipped (QA: Neha's letter card was).
export const PROP_BOX: Record<string, [number, number, number, number]> = {
  brush: [0, 45, 72, 190], palette: [8, 148, 92, 212], easel: [17, 117, 79, 217], pencil: [20, 110, 74, 216], star: [11, 140, 79, 205],
  book: [8, 150, 88, 210], 'balance-beam': [5, 149, 47, 195], cone: [14, 140, 74, 212], mat: [4, 196, 100, 214], ribbon: [0, 66, 40, 218],
  'letter-card': [15, 127, 112, 216], 'alphabet-blocks': [8, 138, 84, 212],
};
const PROP_NAMES: Record<string, string> = { 'balance-beam': 'balance beam', 'letter-card': 'letter card', 'alphabet-blocks': 'alphabet blocks' };

const HAIR: Record<AvatarStyleKey, AvatarLayer[]> = {
  neutral: [{ part: 'hair', kind: 'circle', cx: 128, cy: 16, r: 15, fill: '#2B2836' }, { part: 'hair', kind: 'path', d: 'M80 68Q70 30 104 20Q140 6 166 26Q184 40 176 70L160 46Q124 52 90 50Z', fill: '#2B2836' }],
  female: [{ part: 'hair', kind: 'path', d: 'M77 72Q68 12 128 13Q185 12 181 78L194 119Q177 135 157 118L86 121Q64 106 77 72Z', fill: '#20202E' }, { part: 'hair', kind: 'path', d: 'M91 29Q118 8 151 24L171 50Q143 45 126 43Q107 54 89 65Z', fill: '#342D3C' }],
  male: [{ part: 'hair', kind: 'path', d: 'M80 69Q62 27 97 16Q144 -3 170 28Q186 38 174 73L155 41Q117 55 89 47Z', fill: '#242330' }],
};

export function avatarStyleOf(style: unknown): AvatarStyleKey {
  return (AVATAR_STYLES as readonly unknown[]).includes(style) ? (style as AvatarStyleKey) : 'neutral';
}
// 2.03: the prop must belong to the coach's pack; otherwise the pack's first prop (2.06: unknown pack → general).
export function avatarPropFor(pack: PackCode, prop: string | undefined): string {
  const props = getPack(pack).avatarProps;
  return prop && props.includes(prop) ? prop : props[0] ?? 'star';
}

export function avatarArt({ style, prop, accent, skin = 'medium' }: { style: unknown; prop: string; accent: string; skin?: SkinTone }): AvatarArt {
  const key = avatarStyleOf(style);
  const [s1, s2] = SKIN_TONES[skin] ?? SKIN_TONES.medium;
  const shape = PROP_SHAPES[prop] ? prop : 'star';
  const layers: AvatarLayer[] = [
    { part: 'glow', kind: 'circle', cx: 127, cy: 128, r: 105, fill: accent, opacity: 0.25 },
    { part: 'spark', kind: 'circle', cx: 190, cy: 36, r: 5, fill: accent, opacity: 0.7 },
    { part: 'spark', kind: 'circle', cx: 34, cy: 52, r: 3, fill: accent },
    { part: 'body', kind: 'path', d: 'M21 250Q26 148 91 131L156 131Q207 145 229 250Z', fill: accent },
    { part: 'body', kind: 'path', d: 'M169 147Q208 158 224 208L190 222L176 185', fill: '#23374D', opacity: 0.7 },
    { part: 'neck', kind: 'path', d: 'M101 113L98 143Q125 159 149 139L145 111Z', fill: s2 },
    ...HAIR[key],
    { part: 'face', kind: 'path', d: 'M85 54Q89 29 125 29Q165 29 174 57L171 86Q166 123 128 132Q94 123 86 85Z', fill: s1 },
    { part: 'fringe', kind: 'path', d: 'M82 65Q75 40 88 26Q113 9 143 23Q164 28 175 50Q153 42 139 35Q119 59 82 65', fill: '#292632' },
    { part: 'collar', kind: 'path', d: 'M93 138L120 162L152 138L171 153L150 179L121 168L95 179L77 153Z', fill: '#F4F3EE', opacity: 0.87 },
    { part: 'hands', kind: 'path', d: 'M43 197Q80 217 151 201L180 213Q150 239 74 237Q48 230 43 197Z', fill: s1 },
    { part: 'hands', kind: 'path', d: 'M180 180Q195 185 198 205Q189 222 166 218L101 191Q92 182 105 175Z', fill: s2 },
    ...PROP_SHAPES[shape],
  ];
  return { viewBox: '0 0 230 260', label: `Illustrated coach avatar with a ${PROP_NAMES[shape] ?? shape} (original illustration, not a likeness)`, layers };
}

// 2.06 activity illustration: the pack prop on a card tinted with the theme accent (prototype activitySVG). The prop shapes
// are drawn for a 230-wide avatar; the offset centres and scales each prop from PROP_BOX so it fits the 160 × 140 card.
export function activityArt({ prop, accent }: { prop: string; accent: string }): AvatarArt & { offset: { x: number; y: number; scale: number } } {
  const shape = PROP_SHAPES[prop] ? prop : 'star';
  const [x0, y0, x1, y1] = PROP_BOX[shape];
  const scale = Math.min(1.1, 136 / (x1 - x0), 116 / (y1 - y0));
  const offset = { x: (160 - (x1 - x0) * scale) / 2 - x0 * scale, y: (140 - (y1 - y0) * scale) / 2 - y0 * scale, scale };
  return {
    viewBox: '0 0 160 140', label: `Illustrated teaching activity with a ${PROP_NAMES[shape] ?? shape}`, offset,
    layers: [
      { part: 'glow', kind: 'rect', x: 0, y: 0, width: 160, height: 140, rx: 18, fill: accent },
      { part: 'spark', kind: 'circle', cx: 125, cy: 28, r: 14, fill: '#FFFFFF', opacity: 0.45 },
      { part: 'spark', kind: 'circle', cx: 30, cy: 110, r: 22, fill: '#FFFFFF', opacity: 0.3 },
      ...PROP_SHAPES[shape],
    ],
  };
}
