// Coach Plus palette (G10 option B): same keys as prototypeColors, pastel accents from
// docs/product/coach-plus/prototype/src/0.css. Parent files stay on prototypeColors.
import { createContext, createElement, useContext, type ReactNode } from 'react';
import { prototypeColors } from './prototypeTheme';

export const coachColors = {
  ...prototypeColors,
  sun: '#F2D58A', rose: '#F1B9C7', blue: '#B2D4F0', mint: '#AEDFC8', grape: '#CDBBEB', tangerine: '#F5C6A2',
} as const;

export type Palette = { readonly [K in keyof typeof prototypeColors]: string };
const ThemeContext = createContext<Palette>(prototypeColors);
export function ThemeProvider({ value, children }: { value: Palette; children?: ReactNode }) { return createElement(ThemeContext.Provider, { value }, children); }
// Shared components read this; outside a provider they get the Parent palette.
export function useTheme(): Palette { return useContext(ThemeContext); }

// Prototype v4 design tokens (docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html :root and component CSS).
// Colours are the same hex values as the prototype; sizes are in px (react-native units).
export const coachV4 = {
  color: { paper: '#0c1722', card: '#132231', line: '#24384a', soft: '#1c2f40', ink: '#f9fbfd', mut: '#9eb2c4', navBg: '#111a24', rose: '#FF5D8F', avatarInk: '#102030', tileInk: '#0b1a28', heroInk: '#06202f' },
  radius: { card: 16, list: 16, nav: 20, navItem: 14, avatar: 11, button: 14, pill: 99, input: 12 },
  size: { avatar: 34, navLabel: 11, navGlyph: 18, row: 56, tap: 44, h1: 27, h2: 16, h3: 14, meta: 12.5, rowSub: 12, topBrand: 15, topSub: 11 },
  space: { gutter: 16, gap: 6, cardPad: 12 },
} as const;
