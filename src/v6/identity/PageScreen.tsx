// V6-SCR-39 Your coaching page: what parents see, Draft or Live, publish, open it, share it.
import React, { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Btn, Chip, T } from '../../ui/v6/kit';
import { Between, BrowserBar, Card, Chips, Facts as FactRow, Label, LinkCard, PageTop, Paper, Quiet, Title } from '../../ui/v6/parts';
import { useStillUnasked } from '../../ui/v6/still';
import { useLook, useShell } from '../shell';
import { Correct } from './Correct';
import { publish, showNewClasses, unpublish, type Published } from './actions';
import { pageTrouble } from './facts';
import { IdentityPage } from './parts';
import type { Facts } from './useFacts';
import type { Identity } from './useIdentity';

/** The public page's address as a browser shows it: host and path. */
const address = (d: Identity) => (d.url ?? `${d.origin}/c/${d.my.v2.slug || '…'}`).replace(/^https?:\/\//, '');

function Snapshot({ data, facts }: { data: Identity; facts: Facts }) {
  const { t, c } = useLook();
  const row = [facts.days && { icon: '🗓', value: facts.days, name: facts.batches.length === 1 ? t('page.one-batch') : t('page.batches', { n: facts.batches.length }) },
    facts.age && { icon: '👥', value: facts.age, name: t('profprev.age-group') }, facts.place && { icon: '📍', value: facts.place, name: facts.venue }].filter(Boolean) as { icon: string; value: string; name: string }[];
  return <Paper>
    <BrowserBar address={address(data)} />
    <PageTop tag={facts.tag} title={facts.headline} sub={facts.gains.join(' · ')} action={t('common.enquire-now')} />
    <FactRow items={row} />
    <View style={{ paddingHorizontal: 14, paddingBottom: 16 }}>
      <Title color={c.paperInk}>{t('common.about-the-programme')}</Title>
      <T size={13} color={c.paperMuted} style={{ marginVertical: 5 }}>{facts.about}</T>
      {/* CSS margins collapse (5 under the words, 8 above the chips). */}
      <Chips style={{ marginTop: 3 }}>{facts.batches.map(b => <Chip key={b} paper title={b} />)}</Chips>
    </View>
  </Paper>;
}

function Status({ data, facts, reload, settled }: { data: Identity; facts: Facts; reload: () => Promise<void>; /** This opening no longer adds classes by itself. */ settled: React.MutableRefObject<boolean> }) {
  const { t } = useLook(), { toast, earlier } = useShell(), still = useStillUnasked(), [busy, setBusy] = useState(false), [problem, setProblem] = useState<Published | null>(null), lock = useRef(false);
  const once = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await work(); await reload(); } finally { lock.current = false; setBusy(false); }
  };
  // Once per opening: if it cannot be done the page stays as it was, and the next opening tries again.
  useEffect(() => {
    if (settled.current || !data.live || !data.adds.length) return;
    settled.current = true;
    const added = data.adds.map(b => b.name).join(', ');
    void once(async () => { if (await showNewClasses(data)) toast(t('page.added', { classes: added })); });
  });
  const toggle = () => once(async () => {
    setProblem(null);
    if (data.live) { const off = await unpublish(); toast(t(off ? 'page.unpublished' : off === null ? 'page.not-known' : 'page.not-changed')); return; }
    const r = await publish(data, { activity: facts.subject, about: facts.about }, still());
    if ('left' in r) return;
    if (r.ok) { toast(t('page.published')); if (r.replaced.length) setProblem(r); }
    else if ('fields' in r) setProblem(r);
    else toast(t(r.unknown ? 'page.not-known' : 'page.not-changed'));
  });
  const words = () => {
    const fields = !problem ? [] : problem.ok ? problem.replaced : 'fields' in problem ? problem.fields : [];
    const said = (all: string[]) => [...new Set(all.map(f => t((['activity', 'about', 'age_group', 'area', 'price_note', 'slug'].includes(f) ? `page.field-${f}` : 'page.field-other') as never)))].join(', ');
    if (fields.length) return t(problem!.ok ? 'page.replaced' : 'page.fix', { what: said(fields) });
    const trouble = pageTrouble(data.my.status, data.my.removed); // what the database took off since the last Publish
    return !trouble ? '' : trouble === 'off' ? t('page.went-off') : `${t('page.taken-off', { what: said(data.my.removed.map(r => r.field)) })}${data.my.removed.every(r => ['age_group', 'area', 'price_note'].includes(r.field)) ? ` ${t('page.write-again')}` : ''}`; // only what the panel below has
  };
  return <Card>
    <Label>{t('page.your-page')}</Label>
    <Between><Title>{t(data.live ? 'page.live' : 'common.draft')}</Title><Btn small kind="main" title={t(data.live ? 'page.unpublish' : 'page.publish')} disabled={busy} onPress={() => void toggle()} /></Between>
    {!!words() && <T size={13} accessibilityRole="alert" style={{ marginTop: 8 }}>{words()}</T>}
  </Card>;
}

export function PageScreen() {
  const { t } = useLook(), { go, toast } = useShell(), settled = useRef(false);
  return <IdentityPage title={t('page.your-coaching-page')} sub={t('page.preview-what-parents-see')}>{(data, facts, reload) => <>
    <Snapshot data={data} facts={facts} />
    <Status data={data} facts={facts} reload={reload} settled={settled} />
    <Card onPress={() => { if (data.url) void Linking.openURL(data.url); else toast(t('page.publish-first')); }}>
      <Title>{t('page.open-as-a-parent-sees-it')}</Title><Quiet>{t('page.from-a-shared-link-or-qr')}</Quiet></Card>
    <View style={{ marginBottom: 11 }}><LinkCard title={t('page.share-it')} arrow={null} onPress={() => go('share')} /></View>
    <Correct data={data} facts={facts} reload={reload} onClass={() => { settled.current = true; }} />
  </>}</IdentityPage>;
}
