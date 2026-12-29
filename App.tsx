import React, { useEffect } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { publicRefFromPath } from './src/coachpage/ref';
import { appConfig } from './src/config';
import { deviceStorage } from './src/deviceStorage';
import { diagnostics } from './src/diagnostics';
import { captureCoachInvite } from './src/spaces/inviteCapture';
import { captureInvite } from './src/staff/inviteLink';
import { CoachArriving, ParentArriving, PlainArriving } from './src/start/Arriving';
import { earlierFont, v6Fonts } from './src/start/fonts';
import { LettersLate } from './src/start/letters';
import { later } from './src/start/Later';
import { signInKept } from './src/start/kept';
import { COACH, GUEST, GUEST_EARLIER, HOME, INSIDE, PARENT, SAMPLE } from './src/start/parts';
import { PrototypeFrame } from './src/ui/PrototypeFrame';
import { coachV6 } from './src/ui/v6/flag';
import { Ground, GroundFailed, Opening } from './src/v6/more/Opening';

// The first file (QA-DEF-1101): it knows the ways into the app and nothing behind them. Each way in is a part of its own (src/start/parts.ts); the app before V6 is src/earlier/EarlierApp.tsx.
captureCoachInvite(); // FB16 S4b-UI: same for a coach invite (kept in this tab only, off the address bar)
captureInvite(); // G7 step 2: keep an assistant invite token across sign-in, off the address bar (module load, before any gate mounts)
// Without these the browser shows an empty screen until the safe area has been measured (V6: no empty frame while opening). What is measured afterwards replaces them.
const FIRST_FRAME = initialWindowMetrics ?? { insets: { top: 0, right: 0, bottom: 0, left: 0 }, frame: { x: 0, y: 0, width: globalThis.innerWidth ?? 0, height: globalThis.innerHeight ?? 0 } };
function wayIn() {
  let parentRoute = process.env.EXPO_PUBLIC_APP_MODULE === 'parent';
  if (Platform.OS === 'web') {
    parentRoute = parentRoute || globalThis.location.pathname.startsWith('/parent');
    if (globalThis.location.pathname.startsWith('/auth')) {
      const returnModule=new URLSearchParams(globalThis.location.search).get('module');
      if(returnModule==='coach'||returnModule==='parent')parentRoute=process.env.EXPO_PUBLIC_APP_MODULE==='parent'||returnModule==='parent';
      else try { parentRoute = parentRoute || globalThis.sessionStorage.getItem('parentplus.auth.return-module') === 'parent'; } catch { /* A normal sign-in remains available. */ }
    }
  }
  // /c/<token> always; /c/<slug> only with the V4+ flag on (D-V4P-03). Worked out first: a parent never sees the coach app's opening, only the dark ground (QA-DEF-13509).
  const sharedRef = Platform.OS === 'web' ? publicRefFromPath(globalThis.location.pathname) : null;
  return { parentRoute, sharedRef };
}
const Coach = later(COACH, m => m.default, CoachArriving), Parent = later(PARENT, m => m.default, ParentArriving);
const guestArriving = ({ retry }: { retry?: () => void }) => retry ? <GroundFailed retry={retry} /> : <Ground />;
const Guest = later(GUEST, m => m.PublicPage, guestArriving), GuestEarlier = later(GUEST_EARLIER, m => m.PublicCoachPage, guestArriving), Sample = later(SAMPLE, m => m.default, () => null);
// Asked for together with the letters, not after them. A failure is asked again by the screen that needs it.
{ const { parentRoute, sharedRef } = wayIn(); void (sharedRef ? (coachV6() ? GUEST : GUEST_EARLIER) : parentRoute ? PARENT : COACH).load().catch(() => undefined);
  // Still signed in: nobody reads or types meanwhile, so what comes after the sign-in is asked for now and not when the first part has started.
  if (Platform.OS === 'web' && !sharedRef && !parentRoute && coachV6() && signInKept()) for (const next of [INSIDE, HOME]) void next.load().catch(() => undefined); }
// A coach who is still signed in: the app starts beneath the opening while the letters come, so what it asks the server is asked meanwhile. It is seen, read out and reached by a key only with its letters (PR #974).
const STARTS_BENEATH = Platform.OS === 'web' && coachV6() && signInKept(), BENEATH = { flex: 1, visibility: 'hidden' } as ViewStyle, SEEN: ViewStyle = { flex: 1 }, OVER: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };
export default function App() {
  const { parentRoute, sharedRef } = wayIn();
  const [fontsLoaded,fontError] = useFonts([coachV6() && !(parentRoute && !sharedRef) ? v6Fonts() : earlierFont()]);
  useEffect(() => { void diagnostics.connect(deviceStorage); }, []);
  if (!fontsLoaded && !fontError && sharedRef) return <PrototypeFrame variant="parent"><Ground /></PrototypeFrame>;
  const waits = !fontsLoaded && !fontError, beneath = STARTS_BENEATH && !sharedRef && !parentRoute;
  if (waits && !beneath && coachV6() && !parentRoute) return <PrototypeFrame variant="coach"><SafeAreaProvider initialMetrics={FIRST_FRAME}><Opening /></SafeAreaProvider></PrototypeFrame>;
  if (waits && !beneath) return <PlainArriving words={parentRoute ? 'Loading Parent Plus…' : 'Loading Coach Plus…'} />;
  if (Platform.OS === 'web' && appConfig.environment !== 'production') { const query = new URLSearchParams(globalThis.location.search); if (query.has('v6parts')) return <Sample query={query} />; }
  if (sharedRef) return <PrototypeFrame variant="parent">{coachV6() ? <Guest pageRef={sharedRef} /> : <GuestEarlier pageRef={sharedRef} />}</PrototypeFrame>;
  if (parentRoute) return <PrototypeFrame variant="parent"><Parent /></PrototypeFrame>;
  return <PrototypeFrame variant="coach"><SafeAreaProvider initialMetrics={FIRST_FRAME}>{beneath ? <><View style={waits ? BENEATH : SEEN}><LettersLate.Provider value={waits}><Coach /></LettersLate.Provider></View>{waits && <View style={OVER}><Opening /></View>}</> : <Coach />}</SafeAreaProvider></PrototypeFrame>;
}
