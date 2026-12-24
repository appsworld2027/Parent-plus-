// V6-SCR-08 Your coaching page is ready: a snapshot of the coach's draft, made of library wording and their own facts. Nothing here is published.
// V6-ACT-61 (snapshot tabs). Facts that are not known are left out, never filled in.
import { toParents } from '../shell/called';
import React, { useEffect, useState } from 'react';
import { Dimensions, Pressable, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Btn, T, useReducedMotion } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { BrowserBar, Card, Chips, Facts, LaterLink, ListRow, Mark, PageTop, Paper, PaperTabs, Quiet, TAB_MS } from '../../ui/v6/parts';
import { CoachAvatar, Gradient, underLine } from '../../ui/v6/pictures';
import { Chip } from '../../ui/v6/kit';
import { agesOfClass } from '../../curriculum';
import { classNameForGuests } from '../../shared/childNames';
import { useCourse } from '../classes/lesson';
import { CourseHeld, DraftNotice, isDraftSport } from '../classes/DraftNotice';
import { fourWeeks } from '../classes/month';
import { gainsOf } from '../identity/gains';
import { Page } from '../shell/Frame';
import { rowText, dayText } from './text';
import type { PageFacts } from './store';
import { classRows, timeLabel, weekCounts, DAYS, type Sitting } from './week';

type Props = { coachName: string; week: Sitting[]; facts: PageFacts; onContinue: () => void; onSkip: () => void; onCard: () => void; onWhatsApp: () => void; onLibrary: () => void };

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
  // V6 draws the 128-point code at three quarters of its size.
  return <View style={{ width: 96, height: 96 }}><View accessibilityRole="image" accessibilityLabel={label} style={{ width: 128, height: 128, padding: 7, borderRadius: 12, borderWidth: 1, borderColor: colour.paperLine, backgroundColor: colour.white, transform: [{ scale: 0.75 }], transformOrigin: 'top left' }}><View style={{ width: 112, height: 112 }}>{cells}</View></View></View>;
}

const PANEL = 196, PANEL_TOP = 4; // V6's window on the page, and the space above inside it; the space below, 12, is already under the facts (V6 counts it once)
/** V6-FIX-16: the window is as high as the first tab needs on this phone and text size, so the three facts are whole; every tab keeps that height, so nothing below moves when the tabs do. */
function useFit() {
  const { width } = useWindowDimensions(), text = useLook().lib.look.textScale, key = `${width}-${text}`, [about, setAbout] = useState<Record<string, number>>({});
  // A window that becomes narrow is measured before this screen is drawn again, so the width is asked for here, not remembered (QA-DEF-13534).
  return { panel: Math.max(PANEL, Math.ceil(about[key] ?? 0) + PANEL_TOP), seen: (h: number) => { const at = `${Dimensions.get('window').width}-${text}`; setAbout(now => now[at] === h ? now : { ...now, [at]: h }); } };
}
const SIGN = 30, GAP = 8; // the picture before the name and the sign after it, and the space between them
/** The top of the WhatsApp card. The name stands beside the picture, as in V6, while its longest word ends before the sign; a longer one stands under the picture, whole (V6 runs it under the sign). */
function WhatsAppTop({ name, sign }: { name: string; sign: React.ReactNode }) {
  const { lib } = useLook(), [row, setRow] = useState(0), [word, setWord] = useState(0), place = row - 2 * (SIGN + GAP), beside = !row || word <= place + GAP;
  const words = (text: string) => <T size={12.5} weight={700} line={19.6 / 12.5} style={beside && row && word > place ? { marginRight: -GAP } : undefined}>{text}</T>;
  return <View onLayout={e => setRow(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: beside ? 'nowrap' : 'wrap', justifyContent: 'space-between', gap: GAP, alignItems: 'center' }}>
    {/* Each word of the name on a line of its own, never seen or read: as wide as the longest one. */}
    <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" onLayout={e => setWord(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, top: 0, opacity: 0 }}>{name.split(/\s+/).map((w, i) => <T key={i} size={12.5} weight={700}>{w}</T>)}</View>
    <CoachAvatar size={SIGN} />
    <View style={beside ? { flex: 1, minWidth: 0 } : { order: 1, width: '100%' } as ViewStyle}>{words(name)}<Quiet size={10.5}>{lib.text('profprev.business-profile')}</Quiet></View>
    {sign}
  </View>;
}
export function PageReadyScreen({ coachName, week, facts, onContinue, onSkip, onCard, onWhatsApp, onLibrary }: Props) {
  // The words of a subject only for a coach who teaches it: an Other subject borrows the nearest colours, never its promises (V6-R-10).
  const { lib, c, coach } = useLook(), subject = coach.subject, still = useReducedMotion(), fit = useFit();
  const [tab, setTab] = useState<'0' | '1' | '2' | '3'>('0'), [touched, setTouched] = useState(false);
  useEffect(() => {
    if (still || touched) return;
    const next = setTimeout(() => setTab(t => String((Number(t) + 1) % 4) as typeof t), TAB_MS);
    return () => clearTimeout(next);
  }, [tab, touched, still]);
  // The programme is the course's own month for the ages on the page, never sample words.
  const { pack } = useCourse(), month = pack && fourWeeks(pack, { ageBand: agesOfClass({ className: facts.age_group }) });
  const rows = classRows(week), { classes } = weekCounts(week), headline = toParents(coach, n => lib.themeText('page.headline', n));
  const known = ['drawing', 'phonetics', 'gymnastics', 'football'].includes(subject);
  const subjectWords = <K extends string>(key: K) => lib.text(`profprev.${key}-${subject}` as never);
  const days = DAYS.filter(d => week.some(s => s.day === d)).map(d => dayText(lib, d)).join(', ');
  const times = [...new Set(week.map(s => s.start))].sort().map(timeLabel).join(', ');
  const ask = lib.text('profprev.coach-will-answer');
  const answers = [
    [lib.text('par_faq.what-are-the-timings'), week.length ? lib.text('profprev.classes-run', { days, times }) : ask],
    [lib.text('par_faq.where-are-the-classes'), facts.area ? lib.text('profprev.classes-are-at', { area: facts.area }) : ask],
    [lib.text('par_faq.what-age-is-it-for'), facts.age_group ? lib.text('profprev.planned-for-ages', { age: facts.age_group }) : ask],
    [lib.text('par_faq.can-we-try-a-class'), ask],
  ];
  const fact = (label: string, value: string) => { const [icon, ...words] = label.split(' '); return { icon, value, name: words.join(' ') }; };
  const facts3 = [
    ...(facts.age_group ? [fact(lib.text('common.age-group'), facts.age_group)] : []),
    ...(facts.area ? [{ icon: '📍', value: facts.area, name: '' }] : []),
    ...(classes > 0 ? [fact(lib.text('profprev.weekly'), lib.text(classes === 1 ? 'par_open.one-batch' : 'profprev.classes-batches', { classes }))] : []),
  ];
  const panel = [[c.panelFrom, 0], [c.panelTo, 1]] as const;
  const title = (text: string) => <Ink size={17} weight={700} track={-0.01} line={1.2} accessibilityRole="header">{text}</Ink>;
  const tabs = (['profprev.about', 'profprev.programme', 'common.batches', 'profprev.faq'] as const).map((key, i) => ({ id: String(i) as typeof tab, name: lib.text(key) }));
  return <Page title={lib.text('profprev.your-coaching-page-is-ready')} sub={lib.text('profprev.this-is-how-parents-will-see-you-it-grows-wi')} back={false}>
      <Paper top={4} style={{ marginBottom: 14 }}>
        <BrowserBar address={pageAddress()} />
        <PageTop tag={coach.subjectName} title={headline} action={lib.text('common.enquire-now')} minHeight={140} titleSize={21} padding={[16, 16]} />
        <PaperTabs items={tabs} value={tab} onChange={id => { setTouched(true); setTab(id); }} />
        <View testID="v6-page-panel" style={{ height: fit.panel, overflow: 'hidden', paddingTop: 4, paddingHorizontal: 14, paddingBottom: 12 }}>
          {tab === '0' && <View onLayout={e => fit.seen(e.nativeEvent.layout.height)}>
            {title(lib.text('common.about-the-programme'))}
            <T size={13} color={c.paperMuted} style={{ marginVertical: 5 }}>{lib.themeText('page.about')}</T>
            <Chips>{gainsOf(subject, lib.text).split(' · ').map(g => <Chip key={g} paper title={g} />)}</Chips>
            <Facts items={facts3} padding={[12, 0]} />
          </View>}
          {tab === '1' && (month ? <>
            {title(lib.text('profprev.programme-theme', { theme: month.title }))}
            {month.weeks.map((w, i) => <ListRow key={i} paper paddingVertical={8} lead={<Mark tone="paper">{i + 1}</Mark>} title={lib.text('profprev.week', { n: i + 1 })} sub={w.theme} />)}
          </> : <>{title(lib.text('profprev.programme'))}<T size={13} color={c.paperMuted} style={{ marginTop: 5 }}>{ask}</T></>)}
          {tab === '2' && <>{title(lib.text('common.batches'))}{rows.map(r => <View key={r.key} style={{ paddingVertical: 8 }}><Ink weight={700}>{classNameForGuests(r.name, [])}</Ink><T size={13} color={c.paperMuted}>{rowText(lib, r)}</T></View>)}</>}
          {tab === '3' && <>{title(lib.text('profprev.questions-parents-ask'))}{answers.map(([q, a]) => <View key={q} style={{ paddingVertical: 7 }}><Ink size={13} weight={700} line={19.6 / 13}>{q}</Ink><T size={13} color={c.paperMuted}>{a}</T></View>)}</>}
        </View>
      </Paper>
      {isDraftSport(pack) && <View style={{ marginBottom: 6 }}><DraftNotice pack={pack} top={0} /></View>}
      <CourseHeld course={subject} />

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={lib.text('profprev.digital-visiting-card-scan-qr-code')} onPress={onCard} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'stretch' }}><CoachAvatar size={30} /><Ink size={13} weight={700} style={{ flexShrink: 1 }}>{coachName}</Ink></View>
          <CodePicture label={lib.text('common.qr-code')} />
          <Ink size={13} weight={700}>{lib.text('profprev.scan-qr-code')}</Ink>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={lib.text('profprev.whatsapp-profile-link')} onPress={onWhatsApp} style={[{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }, underLine(160, panel)]}>
          <Gradient under angle={160} stops={panel} />
          <View style={{ flex: 1, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.whatsappCard }}>
            <WhatsAppTop name={coachName} sign={
              <View accessibilityRole="image" accessibilityLabel={lib.text('card.share-on-whatsapp')} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.whatsapp, alignItems: 'center', justifyContent: 'center' }}>
                <Svg viewBox="0 0 24 24" width={20} height={20}><Path fill={c.white} d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.800.9c.3.1.5.2.5.3.1.2.1.7-.1 1.300z" /></Svg>
              </View>} />
            <View style={{ marginTop: 8, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: c.whatsappBubble }}><T size={13} weight={700} line={19.6 / 13}>{lib.text('profprev.one-tap-to-enquire')}</T></View>
          </View>
        </Pressable>
      </View>
<Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <CoachAvatar size={48} />
        <View style={{ flex: 1 }}><T size={17} weight={700} track={-0.01} line={1.2}>{coachName}</T><Quiet>{`${lib.look.theme.name} · ${lib.look.palette.name}`}</Quiet></View>
      </View></Card>
      <Btn title={lib.text('profprev.edit-with-the-full-library')} onPress={onLibrary} style={{ marginTop: 11 }} />
      <Btn kind="main" title={lib.text('profprev.looks-good-continue')} onPress={onContinue} style={{ marginTop: 10 }} />
      <LaterLink title={lib.text('profprev.skip-to-today')} onPress={onSkip} />
  </Page>;
}
