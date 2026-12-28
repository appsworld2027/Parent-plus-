# How Coach Plus (formerly Parent Plus Coach) works today

Current deployed0.13 architecture remains a single-owner academy model with separate private Parent families, shared verified Auth, email-bound guardian invitations and explicit Coach match approval (installed001–014). The multi-workspace replacement is [specified here](MULTI_WORKSPACE_FOUNDATION.md). Private F1storage and F2permission-kernel candidates are tested in disposable databases, including real PostgreSQL transaction races; [kernel QA](../../archive/records/qa/WORKSPACE_AUTHORIZATION_QA.md) explains scope and remaining work. They are outside active migrations and have no live APIs or app UI. Do not describe the proposed memberships/workspace picker as deployed. Earlier dated sections below describe historical versions; PROGRESS.md is the current evidence checkpoint.


Reviewed: 15 November 2026. Current candidate0.8.0 uses the Cloud Vision flow appended below; earlier module descriptions are historical. Feature development has resumed; this describes existing code, including work whose live deployment is still pending. [Progress and acceptance](../../../PROGRESS.md) is the status record; [PRD](../../../PRD.md) defines the intended product.

## 1. The whole system

```mermaid
flowchart TD
    Coach["Coach using the installed Android app"] --> UI["App screens: login, academy setup, roster, classes, attendance and observations"]
    UI --> Client["Supabase client: public project settings + signed-in session"]
    Client --> Auth["Supabase Auth: account, email verification, login"]
    Auth --> Email["Confirmation or recovery email to the coach"]
    Email --> Link["Coach opens the link on the same phone"]
    Link --> Client
    Client --> API["Supabase database API and database functions"]
    API --> Rules["Server ownership checks, access policies and data constraints"]
    Rules --> DB["Supabase PostgreSQL: academy and private app records"]
    DB --> API
    API --> UI
    Client --> Store["Phone SecureStore: saved session, verifier, diagnostics, one attendance draft and one private observation draft"]
    Developer["Developer edits source and tests"] --> Git["GitHub: source, plans, tests and migrations"]
    Git --> Actions["GitHub Actions: automated checks and Android build"]
    Actions --> APK["Downloadable internal-preview APK"]
    APK --> Coach
```

The installed app talks directly to Supabase over HTTPS; it does not need a running laptop or Codex session. GitHub is used to develop and distribute builds. New GitHub source does not automatically update an installed APK. No custom application server or payment integration is deployed yet.

The roster paths require migration 002; classes/attendance require migrations 003/004. The owner has confirmed versions 001–004 installed through the filtered version query; app/API and device acceptance remain pending. Email receipt/login are owner-reported; the 0.2.1 crash repair is not yet phone-verified.

[Open the rendered system diagram](../../archive/records/images/system-flow.png). It is a snapshot generated from the first Mermaid block above; refresh it when that flow changes.

## 2. What is stored where

| Location | Contents | Important limit |
| --- | --- | --- |
| GitHub development branch | App source, plans, SQL migrations, automated tests, fictional screenshots | Never store private student records or privileged credentials here |
| GitHub Actions artifacts | APK and safe build evidence | Download retention is 14 days; APKs are not committed to Git |
| GitHub `build-status` branch | Small per-source build reports | Reports are written at job start/end, not a live stream of each build step |
| Supabase Auth | User identities and authentication sessions managed by the provider | An academy contact record does not create a parent login |
| Supabase PostgreSQL | Academy, students, contacts, batches and enrolments; schema also exists for later modules | Table existence does not mean the feature is implemented |
| Android SecureStore | Session/verifier, bounded safe diagnostics, one attendance draft and one private observation draft through chunked adapters | Observation drafts include private note text; attendance drafts hold scoped IDs/statuses. No full offline roster cache |
| App memory | Current form entries, loaded records and current screen; diagnostic fallback when storage fails | Student/class-edit drafts are not durable; attendance is durable only after device-save confirmation |
| Web browser sessionStorage | Web sessions, diagnostics and private drafts through the same storage adapter | Reload tests do not validate Android SecureStore or persistence after closing the browser tab |

The public URL and publishable key in `config/public-client.json` are bundled client configuration. Database security depends on verified user identity, privileges, policies and constraints. A public key is not an owner/service-role credential. No service-role, SMTP, gateway or production-signing secret belongs in the client.

## 3. App startup and screen decisions

```mermaid
flowchart TD
    Start["Open app: index.ts installs native crypto support"] --> Root["App.tsx: safe-area provider + error boundary + FeedbackProvider + AuthProvider"]
    Root --> Session["Restore stored session and subscribe to auth events"]
    Session --> Gate["AuthGate chooses a screen"]
    Gate -->|"Loading session or academy"| Loading["Opening your workspace"]
    Gate -->|"No session"| Login["Login / registration / recovery form"]
    Gate -->|"Recovery session"| Password["Choose a new password"]
    Gate -->|"Session needs validation"| User["Verify user with Supabase and load owned academy"]
    User -->|"Verification or network error"| Retry["Reconnect / verify email / sign out"]
    User -->|"No academy yet"| Setup["Enter owner and academy name; create_academy RPC"]
    Setup --> User
    User -->|"Academy available"| Home["AppContent: Today and navigation"]
    Home --> Students["Students / batches management"]
    Home --> Support["Support and sanitized report export"]
    Home --> Classes["Schedule: dated classes and attendance"]
    Home --> Notes["Post: private observations, device drafts and workspace history"]
    Home --> Fees["Fees: monthly invoices and manual-payment history"]
```

File responsibilities:

- `index.ts`: installs crypto support before the auth client is imported, then registers the app.
- `App.tsx`: decides which way in it is (coach, parent, a coach's public page) and fetches that part; `src/start/Coach.tsx` and `src/parent/ParentStart.tsx` wrap the providers; `src/earlier/EarlierApp.tsx` is the workspace before V6, which guards leaving feature forms with pending edits or writes.
- `src/auth/AuthProvider.tsx`: owns session/academy state, validates the user, handles email links and native refresh lifecycle.
- `src/auth/AuthGate.tsx`: renders the appropriate form, loading/error state, onboarding or workspace. It is a UI gate, not the database security boundary.

Development/test builds also allow **Explore interface preview**. That branch renders the shell without loading a real academy/roster. It grants no database permissions. Unknown/unset app environments default to production, hiding developer controls.

### How the web app is fetched (QA-DEF-1101, 27 Dec 2026)

A person waits for what they download. Until 27 Dec 2026 every person fetched the whole app before the first screen: 3.99 MB, 1.16 MB compressed. Now the first file holds what every way in needs, and the rest comes in parts.

| Step | What comes | When |
|---|---|---|
| 1 | The first file: React, the V6 drawing kit, the words of the first screens (`App.tsx`) | At once |
| 2 | One way in: `COACH` (Welcome, sign-in), `PARENT` (sign-in) or `GUEST` (the page behind a link), with the letters of that way only | At once, side by side |
| 3 | `INSIDE` (set-up, invitation; "Let's reconnect" is with the sign-in, for who meets it can fetch nothing) and `HOME` (the V6 shell with Today) | While the coach reads and types; asked for at once if they are faster |
| 4 | Every other V6 lane, then the app before V6 | One after the other behind Today. From then on every screen opens without a connection, as before; `<html data-parts="here">` says so to a test |

The parts are listed in `src/start/parts.ts` and `src/v6/shell/registry.ts`; `src/start/part.ts` fetches one and `src/start/Later.tsx` draws the place it will stand in.

- **Rules.** A part is always a whole screen, never a piece of a form, so nothing typed can hang on it. While it is on its way the person sees V6's own loading; when it cannot come, V6's own error with Try again. It is asked for again by itself when the connection returns. A request that gets no answer holds up nobody: after 20 seconds the parts behind it are fetched, after 30 the person sees the error, and their tap gives the old request up and sends a new one (`src/start/files.ts`); without a tap that happens after two minutes, so that a very slow line is not cut off.
- **A new version published while the app is open.** The old files are gone from the server. Try again then finds that the published page names another first file and opens the app again; never without a tap. `vercel.json` answers 404 for a missing file under `/_expo/` and `/assets/`: the page in its place would have been kept for a year. Try again asks afresh for the file that failed, in case the browser kept that answer (after a version is taken back). Vercel's side is not tried yet.
- **Expo setting.** `app.json`, `experiments.chunking.mode: granular` (Expo SDK 58, experimental): what parts share is fetched with the parts that need it. With `legacy` everything shared by two parts is put into the first download. If a later Expo takes it away, the check below fails.
- **The check of a course** (`src/curriculum/fit.ts`, with the list of dangers) is fetched with the first course. Without it no course is shown that it has not seen: the general one stands in and the next look asks again.
- **The words** (V6.6, 28 Dec 2026). All lines of the app weighed some 55 KB of the first download, and every new screen added its own. Now `scripts/first-words.mjs` reads from the code which lines can be shown before the app itself is there and copies them into `src/library/data/copy/first.en.json`, and those a visitor's page adds into `guest.en.json`. All lines come with the app (`src/library/late.ts`, the first import of each part inside it). The lanes keep writing in their own files; `node scripts/build-copy-seed.mjs`, run after a change of words as before, writes the copies too, and `npm run check:library` fails when they are old, also when only the code changed. A new part of the app that shows words before `HOME` needs nothing; one that belongs behind the sign-in imports `late.ts` first. Tests of single screens have all words (`tests/support/allWords.ts`).
- **The phone app** is one file on the device as before (`npm run export:android`); the parts are simply there. `src/start/polyfills.native.ts` holds what only a phone's engine needs.
- **Browser tests** of the development server run with `EXPO_NO_METRO_LAZY=1`, one file; the parts themselves are tested on a production build (`testing/v6/production.spec.ts`).

Sizes, compressed (gzip), and the time until the sign-in or the page can be used (`node scripts/measure-first-load.mjs <export>`; slow = 400 kbps with 400 ms delay, 4G = 9 Mbps with 165 ms):

| Who | Script before | Script now | All before | All now | Slow line | 4G |
|---|---|---|---|---|---|---|
| Coach, until the sign-in | 1161 KB | 417 KB | 1641 KB | 649 KB | 34.7 s → 15.5 s | 3.0 s → 2.1 s |
| Parent, until the sign-in | 1192 KB | 411 KB | 1672 KB | 673 KB | 36.2 s → 15.4 s | 2.8 s → 1.6 s |
| Visitor on a coach's page | 1163 KB | 551 KB | 1644 KB | 796 KB | 35.6 s → 19.0 s | 3.3 s → 3.0 s |

V6.6 with all its screens, 28 Dec 2026, script only, from the export: coach 442 KB before the words were divided and 392 after, parent 436 and 386, visitor 533 after. The times of the table were not measured again.

A coach who is already signed in, until Today (measured by the reviewer, P334): 35.5 s → 28.9 s on the slow line, 2.6 s → 2.5 s on 4G.

"Script now" is read from the export (`check-first-load.mjs`); the times are from this machine's browser with the line slowed down, not from a phone.

**The limit.** `scripts/check-first-load.mjs` runs after every `npm run export:web` (the app-builds job) and in `testing/v6/production.spec.ts`: 450 KB for coach and parent (a little room above today, well under half of what it was), 600 KB for a visitor (half of what it was). `tests/first-load.test.ts` runs in `npm run check` and names the import that would bring the courses, the app or another screen back into a first download. To add a screen: put it in its lane; nothing else.

**Left for later:** the letters are now a third of the coach's first download (223 KB; five weights of Plus Jakarta Sans with every script they know).

## 4. Registration, login and recovery

```mermaid
sequenceDiagram
    participant Coach
    participant Form as AuthGate forms
    participant SDK as Supabase SDK + storage adapter
    participant Auth as Supabase Auth
    participant Inbox as Coach email
    Coach->>Form: Submit registration or recovery request
    Form->>Form: Validate inputs, block repeat presses while busy
    Form->>SDK: signUp or resetPasswordForEmail
    SDK->>SDK: Generate PKCE verifier/challenge, save verifier on this device
    SDK->>Auth: Send email request with approved callback URL
    Auth->>Inbox: Send confirmation or recovery link
    Auth-->>SDK: Request result
    SDK-->>Form: Request result
    Form-->>Coach: Neutral confirmation message, errors show safe reference
    Coach->>Inbox: Open newest link on same device
    Inbox->>Auth: Verify emailed link
    Auth-->>Coach: Redirect to app callback with one-time code
    Coach->>SDK: App Linking handler exchanges code using saved verifier
    SDK->>Auth: exchangeCodeForSession
    Auth-->>SDK: Session or error
    SDK->>SDK: Save session through storage adapter
    SDK-->>Form: Auth event, validate user and load owned academy
```

PKCE binds the code exchange to the device that requested the link. The app accepts its own `parentplus-coach://auth/callback` and `/recovery` routes, or matching local web routes. It does not trust access tokens supplied in arbitrary URLs. The callback error path asks for a fresh link instead of logging codes/tokens.

Email/password sign-in uses `signInWithPassword` and then the same session/academy validation. Recovery displays a password-update form; it does not enter the normal workspace first. A registration success message is neutral so it does not reveal whether someone else's account exists.

Native session storage writes bounded ASCII chunks and commits a manifest after the new chunks exist. The previous committed session is retained if a write fails; old chunks are cleaned after commit. Writes are serialized. Device lock/storage failures remain possible and need real-device testing. Native foreground/background events start/stop token auto-refresh.

On sign-out, the app uses local-session sign-out, clears its loaded academy and diagnostics, and removes saved session state through the SDK. This action is not account deletion or a command to log out every other device.

Version 0.2.1 uses `role="status"` with a polite live region for success notices. `accessibilityRole="status"` is rejected by the installed Android implementation even though browser/type checks previously accepted it. See [ANDROID-001](../../quality/ISSUES.md).

## 5. Loading and saving the roster

```mermaid
flowchart TD
    Open["Open Students with an owned academy"] --> Load["loadRoster: students + primary contacts + batches + enrolments"]
    Load -->|"All requests succeed"| List["Show roster; filter/search in memory"]
    Load -->|"Missing migration or request error"| LoadError["Show setup/retry error; do not invent an empty roster"]
    List --> Edit["Open form; reuse existing UUID or create one new UUID"]
    Edit --> Draft["Edit in-memory draft; guard unsaved navigation"]
    Draft --> Validate["Validate form; disable controls while saving"]
    Validate -->|"Student"| RPC["save_student database function"]
    Validate -->|"Batch"| Batch["Batch upsert protected by database policies"]
    RPC --> Check["Validate owner, student, batch membership and input"]
    Check --> Transaction["Save student + primary contact + added enrolments atomically"]
    Transaction -->|"Any error"| Keep["Roll back; preserve form for retry using same UUID"]
    Transaction -->|"Success"| Refresh["Close form, show notice and reload roster"]
    Batch --> Refresh
    Batch -->|"Error"| Keep
    Keep --> Validate
```

Code path: `RosterScreen.tsx` (forms/state) → `model.ts` (validation and money parsing) → `service.ts` (SDK queries/RPCs) → migration 002 (trusted transaction).

The service's academy filters narrow queries; server policies remain responsible for authorization. The four roster reads are not one database snapshot. A request error fails the combined load, rather than showing partial data as a trustworthy complete roster. On a failed refresh, previously loaded data may remain visible with the error; the new combined result is not committed. A version counter prevents an older request overwriting a newer result or writing after unmount.

A new student UUID is generated when opening the form and retained for retries. The database serializes writes for that UUID. If a response is lost after the commit, retry updates the same identity instead of creating a second student. This is retry protection, not an offline sync queue.

`save_student` validates ownership explicitly because it is a privileged database function with a restricted search path. The student, primary guardian contact and new enrolments commit together. Migration 002 revokes direct client inserts/updates to those three tables; batches still use ordinary policy-protected writes. Archiving uses a separate owner-checked function and retains history. It is not deletion.

Enrolment editing is additive. Existing memberships are retained; moving/ending/reactivating enrolments is deferred. A blank guardian name clears the primary contact if validation permits it; it does not delete unrelated contacts. Saving contact details sends no invitation or notification.

Money is parsed as integer paise from decimal text. For example, ₹2,500.50 becomes 250050 paise. A batch's default fee is not an invoice or a payment.

## Classes and attendance flow — migrations 003/004

```mermaid
flowchart TD
    Date["Choose date in academy timezone"] --> List["Load real sessions and roster context"]
    List --> Edit["Create / edit / cancel via save_class_session"]
    Edit --> Protected["Ownership and batch checks; protect timing after attendance"]
    Protected --> List
    List --> Open["Open attendance: load server revision and saved marks"]
    Open --> Compare["Compare this owner's device draft with server context"]
    Compare -->|"Changed revision or class"| Choice["Explicitly choose server records or review device draft"]
    Compare -->|"Matching context"| Marks["Mark present / late / absent or mark all"]
    Choice --> Marks
    Marks --> Local["Save one scoped draft on this device; show unsent status"]
    Local --> Submit["Coach explicitly saves to class"]
    Submit --> Server["save_class_attendance_checked: verify revision and complete roster; atomic write"]
    Server -->|"Confirmed"| Done["Advance revision; clear device draft; Today reads saved records"]
    Server -->|"Error or lost response"| Read["Read server state to reconcile; never auto-overwrite"]
    Read -->|"Desired marks already saved"| Done
    Read -->|"Not confirmed"| Keep["Keep device draft; reconnect and compare"]
```

Code: `ClassesScreen.tsx` owns screen/form state; `model.ts` converts academy wall time, validates classes and selects students enrolled on the local class date; `service.ts` calls Supabase; `drafts.ts` validates and serializes the device draft. `TodayClasses.tsx` queries current sessions rather than inventing figures.

Times are stored as UTC timestamps, entered/displayed in the academy IANA timezone. Invalid dates, non-positive durations, daylight-saving gaps and repeated ambiguous times are rejected. The current form supports years 2000–2100.

One active attendance draft is stored per device, scoped to owner/academy/session, with marks, server revision and a class fingerprint. No names or contacts are copied into that draft. A different class cannot silently replace it; explicit discard/resume is offered. It survives restart only if the write completed and storage remains available.

On reopen, the app verifies server context before restoration. Changed class/revision requires a choice. A save locks the class and checks its canonical date/batch/status fingerprint, expected attendance revision, all currently eligible students and the existing attendance constraints. A stale save is rejected; only uncertain network outcomes trigger a read-only comparison against the complete refreshed roster and an advanced revision. An explicit server rejection remains an error even if an older saved subset matches. Student/enrolment changes can require review; this is not a multi-device automatic merge.

Clients cannot directly insert/update classes or call the old attendance function after migrations 003/004. Trusted functions validate ownership. Cancelling retains history and blocks further attendance writes; recorded attendance prevents timing/batch edits. Room/status edits remain possible.

## 6. Current data relationships

Relationships below describe migration 001 plus the prepared 002/003/004 changes. The owner has now confirmed versions 001–004 installed; actual app/API acceptance remains pending.

```mermaid
erDiagram
    AUTH_USER ||--o| PROFILE : has
    AUTH_USER ||--o| ACADEMY : owns
    ACADEMY ||--o{ STUDENT : contains
    ACADEMY ||--o{ BATCH : contains
    STUDENT ||--o{ CONTACT : has
    STUDENT ||--o{ ENROLMENT : joins_through
    BATCH ||--o{ ENROLMENT : receives
    BATCH ||--o{ CLASS_SESSION : schedules
    CLASS_SESSION ||--o{ ATTENDANCE : records
    ENROLMENT ||--o{ ATTENDANCE : qualifies
```

One academy is owned per account in this version. Migration 002 permits at most one primary contact per student. Composite foreign keys prevent a child, batch and enrolment being connected across academies. Current enrolment uniqueness is per academy/student/batch pair, not a history of repeat enrolment periods.

Migration 003 adds attendance revisions and trusted class/attendance writes to `class_sessions` and `attendance`; the corresponding app workflows are implemented and their installed versions are owner-confirmed; real app/API acceptance is pending. `observations` and `observation_recipients` now have Module 5 workflows, with private `observation_versions` added in migration 005 (deployment pending). `fee_invoices` and `fee_payments` now have Module 6 invoice/manual-payment workflows, requiring migration 006 (deployment pending). Gateway webhook/event processing is not implemented.

## 7. Errors and diagnostics

```mermaid
flowchart LR
    Action["Form / network operation fails"] --> Safe["Known safe message + generated reference"]
    Safe --> Visible["Fixed in-app result notification outside page scrolling"]
    Safe --> Buffer["Bounded validated diagnostics: device persistence with in-memory fallback"]
    Buffer --> Inspect["Coach explicitly prepares a support report"]
    Inspect --> Share["Native share sheet or selectable web report"]
    Render["React screen-render error"] --> Boundary["ErrorBoundary: recoverable screen"]
    Boundary --> Buffer
    Native["Native crash / OS termination"] -. "coverage gap" .-> Missing["No persistent native crash reporting connected"]
```

Raw exceptions, form contents, email links and tokens are not added to reports. Reports retain only allowed codes/references/time/build/action. Reports now persist through the device adapter when available. On restoration, unknown fields and events older than 14 days are discarded; the buffer is bounded to 30 records. Sign-out clears reports and the attendance/observation device drafts. Storage failures keep diagnostics in memory and expose an unavailable-storage status. Writes are best-effort and an abrupt termination can interrupt a pending write. Error boundaries cover React rendering, not every native failure or asynchronous rejection. They must not be represented as comprehensive crash monitoring.

UI guards preserve edits during handled failures and block navigation while saves are pending. Student and class-edit forms are in memory. Attendance marks persist only after the device draft confirmation. A restart needs network access to validate the class before restoring attendance; full offline roster/schedule editing and automatic sync are not implemented.

See [action feedback](../features/ACTION_FEEDBACK.md) for the 0.3.1 notification path. Success/info/error notices reserve a fixed row outside scrolling; device-draft messages explicitly do not assert a class save. Notice text remains in UI memory, separate from persisted enumerated diagnostic metadata.

## 8. Code-to-APK delivery

```mermaid
flowchart TD
    Code["Developer saves code and meaningful tests"] --> Local["Run relevant local checks"]
    Local --> Git["Push to GitHub development branch"]
    Git --> CI["App checks: types, tests, browser flows and exports"]
    Git --> Build["Android preview workflow"]
    Build --> Start["Record start; set up Node, Java and cached tools"]
    Start --> Checks["Install dependencies; types/tests; SDK installer checks"]
    Checks --> Probe["Settings-only live auth probe; safe evidence; non-blocking"]
    Probe --> SDK["Checksum-verified SDK tools; required packages"]
    SDK --> Native["Clean Expo native generation; Gradle ARM64 + x86_64 release build"]
    Native --> Verify["Verify signature and native ABI headers; record source SHA and SHA-256"]
    Verify --> Artifact["Upload APK and evidence; record final outcome"]
    Artifact --> Install["Coach downloads ZIP and installs APK update"]
```

The build installs Java 17 as a compilation toolchain and runs Gradle on Java 21. Command-line tools 20 avoid the secondary bootstrap download that failed earlier. SDK/Gradle archives are verified. Preview builds have a separate app ID and development signing; production keys and Google Play distribution remain separate.

The branch-specific `android-preview-sdk20-v2` concurrency group isolates previews from unfinished legacy diagnostics. A newer source run supersedes an older run in this group. Native success, browser success and phone acceptance are separate facts. App checks are viewed in Actions; `build-status` is the explicit native start/end report branch.

The live probe checks settings/key acceptance and denial of anonymous profile reads. It does not create users, send emails or read private records. Its failure does not automatically stop APK compilation (`continue-on-error`); inspect its booleans separately. Build reports describe start/end and can themselves fail to publish; missing/stale evidence requires investigation, not a guessed outcome.

GitHub builds provide the working preview route without Expo login. `eas.json` is an alternative profile configuration, not evidence that an Expo project is linked or a production release exists. There is no continuous monitor or automatic APK update service running.

## 9. What is deliberately outside the current working flow

Post implements private observations and drafts; see [its flow and recovery rules](../features/OBSERVATIONS.md). Migration 005 is prepared but not deployed. Fees implements monthly invoices and manual payment records; see [its workflow](../features/FEES.md). Schedule now manages classes and attendance; Today queries actual dated sessions and counts classes with an attendance save. It does not claim every later roster change has been reconciled, and fee/observation dashboard figures are not implemented. There is no payment checkout, verified-payment backend, parent login/invitation, WhatsApp login, or parent-notification delivery. The larger parent app is deferred. Refer to [PROGRESS.md](../../../PROGRESS.md) before planning new work.

## Module 5: observations

See [the complete observation flow](../features/OBSERVATIONS.md#data-flow-and-recovery). The screen validates inputs and persists one scoped device snapshot, then explicitly calls `save_observation`. The function checks academy ownership, revision, batch/class and enrolments; one transaction writes the note, fixed recipient set and private version. Recorded scope cannot be changed. Exact retries return the existing version. Restart compares the snapshot with server state; conflicting text is copied only by an explicit new-draft action. Sign-out invalidates queued observation writers before removing device copies. No parent delivery exists.

## Monthly invoices and manual-payment ledger — 0.5.0

Fees now implements FEE-01; see [workflow, recovery and owner update](../features/FEES.md). The screen calls trusted operations to create an invoice from a reviewed current batch fee, record a manual receipt, reverse a mistaken manual record, or void an invoice without active payments. Invoice amounts, names and original payment rows are retained; corrections add attributable history. Only one active invoice exists per enrolment/month. Voiding permits a replacement while preserving the old record.

The app persists an immutable, account/academy-scoped pending request before calling the API. Unknown outcomes freeze that request until an exact retry confirms it; failed device persistence prevents sending it. Resolved requests are cleared. These recovery records intentionally survive sign-out for the same account; ordinary unsent fee form edits remain in memory with navigation guards. Financial references/reasons never enter diagnostics.

Migration 006 serializes billing mutations per owned academy. The RLS-protected invoker view computes real received, test, outstanding and excess amounts from unreversed ledger entries; `get_fee_invoice` returns a consistent detail snapshot. Test gateway money cannot settle a real invoice. No payment-link service, provider credentials, webhook verification, online collection or refunds are implemented. Migrations 005/006 are prepared, not confirmed deployed. The parent app and native/live acceptance remain separate gates.


## Coach workflow correction —0.6.0

[The workflow review](../../archive/quality/COACH_WORKFLOW_REVIEW.md) maps the owner-required journeys. Roster pages now expose current batch membership and create/add students from either entry point. `add_batch_students` mutates only membership, leaving profile/contact data intact. Fees computes the full month's eligible and issued-charge summaries from paged RLS reads before batch/student drilldown. `collect_student_fee` creates a trusted missing charge and receipt in one academy-serialized transaction; exact-request recovery is shared with the existing ledger. Invoice history/corrections remain secondary.

Private profile and observation media use `coach_photos` metadata and the private parentplus-coach-photos bucket. Storage policies validate the owned academy/entity path; metadata references storage.objects by foreign key. `attach_coach_photo` locks its entity and storage reference, compares the prior path, and forbids changing recorded media. The client uses short-lived signed URLs and image-only selection. Updates007/008 are prepared, not deployed; existing001–006 must not be repeated.

## 0.7.0 register onboarding

The scanner is the first custom server feature: authenticated app → Supabase Edge Function → Auth/owner check → service-only quota reservation → OpenAI image extraction → editable client review → owner-scoped atomic import RPC. AI never writes student records. Vercel continues serving the web bundle; scans call Supabase directly so protected Vercel previews do not obstruct Android. No server credentials enter the bundle. This server is prepared but not deployed; [activation and limits](../features/PHOTO_ONBOARDING.md) are explicit. The earlier statement that no custom server exists describes deployed0.6 behavior.

## 0.8.0 Cloud Vision reader

App capture/choose → authenticated scan-roster Edge Function → Auth and academy ownership → new010 shared monthly plus009 daily/cooldown reservation → exactly one Cloud Vision DOCUMENT_TEXT_DETECTION call → explicit-label/word-position mapping → editable coach review → confirmed atomic import. Credentials remain in the server x-goog-api-key header; no GPT/Gemini or image-storage service is invoked. Unclear layouts return recognised lines; names-only fallback is local and does not invoke the provider again. The provider-aware client marker prevents old OpenAI-disclosing versions reaching Google. Actual deployment/key and missing009/010 remain pending; source implementation is not live activation. See PHOTO_ONBOARDING.md.

## 0.9.0 first-run roster flow

Today now reads the owner's roster for real student/batch counts and offers direct setup. RosterScreen consumes a one-time launch signal; ScanRosterScreen owns inline batch creation, common batch/proficiency dropdowns and automatic candidate review. Successful import IDs trigger a separate backend refresh; navigation into saved batch/profiles is enabled only when records/memberships are readable. Known-success refresh failures retry only the read. Backend Cloud Vision/SQL001–010 remain unchanged. See PHOTO_ONBOARDING.md.
