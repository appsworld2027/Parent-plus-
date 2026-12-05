// Scenario contract lint: a scenario file must give a tester everything needed before it can be run.
const REQUIRED = ['Given / When / Then', 'Fixtures', 'Expected screens', 'Negative and boundary cases', 'X1 to X10'];

/** @param {any} markdown @returns {{ok: boolean, missing: string[]}} */
export function lintScenario(markdown) {
  const heads = [...String(markdown).matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim().toLowerCase());
  const missing = REQUIRED.filter((r) => !heads.some((h) => h.startsWith(r.toLowerCase())));
  return { ok: missing.length === 0, missing };
}
