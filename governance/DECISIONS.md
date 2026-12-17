# Founder decisions — Parent Plus

| Date | Decision | By | Notes |
|---|---|---|---|
| 2026-11-22 | One founder's approval is sufficient for product decisions and merges to `main` | Ankit (Manu onboarded) | Recorded in `.ai-org/manifest.json` `governance.approvalRule`. Agents still never merge to `main` without a founder `/approve` on green checks. |
| 2026-11-22 | Use the existing dev Supabase project for staging/hosted QA; do not create more projects | Ankit | Fictional, labelled QA data only; cleaned up after runs. |
| 2026-11-22 | Bottom-nav inactive colour `#8a8a96` (WCAG AA) instead of prototype `#6b6b75` | Ankit | Shipped in #40. |
| 2026-11-22 | Keep `AM/consolidated` as a separate branch (APVerse work, 87 commits) | Ankit | Plan later as its own feature with a contract. |
| 2026-11-22 | AI Org runs the semi-autonomous loop (Option A): founder approves the contract and the Demo Pack only | Ankit | `docs/product/BACKLOG.md` drives what is next. |
| 2026-11-23 | Founders decide only in their AI chat and test only on the Vercel link; the assistant posts `/approve` / `/changes` for them | Ankit | Demo Pack and Maya texts say "tell your AI assistant". |
| 2026-11-23 | Retire unused GitHub Actions (13) and make Android preview manual-only; delete their old run history | Ankit | From `GitHub_Actions_Audit.xlsx`: Parent Plus keeps 7 workflows, AI Org keeps 9. |
| 2026-11-23 | `main` accepts changes only through pull requests (no direct pushes, force-pushes or deletion) | Ankit | After Maya committed a contract straight to `main` (a3802f0). No extra approval count; the loop's gates stay as they are. |
| 2026-12-05 | Retire merged working branches by renaming them to `Delete/<original-name>` after the merge and post-merge checks are verified and no dependency remains; never delete without founder authorization; never retire default, protected, release or live archive branches | Founder (via assignment, 5 Dec 2026) | `BRANCH_MANAGEMENT.md` section 5; supersedes the blanket "never delete / retire" wording in older copies. |
| 2026-12-05 | One AI framework: `AGENTS.md` (rules, authority order, directives), `docs/README.md` (the only index), `docs/product/SESSION_STATE.md` (the only live record); older status, handover and checkpoint files are archived | Founder (via assignment, 5 Dec 2026) | `docs/archive/` and Git history keep the old text. |
| 2026-12-16 | FB16-D1: every coach owns their own space (shown as teaching business profile); an academy links to coaches; shared details need confirmation | Founder (chat, 16 Dec 2026) | Replaces the academy-coach-as-staff-only model in stages; contract `docs/product/fb16-account-setup/ACCEPTANCE.md`. |
| 2026-12-16 | FB16-D2: minimum password 6 characters (lowest the login service accepts); leaked-password check off until launch | Founder (chat, 16 Dec 2026) | Supersedes the 15-character rule; DEBT-21 still re-enables checks at launch. |
| 2026-12-16 | FB16-D3/D5: coach verification parked until a public directory exists; publishing a coach page needs no verification meanwhile | Founder (chat, 16 Dec 2026) | Code kept; gate removed in stage S2. |
| 2026-12-16 | FB16-D4: one coach page; the separate provider listing is merged into it | Founder (chat, 16 Dec 2026) | Listing code parked, not deleted. |
| 2026-12-16 | FB16-D6/D7/D8: the academy owner confirms an academy coach (then the academy name shows on the coach's page); an academy coach's class for an academy not yet on Coach Plus is offered to the owner to link when it joins; academy-coach edits to academy data apply at once, owner confirms, auto-approved after 24 hours | Founder (chat, 16 Dec 2026) | Stage S4. |
