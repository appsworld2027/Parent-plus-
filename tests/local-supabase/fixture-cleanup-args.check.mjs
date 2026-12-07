import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apiUrl} from '../../scripts/local-supabase-guards.mjs';
import {localFixtureCleanupArgs} from '../../scripts/local-fixture-cleanup-args.mjs';

const run = 'qa-run-20261203';
const id = n => `9d2da71e-8291-4f7e-8d23-00000000000${n}`;
const users = Object.fromEntries(['coach','parent','staff'].map((role, i) => [role, {
  id: id(i + 1), email: `qa-${role}-${run}@example.test`,
}]));
const academy = {id: id(4), name: `QA-${run}-academy`, owner_id: users.coach.id};
const family = {id: id(5), name: `QA-${run}-family`, owner_id: users.parent.id};
const fixtures = {target: apiUrl, run, users, academy, family};

test('full three-role run builds exactly the known cleanup arguments', () => {
  const actual = localFixtureCleanupArgs(fixtures);
  assert.deepEqual(actual, {p_academy: id(4), p_family: id(5), p_coach: id(1), p_parent: id(2), p_staff: id(3)});
  assert.equal(Object.isFrozen(actual), true);
});
test('partial setup cleans only its recorded role IDs', () => {
  assert.deepEqual(localFixtureCleanupArgs({target: apiUrl, run, users: {staff: users.staff}}),
    {p_academy: null, p_family: null, p_coach: null, p_parent: null, p_staff: id(3)});
});
test('reject shared DEV, custom localhost paths, and remote endpoints', () => {
  for (const target of ['https://example.supabase.co', 'http://127.0.0.1:54321/proxy', 'http://localhost:54321']) {
    assert.throws(() => localFixtureCleanupArgs({...fixtures, target}), /isolated local API/);
  }
});
test('reject malformed or cross-run identities', () => {
  assert.throws(() => localFixtureCleanupArgs({...fixtures, run: run + '\n'}), /run suffix/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, users: {...users, staff: {...users.staff, email: 'qa-staff-other-run@example.test'}}}), /role and run/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, users: {...users, admin: users.coach}}), /Unknown fixture role/);
});
test('reject cross-owner, cross-run, or unowned records', () => {
  assert.throws(() => localFixtureCleanupArgs({...fixtures, academy: {...academy, owner_id: users.parent.id}}), /run and owner/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, family: {...family, name: 'QA-other-run-family'}}), /run and owner/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, users: {parent: users.parent}}), /run and owner/);
});
test('reject malformed, zero, repeated IDs, and empty ledgers', () => {
  assert.throws(() => localFixtureCleanupArgs({...fixtures, academy: {...academy, id: 'not-a-uuid'}}), /Invalid academy ID/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, academy: {...academy, id: '00000000-0000-0000-0000-000000000000'}}), /Invalid academy ID/);
  assert.throws(() => localFixtureCleanupArgs({...fixtures, academy: {...academy, id: users.coach.id}}), /IDs must be distinct/);
  assert.throws(() => localFixtureCleanupArgs({target: apiUrl, run}), /No run fixtures/);
});
