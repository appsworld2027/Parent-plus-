// V4+ is on by default (src/space/flag.ts); EXPO_PUBLIC_PERSONALISED_SPACE is only a kill switch. A test that turns it off
// must not leak into the next test, so every test starts with the variable unset (default: V4+ on).
import { beforeEach } from 'vitest';
// The V6 screens (src/ui/v6/flag.ts) are also on by default; tests of the earlier screens run with them off, V6 tests turn them on.
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; process.env.EXPO_PUBLIC_COACH_V6 = 'off'; });
