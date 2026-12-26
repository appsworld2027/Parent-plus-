// V6-SCR-05 Tell us when you teach, and Add a class. Voice, Photo and Text open one sheet (ClassSheet); Manual is a form. One result: sittings handed to the caller.
// V6-ACT-28 (the tabs), 29 (days), 33 (I'll add this later), 63 to 89 (the sheet and the time row).
import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { Btn, Steps, T } from '../../ui/v6/kit';
import { v6Date } from '../../ui/v6/dates';
import { closer, useTight } from '../../ui/v6/dock';
import { Card, Label, LaterLink, Quiet, RoundButton, Segments, Space } from '../../ui/v6/parts';
import { ScrollInside, type Reveal } from '../../ui/v6/body';
import { Page } from '../shell/Frame';
import { ClassLine, Remove } from './ClassLine';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { useShell, useUnsaved } from '../shell/context';
import { createWebEngine } from '../../voice/Recorder';
import type { WeekFrom } from '../coachType';
import { ClassSheet, type SheetServices, type SheetWay } from './ClassSheet';
import { ManualForm } from './ManualForm';
import { dayText, heardText } from './text';
import { classRows, rowKey, type Day, type Sitting } from './week';
import type { StartsLater } from './save';
import { hearVoice, seePhoto } from './service';
import { readWords } from './reading';

const ICON = { voice: '🎙', photo: '📷', text: '⌨' } as const;
const live = (): SheetServices => ({ engine: createWebEngine(), hear: hearVoice, see: seePhoto, read: async (academy, way, words) => (await readWords(academy, way, words)).classes });

export function ScheduleScreen({ academy, addDay, added, week, onBack, onTitleBack, onRead, onAdd, onRemove, onPreview, onLater, services: given }: {
  academy: string;
  /** Set when a class is added from an empty day (V6-R-23): only the manual form, that day picked, no steps. */
  addDay?: Day | null;
  /** Typed and not confirmed yet. */ added: Sitting[]; /** Every class a new one is compared with. */ week: readonly Sitting[]; onBack: () => void;
  /** Set when nothing is behind and the title's Back must go somewhere of this screen's own. */ onTitleBack?: () => void;
  /** Save my classes in the sheet: false when all of them are in the week already. */ onRead: (classes: Sitting[], /** How they came in. */ from: SheetWay) => boolean;
  /** Resolves false when the class could not be saved, 'there' when it was on the schedule already, 'holiday' when there is no date for it, 'left' when the coach left first and nothing was made, or the first date when today's hour has gone (add mode). */
  onAdd: (week: Sitting[]) => Promise<boolean | 'there' | 'holiday' | 'left' | StartsLater> | boolean; /** What stays of `added`. */ onRemove?: (next: Sitting[]) => void; onPreview: () => void; onLater: () => void; services?: SheetServices;
}) {
  const { lib } = useLook(), { toast, hold } = useShell(), adding = !!addDay;
  const [way, setWay] = useState<WeekFrom>(adding ? 'manual' : 'voice'), [sheet, setSheet] = useState<SheetWay | null>(null), [toTime, setToTime] = useState(false);
  const [typed, setTyped] = useState(false), [busy, setBusy] = useState(false), [services] = useState(() => given ?? live()); useUnsaved(typed);
  // The shell asks for its own Back; a Back of this screen's own asks here (QA-DEF-13369).
  const [leaving, setLeaving] = useState(false), titleBack = onTitleBack && (() => { if (typed) setLeaving(true); else onTitleBack(); });
  const here = useRef(true), lock = useRef(false), card = useRef<React.ComponentRef<typeof View>>(null), list = useRef<Reveal>(null), body = useRef<React.ComponentRef<typeof ScrollView>>(null), newest = useRef('');
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const pick = (next: WeekFrom) => { setWay(next); setToTime(false); setTyped(false); };
  /** Back on the button that opened it, or its twin when another way was chosen inside. */
  const close = () => { setSheet(null); if (Platform.OS === 'web') setTimeout(() => (card.current as unknown as HTMLElement | null)?.querySelector<HTMLElement>('[role=button],button')?.focus(), 0); };

  async function add(classes: Sitting[]): Promise<boolean> {
    if (lock.current) return false; lock.current = true; setBusy(true);
    try {
      newest.current = rowKey(classes[classes.length - 1]); if (adding) hold(false); // saving leaves this screen by itself
      const saved = await onAdd(classes), kept = () => { if (here.current) hold(typed); /* else it is the next screen that would ask */ return false; };
      if (!saved) { toast(lib.text('b_schedule.not-saved')); return kept(); }
      if (saved === 'left') return false;
      if (saved === 'there') { toast(lib.text('b_schedule.already-there', { name: classes[0].name })); return kept(); }
      if (saved === 'holiday') { toast(lib.text('b_schedule.all-holidays')); return kept(); }
      if (adding && typeof saved === 'object') toast(lib.text('b_schedule.class-starts-on', { day: dayText(lib, saved.day), date: v6Date(saved.date, { year: false }) }));
      else if (adding) toast(lib.text('b_schedule.class-added-on', { day: dayText(lib, classes[0].day) }));
      else if (here.current) toast(lib.text('b_schedule.added'));
      return true;
    } finally { lock.current = false; if (here.current) setBusy(false); }
  }
  // The class just added is scrolled into view (V6.5 CHG-29).
  useEffect(() => { const at = newest.current ? classRows(added).findIndex(r => r.key === newest.current) : -1; if (at < 0) return; newest.current = ''; list.current?.reveal(at);
    // On a small phone the list itself stands lower than the button bar: the screen goes to its end as well, once it is still (QA-DEF-15011).
    const end = setTimeout(() => body.current?.scrollToEnd({ animated: false }), 250); return () => clearTimeout(end); }, [added]);
  const rows = classRows(added), ways = (['voice', 'photo', 'text', 'manual'] as const).map(id => ({ id, name: lib.text(`b_schedule.${id}`) }));
  return <Page title={lib.text(adding ? 'b_schedule.add-a-class' : 'b_schedule.tell-us-when-you-teach')} onBack={titleBack} scrollRef={body}>
      {!!onTitleBack && <Ask visible={leaving} title={lib.text('shell.leave-title')} message={lib.text('shell.leave-message')} yes={lib.text('shell.leave')} no={lib.text('shell.keep-editing')}
        onYes={() => { setLeaving(false); onTitleBack(); }} onNo={() => setLeaving(false)} />}
      {!adding && <Steps at={3} names={[lib.text('common.profile'), lib.text('common.academy'), lib.text('common.classes')]} />}
      <T accessibilityRole="header" size={21} weight={700} line={1.2} track={-0.01}>{adding ? lib.text('b_schedule.add-a-class-on', { day: dayText(lib, addDay!) }) : lib.text('common.we-ll-do-the-rest')}</T>
      <Quiet>{lib.text(adding ? 'b_schedule.pick-the-day' : 'b_schedule.classes-plan-and-page-follow-from-this-one-s')}</Quiet>
      {!adding && <Segments items={ways} value={way} onChange={pick} />}

      {way !== 'manual' && <Card>
        <Quiet center>{lib.text(`cap.${way}-hint`)}</Quiet>
        <View ref={card} style={{ marginTop: 10 }}><RoundButton plain icon={ICON[way]} label={lib.text(`cap.${way}-tap`)} onPress={() => setSheet(way)} /></View>
        <T weight={700} style={{ textAlign: 'center', marginTop: 10 }}>{lib.text(`cap.${way}-tap`)}</T>
        <Quiet center>{lib.text('cap.ai-sets-up')}</Quiet>
      </Card>}
      {way === 'manual' && <ManualForm after={adding ? 0 : 10} week={week} startDay={addDay} toTime={toTime} onTyped={setTyped} onAdd={add} say={toast} busy={busy} />}
      {way === 'manual' && !adding && rows.length > 0 && <>
        <Added>{lib.text('b_schedule.added-so-far')}</Added>
        <ScrollInside ref={list} min={104} label={lib.text('b_schedule.classes-added-so-far')}>{rows.map(r => <ClassLine key={r.key} name={r.name} when={heardText(lib, r)} side={<Remove name={r.name} onPress={() => onRemove?.(added.filter(s => rowKey(s) !== r.key))} />} />)}</ScrollInside>
        <Space />
        <Btn kind="main" title={lib.text('b_schedule.preview-my-week')} onPress={onPreview} />
      </>}

      <WayOut after={way !== 'manual' || adding ? 'card' : rows.length ? 'button' : 'form'} title={lib.text(adding ? 'b_schedule.cancel' : 'b_schedule.i-ll-add-this-later')} onPress={adding ? onBack : onLater} />
      {sheet && <ClassSheet way={sheet} academy={academy} week={week} services={services} onWay={next => { setSheet(next); setWay(next); }} onClose={close}
        onManual={() => { setSheet(null); setWay('manual'); setToTime(true); }}
        onSave={(classes, from) => { hold(false); if (!onRead(classes, from)) { close(); toast(lib.text('b_schedule.is-in-week')); } }} />}
  </Page>;
}
/** V6.5's spaces on this screen: beside each other the margins of two parts count once, the larger; in the manual way, a column, they add up. */
function Added({ children }: { children: string }) { return <Label style={{ marginTop: closer(11, useTight()) + 12, marginBottom: 2 }}>{children}</Label>; }
function WayOut({ after, ...link }: { after: 'card' | 'form' | 'button'; title: string; onPress: () => void }) { const card = closer(11, useTight()); return <View style={{ marginBottom: -4 /* 2 under it here, not 6 */ }}><LaterLink top={after === 'button' ? 5.9 /* V6's 4, and the 6 around it that also answer */ : after === 'form' ? card + 4 : card} {...link} /></View>; }
