// Recordings and one recording (V6-SCR-58, 59), drawn. What is read, saved and played comes from screens.tsx.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { CaptureMode, CapturePoint } from '../../../contracts/classReview';
import { v6Date } from '../../../ui/v6/dates';
import { Btn, Chip, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Chips, Label, ListRow, Mark, Quiet, Together } from '../../../ui/v6/parts';
import { EmptyCard } from '../../../ui/v6/states';
import { kindName } from '../check/model';
import { SoundBar, SourceLabel } from '../parts';
import { ICONS, byAi, kindsIn, lineOf, original, place, refusal, shownKind, type Recording } from './model';

export function ListView({ list, timezone, onOpen, onRecord }: { list: Recording[]; timezone: string; onOpen: (id: string) => void; onRecord: () => void }) {
  const { t } = useLook(), [picked, setPicked] = useState<CaptureMode | 'all'>('all'), kinds = kindsIn(list), kind = picked !== 'all' && kinds.includes(picked) ? picked : 'all', shown = kind === 'all' ? list : list.filter(r => shownKind(r) === kind);
  if (!list.length) return <EmptyCard icon="🎙" title={t('recs.empty')} message={t('recs.empty-message')} action={t('recs.empty-action')} onPress={onRecord} />;
  return <><Chips><Chip title={t('recs.all')} on={kind === 'all'} onPress={() => setPicked('all')} />{kinds.map(k => <Chip key={k} title={kindName(k, t)} on={kind === k} onPress={() => setPicked(k)} />)}</Chips>
    {shown.map((r, i) => <ListRow key={r.id} item={r.id} lead={<Mark tone="number" size={14}>{ICONS[shownKind(r)]}</Mark>} title={r.title} sub={lineOf(r, t, timezone)} right="›" last={i === shown.length - 1} onPress={() => onOpen(r.id)} />)}</>;
}

/** One key point: the line, where it came from, and behind that the words. */
function PointLine({ p, last }: { p: CapturePoint; last: boolean }) {
  const { t, c } = useLook(), [open, setOpen] = useState(false), idea = p.source === 'ai_idea', label = idea ? <View style={{ borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 }}><T size={11.5} weight={600} line={1.2} color={c.warn}>{t('rec1.idea-added') + (p.quote ? ' ⌄' : '')}</T></View> : <SourceLabel source={p.source} />;
  return <View style={{ paddingTop: 9, paddingBottom: last ? 0 : 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><T>{p.body}</T>
    {p.quote ? <><Pressable accessibilityRole="button" aria-expanded={open} accessibilityState={{ expanded: open }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => setOpen(o => !o)} style={{ alignSelf: 'flex-start', marginTop: 4, paddingVertical: 3, flexDirection: 'row' }}>{idea ? label : <View style={{ borderRadius: 8, backgroundColor: c.said, paddingVertical: 4, paddingHorizontal: 8 }}><T size={11.5} weight={600} line={1.2} color={c.saidInk}>{`${t(p.source === 'ai_heard' ? 'rec.source-ai-heard' : 'rec.source-moment')} ⌄`}</T></View>}</Pressable>
      {open && <View style={{ borderLeftWidth: 3, borderLeftColor: idea ? c.warn : c.main, paddingVertical: 2, paddingLeft: 10, marginTop: 8 }}><T size={13} line={1.45} color={c.date}>{t(idea ? 'rec1.because' : 'rec1.quote', { words: p.quote })}</T></View>}</> : <View style={{ flexDirection: 'row', marginTop: 4 }}>{label}</View>}</View>;
}
export type OneViewProps = { r: Recording; /** The sound on this phone; null: it is not here. */ sound: Blob | null; timezone: string; busy: boolean; onDownload: () => void; onRemoveSound: () => void; onDelete: () => void; /** For a recording the server refused later on. */ onOnlyWords: () => void; onAgain: () => void };
export function OneView({ r, sound, timezone, busy, onDownload, onRemoveSound, onDelete, onOnlyWords, onAgain }: OneViewProps) {
  const { t, c } = useLook(), [asking, setAsking] = useState<'sound' | 'all' | null>(null), video = r.mode === 'video', here = r.hasSound && !!sound, pdf = r.mode === 'file' && !/^audio\//.test(sound?.type ?? ''), date = r.startsAt && v6Date(r.startsAt, { timeZone: timezone, year: false });
  return <>
    {r.state === 'refused' && <Card><View role="alert"><T weight={700}>{t('rec1.refused')}</T><Quiet style={{ marginTop: 2 }}>{t(refusal(r.hint))}</Quiet></View><Together style={{ marginTop: 10 }}>{r.hint === 'agreement' ? <Btn small kind="main" title={t('check.only-my-words')} disabled={busy} onPress={onOnlyWords} /> : <Btn small kind="main" title={t('rec1.again')} disabled={busy} onPress={onAgain} />}</Together></Card>}
    {r.hasSound && <Card>{here ? pdf ? <T style={{ textAlign: 'center' }}>{`📄 ${r.title}`}</T> : <SoundBar sound={sound} seconds={r.seconds ?? 0} /> : <Quiet>{t('rec1.other-phone')}</Quiet>}</Card>}
    {r.points.length > 0 && <Card><Label>{t('rec1.key-points')}</Label>{r.points.map((p, i) => <PointLine key={i} p={p} last={i === r.points.length - 1} />)}</Card>}
    {!!r.words && <Card><Label>{t(byAi(r) ? 'rec1.by-ai' : 'rec1.your-words')}</Label><T style={{ marginTop: 6 }}>{r.words}</T></Card>}
    <Card><ListRow title={place(r, t)} sub={r.className && date ? t('check.class-line', { className: r.className, date }) : t('rec1.for')} /><ListRow last title={t(original(r))} sub={r.state === 'waiting' ? t('rec1.waits') : t(r.share ? 'rec1.shared' : 'rec1.not-shared')} /></Card>
    {asking ? <Card><T weight={700}>{t(asking === 'sound' ? 'rec1.ask-original' : 'rec1.ask-delete')}</T><Quiet color={c.muted}>{t(asking === 'sound' ? 'rec1.ask-original-message' : 'rec1.ask-delete-message')}</Quiet><Together style={{ marginTop: 10 }}><Btn small disabled={busy} title={t(asking === 'sound' ? 'rec1.yes-original' : 'rec1.delete')} onPress={() => { const then = asking === 'sound' ? onRemoveSound : onDelete; setAsking(null); then(); }} /><Btn small kind="main" title={t('rec1.cancel')} onPress={() => setAsking(null)} /></Together></Card>
      : <Together style={{ marginTop: 11 }}>{here && !video && <Btn small title={t('check.download')} onPress={onDownload} />}{here && r.state === 'saved' && <Btn small kind="ghost" title={t(video ? 'rec1.remove-sound' : 'rec1.remove-original')} disabled={busy} onPress={() => setAsking('sound')} />}<Btn small kind="ghost" title={t('rec1.delete')} disabled={busy} onPress={() => setAsking('all')} /></Together>}
  </>;
}
