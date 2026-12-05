# S-26 Photo without consent blocks publish

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-26; REQUIREMENTS CP-F6, CP-K3 (media consent). Features: CP-F6 CP-K3. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Draft includes a photo for a child without recorded consent: publish blocked for that child with reason

## Given / When / Then
- **Given** Ria has recorded consent (photos and sharing with parents) and Kiara has none.
- **When** the coach tries to share feedback with a photo of Kiara (alone, or in a group photo with Ria).
- **Then** the photo cannot be shared for Kiara and the coach is told why ("Media blocked. No recorded <kind> consent for Kiara."); Ria's own photo to Ria is unaffected; the text-only note for Kiara still goes; if consent is later withdrawn the held handoff is cancelled and the photo removed, history kept.

## Fixtures (fictional only)
- Ria consent = photos yes, sharing yes; Kiara consent = none (or photos yes and sharing no); photos: Ria alone, Kiara alone, Ria and Kiara together; sizes 5 242 880 and 5 242 881 bytes; types image/jpeg, application/pdf, video/mp4.
- Database: Clay Juniors, one class session, one recorded observation with recipients Ria and Kiara; browser: "Fictional Ria" with no consent record and one saved class photo.

## Expected screens (prototype v4)
- View `post`: "Media blocked. No recorded batch-sharing consent for Kiara." (private posts: "No recorded private consent for ..."); view `consent`: "Permitted" / "Not recorded"; after withdrawal "Media removed after consent was withdrawn."
- Built app (Share to Parent): photo checkbox "Include class photo N" disabled with "Everyone pictured needs current sharing permission, and each recipient must appear."; history line "<name> · revision N · Cancelled — retained in history". The built reason does not name the child (BLOCKED tests T6, T7, B2).

## Negative and boundary cases
- N1 consent withdrawn after publish cancels the handoff, removes the photo, keeps the history: T4, D5.
- N2 batch audience versus private consent: a group photo needs every child's sharing consent; photos-yes but sharing-no still blocks: T5, D3.
- N3 oversized file: 5 MB accepted, 5 MB plus 1 byte refused: D6.
- N4 non-image (PDF) and a video sent as a photo are refused: D6.

## X1 to X10
- X1 Input: size and type limits (D6); duplicate subject ids refused (T1).
- X5 Access: another academy's coach sees no consents, media or handoffs and cannot record consent (D7).
- X9 History: consent events and cancelled handoffs are retained (T4, D5).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 because the scenario adds a rule to the existing Share to Parent screen and database; connection and layout checks are in the existing parent-feedback specs.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-26-T1 | unit | testing/v4/unit/voice/S-26-photo-consent.test.tsx | canUseMedia rules (Ria yes, Kiara no, group needs both, sharing flag, no record, duplicates) | PASS |
| S-26-T2 | unit | same | Kiara photo and group photo cannot be ticked; reason line shown | PASS |
| S-26-T3 | unit | same | only Ria selected: her photo can be ticked and is sent to Ria only | PASS |
| S-26-T4 | unit | same | withdrawn consent shows cancelled, retained in history (N1) | PASS |
| S-26-T5 | unit | same | photos-yes but sharing-no still blocks (N2) | PASS |
| S-26-T6 | unit | same | reason names Kiara: "Media blocked. No recorded ... consent for Kiara." | BLOCKED-BY P38 |
| S-26-T7 | unit | same | Kiara as the only recipient: reason names Kiara | BLOCKED-BY P38 |
| S-26-D1 | db | testing/v4/db/voice/S-26-photo-consent.test.ts | photo of Kiara cannot be stored without consent | PASS |
| S-26-D2 | db | same | sharing off: Kiara blocked, Ria unaffected | PASS |
| S-26-D3 | db | same | group photo needs both; goes once Kiara consents (N2) | PASS |
| S-26-D4 | db | same | text-only update for Kiara still queued | PASS |
| S-26-D5 | db | same | withdrawal cancels handoff, removes photo, keeps history (N1) | PASS |
| S-26-D6 | db | same | over 5 MB, PDF, video-as-photo refused; 5 MB accepted (N3, N4) | PASS |
| S-26-D7 | db | same | another academy sees nothing | PASS |
| S-26-B1 | browser | testing/v4/e2e/S-26-photo-consent.spec.ts | photo not tickable, text-only still shares with no photo | PASS |
| S-26-B2 | browser | same | reason names "Fictional Ria" | BLOCKED-BY P38 |
