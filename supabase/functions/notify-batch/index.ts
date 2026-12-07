import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { pushPayload } from './payload.ts';

// Parent Plus web push (deployed to parentplus-dev as notify-batch, verify_jwt on). Two jobs, signed-in users only:
//  {action:'key'}      -> public VAPID key (created on first use; the private half stays in public.push_settings, service role only)
//  {batch_id}          -> the coach who owns the batch pushes a content-free alert to linked parents' browsers (any message is ignored)
const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const b64u = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// Defence in depth: only ever POST to real browser push services, even if a stored row predates the SQL check.
const PUSH_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i;
const safeEndpoint = (e: string) => { try { const u = new URL(e); return u.protocol === 'https:' && (u.port === '' || u.port === '443') && PUSH_HOST.test(u.hostname); } catch { return false; } };
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function vapid(admin: ReturnType<typeof createClient>) {
  const read = async () => {
    const r = await admin.from('push_settings').select('name,value').in('name', ['vapid_public', 'vapid_private']);
    if (r.error) throw r.error;
    const m = Object.fromEntries((r.data ?? []).map((x: { name: string; value: string }) => [x.name, x.value]));
    return m.vapid_public && m.vapid_private ? { pub: m.vapid_public, priv: m.vapid_private } : null;
  };
  const existing = await read(); if (existing) return existing;
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const raw = new Uint8Array([4, ...unb64u(jwk.x!), ...unb64u(jwk.y!)]);
  await admin.from('push_settings').upsert([{ name: 'vapid_public', value: b64u(raw) }, { name: 'vapid_private', value: jwk.d! }], { ignoreDuplicates: true, onConflict: 'name' });
  const final = await read(); if (!final) throw new Error('Push keys unavailable');
  return final;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const auth = req.headers.get('Authorization') ?? '';
  const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const who = await caller.auth.getUser();
  if (who.error || !who.data.user) return json({ error: 'Sign in first' }, 401);
  let body: { action?: string; batch_id?: string; link_id?: string; message?: string };
  try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const admin = createClient(url, service);
  try {
    const keys = await vapid(admin);
    if (body.action === 'key') return json({ publicKey: keys.pub });
    webpush.setVapidDetails('https://github.com/appsworld2027/parent-plus-', keys.pub, keys.priv);
    const payload = JSON.stringify(pushPayload());
    const deliver = async (rows: { endpoint: string; p256dh: string; auth: string }[]) => {
      const list = rows.filter(t => safeEndpoint(t.endpoint)).slice(0, 1000);
      let sent = 0, failed = 0;
      await Promise.all(list.map(async t => {
        try { await webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, payload, { TTL: 86400, timeout: 10000 }); sent++; }
        catch (e) { failed++; const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await admin.rpc('push_forget', { dead_endpoint: t.endpoint }); }
      }));
      return json({ sent, failed });
    };
    // {action:'connected', link_id} -> after a coach approves a connection, tell that one parent once (only when updates were delivered).
    if (body.action === 'connected') {
      if (!/^[0-9a-f-]{36}$/i.test(String(body.link_id ?? ''))) return json({ error: 'Invalid request' }, 400);
      const mine = await caller.from('parent_coach_links').select('id').eq('id', body.link_id!).eq('active', true).maybeSingle();
      if (mine.error || !mine.data) return json({ error: 'Not available' }, 403);
      const one = await admin.rpc('connect_push_targets', { target_link: body.link_id });
      if (one.error) throw one.error;
      return deliver((one.data ?? []) as { endpoint: string; p256dh: string; auth: string }[]);
    }
    if (!/^[0-9a-f-]{36}$/i.test(String(body.batch_id ?? ''))) return json({ error: 'Invalid request' }, 400);
    // Only the coach who owns this batch (row-level security on batches) may push to its families.
    const batch = await caller.from('batches').select('id,name').eq('id', body.batch_id!).maybeSingle();
    if (batch.error || !batch.data) return json({ error: 'Not available' }, 403);
    // Rate limit + audit (security review M3): refused when this batch was messaged too often. Needs candidate 202611290050.
    const claim = await caller.rpc('claim_push_broadcast', { target_batch: body.batch_id });
    if (claim.error) return json({ error: claim.error.code === '54000' ? 'Too many messages to this batch. Try again later.' : 'Not available' }, claim.error.code === '54000' ? 429 : 403);
    const targets = await admin.rpc('push_targets', { target_batch: body.batch_id });
    if (targets.error) throw targets.error;
    return deliver((targets.data ?? []) as { endpoint: string; p256dh: string; auth: string }[]);
  } catch { return json({ error: 'Could not send' }, 500); }
});
