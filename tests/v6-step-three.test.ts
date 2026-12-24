// QA-DEF-13504: step 3 opens without asking the server only just after Name your academy. The Home gate saves 'launchpad' for every coach with unfinished setup, and that must not count: such a coach may have a typed week waiting.
import { expect, it } from 'vitest';
import { noteStepThree, setOnboardingStep, takeStepThree } from '../src/onboarding/homeGate';

it('saving the step on the server does not say that step 3 is next', async () => { await setOnboardingStep(async () => ({ data: null, error: null }), 'launchpad'); expect(takeStepThree()).toBe(false); });
it('Name your academy says it, and it counts once', () => { noteStepThree(); expect(takeStepThree()).toBe(true); expect(takeStepThree()).toBe(false); });
