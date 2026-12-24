// V6-SCR-52 to 54: the coach page as a parent sees it, Ask & learn, Express interest. The same three screens serve a guest behind a link and the coach's own preview.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { supabase } from '../../auth/client';
import { questionKeyForIntent, recordPageEvent, type PageEventClient } from '../../analytics';
import { loadPackResult, subjectOfClass, type ExpertisePack } from '../../curriculum';
import { matchIntent, safeFact } from '../../faq';
import { createLibrary } from '../../library';
import type { RpcLike } from '../../visitors/rules';
import { Btn, Chip, FieldBox, STATUS_BAR, T, useTopSpace } from '../../ui/v6/kit';
import { LookPreview, useLook } from '../../ui/v6/look';
import { BrowserBar, Card, Chips, Facts, PageTop, Quiet, Title, Together } from '../../ui/v6/parts';
import { useOnline } from '../../ui/useOnline';
import { DraftNotice } from '../classes/DraftNotice';
import { useShell } from '../shell/context';
import { Body, Page } from '../shell/Frame';
import { coachFrom } from '../shell/V6Look';
import { dayText } from '../week/text';
import { MESSAGE_MAX, checkEnquiry, sendEnquiry, type Enquiry, type EnquiryErrors } from './enquiry';
import { answerFor, classNames, pageDays, place, type ParentPage } from './page';

const MAIN = ['drawing', 'phonetics', 'gymnastics', 'football'];
/** The published coach's look around a screen (V6-R-46). */
export function CoachLooks({ page, children }: React.PropsWithChildren<{ page: ParentPage }>) {
  const who = useMemo(() => {
    const base = coachFrom({ name: page.name, subjects: page.subject ? [page.subject] : [], gender: page.gender });
    return MAIN.includes(base.subject) ? { ...base, subjectName: createLibrary({ subject: base.home, subjectName: '' }).text(`b_profile.${base.home}` as never) } : base;
  }, [page]);
  return <LookPreview coach={who} saved={page.look}>{children}</LookPreview>;
}
/** V6's plain button takes the paper's ink. */
function PaperBtn({ title, onPress }: { title: string; onPress: () => void }) {
  const { c } = useLook(), shape: ViewStyle = { alignItems: 'center', justifyContent: 'center', paddingVertical: 11, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.raised };
  return <Pressable accessibilityRole="button" accessibilityLabel={title} hitSlop={4} onPress={onPress} style={shape}><T size={13.5} weight={700} color={c.paperInk}>{title}</T></Pressable>;
}
/** V6-FIX-07: one address bar. A guest already has the browser's own; only the coach's preview draws one, and tapping it goes back. */
export function OpenPage({ page }: { page: ParentPage }) {
  const { lib, c, coach } = useLook(), shell = useShell(), top = useTopSpace(), guest = !!page.ref, main = MAIN.includes(coach.subject);
  const fact = (label: string, value: string) => { const [icon, ...name] = label.split(' '); return { icon, value, name: name.join(' ') }; };
  const names = classNames(page), days = pageDays(page), age = safeFact(page.page.age_group), area = place(page.page.area);
  const facts = [
    ...(names.length ? [{ icon: '🗓', value: days.map(d => dayText(lib, d)).join(' · '), name: lib.text(names.length === 1 ? 'par_open.one-batch' : 'profprev.classes-batches', { classes: names.length }) }] : []),
    ...(age ? [fact(lib.text('common.age-group'), age)] : []), ...(area ? [fact(lib.text('common.studio'), area)] : [])];
  const enquire = () => shell.go('par_enq');
  return <View style={{ flex: 1, backgroundColor: c.paper }}>
    {guest ? <View style={{ height: top - STATUS_BAR, backgroundColor: c.panelFrom }} /> : <View style={{ paddingTop: Math.max(top, 34), backgroundColor: c.base }}><Pressable accessibilityRole="link" accessibilityLabel={lib.text('par_open.close-preview')} hitSlop={8} onPress={shell.back}><BrowserBar address={page.address} /></Pressable></View>}
    <Body paddingTop={0} contentStyle={{ paddingHorizontal: 0 }}>
      <PageTop level={1} tag={coach.subjectName} title={lib.themeText('page.headline', { name: coach.name })} sub={main ? lib.text(`profprev.gains-${coach.subject}` as never) : undefined} action={lib.text('common.enquire-now')} onPress={enquire} />
      {!!facts.length && <Facts items={facts} />}
      <View style={{ paddingHorizontal: 14, paddingBottom: 16, paddingTop: facts.length ? 0 : 14 }}>
        <Title color={c.paperInk}>{lib.text('common.about-the-programme')}</Title>
        <Quiet color={c.paperMuted} style={{ marginVertical: 5 }}>{lib.themeText('page.about', { name: coach.name })}</Quiet>
        {!!names.length && <Chips style={{ marginTop: 3 }}>{names.map(n => <Chip key={n} paper title={n} />)}</Chips>}
      </View>
      <View style={{ marginVertical: 10, padding: 14 }}>
        <Together><Btn kind="main" wide={false} title={lib.text('par_open.enquire-now')} onPress={enquire} /><PaperBtn title={lib.text('par_open.ask-a-question')} onPress={() => shell.go('par_faq')} /></Together>
        <Quiet color={c.paperMuted} style={{ marginTop: 8 }}>{lib.text('par_open.no-account-needed-your-details-go-only-to-th')}</Quiet>
      </View>
    </Body>
  </View>;
}

const READY = ['par_faq.what-are-the-timings', 'par_faq.where-are-the-classes', 'par_faq.what-are-the-fees', 'par_faq.what-age-is-it-for', 'par_faq.can-we-try-a-class', 'par_faq.is-it-safe'] as const;
const QUESTION_MAX = 150;
/** The course of the page's subject; one without a course of its own gets the general one, as its coach does. null while it is on its way or when it could not be fetched: then only the coach's facts answer. */
function useCourseOf(page: ParentPage): ExpertisePack | null {
  const code = subjectOfClass({ subjects: page.subject ? [page.subject] : [] }).code, [read, setRead] = useState<{ code: string; pack: ExpertisePack | null } | null>(null);
  useEffect(() => { let live = true; void loadPackResult(code).then(r => { if (live) setRead({ code, pack: r.fellBack === 'load-failed' || r.fellBack === 'code-mismatch' ? null : r.pack }); }); return () => { live = false; }; }, [code]);
  return read?.code === code ? read.pack : null;
}
export function AskPage({ page }: { page: ParentPage }) {
  const { lib, t } = useLook(), shell = useShell(), course = useCourseOf(page), [questions, setQuestions] = useState<string[]>([]), [own, setOwn] = useState(''), asked = questions.map(q => ({ q, ...answerFor(q, page, lib, course) }));
  function ask(question: string) {
    const q = question.trim(); if (!q) return false;
    // Counted by kind for the coach, never with the words or who asked.
    if (page.ref) void recordPageEvent(supabase as unknown as PageEventClient, page.ref.ref, 'question', questionKeyForIntent(matchIntent(q)));
    setQuestions(now => [...now, q]); return true;
  }
  const askOwn = () => { if (ask(own)) setOwn(''); };
  return <Page title={t('par_faq.ask-learn')} sub={t('par_faq.answers-come-from-the-coach-s-own-facts')}>
    <Chips>{READY.map(k => <Chip key={k} title={t(k)} onPress={() => ask(t(k))} />)}</Chips>
    <View style={{ height: 10 }} />
    <View accessibilityLiveRegion="polite" style={{ marginBottom: asked.length ? 11 : 0 }}>
      {asked.map((a, i) => { const words = <><T weight={700}>{a.q}</T><Quiet style={{ marginTop: 4 }}>{a.text}</Quiet></>;
        return a.known ? <Card key={i}>{words}</Card> : <Card key={i} label={t('par_faq.ask-with-express-interest', { question: a.q })} onPress={() => shell.go('par_enq', { message: a.q })}>{words}</Card>; })}
      {asked.some(a => a.course) && <DraftNotice pack={course} />}
    </View>
    <FieldBox label={t('par_faq.your-question')} showLabel={false} placeholder={t('par_faq.type-your-own-question')} value={own} onChangeText={setOwn} maxLength={QUESTION_MAX} returnKeyType="send" onSubmitEditing={askOwn} />
    <View style={{ height: 10 }} />
    <Btn kind="main" title={t('par_faq.ask')} onPress={askOwn} />
    <Quiet style={{ marginTop: 8 }}>{t('par_faq.if-it-can-t-answer-it-says-so-and-sends-you')}</Quiet>
  </Page>;
}

/** V6 shows name, age and message. A phone number is added, because without one the coach cannot reply, and the agreement to share (05-DECISIONS section 1, ruling 3). */
export function EnquirePage({ page, message = '' }: { page: ParentPage; message?: string }) {
  const { t, coach, lib } = useLook(), shell = useShell(), online = useOnline(), lock = useRef(false);
  const [form, setForm] = useState<Enquiry>({ parent: '', age: '', phone: '', message, agree: false }), [errors, setErrors] = useState<EnquiryErrors>({}), [state, setState] = useState<'open' | 'sending' | 'failed' | 'sent'>('open');
  const set = (k: keyof Enquiry) => (v: string | boolean) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };
  const error = (k: keyof Enquiry) => { const key = errors[k]; return key ? t(key) : null; };
  async function send() {
    if (lock.current) return;
    const wrong = checkEnquiry(form); setErrors(wrong); if (Object.keys(wrong).length) return;
    if (!page.ref) { shell.toast(t('par_enq.preview-only')); return; }
    lock.current = true; setState('sending');
    const ok = await sendEnquiry(supabase as unknown as RpcLike, page.ref.ref, form);
    lock.current = false; setState(ok ? 'sent' : 'failed');
  }
  return <Page title={t('par_enq.express-interest')} sub={t('par_enq.goes-straight-to-the-coach')}>
    {state === 'sent' ? <Card><View accessibilityRole="alert" style={{ alignItems: 'center' }}><T size={40} aria-hidden>🙌</T><Title center>{t('par_enq.thank-you')}</Title><Quiet center>{t('par_enq.reply-soon')}</Quiet></View></Card> : <>
      <FieldBox label={t('par_enq.your-name')} value={form.parent} onChangeText={set('parent')} maxLength={40} autoComplete="given-name" error={error('parent')} />
      <View style={{ height: 10 }} />
      <FieldBox label={t('par_enq.child-s-age')} accessibilityLabel={t('par_enq.child-age')} value={form.age} onChangeText={v => set('age')(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" error={error('age')} />
      <View style={{ height: 10 }} />
      <FieldBox label={t('par_enq.message')} value={form.message} onChangeText={set('message')} multiline numberOfLines={3} maxLength={MESSAGE_MAX} error={error('message')} style={{ marginTop: -2.9, minHeight: 24 + 58.8 * lib.look.textScale }} />
      <View style={{ height: 14.7 }} />
      <FieldBox label={t('par_enq.phone')} value={form.phone} onChangeText={set('phone')} maxLength={20} keyboardType="phone-pad" autoComplete="tel" error={error('phone')} />
      <View style={{ height: 10 }} />
      <Agree on={form.agree} onChange={set('agree')} label={t('par_enq.agree', { coach: coach.name || t('par_enq.the-coach') })} error={error('agree')} />
      <View style={{ height: 10 }} />
      {state === 'failed' && <Problem text={online ? t('par_enq.error-send') : t('shell.error-message')} />}
      <Btn kind="main" title={t(state === 'sending' ? 'par_enq.sending' : 'par_enq.send-to-the-coach')} disabled={state === 'sending'} onPress={() => { void send(); }} />
      <Quiet style={{ marginTop: 8 }}>{t('par_enq.the-coach-sees-your-details-nobody-else-does')}</Quiet>
    </>}
  </Page>;
}
function Problem({ text }: { text: string }) { const { c } = useLook(); return <T accessibilityRole="alert" size={12.5} weight={600} color={c.bad} style={{ marginBottom: 8 }}>{text}</T>; }
function Agree({ on, onChange, label, error }: { on: boolean; onChange: (on: boolean) => void; label: string; error: string | null }) {
  const { c } = useLook();
  return <View><Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(!on)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View aria-hidden style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: on ? c.main : c.line, backgroundColor: on ? c.main : c.field, alignItems: 'center', justifyContent: 'center' }}>{on && <T size={13} weight={800} line={1.2} color={c.onMain}>✓</T>}</View>
    <Quiet style={{ flex: 1 }}>{label}</Quiet></Pressable>{!!error && <Problem text={error} />}</View>;
}
