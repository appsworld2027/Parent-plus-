import assert from 'node:assert/strict';
import {apiUrl} from './local-supabase-guards.mjs';

const roles = ['coach', 'parent', 'staff'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// This is only a payload builder: no DB/network calls and no proof of ownership.
// Use it after the existing local stack guards, with fresh read-back rows already
// matched to IDs recorded in this particular run. Omit fixtures never created.
// Do not omit an unverified record to force incomplete cleanup to look like PASS.
export function localFixtureCleanupArgs({target, run, users = {}, academy, family}) {
  assert.equal(target, apiUrl, 'Cleanup target is not the isolated local API.');
  assert.ok(typeof run === 'string' && run.length >= 8 && run.length <= 32
    && /^[a-z0-9]+(?:-[a-z0-9]+)*/.exec(run)?.[0] === run, 'Invalid fixture run suffix.');

  const seen = new Set();
  function checkedId(id, label) {
    assert.ok(typeof id === 'string' && id.length === 36 && uuid.test(id)
      && id !== '00000000-0000-0000-0000-000000000000', `Invalid ${label} ID.`);
    assert.ok(!seen.has(id), 'Fixture IDs must be distinct.');
    seen.add(id);
    return id;
  }
  for (const role of Object.keys(users)) assert.ok(roles.includes(role), 'Unknown fixture role.');

  const args = {p_academy: null, p_family: null, p_coach: null, p_parent: null, p_staff: null};
  for (const role of roles) {
    const user = Object.hasOwn(users, role) ? users[role] : null;
    if (!user) continue;
    assert.ok(user.email === `qa-${role}-${run}@example.test`, 'Fixture identity does not match role and run.');
    args[`p_${role}`] = checkedId(user.id, role);
  }
  function ownedRecord(record, kind, owner) {
    if (!record) return null;
    assert.ok(owner && record.owner_id === owner && record.name === `QA-${run}-${kind}`,
      'Fixture record does not match its run and owner.');
    return checkedId(record.id, kind);
  }
  args.p_academy = ownedRecord(academy, 'academy', args.p_coach);
  args.p_family = ownedRecord(family, 'family', args.p_parent);
  assert.ok(seen.size, 'No run fixtures to clean.');
  return Object.freeze(args);
}
