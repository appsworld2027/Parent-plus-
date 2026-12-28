// The pictures that are with parents now, for the coach who owns the academy: the list on Feedback, a small one on a memory card, and what each looks like. An invited coach, an admin and a database before V6.6 have none.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { ScrollView, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { supabase } from '../../auth/client';
import { CLASS_PICTURE_BUCKET, type MomentShareRow } from '../../contracts/classReview';
import { PrivateMedia } from '../../parent/PrivateMedia';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Label } from '../../ui/v6/parts';
import { PictureFrame } from '../../ui/v6/PictureCard';
import { useShell } from '../shell/context';
import { seen, useReturned } from '../shell/seen';
import { usePeople } from '../students/usePeople';
import { loadShares } from './service';

let times = 0; const hearing = new Set<() => void>();
/** One was shared or taken back: every list reads again. */
export const sharesChanged = () => { times++; seen.dropAll('shares '); hearing.forEach(h => h()); };
const useTimes = () => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => times, () => times);

/** Newest first. null while it is being read; a failed read gives an empty list and `failed`. */
export function useShares({ student, session }: { student?: string; session?: string } = {}): { shares: MomentShareRow[] | null; failed: boolean; again: () => void } {
  const auth = useAuth(), academy = auth.academy && appRole(auth.academy) === 'Owner' ? auth.academy.id : null, returned = useReturned(), changed = useTimes(), [turn, setTurn] = useState(0), [read, setRead] = useState<{ academy: string; rows: MomentShareRow[]; failed: boolean } | null>(null);
  useEffect(() => { if (!academy) return; let live = true; seen.read(`shares ${academy}`, () => loadShares(academy)).then(rows => { if (live) setRead({ academy, rows, failed: false }); }, () => { if (live) setRead({ academy, rows: [], failed: true }); }); return () => { live = false; }; }, [academy, returned, changed, turn]);
  const mine = read?.academy === academy ? read : null;
  return { shares: !academy ? [] : mine && mine.rows.filter(s => (!student || s.student_id === student) && (!session || s.session_id === session)), failed: !!mine?.failed, again: () => setTurn(n => n + 1) };
}

/** The picture itself, over a link of ten seconds as the parent's (PrivateMedia.tsx). */
export function SharedImage({ share, small = false }: { share: MomentShareRow; small?: boolean }) {
  const { t, c } = useLook(), returned = useReturned(), [state, setState] = useState<'opening' | 'failed' | { path: string }>('opening'), media = share.media_id;
  useEffect(() => {
    let live = true; setState('opening');
    void (async () => { try { if (!supabase || !media) throw new Error('Unavailable'); const r = await supabase.from('class_media').select('object_path').eq('id', media).maybeSingle(); if (r.error || !r.data) throw r.error ?? new Error('Unavailable'); if (live) setState({ path: (r.data as { object_path: string }).object_path }); } catch { if (live) setState('failed'); } })();
    return () => { live = false; };
  }, [media, returned]);
  if (typeof state === 'object') return <PrivateMedia fill kind="photo" label={t('picture.shared-picture')} sign={async seconds => { const r = await supabase!.storage.from(CLASS_PICTURE_BUCKET).createSignedUrl(state.path, seconds); if (r.error) throw r.error; return r.data.signedUrl; }} onFailed={() => setState('failed')} />;
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 6 }}><T size={small ? 12 : 13} color={c.white} style={{ textAlign: 'center' }}>{t(state === 'opening' ? 'picture.opening' : 'picture.could-not-open')}</T></View>;
}
/** `mth` in V6.6. */
export function SharedThumb({ share }: { share: MomentShareRow }) { return <PictureFrame width={104} height={72} radius={12}><SharedImage small share={share} /></PictureFrame>; }

/** "Pictures you shared": nothing when there is none. */
export function SharedPictures({ student }: { student?: string }) {
  const { t } = useLook(), { go } = useShell(), { shares } = useShares({ student }), { people } = usePeople(); if (!shares?.length) return null;
  const who = (s: MomentShareRow) => (s.student_id ? people?.roster.students.find(k => k.id === s.student_id)?.name ?? '' : t('picture.all-parents'));
  return <Card><Label>{t('picture.pictures-you-shared')}</Label><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 10, paddingBottom: 2 }}>
    {shares.map(s => <Tap key={s.id} reach={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityRole="button" accessibilityLabel={`${t('picture.shared-picture')}, ${who(s)}, ${s.caption}`} onPress={() => go('shr1', { share: s.id })} style={{ width: 104 }}><SharedThumb share={s} /><T numberOfLines={1} size={12} line={1.3} style={{ marginTop: 4 }}>{who(s)}</T></Tap>)}</ScrollView></Card>;
}
