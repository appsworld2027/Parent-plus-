// The rules of the safety card for the earlier form and the V6 one, moved unchanged from SafetyCardForm. What is typed or read here stays here: no notice, log or storage.
// Saving replaces the whole card, so nothing can be typed or saved until the kept one has been read, or when it cannot be read (P267).
// It also saves only over the card that was read: when another phone changed it, both are shown and the owner chooses (P280, S1).
import { useEffect, useRef, useState } from 'react';
import { exact } from '../library';
import { useLook } from '../ui/v6/look';
import { CARD_FIELDS, cardChanged, checkSafetyCard, type CardField, type CardInput } from './cardRules';
import { loadSafetyCard, saveSafetyCard } from './service';

export type SafetyCardInput = { studentId: string; save?: typeof saveSafetyCard; load?: typeof loadSafetyCard };
/** One line that is different on the card now. Nothing can be saved until the owner has chosen for each. */
export type Difference = { field: CardField; label: string; onCard: string; typed: string; useCard: () => void; useTyped: () => void };
export function useSafetyCard({ studentId, save = saveSafetyCard, load = loadSafetyCard }: SafetyCardInput) {
  const { t } = useLook(), [contact, setContact] = useState(''); const [pickup, setPickup] = useState('');
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [bad, setBad] = useState(false);
  const [kept, setKept] = useState<CardInput | null>(null), [open, setOpen] = useState<CardField[]>([]); // kept: the card as last read or saved
  const [loadFailed, setLoadFailed] = useState(false), turn = useRef(0); // turn: one per child, so a late answer about another child is dropped
  const [readFor, setReadFor] = useState<string | null>(null), loading = readFor !== studentId, locked = loading || loadFailed || open.length > 0; // compared with the child, so a change of child locks at once
  useEffect(() => {
    const mine = ++turn.current, here = () => turn.current === mine; setReadFor(null); setLoadFailed(false); setKept(null); setOpen([]); setContact(''); setPickup(''); setMessage(''); setBad(false); setBusy(false);
    Promise.resolve().then(() => load(studentId)).then(card => { if (here() && card) { setContact(card.contact); setPickup(card.pickup); setKept(card); } }).catch(() => { if (here()) setLoadFailed(true); }).finally(() => { if (here()) setReadFor(studentId); });
    return () => { turn.current++; };
  }, [studentId, load]);
  const typed: CardInput = { contact, pickup }, put = { contact: setContact, pickup: setPickup }, label = { contact: t('safety_card.emergency-contact'), pickup: t('safety_card.who-may-pick-up') };
  async function onSave() {
    if (locked || busy) return;
    const check = checkSafetyCard({ contact, pickup }, t);
    if (!check.ok) { setMessage(check.message); setBad(true); return; }
    const mine = turn.current, here = () => turn.current === mine, card: CardInput = { contact: check.contact, pickup: check.pickup };
    const saved = () => { setKept(card); setMessage(t('safety_card.saved')); }, failed = (words: string) => { setMessage(words); setBad(true); };
    setBusy(true); setMessage(''); setBad(false);
    try { await save(studentId, card, kept); if (here()) saved(); }
    catch (e) {
      if (!here()) return;
      if (!cardChanged(e)) { failed((e as { code?: string } | null)?.code === '42501' ? t('safety_card.not-yours') : t('safety_card.not-saved')); return; }
      try {
        const now = await load(studentId); if (!here()) return;
        // A line this phone did not change follows the card: the old words are never offered as "what you typed". When the card is gone, every line is asked about.
        const follows = CARD_FIELDS.filter(f => now && now[f] !== card[f] && card[f] === (kept?.[f] ?? '').trim()), differ = CARD_FIELDS.filter(f => (now?.[f] ?? '') !== card[f] && !follows.includes(f));
        if (!follows.length && !differ.length) { saved(); return; }
        for (const f of CARD_FIELDS) put[f](follows.includes(f) ? now![f] : card[f]);
        setKept(now); setOpen(differ); failed(differ.length ? [t('safety_card.changed'), ...follows.map(f => exact(t, 'safety_card.follows', { field: label[f] }))].join(' ') : t('safety_card.as-it-is'));
      } catch { if (here()) failed(t('safety_card.changed-unread')); }
    } finally { if (here()) setBusy(false); }
  }
  const chosen = (field: CardField) => { const left = open.filter(f => f !== field); setOpen(left); if (!left.length) { setMessage(t('safety_card.chosen')); setBad(false); } };
  const differs: Difference[] = loading ? [] : open.map(field => { const onCard = kept?.[field] ?? ''; return { field, label: label[field], onCard, typed: typed[field], useCard: () => { put[field](onCard); chosen(field); }, useTyped: () => chosen(field) }; });
  const type = (field: CardField) => (words: string) => { if (locked) return; put[field](words); setMessage(''); setBad(false); };
  /** Something typed that is not on the card, or a choice between two cards that is still open: leaving would lose it. */
  const changed = !loading && !loadFailed && (open.length > 0 || CARD_FIELDS.some(f => typed[f].trim() !== (kept?.[f] ?? '').trim()));
  return { changed, contact: loading ? '' : contact, pickup: loading ? '' : pickup, loading, /** Nothing can be typed or saved. */ locked, busy, message, bad, /** The words in both lines are the saved card. */ exists: !!kept && CARD_FIELDS.every(f => typed[f].trim() === kept[f].trim()), loadFailed, differs, onSave, typeContact: type('contact'), typePickup: type('pickup') };
}
