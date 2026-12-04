import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CORE_LOCAL_MIGRATIONS, EXCLUDED_LOCAL_MIGRATIONS, SOURCE_MIGRATION_PATTERN, selectLocalMigrations} from '../../scripts/local-supabase-migrations.mjs';

test('LOCAL-MIGRATION-01: core service profile selects only the pinned 001–014 migrations', () => {
  const source = [...CORE_LOCAL_MIGRATIONS, ...EXCLUDED_LOCAL_MIGRATIONS];
  assert.deepEqual(selectLocalMigrations(source), [...CORE_LOCAL_MIGRATIONS]);
  assert.equal(CORE_LOCAL_MIGRATIONS.length, 14);
  assert.equal(EXCLUDED_LOCAL_MIGRATIONS.length, 5);
});

test('LOCAL-MIGRATION-02: missing core migration fails closed', () => {
  const source = [...CORE_LOCAL_MIGRATIONS, ...EXCLUDED_LOCAL_MIGRATIONS].filter(name => name !== CORE_LOCAL_MIGRATIONS[0]);
  assert.throws(() => selectLocalMigrations(source), /Review local Supabase migration boundary/);
});

test('LOCAL-MIGRATION-03: unknown migration fails closed until reviewed', () => {
  const source = [...CORE_LOCAL_MIGRATIONS, ...EXCLUDED_LOCAL_MIGRATIONS, '20261203000000_unreviewed.sql'];
  assert.throws(() => selectLocalMigrations(source), /unexpected: 20261203000000_unreviewed.sql/);
});

test('LOCAL-MIGRATION-04: timestamped source migration pattern matches every reviewed file', () => {
  assert.ok([...CORE_LOCAL_MIGRATIONS, ...EXCLUDED_LOCAL_MIGRATIONS].every(name => SOURCE_MIGRATION_PATTERN.test(name)));
});
