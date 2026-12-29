// @ts-nocheck
// P360, record sheet: the network as it can fail, and the way to each step. Every request of the app goes through __net first, before the shared fixture answers it.
import { expect } from '@playwright/test';
import { SUBJECTS, NOW, button, openToday, at } from '../w6-support';
import { openRecord, sheet, watch, kept } from '../record-support';
export { SUBJECTS, button, at, sheet, kept, openRecord };
const base = new WeakMap(); /** As the fixture's own, but from the time this test began at. */ export const later = (page, seconds) => page.clock.setFixedTime(new Date(new Date(base.get(page) ?? NOW).getTime() + seconds * 1000));
export const CLASS_NOW = at('2026-12-21', '16:30');
const install = () => { const w = window as any; if (w.__netIn) return; w.__netIn = true; w.__net = JSON.parse(sessionStorage.getItem('__net') || '{"off":false,"how":{}}'); w.__sent = [];
  const inner = w.fetch.bind(w); w.fetch = async (input, init) => {
    const url = String(input?.url ?? input); if (!/supabase\.co/.test(url)) return inner(input, init);
    const name = new URL(url).pathname.split('/').pop(), b = init?.body, body = typeof b === 'string' ? b : b instanceof FormData ? [...b.entries()].map(([k, v]) => `${k}=${typeof v === 'string' ? v : `${v.type}/${v.size}`}`).join('&') : '';
    if ((init?.method ?? 'GET') !== 'GET') w.__sent.push([name, body, performance.now()]);
    const never = () => new Promise((_, no) => { const s = init?.signal; if (s?.aborted) no(new DOMException('aborted', 'AbortError')); s?.addEventListener('abort', () => no(new DOMException('aborted', 'AbortError'))); });
    if (w.__net.off || !navigator.onLine) throw new TypeError('Failed to fetch'); if (w.__net.dead) return never();
    let h = w.__net.how[name]; if (Array.isArray(h)) { h = h.length > 1 ? w.__net.how[name].shift() : h[0]; } if (!h) return inner(input, init);
    if (h.lose) { await inner(input, init); throw new TypeError('Failed to fetch'); } if (h.never) return never(); if (h.wait) await new Promise(f => setTimeout(f, h.wait)); if (h.cut) throw new TypeError('Failed to fetch');
    return new Response(h.raw !== undefined ? h.raw : JSON.stringify(h.body ?? null), { status: h.status ?? 200, headers: { 'Content-Type': 'application/json' } }); }; };
export const net = (page, change) => page.evaluate(c => { const w = window as any; w.__net = { ...w.__net, ...c, how: { ...w.__net.how, ...(c.how ?? {}) } }; sessionStorage.setItem('__net', JSON.stringify(w.__net)); }, change);
export const sent = (page, name) => page.evaluate(n => (window as any).__sent.filter(x => x[0] === n).map(x => x[1]), name);
export const SAVED = { id: 'x', revision: 1, state: 'alone', review: null };
export const start = async (page, data = {}, who = SUBJECTS[0]) => { base.set(page, data.now ?? NOW); await watch(page); await openToday(page, who, { ...data, rpcs: { save_capture: SAVED, class_media_agreements: ['k0', 'k1', 'k2', 'k3', 'k4', 'k5'].map(student_id => ({ student_id, photos: true, videos: true, photo: true, video: true, ai_notes: true })), ...data.rpcs } }); await page.addInitScript(install); await page.evaluate(install); };
export const check = page => page.getByTestId('v6-check');
export const rec = page => page.getByText('● Recording on this device');
export const recordSound = async (page, seconds = 5) => { await button(page, /^Record audio/).click(); await button(page, 'Start recording').click(); await expect(rec(page)).toBeVisible(); await page.waitForTimeout(600); await later(page, seconds); };
export const soundToCheck = async (page, seconds = 5) => { await openRecord(page); await recordSound(page, seconds); await button(page, 'Stop and review').click(); await expect(check(page).getByRole('textbox').first()).toBeVisible(); };
export const videoToCheck = async (page, seconds = 2) => { await openRecord(page); await button(page, /^Record video/).click(); await expect(button(page, 'Flip')).toBeVisible(); await button(page, 'Start recording').click(); await expect(rec(page)).toBeVisible(); await page.waitForTimeout(1300); await later(page, seconds); await button(page, 'Stop and review').click(); await expect(check(page).locator('video')).toBeVisible(); await expect(check(page).getByRole('textbox').first()).toBeVisible(); };
export const wordsToCheck = async (page, words = 'Kabir held the balance') => { await openRecord(page); await writeIt(page); await expect(check(page).getByRole('textbox').first()).toBeVisible(); if (words) await check(page).getByRole('textbox', { name: /What happened|Your words/ }).first().fill(words); };
export const save = page => check(page).getByRole('button', { name: 'Save', exact: true });
/** What the sheet says now, short. */
export const text = async page => (await page.locator('[role=dialog]').last().innerText().catch(() => '')).replace(/\s*\n\s*/g, ' | ').slice(0, 900);

export const writeIt = page => sheet(page).getByRole('button', { name: /write/i }).last().click();
