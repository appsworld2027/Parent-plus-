# Dependency vulnerability investigation — 4 Dec 2026

**Scope:** Coach Plus / Parent Plus QA remediation  
**Repository:** `appsworld2027/Parent-plus-`  
**Working branch:** `MM/development`  
**Branch HEAD checked:** `707ab5dae83d72c04ae79f4fe53a277d0ede919d`  
**Current lockfile blob:** `e05478d2e7ea3c705e137ca5939348a9ade1872c`  
**Original audit evidence:** GitHub Actions run [#47271959459](https://github.com/appsworld2027/Parent-plus-/actions/runs/47271959459), audit commit `75d10c05f942189f8ef372b4df993bb13a288bd8`.

## Executive finding

The audit reports **5 vulnerable package families** (1 Critical, 2 High, 1 Moderate, 1 Low). The five package findings contain **7 advisory records**: cross-spawn has two advisories, minimatch has two, and ws has one advisory affecting two installed major-version lines.

All five packages are transitive dependencies. Their current lockfile parent paths are Expo, Metro and React Native tooling. This is evidence of build/development-toolchain exposure, not proof that they are absent from the shipped browser bundle. A production-bundle dependency scan remains outstanding.

No dependency upgrades were made during this QA packet. Fix versions are available, but compatibility has not yet been validated. These findings remain **OPEN / DEFERRED**, not resolved.

## Verified installed versions and dependency paths

| Package | Installed version(s) | Transitive parent path(s) | Highest audit severity | Patched version(s) |
|---|---|---|---|---|
| `cross-spawn` | 7.0.6 | `@expo/spawn-async`; `@react-native/debugger-shell` | Critical | 7.1.0 |
| `minimatch` | 11.0.1 | `@expo/fingerprint` | High | 11.0.8 |
| `node-forge` | 1.4.3 | `@expo/code-signing-certificates`; `expo/node_modules/@expo/cli` | Low | 1.4.4 |
| `terser` | 5.51.2 | `metro-minify-terser` | Moderate | 5.51.3 |
| `ws` | 7.5.13; 8.22.2 | 7.5.13: `@react-native/dev-middleware`, `metro`, `react-devtools-core`, `react-native`; 8.22.2: `expo/node_modules/@expo/cli` | High | 7.5.14; 8.23.0 |

A separate `happy-dom/node_modules/ws@8.23.1` is already on a patched version and is not part of the affected paths above.

The lockfile marks these transitive packages as `dev: false` because their parent packages are root dependencies. That metadata alone does **not** establish that the packages are bundled into or executed by the user-facing app. The dependency paths above are the verified evidence.

## Individual findings

### 1. cross-spawn 7.0.6 — Critical + High

**Advisories**
- [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) — Windows command injection when spawning batch files; affected `>=7.0.0 <7.1.0`; fixed in 7.1.0.
- [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) — Windows argument injection via backslashes before a quote; affected `>=7.0.4 <7.1.0`; fixed in 7.1.0.

**Impact and reachability:** Both advisories are Windows-specific and require command execution through `cmd.exe`; the critical issue requires crafted arguments reaching a batch file. The installed copies are reached through Expo spawn tooling and React Native debugger tooling. The current GitHub Actions runner is Linux, so the Windows-specific vulnerable path is not exercised by that runner. Windows developer/build machines remain exposed if untrusted arguments reach these commands. No user-facing application call path was identified from the lockfile.

**Disposition:** Keep as a high-priority toolchain debt; update to 7.1.0 in a targeted dependency change and run the full build/test matrix, including Windows command-spawn regression tests if Windows builds are supported.

### 2. minimatch 11.0.1 — High + Moderate

**Advisories**
- [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) — quadratic compile time for long wildcard patterns; affected 11.0.0–11.0.6; fixed in 11.0.7.
- [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) — `minimatch.escape()` can fail to preserve literal matching; affected 7.4.0–11.0.7; fixed in 11.0.8.

**Impact and reachability:** The current 11.0.1 copy is reached through `@expo/fingerprint`, i.e. project fingerprinting/tooling. The high issue can consume CPU on crafted long wildcard patterns; the moderate issue can produce a pattern that does not match the intended literal input. No user-controlled glob input path was identified in the application from the dependency tree.

**Important history:** The scoped `@expo/fingerprint` override to 11.0.1 was introduced in commit [cdd321e](https://github.com/appsworld2027/Parent-plus-/commit/cdd321e95f6e5dee18b209c0fc3e87461d6a8ac1) to address an earlier fingerprint-matcher advisory. Do not remove the override blindly. The compatible security direction is to retain the scoped override and move it to at least 11.0.8, then validate Expo fingerprinting and project builds.

### 3. node-forge 1.4.3 — Low

**Advisory:** [GHSA-w73w-hhm4-q25p](https://github.com/advisories/GHSA-w73w-hhm4-q25p) — multi-prime RSA private keys are interpreted as two-prime keys; signatures can reveal a factor of the modulus. Affected versions are up to 1.4.3; fixed in 1.4.4.

**Impact and reachability:** The issue requires importing a multi-prime RSA private key and signing with it. The installed paths are Expo code-signing certificate and Expo CLI tooling. Ordinary two-prime keys generated by Forge, OpenSSL and Node are not affected. No multi-prime signing key or user-facing Forge use was identified in this QA review.

**Disposition:** Defer as low-priority toolchain debt; move to 1.4.4 in the same targeted dependency patch and test the supported code-signing path.

### 4. terser 5.51.2 — Moderate

**Advisory:** [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) — input source-map `sourcesContent` may be copied into output even when `includeSources: false`; affected `>=5.0.0 <5.51.3`; fixed in 5.51.3.

**Impact and reachability:** The installed path is `metro-minify-terser`, part of the Metro build pipeline. Exploitation requires Terser to receive an input source map containing original `sourcesContent`. The current repository review did not establish that such input source maps are supplied, nor did it prove that they are never supplied.

**Disposition:** Defer as build-pipeline debt; upgrade to 5.51.3 and explicitly verify source-map generation and publication settings before distributing production source maps.

### 5. ws 7.5.13 and 8.22.2 — High

**Advisory:** [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) — a malicious WebSocket peer can flood Ping frames while the receiver stops reading, causing queued automatic Pong frames to exhaust memory. Fixed versions are 7.5.14 (7.x line) and 8.23.0 (8.x line).

**Impact and reachability:** The installed copies are reached through Expo CLI, Metro, React Native dev middleware and React DevTools. This is a Node/WebSocket server-side denial-of-service condition, not a browser-client vulnerability. Exposure depends on a vulnerable WebSocket server being reachable by an untrusted peer. No production application server use of these copies was established by the lockfile review; development servers should not be exposed to untrusted networks.

**Disposition:** Defer as toolchain debt; update both affected version lines to their patched releases and keep development servers bound to localhost or otherwise access-controlled.

## Reconciliation and disposition

- The current `MM/development` lockfile still resolves the five affected package families at the versions listed above.
- The original audit marks all five package findings as transitive and `fix_available: true`.
- Five package-level findings have seven underlying advisory records; the audit severity count uses the highest severity for each package family.
- No direct application dependency on these packages was identified in the lockfile; their recorded parent paths are Expo/Metro/React Native tooling.
- **Production browser-bundle inclusion has not yet been independently verified.** Treat build-toolchain exposure as established and production-runtime exposure as not established, not disproved.
- No package changes were made in this QA packet. The findings remain open and deferred; a targeted update must regenerate the lockfile, run compatibility tests and production build verification, repeat the dependency audit, and confirm the patched versions actually resolve in the lockfile.
- Do not mark these findings resolved merely because patched releases exist.

## Evidence and source references

- [Original dependency-audit workflow run #47271959459](https://github.com/appsworld2027/Parent-plus-/actions/runs/47271959459)
- [Current branch HEAD 707ab5d](https://github.com/appsworld2027/Parent-plus-/commit/707ab5dae83d72c04ae79f4fe53a277d0ede919d)
- [cross-spawn critical advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- [cross-spawn high advisory](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)
- [minimatch high advisory](https://github.com/advisories/GHSA-cf2h-pxjq-68xw)
- [minimatch moderate advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4)
- [node-forge low advisory](https://github.com/advisories/GHSA-w73w-hhm4-q25p)
- [terser moderate advisory](https://github.com/advisories/GHSA-6jpm-p5cq-9q44)
- [ws high advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)
