# S-xx <short title> (CP-xx, v4 view `<view>`)

Source: <pack row / prototype function>. Test types: <unit | database | browser | API | performance | security | accessibility | email>. Phase: Vx. Status: **NOT RUN**.

## Given / When / Then
1. **Given** <precondition, in user words> **when** <action> **then** <exact expected result and message text>.
2. <one numbered line per rule; include the failure and recovery lines>

## Fixtures (fictional only)
- Accounts: <role, run-scoped email pattern, how provisioned>.
- Records to create, in dependency order: <academy, batch, child, enrolment, class, ...>.
- Exact values: <names, dates, amounts, with the clock frozen to ...>.
- Mutations QA may make: <any table, tool or setting needed, on dev or disposable only>.

## Expected screens (prototype v4 view)
`<view>`: wording, states (empty, loading, error, offline, held, blocked), screenshot names `S-xx-<step>.png`.

## Negative and boundary cases
- <invalid input / forbidden role / limit minus one / limit / limit plus one>

## X1 to X10 notes
- Apply: <ids>. Not applicable: <ids and why>.

## Evidence and cleanup
- Must leave: <screenshots, response bodies, row ids, timings>.
- Control pair: known-good <input> must pass; known-bad <input or broken build> must fail.
- Cleanup: <what is removed, and the query that proves it>, including after a failed run.

## Where the test lives
- Test file: <path>. Register row: `testing/v4/REGISTER.csv` S-xx. Run folder: `testing/v4/runs/<date>-<phase>/`.
