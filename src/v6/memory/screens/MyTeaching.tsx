// V6-SCR-62, route `teach` (V6.6-CHG-40): the coach's own page. Only their own lines, whoever they are in the academy (V6-R-85). No score: a count of mentions says only that.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Label, ListRow, Quiet, SectionTitle, Title } from '../../../ui/v6/parts';
import { ErrorCard, Loading } from '../../../ui/v6/states';
import { useClasses } from '../../classes/useClasses';
import { RecordingRow, useRecordings } from '../../record/recordings';
import { useShell } from '../../shell/context';
import { Page } from '../../shell/Frame';
import type { V6Screen } from '../../shell/lane';
import { keepsComingUp, mentions, useMemory, whatWorks } from '..';
import { namedIn, reflectionsOf, taughtBy } from './model';
import { NothingYet, useDay } from './parts';
import { useTeaching } from './service';

export const MyTeaching: V6Screen = () => {
  const { t, c } = useLook(), shell = useShell(), data = useClasses(), memory = useMemory(null), all = useTeaching(data.userId, data.academyId, memory.days), date = useDay(), recordings = useRecordings(), mine = recordings.list?.filter(r => r.purpose === 'me') ?? [], title = t('teach.my-teaching'), sub = t('teach.only-you');
  if (data.failed || memory.failed || all.failed) return <Page title={title} sub={sub}><ErrorCard onRetry={() => { data.reload(); memory.again(); }} /></Page>;
  if (!data.rows || !memory.days || !all.rows) return <Page title={title} sub={sub}><Loading /></Page>;
  const days = taughtBy(memory.days), told = reflectionsOf(days, all.rows), again = keepsComingUp(days, t), works = whatWorks(days), named = mentions(days, namedIn(days, memory.children, data.rows.enrolments, new Set(data.rows.batches.filter(b => !b.archived_at).map(b => b.id)), data.today), memory.children);
  if (!days.length && !told.length && !mine.length && !recordings.list) return <Page title={title} sub={sub}>{recordings.failed ? <ErrorCard onRetry={recordings.again} /> : <Loading />}</Page>; // never "start here" before that is known
  if (!days.length && !told.length && !mine.length) return <Page title={title} sub={sub}><NothingYet title={t('teach.start-here')} message={t('teach.start-message')} /></Page>;
  const wide = named.children.some(k => k.name.split(/\s+/).some(w => [...w].length > 9)) ? 108 : 74; // V6's 74, unless a word would break
  return <Page title={title} sub={sub}>
    {again.length ? again.map(x => <Card key={x.theme} next><Label>{t('teach.keeps-coming-up')}</Label><Title style={{ marginVertical: 4 }}>{x.theme}</Title><Quiet>{`${x.sentence}: ${x.days.map(d => date.short(d.startsAt)).join(', ')}.`}</Quiet></Card>)
      : <Card><Title>{t('teach.nothing-repeats')}</Title><Quiet>{t('teach.nothing-repeats-message', { count: 3 })}</Quiet></Card>}
    {works.length > 0 && <Card><Label>{t('teach.what-works')}</Label>{works.map((a, i) => <ListRow key={a.key} title={a.name.charAt(0).toLocaleUpperCase() + a.name.slice(1)} sub={t('memory.worked-times', { count: a.worked })} last={i === works.length - 1} />)}</Card>}
    {named.classes > 0 && named.children.length > 0 && <Card><Label>{t('teach.who-mention')}</Label><Quiet style={{ marginTop: 4, marginBottom: 8 }}>{t('teach.quiet-day', { classes: named.classes === 1 ? t('chist.last-class') : t('chist.last-classes', { count: named.classes }) })}</Quiet>
      {named.children.map(k => <View key={k.id} accessible accessibilityLabel={`${k.name}: ${k.count || t('teach.none')}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T size={13} style={{ width: wide }}>{k.name}</T><View style={{ flex: 1, height: 6, marginVertical: 8, borderRadius: 6, overflow: 'hidden', backgroundColor: c.bar }}><View style={{ width: `${(k.count / named.classes) * 100}%`, height: '100%', borderRadius: 6, backgroundColor: c.main }} /></View>
        <T size={12.5} weight={700} style={{ minWidth: 40, textAlign: 'right' }}>{k.count ? String(k.count) : t('teach.none')}</T></View>)}</Card>}
    {mine.length > 0 && <Card><Label>{t('recs.recordings')}</Label>{mine.map((r, i) => <RecordingRow key={r.id} r={r} timezone={data.timezone} last={i === mine.length - 1} onOpen={id => shell.go('rec1', { id })} />)}</Card>}
    {told.length > 0 && <><SectionTitle>{t('teach.your-reflections')}</SectionTitle>{told.map((r, i) => { const open = r.session ? () => shell.go('crec', { session: r.session!, batch: r.batch! }) : r.capture ? () => shell.go('rec1', { id: r.capture! }) : undefined;
      return <ListRow key={r.id} plain={r.body} sub={date.long(r.at)} right={open ? '›' : undefined} last={i === told.length - 1} onPress={open} />; })}</>}
  </Page>;
};
