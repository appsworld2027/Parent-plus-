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
