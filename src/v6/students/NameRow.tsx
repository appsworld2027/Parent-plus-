// Correct a child's name (P125, 23 Dec 2026, PROVISIONAL): two children with one name can otherwise only be told apart by a number (V6-R-25). V6 draws no such row; this is its own row and sheet.
// To take it out: delete this file, its line in StudentScreen.tsx and `rename` in service.ts.
import React, { useRef, useState } from 'react';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { FieldBox } from '../../ui/v6/kit';
import { Banner, LinkCard } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { useShell } from '../shell/context';
import { NAME_MAX } from './model';
import { rename } from './service';

export function NameRow({ child, onChanged }: { child: { id: string; name: string }; onChanged: () => void }) {
  const { t } = useLook(), { toast } = useShell(), [text, setText] = useState<string | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), lock = useRef(false);
  const clean = (text ?? '').trim().replace(/\s+/g, ' ');
  const save = async () => {
    if (lock.current) return; lock.current = true; setBusy(true); setProblem('');
    try { await rename(child.id, child.name, clean); setText(null); toast(t('student.name-saved')); onChanged(); }
    catch (e) { const code = (e as { code?: unknown } | null)?.code, changed = code === 'P0409'; setProblem(t(changed ? 'student.name-changed-meanwhile' : code === 'PGRST202' ? 'student.name-not-yet' : 'student.not-saved')); if (changed) onChanged(); } finally { lock.current = false; setBusy(false); }
  };
  return <>
    <LinkCard title={t('student.correct-the-name')} onPress={() => { setProblem(''); setText(child.name); }} />
    <Sheet visible={text !== null} unsaved={text !== null && !busy && clean !== child.name} title={t('student.correct-the-name')} onClose={() => { if (!busy) setText(null); }}>
      <FieldBox label={t('student.name')} value={text ?? ''} onChangeText={setText} maxLength={NAME_MAX} autoCorrect={false} editable={!busy} />
      {!!problem && <Banner>{problem}</Banner>}
      <Btn kind="main" title={t('student.save-the-name')} disabled={busy || !clean || clean === child.name} onPress={() => { void save(); }} style={{ marginTop: 14 }} />
    </Sheet>
  </>;
}
