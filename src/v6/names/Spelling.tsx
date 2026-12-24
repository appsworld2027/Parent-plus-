// "How do you write Riya in your language?" One child at a time, once, never holding a button back (05-DECISIONS, names; V6-R-27). When it is asked is decided in src/shared/ownSpelling.ts.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { supabase } from '../../auth/client';
import { NOTHING_KNOWN, fitsScript, loadSpellings, notChecked, saveSpelling, scriptToAsk, suggestSpelling, type Script, type Spelling, type Spellings } from '../../shared/ownSpelling';
import { Btn, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { LinkCard, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { seen, useReturned } from '../shell/seen';
import { AskRow } from './AskRow';

type Client = Parameters<typeof loadSpellings>[0];
const NAME_MAX = 60, put = (s: Spellings, a: Spelling): Spellings => ({ ...s, said: [...s.said.filter(x => x.student !== a.student || x.script !== a.script), a] });
const without = (s: Spellings, student: string): Spellings => ({ ...s, said: s.said.filter(x => x.student !== student) });
/** The last read answers of an academy, for the next screen. Forgotten at sign-out. */
const last = new Map<string, Spellings>(); seen.onForget(() => last.clear());
/** `settled`: the screen may be drawn. `late`: the answers did not come in time; what they bring stands under everything that was drawn, so that no button moves under a finger (P284 on #873). */
export type Spelt = { s: Spellings; settled: boolean; late: boolean; /** Saves an answer. Throws what the server refuses. */ say: (a: Spelling & { name: string }) => Promise<void>; /** The child's name was corrected: what was written for the old one counts no more. */ renamed: (student: string) => void };
/** What the coach has said, settled once when the screen opens: a short wait, then it stays, but for the coach's own answers. When it cannot be read, nothing is asked and nothing is claimed. */
export function useSpellings(academy: string | null): Spelt {
  const [now, setNow] = useState<{ academy: string; s: Spellings; late: boolean } | null>(null), [, again] = useState(0), returned = useReturned(), before = academy ? last.get(academy) : undefined;
  const mine = now?.academy === academy ? now : before && academy ? { academy, s: before, late: false } : null;
  useEffect(() => {
    if (!academy || !supabase) return; let live = true; const known = last.get(academy), settle = (s: Spellings, late: boolean) => setNow(was => (was?.academy === academy && !was.late ? was : { academy, s, late: late || was?.academy === academy }));
    if (known) settle(known, false); const wait = known ? undefined : setTimeout(() => settle(NOTHING_KNOWN, true), WAIT_MS);
    // The name check knows the new spellings at once, also where the line on the screen stays as it was.
    loadSpellings(supabase as unknown as Client, academy).then(s => { last.set(academy, s); if (live) { settle(s, false); again(n => n + 1); } }, () => { if (live) settle(NOTHING_KNOWN, true); }).finally(() => clearTimeout(wait));
    return () => { live = false; clearTimeout(wait); };
  }, [academy, returned]);
  const say = useCallback(async ({ name, ...a }: Spelling & { name: string }) => { if (!academy) return; await saveSpelling(supabase as unknown as Client, { ...a, name }); const all = put(last.get(academy) ?? NOTHING_KNOWN, a); last.set(academy, all); setNow(was => ({ academy, s: put(was?.academy === academy ? was.s : all, a), late: was?.academy === academy && was.late })); }, [academy]);
  const renamed = useCallback((student: string) => {
    if (!academy || !supabase) return; const known = last.get(academy); if (known) last.set(academy, without(known, student));
    const show = (from: (was: Spellings) => Spellings) => setNow(was => ({ academy, s: from(was?.academy === academy ? was.s : last.get(academy) ?? NOTHING_KNOWN), late: was?.academy === academy && was.late }));
    loadSpellings(supabase as unknown as Client, academy).then(s => { last.set(academy, s); show(() => s); }, () => show(was => without(was, student)));
  }, [academy]);
  return { s: mine?.s ?? NOTHING_KNOWN, settled: !academy || !supabase || !!mine, late: !!mine?.late, say, renamed };
}
const WAIT_MS = 1000;
const why = (e: unknown) => ((e as { code?: unknown } | null)?.code === 'P0409' ? 'student.name-changed-meanwhile' as const : 'student.not-saved' as const);
/** The field for the coach's own spelling. `save` may throw: then the words stay. */
function Write({ name, script, was, save, onSkip }: { name: string; script: Script; was: string; save: (written: string) => Promise<void>; onSkip?: () => void }) {
  const { t } = useLook(), [text, setText] = useState(was), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), lock = useRef(false), clean = text.trim().replace(/\s+/g, ' ');
  const press = async () => {
    if (lock.current || !clean) return; if (!fitsScript(clean, script)) { setProblem(t('names.other-letters')); return; }
    lock.current = true; setBusy(true); setProblem(null); try { await save(clean); } catch (e) { setProblem(t(why(e))); } finally { lock.current = false; setBusy(false); }
  };
  return <View style={{ marginTop: 11 }}>
    <FieldBox label={t(script === 'latin' ? 'names.in-english' : 'names.in-your-language', { name })} value={text} onChangeText={v => { setText(v); setProblem(null); }} maxLength={NAME_MAX} autoCorrect={false} editable={!busy} error={problem} onSubmitEditing={() => { void press(); }} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}><Btn small rows kind="accent" title={t('names.save')} disabled={busy || !clean} onPress={() => { void press(); }} />{onSkip && <Btn small rows title={t('names.skip')} disabled={busy} onPress={onSkip} />}</View>
  </View>;
}
/** The question for one child: the suggestion to take with one tap, the coach's own spelling, or leaving it out. */
export function SpellingRow({ name, script, suggestion = suggestSpelling(name, script), onAnswer }: { name: string; script: Script; suggestion?: string; onAnswer: (written: string | null) => Promise<void> }) {
  const { t } = useLook(), [writing, setWriting] = useState(false), [problem, setProblem] = useState<ReturnType<typeof why> | null>(null), lock = useRef(false);
  const answer = (written: string | null) => { if (lock.current) return; lock.current = true; setProblem(null); onAnswer(written).catch(e => setProblem(why(e))).finally(() => { lock.current = false; }); };
  if (writing) return <Write name={name} script={script} was={suggestion} save={onAnswer} onSkip={() => answer(null)} />;
  return <><AskRow calm top={11} question={t(script === 'latin' ? 'names.how-in-english' : 'names.how-do-you-write', { name })} answers={[...(suggestion ? [{ id: 'yes', title: suggestion, onPress: () => answer(suggestion) }] : []), { id: 'own', title: t(suggestion ? 'names.another-way' : 'names.write-it'), onPress: () => setWriting(true) }, { id: 'skip', title: t('names.skip'), onPress: () => answer(null) }]} />
    {problem && <Quiet center>{t(problem)}</Quiet>}</>;
}
/** On the child's own screen: the question while it is open, then the answer, which can be corrected. Nothing for a coach who writes in the letters of the name. */
export function SpellingOfChild({ child, spelt: { s, say } }: { child: { id: string; name: string }; spelt: Spelt }) {
  const { t } = useLook(), ask = scriptToAsk(child.name, child.id, s), [open, setOpen] = useState(false);
  if (ask) return <SpellingRow key={`${child.id} ${ask}`} name={child.name} script={ask} onAnswer={written => say({ student: child.id, name: child.name, script: ask, written })} />;
  const said = s.said.filter(a => a.student === child.id && s.scripts.includes(a.script)), one = said.find(a => a.written) ?? said[0]; if (!one) return null; const short = t(one.script === 'latin' ? 'names.in-english-short' : 'names.in-your-language-short');
  return <><LinkCard title={short} sub={one.written ?? t('names.not-written-yet')} onPress={() => setOpen(true)} />
    <Sheet visible={open} title={short} onClose={() => setOpen(false)}>{open && <Write name={child.name} script={one.script} was={one.written ?? suggestSpelling(child.name, one.script)} save={async written => { await say({ student: child.id, name: child.name, script: one.script, written }); setOpen(false); }} />}</Sheet></>;
}
/** While names are being added: asks once typing has paused, one name after the other. `save` hands each answer to its child once the child is saved. */
export function useSpellingsOfNew(academy: string | null, names: readonly string[]) {
  const { s, say } = useSpellings(academy), key = names.join('\n'), [settled, setSettled] = useState(''), [said, setSaid] = useState<Readonly<Record<string, { script: Script; written: string | null }>>>({});
  useEffect(() => { const wait = setTimeout(() => setSettled(key), PAUSE_MS); return () => clearTimeout(wait); }, [key]);
  const next = settled === key ? names.find(n => !said[n] && scriptToAsk(n, null, s)) : undefined, script = next ? scriptToAsk(next, null, s) : null;
  return {
    row: next && script ? <SpellingRow key={`${next} ${script}`} name={next} script={script} onAnswer={async written => setSaid(all => ({ ...all, [next]: { script, written } }))} /> : null,
    /** An answer that does not get there is asked for again on the child's own screen. */
    save: async (kids: readonly { id: string; name: string }[]) => { for (const k of kids) if (said[k.name]) await say({ student: k.id, name: k.name, ...said[k.name] }).catch(() => undefined); },
  };
}
const PAUSE_MS = 800;
/** Before Approve: whose names nobody wrote in the letters of these messages; each goes to one child's family, or to the class (`child` null). It stops nothing. */
export function NotChecked({ spelt, under = false, items, everyone }: { spelt: Spelt; /** The place under the buttons, for answers that came late. */ under?: boolean; items: readonly { text: string; child?: string | null }[]; everyone: readonly { id: string; name: string; left?: boolean }[] }) {
  const { t } = useLook(); if (spelt.late !== under || spelt.s === NOTHING_KNOWN) return null;
  const here = everyone.filter(k => !k.left), ids = new Set(items.flatMap(i => notChecked(i.text, here.filter(k => k.id !== i.child), spelt.s))), names = here.filter(k => ids.has(k.id)).map(k => k.name); if (!names.length) return null;
  const list = names.length > SHOWN ? t('names.and-more', { names: names.slice(0, SHOWN).join(', '), count: names.length - SHOWN }) : names.length === 1 ? names[0] : t('names.list-and', { names: names.slice(0, -1).join(', '), last: names.at(-1)! });
  return <Quiet style={{ marginTop: under ? 14 : 8 }}>{t(names.length === 1 ? 'names.not-checked-one' : 'names.not-checked', { names: list })}</Quiet>;
}
const SHOWN = 3;
