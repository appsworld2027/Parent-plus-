import { createClient } from '/home/user/Parent-plus-/node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('/home/claude/qa-q28/config/public-client.json','utf8'));
export const URL_ = cfg.supabaseUrl, KEY = cfg.supabasePublishableKey;
const tfetch=(u,o={})=>fetch(u,{...o,signal:AbortSignal.timeout(20000)});
export const client = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: tfetch } });
export const STATE = '/home/claude/qa-q28/testing/2026-12-06/Q18-S/scripts/state.json'; // ids only, passwords not stored in repo (see .gitignore note)
export const load = () => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE,'utf8')) : {};
export const save = s => fs.writeFileSync(STATE, JSON.stringify(s, null, 1));
export const PW = process.env.Q28_PW; // strong run password provided via env, never written to the repo
export async function signIn(email) { const c = client(); const r = await c.auth.signInWithPassword({ email, password: PW }); if (r.error) throw new Error(email+': '+r.error.message); return c; }
