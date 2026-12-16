// V4+ is on by default (src/space/flag.ts); EXPO_PUBLIC_PERSONALISED_SPACE is only a kill switch. A test that turns it off
// must not leak into the next test, so every test starts with the variable unset (default: V4+ on).
import { beforeEach } from 'vitest';
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });
