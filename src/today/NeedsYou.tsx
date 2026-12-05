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
import type { Recipient } from '../observations/model';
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

  if (count === 0 && fees.students === 0 && !feedbackError && !feesError) {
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
      {feedbackError && <Text style={s.errorText}>{feedbackError}</Text>}
      {feesError && <Text style={s.errorText}>{feesError}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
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
