// Routes `recs` and `rec1` (V6-SCR-58, 59): the coach's own recordings, and one of them. V6-ACT-101 to 105.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { useOnline } from '../../../ui/useOnline';
import { useLook } from '../../../ui/v6/look';
import { v6Date } from '../../../ui/v6/dates';
import { EmptyCard, ErrorCard, Loading } from '../../../ui/v6/states';
import { memoryChanged } from '../../memory';
import { dropCapture, queuedCaptures, resendCapture, useKept } from '../../outbox';
import { onlyWords, withoutChild, type CaptureData } from '../../outbox/capture';
import { Page } from '../../shell/Frame';
import { useShell } from '../../shell/context';
import type { CaptureOut } from '../../../contracts/classReview';
import type { Params } from '../../shell/nav';
import { lostConnection } from '../../shell/seenStore';
import { seen, useReturned } from '../../shell/seen';
import { download } from '../check/download';
import { useSounds } from '../check/sounds';
import { recordingsChanged, useRecordingsChanged } from './changed';
import { shownNow, type Recording } from './model';
import { takeAway, takeSound } from './remove';
import { deleteRecording, loadRecordings, soundRemoved } from './service';
import { ListView, OneView } from './views';

type Queued = CaptureData & { state: 'waiting' | 'refused' };
export function useRecordings() {
  const auth = useAuth(), academy = auth.academy?.id ?? '', owner = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata', key = `${owner} ${academy}`, changed = useRecordingsChanged(), kept = useKept('capture'), returned = useReturned(), [turn, setTurn] = useState(0);
  const [read, setRead] = useState<{ key: string; list: Recording[]; part: boolean; queued: Queued[] } | null>(null), known = useRef<{ key: string; rows: readonly CaptureOut[] | null }>({ key: '', rows: null }), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!academy || !owner) return; let live = true;
    // What waits on this phone can be shown without the server, but never as if it were everything.
    void Promise.all([seen.read(`recordings ${key}`, () => loadRecordings(academy)).catch(() => null), queuedCaptures(owner, academy).catch(() => [])]).then(([rows, queued]) => {
      if (!live) return; const now = shownNow(rows, queued, known.current.key === key ? known.current.rows : null); if (now) { known.current = { key, rows: now.rows }; setRead({ key, list: now.list, part: now.part, queued }); } else setRead(null); setFailed(!now);
    });
    return () => { live = false; };
  }, [academy, owner, key, changed, kept, returned, turn]);
  const mine = read?.key === key ? read : null; return { list: mine?.list ?? null, queued: mine?.queued ?? [], part: !!mine?.part, failed: failed && !mine, again: useCallback(() => setTurn(n => n + 1), []), timezone, owner, academy };
}
type Around = { owner: string; online: boolean; sounds: Pick<ReturnType<typeof useSounds>, 'removeSound'> };
const taking = (id: string, { owner, online, sounds }: Around) => ({ online, phone: () => sounds.removeSound(id), server: () => deleteRecording(id), queue: () => dropCapture(owner, id), flag: () => soundRemoved(id) });
/** Takes a recording away everywhere: the sound on this phone, what still waits here, and the server's row. */
export const removeRecording = (r: Pick<Recording, 'id' | 'state' | 'hasSound' | 'share'>, around: Around): Promise<void> => takeAway(r, taking(r.id, around));
export function Recordings() {
  const { t } = useLook(), shell = useShell(), { list, part, failed, again, timezone } = useRecordings();
  return <Page title={t('recs.recordings')} sub={t('recs.only-you')}>{failed ? <ErrorCard onRetry={again} /> : !list ? <Loading /> : <ListView list={list} onRest={part ? again : undefined} timezone={timezone} onOpen={id => shell.go('rec1', { id })} onRecord={() => shell.record()} />}</Page>;
}
export function OneRecording({ params }: { params: Params }) {
  const { t } = useLook(), shell = useShell(), online = useOnline(), { list, queued, part, failed, again, timezone, owner } = useRecordings(), r = list?.find(x => x.id === params.id) ?? null, id = r?.id ?? '', hasSound = !!r?.hasSound;
  const sounds = useSounds(), [sound, setSound] = useState<Blob | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { setSound(null); if (!id || !hasSound) return; let live = true; void sounds.soundOf(id).catch(() => null).then(s => { if (live) setSound(s); }); return () => { live = false; }; }, [id, hasSound, sounds]);
  if (failed || (part && !r)) return <Page title={t('rec1.recording')}><ErrorCard onRetry={again} /></Page>; if (!list) return <Page title={t('rec1.recording')}><Loading /></Page>;
  if (!r) return <Page title={t('rec1.recording')}><EmptyCard icon="🎙" title={t('rec1.gone')} message={t('recs.empty-message')} /></Page>;
  const data = queued.find(q => q.capture.id === r.id) ?? null, words = data && onlyWords(data);
  /** One change at a time. What failed changed nothing, and it says so. */
  const change = async (work: () => Promise<unknown>, then: () => void) => {
    if (busy) return; setBusy(true);
    try { await work(); recordingsChanged(); memoryChanged(); then(); } catch (e) { shell.toast(t(!online || lostConnection(e) ? 'rec1.offline' : (e as { hint?: string }).hint === 'shared' ? 'rec1.take-back-first' : 'rec1.not-done')); } finally { setBusy(false); }
  };
  const remove = () => removeRecording(r, { owner, online, sounds });
  return <Page title={r.title} sub={v6Date(r.at, { timeZone: timezone, year: false })}><OneView r={r} sound={sound} timezone={timezone} busy={busy} onDownload={() => { if (sound && r.mode !== 'video') download(sound, r.title); }}
    onRemoveSound={() => { void change(async () => { await takeSound(taking(r.id, { owner, online, sounds })); }, () => shell.toast(t('rec1.removed'))); }} onDelete={() => { void change(remove, () => { shell.toast(t('rec1.deleted')); shell.back(); }); }}
    onOnlyWords={words && (words.capture.words || words.lines.length || words.reflections.length) ? () => { void change(async () => { await sounds.removeSound(r.id).catch(e => { if (hasSound) throw e; }); await resendCapture(owner, r.id, words); }, shell.back); } : undefined}
    onWithoutChild={() => { if (data) void change(() => resendCapture(owner, r.id, withoutChild(data)), () => shell.toast(t('saved.title'))); }} onShared={share => shell.go('shr1', { share })} onAgain={() => { if (data) void change(() => resendCapture(owner, r.id, data), () => shell.toast(t('saved.title'))); }} /></Page>;
}
