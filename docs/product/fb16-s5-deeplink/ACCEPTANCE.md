# FB16 S5, group 4: Deep links open the app; new devices go to the store first (CP-A2)

Status: AI-drafted from the founder's FB16 review (16 Dec 2026, row CP-A2); **not separately approved**. Parent `v4plus/fb16-integration`; lane P214.

## Decisions (AI, reversible, recorded)
- A link sent by SMS or notification is `https://<web origin>/open?to=/path`. `public/open.html` + `open.js` try the app (`parentplus-coach://open/path`); on Android or iPhone, if the app does not take over within 1.5 s, the person is sent to the Play Store or App Store. Desktop and unknown browsers show both store buttons and never guess. A device that has the app (a registered device) opens it.
- Fail closed: only our app scheme and own web origin are accepted (`parseDeepLink`, taken out on 25 Dec 2026: nothing in the app called it; it comes back from Git with the routing below); the target must be a plain in-app path; only https store addresses are used.
- Store addresses live in `config/store-links.json` (copied to `public/store-links.json`; a test keeps them equal). **Android is the real package address; the iOS address is a placeholder** until the App Store listing exists.
- **Not in this group (listed, not hidden):** routing the app to the target path after it opens (today it opens on the last screen, which is what CP-A2's "reopen where you left off" asks; S3 owns the first-run steps), Android App Links / iOS universal links (need domain verification files, a hosted/founder step), and sending the link from the notification and SMS senders.

## Criteria
| ID | Criterion | Test |
|---|---|---|
| S5-A2-01 | Allow-list: app scheme `parentplus-coach://open/...` and own origin `/open?to=...` only; targets are plain paths. | Not in the app since 25 Dec 2026 (QA-DEF-14616): the app does not route links yet |
| S5-A2-02 | Android and iPhone get the app attempt then their store; desktop shows both buttons; unknown UA never redirects. | `tests/deeplink.test.ts` |
| S5-A2-03 | Foreign hosts, other schemes, auth links and odd targets are ignored (fall back to home). | The page: `tests/deeplink.test.ts`. The app: as S5-A2-01 |
| S5-A2-04 | Store links are https and the page copy equals the config. | `tests/deeplink.test.ts` |

## Founder needs (not blockers for testers)
The real App Store address (when the listing exists) and, for links that open the app without the page, domain verification for App Links / universal links.
