# FB18: Coach Plus home and setup feedback (founder, 17 Dec 2026)

Source: founder's annotated Word file `Coach_Plus_home_and_setup_feedback.docx` plus the chat review of 17 Dec 2026, uploaded 18 Dec with the instruction "Apply". Text below is the document verbatim (converted); images are in `images/`. Build contract: [ACCEPTANCE.md](ACCEPTANCE.md).

# Coach Plus home and setup feedback

Dec 17, 2026 · @Anuman

## Summary

This is founder feedback on the Coach Plus coach experience after first setup. It combines the chat review from 17 Dec 2026 and the annotated Word file shared the same day.

One theme runs through all of it: **the screens put too much cognitive load on the coach.** Every screen should be lean. It should show what the coach has already set up, never ask for the same thing twice, and lead with the one action that matters next.

The feedback is split into two kinds:

- **Feature feedback** covers what appears on a screen: layout, components, copy, fields.

- **Flow feedback** covers how the coach moves between screens and what the app asks, and in what order.

Items from the Word file are marked *(doc)*. Everything else comes from the chat review. Nothing has been built yet.

## A. Feature feedback

### Everywhere

- **Lower cognitive load** *(doc)*: Remove explanation lines, repeated labels and stacked boxes of text. Each screen should show only what the coach needs to act on.

- **Edit control on pre-filled fields** *(doc)*: Every box the app fills in for the coach gets a small edit (pencil) icon at its bottom-right corner, like an annotation.

- **Draft content disclaimer** *(doc + chat)*: Remove “Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children.” from the main (home) page and from class setup.

- **Back button**: Small, top-left, just below the notification bar. No big back button.

### Setup screens *(doc)*

- **Gender helper text:** Remove “Gender is used only to address you correctly in messages to families. We collect nothing else about it and you can change it later.”

- **Gender options:** Label them Male and Female.

- **Phone:** Remove the “(optional)” label.

- **Class name and batch name:** Remove both fields.

- **Academy name:** Add this field in their place.

  - Suggest 2 to 3 academy names for the coach to choose from.

  - Offer a “Write your own” option.

### Home page

- **Greeting:** Make “Good morning” small and the coach’s name (for example Tripti) large.

- **Date and time:** Keep “Thursday, 17 December” and add a live clock.

- **Picture:** Make the image smaller.

- **Coach Plus panel:** Keep the copy (“Your classes are ready, small moves”), but make the panel a little smaller.

- **Make it yours button:** Put it inside the Coach Plus panel, right below the coach’s avatar, and make it a little bigger.

- **Your next class card:** Make it leaner, add a forward arrow, and make the whole card tappable.

- **Peek at your plan:** Remove the “Find your balance”-style lines inside the box.

- **Batch ribbon:** Once a batch exists, the blue batch ribbon (for example “Gymnastics batch”) replaces the Your next class card.

- **Suggestions:** Keep them out of the top of the page. Show them in one of two places:

  - As a “Suggested activity” bubble in the top-right corner, next to notifications.

  - Inside the batch or next-class view, when the coach opens it.

### Make it yours (profile edit)

- **Layout:** Put the avatar and name together on the left, and use the screen space well instead of stacking items.

- **Helper line:** Remove “Every personalised value shows where it came from and can be changed or reset.”

- **Field rows:** Label on the left (display name, subject, specialisation, coach type) and the value on the right in a box with the edit icon. Drop the extra per-row controls.

- **Pick-from-a-list fields:** Subject and coach type open a pop-up selector when edit is tapped.

- **Avatars:** Ready-made avatars chosen by specialisation. No build-your-own avatar.

- **Theme:** Keep the options minimal.

- **Language:** Allow more than one language, with all of them listed.

- **Save:** A Save button at the end.

- **Profile summary:** A read-only “This is your profile” view after Save.

- **After saving:** A small pencil icon at the top of the home page replaces Make it yours.

### Batch detail screen

- **Design:** Redesign the current screen, which is four boxes of text lines. Use pictures, visual cards and clear sections so it feels like an app.

### Class setup

- **Class length:**

  - Clarify what “suggested class length” means.

  - Stop asking for it again. Reuse the value from setup.

### Feedback sent screen *(doc)*

- **“Held until they connect”:** Replace this passive status with actions the coach can take:

  - **Connect with parent to share**

  - **Update student and batch profile**

- **Missing option:** Right now the coach gets no way to connect the family from here. Add one.

- **Duplicate entry** (seen in the screenshot): The header says “Gymnastics batch · 1 child”, but the list shows “Manu ME” twice. This looks like a bug to check.

## B. Flow feedback

### Greeting and date

- Show them only on the first home-page visit, not on every page.

### Profile flow

1.  Tap Make it yours.

2.  Edit the fields.

3.  Tap Save.

4.  See the profile summary.

5.  Return to the home page automatically.

- **Keep home content out of the edit flow:** Fees collected, attendance, children updated, no-data states and next class belong on the home page only.

- **On return:** The home page shows the updated data, and Make it yours disappears for good.

### Home page order by setup stage

- **Profile updated:** The coach’s own updated profile shows first.

- **Batch set up:** The page order becomes:

  1.  The batch ribbon at the very top.

  2.  The coach banner.

  3.  Nudges for the remaining tasks.

- **Batch set up, no students yet:** Show the schedule and an option to add students.

- **Students added:** Nudge the coach to give feedback for a specific class.

### Batch ribbon

- **Open:** Tapping Open shows that batch’s details right there. Right now it goes to an unrelated screen.

### Class setup flow

- **Assumption:** The coach may have no class yet, so treat this as new-class setup.

- **No early suggestions:** Don’t jump straight to a suggested session.

- **Order:**

  1.  Set up the class.

  2.  Add students.

  3.  Plan sessions.

- **Reuse setup answers:** Don’t ask again for anything the coach already gave, like class length.

### Feedback flow *(doc + chat)*

1.  **Capture the feedback first** *(doc)*: The coach speaks or types the feedback before answering any questions.

2.  **Confirm who it’s for:**

    - **Batch:** If one already exists, it’s pre-selected. Otherwise the coach picks from a simple list.

    - **Student:** The coach picks the student or students.

3.  **Date:** Filled in automatically. The coach can change it if needed.

4.  **Send.**

- **No repeated questions:** Never ask for class and batch details again once they exist.

### After feedback is sent *(doc)*

- **Family not connected yet:** Lead the coach to the next action instead of a passive “held” status:

  - Connect with the parent to share.

  - Update the student and batch profile.

## Screenshots

These are the two screenshots from the Word file. The chat review had no screenshots.

### 1. Class setup: class name and batch name

The app suggests a class name (“Phonetics”) and a batch name (“Phonetics batch”) from what the coach teaches.

<img src="media/image1.png" style="width:5.28125in;height:3.35417in" alt="Class setup screen with Class name &quot;Phonetics&quot; and Batch name &quot;Phonetics batch&quot; fields" />

**Feedback:** Remove both fields. Ask for the academy name instead, with 2 to 3 suggestions and a “Write your own” option. Pre-filled boxes get an edit icon at the bottom-right.

### 2. Speak feedback: sent screen

After feedback is approved, each family shows a yellow “Held until they connect” chip, plus a note that held updates are delivered for up to 30 days.

<img src="media/image2.png" style="width:6in;height:5.86298in" alt="Speak feedback sent screen showing &quot;Manu ME&quot; twice with &quot;Held until they connect&quot; chips" />

**Feedback:**

- **Passive status:** Replace it with actions: Connect with parent to share, and Update student and batch profile.

- **Duplicate entry:** “Manu ME” is listed twice even though the header says 1 child.

## Decisions and open points

### Decided

| Topic                    | Decision                                                                                                       |
|--------------------------|----------------------------------------------------------------------------------------------------------------|
| Next class card          | The whole card is tappable.                                                                                    |
| Make it yours placement  | Inside the Coach Plus panel, below the avatar.                                                                 |
| Time on home page        | A live clock.                                                                                                  |
| Draft content disclaimer | Remove it from the main (home) page when building. This replaces the 16 Dec rule that kept the notice visible. |

### Merged where the chat and the doc differed

| Topic                 | Chat said                                  | Doc said                                                  | Merged as                                                                      |
|-----------------------|--------------------------------------------|-----------------------------------------------------------|--------------------------------------------------------------------------------|
| Feedback order        | Select batch, date fills in, then feedback | Take the feedback first, then ask which student and batch | Feedback first, then batch (pre-selected) and student, with the date filled in |
| Edit control          | Pencil right next to each value            | Edit icon at the bottom-right of every pre-filled box     | Bottom-right edit icon on every pre-filled box (the later instruction)         |
| Class and batch names | Not covered                                | Not needed                                                | Remove them and ask for the academy name instead                               |

### Still open

- ☑ ~~**“My week” line:** The doc quotes “Only you see this. From other academies it shows time and place only: no children or fees.” with no instruction. Remove it like the other helper lines?~~

- ☑ ~~**Academy name suggestions:** Where should the 2 to 3 suggestions come from: the coach’s subject and city, or a fixed list?~~

- ☑ ~~**Disclaimer elsewhere:** Should the draft-content notice also come off the sport-pack screens, or only the main page?~~
