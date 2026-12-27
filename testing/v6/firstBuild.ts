// Runs once, after the server has started and before the first test's clock does. The development server answers with an empty page long before the app is built, and builds it when a
// browser first asks: about 20 seconds on GitHub. Without this the first test of a run paid for that out of its own 30 seconds, and failed when it was a long one (#812, 24 Dec 2026).
import { rmSync } from 'node:fs';
import type { FullConfig } from '@playwright/test';
import { buildFolder } from './productionSite';

const LIMIT_MS = 180_000;
export default async function firstBuild(config: FullConfig) {
  const base = config.projects[0].use.baseURL; if (!base) return;
  const get = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(LIMIT_MS) }), text = await r.text(); if (!r.ok) throw new Error(`The app could not be built, so no test was run: ${url} answered ${r.status}\n${text.slice(0, 2000)}`); return text; };
  const scripts = [...(await get(base)).matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => new URL(m[1].replaceAll('&amp;', '&'), base)).filter(u => u.origin === new URL(base).origin);
  if (!scripts.length) throw new Error(`${base} names no app to build: look at the page it serves`);
  await Promise.all(scripts.map(u => get(u.href)));
  const made = buildFolder(process.pid), clear = () => { for (const what of [made, `${made}.said`]) rmSync(what, { recursive: true, force: true }); };
  clear(); return clear; // before the first test, in case an earlier process had this number, and after the last
}
