// What was kept comes back where the coach prepares: "Remember for this class" on Class and Plan (V6.6-CHG-46, 47; the prototype's `remCard`). What it says is decided in src/v6/memory.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Initial, Label, ListRow } from '../../ui/v6/parts';
import { rememberFor, useMemory, type ClassDay, type Memory } from '../memory';
import { mentionsIn } from '../memory/names';
import { SourceTag, dayShort } from '../memory/parts';
import { useAuth } from '../../auth/AuthProvider';
import { seen } from '../shell/seen';
import { useShell } from '../shell/context';
import type { OneClass } from './model';

/** No screen waits longer than this for the memory: it opens without it, as V6.5, and what was kept comes by itself. */
const WAIT_MS = 1500;
/** What was read a moment ago stands there at once on the next screen, and is read again behind it. It goes with the sign-out. */
const last = new Map<string, Pick<Memory, 'days' | 'children'>>(), NOTHING = { days: null, children: [] };
seen.onForget(() => last.clear());
export type Kept = Pick<Memory, 'days' | 'children' | 'failed'> & { /** The screen may open: the memory is known, cannot be read, or is late. */ ready: boolean };
export function useKeptOf(batch: string | null | undefined): Kept {
  const auth = useAuth(), { days: read, children: everybody, failed } = useMemory(batch), key = `${auth.session?.user.id} ${auth.academy?.id} ${batch}`, { days, children } = read ? { days: read, children: everybody } : (!failed && last.get(key)) || NOTHING, known = days !== null || failed, [late, setLate] = useState<string | null | undefined>(undefined);
  useEffect(() => { if (batch === undefined || known) return; const timer = setTimeout(setLate, WAIT_MS, batch); return () => clearTimeout(timer); }, [batch, known]);
  useEffect(() => { if (read) last.set(key, { days: read, children: everybody }); }, [key, read, everybody]);
  return { days, children, failed, ready: known || (batch !== undefined && late === batch) };
}
/** What was kept before this class, about the children who are in it now. A line with a safety word is not brought up here, nor one for next time that names a child who is not in this class (P358); what the last class left for next time never gives way to older lines. `children`: everybody the academy has. */
export function before(days: readonly ClassDay[], c: Pick<OneClass, 'session' | 'students'>, children: Memory['children']): ClassDay[] {
  const start = Date.parse(c.session.starts_at), here = new Set(c.students.map(s => s.id));
  const past = days.filter(d => Date.parse(d.startsAt) < start), newest = [...past].reverse().find(d => d.notes.some(n => n.section === 'next')), gone = (words: string) => mentionsIn(words, children).some(m => m.ids.length > 0 && !m.ids.some(id => here.has(id)));
  return past.map(d => ({ ...d, notes: d.notes.filter(n => !n.safety && (n.section === 'student' ? !!n.student && here.has(n.student) : n.section !== 'next' || (d === newest && !gone(n.body)))) }));
}
/** `under`: room below it, where rows without a margin of their own follow. */
export function Remember({ kept: { days, children: everybody }, c, timeZone, top, under = 0 }: { kept: Kept; c: OneClass; timeZone: string; top?: number; under?: number }) {
  const { t } = useLook(), shell = useShell(), { ideas, children } = useMemo(() => (days && !c.cancelled ? rememberFor(before(days, c, everybody), t) : { ideas: [], children: [] }), [days, everybody, c, t]), last = ideas.length + children.length - 1;
  if (last < 0) return null;
  return <Card top={top} style={{ marginBottom: under }}><Label>{t('class.remember')}</Label>
    {ideas.map((n, i) => <RememberedLine key={n.id} last={i === last} words={n.body}><SourceTag note={n} /></RememberedLine>)}
    {children.map((k, i) => <ListRow key={k.student} lead={<Initial name={k.name} size={38} />} title={`${k.name}, ${k.skill.toLocaleLowerCase()}`} sub={`${dayShort(k.startsAt, timeZone)}: ${k.note.body}`} right="›" last={ideas.length + i === last} onPress={() => shell.go('student', { student: k.student })} />)}
  </Card>;
}
function RememberedLine({ words, last, children }: React.PropsWithChildren<{ words: string; last: boolean }>) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><T style={{ flex: 1 }}>{words}</T>{children}</View>;
}
