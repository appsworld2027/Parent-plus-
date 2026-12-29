// The same letters as fonts.ts, every character of them, packed for the browser (WOFF2: 150 KB instead of 216). A phone app keeps the TTF files.
import { V6_FONT } from '../ui/v6/kit';


export const earlierFont = () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: require('../../assets/fonts/BricolageGrotesque.ttf'), weight: '200 800' }] });
export const v6Fonts = () => ({ fontFamily: V6_FONT, fontDefinitions: [
  { path: require('../../assets/fonts/web/PlusJakartaSans_400Regular.woff2'), weight: 400 }, { path: require('../../assets/fonts/web/PlusJakartaSans_500Medium.woff2'), weight: 500 },
  { path: require('../../assets/fonts/web/PlusJakartaSans_600SemiBold.woff2'), weight: 600 }, { path: require('../../assets/fonts/web/PlusJakartaSans_700Bold.woff2'), weight: 700 },
  { path: require('../../assets/fonts/web/PlusJakartaSans_800ExtraBold.woff2'), weight: 800 }] });
