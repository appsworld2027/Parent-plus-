import React, { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { attendanceDrafts } from '../classes/localDrafts';
import { observationDrafts } from '../observations/localDrafts';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { hasSoundHere, hasUnsentWork } from '../v6/outbox/signOut';
import { useFeedbackMessage } from '../ui/ActionFeedback';
import { useLook } from '../ui/v6/look';
import { useAuth } from './AuthProvider';
import { isPractice } from './googleAuth';
import { unsentSummary, countVoiceDrafts } from './flows';

// Ask only when sign-out would delete unsent device work. No draft content is
// displayed here, and a storage read failure takes the cautious warning path.
type Props = { disabled?: boolean; loadVoiceDrafts?: () => Promise<{ createdAt: string }[]> };
/** The engine, shared by this button and the V6 one (src/v6/extra/Access.tsx). */
export function useSignOut({ loadVoiceDrafts }: Props) {
  const { logout, session } = useAuth(), { t } = useLook();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [items, setItems] = useState<string[]>([]);
  const [, publish] = useFeedbackMessage('error', 'Sign-out needs attention');
  async function finish() {
    setConfirm(false); setBusy(true);
    try { const message = await logout(); if (message) publish(message); }
    finally { setBusy(false); }
  }
  async function check() {
    setBusy(true);
    let summary = unsentSummary({ attendance: 0, observation: 0, unreadable: true }, t);
    try {
      const [att, obs, voice, waits] = await Promise.all([attendanceDrafts.read(), observationDrafts.read(), countVoiceDrafts(loadVoiceDrafts, Date.now()), hasUnsentWork(session?.user.id)]);
      const said = (other: boolean) => unsentSummary({ attendance: att ? 1 : 0, observation: obs ? 1 : 0, voice: voice ?? 0, other, unreadable: voice === null }, t);
      const known = said(waits); summary = known.warn || !await hasSoundHere(session?.user.id) ? known : said(true);
    } catch { /* Warn before deleting an unreadable draft too. */ }
    setBusy(false);
    setItems(summary.lines);
    if (summary.warn || isPractice(session)) setConfirm(true); else await finish();
  }
  return { practice: isPractice(session), busy, confirm, setConfirm, items, check, finish };
}
export function SignOutButton({ disabled = false, loadVoiceDrafts }: Props) {
  const { busy, confirm, setConfirm, items, check, finish } = useSignOut({ loadVoiceDrafts });
  return <>
    <Pressable accessibilityRole="button" disabled={disabled || busy} style={[s.button, (disabled || busy) && { opacity: 0.5 }]} onPress={() => { void check(); }}><Text style={s.label}>{busy ? 'Signing out…' : 'Sign out'}</Text></Pressable>
    <ConfirmDialog visible={confirm} title="Remove unsent device drafts and sign out?"
      message={`${items.length ? `Unsent on this device: ${items.join(', ')}. ` : ''}What is only on this phone is removed on sign-out: unfinished attendance, feedback and recordings, and sound you kept. Keep editing to save your work to your workspace first. Records already saved in your workspace are kept.`}
      confirmLabel="Remove drafts and sign out" cancelLabel="Keep editing" onConfirm={() => { void finish(); }} onCancel={() => setConfirm(false)} />
  </>;
}
const s=StyleSheet.create({button:{backgroundColor:c.raised,minHeight:44,padding:13,borderRadius:14,alignItems:'center'},label:{color:c.white,fontSize:13.5,fontWeight:'800'}});
