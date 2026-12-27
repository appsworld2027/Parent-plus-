// V6-SCR-08 Your page is ready (V6.5 CHG-23, 24): how parents will see the coach, in the one page every place draws (V6-R-68), then the two cards and both buttons, always in sight. Nothing here is published.
import React, { useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, ScrollView, View, type Text as NativeText, type ViewStyle } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import { FixedContext, MainAction, type Box } from '../../ui/v6/dock';
import { Btn, HeadButton, T, useBigText } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { named } from '../../ui/v6/named';
import { Quiet } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { courseHeld, type PackCode } from '../../curriculum/lessons';
import { useCourse } from '../classes/lesson';
import { CourseHeld, DraftNotice, isDraftSport } from '../classes/DraftNotice';
import { HelpWindow } from '../help/HelpWindow';
import { CoachPage } from '../parent/CoachPage';
import type { ParentPage } from '../parent/page';
import { Page } from '../shell/Frame';

type Props = { coachName: string; page: ParentPage; /** The page's real QR code, once parents can open it (QA-DEF-13449). */ code?: string | null; onBack: () => void; /** Make it yours. */ onEdit: () => void; /** Today. */ onDone: () => void; onCard: () => void; onWhatsApp: () => void };

/** A draft has no page name yet, so only the part of the address every page shares is shown; `/c/` is the one the app serves. */
export const pageAddress = () => `${globalThis.location?.host || 'parent-plus-varcel.vercel.app'}/c/…`;

function Ink(p: React.ComponentProps<typeof T>) { const { c } = useLook(); return <T color={c.paperInk} {...p} />; }
/** The V6 card's code pattern. A draft page has no link yet, so this is a picture of a code, not one that can be scanned. */
const CELL = 112 / 21;
function CodePicture({ label }: { label: string }) {
  const { c: colour } = useLook();
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < 441; i++) {
    const r = Math.floor(i / 21), c = i % 21, finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
    let on: boolean;
    if (finder) { const rr = r % 14 > 6 ? r - 14 : r, cc = c > 13 ? c - 14 : c; on = rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr > 1 && rr < 5 && cc > 1 && cc < 5); } else on = ((r * 7 + c * 13 + r * c) % 5) < 2;
    if (on) cells.push(<View key={i} style={{ position: 'absolute', left: c * CELL, top: r * CELL, width: CELL, height: CELL, backgroundColor: colour.qr }} />);
  }
  // Drawn at 0.58 of its 128 points.
  return <View style={{ width: 74, height: 74 }}><View accessibilityRole="image" accessibilityLabel={label} style={{ width: 128, height: 128, padding: 7, borderRadius: 12, borderWidth: 1, borderColor: colour.paperLine, backgroundColor: colour.white, transform: [{ scale: 0.58 }], transformOrigin: 'top left' }}><View style={{ width: 112, height: 112 }}>{cells}</View></View></View>;
}

/** V6.5 draws the 128-point code at 0.58 of its size. */
function Code({ svg }: { svg: string }) { const { c, lib } = useLook(); return <View testID="v6-code" accessible accessibilityRole="image" accessibilityLabel={lib.text('qr.label')} style={{ width: 74, height: 74, padding: 4, borderRadius: 7, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white }}><SvgXml xml={svg} width={64} height={64} /></View>; }
/** The page takes the free space of the screen, so that the cards and buttons stay in sight, and scrolls inside itself. On a small phone (`min`) it is less than the page needs (`least`): then the page and its `note` scroll together in there (QA-DEF-15010), and the note stands first, so that it is seen as the screen opens (founder, 16 Dec). */
function Preview({ min, least, note, children }: React.PropsWithChildren<{ min: number; least: number; note?: React.ReactNode }>) {
  const [noteHigh, setNoteHigh] = useState(0), below = note ? noteHigh : 0;
  const fixed = useContext(FixedContext), box = useRef<Box>(null), high = useSyncExternalStore(fixed?.subscribe ?? (() => () => undefined), () => fixed?.high ?? min, () => min);
  useLayoutEffect(() => { if (!fixed) return; fixed.list = { box, inner: box, min, fill: true }; fixed.look(); return () => { fixed.list = null; fixed.look(); }; }, [fixed, min]);
  const first = high < least + below - 0.5, said = !!note && <View onLayout={e => setNoteHigh(e.nativeEvent.layout.height)} style={first ? { paddingBottom: 10 } : { paddingTop: 10 }}>{note}</View>;
  return <View ref={box} testID="v6-preview" style={{ height: high }}><ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
    {first && said}<View style={{ height: Math.max(least, high - below) }}>{children}</View>{!first && said}</ScrollView></View>;
}
/** The two cards at V6.5's smaller size: a name that has no room ends in "…", whole for a screen reader. */
const NAME = 12;
const HALF: ViewStyle = { flex: 1, minWidth: 0, aspectRatio: 1.16, minHeight: 148 /* "Scan QR code" is whole at 320 wide too, where V6.5 cuts it (ruling Y1) */, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 5, overflow: 'hidden' };
/** The phone's own text is so large that the two cards stand below each other and grow with their words, and the preview needs more room (QA-DEF-15005). A phone says it; a browser shows it in the size of the words. */
const LARGE: ViewStyle = { ...HALF, flexGrow: 1, flexShrink: 0, flexBasis: '100%', aspectRatio: undefined, overflow: 'visible' };
function useLarge() {
  const said = useBigText(), el = useRef<React.ComponentRef<typeof NativeText>>(null), [seen, setSeen] = useState(false);
  const see = () => { const e = Platform.OS === 'web' ? el.current as unknown as HTMLElement | null : null; if (e) setSeen(parseFloat(getComputedStyle(e).fontSize) > NAME * 1.25); };
  useLayoutEffect(see); return { large: said || seen, el, see };
}
export function PageReadyScreen({ coachName, page, code, onBack, onEdit, onDone, onCard, onWhatsApp }: Props) {
  const { lib, c, coach } = useLook(), { pack } = useCourse(), [help, setHelp] = useState(false), { large, el, see } = useLarge(), card = large ? LARGE : HALF, lines = large ? undefined : 1, noted = isDraftSport(pack) || courseHeld(coach.subject as PackCode);
  return <Page title={lib.text('profprev.your-coaching-page-is-ready')} sub={lib.text('profprev.this-is-how-parents-will-see-you-it-grows-wi')} onBack={onBack} right={<><HeadButton title={lib.text('help.help')} onPress={() => setHelp(true)} /><HeadButton title={lib.text('personalise.skip')} label={lib.text('personalise.skip-to-today')} onPress={onDone} /></>}>
      <View style={{ marginTop: 4, marginBottom: noted ? 6 : 10 }}><Preview min={large ? 620 : 240} least={large ? 620 : 290} note={noted && <>{isDraftSport(pack) && <DraftNotice pack={pack} top={0} />}<CourseHeld course={coach.subject} /></>}><View style={{ flex: 1, borderRadius: 20, overflow: 'hidden' /* the page brings its own paper */ }}><CoachPage page={page} scrolls="panel" turning /></View></Preview></View>

      <View style={{ flexDirection: 'row', flexWrap: large ? 'wrap' : 'nowrap', gap: 10, marginBottom: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={named(coachName, lib.text('profprev.scan-qr-code'), lib.text('profprev.digital-visiting-card-scan-qr-code'))} onPress={onCard} style={[card, { borderColor: c.paperLine, backgroundColor: c.white }]}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'stretch' }}><CoachAvatar size={28} /><Ink ref={el} onLayout={see} size={NAME} weight={700} numberOfLines={lines} style={{ flexShrink: 1 }}>{coachName}</Ink></View>
          {code ? <Code svg={code} /> : <CodePicture label={lib.text('common.qr-code')} />}
          <Ink size={12} weight={700} numberOfLines={lines}>{lib.text('profprev.scan-qr-code')}</Ink>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={named(coachName, lib.text('profprev.business-profile'), lib.text('profprev.one-tap-to-enquire'), lib.text('profprev.whatsapp-profile-link'))} onPress={onWhatsApp} style={[card, { borderColor: c.line, backgroundColor: c.whatsappCard }]}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'stretch' }}><CoachAvatar size={28} />
            <View style={{ flex: 1, minWidth: 0 }}><T size={12} weight={700} numberOfLines={lines}>{coachName}</T><Quiet size={10.5}>{lib.text('profprev.business-profile')}</Quiet></View>
            <View accessibilityRole="image" accessibilityLabel={lib.text('card.share-on-whatsapp')} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.whatsapp, alignItems: 'center', justifyContent: 'center' }}>
              <Svg viewBox="0 0 24 24" width={17} height={17}><Path fill={c.white} d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.800.9c.3.1.5.2.5.3.1.2.1.7-.1 1.300z" /></Svg>
            </View></View>
          <View style={{ flex: large ? undefined : 1, alignSelf: 'stretch', justifyContent: 'center', marginTop: 5 /* and the card's own 5 */, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: c.whatsappBubble }}><T size={16} weight={700} line={1.25}>{lib.text('profprev.one-tap-to-enquire')}</T></View>
        </Pressable>
      </View>
      <MainAction><Btn title={lib.text('profprev.edit-my-look')} onPress={onEdit} /><Btn kind="main" title={lib.text('profprev.looks-good')} onPress={onDone} /></MainAction>
      <HelpWindow visible={help} onClose={() => setHelp(false)} />
  </Page>;
}
