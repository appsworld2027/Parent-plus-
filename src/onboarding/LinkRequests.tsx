// V6-ACT-25, the owner's side. V6 draws no place for it, so it is a self-contained card for the Academy or Notifications screen to show:
//   <LinkRequests client={supabase} academyId={academy.id} />
// It shows nothing when nobody is asking. Approving adds the coach with no class; the owner gives classes as usual.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFeedback } from '../ui/ActionFeedback';
import { Btn, T, v6 } from '../ui/v6/kit';
import { useLook } from '../ui/v6/look';

type Client = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
type Request = { id: string; coach_name: string };

export function LinkRequests({ client, academyId }: { client: Client; academyId: string }) {
  const { lib } = useLook();
  const { show, dismiss } = useFeedback();
  const [rows, setRows] = useState<Request[]>([]), [busy, setBusy] = useState(false);
  async function load() {
    try {
      const r = await client.rpc('list_academy_link_requests', { target_academy: academyId });
      setRows(!r.error && Array.isArray(r.data) ? r.data as Request[] : []);
    } catch { setRows([]); }
  }
  useEffect(() => { void load(); }, [academyId]); // eslint-disable-line react-hooks/exhaustive-deps
  async function decide(request: Request, approve: boolean) {
    setBusy(true); dismiss('v6-link-requests'); // said about an earlier try (QA-DEF-13755)
    let code: string | null = null, full = false;
    try { const r = await client.rpc('decide_academy_link_request', { target_request: request.id, p_approve: approve }); if (r.error) { const e = r.error as { code?: string; message?: string }; code = String(e.code); full = /team is full/i.test(e.message ?? ''); } } catch { code = ''; }
    if (code !== null) show({ kind: 'error', title: lib.text('academy.not-done'), message: lib.text(code !== 'P0409' ? 'b_academy.try-again' : full ? 'academy.team-full' : 'academy.not-set-up-yet'), source: 'v6-link-requests' });
    await load(); setBusy(false);
  }
  if (!rows.length) return null;
  return <View accessibilityRole="list">
    <T accessibilityRole="header" size={15} weight={700} track={-0.01}>{lib.text('academy.coaches-asking-to-join')}</T>
    {/* Only a name the person typed is shown, and e-mail addresses are not yet confirmed (review of #729). */}
    <T size={12.5} color={v6.warn} style={{ marginTop: 4 }}>{lib.text('academy.approve-only-known')}</T>
    {rows.map(r => <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: v6.line }}>
      <T weight={700} style={{ flex: 1 }}>{r.coach_name}</T>
      <Btn small kind="main" title={lib.text('academy.approve')} disabled={busy} onPress={() => { void decide(r, true); }} />
      <Btn small title={lib.text('academy.decline')} disabled={busy} onPress={() => { void decide(r, false); }} style={{ backgroundColor: 'transparent' }} />
    </View>)}
  </View>;
}
