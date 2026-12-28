// "Originals" of a saved class review (V6-SCR-61, V6-ACT-209): the sound the coach kept on this phone, or that nothing was kept. The sound never leaves the phone (V6-R-77).
import React, { useEffect, useState } from 'react';
import { useOnline } from '../../../ui/useOnline';
import { Btn } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Label, Quiet, Space } from '../../../ui/v6/parts';
import { SoundBar } from '../../record/parts';
import { recordingsChanged, removeRecording, useRecordings, type Recording } from '../../record/recordings';
import type { OnePhone } from '../../record/store';
import { usePhone } from '../../record/store/usePhone';
import { useSounds } from '../../record/check/sounds';
import { useShell } from '../../shell/context';
import { lostConnection } from '../../shell/seenStore';
import { memoryChanged } from '..';
import { useDay } from './parts';

type Kept = { key: string; sounds: { r: Recording; sound: Awaited<ReturnType<OnePhone['sound']>> }[]; /** The phone's store answered: only then "not here" may be said. */ sure: boolean };
export function Originals({ session }: { session: string }) {
  const { t } = useLook(), shell = useShell(), online = useOnline(), day = useDay(), { list, owner } = useRecordings(), phone = usePhone(), sounds = useSounds(), [read, setRead] = useState<Kept | null>(null), [busy, setBusy] = useState(false);
  const own = list?.filter(r => r.purpose === 'review' && r.session_id === session && r.hasSound) ?? null, key = own ? `${session} ${own.map(r => r.id).join()}` : '';
  useEffect(() => { if (!own) return; let live = true; void Promise.all(own.map(async r => ({ r, sound: await phone.sound(r.id) }))).then(async all => { const sure = all.every(s => s.sound) || await phone.can(); if (live) setRead({ key, sounds: all, sure }); }); return () => { live = false; }; }, [key, phone]); // eslint-disable-line react-hooks/exhaustive-deps -- the key says which recordings
  // Not known yet, or not to be read now: nothing is claimed about the sound.
  if (!own || read?.key !== key) return null;
  const here = read.sounds.filter(s => s.sound), elsewhere = here.length < own.length, until = here.map(s => s.sound!.until).sort((a, b) => a - b)[0];
  if (!here.length && elsewhere && !read.sure) return null;
  const remove = async () => {
    if (busy) return; setBusy(true);
    try { for (const s of here) await removeRecording(s.r, { owner, online, sounds }); shell.toast(t('crec.originals-deleted')); } catch (e) { shell.toast(t(!online || lostConnection(e) ? 'rec1.offline' : 'rec1.not-done')); }
    finally { recordingsChanged(); memoryChanged(); setBusy(false); }
  };
  return <Card><Label>{t('crec.originals')}</Label>
    {!own.length ? <Quiet style={{ marginTop: 4 }}>{t('crec.not-kept')}</Quiet> : !here.length ? <Quiet style={{ marginTop: 4 }}>{t('rec1.other-phone')}</Quiet>
      : <>{here.map(({ r, sound }) => <SoundBar key={r.id} sound={sound!.blob} seconds={r.seconds ?? sound!.seconds} />)}<Quiet>{t('crec.on-this-phone', { date: day.short(new Date(until).toISOString()) })}</Quiet>{elsewhere && read.sure && <Quiet style={{ marginTop: 4 }}>{t('rec1.other-phone')}</Quiet>}<Space /><Btn small title={t('crec.delete-originals')} disabled={busy} onPress={() => { void remove(); }} /></>}
  </Card>;
}
