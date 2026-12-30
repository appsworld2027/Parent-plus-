// The one quiet way to correct what parents read: each class shown or left off, ages, area, fee note. V6 draws nothing here
// (05-DECISIONS section 1 ruling 3: a page the public can read must be correctable). No free text about the coach (V6-R-43, V6-R-44).
// To take it out: delete this file and its one line in PageScreen.
import { noAnswer } from '../../shared/noAnswer';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { savePage, loadChildNames, publishPage, PublishRefused, setBatchOnPage } from '../../coachpage/service';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { Card, LinkCard, ListRow, Quiet } from '../../ui/v6/parts';
import { useStillUnasked } from '../../ui/v6/still';
import { useLook, useShell, useUnsaved } from '../shell';
import { corrected, replacedWords, shownOnPage, type Correction } from './facts';
import type { Facts } from './useFacts';
import type { Batch, Identity } from './useIdentity';

type Props = { data: Identity; facts: Facts; reload: () => Promise<void>; /** Called before a class is changed, so it is not added straight back. */ onClass: () => void; /** The message that names a detail opens it too. */ open: boolean; setOpen: (open: boolean) => void };

type Kept = { edit: Correction; setEdit: React.Dispatch<React.SetStateAction<Correction>>; onSaved: () => void };
const FACTS = ['age_group', 'area', 'price_note'] as const;
export function Correct(props: Props) {
  const { t } = useLook(), { open, setOpen } = props, v1 = props.data.my.v1, now = (): Correction => ({ age_group: v1.age_group, area: v1.area, price_note: v1.price_note });
  // Kept here, so closing the row loses nothing; leaving the page asks first.
  const [edit, setEdit] = useState(now), [saved, setSaved] = useState(now), typed = FACTS.some(k => edit[k].trim() !== saved[k].trim()); useUnsaved(typed);
  const toggle = () => { if (!open && !typed) { setEdit(now()); setSaved(now()); } setOpen(!open); };
  return <View testID="v6-correct-row" style={{ marginTop: 10 }}>
    <LinkCard title={t('page.correct')} sub={t('page.correct-sub')} arrow={open ? '⌄' : '›'} onPress={toggle} />
    {open && <Panel {...props} edit={edit} setEdit={setEdit} onSaved={() => setSaved(edit)} />}
  </View>;
}

function Panel({ data, facts, reload, onClass, edit, setEdit, onSaved }: Props & Kept) {
  const { t } = useLook(), { toast } = useShell(), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), lock = useRef(false), old = useRef<(() => void) | void>(undefined), still = useStillUnasked();
  const classes = data.batches.filter(b => !b.archived_at);
  const once = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setProblem(''); old.current?.(); old.current = undefined;
    try { await work(); } catch (e) {
      if (e instanceof PublishRefused) setProblem(t('page.fix', { what: Object.keys(e.fieldErrors).map(field).join(', ') }));
      else old.current = toast(t(noAnswer(e) ? 'page.not-known' : 'page.not-changed'), 'stays');
    } finally { await reload(); lock.current = false; setBusy(false); }
  };
  const field = (f: string) => t((['activity', 'about', 'age_group', 'area', 'price_note', 'slug'].includes(f) ? `page.field-${f}` : 'page.field-other') as never);
  const change = (b: Batch, show: boolean) => once(async () => {
    onClass();
    // The database records "left off" only when a class comes off the page, so one not on it yet goes on and comes off.
    if (!show && !b.show_on_page) await setBatchOnPage(b.id, true, b.page_seats);
    try { await setBatchOnPage(b.id, show, b.page_seats); } catch (e) {
      // The first of the two steps went through, so "not changed" would be untrue.
      if (!show && !b.show_on_page && !noAnswer(e)) setProblem(t('page.correct-half', { name: b.name }));
      else throw e;
    }
  });
  const save = () => once(async () => {
    const here = still(), names = await loadChildNames(); if (!here()) return; // closed, left or asked whether to leave while the names were read; from here on it is one step, saved and published
    const r = corrected(data.my.v1, { activity: facts.subject, about: facts.about }, names, edit);
    if ('fields' in r) { setProblem(t('page.fix', { what: r.fields.map(field).join(', ') })); return; }
    await savePage(r.values); onSaved();
    if (data.live) await publishPage();
    toast(t('page.correct-saved'));
    // The three facts on this panel are the coach's own choice; anything else of theirs that could not be kept is named.
    const lost = replacedWords(data.my.v1, r.values).filter(f => !(f in edit));
    if (lost.length) setProblem(t('page.correct-replaced', { what: lost.map(field).join(', ') }));
  });
  const input = (key: keyof Correction, label: string) => <FieldBox label={label} value={edit[key]} onChangeText={v => setEdit(e => ({ ...e, [key]: v }))} />;
  return <View testID="v6-correct"><Card>
    {classes.map((b, i) => {
      const shown = shownOnPage(b, !data.live && data.adds.includes(b));
      return <ListRow key={b.id} plain={b.name} sub={t(shown ? 'page.correct-shown' : 'page.correct-left')} last={i === classes.length - 1}
        right={<Btn small title={t(shown ? 'page.correct-leave' : 'page.correct-show')} label={t(shown ? 'page.correct-leave-name' : 'page.correct-show-name', { name: b.name })} disabled={busy} onPress={() => void change(b, !shown)} />} />;
    })}
    {classes.some(b => b.page_left_off === undefined) && <View testID="v6-correct-unsure"><Quiet size={12}>{t('page.correct-unsure')}</Quiet></View>}
    {input('age_group', t('page.correct-ages'))}
    {input('area', t('page.area'))}
    {input('price_note', t('page.correct-fee'))}
    {!!problem && <T size={13} accessibilityRole="alert" style={{ marginTop: 8 }}>{problem}</T>}
    <View style={{ marginTop: 10 }}><Btn stays kind="main" title={t('page.correct-save')} disabled={busy} onPress={() => void save()} /></View>
  </Card></View>;
}
