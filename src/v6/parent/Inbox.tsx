// V6-SCR-45 Enquiries. A family that writes from the page has no account yet, so an answer goes to the phone number they gave: the coach reads and
// approves the words here, and WhatsApp opens with them for the coach to send (R-G2, visitor reply). Never a child's name, progress or picture.
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { supabase } from '../../auth/client';
import { whatsappLink, whatsappNumber } from '../../outbound/familyWhatsapp';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { PICTURE_BASE, useLook } from '../../ui/v6/look';
import { Card, Quiet, Together } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { Page } from '../shell/Frame';
import { answered, loadEnquiries, withCountry, type EnquiryClient, type Row } from './enquiries';

const client = supabase as unknown as EnquiryClient | null, STEP = 20;
type Open = { row: Row; kind: 'reply' | 'invite' };
export function Inbox() {
  const { t } = useLook(), shell = useShell(), [rows, setRows] = useState<Row[] | null>(null), [failed, setFailed] = useState(false), [open, setOpen] = useState<Open | null>(null), [shown, setShown] = useState(STEP);
  const load = useCallback(() => { setFailed(false); loadEnquiries(client).then(setRows).catch(() => setFailed(true)); }, []);
  useEffect(load, [load]);
  const first = (r: Row) => r.parent_first_name?.trim() || r.child_name;
  return <Page title={t('inbox.enquiries')} sub={t('inbox.from-your-page')}>
    {failed && !rows ? <ErrorCard onRetry={load} /> : !rows ? <Loading /> : !rows.length ? <EmptyCard icon="💬" title={t('inbox.none-title')} message={t('inbox.none')} action={t('inbox.see-my-page')} onPress={() => shell.go('page')} />
      : rows.slice(0, shown).map(r => <Card key={r.id}>
        <T weight={700}>{r.parent_first_name ? t('inbox.name-parent', { name: first(r) }) : first(r)}</T><Quiet>{r.note?.trim() || t('inbox.asked')}</Quiet>
        <Together style={{ marginTop: 10, gap: 4 }}><Btn small title={t('inbox.reply')} label={t('inbox.reply-to', { name: first(r) })} onPress={() => setOpen({ row: r, kind: 'reply' })} />
          <Btn small kind="main" title={t('inbox.invite-to-connect')} label={t('inbox.invite-name', { name: first(r) })} onPress={() => setOpen({ row: r, kind: 'invite' })} /></Together></Card>)}
    {!!rows && rows.length > shown && <Btn style={{ marginTop: 11 }} title={t('inbox.more')} onPress={() => setShown(n => n + STEP)} />}
    {open && <Answer key={`${open.row.id}-${open.kind}`} {...open} name={first(open.row)} onClose={sent => { setOpen(null); if (sent) void answered(client, open.row).then(load); }} />}
  </Page>;
}
function Answer({ row, kind, name, onClose }: Open & { name: string; onClose: (sent: boolean) => void }) {
  const { t, coach } = useLook(), phone = withCountry(row.guardian_phone), link = `${globalThis.location?.origin || PICTURE_BASE}/parent`;
  const [words, setWords] = useState(() => t(kind === 'reply' ? 'inbox.reply-draft' : 'inbox.invite-draft', { name: row.parent_first_name?.trim() || '', subject: coach.subjectName, link }).replace(' ,', ',')), [problem, setProblem] = useState(false);
  const go = (url: string | null) => { if (!url) { setProblem(true); return; } void Promise.resolve().then(() => Linking.openURL(url)).then(() => onClose(true), () => setProblem(true)); };
  const reachable = !!whatsappNumber(phone);
  return <Sheet visible onClose={() => onClose(false)} title={t(kind === 'reply' ? 'inbox.reply-to' : 'inbox.invite-name', { name })}>
    <Quiet style={{ marginTop: 6 }}>{[row.child_age ? t('inbox.child-age', { age: row.child_age }) : '', phone].filter(Boolean).join(' · ')}</Quiet>
    {reachable && <><View style={{ height: 10 }} /><FieldBox label={t('inbox.draft')} value={words} onChangeText={setWords} multiline numberOfLines={5} maxLength={600} /><Quiet style={{ marginTop: 8, marginBottom: 12 }}>{t(kind === 'reply' ? 'inbox.reply-note' : 'inbox.invite-note')}</Quiet>
      <Btn kind="main" title={t('inbox.approve')} disabled={!words.trim()} onPress={() => go(whatsappLink(phone, words.trim()))} /></>}
    <Btn style={{ marginTop: 10 }} kind={reachable ? 'plain' : 'main'} title={t('inbox.call', { phone })} onPress={() => go(`tel:${phone}`)} />
    <Btn style={{ marginTop: 10 }} kind="ghost" title={t('inbox.not-yet')} onPress={() => onClose(false)} />
    {problem && <Quiet style={{ marginTop: 8 }}>{t('inbox.could-not-open', { phone })}</Quiet>}
  </Sheet>;
}
