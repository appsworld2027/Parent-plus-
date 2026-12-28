// A class photo or video of one's own child, shown in place. Its link lives ten seconds, so a copied one opens nothing for somebody who is not signed in (QA-DEF-5505).
// A picture that came is there to stay; a link that ran out before it came, as on a slow phone, or in the middle of a video, is replaced by a fresh one.
import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform } from 'react-native';

export const MEDIA_LINK_SECONDS = 10;
/** Links tried in a row before it says that the picture cannot be shown. */
const TRIES = 3;
type Props = { /** Fills its frame, on the card of a shared picture: no menu, no dragging. */ fill?: boolean; kind: 'photo' | 'video'; label: string; /** Asks the server for a link; it checks again whether this parent may see the picture. */ sign: (seconds: number) => Promise<string>; /** The picture has its size now. Once: a later link of the same video does not pull the page back to it. */ onShown?: () => void; onFailed: (e: unknown) => void };
/** On a phone only photos are shown here: a video is opened by the phone's own player (ParentApp). */
export function PrivateMedia({ fill = false, kind, label, sign, onShown, onFailed }: Props) {
  const [url, setUrl] = useState(''), tries = useRef(0), at = useRef(0), playing = useRef(false), live = useRef(true), seen = useRef(false), props = useRef({ sign, onFailed }); props.current = { sign, onFailed };
  const fresh = async () => {
    if (tries.current++ >= TRIES) { setUrl(''); props.current.onFailed(new Error('Unavailable')); return; }
    try { const next = await props.current.sign(MEDIA_LINK_SECONDS); if (live.current) setUrl(next); } catch (e) { if (live.current) { setUrl(''); props.current.onFailed(e); } }
  };
  useEffect(() => { live.current = true; tries.current = 0; void fresh(); return () => { live.current = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps -- one picture, asked for once
  const came = () => { tries.current = 0; }, broke = () => { void fresh(); };
  const shown = () => { if (!seen.current) { seen.current = true; onShown?.(); } };
  if (!url) return null;
  if (Platform.OS !== 'web') return <Image source={{ uri: url }} accessibilityLabel={label} resizeMode={fill ? 'cover' : 'contain'} onLoad={() => { came(); shown(); }} onError={broke} style={fill ? { width: '100%', height: '100%' } : { width: '100%', aspectRatio: 4 / 3 }} />;
  const style = { display: 'block', maxWidth: '100%', maxHeight: 480 };
  if (fill) return <img src={url} alt={label} draggable={false} onLoad={() => { came(); shown(); }} onError={broke} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', userSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties} />;
  if (kind === 'photo') return <img src={url} alt={label} onLoad={() => { came(); shown(); }} onError={broke} style={style} />;
  // Only a video that moved on since the last link, played or jumped to, starts the count again: a file this browser cannot play loads its details each time and gets nowhere (P266).
  const stopped = (v: HTMLVideoElement) => { if (v.currentTime && Math.abs(v.currentTime - at.current) > 0.5) { came(); at.current = v.currentTime; } playing.current = !v.paused; broke(); };
  const ready = (v: HTMLVideoElement) => { if (at.current) v.currentTime = at.current; if (playing.current) void v.play().catch(() => undefined); };
  return <video src={url} aria-label={label} controls playsInline style={style} onError={e => stopped(e.currentTarget)} onLoadedMetadata={e => { ready(e.currentTarget); shown(); }} />;
}
