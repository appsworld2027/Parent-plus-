// FB16 UX onboarding (founder review 17 Dec): the three milestones shown in the fixed top bar. Pure: no I/O.
export type WizardStep = 'profile' | 'academy' | 'classes';
export const WIZARD_STEPS: { key: WizardStep; label: string }[] = [
  { key: 'profile', label: 'Your profile' },
  { key: 'academy', label: 'Your academy' },
  { key: 'classes', label: 'Classes and students' },
];
export function stepIndex(step: WizardStep): number { return WIZARD_STEPS.findIndex(s => s.key === step); }
// "N steps to go": steps still to finish after this one (the last step says it is the final one).
export function stepsToGo(step: WizardStep): number { return WIZARD_STEPS.length - 1 - stepIndex(step); }
export function progressText(step: WizardStep): string {
  const n = stepsToGo(step);
  const place = `Step ${stepIndex(step) + 1} of ${WIZARD_STEPS.length}`;
  return n === 0 ? `${place} · last step` : `${place} · ${n} ${n === 1 ? 'step' : 'steps'} to go`;
}
export function nextStep(step: WizardStep): WizardStep | null { return WIZARD_STEPS[stepIndex(step) + 1]?.key ?? null; }
export function previousStep(step: WizardStep): WizardStep | null { return WIZARD_STEPS[stepIndex(step) - 1]?.key ?? null; }
// Reopen (CP-A2): a saved profile means step 1 is done. The academy is created only at the end of step 3, so a user who left halfway resumes at step 2.
export function resumeStep(hasProfile: boolean): WizardStep { return hasProfile ? 'academy' : 'profile'; }
