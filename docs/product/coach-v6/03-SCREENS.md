# Coach Plus V6: screen catalogue

Status: **APPROVED** (founder directive, 23 Dec 2026). Generated from the locked prototype; since V6.4 changed by hand only together with the prototype, last for V6.5 (26 Dec 2026). Every title bar follows 02-DESIGN-SPEC section 11. Every measurement is in [reference/layout.json](reference/layout.json) (phone width 390 points, positions from the top left of the phone).

For each screen: what it is for, how a coach gets there, its text from top to bottom (drawing coach, fictional data), what each control does, the picture to match, and the existing code to start from. "Start from" is a **candidate found by name**; the wave that builds the screen confirms it.

## Onboarding

### V6-SCR-01 · Welcome (`welcome`) · wave W2

Eight slides, 4.5 s each: a coach character, then a real app screen, in turn. One promise each: schedule, classes, attendance, page, feedback, growth, fees.

- **Reached from:** App opened, signed out
- **On screen, top to bottom:** Teach. · We’ll do the rest. · Tell us when you teach. Everything else follows. · Your schedule, · sorted. · Classes, plans and what’s next, on one home screen. · Your week · becomes classes. · Say it, snap it or type it. We build your classes and plan. · Attendance · in one tap. · Mark the class and track every student. · A page parents · trust. · Share one link or QR. Families see your classes and reach you. · One-click · feedback. · Tap, speak or type. Parents hear only what you approve. · Grow with · confidence. · Feedback, ideas and a clear view of your coaching business. · Fees, · tracked. · See who has paid and who is due. Parents pay you directly by UPI. · coach · plus. · Get started · I already have an account · Free for coaches.
- **Controls:** goes to Create account; `login`
- **Match:** [drawing](reference/screens/drawing__welcome.webp) · [phonetics](reference/screens/phonetics__welcome.webp) · [gymnastics](reference/screens/gym__welcome.webp) · [football](reference/screens/football__welcome.webp) · [slide1](reference/screens/drawing__welcome_slide1.webp) · [slide2](reference/screens/drawing__welcome_slide2.webp) · [slide3](reference/screens/drawing__welcome_slide3.webp) · [slide4](reference/screens/drawing__welcome_slide4.webp) · [slide5](reference/screens/drawing__welcome_slide5.webp) · [slide6](reference/screens/drawing__welcome_slide6.webp) · [slide7](reference/screens/drawing__welcome_slide7.webp) · [slide8](reference/screens/drawing__welcome_slide8.webp)
- **Start from:** `src/auth/AuthGate.tsx`

### V6-SCR-02 · Create account (`auth`) · wave W2

E-mail, password with Show/Hide, confirm, or Google. Coach selected; Parent is a separate app.

- **Reached from:** Welcome → Get started
- **On screen, top to bottom:** Sign up as a Coach · Parent · coach · plus. · Create your account · Email · [you@example.com] · Password · [At least 8 characters] · Show · Confirm password · [Type it again] · Create account · or · Sign up with Google · SIMULATED · Already have an account? · Sign in · Prototype: nothing is saved or sent.
- **Controls:** confirms: "Parent sign-up is a separate app"; `reveal`; goes to Your profile; `login`
- **Match:** [drawing](reference/screens/drawing__auth.webp) · [phonetics](reference/screens/phonetics__auth.webp) · [gymnastics](reference/screens/gym__auth.webp) · [football](reference/screens/football__auth.webp)
- **Start from:** `src/auth/AuthGate.tsx`, `src/auth/passwordReveal.ts`, `src/auth/googleAuth.ts`

### V6-SCR-03 · Your profile (`b_profile`) · wave W2

Name, what kids and parents call you, up to 3 subjects (+ Other with search), gender with two illustrated choices.

- **Reached from:** After account; step 1 of 3
- **On screen, top to bottom:** Your profile · Profile · Academy · Classes · Name · What kids and parents call you · (optional) · [e.g. Coach Ananya, Ananya Ma’am] · What do you teach? · (up to 3) · Drawing & Art · Phonetics & Reading · Gymnastics · Football · + Other · Select gender to personalise your profile · Female · Male · Continue
- **Controls:** `exp:drawing`; `exp:phonetics`; `exp:gym`; `exp:football`; `other`; `gender:female`; `gender:male`; goes to Name your academy
- **Match:** [drawing](reference/screens/drawing__b_profile.webp) · [phonetics](reference/screens/phonetics__b_profile.webp) · [gymnastics](reference/screens/gym__b_profile.webp) · [football](reference/screens/football__b_profile.webp)
- **Start from:** `src/onboarding/SetupWizard.tsx`, `src/onboarding/profile.ts`, `src/curriculum/classify.ts`

### V6-SCR-04 · Name your academy (`b_academy`) · wave W2

Prefilled academy name with two suggestions; optional link to another academy by name, code or link.

- **Reached from:** Step 2 of 3
- **On screen, top to bottom:** Name your academy · Profile · Academy · Classes · Shown to parents on invites and fees. · ✕ · Suggestions · Ananya’s Drawing Academy · Ananya’s Drawing Studio · Teach at another academy too? · Optional. · [Name, code, or link] · Paste · Search shows academies that chose to be found. Type at least 3 letters. · Continue
- **Controls:** `acclear`; `acname:Ananya’s Drawing Academy`; `acname:Ananya’s Drawing Studio`; `paste`; goes to Tell us when you teach / Add a class
- **Match:** [drawing](reference/screens/drawing__b_academy.webp) · [phonetics](reference/screens/phonetics__b_academy.webp) · [gymnastics](reference/screens/gym__b_academy.webp) · [football](reference/screens/football__b_academy.webp)
- **Start from:** `src/onboarding/academyNaming.ts`, `src/onboarding/LinkAcademy.tsx`, `src/onboarding/inviteLookup.ts`, `src/onboarding/inviteParser.ts`

### V6-SCR-05 · Tell us when you teach / Add a class (`b_schedule`) · wave W2

Four ways to give the week: Voice, Photo, Text, Manual. In add mode: the manual form only, day preselected, no stepper.

**V6.4.** Voice, Photo and Text show one card with one round button; it opens **the class sheet** (V6-R-50 to 60):

| Step | Voice | Photo | Text |
|---|---|---|---|
| 1 Speak / Snap / Write | "I’m listening", moving bars, timer to 90 seconds, Done speaking, Start again | Live camera with corner marks, Take photo, Choose from my photos; then Take it again, Use this photo | Text box, 2,000 characters; Set up my classes |
| 2 AI reads | "Setting up your classes", three lines that light one after another | same | same |
| 3 You check | "What you said" with Say it again | "Your photo" with Take it again; tap to enlarge | "What you wrote" with Change my words |

Step 3, below: "N classes to check", one row per class with Edit; "We guessed the ..." with That’s right; "Add days", "Add a time"; + Add a class; Save my classes, or "Complete 1 class to continue". Closing asks "Leave without saving these classes?" States: microphone or camera off, offline, could not read, no class found; each with a way to try again and the other ways. The app’s lines that name who hears or reads stand in step 1 (05-DECISIONS sections 20 and 22).

Manual form: the seven days in one row; Time (tap opens the time row: hour, minutes in fives, AM or PM) and Class name, both empty with hints; + Add this class takes the accent colour when all three are filled; the yellow clash message with See my classes on ..., Use 5:00 PM instead and Add anyway; an exact repeat reads Already in your week and cannot be added.

**V6.5.** Manual: "Added so far" is a list that scrolls inside itself when the screen is full; each class has Remove; the class just added is scrolled into view; "Preview my week" moves down as classes are added and then stays in sight.

- **Reached from:** Step 3 of 3; Today → Add a Batch; Classes → + Add a class
- **On screen, top to bottom:** Tell us when you teach · Profile · Academy · Classes · We’ll do the rest. · Classes, plan and page follow from this one step. · 🎙 Voice · 📷 Photo · ⌨ Text · ✋ Manual · Say it the way you’d tell a friend. · 🎙 · Tap to speak · AI sets up your classes. You check them before anything is saved. · I’ll add this later
- **Controls:** `tab:voice`; `tab:photo`; `tab:text`; `tab:manual`; `cap:voice`; `skipsched`
- **Controls in the sheet:** `caprec`; `capshot`; `capretake`; `capread`; `capagain`; `capman`; `capbig`; `caped`; `capday`; `tpo`; `tp`; `capdone`; `caprm`; `capok`; `capadd`; `capsave`; `capclose`; `capquit`; `capstay`. Manual form: `mday`; `tpo`; `tp`; `clashfree`; `sim:manual`; `rmg` on each class added (V6.5)
- **Match:** [drawing](reference/screens/drawing__b_schedule.webp) · [phonetics](reference/screens/phonetics__b_schedule.webp) · [gymnastics](reference/screens/gym__b_schedule.webp) · [football](reference/screens/football__b_schedule.webp) · [manual](reference/screens/drawing__b_schedule_manual.webp) · [photo](reference/screens/drawing__b_schedule_photo.webp) · [text](reference/screens/drawing__b_schedule_text.webp) · [voice](reference/screens/drawing__b_schedule_voice.webp) · [addclass Tue](reference/screens/drawing__addclass_Tue.webp) · [manual, time row open](reference/screens/drawing__b_schedule_manual_time.webp) · [manual, ready to add](reference/screens/drawing__b_schedule_manual_ready.webp) · [manual, same time as another](reference/screens/drawing__b_schedule_manual_clash.webp) · [manual, exact repeat](reference/screens/drawing__b_schedule_manual_repeat.webp)
- **Match, the class sheet:** Voice: [speak](reference/screens/drawing__cap_voice_tell.webp), [AI reads](reference/screens/drawing__cap_voice_read.webp), [check, with a guess](reference/screens/drawing__cap_voice_check.webp), [microphone off](reference/screens/drawing__cap_voice_blocked.webp), [nothing found](reference/screens/drawing__cap_voice_empty.webp), [offline](reference/screens/drawing__cap_voice_offline.webp), [could not read](reference/screens/drawing__cap_voice_error.webp) · Photo: [camera](reference/screens/drawing__cap_photo_live.webp), [photo taken](reference/screens/drawing__cap_photo_shot.webp), [AI reads](reference/screens/drawing__cap_photo_read.webp), [check](reference/screens/drawing__cap_photo_check.webp), [photo enlarged](reference/screens/drawing__cap_photo_enlarged.webp), [camera off](reference/screens/drawing__cap_photo_blocked.webp), [nothing found](reference/screens/drawing__cap_photo_empty.webp) · Text: [empty box](reference/screens/drawing__cap_text_empty.webp), [written](reference/screens/drawing__cap_text_filled.webp), [AI reads](reference/screens/drawing__cap_text_read.webp), [check](reference/screens/drawing__cap_text_check.webp) · Check, any way: [guesses](reference/screens/drawing__cap_check_guess.webp), [a time missing](reference/screens/drawing__cap_check_missing.webp), [edit, time row open](reference/screens/drawing__cap_check_edit.webp), [same time as another](reference/screens/drawing__cap_check_clash.webp), [leave without saving?](reference/screens/drawing__cap_check_leave.webp)
- **Start from:** `src/onboarding/ScanRosterScreen.tsx`, `src/voice/Recorder.tsx`, `src/quickstart/plan.ts`, `src/classes/service.ts`

### V6-SCR-06 · Your week (`b_review`) · wave W2

One row per class: name, days, time, Remove. + Add a class. Confirm my week. **V6.4:** a class at the same time as another shows "Same time as ..." under it. Reached by the manual way, and by the sheet when classes were there already. **V6.5:** the classes scroll inside themselves when the screen is full; + Add a class and Confirm my week stay in sight.

- **Reached from:** After any of the four ways
- **On screen, top to bottom:** Your week · Beginners · Mon · Wed · Fri · 4 PM · Remove · Intermediate · Mon · Wed · Fri · 5 PM · Remove · Advanced · Mon · Wed · Fri · 6 PM · Remove · + Add a class · Confirm my week
- **Controls:** `rmg:0`; `rmg:1`; `rmg:2`; goes to Tell us when you teach / Add a class; `finish:build`
- **Match:** [drawing](reference/screens/drawing__b_review.webp) · [phonetics](reference/screens/phonetics__b_review.webp) · [gymnastics](reference/screens/gym__b_review.webp) · [football](reference/screens/football__b_review.webp) · [two classes at the same time](reference/screens/drawing__b_review_clash.webp)
- **Start from:** `src/quickstart/plan.ts`, `src/classes/service.ts`

### V6-SCR-07 · Building your space (`build`) · wave W2

Four ticks appear in order, parent page first, then the button "Your profile is ready". **V6.4:** Back at the top left returns to the classes; "One moment, (name)." is a small line above the title "Building your coaching space". **V6.5:** the numbers read correctly: "1 class and 1 weekly session", "3 classes and 9 weekly sessions". Classes are counted as rows of Your week, one per name and time.

- **Reached from:** Confirm my week
- **On screen, top to bottom:** One moment, Ananya. · Building your coaching space · ✓ · Drafted your own page for parents · ✓ · Created 3 classes and 9 weekly sessions · ✓ · Prepared your plan for the next class · ✓ · Found a few smart observations for your week · Your profile is ready →
- **Controls:** `editweek`; goes to Your coaching page is ready
- **Match:** [drawing](reference/screens/drawing__build.webp) · [phonetics](reference/screens/phonetics__build.webp) · [gymnastics](reference/screens/gym__build.webp) · [football](reference/screens/football__build.webp)
- **Start from:** `src/quickstart/QuickStart.tsx`

### V6-SCR-08 · Your page is ready (`profprev`) · wave W2

Snapshot of the page parents will see, tabs About / Programme / Batches / FAQ moving every 3 s, QR card and WhatsApp card. **V6.4:** Help at the top right opens a window with a question box and four groups (Profile, WhatsApp, QR code, Set up), answers from the content library only (V6-R-64); the profile card and "Edit with the full library" give way to "Edit my profile look", which opens Make it yours; "Looks good" goes to Today. **V6.5:** new title, with Back, Help and Skip at the top; Back skips the building animation and goes to the step before it; "Skip to Today" under the buttons is gone. The preview fills the free space and scrolls inside itself, so the QR card, the WhatsApp card and both buttons are always in sight. Its tabs turn until the coach touches them. "Enquire now" is no longer drawn on the picture.

- **Reached from:** Building → Your profile is ready
- **On screen, top to bottom:** Your page is ready · How parents will see you · Help · Skip · coachplus.in/coach/ananya-drawing · Drawing & Art · Little strokes, big imagination. · About · Programme · Batches · FAQ · About the programme · A gentle, structured art programme that builds hand skills, colour sense and confidence. · Fine motor skills · Colour sense · Creative thinking · Confidence · 👥 5 – 12 years · Age group · 📍 Indiranagar · Studio · 🗓 3 batches · Weekly · Coach Ananya · Scan QR code · Coach Ananya · Business profile · One tap to enquire. · Edit my profile look · Looks good
- **Controls:** `profback`; `helpgo`; `finish:today` (Skip); `pvtab:0`; `pvtab:1`; `pvtab:2`; `pvtab:3`; goes to Digital visiting card; goes to WhatsApp kit; goes to Make it yours; `finish:today`; in Help: `helpask`; `helptab`; `helpclose`
- **Match:** [drawing](reference/screens/drawing__profprev.webp) · [full length](reference/screens/drawing__profprev__full.webp) · [phonetics](reference/screens/phonetics__profprev.webp) · [gymnastics](reference/screens/gym__profprev.webp) · [football](reference/screens/football__profprev.webp) · [tab1](reference/screens/drawing__profprev_tab1.webp) · [tab2](reference/screens/drawing__profprev_tab2.webp) · [tab3](reference/screens/drawing__profprev_tab3.webp) · [tab4](reference/screens/drawing__profprev_tab4.webp) · [Help](reference/screens/drawing__profprev_help.webp) · [Help, an answer](reference/screens/drawing__profprev_help_answer.webp) · [Help, no answer](reference/screens/drawing__profprev_help_none.webp)
- **Start from:** `src/coachpage/page.ts`, `src/creative/qr.ts`, `src/space/pageDraft.ts`

### V6-SCR-09 · Make it yours (`personalise`) · wave W2

Avatar, theme, palette, tone, font; full library; reset. **V6.4:** title bar with Back, "See each change as you tap", Profile and Skip; a preview card (avatar, greeting, headline, coach picture) that changes with each tap; titled cards: Avatar (one sliding row; the name shows under the chosen one), Theme and colours, Writing style and tone. A tap keeps the scroll position. **V6.5:** Text size is gone (V6-R-72); "Continue to Today" stands in the fixed bar under the screen.

- **Reached from:** Parent-page snapshot → Edit my profile look; Today → Personalize
- **On screen, top to bottom:** Make it yours · See each change as you tap · Profile · Skip · Hi Ananya 👋 · Little strokes. Big imagination. · Avatar · Woman, long hair · Woman, bun · Man, short hair · Man, beard · Neutral, wavy hair · Neutral, beanie · Theme and colours · Studio Peach · Colour and sketching · Sketchbook · Pencil and line work · Ink Night · Ink and calligraphy · Colour palette · Mint · Writing style and tone · Playful · Friendly · Professional · Rounded (default) · Classic serif · Clean sans · Browse the full library · Avatars, themes, palettes, fonts and tones for Drawing · Continue to Today · Reset to the original look
- **Controls:** `toprof`; `finish:today`; `av:f1`; `av:f2`; `av:m1`; `av:m2`; `av:n1`; `av:n2`; `theme:0`; `theme:1`; `theme:2`; `pal:0`; `pal:1`; `pal:2`; `pal:3`; `pal:4`; `tone:playful`; `tone:friendly`; `tone:professional`; `font:rounded`; `font:classic`; `font:clean`; goes to Library; `resettheme`
- **Match:** [drawing](reference/screens/drawing__personalise.webp) · [full length](reference/screens/drawing__personalise__full.webp) · [phonetics](reference/screens/phonetics__personalise.webp) · [gymnastics](reference/screens/gym__personalise.webp) · [football](reference/screens/football__personalise.webp)
- **Start from:** `src/space/PersonaSettings.tsx`, `src/identity/theme.ts`, `src/identity/avatars`

## Onboarding (invited)

### V6-SCR-10 · Your invitation (`a_invite`) · wave W2

Who invited the coach, academy, role; accept.

- **Reached from:** Invite link or code
- **On screen, top to bottom:** Your invitation · From your academy · Invited by · Sunrise Arts Academy · Owner: Meera Rao · Role: Coach · You will join their workspace. You will not get a second workspace. · Accept and verify my number · Not expecting this? Close the page. Nothing is created.
- **Controls:** goes to Verify your number
- **Match:** [drawing](reference/screens/drawing__a_invite.webp) · [phonetics](reference/screens/phonetics__a_invite.webp) · [gymnastics](reference/screens/gym__a_invite.webp) · [football](reference/screens/football__a_invite.webp)
- **Start from:** `src/spaces/CoachInviteScreen.tsx`, `src/spaces/inviteCapture.ts`

### V6-SCR-11 · Verify your number (`a_verify`) · wave W2

Number and code. See decision OD-5.

- **Reached from:** Accept invitation
- **On screen, top to bottom:** Verify your number · Step 1 of 3 · Mobile number · Code · demo code 123456 · Verify
- **Controls:** goes to Your role
- **Match:** [drawing](reference/screens/drawing__a_verify.webp) · [phonetics](reference/screens/phonetics__a_verify.webp) · [gymnastics](reference/screens/gym__a_verify.webp) · [football](reference/screens/football__a_verify.webp)
- **Start from:** `src/onboarding/phone.ts`

### V6-SCR-12 · Your role (`a_role`) · wave W2

Confirms the role the owner gave; ask the owner to change it.

- **Reached from:** Verify
- **On screen, top to bottom:** Your role · Step 2 of 3 · Coach at Sunrise Arts Academy · You teach the batches assigned to you. The owner manages fees and the academy page. · Not right? · Ask the owner to change it · Looks right
- **Controls:** confirms: "Request sent to the owner"; goes to Your profile (invited)
- **Match:** [drawing](reference/screens/drawing__a_role.webp) · [phonetics](reference/screens/phonetics__a_role.webp) · [gymnastics](reference/screens/gym__a_role.webp) · [football](reference/screens/football__a_role.webp)
- **Start from:** `src/staff/roles.ts`, `src/staff/roleService.ts`

### V6-SCR-13 · Your profile (invited) (`a_profile`) · wave W2

Same component as Your profile.

- **Reached from:** Role confirmed
- **On screen, top to bottom:** Your profile · Profile · Academy · Classes · Name · What kids and parents call you · (optional) · [e.g. Coach Ananya, Ananya Ma’am] · What do you teach? · (up to 3) · Drawing & Art · Phonetics & Reading · Gymnastics · Football · + Other · Select gender to personalise your profile · Female · Male · Continue
- **Controls:** `exp:drawing`; `exp:phonetics`; `exp:gym`; `exp:football`; `other`; `gender:female`; `gender:male`; goes to Your classes, set up by your academy
- **Match:** [drawing](reference/screens/drawing__a_profile.webp) · [phonetics](reference/screens/phonetics__a_profile.webp) · [gymnastics](reference/screens/gym__a_profile.webp) · [football](reference/screens/football__a_profile.webp)
- **Start from:** `src/onboarding/SetupWizard.tsx`

### V6-SCR-14 · Your classes, set up by your academy (`a_assigned`) · wave W2

Batches already assigned; no typing.

- **Reached from:** Profile done
- **On screen, top to bottom:** Your classes · Set up by your academy · Ready when you are · 9 sessions a week · 3 classes · Already created. No typing needed. · 🗓 · Beginners · Mon · Wed · Fri · Ages 5–7 · 🗓 · Intermediate · Mon · Wed · Fri · Ages 8–10 · 🗓 · Advanced · Mon · Wed · Fri · Ages 11+ · Set up my space
- **Controls:** `finish:build`
- **Match:** [drawing](reference/screens/drawing__a_assigned.webp) · [phonetics](reference/screens/phonetics__a_assigned.webp) · [gymnastics](reference/screens/gym__a_assigned.webp) · [football](reference/screens/football__a_assigned.webp)
- **Start from:** `src/staff/staffBatches.ts`, `src/spaces/links.ts`

## Today

### V6-SCR-15 · Today (`today`) · wave W3

The one home. Its cards change with the 12 lifecycle stages.

- **Reached from:** Tab; after onboarding
- **On screen, top to bottom:** coach · plus. · 📅 Mon, 21 Dec 2026 · 🔔 · ☰ · Hi 👋 · Ananya · Your classes are ready · ✓ · ✏️ Personalize · View Your Profile · Your week · Record Feedback · Explore Class Activities · Try this today · Next class · in · 2 h 09 m 59 s · Mon, 4 – 5 PM · 6 students · course confirmed · → · Your teaching rhythm · 🔥 4 weeks in a row · 2 of 5 this week · M · T · W · T · F · S · Week 1 of 4 is ready · 4 weeks · Fun themes · Gradual skills · Open → · Explore what’s ready for you · 📊 · Your coaching business at a glance · 🗓 · Smart schedule observations · 🚀 · Business growth simulator · 🪪 · Marketing kit: poster, brochure, card · 💡 · Try this out · 🎯 · Your 4-week roadmap · Add Students · Add a Batch · Schedule · Your class calendar · Ideas · Activities & inspiration · Growth · Expand your classes · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Notifications; opens Menu; opens Make it yours; opens Your coaching page; opens Classes; opens Feedback; opens Ideas; opens Try this today; opens Your plan; opens Course roadmap; opens At a glance; opens Schedule observations; opens Growth simulator; opens Marketing kit; opens Add students; opens Tell us when you teach / Add a class; opens Growth
- **Match:** [drawing](reference/screens/drawing__today.webp) · [full length](reference/screens/drawing__today__full.webp) · [phonetics](reference/screens/phonetics__today.webp) · [gymnastics](reference/screens/gym__today.webp) · [football](reference/screens/football__today.webp) · [state empty](reference/screens/drawing__state_empty.webp) · [state loading](reference/screens/drawing__state_loading.webp) · [state offline](reference/screens/drawing__state_offline.webp) · [state error](reference/screens/drawing__state_error.webp)
- **Start from:** `src/experience/TodayFeed.tsx`, `src/experience/compose.ts`, `src/experience/NextClassCard.tsx`, `src/experience/PersonalHero.tsx`, `src/experience/RoadmapTeaser.tsx`, `src/today/TodayTop.tsx`

## Teach

### V6-SCR-16 · Your plan (`plan`) · wave W4

Theme, timed steps, materials, safety line where the subject needs it.

- **Reached from:** Next-class band; class detail
- **On screen, top to bottom:** Your plan · Mon, 4 – 5 PM · Theme · Shapes to characters · 45 minutes · ages 5–7 · 8′ · Warm-up · One circle, five creations · 15′ · Explore · From shapes to characters · 25′ · Make · Draw your own character · 12′ · Share · Gallery walk and kind words · You’ll need · Paper · Pencils · Crayons or paints · Make it your own · Try this today · One circle, five creations · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Prepare your class; opens Try this today
- **Match:** [drawing](reference/screens/drawing__plan.webp) · [full length](reference/screens/drawing__plan__full.webp) · [phonetics](reference/screens/phonetics__plan.webp) · [gymnastics](reference/screens/gym__plan.webp) · [football](reference/screens/football__plan.webp)
- **Start from:** `src/space/PlanStudio.tsx`, `src/teaching/planner.ts`

### V6-SCR-17 · Prepare your class (`prep`) · wave W4

Write your own plan first; help is offered below, never forced.

- **Reached from:** Plan → Make it your own; class detail
- **On screen, top to bottom:** Prepare your class · Mon · 4:00 – 5:00 PM · Make it your own. · Your plan · [What would you like to teach?] · Save my plan · A little help, if you like · One circle, five creations · A ready-to-review course · Make it fit your teaching style. · The assistant only suggests. You edit, you decide. · 🏠 · 📅 · 👥 · 💬
- **Controls:** `saveplan`; opens Try this today; opens Course roadmap
- **Match:** [drawing](reference/screens/drawing__prep.webp) · [phonetics](reference/screens/phonetics__prep.webp) · [gymnastics](reference/screens/gym__prep.webp) · [football](reference/screens/football__prep.webp)
- **Start from:** `src/space/PlanStudio.tsx`, `src/teaching/sessionPlansService.ts`

### V6-SCR-18 · Try this today (`try`) · wave W4

One 5 to 10 minute activity: steps, why it works, add to next class.

- **Reached from:** Hero tile; Ideas; Plan
- **On screen, top to bottom:** Try this today · 8 minutes · New for your next class · One circle, five creations · A fun warm-up to spark creativity and thinking. · How to run it · 1 · Draw one circle on a page. · 2 · Turn it into five different things in two minutes each. · 3 · Share the favourite one with a friend. · Why it works · Shows children that one simple shape can become anything. · Add to my next class · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Added to Monday’s plan"
- **Match:** [drawing](reference/screens/drawing__try.webp) · [phonetics](reference/screens/phonetics__try.webp) · [gymnastics](reference/screens/gym__try.webp) · [football](reference/screens/football__try.webp)
- **Start from:** `src/space/TryThisScreen.tsx`, `src/teaching/tryThis.ts`

### V6-SCR-19 · Ideas (`ideas`) · wave W4

Today's activity plus three more; tap saves.

- **Reached from:** Hero tile; Ideas door
- **On screen, top to bottom:** Ideas · Activities & inspiration · Try this today · One circle, five creations · A fun warm-up to spark creativity and thinking. · Warm-up in 3 minutes · One circle, five creations · A calm closing ritual · Share one thing you tried today · Rainy-day backup · A quiet version of today’s activity · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Try this today; confirms: "Saved to your ideas"
- **Match:** [drawing](reference/screens/drawing__ideas.webp) · [phonetics](reference/screens/phonetics__ideas.webp) · [gymnastics](reference/screens/gym__ideas.webp) · [football](reference/screens/football__ideas.webp)
- **Start from:** `src/teaching/savedItemsService.ts`, `src/teaching/tryThis.ts`

### V6-SCR-20 · Course roadmap (`roadmap`) · wave W4

Four weeks, style choice, Use this course.

- **Reached from:** Roadmap band; Prepare
- **On screen, top to bottom:** A month of creativity awaits · 4 weeks · Fun themes · Gradual skills · Your 4-week plan · A ready plan you can make your own. · 1 · Week 1 · Shapes and lines · 2 · Week 2 · Colour play · 3 · Week 3 · Characters · 4 · Week 4 · Story scene and showcase · Make it fit your style · Playful · Structured · Exam-focused · ✓ Course confirmed · Playful · 🏠 · 📅 · 👥 · 💬
- **Controls:** `style:Playful`; `style:Structured`; `style:Exam-focused`
- **Match:** [drawing](reference/screens/drawing__roadmap.webp) · [phonetics](reference/screens/phonetics__roadmap.webp) · [gymnastics](reference/screens/gym__roadmap.webp) · [football](reference/screens/football__roadmap.webp)
- **Start from:** `src/space/RoadmapStudio.tsx`, `src/teaching/roadmap.ts`

## Classes

### V6-SCR-21 · Classes (`classes`) · wave W4

Week strip; the day's classes; tap one to select it and see its actions; an empty day offers only + Add a class.

- **Reached from:** Tab; Schedule door; Your week tile
- **On screen, top to bottom:** coach · plus. · 📅 Mon, 21 Dec 2026 · 🔔 · ☰ · Classes · This week · 9 sessions · Mon · 21 · Tue · 22 · Wed · 23 · Thu · 24 · Fri · 25 · Sat · 26 · Sun · 27 · 4 – 5 PM · Beginners · Indiranagar · 6 students · 5 – 6 PM · Intermediate · Indiranagar · 6 students · 6 – 7 PM · Advanced · Indiranagar · 6 students · Tap a class to give feedback, message families, cancel or reschedule. · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Notifications; opens Menu; `day:Mon`; `day:Tue`; `day:Wed`; `day:Thu`; `day:Fri`; `day:Sat`; `day:Sun`; opens Class detail
- **Match:** [drawing](reference/screens/drawing__classes.webp) · [phonetics](reference/screens/phonetics__classes.webp) · [gymnastics](reference/screens/gym__classes.webp) · [football](reference/screens/football__classes.webp) · [Mon](reference/screens/drawing__classes_Mon.webp) · [Mon selected](reference/screens/drawing__classes_Mon_selected.webp) · [Tue](reference/screens/drawing__classes_Tue.webp) · [Tue added](reference/screens/drawing__classes_Tue_added.webp)
- **Start from:** `src/classes/ClassesScreen.tsx`, `src/classes/scheduleView.ts`

### V6-SCR-22 · Class detail (`class`) · wave W4

Plan, Prepare, Attendance, Start class.

- **Reached from:** Classes → tap a class
- **On screen, top to bottom:** Beginners · Mon · 4 – 5 PM · Plan · Shapes to characters · 45 minutes · ready · Prepare · Make it your own · Add your own plan, or take help. · Attendance · 0 of 6 marked · ▶ Start class · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Your plan; opens Prepare your class; opens Attendance; `startclass`
- **Match:** [drawing](reference/screens/drawing__class.webp) · [phonetics](reference/screens/phonetics__class.webp) · [gymnastics](reference/screens/gym__class.webp) · [football](reference/screens/football__class.webp)
- **Start from:** `src/classes/ClassesScreen.tsx`, `src/roster/BatchDetail.tsx`

### V6-SCR-23 · Change a class (`cancel`) · wave W4

The class actions as a screen; asks for a class first if none is selected.

- **Reached from:** Direct link only
- **On screen, top to bottom:** Select a class · Choose which class to change · Pick a specific class on Mon in Classes first. Its actions appear for that class. · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__cancel.webp) · [phonetics](reference/screens/phonetics__cancel.webp) · [gymnastics](reference/screens/gym__cancel.webp) · [football](reference/screens/football__cancel.webp)
- **Start from:** `src/classes/cancel.ts`, `src/classes/ScheduleChangeV4plus.tsx`, `src/classes/makeupFlow.ts`

### V6-SCR-24 · Attendance (`attendance`) · wave W4

One row per child: Present, Absent.

- **Reached from:** Class detail; class in progress
- **On screen, top to bottom:** Attendance · Beginners · A · Aarav · Present · Absent · M · Mira S · Present · Absent · M · Mira K · Present · Absent · K · Kabir · Present · Absent · D · Diya · Present · Absent · R · Rohan · Present · Absent · Done · 🏠 · 📅 · 👥 · 💬
- **Controls:** `att:Aarav:p`; `att:Aarav:a`; `att:Mira S:p`; `att:Mira S:a`; `att:Mira K:p`; `att:Mira K:a`; `att:Kabir:p`; `att:Kabir:a`; `att:Diya:p`; `att:Diya:a`; `att:Rohan:p`; `att:Rohan:a`
- **Match:** [drawing](reference/screens/drawing__attendance.webp) · [phonetics](reference/screens/phonetics__attendance.webp) · [gymnastics](reference/screens/gym__attendance.webp) · [football](reference/screens/football__attendance.webp)
- **Start from:** `src/classes/attendanceRules.ts`, `src/classes/service.ts`

## Students

### V6-SCR-25 · Students (`students`) · wave W5

List with class name or "Not in a class yet"; add.

- **Reached from:** Tab
- **On screen, top to bottom:** coach · plus. · 📅 Mon, 21 Dec 2026 · 🔔 · ☰ · Students · 6 children · A · Aarav · Beginners · M · Mira S · Beginners · M · Mira K · Beginners · K · Kabir · Beginners · D · Diya · Beginners · R · Rohan · Beginners · + Add students · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Notifications; opens Menu; goes to Student; goes to Add students
- **Match:** [drawing](reference/screens/drawing__students.webp) · [full length](reference/screens/drawing__students__full.webp) · [phonetics](reference/screens/phonetics__students.webp) · [gymnastics](reference/screens/gym__students.webp) · [football](reference/screens/football__students.webp)
- **Start from:** `src/roster/RosterScreen.tsx`

### V6-SCR-26 · Add students (`addstudents`) · wave W5

One name per line, paste or photo; duplicates are kept and warned.

- **Reached from:** Today → Add Students; Students
- **On screen, top to bottom:** Add students · Type, paste or import · Aarav
Mira S
Mira K
Kabir
Diya
Rohan · Two children with the same name are both kept. We warn you and never merge. · Add these students · 📷 Import from a photo · SIMULATED · 🏠 · 📅 · 👥 · 💬
- **Controls:** `addkids`; confirms: "Photo import is a Phase 2 build"
- **Match:** [drawing](reference/screens/drawing__addstudents.webp) · [phonetics](reference/screens/phonetics__addstudents.webp) · [gymnastics](reference/screens/gym__addstudents.webp) · [football](reference/screens/football__addstudents.webp)
- **Start from:** `src/roster/RosterScreen.tsx`, `src/onboarding/ScanRosterScreen.tsx`

### V6-SCR-27 · Student (`student`) · wave W5

Progress, parent connection, share feedback.

- **Reached from:** Students → a child
- **On screen, top to bottom:** Aarav · Beginners · Progress · Drew a character from a circle · 3 of 5 skills growing · Parent · Not connected yet · Invite with consent. We never message without you. · Share feedback for Aarav · 🏠 · 📅 · 👥 · 💬
- **Controls:** `fbfor:Aarav`
- **Match:** [drawing](reference/screens/drawing__student.webp) · [phonetics](reference/screens/phonetics__student.webp) · [gymnastics](reference/screens/gym__student.webp) · [football](reference/screens/football__student.webp)
- **Start from:** `src/roster/ProfileCards.tsx`, `src/roster/ParentLinkCard.tsx`, `src/teachingpath/SkillsChecklist.tsx`

## Feedback

### V6-SCR-28 · Feedback (`feedback`) · wave W5

Quick, Voice or Type; whole group or one child; preview.

- **Reached from:** Tab; Record Feedback tile; class ended
- **On screen, top to bottom:** coach · plus. · 📅 Mon, 21 Dec 2026 · 🔔 · ☰ · Feedback · Beginners · today · ⚡ Quick · 🎙 Voice · ⌨ Type · For · Whole group · Aarav · Mira S · Mira K · Kabir · Diya · Rohan · Skills I saw · Colour mixing · Fine motor · Focus · Confidence · Following steps · Confidence · Effort · Growing · Steady · Strong · Effort: Low · Effort: Good · Effort: Great · Topic covered · Milestone (optional) · Next step · Try at home · Preview message · 🏠 · 📅 · 👥 · 💬
- **Controls:** opens Notifications; opens Menu; `fbm:quick`; `fbm:voice`; `fbm:type`; `who:Whole group`; `who:Aarav`; `who:Mira S`; `who:Mira K`; `who:Kabir`; `who:Diya`; `who:Rohan`; `skill:Colour mixing`; `skill:Fine motor`; `skill:Focus`; `skill:Confidence`; `skill:Following steps`; `conf:Growing`; `conf:Steady`; `conf:Strong`; `eff:Low`; `eff:Good`; `eff:Great`; `fbpreview`
- **Match:** [drawing](reference/screens/drawing__feedback.webp) · [full length](reference/screens/drawing__feedback__full.webp) · [phonetics](reference/screens/phonetics__feedback.webp) · [gymnastics](reference/screens/gym__feedback.webp) · [football](reference/screens/football__feedback.webp) · [quick](reference/screens/drawing__feedback_quick.webp) · [type](reference/screens/drawing__feedback_type.webp) · [voice](reference/screens/drawing__feedback_voice.webp)
- **Start from:** `src/observations/FeedbackStudio.tsx`, `src/voice/SpeakScreen.tsx`

### V6-SCR-29 · Review and approve (`review`) · wave W5

The exact draft; approve and send, or edit.

- **Reached from:** Preview message; Notifications
- **On screen, top to bottom:** Review and approve · Nothing is sent yet · Draft · Today the group worked on shapes to characters. Skills we saw: colour mixing. Confidence: steady, effort: good. Next: keep practising. Try at home: Draw one circle and turn it into three things. · Group message. No child is named. Parents must have consented to updates. · Approve and send · Edit · 🏠 · 📅 · 👥 · 💬
- **Controls:** `send`
- **Match:** [drawing](reference/screens/drawing__review.webp) · [phonetics](reference/screens/phonetics__review.webp) · [gymnastics](reference/screens/gym__review.webp) · [football](reference/screens/football__review.webp)
- **Start from:** `src/voice/ReviewDraft.tsx`, `src/contracts/heldUpdate.ts`

### V6-SCR-30 · Sent to parents (`sent`) · wave W5

Celebration once, rhythm card, what the parent sees.

- **Reached from:** Approve and send
- **On screen, top to bottom:** 🎉 · ✨ · ⭐ · 🎈 · 🎉 · ✨ · ⭐ · 🎈 · 🎉 · ✨ · ⭐ · 🎈 · 🎉 · ✨ · ✅ · Sent to parents. · That’s feedback from 1 class this week. · Your teaching rhythm · 🔥 4 weeks in a row · 2 of 5 this week · M · T · W · T · F · S · See what the parent sees · Parent Plus view · Back to Today
- **Controls:** opens Parent Plus: an update; `finish:today`
- **Match:** [drawing](reference/screens/drawing__sent.webp) · [phonetics](reference/screens/phonetics__sent.webp) · [gymnastics](reference/screens/gym__sent.webp) · [football](reference/screens/football__sent.webp)
- **Start from:** `src/ui/ActionFeedback.tsx`

## Identity

### V6-SCR-31 · Library (`library`) · wave W2

Tabs: Avatars, Themes, Colours, Fonts & tone. Fixed sets for the subject taught. **V6.4:** Profile and Skip at the top right; a tap keeps the scroll position.

- **Reached from:** Make it yours → Browse the full library
- **On screen, top to bottom:** Library · Drawing · same set every time · Profile · Skip · Avatars · Themes · Colours · Fonts & tone · Illustrated, generic and never a likeness. Drawing outfit and accessory. · Woman, long hair · Woman, bun · Man, short hair · Man, beard · Neutral, wavy hair · Neutral, beanie · Other subjects get their own outfit and props automatically.
- **Controls:** `toprof`; `finish:today`; `libtab:avatars`; `libtab:themes`; `libtab:palettes`; `libtab:fonts`; `av:f1`; `av:f2`; `av:m1`; `av:m2`; `av:n1`; `av:n2`
- **Match:** [drawing](reference/screens/drawing__library.webp) · [phonetics](reference/screens/phonetics__library.webp) · [gymnastics](reference/screens/gym__library.webp) · [football](reference/screens/football__library.webp) · [avatars](reference/screens/drawing__library_avatars.webp) · [fonts](reference/screens/drawing__library_fonts.webp) · [palettes](reference/screens/drawing__library_palettes.webp) · [themes](reference/screens/drawing__library_themes.webp)
- **Start from:** `src/identity`, `src/space/PersonaSettings.tsx`

### V6-SCR-32 · Marketing kit (`kit`) · wave W6

Six formats of one identity.

- **Reached from:** Rail; menu; Growth
- **On screen, top to bottom:** Marketing kit · Personalise and share your identity · 🌐 · Web page · Your full coaching profile · 🪪 · Digital card · Quick, shareable identity · ▦ · QR code · For venue, flyers, events · 💬 · WhatsApp kit · Profile, group banner · 📄 · Brochure · PDF to pin in a group · 🖼 · Poster · Join our classes · ⤴ Create & share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Your coaching page; goes to Digital visiting card; goes to QR code; goes to WhatsApp kit; goes to Programme brochure; goes to Marketing poster; goes to Create & share
- **Match:** [drawing](reference/screens/drawing__kit.webp) · [phonetics](reference/screens/phonetics__kit.webp) · [gymnastics](reference/screens/gym__kit.webp) · [football](reference/screens/football__kit.webp)
- **Start from:** `src/sharing/SharingStudio.tsx`, `src/creative/AssetStudio.tsx`

### V6-SCR-33 · Digital visiting card (`card`) · wave W6

Character, name, subject, days, times, place, QR.

- **Reached from:** Kit; page snapshot
- **On screen, top to bottom:** Digital visiting card · Share on WhatsApp · Coach Ananya · Drawing & Art · 🗓 Mon · Wed · Fri 🕓 4 PM · 5 PM · 6 PM 📍 Indiranagar, Bengaluru · Scan to enquire · SAMPLE · Share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Create & share
- **Match:** [drawing](reference/screens/drawing__card.webp) · [phonetics](reference/screens/phonetics__card.webp) · [gymnastics](reference/screens/gym__card.webp) · [football](reference/screens/football__card.webp)
- **Start from:** `src/creative/assets.ts`

### V6-SCR-34 · QR code (`qr`) · wave W6

Large code that opens the coach's page.

- **Reached from:** Kit; share
- **On screen, top to bottom:** QR code · For venue, flyers and events · Opens your coaching page · SAMPLE · Share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Create & share
- **Match:** [drawing](reference/screens/drawing__qr.webp) · [phonetics](reference/screens/phonetics__qr.webp) · [gymnastics](reference/screens/gym__qr.webp) · [football](reference/screens/football__qr.webp)
- **Start from:** `src/creative/qr.ts`

### V6-SCR-35 · WhatsApp kit (`wa`) · wave W6

Profile picture and group banner.

- **Reached from:** Kit; page snapshot; share
- **On screen, top to bottom:** WhatsApp kit · Identity look, not marketing · Coach Ananya · Drawing · Profile photo and status · Coach Ananya · Drawing Classes · Group banner · Group · 24 members · Share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Create & share
- **Match:** [drawing](reference/screens/drawing__wa.webp) · [phonetics](reference/screens/phonetics__wa.webp) · [gymnastics](reference/screens/gym__wa.webp) · [football](reference/screens/football__wa.webp)
- **Start from:** `src/creative/assets.ts`, `src/sharing/channels.ts`

### V6-SCR-36 · Programme brochure (`brochure`) · wave W6

What the child gains; at a glance.

- **Reached from:** Kit; share
- **On screen, top to bottom:** Programme brochure · PDF · pin in your WhatsApp group · Drawing Programme · with Coach Ananya · What your child will gain · ✓ Fine motor skills · ✓ Colour sense · ✓ Creative thinking · ✓ Confidence · At a glance · Age: 5 – 12 years · 3 days a week · 60 min sessions · Share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Create & share
- **Match:** [drawing](reference/screens/drawing__brochure.webp) · [phonetics](reference/screens/phonetics__brochure.webp) · [gymnastics](reference/screens/gym__brochure.webp) · [football](reference/screens/football__brochure.webp)
- **Start from:** `src/creative/pdf.ts`

### V6-SCR-37 · Marketing poster (`creative`) · wave W6

Join {Subject} Classes with the character.

- **Reached from:** Kit
- **On screen, top to bottom:** Marketing poster · Shareable creative · Join · Drawing Classes · with Coach Ananya · New batch · admissions open · Facts come from your profile. No exaggerated claims. · Share · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Create & share
- **Match:** [drawing](reference/screens/drawing__creative.webp) · [phonetics](reference/screens/phonetics__creative.webp) · [gymnastics](reference/screens/gym__creative.webp) · [football](reference/screens/football__creative.webp)
- **Start from:** `src/creative/layout.ts`

### V6-SCR-38 · Create & share (`share`) · wave W6

Link, QR, card, WhatsApp, brochure.

- **Reached from:** Every kit screen
- **On screen, top to bottom:** Create & share · Choose the format that works best · 🌐 Web page link · Copy · ▦ QR code · 🪪 Digital card · 💬 WhatsApp share · 📄 Programme brochure · Nothing is posted publicly. You share what you choose. · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Link copied. Only people you share it with see it"; goes to QR code; goes to Digital visiting card; goes to WhatsApp kit; goes to Programme brochure
- **Match:** [drawing](reference/screens/drawing__share.webp) · [phonetics](reference/screens/phonetics__share.webp) · [gymnastics](reference/screens/gym__share.webp) · [football](reference/screens/football__share.webp)
- **Start from:** `src/sharing/actions.ts`

### V6-SCR-39 · Your page (`page`) · wave W6

**V6.5.** The parent's own view of the page (V6-R-68), with one bar under it. Draft: "Happy with it?" and Publish my page. Live: "Your page is live", Unpublish and Share. Publishing opens Page published after the server confirms. The cards "Open as a parent sees it" and "Share it" are gone.

- **Reached from:** View Your Profile; menu; kit
- **On screen, top to bottom:** Your page · This is how parents will see it · coachplus.in/coach/ananya-drawing · Drawing & Art · Little strokes, big imagination. · About · Programme · Batches · FAQ · About the programme · A gentle, structured art programme that builds hand skills, colour sense and confidence. · Fine motor skills · Colour sense · Creative thinking · Confidence · 👥 5 – 12 years · Age group · 📍 Indiranagar · Studio · 🗓 3 batches · Weekly · Interested in Coach Ananya’s classes? · Enquire now · Ask a question · No account needed. Your details go only to the coach. · Happy with it? · Only you can see it until you publish. · Publish my page · 🏠 · 📅 · 👥 · 💬
- **When live:** Live · this is what parents see · … · Your page is live · Anyone with your link can see it. · Unpublish · Share
- **Controls:** `pvtab:0`; `pvtab:1`; `pvtab:2`; `pvtab:3`; `pubtoggle`; goes to Share your page; goes to Parent: express interest; goes to Parent: ask & learn
- **Batches tab:** days and time only. An age group is shown for a class that has one, once the app can hold it (OPEN-1); never the prototype's sample ages (GAP-14).
- **Match:** [drawing](reference/screens/drawing__page.webp) · [phonetics](reference/screens/phonetics__page.webp) · [gymnastics](reference/screens/gym__page.webp) · [football](reference/screens/football__page.webp) · [live](reference/screens/drawing__page_live.webp)
- **Start from:** `src/v6/identity/PageScreen.tsx`, `src/v6/parent/Screens.tsx`, `src/coachpage/editorService.ts`

## Growth

### V6-SCR-40 · Growth (`growth`) · wave W6

Door to numbers, observations, simulator, opportunities, marketing kit.

- **Reached from:** Growth door; menu
- **On screen, top to bottom:** Growth · Expand your classes · Your coaching business at a glance · 39 · Sessions / month · 468 · Hours / year · 3 · Batches · 🗓 Smart schedule observations · Quick insights from your current schedule · 🚀 Business growth simulator · Explore what your batches could look like · 🎯 Business expansion opportunities · Weekend batch · short workshop · trial session · 🪪 Marketing kit · Page, card, QR, WhatsApp, brochure, poster · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to At a glance; goes to Schedule observations; goes to Growth simulator; goes to Expansion opportunities; goes to Marketing kit
- **Match:** [drawing](reference/screens/drawing__growth.webp) · [phonetics](reference/screens/phonetics__growth.webp) · [gymnastics](reference/screens/gym__growth.webp) · [football](reference/screens/football__growth.webp)
- **Start from:** `src/possibilities/GrowthStudio.tsx`

### V6-SCR-41 · At a glance (`glance`) · wave W6

Sessions a month, hours a year, batches, from the real schedule.

- **Reached from:** Growth; rail
- **On screen, top to bottom:** At a glance · Your coaching business · 39 · Sessions / month · 468 · Hours / year · 3 · Batches · ⚡ You’re running a structured, consistent coaching programme. That’s a strong foundation to grow. · Numbers come from your real schedule: sessions a week × 52 weeks ÷ 12 months, one hour each. · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__glance.webp) · [phonetics](reference/screens/phonetics__glance.webp) · [gymnastics](reference/screens/gym__glance.webp) · [football](reference/screens/football__glance.webp)
- **Start from:** `src/insights/glance.ts`, `src/experience/GlanceCard.tsx`

### V6-SCR-42 · Schedule observations (`observe`) · wave W6

Rhythm, back-to-back warning, month variation.

- **Reached from:** Growth; rail
- **On screen, top to bottom:** Schedule observations · From your current schedule · ✓ · 9 sessions a week across 3 days. A great rhythm. · ⏱ · Your batches run back to back. Consider a 5 to 10 minute buffer. · 📅 · Some months will have 36 to 39 sessions. Plan your activities accordingly. · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__observe.webp) · [phonetics](reference/screens/phonetics__observe.webp) · [gymnastics](reference/screens/gym__observe.webp) · [football](reference/screens/football__observe.webp)
- **Start from:** `src/insights/schedule.ts`

### V6-SCR-43 · Growth simulator (`sim`) · wave W6

Two sliders; potential students and illustrative revenue; labelled hypothetical.

- **Reached from:** Growth; rail
- **On screen, top to bottom:** Growth simulator · Explore what your batches could look like · Students per batch: · 12 · Monthly fee: · ₹1,500 · 36 · Potential students · ₹54,000 · Illustrative monthly revenue · A what-if, not a forecast. It uses only the numbers you set. · HYPOTHETICAL · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__sim.webp) · [phonetics](reference/screens/phonetics__sim.webp) · [gymnastics](reference/screens/gym__sim.webp) · [football](reference/screens/football__sim.webp)
- **Start from:** `src/possibilities/Simulator.tsx`, `src/possibilities/simulator.ts`

### V6-SCR-44 · Expansion opportunities (`opps`) · wave W6

Weekend batch, workshop, trial session.

- **Reached from:** Growth
- **On screen, top to bottom:** Expansion opportunities · Small steps that fit your week · 👥 Add a weekend batch · Early slots fill first · 🎓 Run a short skills workshop · 2 to 4 weeks · 🎯 Start a trial session · Let new families try you · Suggestions, never promises. · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Saved. We’ll help you plan it"
- **Match:** [drawing](reference/screens/drawing__opps.webp) · [phonetics](reference/screens/phonetics__opps.webp) · [gymnastics](reference/screens/gym__opps.webp) · [football](reference/screens/football__opps.webp)
- **Start from:** `src/possibilities/opportunities.ts`

## Operate

### V6-SCR-45 · Enquiries (`inbox`) · wave W6

Enquiries with Reply and Invite to connect.

- **Reached from:** Menu; Notifications
- **On screen, top to bottom:** Enquiries · From your page · Priya (parent) · Is there a trial class on Saturday? · Reply · Invite to connect · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Reply drafted. You approve before it’s sent"; confirms: "Invite ready for your approval"
- **Match:** [drawing](reference/screens/drawing__inbox.webp) · [phonetics](reference/screens/phonetics__inbox.webp) · [gymnastics](reference/screens/gym__inbox.webp) · [football](reference/screens/football__inbox.webp)
- **Start from:** `src/visitors/VisitorRequestsCard.tsx`, `src/messages/inbox.ts`

### V6-SCR-46 · Menu (`menu`) · wave W6

Your page, Enquiries, Marketing kit, Growth, Fees, Academy, Settings.

- **Reached from:** Three bars, top right
- **On screen, top to bottom:** Ananya · Independent coach · Ananya · Drawing & Art · 🌐 Your page · 💬 Enquiries · 🪪 Marketing kit · 📈 Growth · ₹ Fees · 🏫 Academy · ⚙️ Settings · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to Your coaching page; goes to Enquiries; goes to Marketing kit; goes to Growth; goes to Fees; goes to Academy; goes to Settings
- **Match:** [drawing](reference/screens/drawing__menu.webp) · [phonetics](reference/screens/phonetics__menu.webp) · [gymnastics](reference/screens/gym__menu.webp) · [football](reference/screens/football__menu.webp)
- **Start from:** `src/menu/MenuViews.tsx`, `src/ui/MenuList.tsx`

### V6-SCR-47 · Fees (`fees`) · wave W6

Paid or due per child; coach confirms UPI payments.

- **Reached from:** Menu
- **On screen, top to bottom:** Fees · This month · Aarav · ₹2,000 · Paid · Paid · Mira S · ₹2,000 · Paid · Paid · Mira K · ₹2,000 · Paid · Paid · Kabir · ₹2,000 · Due · Confirm paid · Diya · ₹2,000 · Due · Confirm paid · Parents pay you directly by UPI link. You confirm. · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Marked paid by you"
- **Match:** [drawing](reference/screens/drawing__fees.webp) · [phonetics](reference/screens/phonetics__fees.webp) · [gymnastics](reference/screens/gym__fees.webp) · [football](reference/screens/football__fees.webp)
- **Start from:** `src/fees/FeeV3.tsx`, `src/fees/upiLink.ts`

### V6-SCR-48 · Academy (`academy`) · wave W6

Members and subjects; invite a coach.

- **Reached from:** Menu
- **On screen, top to bottom:** Academy · Sunrise Arts Academy · Meera Rao · Owner · Ananya · Drawing · Neha · Phonetics · Arjun · Gymnastics · Invite a coach · You can own an academy and also join others. One workspace per role. · 🏠 · 📅 · 👥 · 💬
- **Controls:** confirms: "Invite link created"
- **Match:** [drawing](reference/screens/drawing__academy.webp) · [phonetics](reference/screens/phonetics__academy.webp) · [gymnastics](reference/screens/gym__academy.webp) · [football](reference/screens/football__academy.webp)
- **Start from:** `src/spaces/InviteCoachCard.tsx`, `src/staff/StaffRolesCard.tsx`

### V6-SCR-49 · Settings (`settings`) · wave W6

Language, notifications, support, privacy, sign out.

- **Reached from:** Menu
- **On screen, top to bottom:** Settings · Language: English · Notifications: class reminders · Support: message us · Privacy: parents only see what you approve · Sign out · 🏠 · 📅 · 👥 · 💬
- **Controls:** `signout`
- **Match:** [drawing](reference/screens/drawing__settings.webp) · [phonetics](reference/screens/phonetics__settings.webp) · [gymnastics](reference/screens/gym__settings.webp) · [football](reference/screens/football__settings.webp)
- **Start from:** `src/auth/AccountSettings.tsx`, `src/support/SupportCasesCard.tsx`, `src/auth/SignOutButton.tsx`

### V6-SCR-50 · Notifications (`notif`) · wave W6

Updates to approve, new enquiries, or All caught up.

- **Reached from:** Bell
- **On screen, top to bottom:** Notifications · 🔔 · All caught up · Nothing needs you right now. · Back to Today · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__notif.webp) · [phonetics](reference/screens/phonetics__notif.webp) · [gymnastics](reference/screens/gym__notif.webp) · [football](reference/screens/football__notif.webp)
- **Start from:** `src/messages/inboxToday.tsx`, `src/today/NeedsYou.tsx`

## Parent view

### V6-SCR-51 · Parent Plus: an update (`par_update`) · wave W5

What a parent reads.

- **Reached from:** Sent → Parent Plus view
- **On screen, top to bottom:** Parent Plus · What a parent sees · From Ananya · Drawing & Art · Today in class · Today the group worked on shapes to characters. Skills we saw: colour mixing. Confidence: steady, effort: good. Next: keep practising. Try at home: Draw one circle and turn it into three things. · Reply to your coach · Shared only with you · 🏠 · 📅 · 👥 · 💬
- **Match:** [drawing](reference/screens/drawing__par_update.webp) · [phonetics](reference/screens/phonetics__par_update.webp) · [gymnastics](reference/screens/gym__par_update.webp) · [football](reference/screens/football__par_update.webp)
- **Start from:** `src/parent/ChildFeedbackList.tsx`

### V6-SCR-52 · Parent: coach page (`par_open`) · wave W6

Public page from a link or QR; enquire or ask; no account. **V6.5:** the same page as in setup, with the tabs About, Programme, Batches and FAQ; "Interested in Coach (name)’s classes?" with both buttons stays in sight at the foot of the page. Opened by the coach it has the title "Parent view" and the main menu; **a real parent never sees that bar or the menu** (V6-R-70), and the coach’s look leaves no visit and no enquiry (V6-R-69).

- **Reached from:** Shared link or QR
- **On screen, top to bottom:** (coach only: Parent view · Parents don’t see this bar or the menu) · coachplus.in/coach/ananya-drawing · Drawing & Art · Little strokes, big imagination. · About · Programme · Batches · FAQ · About the programme · A gentle, structured art programme that builds hand skills, colour sense and confidence. · Fine motor skills · Colour sense · Creative thinking · Confidence · 👥 5 – 12 years · Age group · 📍 Indiranagar · Studio · 🗓 3 batches · Weekly · Interested in Coach Ananya’s classes? · Enquire now · Ask a question · No account needed. Your details go only to the coach.
- **Controls:** `pvtab:0`; `pvtab:1`; `pvtab:2`; `pvtab:3`; goes to Parent: express interest; goes to Parent: ask & learn
- **Match:** [drawing](reference/screens/drawing__par_open.webp) · [phonetics](reference/screens/phonetics__par_open.webp) · [gymnastics](reference/screens/gym__par_open.webp) · [football](reference/screens/football__par_open.webp)
- **Start from:** `src/v6/parent/PublicPage.tsx`, `src/v6/parent/Screens.tsx`

### V6-SCR-53 · Parent: ask & learn (`par_faq`) · wave W6

Answers only from the coach's own facts; otherwise sends to the coach. **V6.5:** the coach’s menu stays when the coach looks at it; a parent never sees it (V6-R-70).

- **Reached from:** Coach page → Ask a question
- **On screen, top to bottom:** Ask & learn · Answers come from the coach’s own facts · What are the timings? · Where are the classes? · What are the fees? · What age is it for? · Can we try a class? · Is it safe? · [Type your own question] · Ask · If it can’t answer, it says so and sends you to the coach. It never guesses.
- **Controls:** `ask:What are the timings?`; `ask:Where are the classes?`; `ask:What are the fees?`; `ask:What age is it for?`; `ask:Can we try a class?`; `ask:Is it safe?`; `askfree`
- **Match:** [drawing](reference/screens/drawing__par_faq.webp) · [phonetics](reference/screens/phonetics__par_faq.webp) · [gymnastics](reference/screens/gym__par_faq.webp) · [football](reference/screens/football__par_faq.webp)
- **Start from:** `src/faq/FaqChips.tsx`, `src/faq/match.ts`

### V6-SCR-54 · Parent: express interest (`par_enq`) · wave W6

Name, child's age, message; goes to the coach only. **V6.5:** the coach’s menu stays when the coach looks at it; a parent never sees it (V6-R-70).

- **Reached from:** Coach page → Enquire now
- **On screen, top to bottom:** Express interest · Goes straight to the coach · Your name · Child’s age · Message · Is there a trial class on Saturday? · Send to the coach · The coach sees your details. Nobody else does.
- **Controls:** `enq`
- **Match:** [drawing](reference/screens/drawing__par_enq.webp) · [phonetics](reference/screens/phonetics__par_enq.webp) · [gymnastics](reference/screens/gym__par_enq.webp) · [football](reference/screens/football__par_enq.webp)
- **Start from:** `src/visitors/VisitorForm.tsx`

## Publish and share (V6.5)

### V6-SCR-55 · Page published (`published`) · wave V6.5

A proud moment, shown only after the server confirms (V6-R-66): the coach’s page as a small card with character, name and subject, a green tick, and paper confetti in the theme colours. After 4 seconds it moves on by itself; with a screen reader or reduced motion on, it waits for the tap (Claude’s default). No menu, no Back.

- **Reached from:** Your page → Publish my page, when the page went from draft to live
- **On screen, top to bottom:** Coach Ananya · Drawing & Art · Your page is published · Well done, Coach Ananya. Your classes now have a home that parents can visit. · Share it now
- **Controls:** `pubnext`
- **Match:** [drawing](reference/screens/drawing__published.webp) · [phonetics](reference/screens/phonetics__published.webp) · [gymnastics](reference/screens/gym__published.webp) · [football](reference/screens/football__published.webp)
- **Start from:** `src/v6/identity/PageScreen.tsx`, `src/ui/v6/states.tsx` (confetti of Sent)

### V6-SCR-56 · Share your page (`pubshare`) · wave V6.5

QR card, three previews that are also the buttons, copy link, more ways. The app opens the chosen app and never posts (V6-R-67); what each button does and what happens when it cannot: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md) section 4.2. Back returns to Your page.

- **Reached from:** Page published; Your page → Share, when live
- **On screen, top to bottom:** Share your page · Choose where parents will find you · Scan to open · Show or print it · Open QR code · How your post will look · (three previews with the coach’s own name, subject, look and link) WhatsApp · Instagram · Facebook · Copy page link · coachplus.in/coach/ananya-drawing · Copy · More ways to share · Digital card and brochure · Back to Today · Nothing is posted until you choose. · 🏠 · 📅 · 👥 · 💬
- **Controls:** goes to QR code; Share on WhatsApp; Share on Instagram; Share on Facebook; Copy page link; goes to Create & share; `finish:today`
- **Match:** [drawing](reference/screens/drawing__pubshare.webp) · [phonetics](reference/screens/phonetics__pubshare.webp) · [gymnastics](reference/screens/gym__pubshare.webp) · [football](reference/screens/football__pubshare.webp)
- **Start from:** `src/v6/identity/ShareScreen.tsx`, `src/sharing/channels.ts`, `src/outbound`
