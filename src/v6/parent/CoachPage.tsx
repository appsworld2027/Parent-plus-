// The one page of a coach (V6-R-68): Your page is ready, Your page, Parent view and the public page all draw it from here, out of the same data.
// It draws and nothing else: counting a visit is PublicPage's, sending is Express interest's (V6-R-69). The coach's bar and menu belong to the shell (V6-R-70).
import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { agesOfClass } from '../../curriculum/lessons';
import { safeFact } from '../../faq';
import { Chip, T, useReducedMotion } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { BrowserBar, Chips, Facts, ListRow, Mark, PageTop, PaperTabs, TAB_MS } from '../../ui/v6/parts';
import { useCourse } from '../classes/lesson';
import { fourWeeks } from '../classes/month';
import { venueOf } from '../identity/facts';
import { gainsOf, tagOf } from '../identity/gains';
import { toParents } from '../shell/called';
import { dayText } from '../week/text';
import { timeLabel } from '../week/week';
import { answerFor, pageRows, place, type ParentPage } from './page';

const TABS = ['profprev.about', 'profprev.programme', 'common.batches', 'profprev.faq'] as const;
type Tab = typeof TABS[number];
const ASKED = ['par_faq.what-are-the-timings', 'par_faq.where-are-the-classes', 'par_faq.what-age-is-it-for', 'par_faq.can-we-try-a-class'] as const;
const PANEL = 196; // V6's height of a tab's text
const ROOM = 200;

function Heading({ children }: { children: string }) { const { c } = useLook(); return <T size={17} weight={700} track={-0.01} line={1.2} color={c.paperInk} accessibilityRole="header">{children}</T>; }
function Words({ children, top = 0 }: { children: string; top?: number }) { const { c } = useLook(); return <T size={13} color={c.paperMuted} style={{ marginTop: top }}>{children}</T>; }

function About({ page }: { page: ParentPage }) {
  const { lib, t, coach, c } = useLook(), age = safeFact(page.page.age_group), area = place(page.page.area), venue = venueOf(page.page.teaching_modes), n = pageRows(page).length;
  const fact = (label: string, value: string) => { const [icon, ...name] = label.split(' '); return { icon, value, name: name.join(' ') }; };
  const facts = [...(age ? [fact(t('common.age-group'), age)] : []), ...(area ? [{ icon: '📍', value: area, name: venue ? t(venue) : '' }] : []),
    ...(n ? [fact(t('profprev.weekly'), t(n === 1 ? 'par_open.one-batch' : 'profprev.classes-batches', { classes: n }))] : [])];
  return <><Heading>{t('common.about-the-programme')}</Heading>
    <T size={13} color={c.paperMuted} style={{ marginVertical: 5 }}>{toParents(coach, v => lib.themeText('page.about', v))}</T>
    <Chips>{gainsOf(coach.subject, t).split(' · ').map(g => <Chip key={g} paper title={g} />)}</Chips>
    {!!facts.length && <View style={{ marginBottom: -12 }}><Facts items={facts} padding={[12, 0]} /></View> /* the space under them is the panel's own; V6 counts it once */}</>;
}
/** The course's own month for the ages on the page, never sample words. */
function Programme({ page }: { page: ParentPage }) {
  const { t } = useLook(), { pack } = useCourse(), month = pack && fourWeeks(pack, { ageBand: agesOfClass({ className: page.page.age_group }) });
  return month ? <><Heading>{t('profprev.programme-theme', { theme: month.title })}</Heading>
    {month.weeks.map((w, i) => <ListRow key={i} paper paddingVertical={8} lead={<Mark tone="paper">{i + 1}</Mark>} title={t('profprev.week', { n: i + 1 })} sub={w.theme} />)}</>
    : <><Heading>{t('profprev.programme')}</Heading><Words top={5}>{t('profprev.coach-will-answer')}</Words></>;
}
function Batches({ page }: { page: ParentPage }) {
  const { lib, t, c } = useLook(), rows = pageRows(page);
  return <><Heading>{t('common.batches')}</Heading>{!rows.length && <Words top={5}>{t('profprev.coach-will-answer')}</Words>}
    {rows.map((r, i) => <View key={i} style={{ paddingVertical: 8 }}><T weight={700} color={c.paperInk}>{r.name}</T><Words>{`${r.days.map(d => dayText(lib, d)).join(' · ')} · ${timeLabel(r.time)}`}</Words></View>)}</>;
}
function Faq({ page }: { page: ParentPage }) {
  const { lib, t, c } = useLook();
  return <><Heading>{t('profprev.questions-parents-ask')}</Heading>{ASKED.map(q => <View key={q} style={{ paddingVertical: 7 }}><T size={13} weight={700} line={19.6 / 13} color={c.paperInk}>{t(q)}</T><Words>{answerFor(t(q), page, lib).text}</Words></View>)}</>;
}
const DRAW: Record<Tab, React.ComponentType<{ page: ParentPage }>> = { 'profprev.about': About, 'profprev.programme': Programme, 'common.batches': Batches, 'profprev.faq': Faq };

/** react-native-web's `scrollEnabled={false}` also stops a finger on everything inside from scrolling what lies around it, so a browser is told by style. */
const web = Platform.OS === 'web', able = (on: boolean) => (web ? {} : { scrollEnabled: on }), scrolling = (on: boolean): ViewStyle => (web ? { overflowY: on ? 'auto' : 'visible', overflowX: on ? 'hidden' : 'visible' } as ViewStyle : {});
type Props = { page: ParentPage;
  /** "panel": bar, picture and tabs stand still and the tab's text scrolls. "all": the whole page scrolls. Both fill the height they are given. */ scrolls: 'panel' | 'all';
  /** The tabs turn by themselves until the first touch (CHG-24); never with reduced motion. */ turning?: boolean;
  /** Stands under the page and does not scroll, unless less than ROOM of the page would be left (very large text, a low window): then it is the page's end. */ foot?: React.ReactNode; /** 1 where the page has no title above it: the public page. */ level?: 1 | 2 };
export function CoachPage({ page, scrolls, turning = false, foot, level = 2 }: Props) {
  const { lib, t, c, coach } = useLook(), calm = useReducedMotion(), [tab, setTab] = useState<Tab>(TABS[0]), [held, setHeld] = useState(false), hold = () => setHeld(true), turns = turning && !held && !calm;
  useEffect(() => { if (!turns) return; const next = setTimeout(() => setTab(now => TABS[(TABS.indexOf(now) + 1) % TABS.length]), TAB_MS); return () => clearTimeout(next); }, [tab, turns]);
  const [all, setAll] = useState(0), [low, setLow] = useState(0), ends = scrolls === 'all' && all > 0 && low > 0 && all - low < ROOM;
  const under = !!foot && <View onLayout={e => setLow(e.nativeEvent.layout.height)}>{foot}</View>;
  const Text = DRAW[tab], inside = { flex: 1, minHeight: 0 } as const, words = <View testID="v6-page-panel" style={{ minHeight: scrolls === 'all' ? PANEL : undefined, paddingTop: 4, paddingHorizontal: 14, paddingBottom: 12 }}><Text page={page} /></View>;
  const top = <>{!page.ref && <BrowserBar address={page.address} />}
    <PageTop level={level} tag={tagOf(coach, t)} title={toParents(coach, n => lib.themeText('page.headline', n))} minHeight={140} titleSize={21} padding={[16, 16]} />
    <PaperTabs still={!turns} items={TABS.map(id => ({ id, name: t(id) }))} value={tab} onChange={id => { hold(); setTab(id); }} /></>;
  const touch = { onPointerDown: hold, onWheel: hold, onFocus: hold } as object;
  return <View {...touch} onLayout={e => setAll(e.nativeEvent.layout.height)} style={{ ...inside, backgroundColor: c.paper }}>
    {scrolls === 'panel' ? <>{top}<ScrollView key={tab} style={inside} showsVerticalScrollIndicator>{words}</ScrollView>{under}</>
      // One of the two scrolls, never both: the page over the foot, or the page with its foot. The foot is not drawn anew when that changes, so a finger or a screen reader on its buttons keeps them.
      : <ScrollView style={[inside, scrolling(ends)]} contentContainerStyle={ends ? undefined : inside} {...able(ends)} showsVerticalScrollIndicator={false}>
        <ScrollView style={[ends ? { flexGrow: 0, flexShrink: 0 } : inside, scrolling(!ends)]} {...able(!ends)} nestedScrollEnabled showsVerticalScrollIndicator={false}>{top}{words}</ScrollView>{under}</ScrollView>}</View>;
}
