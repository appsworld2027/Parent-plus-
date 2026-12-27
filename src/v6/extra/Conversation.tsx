// V6-XSC-52 One conversation with a child's family, opened from Notifications and from the child. In the app only (AGENTS.md A8): nothing leaves by WhatsApp or SMS, and
// "saved" is all it claims. Every rule and request is the earlier card's (useMessageThread), which the parent app keeps using in its own look.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useMessageThread, type MessageThreadProps } from '../../messages/MessageThread';
import { signInAgain } from '../../messages/SignInNote';
import { stateLine } from '../../messages/rules';
import { Btn, ErrorText, FieldBox, T } from '../../ui/v6/kit';
import { v6Moment } from '../../ui/v6/dates';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { AskRow } from '../names/AskRow';
import { useRefusal } from '../names/NameQuestion';
import { newestSpellings } from '../names/known';
import { NotChecked, useSpellings } from '../names/Spelling';
import { refusedWord } from '../names/refusedWord';
import { usePeople } from '../students/usePeople';
import { CardTitle, Outcome } from './parts';

const gap = { marginTop: 12 }, near = { marginTop: 8 };
export function Conversation({ student, ...props }: MessageThreadProps & { /** The child it is about: their own name may stand in it. */ student: string }) {
  const { t, c } = useLook(), refusal = useRefusal(), m = useMessageThread(props), { people, academy } = usePeople(), spelt = useSpellings(academy), [late] = useState(!spelt.settled || spelt.late), [again, setAgain] = useState(0), { role, otherName, timezone, ended = false, onSignIn = signInAgain } = props;
  // A name the server knows and this screen does not yet: read the spellings again, so that the refusal can show the word.
  useEffect(() => { if (m.error && academy) void newestSpellings(academy).then(() => setAgain(n => n + 1)); }, [m.error, academy]);
  const title = <CardTitle>{t('conversation.title', { name: otherName })}</CardTitle>;
  if (m.signedOut) return <Card>{title}<Outcome>{t('conversation.sign-in')}</Outcome><Btn title={t('auth.sign-in')} onPress={onSignIn} style={gap} /></Card>;
  if (m.failed) return <Card>{title}<ErrorText size={13} message={t('conversation.not-loaded')} style={near} /><Btn title={t('shell.try-again')} onPress={() => { void m.load(); }} style={gap} /></Card>;
  if (!m.msgs) return <Card>{title}<Quiet style={near}>{t('conversation.loading')}</Quiet></Card>;
  // This screen asks the server which words are names; the list of children is only for what could not be checked, and to show the word of a refusal (QA-DEF-13758, 13765).
  const everyone = people?.roster.students.map(s => ({ id: s.id, name: s.name, ...(s.archived_at ? { left: true } : {}) })) ?? [], text = m.text.trim(), stopped = m.error === t('conversation.names-another-child');
  const word = stopped && again >= 0 ? refusedWord(text, student, everyone) : undefined, unchecked = (under: boolean) => !!text && !m.blockedBy && !ended && <NotChecked keep={under} spelt={{ ...spelt, late: late || spelt.late }} under={under} items={[{ text, child: student }]} everyone={everyone} />;
  const asked = m.names.next ?? m.names.undo, line = stateLine(m.blockedBy, role, t);
  return <Card>
    {title}
    <Quiet style={{ marginTop: 4 }}>{t('conversation.about')}</Quiet>
    {!m.msgs.length && <Quiet style={near}>{t('conversation.none')}</Quiet>}
    {m.msgs.map(x => { const mine = x.sender === role; return <View key={x.id} style={{ marginTop: 10, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: mine ? c.raised : c.soft4 }}>
      <T size={12} weight={700} color={mine ? c.accent : c.ink}>{mine ? t('conversation.you') : otherName} · {v6Moment(x.created_at, timezone)}</T><T style={{ marginTop: 2 }}>{x.body}</T></View>; })}
    {!!line && <ErrorText size={13} message={line} style={near} />}
    {!!m.notice && <Outcome>{m.notice}</Outcome>}{!!m.error && <ErrorText size={13} message={refusal(m.error, word)} style={near} />}
    {m.offline && <T size={13} color={c.bad} style={near}>{t('conversation.offline')}</T>}
    {m.reported && <View style={near}><T size={12.5} weight={700}>{t('conversation.case-opened')}</T><Outcome top={2}>{t('conversation.reported')}</Outcome></View>}
    {ended && <Quiet style={near}>{t('conversation.ended')}</Quiet>}
    {!m.blockedBy && !ended && m.waiting.map((k, i) => <View key={i} style={gap}><ErrorText size={13} message={k.error} /><T style={{ marginTop: 4 }}>{k.body}</T>{m.text.trim() ? <Quiet style={near}>{t('conversation.put-back-later')}</Quiet> : <Btn title={t('conversation.put-back')} disabled={m.busy} onPress={() => m.putBack(k)} style={near} />}</View>)}
    {!m.blockedBy && !ended && <View style={gap}>
      <FieldBox label={t('conversation.message')} showLabel={false} value={m.text} onChangeText={v => { m.setText(v.slice(0, 1000)); m.setError(''); }} placeholder={t('conversation.write')} multiline numberOfLines={3} />
      {!!asked && <AskRow question={t('names.is-it-another-child', { word: asked })} answers={[...(m.names.undo ? [] : [{ id: 'yes', title: t('names.yes'), onPress: () => m.answer(asked, true) }]), { id: 'no', title: t('names.no-other'), onPress: () => m.answer(asked, false) }]} />}
      {m.names.stopped && <ErrorText size={13} message={refusal(t('conversation.names-another-child'), m.names.named)} style={near} />}
      {unchecked(false)}
      <Btn kind="main" title={t('conversation.send')} disabled={m.busy || m.names.stopped} onPress={() => m.send()} style={gap} />
      {m.undecided && <Btn title={t('conversation.send-anyway')} disabled={m.busy || m.names.stopped || !!m.names.next} onPress={() => m.send(true)} style={near} />}
    </View>}
    {m.blockedBy === role && !ended && <Btn title={t('conversation.unblock')} disabled={m.busy} onPress={m.unblock} style={gap} />}
    {m.asking === 'block' && <View style={gap}><Quiet>{t('conversation.block-ask')}</Quiet><Btn title={t('conversation.block-yes')} disabled={m.busy} onPress={m.block} style={gap} /><Btn kind="ghost" title={t('conversation.cancel')} onPress={() => m.setAsking(null)} style={gap} /></View>}
    {m.asking === 'report' && <View style={gap}><Quiet style={{ marginBottom: 8 }}>{t('conversation.report-ask')}</Quiet>
      <FieldBox label={t('conversation.reason')} showLabel={false} value={m.reason} onChangeText={m.changeReason} placeholder={t('conversation.reason-hint')} />
      <Btn title={t('conversation.report-send')} disabled={m.busy} onPress={m.report} style={gap} /><Btn kind="ghost" title={t('conversation.cancel')} onPress={m.cancelReport} style={gap} /></View>}
    {!m.asking && <View>{!m.blockedBy && !ended && <Btn title={t('conversation.block')} disabled={m.busy} onPress={() => m.setAsking('block')} style={gap} />}{!m.reported && <Btn title={t('conversation.report')} disabled={m.busy} onPress={() => m.setAsking('report')} style={gap} />}</View>}
    {/* Under everything, and its room stays: Block and Report never move (QA-DEF-13795). */}{unchecked(true)}
  </Card>;
}
