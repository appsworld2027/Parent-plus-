// "Check your review": the lines with their source, the questions, the taps and the ideas (V6-SHT-34 to 37). Everything changes the draft only.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import type { Aim, Pace } from '../../contracts/classReview';
import { Btn, Chip, FieldBox, NO_REACH, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Chips, Quiet, Title } from '../../ui/v6/parts';
import { sourceOf } from '../memory';
import { Quote } from '../memory/parts';
import { activitiesToAsk, addLine, editLine, moveLine, nextIdeas, nextSkill, tapActivity, tapChild, tick, type DraftFacts, type ReviewDraft } from './draft';
import { answerAsk, callOf, kindOf, notThem, oneOfTwo, saidHe, type DraftLine } from './sort';

type Props = { draft: ReviewDraft; facts: DraftFacts; away: ReadonlySet<string>; editing: string; onEditing: (id: string) => void; onChange: (d: ReviewDraft) => void; onSortAgain: (words: string) => void; /** Another number: go to the first question. */ look?: number; /** Go to this line: a guess that was not in sight yet. */ show?: { id: string } | null };
const row: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }, reach = { ...NO_REACH, top: 9, bottom: 9, left: 9, right: 9 }, low = { ...NO_REACH, top: 11, bottom: 15 };
/** A small tag that is a button itself: where a line comes from, a skill, an idea. */
const tag: ViewStyle = { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 }, Tagged = ({ children, color }: { children: string; color: string }) => <T size={11.5} weight={600} line={1.2} color={color}>{children}</T>;
const Sub = ({ children }: { children: string }) => { const { c } = useLook(); return <T size={12} weight={500} line={1.2} track={-0.014} color={c.muted}>{children}</T>; };
/** What a row of chips asks. */
const Asks = ({ children }: { children: string }) => { const { c } = useLook(); return <T size={13} line={18.6 / 13} color={c.muted} style={{ paddingTop: 1 }}>{children}</T>; };
const Heading = ({ children, sub }: { children: string; sub?: string }) => <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 9, marginTop: 20, marginBottom: 4 }}><Title size={17}>{children}</Title>{!!sub && <Sub>{sub}</Sub>}</View>;

/** A chip without the space it keeps to the next one: these stand in a row of their own. */
const bare: ViewStyle = { marginTop: -3, marginRight: -4 };
const lineId = (l: DraftLine) => `v6-line-${l.id}`, guessId = (l: DraftLine) => `v6-guess-${l.id}`;
/** Its top and its end lie on the screen, and nothing covers them. */
function inSight(id: string): boolean {
  const e = document.getElementById(id), r = e?.getBoundingClientRect(); if (!e || !r || !r.height || !document.elementFromPoint) return false;
  return [r.top + 4, r.bottom - 4].every(y => { const at = document.elementFromPoint(r.left + r.width / 2, y); return !!at && e.contains(at); });
}
/** The first guess that would be saved and never was in sight. In the phone's app nothing can be measured: there the coach's Save counts as before. */
export function unseenGuess(all: readonly DraftLine[]): DraftLine | null {
  if (Platform.OS !== 'web') return null; const open = all.filter(l => l.guess && l.on && !l.seen && kindOf(l) === 'line' && !!l.text.trim() && !inSight(guessId(l)));
  const order = [...document.querySelectorAll('[data-testid=v6-guess]')].map(e => e.id); return open.sort((a, b) => order.indexOf(guessId(a)) - order.indexOf(guessId(b)))[0] ?? null;
}
const PLACES = [['class', 'rev.the-class'], ['student', 'rev.students'], ['you', 'rev.you'], ['next', 'rev.next-class']] as const;

export function CheckLines({ draft: d, facts, away, editing, onEditing, onChange, onSortAgain, look = 0, show = null }: Props) {
  const words = d.box ?? null, setWords = (box: string | null) => onChange({ ...d, box });
  const { c, t, scale } = useLook(), [open, setOpen] = useState(''), [kid, setKid] = useState(''), [moving, setMoving] = useState<'' | 'where' | 'who'>(''), question = useRef<React.ComponentRef<typeof View>>(null), /** The line as it was before the coach began to change it. */ was = useRef<DraftLine | null>(null), [goTo, setGoTo] = useState<{ at: string } | null>(null);
  useEffect(() => { if (!look || Platform.OS !== 'web') return; const at = question.current as unknown as HTMLElement | null; at?.scrollIntoView?.({ block: 'center' }); at?.querySelector<HTMLElement>('[role=button],button')?.focus({ preventScroll: true }); }, [look]);
  // Which guesses the coach has had in sight, whole and with nothing over them. Save asks for that (ReviewSheet.tsx).
  const now = useRef({ d, onChange }); now.current = { d, onChange };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const mark = () => { const { d: at, onChange: tell } = now.current, seen = new Set(at.lines.filter(l => l.guess && l.on && !l.seen && inSight(guessId(l))).map(l => l.id)); if (seen.size) tell({ ...at, lines: at.lines.map(l => (seen.has(l.id) ? { ...l, seen: true } : l)) }); };
    const soon = setTimeout(mark, 300); document.addEventListener('scroll', mark, true); window.addEventListener('resize', mark); return () => { clearTimeout(soon); document.removeEventListener('scroll', mark, true); window.removeEventListener('resize', mark); };
  }, [d.lines.length]);
  useEffect(() => { if (!show || Platform.OS !== 'web') return; const l = d.lines.find(x => x.id === show.id), to = l && document.getElementById(lineId(l)); to?.focus({ preventScroll: true }); (l && document.getElementById(guessId(l)))?.scrollIntoView?.({ block: 'center' }); }, [show]); // eslint-disable-line react-hooks/exhaustive-deps -- once for each press on Save
  const lines = (next: DraftLine[], more: Partial<ReviewDraft> = {}) => onChange({ ...d, ...more, lines: next }), of = (id: string | null) => facts.children.find(k => k.id === id) ?? facts.everyone.find(k => k.id === id), called = (id: string | null) => { const k = of(id); return k ? callOf(k, facts.children) : ''; };
  // The keyboard goes on where the coach was: at the line that was changed, else at the title.
  useEffect(() => { if (!goTo || Platform.OS !== 'web') return; const all = [...document.querySelectorAll<HTMLElement>('[data-testid=v6-review-sheet] [aria-label], [data-testid=v6-review-sheet] [tabindex="-1"]')], to = all.find(e => !!goTo.at && e.id === goTo.at) ?? all.find(e => e.tabIndex === -1 && !!e.querySelector('[role=heading]')); to?.focus({ preventScroll: true }); if (goTo.at) to?.scrollIntoView?.({ block: 'nearest' }); }, [goTo]);
  // A line that was left empty (the sheet was closed while it was changed) is open again.
  useEffect(() => { const empty = d.lines.find(l => kindOf(l) === 'line' && !l.text.trim()); if (empty && !editing) { was.current = null; onEditing(empty.id); } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the page opens
  /** The draft follows the typing, so that closing the sheet loses nothing. "Then edited" and the safety mark are judged against the line as it was. */
  const typing = (l: DraftLine, text: string) => { const from = was.current?.id === l.id ? was.current : (was.current = l), next = editLine([from], l.id, text)[0] ?? from; lines(d.lines.map(x => (x.id === l.id ? { ...next, text } : x))); };
  /** Without the spaces at its ends; a line that was left empty goes, and a moment that was kept in class goes from there too. */
  const settled = (from: ReviewDraft): ReviewDraft => ({ ...from, lines: from.lines.flatMap(l => (kindOf(l) !== 'line' || l.text.trim() ? [l.id === editing ? { ...l, text: l.text.replace(/\s+/g, ' ').trim() } : l] : [])), gone: [...from.gone, ...from.lines.filter(l => l.waiting && kindOf(l) === 'line' && !l.text.trim()).map(l => l.id)] });
  const begin = (l: DraftLine) => { if (editing) onChange(settled(d)); was.current = l; setMoving(''); setOpen(''); onEditing(l.id); }, add = (section: DraftLine['section'], student: string | null = null) => { const from = settled(d), next = addLine(from.lines, section, student); was.current = next[next.length - 1]; onChange({ ...from, lines: next }); setMoving(''); setKid(''); onEditing(was.current.id); };
  const done = (l: DraftLine) => { onEditing(''); onChange(settled(d)); setGoTo({ at: l.text.trim() ? lineId(l) : '' }); };
  const move = (l: DraftLine, section: DraftLine['section'], student: string | null = null) => { onEditing(''); setMoving(''); const next = moveLine(settled(d), l.id, section, student); onChange(next); setGoTo({ at: lineId(next.lines[d.lines.findIndex(x => x.id === l.id)] ?? l) }); };
  const drop = (l: DraftLine) => { onEditing(''); lines(d.lines.filter(x => x.id !== l.id), l.waiting ? { gone: [...d.gone, l.id] } : {}); setGoTo({ at: '' }); };
  const answer = (i: number, student: string | null) => { lines(answerAsk(d.lines, i, student)); setGoTo({ at: '' }); };

  const seen = (l: DraftLine) => l.source === 'ai_saw' || l.source === 'moment';
  /** The exact words behind a line: always beside a guess. */
  const Q = (l: DraftLine) => <Quote>{l.source === 'tapped' ? t('rev.one-tap') : l.quote ? `“${l.quote}”` : t('rev.written-here')}</Quote>;
  const Line = ({ l }: { l: DraftLine }) => {
    if (l.id === editing) return null; const shown = open === l.id;
    return <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Tap role="checkbox" aria-checked={l.on} reach={reach} accessibilityLabel={t('rev.keep-line', { line: l.text })} onPress={() => lines(tick(d.lines, l.id))} style={{ width: 26, height: 26, marginVertical: 1, borderRadius: 9, borderWidth: 1.5, borderColor: l.on ? c.good : c.muted, backgroundColor: l.on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}><T weight={800} color={c.onGood}>{l.on ? '✓' : ''}</T></Tap>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Tap nativeID={lineId(l)} reach={{ ...NO_REACH, top: 4 /* the rest of the space above belongs to the tags of the line before */ }} accessibilityLabel={t('rev.edit-line', { line: l.text })} onPress={() => begin(l)} style={{ paddingVertical: 3 }}><T size={14.5} color={l.on ? c.ink : c.muted} style={l.on ? undefined : { textDecorationLine: 'line-through' }}>{l.text}</T></Tap>
        <View style={[row, !l.on && { opacity: 0.55 }]}><Tap under reach={low} aria-expanded={shown} onPress={() => setOpen(shown ? '' : l.id)} style={{ ...tag, backgroundColor: seen(l) ? c.source : c.number }}><Tagged color={seen(l) ? c.date : c.saidInk}>{sourceOf(l, t)}</Tagged></Tap>
          {l.skills.map(s => <Tap key={s.skill} under reach={low} accessibilityLabel={t(s.value === 'up' ? 'rev.skill-up-tap' : 'rev.skill-work-tap', { skill: s.skill })} onPress={() => lines(nextSkill(d.lines, l.id, s.skill))} style={{ ...tag, backgroundColor: s.value === 'up' ? c.goodSoft : c.warnSoft }}><Tagged color={s.value === 'up' ? c.good : c.warn}>{`${s.value === 'up' ? '▲' : '○'} ${s.skill}`}</Tagged></Tap>)}</View>
        {!!l.student && away.has(l.student) && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.marked-away', { name: called(l.student) })}</Quiet>}
        {!!l.student && l.on && /\bmaster/i.test(l.text) && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.no-mastered')}</Quiet>}
        {!!l.safety && l.on && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.stays-with-you')}</Quiet>}
        {shown && !(l.guess && l.on) && Q(l)}
        {l.guess && l.on && <View testID="v6-guess" nativeID={guessId(l)} style={{ marginTop: 15 /* the room the tags above answer in */ }}><Quiet color={c.warn}>{saidHe(l) ? t('rev.took-it-as', { name: called(l.student) }) : t('rev.took-name-as', { said: l.said!, name: of(l.student)?.name ?? '' })}</Quiet>{Q(l)}{!!l.student && <Btn small kind="ghost" title={t('rev.not-them', { name: called(l.student) })} onPress={() => { lines(notThem(d.lines, l.id)); setGoTo({ at: '' }); }} style={{ alignSelf: 'flex-start', marginTop: 4 }} />}</View>}
      </View></View>;
  };
  const edit = d.lines.find(l => l.id === editing), box = edit && <View style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }}><FieldBox multiline autoFocus showLabel={false} numberOfLines={2} style={{ minHeight: 24 + 39.2 * scale }} label={t('rev.edit-this')} maxLength={500} value={edit.text} onChangeText={text => typing(edit, text)} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12.6 }}><Btn small kind="ghost" title={t('rev.remove')} onPress={() => drop(edit)} />{!!edit.text.trim() && <Btn small title={t('rev.move-to')} onPress={() => setMoving(moving ? '' : 'where')} />}<Btn small kind="accent" title={t('rev.done')} onPress={() => done(edit)} style={{ flexGrow: 1 }} /></View>
    {!!moving && <View role="group" accessibilityLabel={t('rev.move-to')} style={{ marginTop: 8 }}><Chips>{moving === 'where' ? <>{PLACES.filter(([to]) => to !== edit.section && to !== 'student').map(([to, name]) => <Chip key={to} title={t(name)} onPress={() => move(edit, to)} />)}{facts.children.length > (edit.student ? 1 : 0) && <Chip title={t('rev.students')} onPress={() => setMoving('who')} />}</> : facts.children.filter(k => k.id !== edit.student).map(k => <Chip key={k.id} title={k.name} onPress={() => move(edit, 'student', k.id)} />)}</Chips></View>}</View>;
  const list = (keep: (l: DraftLine) => boolean) => d.lines.filter(l => keep(l) && kindOf(l) === 'line').map(l => (l.id === editing ? <React.Fragment key={l.id}>{box}</React.Fragment> : <React.Fragment key={l.id}>{Line({ l })}</React.Fragment>));
  const addTo = (to: DraftLine['section']) => <Tap reach={{ ...NO_REACH, top: 1, bottom: 11 }} onPress={() => add(to)} style={{ paddingTop: 11, paddingBottom: 4 }}><T size={13} weight={700} color={c.main}>{t('rev.add-a-line')}</T></Tap>;
  const choice = <K extends string>(label: string, value: K | null, options: readonly (readonly [K, string])[], set: (v: K | null) => void) => <View role="group" accessibilityLabel={label} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Asks>{label}</Asks><Chips>{options.map(([v, name]) => <Chip key={v} title={name} on={value === v} onPress={() => set(value === v ? null : v)} />)}</Chips></View>;

  const students = d.lines.filter(l => l.section === 'student'), asks = d.lines.map((l, i) => ({ l, i })).filter(x => kindOf(x.l) === 'ask'), named = facts.children.concat(facts.everyone).filter(k => students.some(l => l.student === k.id && kindOf(l) === 'line'));
  /** About a child the coach can no longer read: shown, so that it can be moved or removed. */
  const strangers = students.filter(l => kindOf(l) === 'line' && !named.some(k => k.id === l.student));
  const gone = facts.children.filter(k => away.has(k.id) && !named.includes(k)), rest = facts.children.filter(k => !named.includes(k) && !gone.includes(k)), acts = activitiesToAsk(d, facts), ideas = nextIdeas(d, facts, t);
  return <>
    {d.words ? <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T size={10.5} weight={700} track={0.13} color={c.muted} style={{ flex: 1, textTransform: 'uppercase' }}>{t(d.mode === 'write' ? 'rev.what-you-wrote' : 'rev.what-you-said')}</T><Btn small kind="ghost" title={t(words === null ? 'rev.see-or-edit' : 'rev.close-words')} onPress={() => setWords(words === null ? d.words : null)} /></View>
      {words === null ? <T size={14.5} line={1.5} numberOfLines={2} style={{ marginTop: 4 }}>{d.words}</T> : <View style={{ marginTop: 8, gap: 8 }}><FieldBox multiline label={t('rev.your-words-label')} value={words} maxLength={3000} onChangeText={setWords} /><Btn small kind="accent" title={t('rev.sort-again')} disabled={!words.trim()} onPress={() => { onSortAgain(words); }} /><Quiet size={12}>{t('rev.sort-again-line')}</Quiet></View>}</View>
      : <Quiet>{t('rev.no-recording')}</Quiet>}
    <Heading>{t('rev.the-class')}</Heading>{list(l => l.section === 'class' && !(l.source === 'tapped' && l.worked !== null))}
    {choice<Aim>(facts.topic ? t('rev.aim', { aim: facts.topic }) : t('rev.aim-plain'), d.aim ?? d.before?.aim ?? null, [['yes', t('rev.yes')], ['part', t('rev.partly')], ['no', t('rev.not-yet')]], aim => onChange({ ...d, aim }))}
    {acts.length > 0 && <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Asks>{t(facts.done.length ? 'rev.acts-ticked' : 'rev.acts-all')}</Asks>{acts.map(a => { const said = d.lines.find(l => l.source === 'tapped' && l.activity?.key === a.key)?.worked ?? null; return <View key={a.key} role="group" accessibilityLabel={a.name} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, paddingTop: 8 }}><T size={14} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120 }}>{a.name}</T><View style={bare}><Chip title={t('rev.worked')} on={said === true} onPress={() => lines(tapActivity(d.lines, a, true, t))} /></View><View style={bare}><Chip title={t('rev.did-not')} on={said === false} onPress={() => lines(tapActivity(d.lines, a, false, t))} /></View></View>; })}</View>}
    {choice<Pace>(t('rev.class-length'), d.pace ?? d.before?.pace ?? null, [['short', t('rev.too-short')], ['right', t('rev.about-right')], ['long', t('rev.too-long')]], pace => onChange({ ...d, pace }))}{addTo('class')}
    <Heading>{t('rev.students')}</Heading>
    {asks.map(({ l, i }, n) => { const two = oneOfTwo(l), only = facts.children.filter(k => l.ask.includes(k.id)), offered = two ? only : [...only, ...facts.children.filter(k => !l.ask.includes(k.id))];
      return <View key={l.id} ref={n ? undefined : question} testID="v6-review-ask" style={{ borderWidth: 1, borderColor: c.warn, borderRadius: 16, padding: 12, marginVertical: 8 }}><T weight={700}>{t(two ? (new Set(only.map(k => k.name.split(' ')[0])).size > 1 ? 'rev.who-is-this' : 'rev.which') : l.unknown ? 'rev.who-is-it' : 'rev.who-is-meant', { name: l.said ?? '' })}</T><Quiet>{`“${l.quote ?? l.text}”`}</Quiet>{!!l.safety && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.stays-with-you')}</Quiet>}<Chips>{offered.map(k => <Chip key={k.id} title={k.name} onPress={() => answer(i, k.id)} />)}<Chip title={t(two ? 'rev.leave-it-out' : 'rev.not-a-child')} onPress={() => answer(i, null)} /></Chips></View>; })}
    {named.map(k => <View key={k.id} style={{ paddingTop: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><View aria-hidden style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T size={13} weight={800} color={c.onAccent}>{[...k.name.trim()][0]?.toLocaleUpperCase() ?? ''}</T></View><T weight={700}>{k.name}</T></View><View style={{ marginLeft: 4 }}>{list(l => l.student === k.id)}</View></View>)}
    {strangers.length > 0 && <View style={{ paddingTop: 10 }}><T weight={700}>{t('rev.unknown-child')}</T><View style={{ marginLeft: 4 }}>{list(l => strangers.includes(l))}</View></View>}
    {rest.length > 0 && <View style={{ marginTop: 12 }}><Quiet>{t('rev.not-mentioned')}</Quiet><Chips>{rest.map(k => <Chip key={k.id} title={k.name} on={kid === k.id} onPress={() => setKid(kid === k.id ? '' : k.id)} />)}</Chips>
      {!!kid && rest.some(k => k.id === kid) && <View style={{ marginTop: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: c.field }}><Asks>{t('rev.child-today', { name: called(kid) })}</Asks><Chips>{(['joined', 'help', 'quiet'] as const).map(tap => <Chip key={tap} title={t(`review.tap-${tap}`)} onPress={() => { lines(tapChild(d.lines, kid, tap, t)); setKid(''); }} />)}<Chip title={t('rev.write')} onPress={() => add('student', kid)} /></Chips></View>}</View>}
    {gone.length > 0 && <Quiet style={{ marginTop: 8 }}>{t('rev.away', { names: gone.map(k => k.name).join(', ') })}</Quiet>}
    <Heading sub={t('rev.only-you')}>{t('rev.you')}</Heading>{list(l => l.section === 'you')}{addTo('you')}
    <Heading>{t('rev.next-class')}</Heading>{list(l => l.section === 'next')}
    {ideas.map(i => { const on = d.ideas[i.key] === 'on', why = d.lines.find(l => l.id === i.line), shown = open === i.key, set = (v?: 'on' | 'hidden') => { const { [i.key]: _was, ...others } = d.ideas; onChange({ ...d, ideas: v ? { ...others, [i.key]: v } : others }); };
      return <View key={i.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }}><View style={{ flex: 1, minWidth: 0 }}><T size={14.5} weight={600} line={1.35}>{i.text}</T><View style={row}><Tap reach={low} aria-expanded={shown} accessibilityLabel={t('rev.ai-idea')} onPress={() => setOpen(shown ? '' : i.key)} style={{ borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 }}><T size={11.5} weight={600} line={1.2} color={c.warn}>{t('rev.ai-idea')}</T></Tap></View>{shown && !!why && <Quote idea>{t('rev.because', { words: why.quote ?? why.text })}</Quote>}</View>
        <Btn small kind={on ? 'accent' : 'plain'} title={t(on ? 'rev.added' : 'rev.add')} label={on ? undefined : t('rev.add-idea', { idea: i.text })} onPress={() => set(on ? undefined : 'on')} style={{ alignSelf: 'center' }} />{!on && <Tap reach={{ top: 5, bottom: 5, left: 5, right: 5 }} accessibilityLabel={t('rev.no-thanks', { idea: i.text })} onPress={() => set('hidden')} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}><T color={c.muted}>✕</T></Tap>}</View>; })}{addTo('next')}
  </>;
}
