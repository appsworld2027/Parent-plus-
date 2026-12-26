// Help on "Your coaching page is ready" (V6.4 CHG-08): a window over the screen with a question box and the library's own questions. What is asked is only compared here, never sent or kept (V6-R-64).
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { usePrototypeModalStyle } from '../../ui/PrototypeFrame';
import { SHEET, useBack } from '../../ui/v6/back';
import { Btn, FieldBox, T, Tap, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { Appear } from '../../ui/v6/motion';
import { Quiet, Segments } from '../../ui/v6/parts';
import { GROUPS, helpFind, type Question } from './find';

const WEB = Platform.OS === 'web';
type Group = (typeof GROUPS)[number]['id'];
export function HelpWindow({ visible, onClose }: { visible: boolean; onClose: () => void }) { return visible ? <Window onClose={onClose} /> : null; }
function Window({ onClose }: { onClose: () => void }) {
  const { t, c } = useLook(), frame = usePrototypeModalStyle(), top = useTopSpace(), bottom = useBottomSpace(), first = useRef<React.ComponentRef<typeof View>>(null);
  const [group, setGroup] = useState<Group>('profile'), [open, setOpen] = useState<Question | null>(null), [words, setWords] = useState(''), [asked, setAsked] = useState('');
  useBack(SHEET, onClose); useEffect(() => { if (WEB) (first.current as unknown as HTMLElement | null)?.querySelector<HTMLElement>('[role=button],button')?.focus(); }, []);
  const found = asked ? helpFind(asked) : null, ask = () => setAsked(words.trim());
  return <Modal visible transparent animationType="none" aria-label={t('help.help')} onRequestClose={onClose}>
    <View testID="v6-help" style={[{ flex: 1, justifyContent: 'center', backgroundColor: c.window, paddingTop: Math.max(44, top + 14), paddingBottom: 28 + bottom, paddingHorizontal: 14 }, frame]}>
      <View aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={onClose} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <Appear ms={200} style={{ flexShrink: 1 }}><View {...(WEB ? {} : { role: 'dialog' as const, accessibilityViewIsModal: true, accessibilityLabel: t('help.help') })} style={{ flexShrink: 1, borderRadius: 26, borderWidth: 1, borderColor: c.line, backgroundColor: c.glow, boxShadow: `0 24px 60px ${c.windowShade}`, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 4 }}>
          <View ref={first}><Tap reach={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLabel={t('common.back')} onPress={onClose} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={c.main}>‹</T></Tap></View>
          <View style={{ flex: 1 }}><T accessibilityRole="header" aria-level={2} size={20} weight={800} line={1.2} track={-0.02}>{t('help.help')}</T><T size={12} weight={500} line={1.35} color={c.muted} style={{ marginTop: 2 }}>{t('help.questions-about-this-screen')}</T></View>
          <Tap reach={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLabel={t('help.close')} onPress={onClose} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}><T size={16}>✕</T></Tap>
        </View>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingTop: 4, paddingHorizontal: 16, paddingBottom: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><TextSize>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><View style={{ flex: 1, minWidth: 0 }}><FieldBox showLabel={false} label={t('help.ask-a-question')} placeholder={t('help.ask-example')} value={words} onChangeText={setWords} onSubmitEditing={ask} returnKeyType="search" autoComplete="off" maxLength={200} /></View><Btn wide={false} kind="main" title={t('help.ask')} onPress={ask} /></View>
          <View role="status" accessibilityLiveRegion="polite">{!!asked && <View style={{ borderRadius: 14, backgroundColor: c.field, padding: 12, marginTop: 10 }}><T weight={700}>{t(found ? `help.${found}` : 'help.no-answer')}</T><Quiet style={{ marginTop: 4 }}>{t(found ? `help.${found}-answer` : 'help.no-answer-message')}</Quiet></View>}</View>
          <Segments items={GROUPS.map(g => ({ id: g.id, name: t(`help.group-${g.id}`) }))} value={group} onChange={id => { setGroup(id); setOpen(null); }} />
          <View style={{ height: 10 }} />
          {GROUPS.find(g => g.id === group)!.questions.map((q, i, all) => <View key={q} style={{ borderBottomWidth: open === q && i < all.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
            <Pressable accessibilityRole="button" aria-expanded={open === q} accessibilityLabel={t(`help.${q}`)} onPress={() => setOpen(now => (now === q ? null : q))} style={{ minHeight: 44.5, flexDirection: 'row', alignItems: 'center', borderBottomWidth: open !== q && i < all.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
              <View aria-hidden style={{ width: 0, height: 0, borderStyle: 'solid', borderTopWidth: 4.5, borderBottomWidth: 4.5, borderLeftWidth: 7.5, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: c.ink, marginRight: 6.5, transform: [{ rotate: open === q ? '90deg' : '0deg' }] }} /><T size={13.5} weight={600} style={{ flex: 1 }}>{t(`help.${q}`)}</T></Pressable>
            {open === q && <Quiet style={{ paddingBottom: 13 }}>{t(`help.${q}-answer`)}</Quiet>}</View>)}
        </TextSize></ScrollView>
      </View></Appear>
    </View>
  </Modal>;
}
