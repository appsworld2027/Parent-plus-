// The shared V6 parts: cards, bands, tiles, rows, choices, progress. Sizes are the prototype's own numbers at 390 points (02-DESIGN-SPEC.md, reference/layout.json);
// testing/v6/parts.spec.ts compares each one with the place it appears in the prototype. `top` is the space above a part: the larger of the two neighbours' margins in V6.
import React, { useContext, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Btn, Chip, NO_REACH as NONE, T, Tap, useBigText, useFace, useReducedMotion, useRoom, type Reach } from './kit';
import { BarContext, OwnButtons, closer, useTight } from './dock';
import { useLook } from './look';
import { move, type Press } from './motion';
import { Icon, type IconName } from './icons';
import { ActivityPicture, useDrawnActivities, CharacterRing, CharacterScene, CoachAvatar, Gradient, Panel, WeekPictures, cssGradient, underLine, useCharacter } from './pictures';

type Kids = React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>;
const tall = (by: number, side = 0): Reach => ({ top: by, right: side, bottom: by, left: side });
type Touch = { onPress?: () => void; /** For screen readers, only when the words on it are not enough. */ label?: string };
const row: ViewStyle = { flexDirection: 'row', alignItems: 'center' };
/** V6's glass. On a phone the background behind it is already smooth, so only the web needs the blur itself. */
/** The frosted glass of a card, in a browser. Not while the main button stands in the fixed bar: a browser that draws only a part of the screen again takes the button of the picture before into the blur, and a blue haze stands over the bar (seen in Chromium 1254, and in the prototype itself). Behind those cards is only the calm ground, so without the blur they look the same. */
const useGlass = (px: number) => (!useContext(BarContext) && Platform.OS === 'web' ? { backdropFilter: `blur(${px}px)`, WebkitBackdropFilter: `blur(${px}px)` } : {}) as ViewStyle;
/** `reach`: how far outside its drawing it answers a tap, where the drawing is smaller than 44 by 44 (see Tap in kit.tsx). */
/** Names what a row or card is about, so that the keyboard stays with it when it is drawn again (keptFocus.ts). */
const about = (item?: string) => (Platform.OS === 'web' && item !== undefined ? { dataSet: { v6item: item } } : {}) as object;
function Tappable({ onPress, label, item, style, press, reach = NONE, children, ...rest }: React.PropsWithChildren<Touch & { reach?: Reach; style: StyleProp<ViewStyle>; /** Only V6's cards and bands move under a finger. */ press?: Press; under?: boolean; item?: string; 'aria-pressed'?: boolean; 'aria-checked'?: boolean; role?: 'button' | 'radio' }>) {
  if (!onPress) return <View {...about(item)} style={style}>{children}</View>;
  const { role = 'button', ...aria } = rest;
  return <Tap reach={reach} accessibilityRole={role} accessibilityLabel={label} onPress={onPress} press={press} {...about(item)} {...aria} style={style}>{children}</Tap>;
}

/** V6's empty 10 points between two parts, and anything made of it. */
export function Space({ high = 10 }: { high?: number }) { return <View pointerEvents="none" style={{ height: closer(high, useTight()) }} />; }

// ---------- words ----------
/** Small capitals above a title. */
export function Label({ children, color, style }: React.PropsWithChildren<{ color?: string; style?: React.ComponentProps<typeof T>['style'] }>) { const { c } = useLook(); return <T size={10.5} weight={700} track={0.13} color={color ?? c.muted} style={[{ textTransform: 'uppercase' }, style]}>{children}</T>; }
export function Title({ children, size = 17, color, style, center }: React.PropsWithChildren<{ size?: number; color?: string; center?: boolean; style?: React.ComponentProps<typeof T>['style'] }>) { const { c } = useLook(); return <T size={size} weight={700} line={1.2} track={-0.01} color={color ?? c.ink} style={[center && { textAlign: 'center' }, style]}>{children}</T>; }
export function Quiet({ children, size = 13, color, center, style }: React.PropsWithChildren<{ size?: number; color?: string; center?: boolean; style?: React.ComponentProps<typeof T>['style'] }>) { const { c } = useLook(); return <T size={size} color={color ?? c.muted} style={[center && { textAlign: 'center' }, style]}>{children}</T>; }
/** The heading of a tab screen (Classes, Students, Feedback) or a section on Today. */
export function ScreenTitle({ children, sub }: React.PropsWithChildren<{ sub?: string }>) { return <View style={{ marginTop: 8 }}><T accessibilityRole="header" aria-level={1} size={24} weight={700} track={-0.02}>{children}</T>{!!sub && <Quiet style={{ marginTop: 2 }}>{sub}</Quiet>}</View>; }
export function SectionTitle({ children, top = 18 }: React.PropsWithChildren<{ top?: number }>) { const tight = useTight(); return <T accessibilityRole="header" size={18} weight={700} line={1.2} track={-0.01} style={{ marginTop: tight && top === 18 ? 11 : top, marginBottom: tight ? 2 : 4 }}>{children}</T>; }
/** A heading between groups of choices, with an optional word at the right. */
export function GroupLabel({ children, right, top = 16 }: React.PropsWithChildren<{ right?: string; top?: number }>) { const { c } = useLook(), tight = useTight(); return <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: tight && top === 16 ? 9 : top, marginBottom: tight ? 4 : 6 }}><Label>{children}</Label>{!!right && <T size={10.5} weight={500} color={c.muted}>{right}</T>}</View>; }
/** Two things at the two ends of a line. */
export function Between({ children, style }: Kids) { return <View style={[row, { justifyContent: 'space-between', gap: 10 }, style]}>{children}</View>; }
/** `Between` whose second part goes under the first when a word of it would leave the line: only then, so that at V6's own size nothing moves. A browser is asked after it is drawn; a phone goes by its text size. */
export function BetweenOrUnder({ children, style }: Kids) {
  const big = useBigText(), { width } = useWindowDimensions(), line = React.useRef<React.ComponentRef<typeof View>>(null), [over, setOver] = React.useState(0), under = over === width || (big && Platform.OS !== 'web');
  const see = () => { const e = line.current as unknown as HTMLElement | null; if (Platform.OS !== 'web' || !e || under) return; const end = e.getBoundingClientRect().right; if ([...e.querySelectorAll('*')].some(x => x.getBoundingClientRect().right > end + 1)) setOver(width); };
  return <View ref={line} onLayout={see} style={[row, { justifyContent: 'space-between', gap: 10 }, under && { flexWrap: 'wrap' }, style]}>{children}</View>;
}
/** Buttons or chips next to each other, onto a second line when they do not fit. */
export function Together({ children, style }: Kids) { return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>; }
export function Chips({ children, style }: Kids) { return <View style={[{ flexDirection: 'row', flexWrap: 'wrap' }, style]}>{children}</View>; }

// ---------- cards ----------
/** The glass card. `next`: the one blue "next step" outline on a screen (V6-R-16). `chosen`: the outline of a chosen option. */
export function Card({ children, item, onPress, label, next = false, chosen = false, top = 11, apart = false, padding, style, ...aria }: Kids & Touch & { /** What it is about, when its rows change it: an id. A card that is itself a button cannot have one. */ item?: string; next?: boolean; chosen?: boolean; /** Under the activity picture, which keeps its distance also where cards stand closer. */ apart?: boolean; top?: number; padding?: number; 'aria-pressed'?: boolean; 'aria-checked'?: boolean; role?: 'button' | 'radio' }) {
  const { c } = useLook(), tight = useTight(), glass = useGlass(14);
  return <Tappable press="card" item={item} onPress={onPress} label={label} {...aria} style={[{ marginTop: closer(top, tight && !apart), ...(padding !== undefined ? { padding } : tight ? { paddingVertical: 10, paddingHorizontal: 13 } : { padding: 15 }), borderRadius: 22, borderWidth: 1, borderColor: next || chosen ? c.main : c.line, backgroundColor: c.card }, glass, next && { boxShadow: `inset 0 0 0 1px ${c.main}, 0 10px 30px ${c.nextGlow}` }, style, tight && { marginBottom: closer(Number(StyleSheet.flatten(style)?.marginBottom ?? 0), true) }]}><OwnButtons>{children}</OwnButtons></Tappable>;
}
/** A card that only leads somewhere: a title, an optional line, an arrow. */
export function LinkCard({ title, sub, onPress, arrow = '›', arrowSize = 14, top }: { title: string; sub?: string; onPress: () => void; arrow?: string | null; arrowSize?: number; top?: number }) {
  return <Card onPress={onPress} top={top}><Between><View style={{ flexShrink: 1 }}><Title>{title}</Title>{!!sub && <Quiet>{sub}</Quiet>}</View>{!!arrow && <T size={arrowSize}>{arrow}</T>}</Between></Card>;
}
/** The large glass panel at the top of Today, the plan and a finished class. Give `title` for the headline version; `accentTitle` is its second, coloured part. */
export function Hero({ children, minHeight = 238, top = 6, over, title, accentTitle, titleSize = 31, padding = [20, 18], maxWidth = 230 }: React.PropsWithChildren<{ minHeight?: number; top?: number; over?: React.ReactNode; title?: string; accentTitle?: string; titleSize?: number; padding?: readonly [number, number]; maxWidth?: number | null }>) {
  const { c } = useLook(), glass = useGlass(10), stops = [[c.heroFrom, 0], [c.heroTo, 1]] as const;
  return <View style={[{ marginTop: top, minHeight, borderRadius: 28, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }, glass, underLine(150, stops)]}><Gradient under angle={150} stops={stops} />
    <View style={{ paddingVertical: padding[0], paddingHorizontal: padding[1], maxWidth: maxWidth ?? undefined }}>{over}
      {!!title && <T accessibilityRole="header" size={titleSize} weight={800} line={1.03} track={-0.03} style={{ marginTop: 6, marginBottom: 12 }}>{title}{!!accentTitle && <T size={titleSize} weight={800} line={1.03} track={-0.03} color={c.accent}>{accentTitle}</T>}</T>}{children}</View></View>;
}
/** A green tick and a few words. */
export function Tick({ children, size = 14 }: React.PropsWithChildren<{ size?: number }>) { const { c } = useLook(); return <View style={[row, { gap: 7, flexShrink: 1 }]}><View aria-hidden style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T size={12} weight={600} color={c.onGood}>✓</T></View><T size={size} weight={600} style={{ flexShrink: 1 }}>{children}</T></View>; }
/** The four tiles in the hero: two equal columns, and both rows as tall as the taller one (V6's grid). */
function HeroTiles({ items, crowded, onCrowded }: { items: readonly { icon: IconName; title: string; onPress: () => void }[]; /** Very large text: one below the other. */ crowded: boolean; onCrowded: () => void }) {
  // Measured afresh for each text size and phone width, so turning a phone or changing the size never leaves a tile too tall.
  const { scale } = useLook(), { width } = useWindowDimensions(), [rows, setRows] = React.useState<Record<string, number>>({}), key = `${scale}-${width}`;
  const tall = Math.max(0, ...[0, 1].map(i => rows[`${key}-${i}`] ?? 0));
  if (crowded) return <View style={{ gap: 8 }}>{items.map(x => <HeroTile key={x.title} {...x} alone />)}</View>;
  // A browser has V6's grid itself, without rounding the height to whole points.
  if (Platform.OS === 'web') return <View style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gridAutoRows: '1fr', gap: 8 } as unknown as ViewStyle}>{items.map(x => <HeroTile key={x.title} {...x} onCrowded={onCrowded} />)}</View>;
  return <View style={{ gap: 8 }}>{[0, 1].map(i => <View key={`${key}-${i}`} style={{ flexDirection: 'row', gap: 8, minHeight: tall }} onLayout={e => { const h = e.nativeEvent.layout.height; setRows(now => (now[`${key}-${i}`] ?? 0) >= h ? now : { ...now, [`${key}-${i}`]: h }); }}>
    {items.slice(i * 2, i * 2 + 2).map(x => <HeroTile key={x.title} {...x} />)}</View>)}</View>;
}
function HeroTile({ icon, title, onPress, alone = false, onCrowded }: { icon: IconName; title: string; onPress: () => void; alone?: boolean; /** A word is wider than the tile. */ onCrowded?: () => void }) {
  const { c } = useLook(), glass = useGlass(10);
  // The word and its tile are read from the page together: while a phone is turned, two separate messages would compare a new width with an old one. A phone's app goes by its text size (useBigText).
  const measure = (e: { nativeEvent: object }) => { const word = (e.nativeEvent as { target?: HTMLElement }).target; if (!alone && Platform.OS === 'web' && word?.parentElement && word.offsetWidth > word.parentElement.clientWidth - 19) onCrowded?.(); };
  return <Tappable onPress={onPress} style={[{ flex: alone ? undefined : 1, minWidth: 0, minHeight: 78, gap: 6, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.tile, justifyContent: 'center', alignItems: 'flex-start' }, glass]}>
    <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.tileIcon, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={c.white} stroke={2} /></View><T onLayout={measure} size={13} weight={600} line={1.2} color={c.white}>{title}</T></Tappable>;
}
/** The body of the hero on Today: the character with Personalize and the way to the coach's own page (left out while there is none), beside the four tiles.
 *  A phone too narrow for V6's two columns at the chosen text size gets the character above the tiles, so no word is cut. */
export function HeroMain({ onPersonalize, onPage, items }: { onPersonalize: () => void; onPage?: () => void; items: React.ComponentProps<typeof HeroTiles>['items'] }) {
  const { scale } = useLook(), { width } = useWindowDimensions(), big = useBigText(), at = `${scale}-${width}`, [full, setFull] = React.useState(''), crowd = React.useCallback(() => setFull(at), [at]), crowded = big || full === at;
  const beside = !crowded && (Math.min(width, 430) - 186) / 2 - 22 >= 62 * scale;
  return <View style={beside ? { flexDirection: 'row', gap: 12, alignItems: 'center' } : { gap: 12 }}><HeroPerson onPersonalize={onPersonalize} onPage={onPage} beside={beside} onCrowded={crowd} /><View style={beside ? { flex: 1 } : undefined}><HeroTiles items={items} crowded={crowded} onCrowded={crowd} /></View></View>;
}
/** How wide the column of the character is beside the tiles. */
const PERSON = 104;
function HeroPerson({ onPersonalize, onPage, beside, onCrowded }: { onPersonalize: () => void; onPage?: () => void; beside: boolean; /** The words of a button are wider than the column. */ onCrowded: () => void }) {
  const { c, t } = useLook();
  // On a wide phone the tiles still have room when these two have none any more (QA-DEF-15109).
  const measure = (e: { nativeEvent: object }) => { const word = (e.nativeEvent as { target?: HTMLElement }).target; if (beside && Platform.OS === 'web' && word && word.offsetWidth > PERSON) onCrowded(); };
  return <View style={beside ? { width: PERSON, alignItems: 'center', gap: 8 } : { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, columnGap: 14 }}><CharacterRing size={beside ? 96 : 72} onPress={onPersonalize} label={t('today.personalize-your-profile')} />
    <Tap reach={{ top: 22, right: 0, bottom: 1, left: 0 }} accessibilityLabel={t('today.personalize-your-profile')} onPress={onPersonalize} style={{ padding: 4 }}><T onLayout={measure} size={11.5} weight={700} line={1.2} color={c.accent} numberOfLines={1}>{t('today.personalize')}</T></Tap>
    {onPage && <Tap reach={{ top: 7, right: 0, bottom: 9, left: 0 }} onPress={onPage} style={{ marginHorizontal: beside ? -10 : 0, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.heroButton }}><T onLayout={measure} size={11} weight={700} numberOfLines={1}>{t('today.view-your-profile')}</T></Tap>}</View>;
}
/** The dark panel with the subject's activity picture (Try this today). */
export function ActivityCard({ tag, title, sub, picture = false, onPress, top = 11, minHeight = picture ? 170 : 132 }: Touch & { tag?: string; title: string; sub?: string; picture?: boolean; top?: number; minHeight?: number }) {
  const { c } = useLook(), drawn = useDrawnActivities(), [w, setW] = React.useState(0), stops = [[c.activityFrom, 0], [c.activityTo, 1]] as const;
  return <Tappable press="card" onPress={onPress} style={[{ marginTop: top, minHeight, borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden', flexDirection: 'row' }, underLine(110, stops)]}><Gradient under angle={110} stops={stops} />
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, padding: 15, justifyContent: 'center' }}>
      {!!tag && <View style={{ alignSelf: 'flex-start', backgroundColor: c.accent, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10, marginBottom: 8 }}><T size={11} weight={800} color={c.onAccent}>{tag}</T></View>}
      <T size={22} weight={700} line={1.2} track={-0.02}>{title}</T>{!!sub && <Quiet style={{ marginTop: 4 }}>{sub}</Quiet>}</View>
    {picture && drawn && <View style={{ width: '46%' }}>{w > 0 && <ActivityPicture width={Math.round(w * 0.46 / 0.54)} height={minHeight - 2} />}</View>}</Tappable>;
}

// ---------- bands ----------
/** The accent band with the running clock. The whole band is one button (V6-R-17). `timer`: "in 2 h 09 m 58 s", already worded. */
/** `opens`: what a tap does, said after the words that stand on the band (QA-DEF-504). */
export function NextClassBand({ title, timer, time, theme, sub, onPress, opens, top = 8 }: { title: string; timer?: string; time: string; /** What the class is about (V6.6-CHG-45). */ theme?: string; sub?: string; onPress: () => void; opens: string; top?: number }) {
  const tight = useTight(), { c } = useLook(), ink = c.onAccent;
  return <Tappable press="card" onPress={onPress} label={[title, timer, time, theme, sub, opens].filter(Boolean).join(', ')} style={{ marginTop: tight && top === 11 ? 8 : top, /* 8 is its own; the card above has only 7 */ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: 'transparent', backgroundColor: c.accent }}><Between>
    <View style={{ flex: 1, minWidth: 0 }}><View style={[row, { gap: 8, flexWrap: 'wrap' }]}><T size={10} line={1.4} weight={700} track={0.16} color={ink} style={{ textTransform: 'uppercase' }}>{title}</T>
      {!!timer && <View style={{ backgroundColor: c.timer, borderRadius: 999, paddingHorizontal: 8 }}><T size={11} line={16 / 11} weight={600} color={ink} style={{ fontVariant: ['tabular-nums'] }}>{timer}</T></View>}</View>
      <T size={19} weight={700} line={1.2} track={-0.02} color={ink} style={{ marginVertical: 1 }}>{time}</T>{!!theme && <T size={12.5} weight={600} line={1.28} color={ink}>{theme}</T>}{!!sub && <T size={12.5} line={1.28} color={ink}>{sub}</T>}</View>
    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.dot, alignItems: 'center', justifyContent: 'center' }}><T size={18} weight={800} line={1} color={ink}>→</T></View></Between></Tappable>;
}
/** The subject's band with the four week pictures. */
export function RoadmapBand({ course, title, sub, action, onPress, top = 8 }: { /** Whose pictures stand beside the words. */ course: string; title: string; sub: string; action: string; onPress: () => void; top?: number }) {
  const tight = useTight(), { c } = useLook(), stops = [[c.bandFrom, 0], [c.bandFrom, 0.45], [c.bandTo, 1]] as const;
  return <Tappable press="card" onPress={onPress} style={[{ marginTop: tight && top === 11 ? 8 : top, /* 8 is its own; the card above has only 7 */ minHeight: 84, borderRadius: 16, borderWidth: 1, borderColor: c.bandLine, overflow: 'hidden' }, underLine(100, stops)]}><Gradient under angle={100} stops={stops} /><WeekPictures course={course} />
    <View style={{ width: '58%', minHeight: 84, paddingVertical: 8, paddingHorizontal: 12, gap: 6, justifyContent: 'center', alignItems: 'flex-start' }}>
      <View><T size={17} weight={700} line={1.15} color={c.bandText}>{title}</T><T size={11} weight={500} line={1.25} color={c.bandText} style={{ marginTop: 1, opacity: 0.8 }}>{sub}</T></View>
      <View style={{ backgroundColor: c.white, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 11 }}><T size={12} weight={700} color={c.pillInk}>{action}</T></View></View></Tappable>;
}
/** Add Students and Add a Batch, side by side. */
export function AddButtons({ items, top = 12 }: { items: readonly { icon: IconName; title: string; onPress: () => void }[]; top?: number }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', gap: 10, marginTop: top, marginBottom: 4 }}>{items.map(x => <Tappable key={x.title} onPress={x.onPress} style={[row, { flex: 1, gap: 10, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'transparent', backgroundColor: c.accent }]}>
    <Icon name={x.icon} color={c.onAccent} /><T size={14} weight={600} color={c.onAccent} style={{ flexShrink: 1 }}>{x.title}</T></Tappable>)}</View>;
}
/** Schedule, Ideas, Growth: straight on the background, no card and no line. */
export function Doors({ items, top = 14 }: { items: readonly { icon: IconName; title: string; sub: string; onPress: () => void }[]; top?: number }) {
  const { c } = useLook(), room = useRoom();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: top, marginBottom: 14 }}>{items.map(x => <Tappable key={x.title} onPress={x.onPress} style={[{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 2 }, room]}>
    <View style={{ marginBottom: 4 }}><Icon name={x.icon} size={40} stroke={1.6} color={c.accent} /></View><T size={14} weight={600}>{x.title}</T><T size={11} line={1.25} color={c.muted} style={{ textAlign: 'center' }}>{x.sub}</T></Tappable>)}</View>;
}

// ---------- tiles ----------
/** A row of cards to swipe. The first one touches the left edge, as it does in V6. */
export function Rail({ items }: { items: readonly { icon: string; title: string; onPress: () => void }[] }) {
  const { c } = useLook();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={168} decelerationRate="fast" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingTop: 2, paddingBottom: 6, paddingRight: 16 }}>{items.map(x => <Tappable key={x.title} onPress={x.onPress}
    style={{ width: 158, minHeight: 112, borderRadius: 20, padding: 13, borderWidth: 1, borderColor: c.line, backgroundColor: c.soft4, justifyContent: 'space-between' }}><T size={22} aria-hidden>{x.icon}</T><T size={14} weight={700} line={1.2}>{x.title}</T></Tappable>)}</ScrollView>;
}
/** Tiles two by two, as in the marketing kit. */
export function Tiles({ items, top = 11 }: { items: readonly { icon: string; title: string; sub: string; onPress: () => void }[]; top?: number }) {
  const { c } = useLook(), lines = items.reduce<(typeof items[number])[][]>((all, x, i) => { if (i % 2) all[all.length - 1].push(x); else all.push([x]); return all; }, []);
  return <View style={{ gap: 9, marginTop: top }}>{lines.map((pair, i) => <View key={i} style={{ flexDirection: 'row', gap: 9 }}>{pair.map(x => <Tappable key={x.title} onPress={x.onPress} style={{ flex: 1, minHeight: 104, gap: 3, paddingVertical: 13, paddingHorizontal: 11, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.soft4 }}>
    <T size={22} color={c.muted} aria-hidden style={{ marginBottom: 5 }}>{x.icon}</T><T size={15} weight={700}>{x.title}</T><T size={11} color={c.muted}>{x.sub}</T></Tappable>)}{pair.length === 1 && <View style={{ flex: 1 }} />}</View>)}</View>;
}
/** Numbers with a word under each. `span`: how many of the three columns one takes. */
export function Stats({ items, top = 8 }: { items: readonly { value: string; name: string; span?: 1 | 2 }[]; top?: number }) {
  const { c } = useLook(), room = useRoom();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: top }}>{items.map(x => <View key={x.name} accessible accessibilityLabel={`${x.value} ${x.name}`} style={[{ flexGrow: x.span ?? 1, flexBasis: x.span === 2 ? 37 : 14, /* padding and lines, twice with the gap between: true thirds */ paddingVertical: 12, paddingHorizontal: 6, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.soft4, alignItems: 'center' }, room]}>
    <T size={26} weight={800} track={-0.02} style={{ textAlign: 'center' }}>{x.value}</T><T size={11} line={19.6 / 11} color={c.muted} style={{ textAlign: 'center' }}>{x.name}</T></View>)}</View>;
}

// ---------- lists ----------
/** A round mark at the start of a row: a number, minutes or a sign. */
export function Mark({ children, tone = 'good', size = 14, weight }: React.PropsWithChildren<{ tone?: 'good' | 'number' | 'done' | 'paper' | 'waits'; size?: number; weight?: 700 }>) {
  const { c } = useLook(), back = { good: c.goodSoft, number: c.number, done: c.good, paper: c.white, waits: c.weekWaits }[tone];
  return <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: back, alignItems: 'center', justifyContent: 'center' }}><T size={size} weight={weight ?? (tone === 'good' ? 400 : 800)} color={tone === 'done' ? c.onGood : tone === 'paper' ? c.paperInk : c.ink}>{children}</T></View>;
}
/** A child's first letter in the accent colour. */
export function Initial({ name, size = 36, text = 14 }: { name: string; size?: number; /** The letter's size. */ text?: number }) { const { c } = useLook(); return <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T size={text} weight={800} color={c.onAccent}>{[...name.trim()][0]?.toUpperCase() ?? ''}</T></View>; }
/** One line of a list. `last` has no line under it. */
export function ListRow({ item, lead, title, plain, sub, right, last = false, paper = false, onPress, label, paddingVertical: high, gap = 12 }: Touch & { /** Whose row it is, when its buttons change it: an id. */ item?: string; /** On the cream parent page. */ paper?: boolean; lead?: React.ReactNode; title?: string; /** Normal weight instead of bold. */ plain?: string; sub?: string; right?: React.ReactNode; last?: boolean; paddingVertical?: number; gap?: number }) {
  const tight = useTight(), paddingVertical = high ?? (tight ? 8 : 12);
  const { c } = useLook();
  return <Tappable item={item} onPress={onPress} label={label} style={[row, { gap, paddingVertical, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }]}>{lead}<View style={{ flex: 1 }}>{!!title && <T weight={700} color={paper ? c.paperInk : c.ink}>{title}</T>}{!!plain && <T color={paper ? c.paperInk : c.ink}>{plain}</T>}{!!sub && <Quiet color={paper ? c.paperMuted : c.muted}>{sub}</Quiet>}</View>{typeof right === 'string' ? <T>{right}</T> : right}</Tappable>;
}

// ---------- choices ----------
/** Two to four choices in one bar. */
export function Segments<K extends string>({ items, value, onChange, size = 12.5, top = 10, label }: { items: readonly { id: K; name: string }[]; value: K; onChange: (id: K) => void; size?: number; top?: number; label?: string }) {
  const { c } = useLook(), room = useRoom();
  return <View role="group" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 4, borderRadius: 16, backgroundColor: c.segments, marginTop: top }}>{items.map(x => { const on = x.id === value;
    return <Tappable key={x.id} reach={tall(5)} aria-pressed={on} onPress={() => onChange(x.id)} style={[{ flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 4, borderRadius: 12, backgroundColor: on ? c.main : 'transparent' }, room]}><T size={size} weight={700} color={on ? c.onMain : c.muted} style={{ textAlign: 'center' }}>{x.name}</T></Tappable>; })}</View>;
}
/** The seven days; a dot marks a day with a class. */
export function Days<K extends string>({ items, value, onChange, top = 8 }: { items: readonly { id: K; name: string; date: string; busy: boolean; /** Read aloud, for example "Monday 21, 3 classes". */ label: string }[]; value: K; onChange: (id: K) => void; top?: number }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', gap: 6, marginTop: top }}>{items.map(x => { const on = x.id === value, ink = on ? c.onMain : c.muted;
    return <Tappable key={x.id} reach={tall(0, 3)} aria-pressed={on} label={x.label} onPress={() => onChange(x.id)} style={{ flex: 1, minHeight: 62.4, justifyContent: 'center', alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: on ? c.main : c.soft4 }}>
      <T size={11} color={ink}>{x.name}</T><T size={15} weight={700} color={on ? c.onMain : c.ink}>{x.date}</T>{x.busy && <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: c.accent }} />}</Tappable>; })}</View>;
}
/** A square-ish choice in a row (text size, tone, font). */
export function Pill({ title, on, onPress, face, below = false }: { title: string; on: boolean; onPress: () => void; /** Another row of pills stands 8 above: the space between belongs to that row, which has one above it too on a narrow phone. */ below?: boolean; /** Shows the words in that font: a font id. */ face?: string }) {
  const { c } = useLook();
  return <Tappable under reach={{ ...NONE, top: below ? 1 : 12, bottom: 12 }} role="radio" aria-checked={on} onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: on ? c.main : c.line, backgroundColor: c.pill }}><T size={12.5} weight={600} face={face} color={on ? c.main : c.ink}>{title}</T></Tappable>;
}
/** A picture with a name under it, one of several (avatars, gender). */
export function PictureChoice({ picture, name, on, onPress }: { picture: React.ReactNode; name: string; on: boolean; onPress: () => void }) {
  const { c } = useLook();
  return <Tappable role="radio" aria-checked={on} onPress={onPress} style={[{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 1, borderColor: on ? c.main : c.line, backgroundColor: c.soft4 }, on && { boxShadow: `0 0 0 2px ${c.chosenGlow}` }]}>{picture}<T size={11.5} color={on ? c.ink : c.muted} style={{ textAlign: 'center' }}>{name}</T></Tappable>;
}
/** V6.4: an avatar with its name under it, in a sliding row. The name shows on the one that is chosen, pointed at or focused; a screen reader always has it. */
export function NamedChoice({ picture, name, on, onPress }: { picture: React.ReactNode; name: string; on: boolean; onPress: () => void }) {
  const { c } = useLook(), [near, setNear] = React.useState(false);
  return <View onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)} onFocus={() => setNear(true)} onBlur={() => setNear(false)}><Tappable role="radio" aria-checked={on} label={name} onPress={onPress} style={{ width: 80, alignItems: 'center', gap: 6, paddingVertical: 2, borderRadius: 16 }}>
    <View style={{ margin: 3, borderRadius: 30, boxShadow: on ? `0 0 0 3px ${c.main}` : `0 0 0 2px ${c.line}` }}>{picture}</View><T size={11.5} weight={600} line={1.25} color={on ? c.ink : c.muted} style={{ minHeight: 29, textAlign: 'center', opacity: on || near ? 1 : 0 }}>{name}</T></Tappable></View>;
}
/** The three-colour strip of a theme. */
export function ThemeStrip({ colours, height }: { colours: readonly [string, string, string]; height: number }) { return <View style={{ height, alignSelf: 'stretch' }}><Gradient angle={135} stops={[[colours[0], 0], [colours[1], 0.5], [colours[2], 1]]} /></View>; }
export function ThemeChoice({ colours, name, fits, on, onPress }: { colours: readonly [string, string, string]; name: string; fits: string; on: boolean; onPress: () => void }) {
  const { c } = useLook();
  return <Tappable role="radio" aria-checked={on} onPress={onPress} style={{ width: 122, borderRadius: 18, borderWidth: 1, borderColor: on ? c.main : c.line, backgroundColor: c.soft4, overflow: 'hidden', justifyContent: 'center' }}><ThemeStrip colours={colours} height={54} /><View style={{ paddingVertical: 8, paddingHorizontal: 10 }}><T size={12} weight={700}>{name}</T><T size={10.5} weight={500} color={c.muted}>{fits}</T></View></Tappable>;
}
/** A palette as one round button: main action on one half, accent on the other. */
export function PaletteChoice({ main, accent, label, on, onPress }: { main: string; accent: string; label: string; on: boolean; onPress: () => void }) {
  const { c } = useLook(), web = Platform.OS === 'web', halves = [[main, 0.5], [accent, 0.5]] as const;
  return <Tap reach={tall(5.5, 5.5)} border={3} accessibilityRole="radio" aria-checked={on} accessibilityLabel={label} onPress={onPress} style={[{ width: 34, height: 34, borderRadius: 17, borderWidth: on || web ? 3 : 0, borderColor: on ? c.white : 'transparent', boxShadow: `0 0 0 1px ${c.line}` }, web ? { backgroundImage: cssGradient(135, halves) } as ViewStyle : { overflow: 'hidden' }]}>{!web && <Gradient angle={135} stops={halves} />}</Tap>;
}
/** The quiet underlined way out ("I'll add this later", V6-R-14). */
export function LaterLink({ title, onPress, top: above = 34, wide = false }: { /** As wide as what it stands in. */ wide?: boolean; title: string; onPress: () => void; top?: number }) { const { c } = useLook(), tight = useTight(), top = tight && above === 34 ? 12 : above; return <Tap reach={tall(6)} onPress={onPress} style={{ alignSelf: wide ? 'stretch' : 'center', marginTop: top, marginBottom: 6, padding: 8 }}><T size={12} color={c.muted} style={{ textDecorationLine: 'underline', textAlign: 'center' }}>{title}</T></Tap>; }
/** The large round microphone. */
export function RoundButton({ icon, label, onPress, size = 78, iconSize = 30, disabled = false, plain = false }: { /** V6.4's buttons that open the sheet: the sign is not bold. */ plain?: boolean; icon: string; label: string; onPress: () => void; size?: number; iconSize?: number; disabled?: boolean }) { const { c } = useLook(); return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={{ alignSelf: 'center', width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.main, opacity: disabled ? 0.4 : 1 }}><T size={iconSize} weight={plain ? 400 : 800} color={plain ? c.onMain : c.onAccent}>{icon}</T></Pressable>; }

// ---------- progress ----------
/** share: 0 to 1. */
export function ProgressBar({ share, label, top = 10 }: { share: number; label: string; top?: number }) { const { c } = useLook(), pct = Math.round(Math.min(1, Math.max(0, share)) * 100); return <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: c.bar, marginVertical: top }}><View style={{ width: `${pct}%`, height: 6, borderRadius: 6, backgroundColor: c.main }} /></View>; }
/** The clock ring of a running class. share: how much has passed, 0 to 1. */
export function TimeRing({ share, value, unit, label }: { share: number; value: string; unit: string; label: string }) {
  const { c } = useLook(), r = 37.5, round = 2 * Math.PI * r, part = Math.min(1, Math.max(0, share)) * round;
  return <View accessible accessibilityLabel={label} style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}><Svg width={84} height={84} style={{ position: 'absolute' }}><Circle cx={42} cy={42} r={33} fill={c.ringHole} /><Circle cx={42} cy={42} r={r} fill="none" stroke={c.ringTrack} strokeWidth={9} /><Circle cx={42} cy={42} r={r} fill="none" stroke={c.main} strokeWidth={9} strokeDasharray={`${part} ${round}`} transform="rotate(-90 42 42)" /></Svg>
    <T size={15} weight={800} line={1.1} style={{ textAlign: 'center' }}>{value}</T><T size={15} weight={800} line={1.1} style={{ textAlign: 'center' }}>{unit}</T></View>;
}
/** The teaching week, Monday first: taught, still to come, or no class. */
export function WeekDots({ days, label }: { days: readonly { letter: string; state: 'done' | 'planned' | 'free' }[]; label: string }) { const { c } = useLook(); return <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>{days.map((d, i) => <View key={i} style={{ flex: 1, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: d.state === 'done' ? c.accent : c.chip, borderWidth: d.state === 'planned' ? 1 : 0, borderStyle: 'dashed', borderColor: c.main }}><T size={11} weight={d.state === 'done' ? 800 : 400} color={d.state === 'done' ? c.onAccent : d.state === 'planned' ? c.main : c.muted}>{d.letter}</T></View>)}</View>; }

/** "Your teaching rhythm" on Today and after feedback is sent: from the second week in a row, and never a word about a missed week (V6-R-18). */
export function RhythmCard({ weeks, done, planned, days, top }: { weeks: number; done: number; planned: number; /** Monday first. */ days: readonly ('done' | 'planned' | 'free')[]; top?: number }) {
  const { t, lib, coach } = useLook(); if (weeks < 2) return null;
  const week = t('common.done-of-planned-this-week', { done, planned });
  return <Card top={top}><Between><View style={{ flexShrink: 1 }}><Label>{t('common.your-teaching-rhythm')}</Label><Title>{`🔥 ${lib.toneText('rhythm.title', { name: coach.name, weeks })}`}</Title></View>{planned > 0 && <Chip on title={week} />}</Between>
    <WeekDots label={planned > 0 ? week : t('common.your-teaching-rhythm')} days={days.map((state, i) => ({ letter: [...t('shell.week-letters')][i], state }))} /></Card>;
}

// ---------- messages ----------
/** A coloured note in the page: something to know (warn) or something done (good). */
export function Banner({ children, tone = 'warn', top = 8, bottom = 8 }: React.PropsWithChildren<{ tone?: 'warn' | 'good' | 'paper'; top?: number; bottom?: number }>) { const { c } = useLook(), tight = useTight(), ink = tone === 'paper' ? c.paperInk : tone === 'good' ? c.good : c.warn; return <View accessibilityLiveRegion="polite" style={{ marginTop: tight && top === 11 ? 8 : top, marginBottom: bottom, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: tone === 'paper' ? c.paperLabel : ink, backgroundColor: tone === 'paper' ? c.white : tone === 'good' ? c.goodBanner : c.warnSoft }}><T size={12.5} weight={600} color={ink}>{children}</T></View>; }
/** Nothing here yet, or something went wrong: a sign, what it means, and one thing to do. */
export function MessageCard({ icon, title, message, action, onPress, top = 11, alert = false }: { icon: string; title: string; message: string; action?: string; onPress?: () => void; top?: number; alert?: boolean }) {
  return <Card top={top} padding={26}><View accessibilityRole={alert ? 'alert' : undefined} style={{ alignItems: 'center' }}><T size={34} aria-hidden style={{ textAlign: 'center' }}>{icon}</T><Title center style={{ marginTop: 6 }}>{title}</Title><Quiet center style={{ marginTop: 6, marginBottom: 12 }}>{message}</Quiet>{!!action && !!onPress && <Btn kind="main" wide={false} title={action} onPress={onPress} style={{ alignSelf: 'center' }} />}</View></Card>;
}

// ---------- the parent page and shared cards ----------
export function Paper({ children, top = 10, padding, style }: Kids & { top?: number; padding?: number }) { const { c } = useLook(); return <View style={[{ marginTop: top, borderRadius: 20, overflow: 'hidden', backgroundColor: c.paper, padding }, style]}>{children}</View>; }
export function BrowserBar({ address }: { address: string }) { const { c } = useLook(); return <View style={[row, { gap: 8, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: c.browser }]}><View aria-hidden style={[row, { width: 34, gap: 4 }]}>{[c.dot, c.warn, c.good].map(k => <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: k }} />)}</View><View style={{ flex: 1, borderRadius: 10, paddingVertical: 5, paddingHorizontal: 10, backgroundColor: c.browserField }}><T size={11} color={c.muted} numberOfLines={1}>{address}</T></View></View>; }
/** On a narrow phone: room for the longest word of a headline. */
const COLUMN = 180;
/** The painted top of the parent page. */
export function PageTop({ tag, title, sub, action, onPress, level = 2, minHeight = 236, titleSize = 25, padding = [22, 16] }: { tag: string; title: string; sub?: string; action?: string; onPress?: () => void; /** 1 where it names the screen: the parent page. */ level?: 1 | 2; minHeight?: number; titleSize?: number; padding?: readonly [number, number] }) {
  const { c } = useLook(), big = useBigText(), who = useCharacter(), [{ w, h }, setBox] = React.useState({ w: 0, h: minHeight }), words = action && <T size={12.5} weight={600} color={c.paperInk}>{action}</T>;
  const pill: ViewStyle = { alignSelf: 'flex-start', marginTop: sub ? 3 : 8, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white };
  // On a narrow phone the words end where the character's hair begins, and the picture keeps its height when they need one line more (QA-DEF-14011). Where no such column is left, as on the parent's
  // page, the picture is drawn smaller and leaves one (P284). At V6's own width everything stands as V6 draws it: 210 points, over the picture's faded side.
  const file = who?.files[who.files.length - 1], free = w ? Math.floor(w - padding[1] - (file ? 0.85 * minHeight * file.width / file.height : 96)) : 210, narrow = useWindowDimensions().width < 372, beside = narrow && free >= 150 && free < 210, less = narrow && !!file && w > 0 && free < 150, room = beside ? free : less ? Math.min(COLUMN, w - padding[1] - 60) : 210;
  const share = beside ? Math.min(1, minHeight / h) : less ? Math.min(1, (w - padding[1] - room) / (0.85 * h * file.width / file.height)) : 1;
  return <Panel style={{ minHeight }}><View testID="v6-page-top" onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ minHeight, paddingVertical: padding[0], paddingHorizontal: padding[1] }}><CharacterScene height={h} share={share} edge={share < 1} solid={0.62} />{!who && <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ position: 'absolute', right: 16, bottom: 16 }}><CoachAvatar size={72} /></View>}{/* V6-R-46 */}<View style={Platform.OS === 'web' ? { maxWidth: room, minWidth: 'min-content' } as unknown as ViewStyle : { maxWidth: big ? undefined : room }}><Label color={c.accent}>{tag}</Label><T accessibilityRole="header" aria-level={level} size={titleSize} weight={700} line={1.08} track={-0.02} color={c.white}>{title}</T>
    {!!sub && <T size={12} color={c.white} style={{ marginVertical: 8 }}>{sub}</T>}{!!action && <Tappable reach={tall(5.5)} onPress={onPress} style={pill}>{words}</Tappable>}</View></View></Panel>;
}
/** Three facts next to each other. */
export function Facts({ items, padding = [14, 10] }: { items: readonly { icon: string; value: string; name: string }[]; padding?: readonly [number, number] }) { const { c } = useLook(), room = useRoom('100%'); return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: padding[0], paddingHorizontal: padding[1] }}>{items.map(x => <View key={x.name} style={[{ flex: 1, alignItems: 'center' }, room]}><T size={12.5} color={c.paperInk}>{x.icon}</T><T size={14} weight={700} color={c.paperInk} style={{ textAlign: 'center' }}>{x.value}</T><T size={12.5} color={c.paperInk} style={{ textAlign: 'center' }}>{x.name}</T></View>)}</View>; }
/** How long one tab of the page snapshot stays before the next (02-DESIGN-SPEC.md section 8). */
export const TAB_MS = 3000;
function TabLine({ whole }: { whole: boolean }) {
  const { c } = useLook(), calm = useReducedMotion(), still = calm || whole, grow = React.useRef(new Animated.Value(0)).current;
  const web = Platform.OS === 'web';
  React.useEffect(() => { if (web || still) { grow.setValue(1); return; } grow.setValue(0); const run = Animated.timing(grow, { toValue: 1, duration: TAB_MS, easing: Easing.linear, useNativeDriver: true }); run.start(); return () => run.stop(); }, [still, grow, web]);
  return <Animated.View testID="v6-tab-line" style={[{ position: 'absolute', left: 18, right: 18, bottom: 4, height: 2, borderRadius: 2, backgroundColor: c.accent, transformOrigin: 'left' }, web ? !still && move('fill', TAB_MS, { easing: 'linear', fill: 'forwards' }) : { transform: [{ scaleX: grow }] }]} />;
}
/** The tabs of the page snapshot. The line under the chosen one fills in TAB_MS; the screen moves to the next tab itself, and not with reduced motion. `still`: these tabs do not turn, so the line is simply whole. */
export function PaperTabs<K extends string>({ items, value, onChange, still = false }: { items: readonly { id: K; name: string }[]; value: K; onChange: (id: K) => void; still?: boolean }) { const { c } = useLook(), narrow = useWindowDimensions().width < 372, room = useRoom(); return <View role="group" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: c.white }}>{items.map(x => { const on = x.id === value; return <Tappable key={x.id} reach={tall(4.5, 3)} aria-pressed={on} onPress={() => onChange(x.id)} style={{ flexGrow: 1, flexShrink: 1, flexBasis: narrow ? 'auto' : 0, ...room, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 2, borderRadius: 999, borderWidth: 1, borderColor: on ? c.paperInk : c.paperLine, backgroundColor: on ? c.paperInk : c.white }}><T size={12.5} weight={700} color={on ? c.white : c.paperMuted}>{x.name}</T>{on && <TabLine key={x.id} whole={still} />}</Tappable>; })}</View>; }
/** The painted card: visiting card (1.7), group banner (2.4), poster (0.85). */
export function ShareCard({ ratio, children, poster = false }: React.PropsWithChildren<{ ratio: number; poster?: boolean }>) {
  const { c } = useLook(), big = useBigText(), { width } = useWindowDimensions(), [h, setH] = React.useState(0);
  // With very large text the card grows until its words are whole.
  const web = Platform.OS === 'web', cell = (web ? { gridArea: '1 / 1' } : {}) as ViewStyle, shape = web ? { display: 'grid' } as unknown as ViewStyle : big ? { minHeight: (width - 32) / ratio } : { aspectRatio: ratio };
  return <Panel angle={135} style={{ ...shape, borderRadius: 20, borderWidth: 1, borderColor: c.line }}>{web && <View aria-hidden style={{ ...cell, aspectRatio: ratio, margin: -1 }} />}<View onLayout={e => setH(e.nativeEvent.layout.height)} style={{ ...cell, flexGrow: 1, padding: 16, justifyContent: poster ? 'flex-end' : 'flex-start' }}><CharacterScene height={h} share={poster ? 0.78 : 1} opacity={poster ? 0.95 : 1} />{children}</View></Panel>;
}
/** A field that opens a choice instead of being typed in (V6.4: the time). In a browser. */
export const PickBox = React.forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { size?: number }>(function PickBox({ style, size = 14, ...rest }, ref) {
  const { c, scale } = useLook(), family = useFace(), [focus, setFocus] = useState(false); return <TextInput ref={ref} placeholderTextColor={c.placeholder} {...rest} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[style, { borderColor: focus ? c.main : c.line, color: c.ink, fontSize: size * scale, fontFamily: family, cursor: 'pointer' } as never]} />;
});
/** A field drawn lower than a finger needs: around it, `by` points above and below answer for it as well. A browser gives a tap on a field's label to the field, and nothing moves. */
export function FieldReach({ by, grow = false, children }: React.PropsWithChildren<{ by: number; grow?: boolean }>) {
  if (Platform.OS !== 'web') return <View style={grow ? { flex: 1, minWidth: 0 } : undefined}>{children}</View>;
  return <label style={{ display: 'flex', flexDirection: 'column', flex: grow ? 1 : 'none', minWidth: 0, alignSelf: grow ? undefined : 'flex-start', padding: `${by}px 0`, margin: `-${by}px 0` }}>{children}</label>;
}
/** The browser's own list, in the look of the screen, its open list too (V6-R-65). */
export function ListBox({ label, values, value, onChange }: { label: string; values: readonly string[]; value: string; onChange: (v: string) => void }) {
  const { c, scale } = useLook(), family = useFace();
  return <select aria-label={label} value={values.includes(value) ? value : ''} onChange={e => onChange(e.target.value)} style={{ fontFamily: family, fontSize: 14 * scale, lineHeight: 1.4, color: c.ink, backgroundColor: c.list, /* Drawn 36 high, answers in 45: the clear edges above and below belong to the box and are not painted. */ border: '4.5px solid transparent', borderLeftWidth: 0, borderRightWidth: 0, backgroundClip: 'padding-box', boxShadow: `inset 0 0 0 1px ${c.line}`, borderRadius: '10px / 14.5px', padding: '7px 9px', minHeight: 45, margin: '-4.5px 0', width: 'auto', flex: 'none' }}>
    {!values.includes(value) && <option value="" hidden>{value}</option>}{values.map(v => <option key={v} value={v} style={{ color: c.ink, backgroundColor: c.list }}>{v}</option>)}</select>;
}
