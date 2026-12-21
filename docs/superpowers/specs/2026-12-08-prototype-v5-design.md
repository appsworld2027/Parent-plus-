# Prototype v5 design: one file, coach and parent, product-only phone (8 Dec 2026)

Approved approach (founder, 8 Dec 2026): one HTML file covering Coach Plus and Parent Plus. The phone shows only what a real user sees. Persona, lifecycle state, view and the tours (15 coach stages, 11 parent stages, 46 scenarios) live in a panel beside the phone.

## Intent
Fix the source of the app's complexity (gap analysis G-01 to G-25): the v4 prototype was a feature catalogue. v5 is the product as each user meets it at each stage, so Claude Code can build from it without copying demo scaffolding.

## Defaults taken (founder decisions F-1 to F-4, recommended options, reversible)
- F-1 Centre action is **Speak** (voice first); typing is the fallback inside it.
- F-2 Parent app scope for pilot is the **receive path**: Home, Updates, Schedule, Family. Aurora's plans, streaks and Explore tiles are out.
- F-3 Order: prototype v5, then experience docs, then app.
- F-4 One welcome screen; role chosen once at sign-up.

## Structure
- Coach tabs: Today, Schedule, Speak (centre), Children, Money (owner, only once a fee is set). More opens from the profile button: Grow, Teaching, Messages, Team, Account.
- Assistant: Today's classes and Attendance only.
- Parent tabs: Home, Updates, Schedule, Family.
- Lifecycle states (coach): Setting up, First weeks, Running, Growing. They decide what Today promotes; never shown as a label.
- Personas: Meera (home tutor), Arjun (hall coach), Sana (travelling), Dev (owner with assistant); parent Neha.

## Interaction rules
One primary action per screen; standard controls (eye icon in password field, time-range row with duration chips, week strip, segmented controls, swipe-free row taps with action sheets, bottom sheets for confirm); nothing empty or fake; no version labels or demo buttons inside the phone; system font.

## Kept from v4 (real logic)
Roster name splitter with needs-assigning, comparison guard, held-until-connected delivery, attendance with nobody pre-marked, UPI confirm-once, invite and approve.

## Left to the builder
Exact tokens move into the design system doc; screen specs per screen follow the template in the gap analysis.

## Evidence limits
Mobbin references were not available (plan does not include the MCP). Pattern choices are judgement against standard iOS conventions, not cited precedent.
