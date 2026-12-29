# P357: `v6.6/tabs-link` df0e25678 (15034), and what another tab may take away

**Verdict: CHANGES NEEDED**, two lines. The repair of 15034 is right; the same `look()` still takes a page away right **after** a link.

**My own miss:** I gave `v6.6/tabs` ec5369651 a MERGE. I had read the way "somebody else is signed in" and not tried it with the page of a password link open.

## MEDIUM: after a reset link of one account, the other account's page is lost once
`AuthProvider.tsx:352` (Cancel) and `:380` (saved): the browser's own sign-in comes back with `setSession(here)`, but `lastUser.current` stays the link's account. The next `look()` compares the two, believes that somebody else came, and opens the app again.
- **Seen in Chromium:** ravi's link saved, asha signed in here; her profile stood open. Coming back to the tab loaded the page again; what stood in the form was gone. By reading, a recording or a review under way would go the same way.
- **Repair:** `lastUser.current = here.user.id` before both `setSession(here)`. One test for each: after Cancel and after Save, a message and a return to the tab open nothing again.
- Only where tabs share a sign-in: the preview and test builds. In production each tab has its own and `look()` cannot find somebody else.

## Which other page or work may not be taken away
| Page or work | What happens when another tab signs out or in | |
|---|---|---|
| Page of a password link, also while it is checked | Stays | Tried (`password.spec`), and by reading |
| The other account, after that link | Opened again once, typed work lost | **Fault, above** |
| Coming back with a sign-in that ran out and no connection | Stays, words and draft too | Tried, 12 seconds |
| Welcome, sign-in, sign-up before the account is made | Nobody is signed in here: `look()` does nothing | By reading |
| A visitor's page and an enquiry half written | Has no sign-in part at all | By reading |
| A confirmation or invitation page while signed in | The same account signs out elsewhere: this tab leaves too, as it must | By reading |
| Recording, review or profile half done, the same coach signs out in the other tab | Gone; the first tab asked before. What the store on the phone holds is counted in that question, a video in this tab's memory is not | By reading |
| The same, and a link in another tab signs in somebody else | Opened again as the other one, without a question. It has to be: this tab would write with the other person's key. The unfinished recording is deleted when the other coach arrives | By reading |
| Tabs with a sign-in of their own (production) | Nothing is taken away | Tried before, 3 of 3 |

Run here: 52 component tests of the sign-in; `password`, `look-signout` and `two-tabs` in the browser with a sign-in for each tab. **NOT RUN:** the same with the shared sign-in, Safari, a real e-mail link.

# 5f614443a, the two lines

**Verdict: YES, MERGE**, together with the train's `takeOver` (d914c4f0a, read as the text P359 sent; the commit was not pushed yet).
- The same way again in Chromium, with the **shared** sign-in: ravi's link saved, asha's profile half typed, two returns to the tab and two messages: the page and the words stay. The password and link specs around it and both two-tabs tests pass there; 54 component tests.
- Cancel instead of Save: by the lane's component test and by reading.
- `takeOver` is needed: with `lastUser` set early, nothing else would empty what the last account's screens had read (`seen`, kept without an account in the name). With 5f614443a alone that could show asha what ravi had read.
- To check on the final commit: both places call `takeOver(here)`, and only these places set another account by hand.

# #945 at d914c4f0a596650d07a80f4cbb9c6f7c328efd17

**MERGE** on a green `ready-to-merge`, for record, capture, check, share, phone store, tabs and the reset link. Since b0fc7a2e0 only: 5f614443a, `takeOver` in both places (the only ones that set another account by hand), 3f46e7024, two waits of 20 seconds in `check-step.spec.ts`. 82 component tests of sign-in and sharing, typecheck.

# `v6.6/check-step-2` fd605694c, on `v6.6/after-945` 910178192

**MERGE.** The ring of the AI card is a line of 1.5 with the colours behind it. The card of a shared picture is set in V6's letters, fetched with the first card that comes near; when they do not come, the card stays readable and it is tried again with the next one. Asking whether the parent may still see the picture is untouched. 46 component and 32 browser tests of both places pass here (after a test of my own is taken off).
**LOW, by reading:** on a slow line up to five letter files (some 95 KB each) are fetched beside the first picture, whose link lives 10 seconds; the picture tries three links and again after 30 seconds, so it comes later, not never.
