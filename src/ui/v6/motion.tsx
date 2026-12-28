// How V6 moves (02-DESIGN-SPEC.md section 8; the prototype's own CSS). One place for every time, distance and easing; testing/v6/motion.spec.ts compares them with the prototype.
// In a browser the movements are V6's own keyframes. On a phone the same numbers run on Animated. With reduced motion nothing moves (V6-R-08).
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { INK } from './ink';
import { useReducedMotion } from './reduced';

const web = Platform.OS === 'web';
/** CSS `ease` and `ease-in`. Between two keyframes CSS eases each step on its own; so does `interpolate` with this easing. */
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1), EASE_IN = Easing.bezier(0.42, 0, 1, 1);
export const APPEAR_MS = 250, STEP_MS = 400, FALL_MS = 2200, SHINE_MS = 1200, WEEKS_MS = 12_000, PRESS_MS = 150, RISE_MS = 280;
const CSS = `
@keyframes v6-appear{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes v6-rise{from{transform:translateY(100%)}}
@keyframes v6-light{to{opacity:1}}
@keyframes v6-shine{to{background-position:-200% 0}}
@keyframes v6-wave{to{transform:scaleY(1)}}
@keyframes v6-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes v6-fall{to{transform:translateY(520px) rotate(300deg);opacity:0}}
@keyframes v6-week{0%{opacity:0;transform:scale(1.06)}5%{opacity:1}25%{opacity:1}31%{opacity:0;transform:scale(1)}100%{opacity:0}}
[data-v6press=card]{transition:transform .15s,border-color .15s}
[data-v6press=card]:hover{border-color:${INK.hoverLine}!important}
[data-v6press=card]:active{transform:scale(.985)}
[data-v6press=button]{transition:transform .15s}
[data-v6press=button]:active{transform:scale(.97)}
@media (prefers-reduced-motion:reduce){[data-v6press]{transition:none!important}}`;
if (web && typeof document !== 'undefined' && !document.getElementById('v6-motion')) { const style = document.createElement('style'); style.id = 'v6-motion'; style.textContent = CSS; document.head.appendChild(style); }

type Move = 'rise' | 'appear' | 'light' | 'shine' | 'fall' | 'week' | 'fill';
/** One of V6's movements on an element of a web page. Leave it out with reduced motion. */
export const move = (name: Move, ms: number, { delay = 0, loop = false, easing = 'ease', fill = 'none' }: { delay?: number; loop?: boolean; easing?: 'ease' | 'ease-in' | 'ease-out' | 'linear'; fill?: 'none' | 'forwards' | 'backwards' | 'both' } = {}): ViewStyle =>
  (web ? { animationName: `v6-${name}`, animationDuration: `${ms}ms`, animationDelay: `${delay}ms`, animationTimingFunction: easing, animationIterationCount: loop ? 'infinite' : '1', animationFillMode: fill } as unknown as ViewStyle : {});

/** What a control does under a finger: a card shrinks a little, a button a little more, everything else stays still, as in V6. */
export type Press = 'card' | 'button';
export const SHRINK: Record<Press, number> = { card: 0.985, button: 0.97 };
/** A browser does it from the style sheet above. */
export const pressMark = (press?: Press) => (web && press ? { dataSet: { v6press: press } } : {});
/** A phone: the scale to put on the control, and what to call when the finger lands and leaves. */
export function usePress(press?: Press) {
  const scale = useRef(new Animated.Value(1)).current, still = useReducedMotion();
  const to = (value: number) => { if (press && !web) Animated.timing(scale, { toValue: value, duration: still ? 0 : PRESS_MS, easing: EASE, useNativeDriver: true }).start(); };
  return { scale, down: () => to(press ? SHRINK[press] : 1), up: () => to(1) };
}

/** Rises 8 points into place while it appears: the short message (250 ms) and the button that ends Building (400 ms). */
export function Appear({ ms = APPEAR_MS, style, testID, children }: React.PropsWithChildren<{ ms?: number; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const still = useReducedMotion(), at = useRef(new Animated.Value(web || still ? 1 : 0)).current;
  useEffect(() => { if (!web && !still) Animated.timing(at, { toValue: 1, duration: ms, easing: EASE, useNativeDriver: true }).start(); }, [at, ms, still]);
  return <Animated.View testID={testID} style={[style, web ? !still && move('appear', ms) : { opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>{children}</Animated.View>;
}
/** A line of Building: a quarter visible until `on`, then it lights up in 0.4 s. */
export function Light({ on, style, children, ...rest }: React.PropsWithChildren<{ on: boolean; style?: StyleProp<ViewStyle> }> & Omit<React.ComponentProps<typeof Animated.View>, 'style' | 'children'>) {
  const still = useReducedMotion(), at = useRef(new Animated.Value(on ? 1 : 0.25)).current, was = useRef(on);
  useEffect(() => { if (web || was.current === on) return; was.current = on; Animated.timing(at, { toValue: on ? 1 : 0.25, duration: still || !on ? 0 : STEP_MS, easing: EASE, useNativeDriver: true }).start(); }, [at, on, still]);
  return <Animated.View {...rest} style={[style, web ? on && !still ? [{ opacity: 0.25 }, move('light', STEP_MS, { fill: 'forwards' })] : { opacity: on ? 1 : 0.25 } : { opacity: at }]}>{children}</Animated.View>;
}
/** The bars that move while the microphone listens: 19 of them, each at its own pace. They stand still until `on`, and with reduced motion. */
const BARS = Array.from({ length: 19 }, (_, i) => ({ ms: 600 + (i * 29 % 50) * 10, delay: (i * 37 % 100) * 10 }));
export function Wave({ on, color, high = 62 }: { on: boolean; color: string; high?: number }) {
  const still = useReducedMotion(), moves = on && !still;
  return <View aria-hidden testID="v6-wave" style={{ flexDirection: 'row', gap: 4, alignItems: 'center', height: high }}>{BARS.map((b, i) => <Bar key={i} {...b} moves={moves} color={color} />)}</View>;
}
function Bar({ ms, delay, moves, color }: { ms: number; delay: number; moves: boolean; color: string }) {
  const at = useRef(new Animated.Value(0.25)).current;
  useEffect(() => {
    if (web || !moves) { at.setValue(0.25); return; }
    const leg = (toValue: number) => Animated.timing(at, { toValue, duration: ms, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), run = Animated.sequence([Animated.delay(delay % ms), Animated.loop(Animated.sequence([leg(1), leg(0.25)]))]); run.start(); return () => run.stop();
  }, [at, moves, ms, delay]);
  const pace = { animationName: 'v6-wave', animationDuration: `${ms}ms`, animationDelay: `-${delay}ms`, animationTimingFunction: 'ease-in-out', animationIterationCount: 'infinite', animationDirection: 'alternate' } as unknown as ViewStyle;
  return <Animated.View style={[{ width: 5, height: '100%', borderRadius: 4, backgroundColor: color, transform: [{ scaleY: web ? 0.25 : at }] }, web && moves && pace]} />;
}
