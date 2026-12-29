// A picture the coach shared, in the parent's feed (V6.6-CHG-42, V6-R-87). It opens by itself when its card comes into view, over a link of ten seconds that is never shown (PrivateMedia.tsx).
// While the card is in view the server is asked again whether this parent may still see it: every half minute, when the card comes back into view and when the app comes back to the front. A clear no takes picture and caption away at once; no answer does not.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { loadAsync } from 'expo-font';
import type { SupabaseClient } from '@supabase/supabase-js';
import { shipped as t } from '../library';
import { v6Fonts } from '../start/fonts';
import { Text } from '../ui/Typography';
import { PictureCard } from '../ui/v6/PictureCard';
import { pictureLine } from '../ui/v6/pictureLine';
import { T } from '../ui/v6/kit';
import { useLook } from '../ui/v6/look';
import type { ParentFeedback } from './model';
import { PrivateMedia } from './PrivateMedia';

/** The feed scrolls in a box of its own; a margin counts only from the edge of that box. */
function scrollBox(e: Element): Element | null { for (let up = e.parentElement; up; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up; return null; }
const WEB = Platform.OS === 'web', eyes = () => WEB && typeof IntersectionObserver !== 'undefined';
/** The card is set in V6's letters. The parent's app has its own, so they are fetched with the first card, once; without them the card is still readable. */
let letters: Promise<void> | null = null;
const cardLetters = () => (letters ??= (async () => { await loadAsync([v6Fonts()]); })().catch(() => { letters = null; }));
const ASK_AGAIN_MS = 30_000, BUCKET = 'parentplus-class-media';
/** `turn`: goes up with every new try, so that the picture is asked for afresh. */
type State = 'opening' | 'failed' | 'gone' | { path: string; turn: number };
export function SharedPicture({ item, client, onGone }: { item: ParentFeedback; client: SupabaseClient | null; /** The parent may not see it any more. */ onGone: () => void }) {
  const { c } = useLook(), id = item.snapshot.media_ids[0], card = item.snapshot.moment, [state, setState] = useState<State>('opening'), [near, setNear] = useState(!eyes()), [trouble, setTrouble] = useState(false), [loaded, setLoaded] = useState(false), broken = useRef(false), here = useRef<React.ComponentRef<typeof View>>(null), tell = useRef(onGone); tell.current = onGone;
  useEffect(() => {
    if (!eyes()) return; const card = here.current as unknown as Element;
    const eye = new IntersectionObserver(all => setNear(all[all.length - 1].isIntersecting), { root: scrollBox(card), rootMargin: '200px' }); eye.observe(card); return () => eye.disconnect();
  }, []);
  const settled = loaded || trouble, [, drawAgain] = useState(false); /* after the picture: its link lives ten seconds, and on a slow line they would share it */ useEffect(() => { if (!settled) return; let on = true; void cardLetters().then(() => { if (on) drawAgain(true); }); return () => { on = false; }; }, [settled]);
  const gone = state === 'gone', shown = useRef(false);
  useEffect(() => {
    if (!near || gone) return; let on = true;
    const ask = async () => {
      let row: { object_path: string } | null;
      try { if (!client) throw new Error('Unavailable'); const r = await client.from('class_media').select('object_path').eq('id', id).maybeSingle(); if (r.error && r.error.code !== '42501') throw r.error; row = r.error ? null : r.data; }
      catch { if (on) { setState(now => (now === 'opening' ? 'failed' : now)); if (!shown.current) setTrouble(true); } return; }
      if (!on) return;
      if (!row) { setState('gone'); tell.current(); return; }
      const { object_path: path } = row, retry = broken.current; broken.current = false; setState(now => (typeof now === 'object' && now.path === path && !retry ? now : { path, turn: typeof now === 'object' ? now.turn + 1 : 0 }));
    };
    void ask(); const every = setInterval(() => { void ask(); }, ASK_AGAIN_MS), app = AppState.addEventListener('change', s => { if (s === 'active') void ask(); }), back = () => { void ask(); }; if (WEB) window.addEventListener('online', back);
    return () => { on = false; clearInterval(every); app.remove(); if (WEB) window.removeEventListener('online', back); };
  }, [near, gone, client, id]);
  const sign = async (path: string, seconds: number) => { const r = await client!.storage.from(BUCKET).createSignedUrl(path, seconds); if (r.error) throw r.error; return r.data.signedUrl; };
  if (gone) return <Text role="status">{t('picture.no-longer-shared')}</Text>;
  const over = (text: string, role?: 'alert') => <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 14 }}><T role={role} size={13} color={c.white} style={{ textAlign: 'center' }}>{text}</T></View>;
  // The words stay over the empty frame until the picture is really there, so they are read aloud once and not with every try.
  return <View ref={here}><PictureCard line={pictureLine(card?.coach_name, card?.class_name, card?.activity)} caption={item.snapshot.note}>
    {typeof state === 'object' && <PrivateMedia key={`${state.path} ${state.turn}`} fill kind="photo" label={t('picture.shared-picture')} sign={seconds => sign(state.path, seconds)} onShown={() => { shown.current = true; setLoaded(true); setTrouble(false); }} onFailed={() => { broken.current = true; shown.current = false; setLoaded(false); setTrouble(true); }} />}
    {trouble ? over(t('picture.could-not-open'), 'alert') : !loaded && over(t('picture.opening'))}
  </PictureCard></View>;
}
