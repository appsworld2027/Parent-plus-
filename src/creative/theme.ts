// QA #467: an unknown or malformed theme fails closed (no asset, no PDF) instead of printing unreadable colours.
import type { CoachTheme } from '../identity';

const HEX = /^#[0-9A-Fa-f]{6}$/;
const KEYS = ['base', 'surface', 'raised', 'text', 'muted', 'accent', 'onAccent'] as const;
export const themeOk = (t: CoachTheme | null | undefined): t is CoachTheme => !!t && typeof t === 'object' && KEYS.every(k => typeof t[k] === 'string' && HEX.test(t[k]));
