import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../ui/Typography';
import { supabase } from '../auth/client';
import { changeStatusAt, changesService, describePatch, noticeFor, type Change } from './changes';
import { Btn, ui } from './ui';

// FB16 S4c-UI (D8, A5 #4): the owner confirms or declines what coaches changed; a coach sees their own requests with the outcome and next step.
// Time is judged like the database does (24 h, never for phone numbers). Settling happens inside the list call (POST RPC); a failed read says so.
type Client = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type ConfirmChangesProps = { academy: string; side: 'owner' | 'coach'; client?: Client | null; now?: () => Date; hideWhenEmpty?: boolean };
/** The engine: every request, check and message. Shared by this card and the V6 one (src/v6/extra/Staff.tsx). */
export function useChanges({ academy, side, client = supabase as unknown as Client | null, now = () => new Date() }: ConfirmChangesProps) {
  const [rows, setRows] = useState<Change[] | null>(null), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const lock = useRef(false);
  const load = useCallback(async () => { const r = await changesService.fetch(client, academy); if (!r.ok) { setFailed(true); return; } setRows(r.rows); setFailed(false); }, [client, academy]);
  useEffect(() => { setRows(null); setFailed(false); void load(); }, [load]);
  async function decide(c: Change, approve: boolean) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setErr(''); setMsg('');
    try {
      const r = await changesService.decide(client, c.id, approve);
      if (!r.ok) { setErr(r.reason); return; }
      setMsg(r.result === 'approved' ? 'Confirmed. The change is live.' : r.result === 'rejected' ? 'Declined. The old value stays and the coach is told.' : 'You changed it since, so this older request was dropped.');
      await load();
    } finally { lock.current = false; setBusy(false); }
  }
  const owner = side === 'owner', at = now();
  const mine = (rows ?? []).filter(c => owner || c.mine);
  const open = mine.filter(c => noticeFor(c, side, at).open), closed = mine.filter(c => !noticeFor(c, side, at).open && changeStatusAt(c.status, c.createdAt, c.exempt, at) !== 'withdrawn');
  return { rows, failed, setFailed, busy, msg, err, load, decide, owner, at, mine, open, closed };
}
export function ConfirmChangesCard(props: ConfirmChangesProps) {
  const { rows, failed, setFailed, busy, msg, err, load, decide, owner, at, mine, open, closed } = useChanges(props), { side, hideWhenEmpty = false } = props;
  // On Today the card stays quiet: nothing to answer, still loading, or the changes service not available yet all show nothing. The full page says so.
  if (hideWhenEmpty && (failed || rows === null || mine.length === 0)) return null;
  const heading = owner ? 'Confirm changes' : 'Your change requests';
  return <View style={ui.card}>
    <Text accessibilityRole="header" style={ui.title}>{heading}</Text>
    {owner && <Text style={ui.small}>Coaches can ask to change class details, a child’s name or age, or a guardian’s phone. They see their change at once. You confirm or decline; if you do nothing, everything except phone numbers confirms by itself after 24 hours.</Text>}
    {failed ? <><Text style={ui.err} accessibilityRole="alert">Changes could not be loaded.</Text><Btn label="Try again" soft onPress={() => { setFailed(false); void load(); }} /></> : rows === null ? <Text style={ui.small}>Loading…</Text> : <>
      {!!err && <Text style={ui.err} accessibilityRole="alert">{err}</Text>}
      {!!msg && <Text style={ui.ok} accessibilityLiveRegion="polite">{msg}</Text>}
      {mine.length === 0 && <Text style={ui.small}>{owner ? 'Nothing is waiting for you.' : 'No change requests.'}</Text>}
      {open.map(c => { const what = describePatch(c.entity, c.patch); return <View key={c.id} style={ui.row}>
        <Text style={ui.bold}>{owner ? `${c.proposerName || 'A coach'} wants to change ${what}` : `You asked to change ${what}`}</Text>
        <Text style={ui.small}>{noticeFor(c, side, at).text}</Text>
        {owner && <View style={ui.line}><Btn label="Confirm" a11y={`Confirm: ${what}`} disabled={busy} onPress={() => { void decide(c, true); }} /><Btn label="Decline" a11y={`Decline: ${what}`} soft disabled={busy} onPress={() => { void decide(c, false); }} /></View>}
      </View>; })}
      {closed.map(c => <View key={c.id} style={ui.row}><Text style={ui.bold}>{owner ? `${c.proposerName || 'A coach'}: ` : ''}{describePatch(c.entity, c.patch)}</Text><Text style={ui.small}>{noticeFor(c, side, at).text}</Text></View>)}
    </>}
  </View>;
}
