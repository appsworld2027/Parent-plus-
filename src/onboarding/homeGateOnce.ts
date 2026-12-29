// The gate asks whether set-up is finished, and the V6 shell that opens behind it needs the same answer a moment later: asked once, handed on once (P379). The rule is checkHomeGate's.
import { checkHomeGate, type GateDeps, type GateResult } from './homeGate';

/** Only for the opening that asked. */
const GOOD_MS = 60_000;
let asked: { of: string; answer: Promise<GateResult>; at: number } | null = null;
const who = (user: string, academy: string) => `${user} ${academy}`;
export function askHomeGate(user: string, academy: string, deps: GateDeps): Promise<GateResult> { const answer = checkHomeGate(deps); asked = { of: who(user, academy), answer, at: Date.now() }; return answer; }
/** The answer the gate just had for this coach and academy, or null: then ask. Whoever takes it, it is gone. */
export function takeHomeGate(user: string, academy: string): Promise<GateResult> | null { const was = asked; asked = null; return was && was.of === who(user, academy) && Date.now() - was.at <= GOOD_MS ? was.answer : null; }
