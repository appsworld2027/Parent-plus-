// @vitest-environment happy-dom
// The painted avatar and V6's small drawing that stands in for it: on a phone's app until the picture is there, in a browser only while it cannot be fetched.
import React, { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { mount, show } from './v6LookHarness';
import { Avatar } from '../../src/ui/v6/Avatar';

const seen = vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; return { os: 'web', load: () => {}, error: () => {} }; });
vi.mock('react-native', async real => { const rn = await real<{ Platform: object }>(); return { ...rn, Platform: { ...rn.Platform, get OS() { return seen.os; } } }; });
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), Ellipse: () => null, RadialGradient: () => null,
  Image: (p: { href: { uri: string }; onLoad?: () => void; onError?: () => void }) => { seen.load = p.onLoad ?? (() => {}); seen.error = p.onError ?? (() => {}); return <image href={p.href.uri} />; } }));
mount(); afterEach(() => { seen.os = 'web'; });
const face = <Avatar id="f1" size={90} subject="drawing" accent="#abcdef" />, painted = () => !!document.querySelector('image'), drawn = () => document.querySelectorAll('path').length > 0;

it('in a browser the painted avatar stands alone from the start', async () => { await show(face); expect([painted(), drawn()]).toEqual([true, false]); });
it('in a browser a picture that cannot be fetched gives the drawing, and is asked for again when the connection is back', async () => {
  await show(face); act(() => seen.error()); expect([painted(), drawn()]).toEqual([false, true]);
  act(() => { window.dispatchEvent(new Event('online')); }); expect([painted(), drawn()]).toEqual([true, false]);
});
it('in the phone’s app, which says only that a picture has come, the drawing stands until then', async () => {
  seen.os = 'android'; await show(face); expect([painted(), drawn()]).toEqual([true, true]);
  act(() => seen.load()); expect([painted(), drawn()]).toEqual([true, false]);
});
