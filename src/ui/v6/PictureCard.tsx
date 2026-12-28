// The card a parent gets with a shared picture (V6-SCR-63, `ppCard` in the prototype). The coach sees the same one before sending, on the screen "What the parent sees", and the parent in the feed.
import React from 'react';
import { Platform, View } from 'react-native';
import { T } from './kit';
import { useLook } from './look';

/** V6's height of the picture on the card. */
export const PICTURE_HEIGHT = 190;
/** Holds a picture of a child: no menu of the browser on it and no dragging it out (V6-R-78). A glass lies over it, so a long press finds no picture. */
export function PictureFrame({ children, height, radius = 0, width }: React.PropsWithChildren<{ height: number; width?: number; radius?: number }>) {
  const { c } = useLook(), stop = (e: { preventDefault: () => void }) => e.preventDefault(), web = Platform.OS === 'web' ? { onContextMenu: stop, onDragStart: stop } : {};
  return <View {...web} style={{ height, width, borderRadius: radius, overflow: 'hidden', backgroundColor: c.pictureBack }}>{children}<View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /></View>;
}
export function PictureCard({ line, caption, children }: React.PropsWithChildren<{ line: string; caption: string }>) {
  const { c } = useLook();
  return <View testID="v6-picture-card" style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: c.white }}>
    <PictureFrame height={PICTURE_HEIGHT}>{children}</PictureFrame>
    <View style={{ paddingTop: 12, paddingHorizontal: 14, paddingBottom: 14 }}><T size={12} line={1.65} color={c.pictureQuiet} style={{ marginTop: 0.6 }}>{line}</T><T size={15} color={c.pictureInk} style={{ marginTop: 2.4 }}>{caption}</T></View>
  </View>;
}
