import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { StaffRolesCard } from '../staff/StaffRolesCard';
import { AssistantsCard } from '../staff/AssistantsCard';

// Menu > Staff and roles (P70). V6 S-40 / BR-05, PROVISIONAL D-04: the owner adds Admins and Coaches, an Admin adds Coaches only and the card says
// "Only the owner can add Admins."; a Coach or an unknown role never sees the card (StaffRolesCard fails closed). The database is the real gate.
type Props = { academy: Pick<Academy, 'id' | 'role'> | null; client?: Parameters<typeof StaffRolesCard>[0]['client']; loadBatches?: Parameters<typeof StaffRolesCard>[0]['loadBatches'] };
export function StaffView({ academy, client, loadBatches }: Props) {
  return <View>
    <Text accessibilityRole="header" style={s.heading}>Staff and roles</Text>
    {academy ? <>
      <StaffRolesCard role={academy.role} academy={academy.id} {...(client !== undefined ? { client } : {})} {...(loadBatches ? { loadBatches } : {})} />
      <AssistantsCard academy={academy.id} />
    </> : <Text style={s.small}>Sign in to manage staff.</Text>}
  </View>;
}
const s = StyleSheet.create({ heading: { color: c.text, fontWeight: '700', fontSize: 22, marginBottom: 8 }, small: { color: c.muted, fontSize: 13 } });
