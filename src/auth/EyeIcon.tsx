import React from 'react';
import { SvgXml } from 'react-native-svg';

// Show / hide password eye (Lucide-style outline paths, original geometry). Decorative: the button around it carries the name.
const OPEN = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const SHUT = '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2"/><path d="M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';
export function EyeIcon({ off = false, size = 20, color = '#9eb2c4' }: { off?: boolean; size?: number; color?: string }) {
  return <SvgXml accessible={false} aria-hidden width={size} height={size} color={color}
    xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${off ? SHUT : OPEN}</svg>`} />;
}
