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
