// The main button of a screen: it stays in its place while it is in sight, and stands in a fixed bar under the screen when the coach would have to scroll to it (V6.5, V6-R-73).
// As in the prototype (dockCta) nobody has to ask for it: the last full-width main button inside a Body that is not in a card or a sheet is the one. <MainAction> keeps two buttons together.
// body.tsx measures and decides; fit.ts holds the rule.
import React, { createContext, useContext, useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export type Box = React.ComponentRef<typeof View>;
export type Place = { /** The button where it stands, or the empty place it left. */ box: React.RefObject<Box | null>; height: number; node: React.ReactNode };
export type ListPlace = { box: React.RefObject<Box | null>; inner: React.RefObject<Box | null>; min: number; fill: boolean };
export type Fixed = {
  actions: Map<string, Place>; list: ListPlace | null;
  /** Which one is in the bar. */ docked: string | null; /** How high the list inside is; null while it is as high as its rows. */ high: number | null;
  /** Something may have moved. */ look: () => void; /** The button in the bar was drawn again. */ drawn: () => void; subscribe: (heard: () => void) => () => void; version: () => number;
};
export const FixedContext = createContext<Fixed | null>(null);
/** V6.5 draws cards and rows closer together on a screen that would scroll otherwise. */
export const TightContext = createContext(false);
/** The main button stands in the fixed bar. */
export const BarContext = createContext(false);
export const useTight = () => useContext(TightContext);
/** The space above a card on a screen that would scroll otherwise (V6.5, `.tight`): V6's 11 is 7 there, and 10 with 11 is 6 with 7. A space made by something else stays. */
export const closer = (space: number, tight: boolean) => (!tight ? space : space === 11 ? 7 : space === 21 ? 13 : space === 10 ? 6 : space === 12.4 ? 8.4 : space);
/** Cards and sheets: a main button in here belongs to them and stays. */
export function OwnButtons({ children }: React.PropsWithChildren) { return <FixedContext.Provider value={null}><Group.Provider value={false}>{children}</Group.Provider></FixedContext.Provider>; }
/** Inside a MainAction, whose buttons move together. */
const Group = createContext(false);
/** Is a full-width main button here the screen's own? */
export function useMainHere() { const host = useContext(FixedContext), group = useContext(Group); return !!host || group; }

const none = () => () => undefined, no = () => false;
const EDGES: ViewStyle = { margin: 0, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, marginVertical: 0, marginHorizontal: 0 };
/** What a button needs to take part. `draw` draws it: with its own outer style in its place, without its margins in the bar. */
export function useFixed(on: boolean, style: StyleProp<ViewStyle>, draw: (extra: { ref?: React.Ref<Box>; style: StyleProp<ViewStyle>; onLayout?: () => void }) => React.ReactNode): React.ReactNode {
  const host = useContext(FixedContext), fixed = on ? host : null, id = useId(), box = useRef<Box>(null), mine = useRef<Place>({ box, height: 0, node: null });
  const inBar = useSyncExternalStore(fixed?.subscribe ?? none, () => fixed?.docked === id, no); // only that: the bar asks for the button's newest drawing itself, which must not draw the button again
  const flat = StyleSheet.flatten(style) ?? {}, gap = Number(flat.marginTop ?? flat.marginVertical ?? flat.margin ?? 0) || 0;
  if (fixed) { mine.current.node = draw({ style: [style, EDGES] }); }
  useLayoutEffect(() => { if (!fixed) return; fixed.actions.set(id, mine.current); fixed.look(); return () => { fixed.actions.delete(id); fixed.look(); }; }, [fixed, id]);
  useLayoutEffect(() => { if (inBar) fixed!.drawn(); });
  if (!fixed) return draw({ style });
  return inBar ? <View ref={box} pointerEvents="none" style={{ marginTop: gap }} /> : draw({ ref: box, style, onLayout: fixed.look });
}
/** Two or more buttons that belong together (Your page is ready): in their place, or together in the bar, 8 apart. One button alone needs nothing. */
export function MainAction({ children, top = 0, gap = 8 }: React.PropsWithChildren<{ top?: number; gap?: number }>) {
  return useFixed(true, { marginTop: top }, ({ ref, style, onLayout }) => <View ref={ref} onLayout={onLayout} style={[{ gap }, style]}><FixedContext.Provider value={null}><Group.Provider value>{children}</Group.Provider></FixedContext.Provider></View>);
}
/** For the tests and the browser: which one is the main button. */
export const MAIN_MARK = (Platform.OS === 'web' ? { dataSet: { v6main: '1' } } : {}) as object;
