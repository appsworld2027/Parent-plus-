// A class photo or video of one's own child, shown in place. Its link lives ten seconds, so a copied one opens nothing for somebody who is not signed in (QA-DEF-5505).
// A picture that came is there to stay; a link that ran out before it came, as on a slow phone, or in the middle of a video, is replaced by a fresh one.
import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform } from 'react-native';

export const MEDIA_LINK_SECONDS = 10;
/** Links tried in a row before it says that the picture cannot be shown. */
const TRIES = 3;
type Props = { kind: 'photo' | 'video'; label: string; /** Asks the server for a link; it checks again whether this parent may see the picture. */ sign: (seconds: number) => Promise<string>; onFailed: (e: unknown) => void };
/** On a phone only photos are shown here: a video is opened by the phone's own player (ParentApp). */
export function PrivateMedia({ kind, label, sign, onFailed }: Props) {
  const [url, setUrl] = useState(''), tries = useRef(0), at = useRef(0), live = useRef(true), props = useRef({ sign, onFailed }); props.current = { sign, onFailed };
  const fresh = async () => {
    if (tries.current++ >= TRIES) { setUrl(''); props.current.onFailed(new Error('Unavailable')); return; }
    try { const next = await props.current.sign(MEDIA_LINK_SECONDS); if (live.current) setUrl(next); } catch (e) { if (live.current) { setUrl(''); props.current.onFailed(e); } }
  };
  useEffect(() => { live.current = true; tries.current = 0; void fresh(); return () => { live.current = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps -- one picture, asked for once
  const came = () => { tries.current = 0; }, broke = () => { void fresh(); };
  if (!url) return null;
  if (Platform.OS !== 'web') return <Image source={{ uri: url }} accessibilityLabel={label} resizeMode="contain" onLoad={came} onError={broke} style={{ width: '100%', aspectRatio: 4 / 3 }} />;
  const style = { display: 'block', maxWidth: '100%', maxHeight: 480 };
  if (kind === 'photo') return <img src={url} alt={label} onLoad={came} onError={broke} style={style} />;
  return <video src={url} aria-label={label} controls playsInline style={style} onError={e => { at.current = e.currentTarget.currentTime || at.current; broke(); }} onLoadedMetadata={e => { came(); if (at.current) e.currentTarget.currentTime = at.current; }} />;
}
