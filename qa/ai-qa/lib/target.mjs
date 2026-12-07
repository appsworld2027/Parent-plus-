// Test-target resolver: decides which deployment QA may test, or says exactly why none.
// Fails closed. Never selects production, a stale commit, an unfinished build or the wrong backend.

/** @param {{expectedSha?: string, deployments?: any[], expectedBackend?: string, backend?: string}} input @returns {any} */
export function resolveTarget({ expectedSha, deployments = [], expectedBackend, backend }) {
  const forSha = deployments.filter((d) => d.sha === expectedSha);
  if (forSha.length === 0) {
    return deployments.length
      ? { ok: false, reason: 'STALE_DEPLOYMENT', detail: `${deployments.length} deployment(s) found, none built from ${expectedSha}` }
      : { ok: false, reason: 'NO_PREVIEW', detail: `no deployment exists for ${expectedSha}` };
  }
  const previews = forSha.filter((d) => d.target !== 'production');
  if (previews.length === 0) return { ok: false, reason: 'PRODUCTION_ONLY', detail: 'only a production deployment matches; QA never tests production' };
  const ready = previews.filter((d) => d.state === 'READY');
  if (ready.length === 0) return { ok: false, reason: 'NOT_READY', detail: `preview state is ${previews[0].state}` };
  if (expectedBackend && backend !== expectedBackend) return { ok: false, reason: 'WRONG_BACKEND', detail: `expected ${expectedBackend}, found ${backend ?? 'unknown'}` };
  const d = ready[0];
  return { ok: true, url: d.url, deploymentId: d.id, sha: d.sha, backend: backend ?? null };
}
