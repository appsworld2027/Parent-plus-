// QA-DEF-13504: step 3 opens without asking the server only just after Name your academy. The Home gate saves 'launchpad' for every coach with unfinished setup, and that must not count: such a coach may have a typed week waiting.
import { expect, it } from 'vitest';
import { noteStepThree, setOnboardingStep, takeStepThree } from '../src/onboarding/homeGate';

it('saving the step on the server does not say that step 3 is next', async () => { await setOnboardingStep(async () => ({ data: null, error: null }), 'launchpad'); expect(takeStepThree('u1')).toBe(false); });
it('Name your academy says it, and it counts once', () => { noteStepThree('u1'); expect(takeStepThree('u1')).toBe(true); expect(takeStepThree('u1')).toBe(false); });
it('another coach on the same phone is never sent there, and nobody is without an id', () => { noteStepThree('u1'); expect(takeStepThree('u2')).toBe(false); expect(takeStepThree('u1')).toBe(false); expect(takeStepThree('')).toBe(false); });
