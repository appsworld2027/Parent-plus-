// The rules of the safety card for the earlier form and the V6 one, moved unchanged from SafetyCardForm. What is typed or read here stays here: no notice, log or storage.
// Saving replaces the whole card, so nothing can be typed or saved until the kept one has been read, or when it cannot be read (P267).
import { useEffect, useState } from 'react';
import { useLook } from '../ui/v6/look';
import { checkSafetyCard } from './cardRules';
import { loadSafetyCard, saveSafetyCard } from './service';

export type SafetyCardInput = { studentId: string; save?: typeof saveSafetyCard; load?: typeof loadSafetyCard };
export function useSafetyCard({ studentId, save = saveSafetyCard, load = loadSafetyCard }: SafetyCardInput) {
  const { t } = useLook(), [contact, setContact] = useState(''); const [pickup, setPickup] = useState('');
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [bad, setBad] = useState(false);
  const [exists, setExists] = useState(false); const [loadFailed, setLoadFailed] = useState(false);
  const [readFor, setReadFor] = useState<string | null>(null), loading = readFor !== studentId, locked = loading || loadFailed; // compared with the child, so a change of child locks at once
  useEffect(() => {
    let active = true; setReadFor(null); setLoadFailed(false); setExists(false); setContact(''); setPickup(''); setMessage(''); setBad(false);
    Promise.resolve().then(() => load(studentId)).then(card => { if (active && card) { setContact(card.contact); setPickup(card.pickup); setExists(true); } }).catch(() => { if (active) setLoadFailed(true); }).finally(() => { if (active) setReadFor(studentId); });
    return () => { active = false; };
  }, [studentId, load]);
  async function onSave() {
    if (locked || busy) return;
    const check = checkSafetyCard({ contact, pickup }, t);
    if (!check.ok) { setMessage(check.message); setBad(true); return; }
    setBusy(true); setMessage(''); setBad(false);
    try { await save(studentId, { contact: check.contact, pickup: check.pickup }); setExists(true); setMessage(t('safety_card.saved')); }
    catch (e) { setMessage((e as { code?: string } | null)?.code === '42501' ? t('safety_card.not-yours') : t('safety_card.not-saved')); setBad(true); }
    finally { setBusy(false); }
  }
  return { contact: loading ? '' : contact, pickup: loading ? '' : pickup, loading, /** Nothing can be typed or saved. */ locked, busy, message, bad, exists, loadFailed, onSave,
    typeContact: (typed: string) => { if (locked) return; setContact(typed); setMessage(''); }, typePickup: (typed: string) => { if (locked) return; setPickup(typed); setMessage(''); } };
}
