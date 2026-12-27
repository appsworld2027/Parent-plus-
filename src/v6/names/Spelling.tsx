// "How do you write Riya in your language?" One child at a time, once, never holding a button back (05-DECISIONS, names; V6-R-27). When it is asked is decided in src/shared/ownSpelling.ts.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { supabase } from '../../auth/client';
import { NOTHING_KNOWN, whyNotFits, soundsLike, namesToSay, notChecked, saveSpelling, scriptToAsk, suggestSpelling, type Script, type Spelling, type Spellings } from '../../shared/ownSpelling';
import { Btn, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { LinkCard, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { seen, useReturned } from '../shell/seen';
import { AskRow } from './AskRow';
import { forgetSpellings, lastSpellings, readSpellings } from './known';
import { Held } from './late';

type Client = Parameters<typeof saveSpelling>[0];
const NAME_MAX = 60, WRONG = { letters: 'names.other-letters', short: 'names.too-short', long: 'names.too-long', signs: 'names.only-letters' } as const, put = (s: Spellings, a: Spelling): Spellings => ({ ...s, said: [...s.said.filter(x => x.student !== a.student || x.script !== a.script), a] });
const without = (s: Spellings, student: string): Spellings => ({ ...s, said: s.said.filter(x => x.student !== student) });
const last = lastSpellings; seen.onForget(forgetSpellings);
/** `settled`: the screen may be drawn. `late`: the answers did not come in time; what they bring stands under everything that was drawn, so that no button moves under a finger (P284 on #873). */
export type Spelt = { s: Spellings; settled: boolean; late: boolean; /** Saves an answer. Throws what the server refuses. One answer alone is not taken for the whole list. */ say: (a: Spelling & { name: string }) => Promise<void>; /** The child's name was corrected: what was written for the old one counts no more. */ renamed: (student: string) => void; /** They could not be read when the screen opened, and have been read since, after the coach's own press: the screen knows them too (QA-DEF-14904). */ nowRead?: () => void };
/** What the coach has said, settled once when the screen opens: a short wait, then it stays, but for the coach's own answers. When it cannot be read, nothing is asked and nothing is claimed. */
export function useSpellings(academy: string | null): Spelt {
  const [now, setNow] = useState<{ academy: string; s: Spellings; late: boolean } | null>(null), [, again] = useState(0), returned = useReturned(), before = academy ? last.get(academy) : undefined;
  const mine = now?.academy === academy ? now : before && academy ? { academy, s: before, late: false } : null;
  useEffect(() => {
    if (!academy || !supabase) return; let live = true; const known = last.get(academy), settle = (s: Spellings, late: boolean) => setNow(was => (was?.academy === academy && !was.late ? was : { academy, s, late: late || was?.academy === academy }));
    if (known) settle(known, false); const wait = known ? undefined : setTimeout(() => settle(NOTHING_KNOWN, true), WAIT_MS);
    // The name check knows the new spellings at once, also where the line on the screen stays as it was.
    readSpellings(academy).then(s => { if (live) { settle(s, false); again(n => n + 1); } }, () => { if (live) settle(NOTHING_KNOWN, true); }).finally(() => clearTimeout(wait));
    return () => { live = false; clearTimeout(wait); };
  }, [academy, returned]);
  const say = useCallback(async ({ name, ...a }: Spelling & { name: string }) => { if (!academy) return; await saveSpelling(supabase as unknown as Client, { ...a, name }); const known = last.get(academy), all = put(known ?? NOTHING_KNOWN, a); if (known) last.set(academy, all); setNow(was => ({ academy, s: put(was?.academy === academy ? was.s : all, a), late: was?.academy === academy && was.late })); }, [academy]);
  const renamed = useCallback((student: string) => {
    if (!academy || !supabase) return; const known = last.get(academy); if (known) last.set(academy, without(known, student));
    const show = (from: (was: Spellings) => Spellings) => setNow(was => ({ academy, s: from(was?.academy === academy ? was.s : last.get(academy) ?? NOTHING_KNOWN), late: was?.academy === academy && was.late }));
    readSpellings(academy).then(s => show(() => s), () => show(was => without(was, student)));
  }, [academy]);
  const nowRead = useCallback(() => { const known = academy ? last.get(academy) : undefined; if (known && !known.unread) setNow(was => (was && was.academy === academy && was.s.unread ? { ...was, s: known } : was)); }, [academy]);
  return { s: mine?.s ?? NOTHING_KNOWN, settled: !academy || !supabase || !!mine, late: !!mine?.late, say, renamed, nowRead };
}
const WAIT_MS = 1000;
const why = (e: unknown) => { const { code, message } = (e ?? {}) as { code?: unknown; message?: unknown }; return code !== 'P0409' && code !== '40001' /* the same, as boundedFetch hands it on */ ? 'student.not-saved' as const : /answer already/.test(String(message)) ? 'names.has-answer' as const : 'student.name-changed-meanwhile' as const; };
/** The field for the coach's own spelling. `save` may throw: then the words stay. */
function Write({ name, script, was, save, onSkip, onRemove, onTyped }: { name: string; script: Script; was: string; save: (written: string) => Promise<void>; onSkip?: () => void; /** Takes a saved spelling away. */ onRemove?: () => Promise<void>; /** What stands in the field, for a screen that would lose it. */ onTyped?: (text: string) => void }) {
  const { t } = useLook(), [text, setText] = useState(was), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), [sure, setSure] = useState(''), lock = useRef(false), field = useRef<React.ComponentRef<typeof FieldBox>>(null), clean = text.trim().replace(/\s+/g, ' ');
  useEffect(() => { field.current?.focus(); }, []); // the button that opened it is gone (QA-DEF-13776)
  const work = async (job: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); setProblem(null); try { await job(); } catch (e) { setProblem(t(why(e))); } finally { lock.current = false; setBusy(false); } };
  const press = async () => {
    if (lock.current || !clean) return; const wrong = whyNotFits(clean, script); if (wrong) { setProblem(t(WRONG[wrong])); return; }
    // An everyday word saved by a slip would stop every message with it (QA-DEF-13763). One that sounds like the name, or is the suggestion, is saved at once.
    if (sure !== clean && clean !== was && !soundsLike(name, clean)) { setSure(clean); setProblem(t('names.sounds-different', { word: clean, name })); return; }
    await work(() => save(clean));
  };
  return <View style={{ marginTop: 11 }}>
    <FieldBox label={t(script === 'latin' ? 'names.in-english' : 'names.in-your-language', { name })} value={text} ref={field} onChangeText={v => { setText(v); setProblem(null); onTyped?.(v); }} maxLength={NAME_MAX + 1} autoCorrect={false} editable={!busy} error={problem} onSubmitEditing={() => { void press(); }} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}><Btn small rows kind="accent" title={t(sure && sure === clean ? 'names.save-anyway' : 'names.save')} disabled={busy || !clean} onPress={() => { void press(); }} />{onRemove && <Btn small rows title={t('names.remove')} disabled={busy} onPress={() => { void work(onRemove); }} />}{onSkip && <Btn small rows title={t('names.skip')} disabled={busy} onPress={onSkip} />}</View>
  </View>;
}
/** The question for one child: the suggestion to take with one tap, the coach's own spelling, or leaving it out. */
export function SpellingRow({ name, script, suggestion = suggestSpelling(name, script), onAnswer, onTyped }: { name: string; script: Script; suggestion?: string; onAnswer: (written: string | null) => Promise<void>; onTyped?: (text: string) => void }) {
  const { t } = useLook(), [writing, setWriting] = useState(false), [problem, setProblem] = useState<ReturnType<typeof why> | null>(null), lock = useRef(false);
  const answer = (written: string | null) => { if (lock.current) return; lock.current = true; setProblem(null); onAnswer(written).catch(e => setProblem(why(e))).finally(() => { lock.current = false; }); };
  if (writing) return <Write name={name} script={script} was={suggestion} save={onAnswer} onSkip={() => answer(null)} onTyped={onTyped} />;
  return <><AskRow calm top={11} question={t(script === 'latin' ? 'names.how-in-english' : 'names.how-do-you-write', { name })} answers={[...(suggestion ? [{ id: 'yes', title: suggestion, onPress: () => answer(suggestion) }] : []), { id: 'own', title: t(suggestion ? 'names.another-way' : 'names.write-it'), onPress: () => setWriting(true) }, { id: 'skip', title: t('names.skip'), onPress: () => answer(null) }]} />
    <Quiet center size={12}>{t('names.why-we-ask')}</Quiet>{problem && <Quiet center>{t(problem)}</Quiet>}</>;
}
/** What was pressed goes away with the answer: the keyboard and a screen reader then stand here, not at the top of the page (QA-DEF-13776). */
function useStay() {
  const place = useRef<React.ComponentRef<typeof View>>(null);
  return { stay: () => { (place.current as unknown as { focus?: () => void } | null)?.focus?.(); }, Place: useCallback(({ children }: React.PropsWithChildren) => <View ref={place} testID="v6-spelling" tabIndex={-1} style={NO_RING}>{children}</View>, []) };
}
/** Stands inside a sheet and speaks once the sheet has really gone from the page, however long a slow phone takes to close it. */
function Gone({ then }: { then: () => void }) { const last = useRef(then); last.current = then; useEffect(() => () => last.current(), []); return null; }
const NO_RING = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;
/** On the child's own screen: the question while it is open, then the answer, which can be corrected. Nothing for a coach who writes in the letters of the name. */
export function SpellingOfChild({ child, spelt: { s, say } }: { child: { id: string; name: string }; spelt: Spelt }) {
  const { t } = useLook(), ask = scriptToAsk(child.name, child.id, s), [open, setOpen] = useState<Script | null>(null), [typed, setTyped] = useState(''), title = (x: Script) => t(x === 'latin' ? 'names.in-english-short' : 'names.in-your-language-short');
  // Every answer that is there, one line for each: a coach may write in two languages (QA-DEF-13766).
  const said = s.said.filter(a => a.student === child.id && (a.written || s.scripts.includes(a.script))), one = said.find(a => a.script === open), was = one ? one.written ?? suggestSpelling(child.name, one.script) : '';
  const shut = () => { setOpen(null); setTyped(''); }, set = async (script: Script, written: string | null) => { await say({ student: child.id, name: child.name, script, written }); shut(); };
  const { stay, Place } = useStay();
  // Once the sheet has gone the focus stands beside the answer, not on the page (QA-DEF-14903, 15019).
  const after = () => { if (Platform.OS === 'web' && (!document.activeElement || document.activeElement === document.body)) stay(); };
  return <Place>{ask && <SpellingRow key={`${child.id} ${ask}`} name={child.name} script={ask} onAnswer={async written => { await say({ student: child.id, name: child.name, script: ask, written }); stay(); }} />}
    {said.map(a => a.kept ? <Quiet key={a.script} style={{ marginTop: 11 }}>{t('names.kept', { where: title(a.script), word: a.written ?? '' })}</Quiet> : <LinkCard key={a.script} title={title(a.script)} sub={a.written ?? t('names.not-written-yet')} onPress={() => { setTyped(''); setOpen(a.script); }} />)}
    <Sheet visible={!!one} title={one ? title(one.script) : ''} unsaved={!!typed.trim() && typed.trim() !== was} onClose={shut}><Gone then={after} />{one && <><Quiet style={{ marginTop: 6 }}>{t('names.why-we-ask')}</Quiet><Write name={child.name} script={one.script} was={was} save={written => set(one.script, written)} onRemove={one.written ? () => set(one.script, null) : undefined} onTyped={setTyped} /></>}</Sheet></Place>;
}
/** While names are being added: asks once typing has paused, one name after the other. `save` hands each answer to its child once the child is saved. */
export function useSpellingsOfNew(academy: string | null, names: readonly string[]) {
  const { s, say } = useSpellings(academy), key = names.join('\n'), [settled, setSettled] = useState(''), [said, setSaid] = useState<Readonly<Record<string, { script: Script; written: string | null }>>>({});
  useEffect(() => { const wait = setTimeout(() => setSettled(key), PAUSE_MS); return () => clearTimeout(wait); }, [key]);
  const next = settled === key ? names.find(n => !said[n] && scriptToAsk(n, null, s)) : undefined, script = next ? scriptToAsk(next, null, s) : null;
  // A spelling typed and not saved yet goes with its child, when it is one the server takes (QA-DEF-13775).
  const [typed, setTyped] = useState<{ name: string; script: Script; text: string } | null>(null), open = typed && names.includes(typed.name) && !said[typed.name] ? typed : null /* also when another name was typed just before the button */, half = open && !whyNotFits(open.text, open.script) && soundsLike(open.name, open.text) ? { [open.name]: { script: open.script, written: open.text.trim() } } : {};
  const { stay, Place } = useStay();
  return {
    /** A spelling that stands in the field and does not go with its child: the coach is told. */
    left: open?.text.trim() && !half[open.name] ? open.name : null,
    row: <Place>{next && script ? <SpellingRow key={`${next} ${script}`} name={next} script={script} onTyped={text => setTyped({ name: next, script, text })} onAnswer={async written => { setTyped(null); setSaid(all => ({ ...all, [next]: { script, written } })); stay(); }} /> : null}</Place>,
    /** An answer that does not get there is asked for again on the child's own screen. */
    save: async (kids: readonly { id: string; name: string }[]) => { const all = { ...half, ...said }; for (const k of kids) if (all[k.name]) await say({ student: k.id, name: k.name, ...all[k.name] }).catch(() => undefined); },
  };
}
const PAUSE_MS = 800;
type Going = readonly { text: string; child?: string | null }[]; type Kids = readonly { id: string; name: string; left?: boolean }[];
/** Whose names could not be checked in these messages. */
export function uncheckedIn(spelt: Spelt, items: Going, everyone: Kids): Kids { const here = everyone.filter(k => !k.left), ids = new Set(items.flatMap(i => notChecked(i.text, here.filter(k => k.id !== i.child), spelt.s))); return here.filter(k => ids.has(k.id)); }
/** Before Approve: whose names nobody wrote in the letters of these messages; each goes to one child's family, or to the class (`child` null). It stops nothing. */
export function NotChecked({ spelt, under = false, keep = false, silent = false, items, everyone }: { spelt: Spelt; /** The place under the buttons, for answers that came late. */ under?: boolean; /** On a sheet, which grows upwards: the place is there from the start and stays, so that no answer moves a button (QA-DEF-13785). */ keep?: boolean; /** Only the place: a refusal says more than the line (QA-DEF-13795). */ silent?: boolean; items: Going; everyone: Kids }) {
  const { t } = useLook(), [longest, setLongest] = useState(0); if (spelt.late !== under) return null; const kids = uncheckedIn(spelt, items, everyone);
  const sentence = (of: Kids) => { const { names, more } = namesToSay(of, items.map(i => i.text)); return t(of.length === 1 ? 'names.not-checked-one' : 'names.not-checked', { names: more ? t('names.and-more', { names: names.join(', '), count: more }) : names.length === 1 ? names[0] : t('names.list-and', { names: names.slice(0, -1).join(', '), last: names.at(-1)! }) }); };
  if (keep) {
    const all = uncheckedIn({ ...spelt, s: NOTHING_KNOWN }, items, everyone).slice().sort((a, b) => b.name.length - a.name.length); if (!all.length) return null;
    // While the answer is on its way, the room of the longest sentence it can bring (all of them, or as many as are named) is measured, and one line more: other names may break elsewhere (QA-DEF-13798).
    return <Held top={14} least={PLACE}>{spelt.s.unread && [all, all.slice(0, namesToSay(all, items.map(i => i.text)).names.length + 1)].map((of, i) => <View key={i} aria-hidden style={{ position: 'absolute', left: 0, right: 0, opacity: 0, pointerEvents: 'none' }} onLayout={e => { const h = e.nativeEvent.layout.height + 14; setLongest(was => Math.max(was, h)); }}><Quiet>{`${sentence(of)}\n `}</Quiet></View>)}
      <View style={{ minHeight: longest }}>{spelt.settled && !silent && <NotChecked spelt={spelt} under={under} items={items} everyone={everyone} />}</View></Held>;
  }
  if (!kids.length) return null; if (spelt.s.unread) return <Quiet style={{ marginTop: under ? 14 : 8 }}>{t('names.not-read')}</Quiet>;
  return <Quiet style={{ marginTop: under ? 14 : 8 }}>{sentence(kids)}</Quiet>;
}
const PLACE = 104; // at least four lines of the largest text and the space above them
