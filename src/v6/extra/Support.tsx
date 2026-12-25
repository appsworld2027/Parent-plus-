// V6-XSC-49 Support and safety cases and Report a problem, opened from Settings and from an urgent case in Notifications.
// The cases, the alert, the name check before a report leaves and every message are the earlier card's (useSupportCases); only the look is V6's.
import React from 'react';
import { View } from 'react-native';
import { CATEGORIES, OUTCOMES } from '../../support/rules';
import { CATEGORY_WORDS, OUTCOME_WORDS, useSupportCases, type SupportProps } from '../../support/useSupportCases';
import { Btn, ErrorText, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, Together } from '../../ui/v6/parts';
import { useUnsaved } from '../shell/context';
import { CardTitle, Outcome, SMALL } from './parts';

const gap = { marginTop: 12 }, wrap = { marginTop: 10, rowGap: 14, columnGap: 10 };
export function Support(props: SupportProps) {
  const { t, c } = useLook(), h = useSupportCases(props); useUnsaved(!!h.text.trim() || !!h.problem.trim());
  const line = { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line };
  const head = <><CardTitle>{t('support.title')}</CardTitle><T size={13} weight={700} color={c.warn} style={{ marginTop: 6 }}>{t('support.not-an-emergency-service')}</T></>;
  if (h.loading) return <Card>{head}<Quiet style={{ marginTop: 6 }}>{t('support.loading')}</Quiet></Card>;
  return <>
    <Card>
      {head}
      <Quiet style={{ marginTop: 4 }}>{t('support.private')}</Quiet>
      {!!h.callNow && <View accessibilityRole="alert" style={{ marginTop: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.bad }}><T weight={700} color={c.bad}>{h.callNow}</T>{h.canAlertAgain && <Btn title={t('support.alert-again')} disabled={h.busy} onPress={() => { void h.alertAgain(); }} style={gap} />}</View>}
      {!!h.notice && <Outcome>{h.notice}</Outcome>}
      {h.failed ? <ErrorText message={t('support.not-loaded')} size={13} style={{ marginTop: 8 }} /> : <>
        {!h.open.length && <Quiet style={{ marginTop: 8 }}>{t('support.none-open')}</Quiet>}
        {h.open.map(k => <View key={k.id} style={line}>
          <T weight={700}>{k.urgency === 'urgent' ? `${t('support.urgent')} · ` : ''}{t(CATEGORY_WORDS[k.category])}: {k.summary}</T>
          <Together style={wrap}>{OUTCOMES.map(o => <Btn key={o} small label={t('support.close-as', { summary: k.summary, outcome: t(OUTCOME_WORDS[o]) })} title={t(OUTCOME_WORDS[o])} disabled={h.busy} onPress={() => { void h.close(k, o); }} style={SMALL} />)}</Together>
        </View>)}
        {h.closed.map(k => <View key={k.id} style={line}><T weight={700}>{k.summary}</T><Quiet>{t('support.closed', { outcome: k.outcome ? t(OUTCOME_WORDS[k.outcome]) : '' })}</Quiet></View>)}
      </>}
      {!!h.error && <ErrorText message={h.error} size={13} style={{ marginTop: 8 }} />}
      {h.stale && <Btn title={t('shell.try-again')} onPress={() => { void h.reload(); }} style={gap} />}
      <Together style={[wrap, line]}>{CATEGORIES.map(x => <Btn key={x} small kind={h.cat === x ? 'accent' : 'plain'} label={t('support.category', { category: t(CATEGORY_WORDS[x]) })} title={h.cat === x ? `✓ ${t(CATEGORY_WORDS[x])}` : t(CATEGORY_WORDS[x])} onPress={() => h.setCat(x)} style={SMALL} />)}</Together>
      <Btn title={t(h.urgent ? 'support.urgency-urgent' : 'support.urgency-normal')} onPress={h.toggleUrgent} style={{ marginTop: 14, marginBottom: 12 }} />
      {/* Two lines, so its hint is whole on a narrow phone with large text; the summary itself stays one line, as before. */}
      <FieldBox label={t('support.summary')} showLabel={false} value={h.text} onChangeText={v => h.setText(v.replace(/\n/g, ' '))} placeholder={t('support.summary-hint')} multiline numberOfLines={2} />
      <Btn kind="main" title={t('support.open-a-case')} disabled={h.busy} onPress={() => { void h.addCase(); }} style={gap} />
      <Quiet style={{ marginTop: 10 }}>{t('support.safeguarding')}</Quiet>
    </Card>
    <Card>
      <CardTitle>{t('support.report-title')}</CardTitle>
      <Quiet style={{ marginTop: 4, marginBottom: 10 }}>{t('support.report-about')}</Quiet>
      <FieldBox label={t('support.problem')} showLabel={false} value={h.problem} onChangeText={h.setProblem} placeholder={t('support.problem-hint')} multiline numberOfLines={3} />
      <Btn title={t('support.prepare')} onPress={() => { void h.prepare(); }} style={gap} />
      {!!h.preview && <View style={gap}><FieldBox label={t('support.preview')} showLabel={false} value={h.preview} editable={false} multiline numberOfLines={6} />
        <Quiet style={{ marginTop: 6 }}>{t('support.preview-note')}</Quiet>{!!h.pNote && <ErrorText message={h.pNote} size={13} style={{ marginTop: 6 }} />}</View>}
      {!!h.pErr && <ErrorText message={h.pErr} size={13} style={{ marginTop: 8 }} />}{!!h.pMsg && <Outcome>{h.pMsg}</Outcome>}
      <Btn title={t('support.share')} onPress={() => { void h.share(); }} style={gap} />
    </Card>
  </>;
}
