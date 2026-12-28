// What was kept comes back where the coach prepares: "Remember for this class" on Class and Plan (V6.6-CHG-46, 47; the prototype's `remCard`). What it says is decided in src/v6/memory.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Initial, Label, ListRow } from '../../ui/v6/parts';
import { rememberFor, useMemory, type ClassDay, type Memory } from '../memory';
import { SourceTag, dayShort } from '../memory/parts';
import { useShell } from '../shell/context';
import type { OneClass } from './model';

/** No screen waits longer than this for the memory: it opens without it, as V6.5, and what was kept comes by itself. Home waits as long. */
const WAIT_MS = 2500;
export type Kept = Memory & { /** The screen may open: the memory is known, cannot be read, or is late. */ ready: boolean };
export function useKeptOf(batch: string | null | undefined): Kept {
  const memory = useMemory(batch), known = memory.days !== null || memory.failed, [late, setLate] = useState<string | null | undefined>(undefined);
  useEffect(() => { if (batch === undefined || known) return; const timer = setTimeout(setLate, WAIT_MS, batch); return () => clearTimeout(timer); }, [batch, known]);
  return { ...memory, ready: known || (batch !== undefined && late === batch) };
}
/** What was kept before this class, about the children who are in it now. */
export function before(days: readonly ClassDay[], c: Pick<OneClass, 'session' | 'students'>): ClassDay[] {
  const start = Date.parse(c.session.starts_at), here = new Set(c.students.map(s => s.id));
  return days.filter(d => Date.parse(d.startsAt) < start).map(d => ({ ...d, notes: d.notes.filter(n => n.section !== 'student' || (!!n.student && here.has(n.student))) }));
}
/** `under`: room below it, where rows without a margin of their own follow. */
export function Remember({ days, c, timeZone, top, under = 0 }: { days: readonly ClassDay[] | null; c: OneClass; timeZone: string; top?: number; under?: number }) {
  const { t } = useLook(), shell = useShell(), { ideas, children } = useMemo(() => (days && !c.cancelled ? rememberFor(before(days, c), t) : { ideas: [], children: [] }), [days, c, t]), last = ideas.length + children.length - 1;
  if (last < 0) return null;
  return <Card top={top} style={{ marginBottom: under }}><Label>{t('class.remember')}</Label>
    {ideas.map((n, i) => <RememberedLine key={n.id} last={i === last} words={n.body}><SourceTag note={n} /></RememberedLine>)}
    {children.map((k, i) => <ListRow key={k.student} lead={<Initial name={k.name} size={38} />} title={t('class.child-skill', { name: k.name, skill: k.skill.toLocaleLowerCase() })} sub={t('class.kept-on', { date: dayShort(k.startsAt, timeZone), line: k.note.body })} right="›" last={ideas.length + i === last} onPress={() => shell.go('student', { student: k.student })} />)}
  </Card>;
}
function RememberedLine({ words, last, children }: React.PropsWithChildren<{ words: string; last: boolean }>) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><T style={{ flex: 1 }}>{words}</T>{children}</View>;
}
