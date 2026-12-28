// A picture the coach shared, in the parent's feed (V6.6-CHG-42, V6-R-87). It opens by itself when its card comes into view, over a link of ten seconds that is never shown (PrivateMedia.tsx).
// While the card is in view the server is asked again whether this parent may still see it: every half minute, when the card comes back into view and when the app comes back to the front. A clear no takes picture and caption away at once; no answer does not.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { shipped as t } from '../library';
import { Text } from '../ui/Typography';
import { PictureCard } from '../ui/v6/PictureCard';
import { pictureLine } from '../ui/v6/pictureLine';
import { T } from '../ui/v6/kit';
import { useLook } from '../ui/v6/look';
import type { ParentFeedback } from './model';
import { PrivateMedia } from './PrivateMedia';

const ASK_AGAIN_MS = 30_000, BUCKET = 'parentplus-class-media';
type State = 'opening' | 'failed' | 'gone' | { path: string };
export function SharedPicture({ item, client, onGone }: { item: ParentFeedback; client: SupabaseClient | null; /** The parent may not see it any more. */ onGone: () => void }) {
  const { c } = useLook(), id = item.snapshot.media_ids[0], card = item.snapshot.moment, [state, setState] = useState<State>('opening'), [near, setNear] = useState(typeof IntersectionObserver === 'undefined'), here = useRef<React.ComponentRef<typeof View>>(null), tell = useRef(onGone); tell.current = onGone;
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || Platform.OS !== 'web') return;
    const eye = new IntersectionObserver(all => setNear(all[all.length - 1].isIntersecting), { rootMargin: '200px' }); eye.observe(here.current as unknown as Element); return () => eye.disconnect();
  }, []);
  const gone = state === 'gone';
  useEffect(() => {
    if (!near || gone) return; let on = true;
    const ask = async () => {
      let row: { object_path: string } | null;
      try { if (!client) throw new Error('Unavailable'); const r = await client.from('class_media').select('object_path').eq('id', id).maybeSingle(); if (r.error && r.error.code !== '42501') throw r.error; row = r.error ? null : r.data; }
      catch { if (on) setState(now => (now === 'opening' ? 'failed' : now)); return; }
      if (!on) return;
      if (!row) { setState('gone'); tell.current(); return; }
      const { object_path: path } = row; setState(now => (typeof now === 'object' && now.path === path ? now : { path }));
    };
    void ask(); const every = setInterval(() => { void ask(); }, ASK_AGAIN_MS), app = AppState.addEventListener('change', s => { if (s === 'active') void ask(); });
    return () => { on = false; clearInterval(every); app.remove(); };
  }, [near, gone, client, id]);
  const sign = async (path: string, seconds: number) => { const r = await client!.storage.from(BUCKET).createSignedUrl(path, seconds); if (r.error) throw r.error; return r.data.signedUrl; };
  if (gone) return <Text role="status">{t('picture.no-longer-shared')}</Text>;
  const say = (text: string, role?: 'alert') => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 14 }}><T role={role} size={13} color={c.white} style={{ textAlign: 'center' }}>{text}</T></View>;
  return <View ref={here}><PictureCard line={pictureLine(card?.coach_name, card?.class_name, card?.activity)} caption={item.snapshot.note}>
    {state === 'opening' ? say(t('picture.opening')) : typeof state === 'string' ? say(t('picture.could-not-open'), 'alert')
      : <PrivateMedia key={state.path} fill kind="photo" label={t('picture.shared-picture')} sign={seconds => sign(state.path, seconds)} onFailed={() => setState('failed')} />}
  </PictureCard></View>;
}
