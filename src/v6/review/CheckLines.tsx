// "Check your review": the lines with their source, the questions, the taps and the ideas (V6-SHT-34 to 37). Everything changes the draft only.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import type { Aim, Pace } from '../../contracts/classReview';
import { Btn, Chip, FieldBox, NO_REACH, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Chips, Initial, Quiet, Title } from '../../ui/v6/parts';
import { Quote, SkillTag, SourceTag } from '../memory/parts';
import { activitiesToAsk, addLine, editLine, moveLine, nextIdeas, nextSkill, tapActivity, tapChild, tick, type DraftFacts, type ReviewDraft } from './draft';
import { answerAsk, callOf, kindOf, oneOfTwo, type DraftLine } from './sort';

type Props = { draft: ReviewDraft; facts: DraftFacts; away: ReadonlySet<string>; editing: string; onEditing: (id: string) => void; onChange: (d: ReviewDraft) => void; onSortAgain: (words: string) => void; /** Another number: go to the first question. */ look?: number };
const row: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }, reach = { ...NO_REACH, top: 9, bottom: 9, left: 9, right: 9 }, low = { ...NO_REACH, top: 10, bottom: 10 };
const Heading = ({ children, sub }: { children: string; sub?: string }) => <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 20, marginBottom: 4 }}><Title size={17}>{children}</Title>{!!sub && <Quiet size={12}>{sub}</Quiet>}</View>;

const PLACES = [['class', 'rev.the-class'], ['student', 'rev.students'], ['you', 'rev.you'], ['next', 'rev.next-class']] as const;

export function CheckLines({ draft: d, facts, away, editing, onEditing, onChange, onSortAgain, look = 0 }: Props) {
  const { c, t } = useLook(), [open, setOpen] = useState(''), [kid, setKid] = useState(''), [typed, setTyped] = useState(''), [words, setWords] = useState<string | null>(null), [moving, setMoving] = useState<'' | 'where' | 'who'>(''), question = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => { if (!look || Platform.OS !== 'web') return; const at = question.current as unknown as HTMLElement | null; at?.scrollIntoView?.({ block: 'center' }); at?.querySelector<HTMLElement>('[role=button],button')?.focus({ preventScroll: true }); }, [look]);
  const lines = (next: DraftLine[], more: Partial<ReviewDraft> = {}) => onChange({ ...d, ...more, lines: next }), of = (id: string | null) => facts.children.find(k => k.id === id) ?? facts.everyone.find(k => k.id === id), called = (id: string | null) => { const k = of(id); return k ? callOf(k, facts.children) : ''; };
  const begin = (l: DraftLine) => { setMoving(''); setTyped(l.text); setOpen(''); onEditing(l.id); }, add = (section: DraftLine['section'], student: string | null = null) => { const next = addLine(d.lines, section, student); lines(next); setMoving(''); setTyped(''); setKid(''); onEditing(next[next.length - 1].id); };
  /** What was typed first, then the place: one change. */
  const move = (l: DraftLine, section: DraftLine['section'], student: string | null = null) => { onEditing(''); setMoving(''); const typedIn = typed.trim() ? editLine(d.lines, l.id, typed) : d.lines; onChange(moveLine({ ...d, lines: typedIn }, l.id, section, student)); };
  const drop = (l: DraftLine) => { onEditing(''); lines(d.lines.filter(x => x.id !== l.id), l.waiting ? { gone: [...d.gone, l.id] } : {}); };

  const Line = ({ l }: { l: DraftLine }) => {
    if (l.id === editing) return null; const shown = open === l.id;
    return <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Tap role="checkbox" aria-checked={l.on} reach={reach} accessibilityLabel={t('rev.keep-line', { line: l.text })} onPress={() => lines(tick(d.lines, l.id))} style={{ width: 26, height: 26, marginVertical: 1, borderRadius: 9, borderWidth: 1.5, borderColor: l.on ? c.good : c.muted, backgroundColor: l.on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}><T weight={800} color={c.onGood}>{l.on ? '✓' : ''}</T></Tap>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Tap reach={NO_REACH} accessibilityLabel={t('rev.edit-line', { line: l.text })} onPress={() => begin(l)} style={{ paddingVertical: 3 }}><T size={14.5} color={l.on ? c.ink : c.muted} style={l.on ? undefined : { textDecorationLine: 'line-through' }}>{l.text}</T></Tap>
        <View style={[row, !l.on && { opacity: 0.55 }]}><Tap reach={low} aria-expanded={shown} onPress={() => setOpen(shown ? '' : l.id)} style={{}}><SourceTag note={l} /></Tap>
          {l.skills.map(s => <Tap key={s.skill} reach={low} accessibilityLabel={t(s.value === 'up' ? 'rev.skill-up-tap' : 'rev.skill-work-tap', { skill: s.skill })} onPress={() => lines(nextSkill(d.lines, l.id, s.skill))} style={{}}><SkillTag skill={s.skill} value={s.value} /></Tap>)}</View>
        {l.guess && l.on && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.took-it-as', { name: called(l.student) })}</Quiet>}
        {!!l.student && away.has(l.student) && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.marked-away', { name: called(l.student) })}</Quiet>}
        {!!l.student && l.on && /\bmaster/i.test(l.text) && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.no-mastered')}</Quiet>}
        {!!l.safety && l.on && <Quiet style={{ marginTop: 4 }} color={c.warn}>{t('rev.stays-with-you')}</Quiet>}
        {shown && <Quote>{l.source === 'tapped' ? t('rev.one-tap') : l.quote ? t('memory.quoted', { words: l.quote }) : t('rev.written-here')}</Quote>}
      </View></View>;
  };
  const edit = d.lines.find(l => l.id === editing), box = edit && <View style={{ paddingVertical: 9 }}><FieldBox multiline autoFocus label={t('rev.edit-this')} maxLength={500} value={typed} onChangeText={setTyped} />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn small kind="ghost" title={t('rev.remove')} onPress={() => drop(edit)} />{!!typed.trim() && <Btn small title={t('rev.move-to')} onPress={() => setMoving(moving ? '' : 'where')} />}<Btn small kind="accent" title={t('rev.done')} onPress={() => { onEditing(''); if (!typed.trim()) drop(edit); else lines(editLine(d.lines, edit.id, typed)); }} style={{ flex: 1 }} /></View>
    {!!moving && <View role="group" accessibilityLabel={t('rev.move-to')} style={{ marginTop: 8 }}><Chips>{moving === 'where' ? <>{PLACES.filter(([to]) => to !== edit.section && to !== 'student').map(([to, name]) => <Chip key={to} title={t(name)} onPress={() => move(edit, to)} />)}{facts.children.length > (edit.student ? 1 : 0) && <Chip title={t('rev.students')} onPress={() => setMoving('who')} />}</> : facts.children.filter(k => k.id !== edit.student).map(k => <Chip key={k.id} title={k.name} onPress={() => move(edit, 'student', k.id)} />)}</Chips></View>}</View>;
  const list = (keep: (l: DraftLine) => boolean) => d.lines.filter(l => keep(l) && kindOf(l) === 'line').map(l => (l.id === editing ? <React.Fragment key={l.id}>{box}</React.Fragment> : <React.Fragment key={l.id}>{Line({ l })}</React.Fragment>));
  const addTo = (to: DraftLine['section']) => <Tap reach={NO_REACH} onPress={() => add(to)} style={{ paddingTop: 11, paddingBottom: 4, minHeight: 34, alignSelf: 'flex-start' }}><T size={13} weight={700} color={c.main}>{t('rev.add-a-line')}</T></Tap>;
  const choice = <K extends string>(label: string, value: K | null, options: readonly (readonly [K, string])[], set: (v: K | null) => void) => <View role="group" accessibilityLabel={label} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Quiet>{label}</Quiet><Chips>{options.map(([v, name]) => <Chip key={v} title={name} on={value === v} onPress={() => set(value === v ? null : v)} />)}</Chips></View>;

  const students = d.lines.filter(l => l.section === 'student'), asks = d.lines.map((l, i) => ({ l, i })).filter(x => kindOf(x.l) === 'ask'), named = facts.children.concat(facts.everyone).filter(k => students.some(l => l.student === k.id && kindOf(l) === 'line'));
  const gone = facts.children.filter(k => away.has(k.id) && !named.includes(k)), rest = facts.children.filter(k => !named.includes(k) && !gone.includes(k)), acts = activitiesToAsk(d, facts), ideas = nextIdeas(d, facts, t);
  return <>
    {d.words ? <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T size={10.5} weight={700} track={0.13} color={c.muted} style={{ flex: 1, textTransform: 'uppercase' }}>{t(d.mode === 'write' ? 'rev.what-you-wrote' : 'rev.what-you-said')}</T><Btn small kind="ghost" title={t(words === null ? 'rev.see-or-edit' : 'rev.close-words')} onPress={() => setWords(words === null ? d.words : null)} /></View>
      {words === null ? <T size={14.5} line={1.5} numberOfLines={2} style={{ marginTop: 4 }}>{d.words}</T> : <View style={{ marginTop: 8, gap: 8 }}><FieldBox multiline label={t('rev.your-words-label')} value={words} maxLength={3000} onChangeText={setWords} /><Btn small kind="accent" title={t('rev.sort-again')} disabled={!words.trim()} onPress={() => { onSortAgain(words); setWords(null); }} /><Quiet size={12}>{t('rev.sort-again-line')}</Quiet></View>}</View>
      : <Quiet>{t('rev.no-recording')}</Quiet>}
    <Heading>{t('rev.the-class')}</Heading>{list(l => l.section === 'class' && !(l.source === 'tapped' && l.worked !== null))}
    {choice<Aim>(facts.topic ? t('rev.aim', { aim: facts.topic }) : t('rev.aim-plain'), d.aim ?? d.before?.aim ?? null, [['yes', t('rev.yes')], ['part', t('rev.partly')], ['no', t('rev.not-yet')]], aim => onChange({ ...d, aim }))}
    {acts.length > 0 && <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Quiet>{t(facts.done.length ? 'rev.acts-ticked' : 'rev.acts-all')}</Quiet>{acts.map(a => { const said = d.lines.find(l => l.source === 'tapped' && l.activity?.key === a.key)?.worked ?? null; return <View key={a.key} role="group" accessibilityLabel={a.name} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 4 }}><T size={13.5} style={{ flex: 1, minWidth: 110 }}>{a.name}</T><Chip title={t('rev.worked')} on={said === true} onPress={() => lines(tapActivity(d.lines, a, true, t))} /><Chip title={t('rev.did-not')} on={said === false} onPress={() => lines(tapActivity(d.lines, a, false, t))} /></View>; })}</View>}
    {choice<Pace>(t('rev.class-length'), d.pace ?? d.before?.pace ?? null, [['short', t('rev.too-short')], ['right', t('rev.about-right')], ['long', t('rev.too-long')]], pace => onChange({ ...d, pace }))}{addTo('class')}
    <Heading>{t('rev.students')}</Heading>
    {asks.map(({ l, i }, n) => { const two = oneOfTwo(l), only = facts.children.filter(k => l.ask.includes(k.id)), offered = two ? only : [...only, ...facts.children.filter(k => !l.ask.includes(k.id))];
      return <View key={l.id} ref={n ? undefined : question} testID="v6-review-ask" style={{ borderWidth: 1, borderColor: c.warn, borderRadius: 16, padding: 12, marginVertical: 8 }}><T weight={700}>{t(two ? 'rev.which' : l.unknown ? 'rev.who-is-it' : 'rev.who-is-meant', { name: l.said ?? '' })}</T><Quiet>{t('memory.quoted', { words: l.quote ?? l.text })}</Quiet><Chips>{offered.map(k => <Chip key={k.id} title={k.name} onPress={() => lines(answerAsk(d.lines, i, k.id))} />)}<Chip title={t(two ? 'rev.leave-it-out' : 'rev.not-a-child')} onPress={() => lines(answerAsk(d.lines, i, null))} /></Chips></View>; })}
    {named.map(k => <View key={k.id} style={{ paddingTop: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Initial name={k.name} size={28} /><T weight={700}>{k.name}</T></View><View style={{ marginLeft: 4 }}>{list(l => l.student === k.id)}</View></View>)}
    {rest.length > 0 && <View style={{ marginTop: 12 }}><Quiet>{t('rev.not-mentioned')}</Quiet><Chips>{rest.map(k => <Chip key={k.id} title={k.name} on={kid === k.id} onPress={() => setKid(kid === k.id ? '' : k.id)} />)}</Chips>
      {!!kid && rest.some(k => k.id === kid) && <View style={{ marginTop: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: c.field }}><Quiet>{t('rev.child-today', { name: called(kid) })}</Quiet><Chips>{(['joined', 'help', 'quiet'] as const).map(tap => <Chip key={tap} title={t(`review.tap-${tap}`)} onPress={() => { lines(tapChild(d.lines, kid, tap, t)); setKid(''); }} />)}<Chip title={t('rev.write')} onPress={() => add('student', kid)} /></Chips></View>}</View>}
    {gone.length > 0 && <Quiet style={{ marginTop: 8 }}>{t('rev.away', { names: gone.map(k => k.name).join(', ') })}</Quiet>}
    <Heading sub={t('rev.only-you')}>{t('rev.you')}</Heading>{list(l => l.section === 'you')}{addTo('you')}
    <Heading>{t('rev.next-class')}</Heading>{list(l => l.section === 'next')}
    {ideas.map(i => { const on = d.ideas[i.key] === 'on', why = d.lines.find(l => l.id === i.line), shown = open === i.key, set = (v?: 'on' | 'hidden') => { const { [i.key]: _was, ...others } = d.ideas; onChange({ ...d, ideas: v ? { ...others, [i.key]: v } : others }); };
      return <View key={i.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }}><View style={{ flex: 1, minWidth: 0 }}><T size={14.5} weight={600} line={1.35}>{i.text}</T><View style={row}><Tap reach={low} aria-expanded={shown} accessibilityLabel={t('rev.ai-idea')} onPress={() => setOpen(shown ? '' : i.key)} style={{ borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 }}><T size={11.5} weight={600} line={1.2} color={c.warn}>{t('rev.ai-idea')}</T></Tap></View>{shown && !!why && <Quote idea>{t('rev.because', { words: why.quote ?? why.text })}</Quote>}</View>
        <Btn small kind={on ? 'accent' : 'plain'} title={t(on ? 'rev.added' : 'rev.add')} label={on ? undefined : t('rev.add-idea', { idea: i.text })} onPress={() => set(on ? undefined : 'on')} />{!on && <Tap reach={{ top: 5, bottom: 5, left: 5, right: 5 }} accessibilityLabel={t('rev.no-thanks', { idea: i.text })} onPress={() => set('hidden')} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}><T color={c.muted}>✕</T></Tap>}</View>; })}{addTo('next')}
  </>;
}
