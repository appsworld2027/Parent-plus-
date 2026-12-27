// "Let coaches find my academy", a Settings row V6 does not draw (P280 finding 7; ruling P125, 23 Dec 2026): its search shows only academies that
// chose to be found. Off until the owner says so. A coach who finds it sees the name and area, and the owner still decides who joins.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { appRole } from '../../auth/role';
import { Btn, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ListRow, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { useRead } from './notifRead';

export function Found() {
  const { t } = useLook(), { academy } = useAuth(), owner = !!academy && appRole(academy) === 'Owner', id = owner ? academy.id : '';
  const read = useRead(id, async () => {
    if (!id) return null;
    const r = await supabase!.from('academies').select('discoverable,area').eq('id', id).maybeSingle(); if (r.error) throw r.error;
    const v = r.data as { discoverable?: unknown; area?: unknown } | null; return { on: v?.discoverable === true, area: typeof v?.area === 'string' ? v.area : '' };
  });
  const [open, setOpen] = useState(false), [area, setArea] = useState(''), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), lock = useRef(false);
  if (!owner) return null;
  const now = read.value, close = () => { if (!busy) setOpen(false); };
  const show = () => { if (!now) { read.reload(); return; } setArea(now.area); setFailed(false); setOpen(true); }; // not read yet: ask again, never guess
  const save = async (on: boolean) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFailed(false);
    let ok = false; try { ok = !(await supabase!.rpc('academy_set_discovery', { p_discoverable: on, p_area: on ? area.trim() : null })).error; } catch { /* said below */ }
    lock.current = false; setBusy(false); setFailed(!ok); if (ok) setOpen(false); read.reload();
  };
  return <View testID="v6-found"><ListRow plain={t('settings.found')} right={now ? t(now.on ? 'settings.found-on' : 'settings.found-off') : undefined} sub={read.failed ? t('settings.not-read') : undefined} onPress={show} />
    <Sheet visible={open} title={t('settings.found')} onClose={close}><Quiet style={{ marginTop: 6, marginBottom: 12 }}>{t(now?.on ? 'settings.found-is-on' : 'settings.found-is-off')}</Quiet>
      {!now?.on && <FieldBox label={t('settings.found-area')} value={area} onChangeText={setArea} maxLength={60} style={{ marginBottom: 12 }} />}
      <Btn kind="main" title={t(now?.on ? 'settings.found-stop' : 'settings.found-start')} disabled={busy || (!now?.on && [...area.trim()].length < 2)} onPress={() => { void save(!now?.on); }} />
      <Btn kind="ghost" style={{ marginTop: 10 }} title={t('settings.found-not-now')} disabled={busy} onPress={close} />
      {failed && <Quiet style={{ marginTop: 8 }}>{t('settings.found-failed')}</Quiet>}</Sheet></View>;
}
