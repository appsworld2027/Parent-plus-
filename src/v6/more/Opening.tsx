// V6-XSC-06 Opening: the one page between starting the app and the first screen (QA-DEF-13389). It is V6's own loading state, drawn as Today draws it, so the font,
// the sign-in, the academy and the first screen are all waited for on one picture and nothing jumps when Today arrives.
import React, { useContext } from 'react';
import { View } from 'react-native';
import { LettersLate } from '../../start/letters';
import { useOpening } from '../../ui/v6/back';
import { BottomBar, TopBar } from '../../ui/v6/bars';
import { Logo, Stage, useTopSpace } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ErrorCard, Loading } from '../../ui/v6/states';

const none = () => undefined;
/** The keyboard passes over the bars too; React Native's View has no property for it. */
const still = (v: unknown) => { (v as { setAttribute?: (name: string, value: string) => void } | null)?.setAttribute?.('inert', ''); };
/** `inside`: the coach has an academy, so the app they are entering has its bars. Before that nobody may be signed in: the logo alone, in its place on the bar.
    The bars are a picture here: nothing behind them is ready, so they take no taps and are not read out. */
type Props = { inside?: boolean; timeZone?: string; /** The next part of the app could not be fetched: V6's own error in the same place. */ retry?: () => void };
export function Opening(p: Props) { return useContext(LettersLate) ? null : <Picture {...p} />; }
function Picture({ inside = false, timeZone, retry }: Props) {
  useOpening(); const { c } = useLook(), top = useTopSpace(), picture = { 'aria-hidden': true, pointerEvents: 'none', importantForAccessibility: 'no-hide-descendants' } as const;
  return <Stage testID="v6-opening" glow={c.glow} base={c.base}>
    <View ref={still} {...picture}>{inside ? <TopBar timeZone={timeZone} waiting={false} onBell={none} onMenu={none} /> : <View style={{ height: top + 54, paddingTop: top + 10, paddingBottom: 6, paddingHorizontal: 16, justifyContent: 'center' }}><Logo /></View>}</View>
    <View style={{ flex: 1, paddingTop: 6, paddingHorizontal: 16 }}>{retry ? <ErrorCard onRetry={retry} /> : <Loading />}</View>
    {inside && <View ref={still} {...picture}><BottomBar tab="today" onTab={none} /></View>}
  </Stage>;
}
/** What a parent sees while a coach's public page is on its way: the dark ground only (QA-DEF-13509). */
export function Ground() { return <View testID="public-ground" style={{ flex: 1, backgroundColor: useLook().c.base }} />; }
/** The page itself could not be fetched. */
export function GroundFailed({ retry }: { retry: () => void }) { const { c } = useLook(); return <Stage glow={c.glow} base={c.base}><View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 16 }}><ErrorCard onRetry={retry} /></View></Stage>; }
