// .tsx so the boundary test treats it as presentation (it uses React state); no JSX, no data access beyond the service.
// Hook: loads and saves the coach's FAQ answers through the service. UI state only; rules live in editor.ts and on the server.
import { useCallback, useEffect, useState } from 'react';
import { loadMyFaq, saveFaq, type FaqAnswers, type FaqRpcClient, type MyFaq } from './service';
import { draftErrors } from './editor';
import type { EditableIntent } from './types';

export function useFaqAnswers(client: FaqRpcClient) {
  const [mine, setMine] = useState<MyFaq | null>(null);
  const [values, setValues] = useState<FaqAnswers>({ fees: '', seats: '', bring: '' });
  const [errors, setErrors] = useState<Partial<Record<EditableIntent, string>>>({});
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; loadMyFaq(client).then(r => { if (!live) return;
    if (!r.mine) { setLoadError(r.error ?? 'Could not load your answers.'); return; }
    setMine(r.mine); setValues({ fees: r.mine.drafts.fees ?? '', seats: r.mine.drafts.seats ?? '', bring: r.mine.drafts.bring ?? '' }); });
    return () => { live = false; }; }, [client]);
  const setValue = useCallback((k: EditableIntent, v: string) => setValues(x => ({ ...x, [k]: v })), []);
  const save = useCallback(async () => {
    if (!mine || busy) return;
    const local = draftErrors(values);
    if (Object.keys(local).length) { setErrors(local); setMessage('Fix the highlighted answers. Nothing was published.'); return; }
    setBusy(true);
    const r = await saveFaq(client, values, mine.pagePublished);
    setBusy(false);
    if (!r.ok) { setErrors(r.fieldErrors); setMessage(r.error ?? 'Fix the highlighted answers. Nothing was published.'); return; }
    setErrors({}); setMine(r.mine);
    setMessage(r.published ? 'Answers published with your page.' : 'Saved as a draft. Parents see them when you publish your page.');
  }, [client, mine, values, busy]);
  return { mine, values, setValue, errors, message, loadError, busy, save };
}
