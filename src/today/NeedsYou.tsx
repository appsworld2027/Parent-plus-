import { prototypeWeight } from '../ui/prototypeTheme';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PrototypeIcon } from '../ui/PrototypeIcon';
import { Text } from '../ui/Typography';
import { getStudentsNeedingFeedback, formatNeedsYouMessage } from './needsYou';
import type { Student } from '../roster/model';
import type { Enrolment } from '../roster/model';
import type { Observation } from '../observations/model';
import type { ObservationContext, Recipient } from '../observations/model';
import type { ClassSession } from '../classes/model';
import type { Academy } from '../auth/AuthProvider';
import type { Invoice } from '../fees/model';
import { overdueFees, formatOverdueMessage, formatPending } from './overdueFees';

type Props = {
  academy: Academy;
  students: Student[];
  enrolments: Enrolment[];
  observations: Observation[];
  recipients: Recipient[];
  invoices?: Invoice[];
  onPressFees?: () => void;
  onPress: () => void;
  loading?: boolean;
  error?: string | null;
  feedbackError?: string | null;
  feesError?: string | null;
  trialRequestsCount?: number;
  parentApprovalsCount?: number;
  unreadMessagesCount?: number;
  pastMissingAttendanceCount?: number;
  onPressTrials?: () => void;
  onPressApprovals?: () => void;
  onPressMessages?: () => void;
  onPressSchedule?: () => void;
};

export function NeedsYou({
  academy,
  students,
  enrolments,
  observations,
  recipients,
  invoices = [],
  onPressFees = () => {},
  onPress,
  loading = false,
  error = null,
  feedbackError = null,
  feesError = null,
  trialRequestsCount = 0,
  parentApprovalsCount = 0,
  unreadMessagesCount = 0,
  pastMissingAttendanceCount = 0,
  onPressTrials = () => {},
  onPressApprovals = () => {},
  onPressMessages = () => {},
  onPressSchedule = () => {},
}: Props) {
  // Loading state: show "Checking…" muted line, no count, no "All caught up"
  if (loading) {
    return (
      <View style={s.card} accessibilityLiveRegion="polite">
        <Text style={s.loadingText}>Checking…</Text>
      </View>
    );
  }

  // Error state: show only the error line with the reference
  if (error) {
    return (
      <View style={s.card} accessibilityLiveRegion="polite">
        <Text style={s.errorText}>{error}</Text>
      </View>
    );
  }

  const needsYouStudents = getStudentsNeedingFeedback(
    students,
    enrolments,
    observations,
    recipients,
    academy.timezone
  );
  const count = feedbackError ? 0 : needsYouStudents.length;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: academy.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const fees = overdueFees(invoices, students, enrolments, today);

  if (
    count === 0 &&
    fees.students === 0 &&
    trialRequestsCount === 0 &&
    parentApprovalsCount === 0 &&
    unreadMessagesCount === 0 &&
    pastMissingAttendanceCount === 0 &&
    !feedbackError &&
    !feesError
  ) {
    return (
      <View style={s.card} accessibilityLiveRegion="polite">
        <Text style={s.caughtUpTitle}>All caught up</Text>
        <Text style={s.caughtUpBody}>New requests will show here</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {count > 0 && <Pressable accessibilityRole="button" accessibilityLabel={formatNeedsYouMessage(count)} onPress={onPress} style={s.card}>
        <View style={s.row}>
          <View testID="needs-you-feedback-count" style={[s.iconWrapper, { backgroundColor: c.grape }]}><Text style={s.avatarText}>{count}</Text></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{formatNeedsYouMessage(count)}</Text>
            <Text style={s.subText}>No update for over a week</Text>
          </View>
          <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
        </View>
      </Pressable>}
      {fees.students > 0 && <Pressable accessibilityRole="button" accessibilityLabel={formatOverdueMessage(fees.students)} onPress={onPressFees} style={s.card}>
        <View style={s.row}>
          <View style={[s.iconWrapper, { backgroundColor: c.rose }]}><View testID="needs-you-fees-wallet"><PrototypeIcon name="wallet" size={18} strokeWidth={2.2} color={v4.color.avatarInk} /></View></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{formatOverdueMessage(fees.students)}</Text>
            <Text style={s.subText}>{formatPending(fees.pendingPaise)}</Text>
          </View>
          <View testID="needs-you-fees-chevron"><PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} /></View>
        </View>
      </Pressable>}
      {trialRequestsCount > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${trialRequestsCount} trial ${trialRequestsCount === 1 ? 'request' : 'requests'} waiting`} onPress={onPressTrials} style={s.card}>
        <View style={s.row}>
          <View style={[s.iconWrapper, { backgroundColor: c.grape }]}><Text style={s.avatarText}>{trialRequestsCount}</Text></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{trialRequestsCount} trial {trialRequestsCount === 1 ? 'request' : 'requests'} waiting</Text>
            <Text style={s.subText}>Review in Students</Text>
          </View>
          <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
        </View>
      </Pressable>}
      {parentApprovalsCount > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${parentApprovalsCount} parent ${parentApprovalsCount === 1 ? 'connection' : 'connections'} to approve`} onPress={onPressApprovals} style={s.card}>
        <View style={s.row}>
          <View style={[s.iconWrapper, { backgroundColor: c.grape }]}><Text style={s.avatarText}>{parentApprovalsCount}</Text></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{parentApprovalsCount} parent {parentApprovalsCount === 1 ? 'connection' : 'connections'} to approve</Text>
            <Text style={s.subText}>Approve before feedback is shared</Text>
          </View>
          <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
        </View>
      </Pressable>}
      {unreadMessagesCount > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${unreadMessagesCount} unread parent ${unreadMessagesCount === 1 ? 'message' : 'messages'}`} onPress={onPressMessages} style={s.card}>
        <View style={s.row}>
          <View style={[s.iconWrapper, { backgroundColor: c.grape }]}><Text style={s.avatarText}>{unreadMessagesCount}</Text></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{unreadMessagesCount} unread parent {unreadMessagesCount === 1 ? 'message' : 'messages'}</Text>
            <Text style={s.subText}>Reply in the app</Text>
          </View>
          <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
        </View>
      </Pressable>}
      {pastMissingAttendanceCount > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${pastMissingAttendanceCount} past ${pastMissingAttendanceCount === 1 ? 'class' : 'classes'} missing attendance`} onPress={onPressSchedule} style={s.card}>
        <View style={s.row}>
          <View style={[s.iconWrapper, { backgroundColor: c.rose }]}><Text style={s.avatarText}>{pastMissingAttendanceCount}</Text></View>
          <View style={s.textColumn}>
            <Text style={s.countText}>{pastMissingAttendanceCount} past {pastMissingAttendanceCount === 1 ? 'class' : 'classes'} missing attendance</Text>
            <Text style={s.subText}>Open Schedule to mark</Text>
          </View>
          <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
        </View>
      </Pressable>}
      {feedbackError && <Text style={s.errorText}>{feedbackError}</Text>}
      {feesError && <Text style={s.errorText}>{feesError}</Text>}
    </View>
  );
}

// QA-DEF-1912 (contract AC-09, changed 6 Dec): the list behind "N children need feedback". Same rule as the count
// (getStudentsNeedingFeedback); a feedback load error shows the error, never a guessed list.
export function NeedsFeedbackList({ academy, students, enrolments, observations, recipients, error = null, onPick }: {
  academy: Academy; students: Student[]; enrolments: Enrolment[]; observations: Observation[]; recipients: Recipient[];
  error?: string | null; onPick: (studentId: string) => void;
}) {
  const kids = error ? [] : getStudentsNeedingFeedback(students, enrolments, observations, recipients, academy.timezone);
  return <View style={{ gap: 10 }}>
    <Text accessibilityRole="header" style={s.listHeading}>Children who need feedback</Text>
    <Text style={s.subText}>No update for over a week. Tap a child to write one.</Text>
    {!!error && <Text style={s.errorText}>{error}</Text>}
    {!error && !kids.length && <View style={s.card}><Text style={s.caughtUpTitle}>Every child has had an update this week.</Text></View>}
    {kids.map(k => <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={k.name} onPress={() => onPick(k.id)} style={s.card}>
      <View style={s.row}>
        <View style={[s.iconWrapper, { backgroundColor: c.grape }]}><Text style={s.avatarText}>{k.name.trim().charAt(0).toUpperCase()}</Text></View>
        <View style={s.textColumn}><Text style={s.countText}>{k.name}</Text><Text style={s.subText}>Write an update</Text></View>
        <PrototypeIcon name="chev" size={20} strokeWidth={2.2} color={c.muted} />
      </View>
    </Pressable>)}
  </View>;
}

// Presets the Post form through ObservationsScreen's existing initialClass prop: the child's latest class that has started in a
// batch they are enrolled in today (not cancelled), else their next class. null when the batch has no class at all.
export function feedbackLaunchFor(context: ObservationContext, studentId: string, timezone: string, now: Date = new Date()): { session: ClassSession; students: string[] } | null {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const batches = new Set(context.enrolments.filter(e => e.student_id === studentId && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)).map(e => e.batch_id));
  const mine = context.sessions.filter(x => batches.has(x.batch_id) && x.status !== 'cancelled');
  const t = now.getTime();
  // Latest class that has started; before the first one, the soonest coming class (P28 review: never depend on the time of day).
  const session = mine.filter(x => Date.parse(x.starts_at) <= t).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))[0]
    ?? mine.filter(x => Date.parse(x.starts_at) > t).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
  return session ? { session, students: [studentId] } : null;
}

const s = StyleSheet.create({
  listHeading: { fontSize: 20, fontWeight: '800', color: c.white, letterSpacing: -0.3 },
  card: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: v4.radius.card,
    padding: v4.space.cardPad,
  },
  caughtUpTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: c.text,
  },
  caughtUpBody: {
    fontSize: 13,
    lineHeight: 20,
    color: c.muted,
    marginTop: 2,
  },
  loadingText: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: c.muted,
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: c.rose,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrapper: {
    width: v4.size.avatar,
    height: v4.size.avatar,
    borderRadius: v4.radius.avatar,
    backgroundColor: c.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: v4.color.avatarInk, fontSize: 14, fontWeight: '800' },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  countText: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: c.text,
  },
  subText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: c.muted,
  },
});
