// Binds the draft store to the device storage (session storage on web, secure store on native). Kept apart so drafts.ts stays pure and testable.
import { deviceStorage } from '../deviceStorage';
import { createOnboardingDrafts } from './drafts';
export const onboardingDrafts = createOnboardingDrafts(deviceStorage);
