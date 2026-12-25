// V6-SCR-01 Welcome. Matches docs/product/coach-v6/prototype (SC.welcome); testing/v6/welcome.spec.ts compares the two.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, ScrollView, View, useWindowDimensions, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { PICTURES, createLibrary } from '../library';
import { useLook } from '../ui/v6/look';
import { Btn, Cover, Fade, Glow, Logo, T, useReducedMotion, useTopSpace, v6 } from '../ui/v6/kit';
import { EASE } from '../ui/v6/motion';
import { HereOffline } from '../ui/v6/states';
import { INSIDE_THE_APP } from './welcomePictures';
import { SLIDES, SLIDE_MS, fadeStops, slideTimes, type Slide } from './welcomeSlides';

const LOOP = SLIDES.length * SLIDE_MS, DOT_MS = 360;
const fill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const;
const shade = { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 18 };

function SlidePicture({ slide, source }: { slide: Slide; source: ImageSourcePropType }) {
  // In a browser it is the frame's own background, as in V6, where the picture starts again at the very bottom, under the fade.
  const web = Platform.OS === 'web', uri = web && typeof source === 'object' && !Array.isArray(source) && 'uri' in source ? source.uri : '', paint = (web ? { backgroundImage: `url("${uri}")`, backgroundSize: '100% auto', backgroundPosition: 'top' } : {}) as ViewStyle;
  if (slide.screen) return <><Glow x={0.5} y={0.24} rx={0.9} ry={0.5} end={0.75} />
    <View style={{ position: 'absolute', left: '50%', top: 92, width: 236, height: 420, marginLeft: -118, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 5, borderBottomWidth: 0, borderColor: v6.frame, backgroundColor: v6.base, overflow: 'hidden', boxShadow: '0 18px 50px rgba(0,0,0,0.6), 0 0 90px rgba(143,227,196,0.18)', ...paint }}>
      {!web && <Image accessible={false} source={source} style={{ width: 226, height: 226 * 938 / 520 }} />}
    </View></>;
  const file = PICTURES.find(p => p.id === slide.picture)!.files[0];
  return <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '66%' }}><Cover source={source} width={file.width} height={file.height} focusX={0.6} focusY={0.2} /><Fade stops={[[0, 0], [0.45, 0], [1, 1]]} /></View>;
}
/** V6's `dt`: long and green for its slide, then 0.36 s to shrink, on into the next slide (the first dot does so when the loop starts again). */
function Dot({ clock, i }: { clock: Animated.Value; i: number }) {
  const on = i * SLIDE_MS, off = on + SLIDE_MS, last = off >= LOOP;
  const turn = <V extends number | string>(small: V, big: V) => clock.interpolate({ inputRange: [on - 1, on, off, last ? off + 1 : off + DOT_MS], outputRange: [small, big, big, small] as never, easing: EASE, extrapolate: 'clamp' });
  return <Animated.View style={{ height: 6, borderRadius: 6, width: turn(6, 18), backgroundColor: turn(v6.dot, v6.accent) }} />;
}
/** invited: an invite link is waiting (V6 SC.welcome, the invited door). The academy is not named: nothing about it shows before sign-in. */
export function Welcome({ onStart, onSignIn, invited = false }: { onStart: () => void; onSignIn: () => void; invited?: boolean }) {
  const { lib: { release } } = useLook(), lib = useMemo(() => createLibrary({ subject: 'drawing', subjectName: 'Drawing', release }), [release]);
  const still = useReducedMotion(), topSpace = useTopSpace();
  const clock = useRef(new Animated.Value(0)).current;
  const [at, setAt] = useState(0), screen = useWindowDimensions().height, [tall, setTall] = useState(0), [buttons, setButtons] = useState(0), [logo, setLogo] = useState(0), [words, setWords] = useState<Record<string, number>>({}); // heights
  // Very large text: the buttons are higher than V6's, so the words stand higher, on a dark part that starts with them; and when they would reach the logo the page grows and scrolls.
  const large = buttons + 34 > 206, bottom = large ? buttons + 34 : 206, highest = Math.max(0, ...Object.values(words)), page = large ? Math.max(tall, logo + highest + bottom) : 0;
  const dim = useMemo(() => (large && highest ? fadeStops(page, page - bottom - highest) : fadeStops(tall || screen)), [large, highest, page, bottom, tall, screen]);
  useEffect(() => {
    clock.setValue(0); setAt(0);
    if (still) return;
    const sub = clock.addListener(({ value }) => setAt(Math.min(SLIDES.length - 1, Math.floor(value / SLIDE_MS))));
    const run = Animated.loop(Animated.timing(clock, { toValue: LOOP, duration: LOOP, easing: Easing.linear, useNativeDriver: false }));
    run.start();
    return () => { run.stop(); clock.removeListener(sub); };
  }, [clock, still]);
  return <View testID="v6-welcome" onLayout={e => setTall(e.nativeEvent.layout.height)} style={{ flex: 1, backgroundColor: v6.base, overflow: 'hidden' }}><ScrollView showsVerticalScrollIndicator={false} bounces={false} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, minHeight: page || undefined }}>
    <View style={fill} pointerEvents="none" accessibilityLabel={lib.text('common.what-coach-plus-does')}>
      {(still ? SLIDES.slice(0, 1) : SLIDES).map((s, i) => {
        const t = slideTimes(i);
        const motion = still ? null : { opacity: clock.interpolate({ inputRange: t, outputRange: [0, 1, 1, 0], easing: EASE, extrapolate: 'clamp' }), transform: [{ translateX: clock.interpolate({ inputRange: t, outputRange: [44, 0, 0, -44], easing: EASE, extrapolate: 'clamp' }) }] };
        return <Animated.View key={s.picture} testID={`v6-slide-${i}`} aria-hidden={i !== at} style={[fill, motion]}>
          <SlidePicture slide={s} source={INSIDE_THE_APP[s.picture] ?? { uri: lib.picture(s.picture, s.screen ? 226 : 390, 1) ?? '' }} />
          <Fade stops={dim} />
          <View onLayout={e => { const h = e.nativeEvent.layout.height; setWords(w => (w[s.picture] === h ? w : { ...w, [s.picture]: h })); }} style={{ position: 'absolute', left: 22, right: 22, bottom }}>
            <View accessibilityRole="header" style={{ marginBottom: 8 }}>
              <T size={34} weight={800} line={1.04} track={-0.03} style={shade}>{lib.text(invited && i === 0 ? 'welcome.your-academy' : s.lead)}</T>
              <T size={34} weight={800} line={1.04} track={-0.03} color={v6.accent} style={shade}>{lib.text(invited && i === 0 ? 'welcome.wants-you' : s.accent)}</T>
            </View>
            <T size={14.5} color={v6.soft} style={{ maxWidth: 290, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 10 }}>{lib.text(invited && i === 0 ? 'welcome.join-line' : s.line)}</T>
          </View>
        </Animated.View>;
      })}
    </View>
    <View style={{ flexGrow: 1, paddingTop: topSpace + 20, paddingHorizontal: 16, paddingBottom: 22 }} pointerEvents="box-none">
      <View onLayout={e => setLogo(topSpace + 20 + e.nativeEvent.layout.height)}><Logo size={26} style={{ paddingTop: 6, paddingBottom: 10 }} />
        {/* In the free space under the logo, so nothing of V6's moves; on a dark ground, because it stands on a face (QA-DEF-14441). Online it has no height. */}
        <View style={{ marginHorizontal: -8, paddingHorizontal: 8, borderRadius: 22, backgroundColor: v6.base }}><HereOffline below={8} /></View></View>
      <View onLayout={e => setButtons(e.nativeEvent.layout.height)} style={{ marginTop: 'auto' }}>
        {!still && <View testID="v6-dots" aria-hidden style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 14 }}>
          {SLIDES.map((s, i) => <Dot key={s.picture} clock={clock} i={i} />)}
        </View>}
        <Btn title={lib.text(invited ? 'welcome.open-my-invitation' : 'common.get-started')} kind="main" onPress={onStart} style={{ marginBottom: 10 }} />
        <Btn title={lib.text('common.i-already-have-an-account')} onPress={onSignIn} />
        <T size={11.5} color={v6.muted} style={{ textAlign: 'center', marginTop: 10 }}>{lib.text('common.free-for-coaches')}</T>
      </View>
    </View></ScrollView>
  </View>;
}
