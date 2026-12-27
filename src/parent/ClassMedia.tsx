// The class photos and videos of one update. One is open at a time, under the button that was tapped; what went wrong stands there too (QA-DEF-13747).
// While one is open the server is asked again whether this parent may still see it: every half minute and when the app comes back to the front. A clear no takes it away (QA-DEF-13749); no answer does not.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Text } from '../ui/Typography';
import { Button } from './Button';
import { PrivateMedia } from './PrivateMedia';
import { parentFailure } from './service';

const ASK_AGAIN_MS = 30_000, WEB = Platform.OS === 'web';
type Open = { id: string; kind: 'photo' | 'video'; path: string; asked: number };
type Row = { object_path: string; kind: 'photo' | 'video' };
export function ClassMedia({ ids, busy, client }: { ids: string[]; /** Something is being saved elsewhere on the page. */ busy: boolean; client: SupabaseClient | null }) {
  const [open, setOpen] = useState<Open | null>(null), [wrong, setWrong] = useState<{ id: string; text: string } | null>(null), asking = useRef(false), live = useRef(true), here = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  /** null: this parent may not see it, or not any more. A refusal of the question itself (42501) says the same; a sign-in that ran out or no line does not. */
  const look = async (id: string) => { if (!client) throw new Error('Unavailable'); const r = await client.from('class_media').select('object_path,kind').eq('id', id).maybeSingle(); if (r.error?.code === '42501') return null; if (r.error) throw r.error; return r.data as Row | null; };
  const sign = async (path: string, seconds: number) => { if (!client) throw new Error('Unavailable'); const r = await client.storage.from('parentplus-class-media').createSignedUrl(path, seconds); if (r.error) throw r.error; return r.data.signedUrl; };
  const say = (id: string, text: string) => { setOpen(null); setWrong({ id, text }); };
  async function tap(id: string) {
    if (asking.current) return; asking.current = true; setWrong(null);
    try {
      const row = await look(id); if (!live.current) return;
      if (!row) return say(id, 'This photo or video is no longer shared with you.');
      // Shown only after the parent asks. No link is stored or shown (PrivateMedia.tsx). A phone hands a video to its own player, which reads on from the same link.
      if (WEB || row.kind === 'photo') setOpen({ id, kind: row.kind, path: row.object_path, asked: Date.now() }); else await Linking.openURL(await sign(row.object_path, 60));
    } catch (e) { if (live.current) say(id, parentFailure(e)); } finally { asking.current = false; }
  }
  const { id: openId, kind } = open ?? {};
  useEffect(() => {
    if (!openId) return; let on = true;
    const ask = () => { void look(openId).then(row => { if (on && !row) say(openId, `This ${kind} is no longer shared with you.`); }, () => undefined); };
    const every = setInterval(ask, ASK_AGAIN_MS), app = AppState.addEventListener('change', s => { if (s === 'active') ask(); }); return () => { on = false; clearInterval(every); app.remove(); };
  }, [openId, open?.asked]); // eslint-disable-line react-hooks/exhaustive-deps -- once for each picture that is opened
  /** Moves the page only as far as needed; the space keeps it clear of the bars that lie over the page. */
  const show = () => { if (WEB) (here.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' }); };
  useEffect(() => { if (wrong) show(); }, [wrong]);
  const place = { scrollMarginTop: 80, scrollMarginBottom: 120 } as object;
  return <>{ids.map((id, i) => <React.Fragment key={id}>
    <Button title={`Prepare private class media ${i + 1}`} soft disabled={busy} action={() => { void tap(id); }} />
    {open?.id === id && <View ref={here} style={place}><PrivateMedia key={open.asked} kind={open.kind} label={`Private class media ${i + 1}`} sign={seconds => sign(open.path, seconds)} onShown={show} onFailed={e => say(id, parentFailure(e))} /></View>}
    {wrong?.id === id && <View ref={here} style={place}><Text role="alert" style={{ fontSize: 13, lineHeight: 19.5, color: '#ffb4ca' }}>{wrong.text}</Text></View>}
  </React.Fragment>)}</>;
}
