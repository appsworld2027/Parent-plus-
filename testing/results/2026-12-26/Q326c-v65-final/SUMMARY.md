# Coach Plus V6.5: the final test, on one page

26 Dec 2026, P326 (independent tester). Build: v6/v65-build. The whole list was run on fc9aa201a; the last commit, 3e3057af8, changes only the look of the cards, and the rows about look, bars and buttons were run again on it.

## The result

| | Rows |
|---|---|
| Passed | 74 |
| Failed, small | 1 |
| Does not apply | 1 |
| Not run: needs a person with a phone | 7 |
| **All** | **83** |

The project's own suites, on both commits: 11,487 small tests, 3,131 component tests and 2,111 screen tests passed, none failed.

**What works:** a coach publishes the page, is congratulated only when it is really live, and shares it by WhatsApp, Instagram, Facebook, link or QR code. The address stays the same after switching the page off and on. Parents see no part of the coach's app, and an enquiry reaches the coach. No child's name, phone number or e-mail was found in the address, the messages, the pictures or the public page. The main button was in sight on every screen, on small phones too.

## What is still open, all small

| No. | What | When |
|---|---|---|
| 15012 | Name your academy: "Paste" covers the end of the hint "Name, code, or link" | Only with the phone's text at 200 percent |
| 15013 | Card, QR code, WhatsApp kit, brochure and poster: an iPhone may save the file instead of opening its share sheet | Only a real iPhone can tell. Not part of the V6.5 list |
| 15014 | Card, QR code and poster are still shared, without a word, when the page was switched off on another phone | Rare. Not part of the V6.5 list |

**Since then:** all three are repaired in the follow-up build (v6/v65-follow, a03e87be4) and were tested again there: [Q326d-v65-follow](../Q326d-v65-follow/EXPECTED.md).

**Coming afterwards:** today a child who has the coach's first name closes the page's address, and the next publish gives another one. The founder has decided that the address stays open; that is a change of its own and was not in this build. In the follow-up build it works, on a throwaway database.

## What only you can try, with a real phone

1. **WhatsApp.** On Share your page tap WhatsApp and send it to someone. The message should show the title, one sentence and the coach's character.
2. **Instagram.** Tap Instagram. The whole picture should arrive in the story editor, and another phone should open the page from its QR code.
3. **Facebook.** Tap Facebook. The page link should be there, the sentence can be pasted, and the preview shows the character.
4. **The whole way, once on an iPhone (Safari) and once on an Android phone (Chrome).** Publish, see the celebration, share, open the link on another phone, send an enquiry, find it in Enquiries.
5. **A printed QR code.** Scan it, switch the page off and scan again (it should say that the page is closed), publish again and scan once more.
6. **The picture of a new link.** Paste a fresh page link in WhatsApp and in Facebook. The coach's character should appear, not the plain picture.
7. **Reading aloud and large text.** Switch on TalkBack or VoiceOver, then the largest text of the phone, and publish a page once with each.

Use made-up names only. These seven need the preview link of this build.

## Not tested here

The hosted database and e-mail, the real WhatsApp, Instagram and Facebook, a real phone. The blue haze above the button, repaired by the last commit, does not show in this machine's browser, so that repair is not confirmed here.
