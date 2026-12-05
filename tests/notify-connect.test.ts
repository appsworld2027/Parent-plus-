import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const src = readFileSync('supabase/functions/notify-batch/index.ts', 'utf8');
describe('notify-batch connect-time push', () => {
  it('keeps the {batch_id} shape and adds a connected action using the same fixed payload', () => {
    expect(src).toContain("body.batch_id");
    expect(src).toContain("body.action === 'connected'");
    expect(src.match(/pushPayload\(\)/g)?.length).toBe(1); // one shared payload, never built per child
  });
  it('checks the caller owns the link and uses the service-role-only function', () => {
    expect(src).toContain("from('parent_coach_links')");
    expect(src).toContain("rpc('connect_push_targets'");
  });
  it('carries no child text into the payload path', () => { expect(src).not.toMatch(/student_name|child_name|snapshot|note/); });
});
