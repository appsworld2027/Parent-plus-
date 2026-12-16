// G+5: the visible, non-blocking notice for a pack that still needs a qualified-coach review (founder directive 16 Dec 2026).
// Renders nothing for other packs. Never a button, never disables anything.
import React from 'react';
import { View } from 'react-native';
import { getPack, packReleaseState, type ExpertisePack, type PackCode } from '../curriculum';
import { tr, type Language } from '../identity';
import { Text } from './Typography';

type Props = { pack?: Pick<ExpertisePack, 'code' | 'review'> | null; packCode?: PackCode; language?: Language };
export function DraftNotice({ pack, packCode, language = 'en' }: Props) {
  // A code resolves through getPack (a bundled pack, or a later pack already loaded this session).
  const state = packReleaseState(pack ?? (packCode ? getPack(packCode) : null));
  if (!state.notice) return null;
  return <View accessibilityRole={'status' as never} accessibilityLiveRegion="polite" style={{ borderWidth: 1, borderColor: '#C9A227', backgroundColor: '#FFF8DC', borderRadius: 10, padding: 10, marginVertical: 6 }}>
    <Text style={{ color: '#4A3B00', fontSize: 14 }}>{tr(state.noticeKey, language)}</Text>
  </View>;
}
