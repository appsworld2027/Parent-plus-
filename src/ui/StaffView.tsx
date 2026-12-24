import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { StaffRolesCard } from '../staff/StaffRolesCard';
import { AssistantsCard } from '../staff/AssistantsCard';
import { InviteCoachCard } from '../spaces/InviteCoachCard';
import { ConfirmChangesCard } from '../spaces/ConfirmChangesCard';

// Menu > Staff and roles (P70). Founder decision D-04 (P69 #253): only the owner manages staff. An Admin may open this page but it is read-only
// ("Only the owner manages staff.", no add or remove). A Coach or an unknown role sees no staff card. The database is the real gate.
type Props = { academy: (Pick<Academy, 'id' | 'role'> & Partial<Pick<Academy, 'timezone'>>) | null; client?: Parameters<typeof StaffRolesCard>[0]['client']; loadBatches?: Parameters<typeof StaffRolesCard>[0]['loadBatches'] };
export function StaffView({ academy, client, loadBatches }: Props) {
  const zone = academy?.timezone ? { timezone: academy.timezone } : {};
  return <View>
    <Text accessibilityRole="header" style={s.heading}>Staff and roles</Text>
    {!academy ? <Text style={s.small}>Sign in to manage staff.</Text> : academy.role === 'owner' ? <>
      <StaffRolesCard role={academy.role} academy={academy.id} {...zone} {...(client !== undefined ? { client } : {})} {...(loadBatches ? { loadBatches } : {})} />
      <ConfirmChangesCard academy={academy.id} side="owner" />
      <InviteCoachCard academy={academy.id} />
      <AssistantsCard academy={academy.id} {...zone} />
    </> : <Text style={s.small}>Only the owner manages staff.</Text>}
  </View>;
}
const s = StyleSheet.create({ heading: { color: c.text, fontWeight: '700', fontSize: 22, marginBottom: 8 }, small: { color: c.muted, fontSize: 13 } });
