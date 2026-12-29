// The same letters as fonts.ts for the browser: one file (WOFF2, 43 KB instead of 216) that holds every weight from 400 to 800 and every character. A phone app keeps the TTF files.
// Made from the 400 and the 800 file by testing/v6/p373/make-letters.py: the three weights between are exactly between them.
import { V6_FONT } from '../ui/v6/kit';

export const earlierFont = () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: require('../../assets/fonts/BricolageGrotesque.ttf'), weight: '200 800' }] });
export const v6Fonts = () => ({ fontFamily: V6_FONT, fontDefinitions: [{ path: require('../../assets/fonts/web/PlusJakartaSans.woff2'), weight: '400 800' }] });
