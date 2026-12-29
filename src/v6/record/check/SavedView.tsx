// "Saved" (V6-SHT-26): where each part of a recording went. The picture is gone by now.
import React from 'react';
import { View } from 'react-native';
import { Btn, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { v6Date } from '../../../ui/v6/dates';
import { ListRow, Mark } from '../../../ui/v6/parts';
import { KEPT } from '../../outbox';
import type { CaptureData } from '../../outbox/capture';
import { CaptureSheet } from '../parts';
import { refusal } from '../recordings/refusal';
import type { Later, Saved } from './save';

type Props = { data: CaptureData; saved: Saved | Later; ai: boolean; timezone: string; names: string[]; /** Only a sound the coach recorded or chose, still in memory: never a video or a photo. */ onDownload?: () => void; onDone: () => void; onSee: () => void; /** Lane G: "Picture shared with …". */ shared?: React.ReactNode; /** It is with the parent now. */ pictureShared?: 'shared' | 'unknown'; /** "Then and now" of the one child it is about. */ progress?: React.ReactNode };
export function SavedView({ data, saved, ai, timezone, names, onDownload, onDone, onSee, shared, pictureShared, progress }: Props) {
  const { t, c } = useLook(), no = saved.how === 'refused', waits = saved.how === 'kept' || no, { capture: k, shown } = data, date = v6Date(shown.startsAt, { timeZone: timezone, year: false }), points = k.points?.length ?? 0, video = k.mode === 'video', noted = data.lines.length + data.reflections.length > 0;
  const link = saved.how === 'refused' ? t(refusal(saved.hint)) : saved.how === 'kept' ? t(KEPT()) : !noted || !date ? null : saved.state === 'joined' ? t('saved.joined', { date }) : saved.state === 'waiting' ? t('saved.waiting', { date }) : null, several = names.length > 1 ? t('saved.and', { first: names.slice(0, -1).join(', '), last: names[names.length - 1] }) : names[0] ?? '';
  const where = k.purpose === 'student' && data.lines.some(l => l.student) ? [t('saved.on-page', { names: several }), link ?? t('saved.with-recording')] : k.purpose === 'class' ? [t('saved.with-class', { className: shown.className ?? '' }), link ?? t('saved.with-recording')] : k.purpose === 'me' ? [t('saved.in-teaching'), link ?? t('saved.only-you')] : [t('saved.in-recordings'), waits ? link! : t(k.purpose === 'student' ? 'saved.only-you' : 'saved.not-linked')];
  // Not saved yet: said as it is, with where it will go (15104).
  const goes = where[0] === t('saved.in-recordings') ? t('saved.for-recordings') : k.purpose === 'student' ? t('saved.for-page', { names: several }) : k.purpose === 'class' ? t('saved.for-class', { className: shown.className ?? '' }) : t('saved.for-teaching');
  const rows: [string, string, string][] = waits ? [['✎', t(ai ? 'saved.your-notes' : 'check.your-words'), link!], ...(no ? [] : [['↳', goes, t('saved.when-saved')] as [string, string, string]])] : [
    ...(k.words || points ? [['✎', t(ai ? 'saved.notes' : 'saved.words'), ai ? points ? t(points === 1 ? 'saved.with-ai-one' : 'saved.with-ai-many', { count: points }) : t('saved.with-ai') : t('saved.as-written')] as [string, string, string]] : []), ...(k.activity_name ? [['🎯', k.activity_name, t('saved.activity-waits')] as [string, string, string]] : []), ['↳', where[0], where[1]],
  ];
  const original: [string, string, string] | null = k.mode === 'text' ? null : [video || k.mode === 'photo' ? '🗑' : '🔒', t(video ? (k.has_sound ? 'saved.video-sound' : 'saved.video') : k.mode === 'photo' ? 'saved.photo' : k.has_sound ? 'saved.original' : 'saved.no-original'), t(k.has_sound ? 'saved.on-device' : onDownload ? 'saved.gone-on-close' : pictureShared === 'shared' ? 'saved.notes-and-picture' : waits || pictureShared ? 'saved.notes-stay' : 'saved.only-notes')], line = ([icon, title, sub]: [string, string, string], last: boolean) => <ListRow key={title} lead={<Mark>{icon}</Mark>} title={title} sub={sub} last={last} />;
  return <CaptureSheet size="full" title={t(waits ? 'saved.not-yet' : 'saved.title')} step={2} at="saved" testID="v6-check-saved" onClose={onDone} foot={<><Btn kind="main" wide stays title={t('saved.done')} onPress={onDone} /><View style={{ flexDirection: 'row', gap: 8 }}><Btn title={t('saved.see')} onPress={onSee} style={{ flex: 1 }} />{!!onDownload && !k.has_sound && <Btn title={t('check.download')} onPress={onDownload} style={{ flex: 1 }} />}</View></>}>
    <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}><View aria-hidden style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: waits ? c.warnBox : c.good, alignItems: 'center', justifyContent: 'center' }}><T size={30} weight={800} color={c.onGood}>{waits ? '⏳' : '✓'}</T></View><T accessibilityRole="header" aria-level={3} size={21} weight={700} line={1.2} track={-0.01} style={{ marginTop: 10, textAlign: 'center' }}>{k.title}</T></View>
    {rows.map((r, i) => line(r, !original && !shared && !progress && i === rows.length - 1))}{shared}{progress}{original && line(original, true)}</CaptureSheet>;
}
