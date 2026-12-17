import React from 'react';
import { SvgXml } from 'react-native-svg';

// Coach Plus mark: the blue chevron from the app icon (assets/icon.png) on a rounded tile. Original vector, no paid asset.
// Decorative: the product name is always written next to it, so assistive tech skips the picture.
export function BrandLogo({ size = 56, parent = false }: { size?: number; parent?: boolean }) {
  const a = parent ? '#A27BFF' : '#3ABEFF', b = parent ? '#6B4DE0' : '#0A74E6';
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#g)"/><path d="M17 45 L32 19 L47 45" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return <SvgXml accessible={false} aria-hidden width={size} height={size} xml={xml} />;
}
