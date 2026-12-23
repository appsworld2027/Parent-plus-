// V6-SCR-08 Your coaching page is ready: a snapshot of the coach's draft, made of library wording and their own facts. Nothing here is published.
// V6-ACT-61 (snapshot tabs). Facts that are not known are left out, never filled in.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Avatar } from '../../ui/v6/Avatar';
import { Btn, STATUS_BAR, T, useReducedMotion } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Body, Card, Later, Quiet } from './parts';
import { rowText, dayText } from './text';
import type { PageFacts } from './store';
import { classRows, timeLabel, weekCounts, DAYS, type Sitting } from './week';

export const TAB_MS = 3000;
type Props = { coachName: string; week: Sitting[]; facts: PageFacts; onContinue: () => void; onSkip: () => void; onCard: () => void; onWhatsApp: () => void; onLibrary: () => void };

const slug = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const PICTURE_BASE = Platform.OS === 'web' ? '' : 'https://parent-plus-varcel.vercel.app';
export const pageAddress = (first: string, subject: string) => `${(Platform.OS === 'web' && globalThis.location?.host) || 'parent-plus-varcel.vercel.app'}/coach/${slug(first)}-${slug(subject)}`;

/** The theme's two panel colours, corner to corner. */
const Blend = ({ id, from, to }: { id: string; from: string; to: string }) => <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Svg width="100%" height="100%">
  <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg></View>;
/** V6 draws the avatar on a solid accent circle. */
const Face = ({ id, size, subject, accent }: React.ComponentProps<typeof Avatar>) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: accent }}><Avatar id={id} size={size} subject={subject} accent={accent} /></View>;
function Ink(p: React.ComponentProps<typeof T>) { const { c } = useLook(); return <T color={c.paperInk} {...p} />; }
function PaperChip({ title }: { title: string }) {
  const { c } = useLook();
  return <View style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white, marginTop: 3, marginRight: 4 }}><Ink size={12.5} weight={600}>{title}</Ink></View>;
}
function Row({ head, body, n }: { head: string; body: string; n?: number }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.paperLine }}>
    {n !== undefined && <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}><Ink weight={800}>{n}</Ink></View>}
    <View style={{ flex: 1 }}><Ink weight={700}>{head}</Ink><T size={13} color={c.paperMuted}>{body}</T></View></View>;
}
/** The V6 card's code pattern. A draft page has no link yet, so this is a picture of a code, not one that can be scanned. */
function CodePicture({ label }: { label: string }) {
  const { c: colour } = useLook();
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < 441; i++) {
    const r = Math.floor(i / 21), c = i % 21, finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
    let on: boolean;
    if (finder) { const rr = r % 14 > 6 ? r - 14 : r, cc = c > 13 ? c - 14 : c; on = rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr > 1 && rr < 5 && cc > 1 && cc < 5); } else on = ((r * 7 + c * 13 + r * c) % 5) < 2;
    if (on) cells.push(<Rect key={i} x={c} y={r} width={1} height={1} fill={colour.onAccent} />);
  }
  return <View accessibilityRole="image" accessibilityLabel={label} style={{ width: 96, height: 96, padding: 7, borderRadius: 12, borderWidth: 1, borderColor: colour.paperLine, backgroundColor: colour.white }}><Svg viewBox="0 0 21 21" width={80} height={80}>{cells}</Svg></View>;
}

export function PageReadyScreen({ coachName, week, facts, onContinue, onSkip, onCard, onWhatsApp, onLibrary }: Props) {
  const { lib, c, coach, chosen } = useLook(), { main, accent } = c, subject = coach.home, first = coach.name, gender = coach.gender, still = useReducedMotion();
  const [tab, setTab] = useState(0), [touched, setTouched] = useState(false);
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    bar.setValue(still || touched ? 1 : 0); if (still || touched) return;
    const run = Animated.timing(bar, { toValue: 1, duration: TAB_MS, easing: Easing.linear, useNativeDriver: false }); run.start();
    const next = setTimeout(() => setTab(t => (t + 1) % 4), TAB_MS);
    return () => { clearTimeout(next); run.stop(); };
  }, [tab, touched, still, bar]);
  const avatar = chosen.avatar, picture = lib.character(gender), path = picture ? lib.picture(picture.id, 118, 2) : null, uri = path && `${PICTURE_BASE}${path}`;
  const rows = classRows(week), { classes } = weekCounts(week), headline = lib.themeText('page.headline', { name: first });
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
  const fact = (label: string, value: string) => { const [icon, ...words] = label.split(' '); return <View key={label} style={{ flex: 1, alignItems: 'center' }}>
    <Ink size={11.5}>{icon}</Ink><Ink size={13} weight={700} style={{ textAlign: 'center' }}>{value}</Ink><Ink size={11.5}>{words.join(' ')}</Ink></View>; };
  const title = (text: string) => <Ink size={17} weight={700} track={-0.01} line={1.2} accessibilityRole="header">{text}</Ink>;
  const tabs = ['profprev.about', 'profprev.programme', 'common.batches', 'profprev.faq'] as const;
  const panel = [lib.look.theme.colors.panelFrom, lib.look.theme.colors.panelTo] as const;
  return <View style={{ flex: 1 }}>
    <View style={{ paddingTop: STATUS_BAR + 12, paddingHorizontal: 16, paddingBottom: 4 }}>
      <T accessibilityRole="header" size={23} weight={800} line={1.1} track={-0.02}>{lib.text('profprev.your-coaching-page-is-ready')}</T>
      <T size={12} weight={500} color={c.muted} line={1.1} style={{ marginTop: 3 }}>{lib.text('profprev.this-is-how-parents-will-see-you-it-grows-wi')}</T>
    </View>
    <Body>
      <View style={{ backgroundColor: c.paper, borderRadius: 20, overflow: 'hidden', marginTop: 4, marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: c.browser }}>
          <View style={{ flexDirection: 'row', gap: 4, width: 34 }}>{[c.dot, c.warn, c.good].map(dot => <View key={dot} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />)}</View>
          <View style={{ flex: 1, backgroundColor: c.browserField, borderRadius: 10, paddingVertical: 5, paddingHorizontal: 10 }}><T size={11} color={c.muted} numberOfLines={1}>{pageAddress(first, subject)}</T></View>
        </View>
        <View style={{ minHeight: 140, padding: 16, backgroundColor: panel[1], overflow: 'hidden' }}>
          <Blend id="v6page" from={panel[0]} to={panel[1]} />
          {!!uri && <View style={{ position: 'absolute', right: 0, bottom: 0, width: 117.5, height: 140 }}>
            <Image accessible={false} source={{ uri }} style={{ width: 117.5, height: 140 }} />
            {/* V6 fades the picture's left side into the panel. */}
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 45 }}><Svg width="100%" height="100%"><Defs><LinearGradient id="v6fade" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={panel[1]} stopOpacity={1} /><Stop offset="1" stopColor={panel[1]} stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#v6fade)" /></Svg></View>
          </View>}
          <View style={{ maxWidth: 210 }}>
            <T size={10.5} weight={700} track={0.13} color={accent} style={{ textTransform: 'uppercase' }}>{coach.subjectName}</T>
            <T size={21} weight={700} line={1.08} track={-0.02} color={c.white}>{headline}</T>
            <View style={{ alignSelf: 'flex-start', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white, marginTop: 8 }}><Ink size={12.5} weight={600}>{lib.text('common.enquire-now')}</Ink></View>
          </View>
        </View>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: c.white }}>
          {tabs.map((key, i) => { const on = i === tab; return <Pressable key={key} accessibilityRole="button" accessibilityLabel={lib.text(key)} aria-selected={on} onPress={() => { setTouched(true); setTab(i); }}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 2, borderRadius: 999, borderWidth: 1, borderColor: on ? c.paperInk : c.paperLine, backgroundColor: on ? c.paperInk : c.white }}>
            <T size={12} weight={700} color={on ? c.white : c.paperMuted} numberOfLines={1}>{lib.text(key)}</T>
            {on && <View style={{ position: 'absolute', left: 18, right: 18, bottom: 4, height: 2 }}><Animated.View style={{ height: 2, borderRadius: 2, backgroundColor: accent, width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /></View>}
          </Pressable>; })}
        </View>
        <View testID="v6-page-panel" style={{ height: 196, overflow: 'hidden', paddingTop: 4, paddingHorizontal: 14, paddingBottom: 12 }}>
          {tab === 0 && <>
            {title(lib.text('common.about-the-programme'))}
            <T size={13} color={c.paperMuted} style={{ marginVertical: 5 }}>{lib.themeText('page.about')}</T>
            {known && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{subjectWords('gains').split(' · ').map(g => <PaperChip key={g} title={g} />)}</View>}
            <View style={{ flexDirection: 'row', gap: 6, paddingTop: 12 }}>
              {!!facts.age_group && fact(lib.text('common.age-group'), facts.age_group)}
              {!!facts.area && fact(lib.text('common.studio'), facts.area)}
              {classes > 0 && fact(lib.text('profprev.weekly'), lib.text('profprev.classes-batches', { classes }))}
            </View>
          </>}
          {tab === 1 && (known ? <>
            {title(lib.text('profprev.programme-theme', { theme: subjectWords('theme') }))}
            {[1, 2, 3, 4].map(n => <Row key={n} n={n} head={lib.text('profprev.week', { n })} body={lib.text(`profprev.week-${n}-${subject}` as never)} />)}
            {subject === 'gymnastics' && <T size={13} color={c.paperMuted}>🛡 {subjectWords('safety')}</T>}
          </> : <>{title(lib.text('profprev.programme'))}<T size={13} color={c.paperMuted} style={{ marginTop: 5 }}>{ask}</T></>)}
          {tab === 2 && <>{title(lib.text('common.batches'))}{rows.map(r => <Row key={r.key} head={r.name} body={rowText(lib, r)} />)}</>}
          {tab === 3 && <>{title(lib.text('profprev.questions-parents-ask'))}{answers.map(([q, a]) => <View key={q} style={{ paddingVertical: 7 }}><Ink size={13} weight={700}>{q}</Ink><T size={13} color={c.paperMuted}>{a}</T></View>)}</>}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={lib.text('profprev.digital-visiting-card-scan-qr-code')} onPress={onCard} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, borderColor: c.paperLine, backgroundColor: c.white }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'stretch' }}><Face id={avatar} size={30} subject={subject} accent={accent} /><Ink size={13} weight={700} numberOfLines={1} style={{ flexShrink: 1 }}>{coachName}</Ink></View>
          <CodePicture label={lib.text('common.qr-code')} />
          <Ink size={13} weight={700}>{lib.text('profprev.scan-qr-code')}</Ink>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={lib.text('profprev.whatsapp-profile-link')} onPress={onWhatsApp} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
          <Blend id="v6share" from={panel[0]} to={panel[1]} />
          <View style={{ flex: 1, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.whatsappCard }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Face id={avatar} size={30} subject={subject} accent={accent} />
              <View style={{ flex: 1, minWidth: 0 }}><T size={12.5} weight={700} line={19.6 / 12.5}>{coachName}</T><Quiet size={10.5}>{lib.text('profprev.business-profile')}</Quiet></View>
              <View accessibilityRole="image" accessibilityLabel={lib.text('card.share-on-whatsapp')} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.whatsapp, alignItems: 'center', justifyContent: 'center' }}>
                <Svg viewBox="0 0 24 24" width={20} height={20}><Path fill={c.white} d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.800.9c.3.1.5.2.5.3.1.2.1.7-.1 1.300z" /></Svg>
              </View>
            </View>
            <View style={{ marginTop: 8, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: c.whatsappBubble }}><T size={13} weight={700} line={19.6 / 13}>{lib.text('profprev.one-tap-to-enquire')}</T></View>
          </View>
        </Pressable>
      </View>
      <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Face id={avatar} size={48} subject={subject} accent={accent} />
        <View style={{ flex: 1 }}><T size={17} weight={700} track={-0.01} line={1.2}>{coachName}</T><Quiet>{`${lib.look.theme.name} · ${lib.look.palette.name}`}</Quiet></View>
      </View></Card>
      <Btn title={lib.text('profprev.edit-with-the-full-library')} onPress={onLibrary} />
      <View style={{ height: 10 }} />
      <Btn kind="main" title={lib.text('profprev.looks-good-continue')} onPress={onContinue} style={{ backgroundColor: main }} />
      <Later title={lib.text('profprev.skip-to-today')} onPress={onSkip} />
    </Body>
  </View>;
}
