// V6-SCR-26, route `addstudents`: one name per line, typed, pasted or read from a photo. V6-ACT-37, V6-R-25.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { appRole } from '../../auth/role';
import { Btn, FieldBox } from '../../ui/v6/kit';
import { useStill } from '../../ui/v6/still';
import { useLook } from '../../ui/v6/look';
import { Banner, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard } from '../../ui/v6/states';
import { KEPT, keepStudents, refusedStudents } from '../outbox';
import { Page } from '../shell/Frame';
import { useShell, useUnsaved } from '../shell/context';
import type { Params } from '../shell/nav';
import { NAME_MAX, namesFrom, repeated } from './model';
import type { NewChild } from './send';
import { namesInPhoto, newChildren } from './service';
import { usePeople } from './usePeople';
import { useSpellingsOfNew } from '../names/Spelling';

export function AddStudentsScreen({ params }: { params: Params }) {
  const { t } = useLook(), shell = useShell(), { academy, userId, role, people, failed, reload } = usePeople();
  const [text, setText] = useState(''), [busy, setBusy] = useState<'' | 'save' | 'photo'>(''), [left, setLeft] = useState(0), lock = useRef(false);
  // Kept between tries: a name that was saved although the answer was lost is written over, not added again.
  const tried = useRef<NewChild[]>([]);
  useUnsaved(!!text.trim());
  const spelt = useSpellingsOfNew(academy, namesFrom(text));
  const still = useStill();
  const once = async (what: 'save' | 'photo', job: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(what); try { await job(); } finally { lock.current = false; setBusy(''); } };
  const live = people?.roster.batches.filter(b => !b.archived_at) ?? [];
  // The class the coach came from, or the only one there is. With more than one, nobody is put in a class by guessing.
  const batch = live.find(b => b.id === params.batch)?.id ?? (live.length === 1 ? live[0].id : null);
  const back = (kids: NewChild[]) => { tried.current = kids; setText(kids.map(k => k.name).join('\n')); setLeft(kids.length); };
  // Names kept earlier that the server then refused.
  useEffect(() => { if (academy && userId) void refusedStudents(userId, academy).then(kids => { if (kids.length) back(kids); }); }, [academy, userId]);
  const add = () => once('save', async () => {
    const names = namesFrom(text);
    if (!academy || !people) return;
    if (!names.length) { shell.toast(t('addstudents.write-a-name')); return; }
    if (names.some(n => n.length > NAME_MAX)) { shell.toast(t('addstudents.name-too-long')); return; }
    const pool = [...tried.current], kids = names.map(n => { const i = pool.findIndex(k => k.name === n); return i < 0 ? newChildren([n])[0] : pool.splice(i, 1)[0]; });
    tried.current = kids; setLeft(0);
    // On the phone first, so a lost connection or a closed app loses no name. The ones the server refuses come back into the box.
    const end = await keepStudents({ owner: userId, academy, kids, batch }).catch((e: { left?: { kids: NewChild[] } }) => (e.left?.kids.length ? e.left.kids : kids));
    if (typeof end !== 'string') { back(end); reload(); return; }
    if (end === 'kept') { shell.replace('students'); shell.toast(t(KEPT())); return; }
    const unwritten = spelt.left; void spelt.save(kids);
    const twice = repeated(names, people.roster.students.filter(s => !s.archived_at && !kids.some(k => k.id === s.id)).map(s => s.name));
    shell.replace('students');
    const added = twice ? t('addstudents.two-named-both-kept', { name: twice }) : names.length === 1 ? t('addstudents.one-student-added') : t('addstudents.count-students-added', { count: names.length });
    if (unwritten) shell.toast(`${twice ? `${added} ` : ''}${t('names.spelling-not-saved', { name: unwritten })}`, 8000); else shell.toast(added); // it asks the coach to do something (QA-DEF-13775)
  });
  const photo = () => once('photo', async () => {
    if (!academy) return; const here = still();
    const ImagePicker = await import('expo-image-picker'), image = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false }); if (image.canceled || !here()) return;
    const read = await namesInPhoto(academy, image.assets[0].uri);
    if (typeof read === 'string') { shell.toast(t(read === 'unreadable' ? 'addstudents.photo-unreadable' : 'addstudents.photo-unavailable')); return; }
    setText(now => [now.trim(), ...read.names].filter(Boolean).join('\n'));
    // A child that is not in the box is said, never left out in silence (QA-DEF-15000).
    if (read.cut) shell.toast(t('addstudents.names-read-first-fifty'), 8000); else if (read.leftOut) shell.toast(read.leftOut === 1 ? t('addstudents.names-read-one-left-out') : t('addstudents.names-read-left-out', { count: read.leftOut }), 8000); else shell.toast(t('addstudents.names-read'));
  });
  return <Page title={t('addstudents.add-students')} sub={t('addstudents.type-paste-or-import')}>
    {failed ? <ErrorCard onRetry={reload} /> : appRole(role) !== 'Owner' ? <EmptyCard icon="🙂" title={t('addstudents.owner-adds')} message={t('addstudents.owner-adds-message')} /> : <>
      <FieldBox showLabel={false} label={t('addstudents.student-names')} placeholder={t('addstudents.one-name-per-line')} value={text} onChangeText={setText} editable={busy !== 'save'} multiline numberOfLines={6} maxLength={20000} autoCorrect={false} autoCapitalize="words" style={{ height: 141.6 }} />
      <Quiet style={{ marginTop: 12.5, marginBottom: 8 }}>{t('addstudents.two-children-with-the-same-name-are-both-kep')}</Quiet>
      {left > 0 && <Banner>{left === 1 ? t('outbox.one-name-refused') : t('addstudents.not-all-saved', { count: left })}</Banner>}
      <Btn kind="main" title={t('addstudents.add-these-students')} disabled={!!busy || !people} onPress={() => { void add(); }} />
      <Btn title={t(busy === 'photo' ? 'addstudents.reading' : 'addstudents.import-from-a-photo')} disabled={!!busy} onPress={() => { void photo(); }} style={{ marginTop: 10 }} />
      {/* The photo goes as soon as one is chosen: said before the tap, as for classes from a photo (V6-R-79). */}
      <Quiet size={11} center style={{ marginTop: 8 }}>{t('addstudents.photo-note')}</Quiet>
      {/* Under V6's two buttons: it comes while the coach may be reaching for them. */}
      {busy !== 'save' && <View style={{ marginTop: 8 }}>{spelt.row}</View>}
    </>}
  </Page>;
}
