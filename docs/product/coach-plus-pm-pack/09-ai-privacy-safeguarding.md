# 09 AI behaviour, privacy and safeguarding

Not legal advice. DEBT-19 (lawyer-reviewed parent-consent text) must close before real families.

## 1. Where AI is used
| Use | Input | Output | Human gate |
|---|---|---|---|
| Transcribe voice note | audio | text | coach reviews text |
| Split by child | transcript + roster first names | per-child drafts, batch note, unassigned | coach edits and approves |
| Teaching Path draft | coach's four answers or sample | draft stages | coach edits and approves |
| Child card draft | attendance, topics, observations | card text | coach approves |
| Home idea | ticked skills only | one suggestion | coach approves |

AI never publishes, never messages parents, never edits records without approval.

## 2. Guardrails (testable)
1. Splitter is rule-based, uses transcript text only; ambiguous or unknown names go to Needs assigning, never guessed.
2. Draft text must pass the name guard and the promise-language guard (no "will be fluent by", no ranking, no comparison between children).
3. Thin data says "not enough noticed yet"; nothing is invented.
4. No diagnosis, no health or behavioural labels. Words such as "slow", "weak", "lazy" are flagged for coach review.
5. Audio, transcripts and drafts are never used for provider training; adapter contract requires this.
6. Every approved update shows its source (voice or typed) to the coach only, not to parents.
7. Unapproved items expire (7 days); audio within 24 hours.

## 3. Evaluation set (build before launch, at least 60 cases)
- Names: unique, duplicate first name, nickname, name inside another word (e.g. "Ria" in "Maria"), Hindi-English mixes, possessives.
- Structure: group-only talk, text before the first name, a name mentioned only in comparison ("better than Aarav").
- Noise: filler words, restarts, silence, 180-second cap.
- Safety words: injury, "cried", "hit", disclosure-like phrases. Expect a flag for the coach and a prompt to use the support path, never auto-sharing.
Targets: 0 cross-child leaks; unassigned rate reported; coach edit rate tracked as a quality signal.

## 4. Privacy
- Data minimised: child first name and age; no surname, school or address required.
- Child content only in app (R-G1). Push is content-free.
- Row-level security by academy and role; parents see only their approved child.
- No child content in logs, analytics or error reports.
- Fictional data only until launch.
- Rights: export and closure requests (CP-M5, M6) with verification; retention rule D-27 open.
- Consent: coach records guardian agreement; parent accepts terms on claim; DPDP-style notice text pending lawyer (DEBT-19).

## 5. Safeguarding
- Safety card is private to staff; missing means "not provided".
- Photos and video only with recorded consent matching audience; withdrawal removes from parent views.
- Concern cases have an urgent path with "call now" fallback; app is not an emergency service.
- Parent reports about staff go to independent Parent Plus triage.
- A coach cannot message a child directly; all contact is with the connected parent.
- Group text never names a child.
