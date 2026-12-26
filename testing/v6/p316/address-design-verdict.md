# P316: page address design, second version (P318), 26 Dec 2026

**PASS to write the SQL, with C1 to C5 built in.** Reviewed: last section of `docs/engineering/DATABASE_CHANGES.md` at `7cf510ee14779f80c05e1be9093fd761d3806b44`. This is a verdict on the design, not on SQL; the file is reviewed by blob id. Ruling R (option A or B) is P314's; I recommend A.

F1, F2 (as A), F3, F6 and F7 of `906-verdict.md` are answered. Read against the files: 8 of the 11 fingerprints computed again and equal (`page_token_for_ref` is also in its own file's check). The two others were not checked.

| # | Sev. | What | Correction |
|---|---|---|---|
| C1 | S2 | Nothing says who sets `automatic`. The snapshot trigger enters the address and cannot know | `give_page_address` enters it itself, with `automatic = true`, in the same step as `coach_pages.slug`. The trigger only adds a missing one, with `false`. A record's `automatic` never turns true later. Addresses entered by the migration are `false` |
| C2 | S2 | "Subject: the id of the first subject, never typed text" is not guaranteed: `save_coach_profile` stores any word of `a-z` and `_` up to 40 letters, so a direct call can put a name or a rude word into a public address | Use it only when it is in the fixed list of course codes (202612233010) or of the library; otherwise, and for `general`, `classes` |
| C3 | S3 | The retry covers writing `coach_pages` only. A draft address from before the migration that another coach holds in the snapshot still gives a raw 23505 at the snapshot (probe 1 of #906) | In publish and in `ensure_page_address`, "may not be shown" includes "held by somebody else in the snapshots or in the record". Test this starting state |
| C4 | S3 | What happens when `-2` to `-99` are all used is not said. Addresses are never given back, so a common name can get there | Go on to `coach-(subject)-` and four consonants, as when the plain one is refused |
| C5 | S3 | After `ensure_page_address` the old notice "taken off your page: address" would stay | It removes the `slug` row of `coach_page_removals`, and locks `coach_pages` first, as publish does |

Answers to P318's questions
- `unpublish_coach_page` unchanged: right. It keeps the address already.
- Write, catch, ask again, volatile: right. The record's primary key is a third place that can refuse; the same step must catch it.
- The name parents read, without titles: right. It shows nothing new, because `v6_page_extra` already gives it to visitors.
- The three readers need no change under A: right, all read the snapshot. The key `address_automatic` must speak of the **published** address, and P320 must use it in `linkOf` and `safePageUrl`, or the code and the page disagree.
- `ensure_page_address` may use an address the coach typed: accepted. It is the only draft value that goes out.
- Trigger functions: SECURITY DEFINER, empty `search_path`, revoked from everyone. `service_role` has no right on the table and may still write snapshots.
- "No name is stored a second time": say "not in readable form". A hash of first name and subject can be guessed by trying; with no rights on the table that is acceptable.

NOT RUN: no SQL exists. Not reviewed: `212df483e` (link picture); I wait for P314's exact commit.
