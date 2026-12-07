> Copy of the coach pain-point analysis (29 Nov 2026). Research input, not requirements. Written before the code check: parts of these ideas already exist. Interview and hand-test steps in it are optional and do not block building (founder, 29 Nov).

# Coach Plus: What Small Coaches Really Need

·

## The answer: what we have been missing

These coaches mostly do not need software to run a business. They need help showing parents the value of teaching that lives only in their head, without taking time from class or family.

The promise I recommend: "Teach your way. We make it visible. About a minute a class." The minute is a design target, not a tested result.

Our requirements are strong on running a class: roster, schedule, attendance, fees, safe sharing. We have been missing five things:

- Their method on record. A simple learning path drawn out of their instinct, not a curriculum they must write.
- An answer for parents. What we work on, roughly when, and what has been seen so far.
- Progress without paperwork. A few taps in class that add up to a monthly child note.
- A shop window they own. One page they can drop into WhatsApp, showing real open seats.
- One working week. Home, rented venues and other academies seen together, without mixing their data.

No coach has been interviewed yet. This analysis rests on your 12 observations, the requirements, limited web research and my own reasoning.

## Who this coach is, and the real limits

This is not one user. It is three, and one person can be more than one.

| Coach | Typical day | What makes it hard |
|---|---|---|
| Home coach | Small batches at home, fitted around family | Little time, few seats, known to a few neighbours, home is also the workplace |
| Venue coach | Rents a society hall, club or studio | Slot and permission can change, rent is due even if seats are empty |
| Travelling coach | Teaches at several academies, perhaps with own batches too | Clashing timings; some children are "theirs", some belong to the academy |

Five limits should shape every screen:

- No spare time. Anything typed after class competes with the next batch or with home.
- Seats are capped. Growth means full, stable, well-timed batches, not endless enquiries.
- WhatsApp is the office. Parents are there already. A coach cannot force them into a new app.
- Knowledge is tacit. They know what a child is ready for, but have never had to put it in words.
- Style is the product. A standard syllabus would erase what makes one teacher different.

The subject also changes what counts as proof of learning.

| Class type | Evidence that feels natural | Parent usually wonders |
|---|---|---|
| Arts | A finished work, a short performance | Is my child expressing and improving, or only copying? |
| Physical and sport | A skill tried, done with help, done alone | Is it safe, and is my child getting stronger and more confident? |
| Early academics | A concept used in a task | Does this help with school without adding pressure? |

## Deep pain points, and what the coach really wants

The surface complaint is usually admin. Underneath are worries about respect, income and time. These are inferences from your observations, to be tested.

| Surface pain | Deeper worry | What they would say they want | Your points |
|---|---|---|---|
| Only a few society families know me | My income depends on who happens to talk about me | "Let the right parents nearby find me and trust me" | 3, 4, 5 |
| I have no formal profile | I look like a pastime beside a branded academy | "Make me look as serious as I am" | 4, 5, 11 |
| Parents ask what the child will learn | I know it, but I cannot say it, and I may sound unsure | "Put my way of teaching into clear words" | 7, 8, 11 |
| Parents ask about progress | If they see no change, they quietly stop | "Help parents notice the small wins I notice" | 11, 12 |
| No time for notes or reports | I feel guilty, or judged as careless | "Do the writing. I will check it in seconds" | 1, 12 |
| WhatsApp group is noisy | I answer the same things all day, with no off switch | "Answer routine questions once, and protect my evenings" | 3 |
| Seats are limited | One empty or unpaid seat matters a lot | "Keep my batches full without over-promising" | 6 |
| I teach in several places | One clash or late message damages my name | "Show me my whole week" | 2, 10 |
| Others use fixed syllabi | Software may flatten my style or compare me | "Fit around how I teach" | 8, 9 |

Three further pains are likely but go beyond your list:

- Awkward money talks. Reminding a neighbour about fees can strain a relationship.
- Irregular children. Exams, festivals and holidays break attendance, then parents ask about progress or make-ups.
- Safety and privacy. A coach with young children at home needs emergency and pick-up details. They may not want their flat number or personal phone widely shared.

### The jobs they are hiring the app to do

In order of how much I expect them to care:

- Keep my current families. Parents see value, so they stay.
- Fill the few seats I have, with children who suit the batch.
- Make me look credible without forms and certificates as the only proof.
- Take chores away: repeat questions, changes, fee follow-ups.
- Leave my teaching alone.

The order is my hypothesis. A new coach may well put finding students first, so the interviews must rank these.

## What our requirements cover and miss

The biggest gap is in scope. The proposed solo-coach pilot has 30 features covering login, roster, classes, attendance, feedback and parent sharing. It leaves out the public listing, trials, fees, and the skills and milestones feature (8.1-F2).

I also searched the main requirements text for whole words. It has no mention of curriculum, lesson, waitlist, referral, emergency, pick-up, camp or language. The separate Login tab was not part of this count. A missing word is a strong hint, not proof of a missing idea.

| Need | In requirements today | Gap |
|---|---|---|
| Their method on record | 8.1-F2 names skills, milestones and templates; the list is open (D-19) | Large: no way to draw out a coach's own method |
| What a child learns, by when | Nothing found | Missing |
| Progress with little effort | Feedback write, draft, record and revise (8.1-F1); a 7-day feedback queue (4.2-F1) | Large: no tap capture, rotation or monthly roll-up. The queue may feel like nagging |
| Shop window | Profile, verification, listing and publish (1.2, 1.3); scope open (D-03) | Large: form-heavy, with no WhatsApp page, referral or waitlist |
| WhatsApp as the office | One-recipient hand-off (8.2-F3); announcements and chat (C9) | Large: no group-safe recap or reusable parent info sheet |
| Small capacity | Batch capacity; trial acceptance holds a seat (6.2-F1) | Medium: no waitlist or seat view across batches |
| Home and rented venues | Room and venue fields | Medium: no venue slot, rent or approval note; no address privacy rule found |
| Several academies | Switch academy, each screen shows one only (2.1-F1) | Large: no private combined week to catch clashes |
| Arts, sport, academics | General skills list | Large: no evidence type that fits each |
| Fees as small coaches charge | Fee plan with cadence; monthly invoices; manual receipts (C10) | Medium: class packs, camps and short courses are not spelled out |
| Child safety in class | Safety cases and media consent | Large: no emergency contact, health note or authorised pick-up found |

What we should keep: nobody pre-marked, nothing published without the coach, no milestone without coach input, per-child consent, and never calling a WhatsApp hand-off "sent". These protect trust and every idea below respects them.

## What to add, and how it would work

(diagram: see the online document)

One chain connects most of it: the coach describes their method once, taps a little in class, and the app turns that into things parents can see. All of it is proposed, not built.

### 1. My Teaching Path: capture the instinct

Do not ask for a curriculum. Ask the coach to talk, for a target of five minutes, about real teaching:

- What do you do with a new child in the first month?
- What tells you a child is ready for the next thing?
- What do your children usually enjoy or find hard?
- What would a parent see after three months of regular classes?

AI drafts three or four stages, each with a few activities and "signs I look for", in the coach's own words. The coach edits by tapping and approves. Nothing is official until then. A coach who cannot start from a blank page can begin from a sample for dance, karate or phonics, then cut and change it.

Stages have names, not ranks. Children can move at different speeds. For ages 3 to 7, the national foundational framework (ages 3 to 8) can be an optional reference. It must not label a coach's path as compliant.

### 2. "By when": promise the teaching, not the child

The coach can safely say what the class will work on. They cannot promise what one child will achieve by a date.

| Parent sees | Example |
|---|---|
| What we work on | "In the first 3 months we practise basic steps and keeping a beat" |
| What you may notice | "Many children start joining a short sequence. Each child differs" |
| What has been seen | "On 12 March your child kept the beat with help" |

The first two come from the approved path. The third comes only from something the coach marked.

### 3. The one-minute class

- Mark attendance.
- Tap what the class worked on, picked from the path.
- The app suggests two or three children to notice. For each, tap tried, with help or on own, with an optional short voice note or photo, subject to consent.
- Check the drafts, then share or save.

Rotation replaces writing about everyone. With 8 children and 3 per class, each child comes up about once in every 3 classes they attend. The coach can skip, or add any child at any time. A class topic never counts as a child's achievement, and absent children get none.

### 4. The monthly child card

The app assembles attendance, class topics and the coach's dated observations into a short card, plus one optional home idea. The coach approves, in a target of under a minute per child. With little evidence, the card says so rather than filling the space. Arts cards can show works, sport cards skills and safety notes, academic cards concepts used. Nothing compares one child with another.

### 5. A WhatsApp share kit

| Share | Where it goes | Rule |
|---|---|---|
| Class recap | Batch group | No child names or photos by default |
| Child note or card | That family only | Coach sends one at a time |
| Change notice: cancel, holiday, new time | Batch group | Created from the saved change |
| Class info sheet: time, fee, what to bring, make-up rule | Link or image | Update once, reshare |

Everything must be useful when no parent installs the Parent app. The app never reads the group and never posts on its own.

### 6. My Class Page: a shop window the coach owns

A single page made from the profile and the teaching path: who I teach, my style, a sample class, general area, open seats, trial request. The coach shares the link or a QR poster. A parent can forward it to a neighbour, which supports the word of mouth they already rely on. Full batches show a waitlist. The coach can switch the page off. The exact address appears only after the coach accepts a trial.

Show facts, labelled by source: "stated by coach" or "checked". Teaching since a stated year and consented parent notes can help later. A public marketplace and star ratings are a separate, later decision.

### 7. My Week: one view across places

A private calendar of the coach's own time across home, venues and academies. It reads time and place only from each membership, shows clashes and travel gaps, and accepts manually added slots. It shows no rosters or fees from another academy. This changes the one-academy rule in 2.1-F1, so it needs your approval and privacy tests. An academy's students must never appear on the coach's own page or contact lists.

### 8. Small additions that remove real friction

- Waitlist and seats: offer a free seat to one waiting family at a time.
- Coach unwell: one action cancels today's classes and prepares the notices.
- Flexible fees: monthly, class pack, term or camp, with a polite reminder the coach sends. Records only, no payment processing.
- Safety card: emergency contact, allergy or health note, authorised pick-up. Consented, restricted, and quick to open in class.
- Venue note: slot, rent, approval status and end date.
- Quiet drop-off flag: repeated absence prompts a private, kind check-in. The app does not predict who will leave.
- Quick start: one class and a few names, or a reviewed photo of a register (3.2-F3). First useful output in a target of ten minutes.
- Speak in your own language: Hindi or mixed speech in, with the coach reviewing the text. Accuracy needs testing.

## Priority, what not to build, and how to test

Test the value chain first, then build. Adding all of this to the pilot without cutting scope would make it much larger. I have not estimated the effort.

| Order | What | Why this order |
|---|---|---|
| First | Quick start, Teaching Path, one-minute class, class recap and child note | Tests the core promise using the pilot's attendance and sharing base |
| First | Safety card | Needed before real children join a pilot |
| Next | Monthly child card, class info sheet, simple Class Page with seats | Needs a few weeks of real notes, then helps retention and word of mouth |
| Next | Change notices, coach-unwell action, flexible fee records and reminders | Takes away chores |
| Later | My Week, waitlist, venue notes | Matters most to the venue and travelling segments |
| Later, after proof | Society or area directory | A directory with few coaches or families is of little use |

### What not to build

- A mandatory curriculum, lesson planner or content library.
- Child scores, ranks, age targets or any diagnosis.
- Long reports, or a daily nag to write feedback.
- Reading WhatsApp chats, or automatic posting into groups.
- Paid leads or commission. Coaches stay uncharged unless you reconsider. Some reviewers of UrbanPro on Trustpilot complain about paid contact coins and poor leads. The same page shows a 4.4 rating, with 75% five-star, so this is not the whole picture.
- Society management. NoBrokerHood says societies can manage classes in their amenities (seen in a search summary).

Rules on teaching from a flat can differ between societies and places; public legal Q&A threads show disagreement (search summary only). The app should not state what is allowed.

### Test before building

- Interview 12 coaches: at least 3 home, 3 venue and 3 travelling, covering arts, sport and academics. Ask about last week, not opinions on features. Ask them to rank the five jobs.
- Run it by hand with 5 of them for 4 weeks. Record one talk, draft the path, collect taps on a simple form, and prepare recaps and cards for the coach to send. Use made-up children in any demo. For real children, first agree consent and data handling, and collect the minimum.
- Decide with these proposed pass marks:

| Question | Proposed pass mark |
|---|---|
| Does the path sound like the coach? | 4 of 5 approve it after under 15 minutes of edits |
| Is capture light enough? | Typical extra time is 60 seconds a class or less in week 4 |
| Will they keep going? | 4 of 5 still capture in at least 3 of every 4 classes in week 4 |
| Do parents value it? | Parents react or ask a follow-up, and at least 3 coaches want it to continue |
| Is the page worth sharing? | At least 3 coaches share a draft page of their own accord |

Five coaches give direction, not statistical proof.

## Decisions for you

On 29 November you asked for a prototype that includes these recommendations. I have not treated that as approval to change the requirements or the pilot.

| Decision | Options | My recommendation |
|---|---|---|
| 1. Core promise | Run my class business; or make my teaching visible | Make my teaching visible. Admin tools support it |
| 2. "By when" | Child milestones with dates; or a teaching plan with time windows plus dated observations | Teaching plan plus observations |
| 3. Discovery (D-03) | No listing; coach-shared page; public marketplace | Coach-shared page first. Directory later |
| 4. Next step | Build into the pilot now; or run the 4-week hand test first | Hand test first, then reshape the pilot (D-30) |

If you agree with 1 and 2, the next piece of work is the interview guide, three sample teaching paths and the manual test kit. My Week also needs your approval later, because it changes the one-academy rule.

## Technical appendix, evidence and sources

The flow is: coach voice or taps → app → API (the app's door to the server) → AI draft → coach approval → database → parent card or WhatsApp share.

| Concept | What it is and why | Where it fits | PM mental model and example |
|---|---|---|---|
| Knowledge elicitation | Guided questions that put unwritten know-how into words | Teaching Path setup | A good interviewer. "What tells you she is ready?" |
| Human-in-the-loop | AI drafts, a person approves, so errors are not published unseen | Paths, notes, cards | An assistant who never sends without sign-off |
| Provenance | A record of where each statement came from | Child cards and Class Page | A receipt: coach marked this on this date |
| Versioning | Old copies are kept when a path changes, so past notes keep their meaning | Teaching Path | Editions of a book |
| Rotation rule | Plain logic suggesting who has gone longest unnoticed. It needs no AI | One-minute class | A fair turn list |
| Privacy projection | A view that exposes only the allowed fields | My Week | A calendar showing "busy, 5 to 6" without the guest list |

A simple data model is Path → Stage → Sign to look for. A class records topics covered. An observation links one child, one sign, a support level, a date and the path version.

### How far to trust this

- Your insight: the 12 points. Not yet checked with coaches.
- Checked in documents: the requirements gaps, by reading key modules and a word count.
- Web: limited. The Trustpilot page and the government release were opened. NoBrokerHood and the legal threads come from search summaries. I found no solid research on this exact coach segment in these searches.
- My reasoning: deeper worries, job ranking, new features, targets and pass marks. All are hypotheses.

Children's data and any health note need legal review before real use.

### Sources

- Coach Plus App: Detailed Requirements
- Ministry of Education release on the Foundational Stage framework
- UrbanPro reviews on Trustpilot
- YourStory brand article on NoBrokerHood
- LawyersClubIndia thread on tuition in a housing society
