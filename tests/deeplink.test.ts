// FB16 S5 A2 (AI-drafted, not separately approved): deep links (SMS, notification) open the app on a registered device; a new device
// is sent to the Play Store or App Store first. Store URLs are config placeholders until the founder gives the real ones.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDeepLink } from '../src/auth/deepLink';
const require = createRequire(import.meta.url);
const open = require('../public/open.js') as { openPlan: (i: { userAgent: string; to?: string; links: Record<string, string> }) => { appUrl: string; storeUrl: string | null; showBoth: boolean }; safeTarget: (to: string | null | undefined) => string };
const links = JSON.parse(readFileSync('config/store-links.json', 'utf8')) as Record<string, string>;
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36';

describe('parseDeepLink allow-list (S5-A2-01, S5-A2-03)', () => {
  it('accepts the app scheme and our own web origin only', () => {
    expect(parseDeepLink('parentplus-coach://open/today', 'https://app.example.test')).toEqual({ path: '/today' });
    expect(parseDeepLink('https://app.example.test/open?to=/messages', 'https://app.example.test')).toEqual({ path: '/messages' });
  });
  it('ignores foreign hosts, other schemes and odd targets', () => {
    for (const raw of ['https://evil.test/open?to=/x', 'javascript:alert(1)', 'parentplus-coach://auth/callback?code=1', 'https://app.example.test/open?to=//evil.test', 'not a url'])
      expect(parseDeepLink(raw, 'https://app.example.test')).toBeNull();
  });
});

describe('store redirect plan (S5-A2-02)', () => {
  it('Android goes to the Play Store after trying the app; iPhone to the App Store', () => {
    expect(open.openPlan({ userAgent: ANDROID, to: '/today', links })).toEqual({ appUrl: 'parentplus-coach://open/today', storeUrl: links.android, showBoth: false });
    expect(open.openPlan({ userAgent: IPHONE, to: '/today', links })).toEqual({ appUrl: 'parentplus-coach://open/today', storeUrl: links.ios, showBoth: false });
  });
  it('desktop and unknown browsers show both store buttons and never redirect by guess', () => {
    expect(open.openPlan({ userAgent: DESKTOP, links })).toEqual({ appUrl: 'parentplus-coach://open/', storeUrl: null, showBoth: true });
    expect(open.openPlan({ userAgent: '', links }).showBoth).toBe(true);
  });
  it('a target that is not a plain in-app path falls back to the app home', () => {
    for (const bad of ['//evil.test', 'https://evil.test', '/a/../b', 'javascript:1', '/x?y=\n']) expect(open.safeTarget(bad)).toBe('/');
    expect(open.safeTarget('/messages')).toBe('/messages');
  });
  it('only https store addresses are ever used', () => {
    expect(open.openPlan({ userAgent: ANDROID, links: { android: 'javascript:alert(1)', ios: 'https://x' } }).storeUrl).toBeNull();
  });
});

describe('store link config', () => {
  it('the page copy matches config/store-links.json and both are https', () => {
    expect(readFileSync('public/store-links.json', 'utf8')).toBe(readFileSync('config/store-links.json', 'utf8'));
    expect(links.android.startsWith('https://')).toBe(true);
    expect(links.ios.startsWith('https://')).toBe(true);
  });
});

describe('web route for the deep link page (QA P216 fix)', () => {
  it('vercel.json sends /open to open.html before the SPA catch-all', () => {
    const rewrites = (JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: { source: string; destination: string }[] }).rewrites;
    const at = rewrites.findIndex((r) => r.source === '/open');
    const catchAll = rewrites.findIndex((r) => r.source === '/(.*)');
    expect(at).toBeGreaterThanOrEqual(0);
    expect(rewrites[at].destination).toBe('/open.html');
    expect(at).toBeLessThan(catchAll);
  });
});
