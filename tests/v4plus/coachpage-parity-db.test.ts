// W3.0 (8.12, 16.09), P126 review of #450 (HIGH 1, MEDIUM): server and client give the SAME verdict, not only on the fixed rows.
// Runs on a DISPOSABLE in-memory database (PGlite) only. Corpora: every decimal-digit script JavaScript knows (\p{Nd}), the prototype's
// full must-block and must-pass lists, the fixed case table, and 400 generated mixes. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';
import { crossFieldContact, learnerTokens, nameKey, validatePublic } from '../../src/coachpage/validate';
import { ALLOWED, BLOCKED, PROTOTYPE_ALLOW, PROTOTYPE_BLOCK, ROSTER, SPLIT_ACROSS_FIELDS, confusableNameCorpus, digitScriptCorpus, ignorableAndMarkCorpus, mixedCorpus } from './coachpage-cases';

let db: PGlite;
const FILES = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', ...l5Candidates().filter(f => !f.startsWith('202612141827_')), '202612141828_count_claims'];
const ctx = { learnerTokens: learnerTokens(ROSTER), coachIdentity: '' };
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of FILES) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
}, 60000);
afterAll(async () => { await db?.close(); });

async function parity(texts: string[]) {
  const tokens = (await db.query<{ t: string[] }>('select coach_private.roster_tokens($1::text[]) t', [ROSTER])).rows[0].t;
  const srv = (await db.query<{ k: string | null }>(`select coach_private.public_text_error(t, $2::text[])->>'kind' k from unnest($1::text[]) with ordinality u(t, i) order by i`, [texts, tokens])).rows.map(r => r.k);
  return texts.map((t, i) => ({ t, server: srv[i], client: validatePublic(t, ctx)?.kind ?? null }));
}

describe('P126 HIGH 1: every decimal-digit script is folded on both sides', () => {
  it('the corpus covers at least 70 scripts (Gujarati, Malayalam, Gurmukhi, Odia included)', () => {
    const c = digitScriptCorpus(); expect(c.length).toBeGreaterThanOrEqual(70);
    for (const zero of [0xae6, 0xd66, 0xa66, 0xb66]) expect(c.some(s => s.includes(String.fromCodePoint(zero)))).toBe(true);
  });
  it('a phone number in every script is refused as contact by the server AND the client', async () => {
    const miss = (await parity(digitScriptCorpus())).filter(r => r.server !== 'contact' || r.client !== 'contact');
    expect(miss.map(r => `${r.t} server=${r.server} client=${r.client}`)).toEqual([]);
  });
  it('the reviewer repro: Gujarati in About, Malayalam in the price note', async () => {
    const r = await parity(['Call ૯૮૭૬૫૪૩૨૧૦ for details', 'ask on ൯൮൭൬൫൪൩൨൧൦']);
    expect(r.map(x => [x.server, x.client])).toEqual([['contact', 'contact'], ['contact', 'contact']]);
  });
});

describe('P126 MEDIUM: the prototype\'s full lists, on both sides', () => {
  it('every prototype must-block string is refused by both', async () => {
    const miss = (await parity(PROTOTYPE_BLOCK)).filter(r => !r.server || !r.client);
    expect(miss.map(r => `${r.t} server=${r.server} client=${r.client}`)).toEqual([]);
  });
  it('every prototype must-pass string (and the reviewer\'s false positives) passes both', async () => {
    const bad = (await parity(PROTOTYPE_ALLOW)).filter(r => r.server || r.client);
    expect(bad.map(r => `${r.t} server=${r.server} client=${r.client}`)).toEqual([]);
  });
});

describe('server and client agree on the same verdict (kind), beyond the fixed rows', () => {
  it('fixed case table: same kind on both sides', async () => {
    const rows = await parity([...BLOCKED.map(b => b[0]), ...ALLOWED]);
    expect(rows.filter(r => r.server !== r.client).map(r => `${r.t} server=${r.server} client=${r.client}`)).toEqual([]);
  });
  it('400 generated mixes: same kind on both sides', async () => {
    const rows = await parity(mixedCorpus());
    expect(rows.filter(r => r.server !== r.client).map(r => `${r.t} server=${r.server} client=${r.client}`)).toEqual([]);
  });
});

describe('digits split across fields', () => {
  it('a mobile number cut over About and the price note is refused on both fields, by both sides', async () => {
    const tokens = (await db.query<{ t: string[] }>('select coach_private.roster_tokens($1::text[]) t', [ROSTER])).rows[0].t;
    const srv = (await db.query<{ e: Record<string, string> }>('select coach_private.page_field_errors($1::jsonb, $2::text[]) e', [JSON.stringify(SPLIT_ACROSS_FIELDS), tokens])).rows[0].e;
    expect(Object.keys(srv).sort()).toEqual(['about', 'price_note']);
    expect(crossFieldContact(SPLIT_ACROSS_FIELDS).sort()).toEqual(['about', 'price_note']);
  });
  it('ages and a price on separate fields are not a phone number', async () => {
    const v = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '6 to 9', area: 'Fictional Area', price_note: 'Fictional 1500 - 2000 per month' };
    const srv = (await db.query<{ e: object }>('select coach_private.page_field_errors($1::jsonb, $2::text[]) e', [JSON.stringify(v), []])).rows[0].e;
    expect(srv).toEqual({}); expect(crossFieldContact(v)).toEqual([]);
  });
});

describe('names in other scripts tokenise the same way on both sides', () => {
  it('a Devanagari learner name is refused by both; a longer word that only starts with it passes both', async () => {
    const roster = ['\u0905\u0930\u094d\u091c\u0941\u0928 \u0935\u0930\u094d\u092e\u093e'];
    const tokens = (await db.query<{ t: string[] }>('select coach_private.roster_tokens($1::text[]) t', [roster])).rows[0].t;
    expect([...tokens].sort()).toEqual([...learnerTokens(roster)].sort());
    const texts = ['\u0905\u0930\u094d\u091c\u0941\u0928 \u0928\u0947 \u092c\u0930\u094d\u0924\u0928 \u092c\u0928\u093e\u092f\u093e', '\u0905\u0930\u094d\u091c\u0941\u0928\u0926\u093e\u0938 \u0915\u0947 \u0917\u0940\u0924'];
    const srv = (await db.query<{ k: string | null }>(`select coach_private.public_text_error(t, $2::text[])->>'kind' k from unnest($1::text[]) with ordinality u(t, i) order by i`, [texts, tokens])).rows.map(r => r.k);
    const cli = texts.map(t => validatePublic(t, { learnerTokens: learnerTokens(roster), coachIdentity: '' })?.kind ?? null);
    expect(srv).toEqual(['child', null]); expect(cli).toEqual(['child', null]);
  });
});

// P126 round 3 (HIGH): the principled fold. Corpora generated from Unicode properties and UTS #39, not hand-picked.
// The name key is what learner names are matched on: if both sides reduce every variant to "kabir made a pot", both refuse it.
async function keyMisses(texts: string[]) {
  const srv = (await db.query<{ k: string }>('select coach_private.name_key(t) k from unnest($1::text[]) with ordinality u(t, i) order by i', [texts])).rows.map(r => r.k);
  return texts.map((t, i) => ({ t, server: srv[i], client: nameKey(t) })).filter(r => r.server !== 'kabir made a pot' || r.client !== 'kabir made a pot');
}
describe('P126 round 3: every invisible character, mark and confusable letter inside a learner name', () => {
  it('every Default_Ignorable_Code_Point and every Mark inserted in "Kabir" folds to the same name key "kabir" on server AND client', async () => {
    const corpus = ignorableAndMarkCorpus(); expect(corpus.length).toBeGreaterThan(5000);
    const miss = await keyMisses(corpus);
    expect(miss.slice(0, 20).map(r => `${JSON.stringify(r.t)} server=${r.server} client=${r.client}`)).toEqual([]);
  });
  it('every UTS #39 confusable of k, a, b, i or r substituted into "Kabir" folds to "kabir" on both sides', async () => {
    const corpus = confusableNameCorpus(); expect(corpus.length).toBeGreaterThan(100);
    const miss = await keyMisses(corpus);
    expect(miss.slice(0, 20).map(r => `${JSON.stringify(r.t)} server=${r.server} client=${r.client}`)).toEqual([]);
  });
  it('the reviewer repros: U+FE0F, U+E0020, U+180B, U+3164, U+093C, U+064B, Cherokee \u13e6abir, small caps \u1d0b\u1d00\u0299\u026a\u0280', async () => {
    const r = await parity(['Kab\ufe0fir made a pot', 'Kab\u{e0020}ir made a pot', 'Kab\u180bir made a pot', 'Kab\u3164ir made a pot', 'Kab\u093cir made a pot', 'Kab\u064bir made a pot', '\u13e6abir made a pot', '\u1d0b\u1d00\u0299\u026a\u0280 made a pot']);
    expect(r.map(x => [x.server, x.client])).toEqual(Array(8).fill(['child', 'child']));
  });
});

