// All results of all classes in one table, and its export through the phone's own share sheet: numbers only.
import React, { useEffect, useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { type Book, COST, csv, rowsOfAll, STAYS } from '../../compare/book';
import { NAME } from '../../compare/engines';
import { clock } from '../../compare/piece';
import type { ClassInfo, CompareRow, Recorder } from '../../core/types';
import { day } from '../../report/words';
import { Button, c, P, s, Say, Text } from '../kit';

const COLUMNS: [string, number, (r: CompareRow, name: string) => string][] = [
  ['Class', 150, (_r, name) => name], ['Piece', 110, r => `${clock(r.from)} to ${clock(r.to)}`], ['Engine', 150, r => NAME[r.engine]], ['Result', 150, r => (r.ok ? (r.winner ? 'Winner' : 'Done') : r.why ?? 'Failed')],
  ['Seconds', 80, r => seconds(r.ms)], ['Doubtful', 85, r => known(r.doubtful)], ['Wrong words', 80, r => (r.wrongPercent === null ? '–' : `${r.wrongPercent} %`)], ['Names right', 80, r => (r.namesSaid === null ? '–' : `${r.namesRight} of ${r.namesSaid}`)], ['Cost', 60, r => COST[r.cost]], ['Where', 130, r => STAYS[r.stays]],
];
const known = (n: number | null) => (n === null ? '–' : String(n)), seconds = (ms: number | null) => (ms === null ? '–' : (ms / 1000).toFixed(1));

export function Table({ recorder, book }: { recorder: Recorder; /** Read again when it changes. */ book: Book }) {
  const [all, setAll] = useState<{ rows: CompareRow[]; names: Map<string, string> } | null>(null), [unsent, setUnsent] = useState(false);
  useEffect(() => {
    let live = true;
    const name = async (id: string) => { try { const i = JSON.parse((await recorder.read(id, 'class.json')) ?? 'null') as ClassInfo | null; return i?.name ? `${i.name}, ${day(i.startedAt)}` : id; } catch { return id; } };
    void (async () => { const rows = await rowsOfAll(recorder), ids = [...new Set(rows.map(r => r.classId))], names = await Promise.all(ids.map(name)); if (live) setAll({ rows, names: new Map(ids.map((id, i) => [id, names[i]])) }); })();
    return () => { live = false; };
  }, [recorder, book]);
  if (!all) return <P small>Opening…</P>; if (!all.rows.length) return <P>Nothing was compared yet.</P>;
  const cell = (key: string | number, text: string, width: number, head: boolean) => <View key={key} role={head ? 'columnheader' : 'cell'} style={{ width, padding: 6 }}><Text style={[s.small, { color: c.text }, head && s.bold]}>{text}</Text></View>;
  return <View style={s.stack}>
    <ScrollView horizontal><View role="table" aria-label="All results"><View role="row" style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.outline }}>{COLUMNS.map(([name, width]) => cell(name, name, width, true))}</View>
      {all.rows.map((r, i) => <View key={i} role="row" style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border }}>{COLUMNS.map(([name, width, of]) => cell(name, of(r, all.names.get(r.classId) ?? r.classId), width, false))}</View>)}</View></ScrollView>
    <P small>A dash means: not known. The export holds the numbers only: no sound, no words, no names.</P>
    <Button label="Export the table" onPress={() => { setUnsent(false); void Promise.resolve().then(() => Share.share({ message: csv(all.rows), title: 'Class listener, comparison' })).catch(() => setUnsent(true)); }} />
    <Say tone="bad">{unsent ? 'The table could not be shared.' : null}</Say></View>;
}
