// The letters. Each way into the app waits for its own only: V6 is set in Plus Jakarta Sans, the parent app and the screens before V6 in Bricolage Grotesque (QA-DEF-1101).
import { V6_FONT } from '../ui/v6/kit';

export const earlierFont = () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: require('../../assets/fonts/BricolageGrotesque.ttf'), weight: '200 800' }] });
export const v6Fonts = () => ({ fontFamily: V6_FONT, fontDefinitions: [
  { path: require('../../assets/fonts/PlusJakartaSans_400Regular.ttf'), weight: 400 }, { path: require('../../assets/fonts/PlusJakartaSans_500Medium.ttf'), weight: 500 },
  { path: require('../../assets/fonts/PlusJakartaSans_600SemiBold.ttf'), weight: 600 }, { path: require('../../assets/fonts/PlusJakartaSans_700Bold.ttf'), weight: 700 },
  { path: require('../../assets/fonts/PlusJakartaSans_800ExtraBold.ttf'), weight: 800 }] });
