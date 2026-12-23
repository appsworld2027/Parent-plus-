// V6-XSC-26: the safety card of one student. Looks only: src/safety/useSafetyCard.ts owns the checks, and the database answers only the owner.
// Nothing here goes to a toast: what is on this card is said on this card.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { useSafetyCard } from '../../safety/useSafetyCard';
import { Btn, ErrorText, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Quiet } from '../../ui/v6/parts';
import { Loading } from '../../ui/v6/states';
import { can } from './can';
import { Alert, Framed } from './studentParts';

type Props = { student: string; name: string; /** An archived student: shown, not changed. */ readOnly?: boolean; onBack: () => void };
export function SafetyNote({ student, name, readOnly = false, onBack }: Props) {
  const { t } = useLook(), { academy } = useAuth();
  // Not the owner: nothing is asked for. The warning stays, because there may well be a card.
  return <Framed testID="v6-safety-card" title={t('safety_card.safety-card')} sub={name} onBack={onBack}>{can.safetyNote(academy) ? <Form key={student} student={student} readOnly={readOnly} /> : <Alert>{t('safety_card.load-failed')}</Alert>}</Framed>;
}
function Form({ student, readOnly }: { student: string; readOnly: boolean }) {
  const { t } = useLook(), s = useSafetyCard({ studentId: student }), editable = !s.busy && !s.locked && !readOnly;
  // No empty fields while the card is being read: they would look like a child without a contact.
  if (s.loading) return <><Quiet>{t('safety_card.private-to-you')}</Quiet><Loading /></>;
  return <>
    <Quiet>{t('safety_card.private-to-you')}</Quiet>
    {s.loadFailed && <Alert>{t('safety_card.load-failed')}</Alert>}
    <Card><View style={{ gap: 12 }}>
      <FieldBox label={t('safety_card.emergency-contact')} value={s.contact} onChangeText={s.typeContact} placeholder={t('safety_card.emergency-contact-hint')} editable={editable} />
      <FieldBox label={t('safety_card.who-may-pick-up')} value={s.pickup} onChangeText={s.typePickup} placeholder={t('safety_card.who-may-pick-up-hint')} editable={editable} />
      {s.exists && <Quiet>{t('safety_card.card-saved')}</Quiet>}
      {!readOnly && <Btn kind="main" title={t('safety_card.save')} disabled={s.busy || s.locked} onPress={() => { void s.onSave(); }} />}
      {!!s.message && (s.bad ? <ErrorText size={13} message={s.message} /> : <Banner tone="good" top={0}>{s.message}</Banner>)}
    </View></Card>
  </>;
}
