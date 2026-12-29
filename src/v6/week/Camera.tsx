// The live picture in "Show us a photo". A browser shows the camera itself; a phone's app opens its own camera from the same button. A photo is only ever in memory.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { useLook } from '../../ui/v6/look';
import { useInSight } from './hidden';

export type CameraState = 'asking' | 'live' | 'off' | 'none';
const WEB = Platform.OS === 'web', LONGEST = 1600; // enough for small handwriting, and far below the reader's 5 MB
const refused = (e: unknown) => /NotAllowed|Security|Permission/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`);

/** Starts the camera while `on` and the app is before the coach, and gives it back; in sight again, it opens again (QA-DEF-15055). `video` goes on the picture; `shoot` answers with the address of the photo in memory. */
export function useCamera(wanted: boolean) {
  const here = useInSight(), on = wanted && here, video = useRef<HTMLVideoElement | null>(null), stream = useRef<MediaStream | null>(null), [state, setState] = useState<CameraState>('asking');
  useEffect(() => {
    if (!on) return; const devices = WEB ? globalThis.navigator?.mediaDevices : undefined; if (!devices?.getUserMedia) { setState('none'); return; }
    let live = true; setState('asking'); const release = (s: MediaStream | null) => s?.getTracks().forEach(t => t.stop());
    devices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: LONGEST } } }).then(s => {
      if (!live) return release(s); stream.current = s; if (video.current) { video.current.srcObject = s; void video.current.play?.()?.catch(() => undefined); } setState('live'); s.getTracks().forEach(t => t.addEventListener?.('ended', () => { if (live) setState('none'); })); // another app took it
    }, e => { if (live) setState(refused(e) ? 'off' : 'none'); });
    return () => { live = false; release(stream.current); stream.current = null; if (video.current) video.current.srcObject = null; };
  }, [on]);
  async function shoot(): Promise<string | null | 'off'> {
    if (!WEB) {
      const ImagePicker = await import('expo-image-picker'), may = await ImagePicker.requestCameraPermissionsAsync(); if (!may.granted) return 'off';
      const image = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, base64: false }); return image.canceled ? null : image.assets[0].uri;
    }
    const v = video.current; if (!v) return null;
    if (!v.videoWidth) await new Promise(done => { v.addEventListener('loadeddata', done, { once: true }); setTimeout(done, 3000); }); // tapped before the first picture came, as after Take it again
    if (!v.videoWidth) { setState('none'); return null; } // it gives no picture
    const share = Math.min(1, LONGEST / Math.max(v.videoWidth, v.videoHeight)), canvas = document.createElement('canvas'); canvas.width = Math.round(v.videoWidth * share); canvas.height = Math.round(v.videoHeight * share);
    canvas.getContext('2d')!.drawImage(v, 0, 0, canvas.width, canvas.height);
    const file = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', 0.9)); return file && URL.createObjectURL(file);
  }
  return { state, video, shoot, /** The button takes a photo here. */ ready: !WEB || state === 'live' };
}
const corner = (v: 'top' | 'bottom', h: 'left' | 'right', colour: string): ViewStyle => ({ position: 'absolute', [v]: 14, [h]: 14, width: 34, height: 34, borderColor: colour, [v === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: 2, [h === 'left' ? 'borderLeftWidth' : 'borderRightWidth']: 2, [`border${v === 'top' ? 'Top' : 'Bottom'}${h === 'left' ? 'Left' : 'Right'}Radius`]: 16 });
export function Finder({ video, children }: React.PropsWithChildren<{ video?: React.RefObject<HTMLVideoElement | null> }>) {
  const { c } = useLook();
  return <View style={{ flexGrow: 1, flexShrink: 0, flexBasis: 330, borderRadius: 22, overflow: 'hidden', backgroundColor: c.finder }}>
    {video && WEB && <video ref={video} muted playsInline autoPlay aria-hidden style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />}{children}
    {video && (['top', 'bottom'] as const).flatMap(v => (['left', 'right'] as const).map(h => <View key={v + h} aria-hidden pointerEvents="none" style={corner(v, h, c.finderLine)} />))}
  </View>;
}
