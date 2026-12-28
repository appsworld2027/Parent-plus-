// One page with every shared V6 part, for people and for testing/v6/parts.spec.ts. Open the app with ?v6parts (never in a production build, see App.tsx).
// The people, classes and numbers are the prototype's own fictional ones. ?only=<part> shows one part; subject, theme, palette, size, font, gender and avatar choose the look.
import '../../library/late'; // its words, before anything that shows them
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LOOK, PICTURES, type CoachLook } from '../../library';
import { BottomBar, TopBar, type BarTab } from './bars';
import { Btn, Chip, FieldBox, Logo, STATUS_BAR, Stage, Steps, T, TitleBar } from './kit';
import { LookPreview, TextSize, useLook, type LookCoach } from './look';
import * as P from './parts';
import { CharacterRing, CoachAvatar } from './pictures';
import { Card as ToastCard } from './Toast';
import { Ask } from './Sheet';
import { Confetti, EmptyCard, ErrorCard, Loading, OfflineBanner } from './states';

const none = () => undefined;
const DAY = new Date('2026-12-21T09:00:00Z');
const COACH: Record<string, { name: string; subjectName: string; gender: string }> = { drawing: { name: 'Ananya', subjectName: 'Drawing', gender: 'F' }, phonetics: { name: 'Neha', subjectName: 'Phonetics', gender: 'F' }, gymnastics: { name: 'Arjun', subjectName: 'Gymnastics', gender: 'M' }, football: { name: 'Rahul', subjectName: 'Football', gender: 'M' } };
const WEEK: Record<string, [string, string]> = { drawing: ['Creativity awaits', '4 weeks · Fun themes · Gradual skills'], phonetics: ['Sound adventures awaits', '4 weeks · Sounds · Words · Confidence'], gymnastics: ['Movement awaits', '4 weeks · Strength · Balance · Flexibility'], football: ['Your 4-Week Coaching Roadmap', 'A ready plan to build skills progressively'] };
const DAYS = (['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const).map((name, i) => ({ id: name, name, date: String(21 + i), busy: [0, 2, 4].includes(i), label: `${name}${21 + i}` }));

function HeroToday() {
  const { coach, t } = useLook();
  return <P.Hero minHeight={238} top={0} padding={[16, 14]} maxWidth={null}><P.Between style={{ marginBottom: 12, gap: 8 }}><T size={14} weight={600}>Hi <T size={20} weight={800}>{coach.name}</T> 👋</T><P.Tick>Your classes are ready</P.Tick></P.Between>
    <P.HeroMain onPersonalize={none} onPage={none}
      items={[{ icon: 'week', title: t('common.your-week'), onPress: none }, { icon: 'mic', title: t('today.record-feedback'), onPress: none }, { icon: 'bulb', title: t('today.explore-class-activities'), onPress: none }, { icon: 'spark', title: t('common.try-this-today'), onPress: none }]} /></P.Hero>;
}
const Road = ({ top = 0 }: { top?: number }) => { const { coach } = useLook(), [title, sub] = WEEK[coach.home]; return <P.RoadmapBand course={coach.home} top={top} title={title} sub={sub} action="Explore →" onPress={none} />; };
const PageHead = () => { const { coach } = useLook(); return <P.PageTop tag="Drawing & Art" title="Little strokes, big imagination." minHeight={140} titleSize={21} padding={[16, 16]} key={coach.home} />; };
const AvatarRow = () => { const { chosen } = useLook(); return <View style={{ flexDirection: 'row', gap: 4, paddingTop: 2, paddingHorizontal: 11 }}>{LOOK.avatars.map(a => <P.NamedChoice key={a.id} on={a.id === chosen.avatar} name={a.name} onPress={none} picture={<CoachAvatar id={a.id} size={60} soft />} />)}</View>; };
const Themes = () => { const { coach, lib } = useLook(); return <View style={{ flexDirection: 'row', gap: 10, paddingTop: 2, paddingBottom: 8 }}>{LOOK.themes.filter(x => x.subject === coach.home).map(x => <P.ThemeChoice key={x.id} name={x.name} fits={x.fits} on={x.id === lib.look.theme.id} colours={[x.colors.panelFrom, x.colors.panelTo, x.colors.activityFrom]} onPress={none} />)}</View>; };
const Palettes = () => { const { coach, lib } = useLook(); return <View style={{ flexDirection: 'row', gap: 12 }}>{LOOK.palettes.filter(x => x.subject === coach.home).map(x => <P.PaletteChoice key={x.id} main={x.main} accent={x.accent} label={x.name} on={x.id === lib.look.palette.id} onPress={none} />)}</View>; };
export const PARTS: Record<string, React.ComponentType> = {
  topbar: () => <View style={{ marginTop: -STATUS_BAR }}><TopBar now={DAY} timeZone="Asia/Kolkata" waiting onBell={none} onMenu={none} /></View>,
  bottombar: () => { const [tab, set] = useState<BarTab>('today'); return <BottomBar tab={tab} onTab={set} />; },
  title: () => <View style={{ marginTop: -STATUS_BAR }}><TitleBar title="Beginners" sub="Mon · 4 – 5 PM" onBack={none} /></View>,
  hero: HeroToday,
  heroTitle: () => <P.Hero minHeight={190} top={0} over={<T size={14} weight={600}>Welcome back, Ananya 👋</T>} title={'Good to\n'} accentTitle="see you again." />,
  band: () => <P.NextClassBand top={0} title="Next class" timer="in 2 h 10 m 00 s" time="Mon, 4 – 5 PM" theme="Theme: Shapes to characters" sub="6 students · course confirmed" opens="open plan" onPress={none} />,
  roadmap: () => <Road />,
  add: () => <P.AddButtons top={0} items={[{ icon: 'addStudent', title: 'Add Students', onPress: none }, { icon: 'group', title: 'Add a Batch', onPress: none }]} />,
  doors: () => <P.Doors top={0} items={[{ icon: 'week', title: 'Schedule', sub: 'Your class calendar', onPress: none }, { icon: 'bulb', title: 'Ideas', sub: 'Activities & inspiration', onPress: none }, { icon: 'growth', title: 'Growth', sub: 'Expand your classes', onPress: none }]} />,
  next: () => { const { c } = useLook(); return <P.Card top={0} next onPress={none}><P.Label color={c.main}>Next step</P.Label><P.Title>Turn them into a class</P.Title><P.Quiet>Tell us when you teach and we group everyone.</P.Quiet></P.Card>; },
  rhythm: () => <P.RhythmCard top={0} weeks={4} done={2} planned={5} days={['done', 'done', 'planned', 'free', 'planned', 'free', 'free']} />,
  classCard: () => <P.Card top={0} onPress={none} aria-pressed={false}><P.Between><View style={{ flexShrink: 1 }}><P.Label>4 – 5 PM</P.Label><P.Title style={{ marginTop: 3 }}>Beginners</P.Title><P.Quiet>Indiranagar · 6 students</P.Quiet></View><T size={22}>›</T></P.Between></P.Card>,
  linkCard: () => <P.LinkCard top={0} title="⚙️ Settings" onPress={none} />,
  empty: () => <P.MessageCard top={0} icon="🔔" title="All caught up" message="Nothing needs you right now." action="Back to Home" onPress={none} />,
  error: () => <View style={{ marginTop: -11 }}><ErrorCard onRetry={none} /></View>,
  offline: () => <View style={{ marginTop: -8, marginBottom: -8 }}><OfflineBanner /></View>,
  loading: Loading, toast: () => <ToastCard><T size={13} weight={700}>Saved</T></ToastCard>, confetti: () => <View style={{ height: 200 }}><Confetti /></View>,
  confirmed: () => <View style={{ marginTop: -8, marginBottom: -8 }}><P.Banner tone="good">✓ Course confirmed · Playful</P.Banner></View>,
  days: () => { const [d, set] = useState<string>('Mon'); return <P.Days top={0} items={DAYS} value={d} onChange={set} />; },
  segments: () => { const [m, set] = useState('quick'); return <P.Segments top={0} items={[{ id: 'quick', name: '⚡ Quick' }, { id: 'voice', name: '🎙 Voice' }, { id: 'type', name: '⌨ Type' }]} value={m} onChange={set} />; },
  steps: () => <View style={{ marginTop: -10 }}><Steps at={2} names={['Profile', 'Academy', 'Classes']} /></View>,
  row: () => <P.ListRow lead={<P.Mark tone="number" size={12}>8′</P.Mark>} title="Warm-up" sub="One circle, five creations" />,
  childRow: () => <P.ListRow lead={<P.Initial name="Aarav" />} title="Aarav" right={<View style={{ flexDirection: 'row', gap: 12 }}><Chip title="Present" onPress={none} /><Chip title="Absent" onPress={none} /></View>} />,
  activity: () => <P.ActivityCard top={0} picture tag="New for your next class" title="One circle, five creations" sub="A fun warm-up to spark creativity and thinking." />,
  stats: () => <P.Stats top={0} items={[{ value: '39', name: 'Sessions / month' }, { value: '468', name: 'Hours / year' }, { value: '3', name: 'Batches' }]} />,
  statsWide: () => <P.Stats top={0} items={[{ value: '36', name: 'Potential students' }, { value: '₹54,000', name: 'Illustrative monthly revenue', span: 2 }]} />,
  tiles: () => <P.Tiles top={0} items={[['🌐', 'Web page', 'Your full coaching profile'], ['🪪', 'Digital card', 'Quick, shareable identity'], ['▦', 'QR code', 'For venue, flyers, events'], ['💬', 'WhatsApp kit', 'Profile, group banner'], ['📄', 'Brochure', 'PDF to pin in a group'], ['🖼', 'Poster', 'Join our classes']].map(([icon, title, sub]) => ({ icon, title, sub, onPress: none }))} />,
  rail: () => <View style={{ paddingHorizontal: 16 }}><P.Rail items={[['📊', 'Your coaching business at a glance'], ['🗓', 'Smart schedule observations'], ['🚀', 'Business growth simulator'], ['🪪', 'Marketing kit: poster, brochure, card'], ['💡', 'Try this out'], ['🎯', 'Your 4-week roadmap']].map(([icon, title]) => ({ icon, title, onPress: none }))} /></View>,
  buttons: () => <P.Together style={{ width: 324 }}><Btn small rows kind="main" title="✓ Mark attendance" onPress={none} /><Btn small rows title="📷 Moment" onPress={none} /><Btn small rows title="✎ Quick note" onPress={none} /><Btn small rows title="End class" onPress={none} /></P.Together>,
  mainButton: () => <Btn kind="main" title="▶ Start class" onPress={none} />,
  plainButton: () => <Btn title="Sign out" onPress={none} />,
  later: () => <View style={{ marginTop: -34, alignSelf: 'flex-start' }}><P.LaterLink title="Reset to the original look" onPress={none} /></View>,
  mic: () => <View style={{ width: 78 }}><P.RoundButton plain icon="🎙" label="Tap to speak" onPress={none} /></View>,
  box: () => <FieldBox showLabel={false} label="Your schedule" multiline numberOfLines={4} defaultValue="Mon Wed Fri 4pm Beginners" />,
  field: () => <FieldBox showLabel={false} label="Your name" defaultValue="Priya (parent)" />,
  progress: () => <View style={{ width: 324 }}><P.ProgressBar top={0} share={0.6} label="3 of 5" /></View>,
  ring: () => <View style={{ width: 84 }}><P.TimeRing share={0.33} value="40" unit="min" label="40 min" /></View>,
  pageTop: PageHead,
  facts: () => <P.Paper top={0} style={{ width: 330, maxWidth: '100%' }}><P.Facts padding={[12, 0]} items={[{ icon: '👥', value: '5 – 12 years', name: 'Age group' }, { icon: '📍', value: 'Indiranagar', name: 'Studio' }, { icon: '🗓', value: '3 batches', name: 'Weekly' }]} /></P.Paper>,
  browser: () => <P.BrowserBar address="coachplus.in/coach/ananya-drawing" />,
  paperTabs: () => { const [tab, set] = useState('About'); return <P.PaperTabs items={['About', 'Programme', 'Batches', 'FAQ'].map(x => ({ id: x, name: x }))} value={tab} onChange={set} />; },
  card: () => <P.ShareCard ratio={1.7}><P.Title size={22}>Coach Ananya</P.Title><P.Quiet>Drawing & Art</P.Quiet></P.ShareCard>,
  avatarRow: AvatarRow,
  themes: Themes,
  groupLabel: () => <View style={{ width: 326 /* inside a card */, maxWidth: '100%' }}><P.GroupLabel top={0} right="Mint">Colour palette</P.GroupLabel></View>,
  palettes: Palettes,
  pills: () => <P.Together>{['Playful', 'Friendly', 'Professional'].map(x => <P.Pill key={x} title={x} on={x === 'Playful'} onPress={none} />)}</P.Together>,
  avatars: () => { const { chosen } = useLook(); return <View style={{ gap: 10 }}>{LOOK.avatars.map((_, i) => i).filter(i => i % 3 === 0).map(from => <View key={from} style={{ flexDirection: 'row', gap: 10 }}>{LOOK.avatars.slice(from, from + 3).map(a => <P.PictureChoice key={a.id} name={a.name} on={a.id === chosen.avatar} onPress={none} picture={<CoachAvatar id={a.id} size={60} soft />} />)}</View>)}</View>; },
};
/** Every character (ring and wide panel) and the avatars on each subject's accent. */
function People() {
  const subjects = [...new Set(PICTURES.filter(x => x.kind === 'character').map(x => x.subject))].sort((a, b) => Number(!!COACH[b]) - Number(!!COACH[a]));
  return <View style={{ gap: 12, padding: 12, width: 1180 }}>{subjects.map(s => <View key={s} testID={`people-${s}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}><T size={12} style={{ width: 80 }}>{s}</T>{['F', 'M', ''].map(gender => <LookPreview key={gender} coach={{ subject: s, home: COACH[s] ? s : 'drawing', gender }}><CharacterRing size={72} />{!!gender && <View style={{ width: 230 }}><P.ShareCard ratio={2.4}><T size={12}>{gender === 'F' ? 'Woman' : 'Man'}</T></P.ShareCard></View>}</LookPreview>)}
    {COACH[s] && <LookPreview coach={{ subject: s, home: s, gender: 'F' }}>{LOOK.avatars.map(a => <CoachAvatar key={a.id} id={a.id} size={48} soft />)}</LookPreview>}</View>)}</View>;
}
/** Parts that run from edge to edge. */
const WIDE = new Set(['topbar', 'bottombar', 'title', 'rail']);
function Part({ name }: { name: string }) { const Shown = PARTS[name]; return <View style={{ paddingHorizontal: WIDE.has(name) ? 0 : 16 }}><View testID={`part-${name}`}>{WIDE.has(name) && name !== 'rail' ? <Shown /> : <TextSize><Shown /></TextSize>}</View></View>; }
/** The four places the palette shows, for one theme and palette. */
function Swatch({ theme, palette }: { theme: string; palette: string }) {
  const subject = theme.split('.')[0], names = [LOOK.themes.find(t => t.id === theme)!.name, LOOK.palettes.find(p => p.id === palette)!.name];
  return <LookPreview coach={{ ...COACH[subject], subject, home: subject }} saved={{ theme, palette }}><Inner names={names} id={`${theme}+${palette}`} /></LookPreview>;
}
function Inner({ names, id }: { names: string[]; id: string }) {
  const { c } = useLook();
  return <View testID={`look-${id}`} style={{ width: 390, height: 560 }}><Stage glow={c.glow} base={c.base}><TopBar now={DAY} timeZone="Asia/Kolkata" waiting onBell={none} onMenu={none} /><View style={{ flex: 1, paddingHorizontal: 16 }}><P.Between><P.Title>{names.join(' · ')}</P.Title><CharacterRing size={56} /></P.Between>
    <P.NextClassBand title="Next class" timer="in 2 h 10 m 00 s" time="Mon, 4 – 5 PM" opens="open plan" onPress={none} /><Road top={8} /><P.Card next><P.Label color={c.main}>Next step</P.Label><P.Title>Add your first students</P.Title></P.Card><P.ActivityCard tag="Try this today" title="A new idea" minHeight={90} /><View style={{ height: 11 }} /><Btn kind="main" title="Continue" onPress={none} /></View><BottomBar tab="today" onTab={none} /></Stage></View>;
}
export default function Sample({ query }: { query: URLSearchParams }) {
  const q = (k: string) => query.get(k), subject = q('subject') && COACH[q('subject')!] ? q('subject')! : 'drawing', asked = q('only');
  const coach = useMemo<LookCoach>(() => ({ subject, home: subject, ...COACH[subject], ...(q('gender') !== null ? { gender: q('gender')! } : {}) }), [subject]); // eslint-disable-line react-hooks/exhaustive-deps
  const saved: CoachLook = { theme: q('theme'), palette: q('palette'), textSize: q('size'), font: q('font'), avatar: q('avatar') };
  if (q('looks') !== null) return <ScrollView><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 12, width: 2036 }}>
    {LOOK.themes.map(t => <Swatch key={t.id} theme={t.id} palette={LOOK.palettes.find(p => p.subject === t.subject && p.default)!.id} />)}{LOOK.palettes.map(p => <Swatch key={p.id} theme={LOOK.themes.find(t => t.subject === p.subject && t.default)!.id} palette={p.id} />)}</View></ScrollView>;
  if (q('people') !== null) return <Stage glow={LOOK.themes[0].colors.glow} base={LOOK.themes[0].colors.base}><ScrollView><People /></ScrollView></Stage>;
  return <LookPreview coach={coach} saved={saved}><Shown only={asked ? asked.split(',') : Object.keys(PARTS).filter(n => n !== 'confetti') /* it falls through everything: only when asked for */} ask={q('ask') !== null} confetti={q('confetti') !== null} /></LookPreview>;
}
function Shown({ only, ask, confetti }: { only: string[]; ask: boolean; confetti: boolean }) {
  const { c } = useLook(), [open, setOpen] = useState(ask);
  return <Stage glow={c.glow} base={c.base} testID="v6-sample"><ScrollView contentContainerStyle={{ gap: 24, paddingVertical: 24 }}>{only.filter(n => PARTS[n]).map(n => <Part key={n} name={n} />)}{only.length > 5 && <View style={{ padding: 16 }}><Logo size={30} /><EmptyCard /></View>}</ScrollView>{confetti && <Confetti />}
    <Ask visible={open} title="Leave without saving?" message="What you changed here is not saved yet." yes="Leave" no="Keep editing" onYes={() => setOpen(false)} onNo={() => setOpen(false)} /></Stage>;
}
