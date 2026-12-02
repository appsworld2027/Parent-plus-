# Track L checkpoint: Post and Fees contract change

- Branch: `ai/v3-post-contract`; parent `MM/development`; start SHA c03beb8583ee36f62bdb06ebfa57b31ac2fd02d3 (origin/MM/development merged again on 2 Dec); destination: PR into `MM/development`, label `ai:contract`, not merged by this track.
- Purpose: Post form open directly, child chip picker, workspace toggle moved to Menu, locked acceptance steps updated to V3 (docs/product/coach-v3-post-contract/CONTRACT_CHANGE.md), Fees overdue section and caption removed.
- Used: test-driven-development (component tests red then green), verification-before-completion.
- Review fixes (PR #111): batch name asserted on Zoya's rows again, AC-03/AC-16 titles describe the chip flow, CONTRACT_CHANGE states the dropped summed-total and order assertions, privacy gate test added (tests/component/ParentModuleReviewGate.test.tsx, fails when the review-checkbox gate is removed).
- Follow-up (not built): the many-children chip picker on Post has no search or scroll limit; a class of hundreds shows hundreds of chips (Fictional Student 500 e2e still passes). Add a search box and a bounded scroll area.
