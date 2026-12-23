// V6-ACT-02: a short confirmation over the bottom of the screen for 2.3 s (the prototype's `.toast`). Use it on V6 screens in place of
// ActionFeedback, which holds a row of its own and pushes the screen down. A failure needs action, so it stays until dismissed.
import React, { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, View } from 'react-native';
import { useFeedback } from '../ActionFeedback';
import { T, useBottomSpace } from './kit';
import { Appear } from './motion';

export const TOAST_MS = 2300, BAR_HEIGHT = 76;

/** The card itself rises into place as the message appears. */
export function Card({ shown = true, children }: React.PropsWithChildren<{ shown?: boolean }>) {
  if (!shown) return <View>{children}</View>;
  return <Appear testID="v6-toast" style={{ backgroundColor: '#eaf3fa', borderRadius: 16, paddingVertical: 11, paddingHorizontal: 14 }}>{children}</Appear>;
}
/** V6 shows it 84 points above the bottom of the page, and that is the bottom bar's top where there is one. */
export function Toast({ overBar = false }: { overBar?: boolean }) {
  const inset = useBottomSpace();
  const { notice, dismiss } = useFeedback();
  const failed = notice?.kind === 'error';
  useEffect(() => {
    if (!notice) return;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(notice.message); // liveRegion below is Android and web only
    if (notice.kind === 'error') return;
    const timer = setTimeout(() => dismiss(notice.source), notice.autoDismissMs ?? TOAST_MS);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  const words = { size: 13, weight: 700, color: '#0b1b29' } as const;
  // The live region is always there, so a screen reader hears what arrives in it. Dismiss sits outside it so only the message is read out.
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 14, right: notice ? -14 : 14, /* V6's card runs to the edge of the phone */ bottom: 84 + (overBar ? BAR_HEIGHT + Math.max(0, inset - 12) : 0), zIndex: 10 }}>
    <Card key={notice ? `${notice.source}-${notice.message}` : 'none'} shown={!!notice}>
      <View role={failed ? 'alert' : 'status'} accessibilityLiveRegion={failed ? 'assertive' : 'polite'}>
        {failed && !!notice?.title && <T {...words}>{notice.title}</T>}
        {notice && <T {...words}>{notice.message}</T>}
      </View>
      {failed && <Pressable accessibilityRole="button" accessibilityLabel="Dismiss notification" onPress={() => dismiss()} style={{ minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', paddingHorizontal: 11 }}>
        <T {...words}>Dismiss</T></Pressable>}
    </Card>
  </View>;
}
