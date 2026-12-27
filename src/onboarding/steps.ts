// FB16 UX onboarding, reworked by ONB A6: the three steps behind the thin progress bar. The labels are internal (the bar shows none). Pure: no I/O.
export type WizardStep = 'profile' | 'academy' | 'classes';
export const WIZARD_STEPS: { key: WizardStep; label: string }[] = [
  { key: 'profile', label: 'Your profile' },
  { key: 'academy', label: 'Your academy' },
  { key: 'classes', label: 'Classes' },
];
export function stepIndex(step: WizardStep): number { return WIZARD_STEPS.findIndex(s => s.key === step); }
// "N steps to go": steps still to finish after this one (the last step says it is the final one).
// ONB A6: "Step n of 3" only; no stage labels and no "steps to go".
export function progressText(step: WizardStep): string { return `Step ${stepIndex(step) + 1} of ${WIZARD_STEPS.length}`; }
export function nextStep(step: WizardStep): WizardStep | null { return WIZARD_STEPS[stepIndex(step) + 1]?.key ?? null; }
export function previousStep(step: WizardStep): WizardStep | null { return WIZARD_STEPS[stepIndex(step) - 1]?.key ?? null; }
// Reopen (CP-A2): a saved profile means step 1 is done. The academy is created only at the end of step 3, so a user who left halfway resumes at step 2.
export function resumeStep(hasProfile: boolean): WizardStep { return hasProfile ? 'academy' : 'profile'; }
// ONB A12: the server step (coach_onboarding.step) and a same-device draft can both say how far the coach got; the further one wins. 'done' resumes nothing here (the academy exists).
export function stepFromServer(s: unknown): WizardStep | null { return s === 'profile' ? 'profile' : s === 'academy' ? 'academy' : s === 'launchpad' ? 'classes' : null; }
export function serverStepFor(step: WizardStep): 'profile' | 'academy' | 'launchpad' { return step === 'profile' ? 'profile' : step === 'academy' ? 'academy' : 'launchpad'; }
export function furthest(a: WizardStep, b: WizardStep | null): WizardStep { return b && stepIndex(b) > stepIndex(a) ? b : a; }
