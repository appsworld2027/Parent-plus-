// Recordings and one recording (V6-SCR-58, 59), drawn. What is read, saved and played comes from screens.tsx.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { CaptureMode, CapturePoint } from '../../../contracts/classReview';
import { v6Date } from '../../../ui/v6/dates';
import { Btn, Chip, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Chips, Label, ListRow, Quiet, Together } from '../../../ui/v6/parts';
import { EmptyCard } from '../../../ui/v6/states';
import { kindName } from '../check/model';
import { NoteLine } from '../../memory/parts';
import type { MemoryNote } from '../../memory/rules';
import { SoundBar } from '../parts';
import { ICONS, kindsIn, lineOf, original, place, shownKind, type Recording } from './model';
import { refusal } from './refusal';

/** One recording in a list; My teaching draws it too. */
export function RecordingRow({ r, timezone, last, onOpen }: { r: Recording; timezone: string; last: boolean; onOpen: (id: string) => void }) {
  const { t, c } = useLook();
  return <ListRow item={r.id} lead={<View aria-hidden style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.number, alignItems: 'center', justifyContent: 'center' }}><T weight={700}>{ICONS[shownKind(r)]}</T></View>} title={r.title} sub={lineOf(r, t, timezone)} right="›" last={last} onPress={() => onOpen(r.id)} />;
}
export function ListView({ list, timezone, onOpen, onRecord, onRest }: { list: Recording[]; /** Only what waits on this phone is here: asks for the rest again. */ onRest?: () => void; timezone: string; onOpen: (id: string) => void; onRecord: () => void }) {
  const { t, c } = useLook(), [picked, setPicked] = useState<CaptureMode | 'all'>('all'), kinds = kindsIn(list), kind = picked !== 'all' && kinds.includes(picked) ? picked : 'all', shown = kind === 'all' ? list : list.filter(r => shownKind(r) === kind);
  if (!list.length) return <EmptyCard icon="🎙" title={t('recs.empty')} message={t('recs.empty-message')} action={t('recs.empty-action')} onPress={onRecord} />;
  return <><Chips><Chip title={t('recs.all')} on={kind === 'all'} onPress={() => setPicked('all')} />{kinds.map(k => <Chip key={k} title={kindName(k, t)} on={kind === k} onPress={() => setPicked(k)} />)}</Chips>
    {shown.map((r, i) => <RecordingRow key={r.id} r={r} timezone={timezone} last={i === shown.length - 1} onOpen={onOpen} />)}{onRest && <Together style={{ marginTop: 12 }}><Quiet>{t('recs.only-waiting')}</Quiet><Btn small title={t('shell.try-again')} onPress={onRest} /></Together>}</>;
}

/** A key point as a kept line of the memory: the same line with the same source everywhere. */
const asNote = (p: CapturePoint, id: string): MemoryNote => ({ id, section: 'class', student: null, studentName: null, activity: null, worked: null, body: p.body, source: p.source, quote: p.quote ?? null, at: p.at_seconds ?? null, edited: false, safety: null, capture: null, created: '', skills: [], theme: null, mine: true });
export type OneViewProps = { r: Recording; /** The sound on this phone; null: it is not here. */ sound: Blob | null; timezone: string; busy: boolean; onDownload: () => void; onRemoveSound: () => void; onDelete: () => void; /** For a recording the server refused later on. */ onOnlyWords?: () => void; /** Refused for a child who was not in the class. */ onWithoutChild?: () => void; onAgain: () => void; /** To the picture a parent has, where it can be taken back. */ onShared?: (share: string) => void };
export function OneView({ r, sound, timezone, busy, onDownload, onRemoveSound, onDelete, onOnlyWords, onWithoutChild, onAgain, onShared }: OneViewProps) {
  const { t, c } = useLook(), [asking, setAsking] = useState<'sound' | 'all' | null>(null), video = r.mode === 'video', here = r.hasSound && !!sound, pdf = r.mode === 'file' && !/^audio\//.test(sound?.type ?? ''), date = r.startsAt && v6Date(r.startsAt, { timeZone: timezone, year: false });
  return <>
    {r.state === 'refused' && <Card><View role="alert"><T weight={700}>{t('rec1.refused')}</T><Quiet style={{ marginTop: 2 }}>{t(refusal(r.hint))}</Quiet></View><Together style={{ marginTop: 10 }}>{r.hint === 'child' && onWithoutChild && <Btn small kind="main" title={t('rec1.without-child')} disabled={busy} onPress={onWithoutChild} />}{r.hint === 'agreement' && onOnlyWords ? <Btn small kind="main" title={t('check.only-my-words')} disabled={busy} onPress={onOnlyWords} /> : <Btn small kind={r.hint === 'child' ? undefined : 'main'} title={t('rec1.again')} disabled={busy} onPress={onAgain} />}</Together></Card>}
    {r.hasSound && <Card>{here ? pdf ? <T style={{ textAlign: 'center' }}>{`📄 ${r.title}`}</T> : <SoundBar sound={sound} seconds={r.seconds ?? 0} /> : <Quiet>{t('rec1.other-phone')}</Quiet>}</Card>}
    {r.points.length > 0 && <Card><Label>{t('rec1.key-points')}</Label>{r.points.map((p, i) => <NoteLine key={i} note={asNote(p, String(i))} last={i === r.points.length - 1} />)}</Card>}
    {!!r.words && <Card><Label>{t(r.withAi ? 'rec1.by-ai' : 'rec1.your-words')}</Label><T style={{ marginTop: 6 }}>{r.words}</T></Card>}
    <Card><ListRow title={place(r, t)} sub={r.className && date ? `${r.className}, ${date}` : t('rec1.for')} /><ListRow last title={r.hasSound && !here ? video ? t('rec1.video-gone') : kindName(r.mode, t) : t(original(r))} sub={r.state === 'waiting' ? t('rec1.waits') : t(r.share ? 'rec1.shared' : 'rec1.not-shared')} {...(r.share && onShared && { right: '›', onPress: () => onShared(r.share!) })} /></Card>
    {asking ? <Card><T weight={700}>{t(asking === 'sound' ? 'rec1.ask-original' : 'rec1.ask-delete')}</T><Quiet color={c.muted}>{t(asking === 'sound' ? 'rec1.ask-original-message' : 'rec1.ask-delete-message')}</Quiet><Together style={{ marginTop: 10 }}><Btn small disabled={busy} title={t(asking === 'sound' ? 'rec1.yes-original' : 'rec1.delete')} onPress={() => { const then = asking === 'sound' ? onRemoveSound : onDelete; setAsking(null); then(); }} /><Btn small kind="main" title={t('rec1.cancel')} onPress={() => setAsking(null)} /></Together></Card>
      : <Together style={{ marginTop: 11 }}>{here && !video && <Btn small title={t('check.download')} onPress={onDownload} />}{here && r.state === 'saved' && <Btn small kind="ghost" title={t(video ? 'rec1.remove-sound' : 'rec1.remove-original')} disabled={busy} onPress={() => setAsking('sound')} />}<Btn small kind="ghost" title={t('rec1.delete')} disabled={busy} onPress={() => setAsking('all')} /></Together>}
  </>;
}
