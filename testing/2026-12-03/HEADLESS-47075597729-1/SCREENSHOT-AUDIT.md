# Scenario screenshot evidence audit

Strict rule: each certified UI scenario has a real screenshot tied to its exact canonical ID; screenshots are not evidence of unexecuted or unrelated scenarios.

- canonical_total: 2358
- canonical_with_linked_screenshot: 14
- canonical_verified_result_with_screenshot: 10
- canonical_partial_screenshot: 4
- canonical_without_verified_screenshot: 2344
- executed_canonical_without_verified_screenshot: 0
- rejected_screenshot_files: none
- duplicated_scenario_ids: none

Full screenshot coverage: INCOMPLETE

See SCREENSHOT-COVERAGE.csv for every scenario. Unexecuted, partially executed and non-browser cases retain their real scope; no screenshots are fabricated.

## Separate authenticated proof
Two additional screenshots from a real same-commit browser workflow are [archived here](AUTH-PROOF.md). Companion support is marked separately in the per-scenario register, not included in the canonical screenshot coverage or promoted to PASS.

## Remaining blockers
Authenticated journeys need full run-owned fixture setup, actual UI assertion implementations and cleanup; the public-entry suite deliberately blocks backend writes. The 2,358-scenario inventory also disagrees with per-feature workbooks (see WORKBOOK-RECONCILIATION.csv). No full-journey certification or launch readiness is implied.
