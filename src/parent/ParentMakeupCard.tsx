// #119 (S-35 parent leg): shows make-up requests for the selected child's connected academies and lets the parent accept a proposed slot.
// Reads ONLY rows allowed by RLS (`makeup_requests_read` and `makeup_slots_parent_read`) and double-filters by active link client-side.
// Uses the existing `acceptMakeup` RPC helper (src/classes/makeup.ts). Fails closed and stays hidden when there are no requests.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { acceptMakeup, type RpcLike } from '../classes/makeup';
import { localParts } from '../classes/model';
import { zoneName } from '../shared/zoneName';
import type { CoachLink } from './model';

export const MAKEUP_TITLE = 'Make-up classes';

type MakeupRow = {
  id: string;
  academy_id: string;
  student_id: string;
  reason: 'excused' | 'cancelled';
  status: 'requested' | 'proposed' | 'accepted' | 'expired';
  slot_id: string | null;
  expires_at: string | null;
  slot_starts_at: string | null;
  academy_name: string;
};

type MakeupClient = RpcLike & {
  from?: (table: string) => {
    select: (cols: string) => {
      in: (col: string, vals: string[]) => {
        order: (col: string, opts: { ascending: boolean }) => PromiseLike<{ data: unknown; error: unknown }>;
      };
    };
  };
};

type Props = {
  client: MakeupClient | null | undefined;
  links: Pick<CoachLink, 'academy_id' | 'student_id' | 'academy_name' | 'active'>[];
  childName: string;
  timezone?: string;
};

const notInstalled = (e: unknown) => {
  const code = (e as { code?: unknown } | null)?.code;
  return code === 'PGRST205' || code === '42P01' || code === '42501';
};

export function ParentMakeupCard({ client, links, childName, timezone = 'Asia/Kolkata' }: Props) {
  const [rows, setRows] = useState<MakeupRow[] | null | 'failed' | 'loading'>('loading');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const request = useRef(0);

  const activeLinks = links.filter(l => l.active);
  const linkKey = activeLinks.map(l => `${l.academy_id}:${l.student_id}`).sort().join(',');

  const load = useCallback(async () => {
    const mine = ++request.current;
    if (!client?.from || !activeLinks.length) { setRows(null); return; }
    setRows('loading');
    try {
      const studentIds = [...new Set(activeLinks.map(l => l.student_id))];
      const r = await client
        .from('makeup_requests')
        .select('id,academy_id,student_id,reason,status,slot_id,expires_at')
        .in('student_id', studentIds)
        .order('requested_at', { ascending: false });
      if (mine !== request.current) return;
      if (r.error) { setRows(notInstalled(r.error) ? null : 'failed'); return; }
      const raw = (Array.isArray(r.data) ? r.data : []) as Record<string, unknown>[];
      const matched = raw.filter(row =>
        typeof row?.id === 'string' &&
        activeLinks.some(l => l.academy_id === row.academy_id && l.student_id === row.student_id)
      );
      if (!matched.length) { setRows([]); return; }

      const slotIds = [...new Set(matched.map(x => x.slot_id).filter((v): v is string => typeof v === 'string' && v.length > 0))];
      const slotMap = new Map<string, string>();
      if (slotIds.length > 0) {
        const sr = await client
          .from('makeup_slots')
          .select('id,starts_at')
          .in('id', slotIds)
          .order('starts_at', { ascending: true });
        if (!sr.error && Array.isArray(sr.data)) {
          for (const sl of sr.data as Record<string, unknown>[]) {
            if (typeof sl?.id === 'string' && typeof sl?.starts_at === 'string') {
              slotMap.set(sl.id, sl.starts_at);
            }
          }
        }
      }
      if (mine !== request.current) return;
      setRows(matched.map(row => {
        const link = activeLinks.find(l => l.academy_id === row.academy_id && l.student_id === row.student_id);
        const slotId = typeof row.slot_id === 'string' ? row.slot_id : null;
        return {
          id: row.id as string,
          academy_id: row.academy_id as string,
          student_id: row.student_id as string,
          reason: row.reason === 'cancelled' ? 'cancelled' : 'excused',
          status: (['requested', 'proposed', 'accepted', 'expired'].includes(String(row.status)) ? row.status : 'requested') as MakeupRow['status'],
          slot_id: slotId,
          expires_at: typeof row.expires_at === 'string' ? row.expires_at : null,
          slot_starts_at: slotId ? (slotMap.get(slotId) ?? null) : null,
          academy_name: link?.academy_name ?? '',
        };
      }));
    } catch {
      if (mine === request.current) setRows('failed');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, linkKey]);

  useEffect(() => { void load(); return () => { request.current++; }; }, [load]);

  async function accept(row: MakeupRow) {
    if (busyId) return;
    setBusyId(row.id);
    setNotice('');
    const res = await acceptMakeup(client, row.id);
    setBusyId(null);
    if (res.ok) {
      setNotice('Make-up class confirmed.');
      void load();
    } else {
      setNotice(res.reason);
    }
  }

  if (rows === null || rows === 'loading') return null;
  if (Array.isArray(rows) && rows.length === 0) return null;

  return <View style={s.wrap} testID="parent-makeup">
    <Text accessibilityRole="header" style={s.title}>{MAKEUP_TITLE}</Text>
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.body}>{notice}</Text>}
    {rows === 'failed' ? <View style={s.card}>
      <Text style={s.body}>Make-up classes could not be loaded for {childName}.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Retry make-up classes" onPress={() => { void load(); }} style={s.button}>
        <Text style={s.buttonText}>Retry make-up classes</Text>
      </Pressable>
    </View> : rows.map(row => {
      const slotLabel = row.slot_starts_at ? `${localParts(row.slot_starts_at, timezone).date} · ${localParts(row.slot_starts_at, timezone).time.slice(0, 5)} ${zoneName(timezone)}` : null;
      const statusText = row.status === 'requested' ? 'Waiting for your coach to suggest a slot.'
        : row.status === 'proposed' ? (slotLabel ? `Coach suggested ${slotLabel}.` : 'Your coach suggested a make-up slot.')
        : row.status === 'accepted' ? (slotLabel ? `Confirmed for ${slotLabel}.` : 'Make-up class confirmed.')
        : 'This proposal has expired.';
      return <View key={row.id} style={s.card}>
        <Text style={s.cardTitle}>{row.academy_name || 'Make-up class'} · {row.reason === 'cancelled' ? 'Cancelled class' : 'Excused absence'}</Text>
        <Text style={s.body}>{statusText}</Text>
        {row.status === 'proposed' && <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Accept make-up for ${childName}`}
          accessibilityState={{ disabled: busyId === row.id }}
          disabled={busyId === row.id}
          onPress={() => { void accept(row); }}
          style={[s.button, busyId === row.id && { opacity: 0.6 }]}
        >
          <Text style={s.buttonText}>{busyId === row.id ? 'Confirming…' : 'Accept make-up'}</Text>
        </Pressable>}
      </View>;
    })}
  </View>;
}

const s = StyleSheet.create({
  wrap: { marginTop: 12, gap: 8 },
  title: { color: c.text, fontSize: 15, fontWeight: prototypeWeight(700) },
  card: { backgroundColor: c.surface, borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: c.border },
  cardTitle: { color: c.text, fontSize: 14, fontWeight: prototypeWeight(600) },
  body: { color: c.muted, fontSize: 13 },
  button: { backgroundColor: c.text, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  buttonText: { color: c.background, fontSize: 13, fontWeight: prototypeWeight(700) },
});
