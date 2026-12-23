# Coach Plus V6: content library (words, looks, pictures)

Status: **APPROVED** direction (founder, chat, 23 Dec 2026, 10:12 IST); the words are **DRAFT until founders pick**. Built on branch `v6/w1-library`: service, data, checks and tests. Not yet connected to any screen; wave W1 connects it.

## 1. The rule

Coaches choose, they do not write. Every word the app says, every colour and every picture comes from a prebuilt library. A coach picks a **theme** and a **tone**. For that pair the app shows **exactly one** line in each place. The library holds two or more candidates for each place; founders decide which one is live.

**Still in the coach's own words**, because these are facts or teaching, not app copy: their name and what families call them, academy name, class names, times, place and fees, their own lesson plan, and feedback to parents (approved by them before it is sent).

**Closed by this rule** in wave W6: the free-text boxes for page and poster wording in `src/coachpage/PageEditorV2.tsx`, `src/coachpage/CoachPageCard.tsx` and `src/creative/AssetStudio.tsx` (About, experience, programme description, outcomes, poster lines). Text already typed there stays stored and is no longer shown.

## 2. How it fits together

```
        FOUNDERS                               COACH
  pick the live line                 picks theme, palette, avatar,
        │                             tone, font, text size (ids only)
        ▼                                      ▼
 library_release (database)            coach_look (database)
        └───────────────┬──────────────────────┘
                        ▼
          src/library  = the one door
          words · looks · pictures
                        ▲
     data shipped with the app (src/library/data)
     pictures on the delivery network (/library/…)
                        │
                        ▼
      every screen, the parent page, card, poster, brochure
```

## 3. Separate module, not a separate server

| Option | Verdict |
|---|---|
| Mixed into the screens | No. Every wording change touches many screens, and nobody can see what the app says |
| Its own server (a microservice) | No. This is about 80 KB of text that rarely changes. A server adds a wait on every screen, fails when offline, needs its own running and may cost money |
| **Its own module inside the app, with one door** | **Yes.** `src/library` has no screen, database or network code (a test enforces it), so it can become its own package or server later without changing a screen |

What keeps the app light: only the taught subject's words load (about 4 KB each); pictures load when seen and are then kept by the phone.

**Move it out only if** another product needs the same library, or founders want to add brand-new wording without an app release.

## 4. Where each thing is stored

| What | Where | Why |
|---|---|---|
| All wording, themes, palettes, fonts, sizes, avatar recipes | Files in the repository, shipped inside the app | Instant, offline, every change reviewed and reversible, free |
| Founders' picks | Database, `library_release`: one small row per release | Switch a line without an app release; undo by publishing the earlier picks |
| The list of pictures: subject, gender, address | Database, `library_picture` (the image files themselves are not in the database) | One list the app, tools and founders can read |
| Which ids are on offer | Database, `library_item` | Lets the database itself refuse free text |
| Each coach's choices | Database, `coach_look`: ids only | Same look on every device |
| App pictures: characters, activity, week pictures | `public/library/`, sent by Vercel's delivery network, long-lived cache | Close to India; the database project is in Sydney. File names carry a fingerprint, so a new picture is a new name and never shows stale |
| Avatars | Not pictures: drawn by the app from a recipe (skin, hair, outfit, prop) | A few bytes each, sharp at any size, change colour with the palette |
| Logo and icons | Inside the app | Needed before the network answers |
| A coach's finished poster, card or brochure | Made on the phone when shared; not stored | Nothing to keep, nothing to leak |
| Private files (children's class photos, voice notes) | Supabase Storage, private, as today | Must stay behind sign-in; never in the library |

**Why not Supabase Storage for app pictures:** the account is on the free plan, with 1 GB of files and 5 GB of traffic a month plus 5 GB cached, shared with class photos and voice notes, and no automatic resizing. Vercel's free plan gives 100 GB a month. Checked 23 Dec 2026.

**Before launch:** Vercel's free plan is for non-commercial use only, and this account is on it. That applies to the whole app, not just the library.

## 5. What is in the library today

| Set | Amount |
|---|---|
| Lines shared by the whole app (`copy/app.en.json`) | 480, taken from V6 with real values as placeholders |
| Tone lines (`copy/tones.en.json`): greeting, ready states, rhythm, class done, welcome back and so on | 15 places × 3 tones × 2 options = 90 |
| Theme lines (`copy/themes/`): page headline, page about, roadmap title, poster headline | 12 themes + 1 shared set, × 3 tones × 4 places × 2 options = 312 |
| Looks (`look.json`) | 12 themes, 20 palettes, 6 avatars, 3 fonts, 3 sizes, 3 tones |
| Pictures (`media.json`) | 60: 20 characters, each as portrait and wide scene; 16 week pictures; 4 activity pictures (still small cut-outs) |

Where V6 has a line, it is option 1 for the default theme in the Playful tone. Three corrections: "Sound adventures await" (V6 says "awaits"), Football's roadmap title follows V6, and the Football Purple button is slightly lighter so its text can be read (V6-FIX-14).

Subjects V6 does not draw yet (dance, music, chess and others) use the shared set with their own name in the sentence, and the nearest look, until they get their own.

## 6. How a founder changes a line

1. Pick in the review page, or tell Claude "use option 2 for Ink Night, Friendly, headline".
2. `npm run check:library` confirms the pick exists and fits.
3. The pick goes into `live.json` and ships with the next preview. Once wave W1 reads releases from the database, it is published there instead.

New wording is added to the files, never typed into the live app. The check refuses lines that are too long for their place, use an unknown placeholder, repeat a headline, promise results ("best", "guaranteed", "certified") or carry a phone number, price or link.

## 7. Adding or replacing a picture

Save it under a new fingerprinted name in up to three widths (about 200, 600, 1200), list it in `media.json` with subject and gender, and add the same row to `library_picture`. No screen changes. A character that does not exist returns "none", and the screen shows the neutral avatar.

## 8. Left for wave W1

Connect the screens; read the newest release in the background and keep the last good one on the phone; copy each coach's existing theme into `coach_look`; move picture lines still written inside screens into the library. The public parent page needs the coach's look without sign-in, so W6 adds it to the published page snapshot, not by opening `coach_look`.

## Technical appendix

| Term | What it is | Why | PM picture |
|---|---|---|---|
| Module with one door | Code others can only use through one entrance | Change the inside without breaking the outside | A shop counter: you ask, staff fetch |
| Release | One numbered set of picks | Switch or undo everything at once | A restaurant's menu for the month |
| Delivery network (CDN) | Copies of files kept in many cities | Short trip to the phone | Local warehouses |
| Fingerprinted name | File name built from its content | Phones can keep it for a year safely | A new edition gets a new ISBN |
| Foreign key | The database accepts only ids from a list | Free text is impossible, even for a faulty app | A form with tick boxes and no blank line |
