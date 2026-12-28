# Coach Plus V6: design specification

Status: **APPROVED** (founder directive, 23 Dec 2026). Every number here was measured in the locked prototype at a phone width of 390 points. For any element not listed, read [reference/layout.json](reference/layout.json); for exact copy and colours, [reference/content.json](reference/content.json).

**How exact is exact?** At 390 points wide: position and size within 2 points, the same colours, the same text, the same order. On other widths, side margins stay 16 points and cards stretch; nothing is cut off between 320 and 430 points. System fonts and emoji may draw slightly differently per phone; that is not a defect.

## 1. Colour

| Name | Value | Used for |
|---|---|---|
| Main action `cta` | from the palette, default `#3abeff` | Main button, selected tab, "next step" outline, "plus." in the logo |
| Accent `acc` | from the palette, by subject | Character ring, next-class band, Add Students, Add a Batch, door icons, selected chips |
| Text on accent | `#10202b` | |
| Text on main button | `#04202e` | |
| Text | `#eaf3fa` | |
| Quiet text | `#9fb4c6` | |
| Card | white at 6.5 %, 1 pt line of white at 9 %, blur 14 | |
| Hero tile | `rgba(8,18,28,.82)`, line white at 9 % | |
| Good / warning | `#7fd8a5` / `#f2c26b` | |
| Parent page | paper `#f7f3ee`, text `#251d16`, quiet `#6d6257` | |

**Background.** A soft glow from the top centre, from the theme's `bt` colour into its `bb` colour at 55 % of the height. The full-screen picture behind the app was tried and removed by the founder on 22 Dec: **do not bring it back**. Pictures stay inside the Welcome slides, the character ring, the parent page and the cards.

## 2. Themes and palettes

| Subject | Theme | Fits | Glow `bt` | Base `bb` | Panels `h1` `h2` | Activity card `t1` `t2` |
|---|---|---|---|---|---|---|
| Drawing | Studio Peach (default) | Colour and sketching | `#2a2036` | `#0b1320` | `#16283a` `#2b2142` | `#7a3563` `#3a2347` |
| Drawing | Sketchbook | Pencil and line work | `#2b2927` | `#0e0e10` | `#2a2a2e` `#3b3a40` | `#4a4540` `#2e2b2a` |
| Drawing | Ink Night | Ink and calligraphy | `#17233f` | `#070c18` | `#101b34` `#1d2a55` | `#233a7a` `#16224a` |
| Phonetics | Lavender Playroom (default) | Early phonics | `#2a2250` | `#0b1020` | `#1a2440` `#35285a` | `#2c3070` `#403577` |
| Phonetics | Story Corner | Reading and stories | `#33223f` | `#0e0a18` | `#2b2140` `#4a2f5a` | `#5a2f6a` `#3a2347` |
| Phonetics | Sound Lab | Blends and digraphs | `#172a4a` | `#070d1a` | `#13293d` `#24366a` | `#223a8a` `#2b2a70` |
| Gymnastics | Mint Arena (default) | Tumbling and balance | `#143a3f` | `#071417` | `#13293d` `#1d3a4a` | `#1d3a58` `#274e68` |
| Gymnastics | Sunrise Hall | Fitness and flexibility | `#3a2a1c` | `#120c08` | `#33261a` `#4a2f22` | `#5a3a22` `#3a2a1f` |
| Gymnastics | Night Court | Skill training | `#15213a` | `#070b14` | `#101a2e` `#1a2a4a` | `#1d2f5a` `#16264a` |
| Football | Pitch Purple (default) | Ball control and match play | `#2a1f55` | `#0b0a18` | `#241a4a` `#3b2a7a` | `#1f4b2e` `#2c3d78` |
| Football | Stadium Green | Fitness and teamwork | `#123521` | `#06100a` | `#10301f` `#1d4a2c` | `#1f5a30` `#143a24` |
| Football | Floodlight | Evening practice | `#18253a` | `#070b12` | `#14202e` `#22334a` | `#2a3d5a` `#1a2a40` |

| Subject | Palettes: main action / accent (first is the default) |
|---|---|
| Drawing | Mint `#3abeff` / `#8fe3c4` · Peach `#ff9d6c` / `#ffd9b8` · Rose `#f08bb0` / `#f9b6c8` · Sky `#7aa2ff` / `#c4d4ff` · Gold `#f2c14e` / `#ffe7a3` |
| Phonetics | Lavender `#3abeff` / `#c9b3f5` · Violet `#b08cf0` / `#e8d6ff` · Pink `#f08bb0` / `#f7c5e4` · Aqua `#5fd0c0` / `#b8f0e6` · Gold `#f2c14e` / `#ffe7a3` |
| Gymnastics | Gold `#3abeff` / `#f2c14e` · Mint `#2fd2b0` / `#7fd6c3` · Coral `#ff8a5c` / `#ffc2a3` · Sky `#7aa2ff` / `#c4d4ff` · Lilac `#c9b3f5` / `#e8d6ff` |
| Football | Lime `#3abeff` / `#b6f04a` · Purple `#8b5cf6` / `#c4b0ff` · Green `#2fd27a` / `#a3f0c4` · Orange `#ff8a5c` / `#ffc2a3` · Gold `#f2c14e` / `#ffe7a3` |

Contrast measured: dark text on every accent is 8.7 to 1 or better. On main buttons all palettes pass except Football Purple (3.96 to 1, V6-FIX-14).

## 3. Type

Plus Jakarta Sans everywhere by default. The coach can choose Classic serif or Clean sans. **One text size since V6.5** (V6-R-72): the numbers below, everywhere. The phone's own text size setting still enlarges them.

| Use | Size / weight |
|---|---|
| Logo | 23 / 800 |
| Tab screen title | 24 / 700 |
| Inner screen title | 20 / 800, subtitle 12 / 500, one line each; too long ones get smaller, down to 15 and 10.5 (V6.5, section 11) |
| Greeting | "Hi" 14 / 600, name 20 / 800 |
| Card title | 17 / 700 |
| Tile, action and status text | 14 / 600 |
| Next-class time | 19 / 700 |
| Body and quiet text | 13 / 400 |
| Small capitals label | 10.5 / 700, wide spacing |
| Tab label | 11 / 400, selected 700 |

## 4. Fixed positions (390 points wide)

| Element | x | y | width | height | corner |
|---|---|---|---|---|---|
| Logo | 17 | 43 | 139 | 32 | |
| Date | 164 | 50 | 117 | 17 | |
| Bell / three bars | 289 / 335 | 40 | 38 | 38 | round |
| Hero card | 17 | 96 | 356 | 238 | 28 |
| Character ring | 36 | 153 | 96 | 96 | round, 3 pt accent |
| Personalize link | 40 | 257 | 88 | 22 | |
| View Your Profile | 28 | 287 | 112 | 29 | pill |
| Next-class band | 17 | 346 | 356 | 92 (74 without the second line) | 16 |
| Roadmap band | 17 | after the cards above it | 356 | 96 to 116 | 16 |
| Add Students / Add a Batch | 17 / 200 | | 173 | 54 | 18 |
| Three doors | 17 / 137 / 257 | | 116 | 111 | no card, no line |
| Bottom bar | 0 | bottom | full | 76 | |
| Record button (V6.6) | middle of the bar | 20 above the bar | 78 wide | 50 | 20 |

Side margin 16. Space between cards 11. Card padding 15. Card corner 22. Buttons are pills. Smallest touch area 44 by 44, even where the drawing is smaller.

**Hero tiles.** Two equal columns that always fit. Icon square 32 on top, text 13 / 600 under it, at least 78 high. Checked at the phone's own text sizes up to 200 percent.

## 5. Today, top to bottom

Top bar → hero → any "next step" card → next-class band → rhythm (stage 7 and 9) → roadmap band → "Explore what's ready for you" rail (stage 7) → Add Students and Add a Batch → Schedule, Ideas, Growth → bottom bar. Stages 8, 9, 10, 11 and 12 replace the hero as shown in `reference/journey/`.

- **Hero:** greeting left, status with a green tick right, on one line. Character left with Personalize and View Your Profile under it, centred against the four tiles on the right. Tiles: Your week, Record Feedback, Explore Class Activities, Try this today. White line icons.
- **Next-class band:** accent colour, label and ticking timer on one line, day and time below, arrow right. The whole band is one button.
- **Roadmap band:** gradient from the subject; title, one line and a white pill on the left; four week pictures on the right, one at a time, 3 seconds each, fading into the band. No week names on the pictures.
- **Doors:** icon in accent, name, one line. They sit straight on the background: no card, no border.

## 6. Characters and avatars

Fifty coach characters: a woman and a man for each of twenty-five subjects. The one shown follows the coach's **main subject** and the **gender on their profile**, everywhere: ring on Today, parent page, card, WhatsApp banner, poster.

| Subject in the app | Characters |
|---|---|
| Drawing, Phonetics, Gymnastics, Football, Dance, Music, Skating | `assets/character_{subject}-{female or male}.jpg` |
| Martial arts | drawn as taekwondo |
| Painting, Calligraphy, Sketching, Spoken English, Hindi, Storytelling, Chess, Maths, Yoga, Swimming, Badminton, Tennis, Basketball, Handwriting, Tuition | added 27 Dec 2026 (founder), painted from the first twenty with an open picture model that ran in the build workspace (DreamShaper XL v2 Turbo, licence openrail++; IP-Adapter, Apache 2.0): no paid service, no picture of a real person, no likeness. Craft uses Arts, Singing uses Music |
| Arts (craft, pottery) and Cricket | drawn and stored; these subjects have no course pack yet, so they use the general course |

Each has two shapes: **character** (portrait, 220 × 262, for the ring and cards) and **scene** (wide, 419 × 262). Other subjects, or no gender chosen: the neutral avatar. Welcome shows four: drawing and phonetics women, gymnastics and football men. Between them Welcome shows four real app screens in a phone frame 236 wide: home, attendance, feedback, fees. Text always sits above the dark fade. For a sharp Welcome on modern phones those four need originals at least 1170 wide.

Before launch, check the flag, crest and "INDIA" lettering on the gymnastics and cricket clothing: they resemble national team kit.

Avatars (founder, 27 Dec 2026: "multiple avatars for all the options, more Indian, in the same caricature"): eighteen painted faces, seven women, seven men and four neutral, listed with their names in `src/library/data/look.json`. They replace V6's six small drawings; `f1`, `f2`, `m1`, `m2`, `n1` and `n2` keep their ids, so what a coach saved stays. Each is a WebP with a see-through ground (`public/library/avatar-*`), so the coach's accent stands behind it. They no longer wear the subject's hat or headphones: the subject is shown by the character. A picture that cannot be fetched is V6's small drawing.

## 7. Pictures

- Sixteen week pictures, `assets/week_{subject}_{1-4}.svg`: one per week per subject, used only in the roadmap band.
- One activity picture per subject, `assets/try_{subject}.jpg`: used only for Try this today.
- `assets/road_*.jpg` and `assets/lap_*.jpg` are leftovers from an earlier version. `road_*` still shows on the roadmap screen; `lap_*` is not shown. The founder asked for no schedule or class photos, so neither is used elsewhere.
- Icons: line icons (24 grid, 1.6 to 2 stroke) on Today; emoji on the menu, kit and growth screens, as in V6. Since V6.6 the bottom bar has its own flat pictures in layered colour, drawn on one 28 grid (`NAV` in the prototype).

## 8. Motion

| Where | What | Time |
|---|---|---|
| Welcome | Eight slides move in from the right, coach and app screen in turn; small progress dots above the button | 4.5 s each, 36 s loop |
| Next class | Timer ticks | 1 s |
| Roadmap band | Week pictures change | 3 s each |
| Page snapshot | Tabs move on by themselves with a progress line until the coach touches it (V6.5); a tap chooses one | 3 s each |
| Page published (V6.5) | Card, tick and paper appear; then it moves on to Share your page by itself | 0.5 s; moves on after 4 s |
| Building | Ticks appear one by one, then the button | 0.7 s apart, button at 3 s |
| Sent | Falling confetti once | 2.2 s |
| Message at the bottom | Appears, then goes | 2.3 s |
| Ring of the Record button and the record controls (V6.6) | Turns; faster while recording, still when paused | 5 s a turn, 1.8 s while recording |
| Half sheet (V6.6) | Rises from the bottom; grows to the full screen when there is something to check | 0.28 s; 0.3 s |

With reduced motion on, all of it stops and the first picture stays.

## 9. Words

Tone changes only the greeting and the library examples in V6: Playful "Hi Ananya 👋", Friendly "Hello, Ananya", Professional "Welcome, Coach Ananya". Spelling follows V6 as it stands ("Personalize" on Today, "personalise" on the profile step). Prototype-only words never ship: SIMULATED, SAMPLE, SAMPLE WORDS, SAMPLE HISTORY, "Go on with a simulated recording", "demo code", "Prototype: nothing is saved or sent", "This demo uses a sample", FR.

## 10. Parts that are new in V6.4

Exact sizes and colours are in the prototype's own code (`.cap`, `.cph` to `.ced`, `.tpk`, `.clash`, `.hov`, `.mkp`, `.avn`, `.hdb`); this table says what each part is.

| Part | Look | Rules |
|---|---|---|
| Class sheet | Rises from the bottom, 50 points free above, corners 28; dark layer behind; title 20 and a round close button; body scrolls, buttons stay at the bottom | One component for Voice, Photo and Text (V6-R-50). Everything behind it is out of reach while it is open |
| Three-step bar | Three words under three lines: the current one in the main button colour, finished ones in the accent colour | Speak, Snap or Write · AI reads · You check |
| Class row in the check step | Name, days and time, Edit; a yellow strip for a guess or something missing | "We guessed the ..." has That’s right; "Add ..." has no button, Edit opens it |
| Time row | Hour, minutes in fives, AM and PM in one short bordered row; the lists use the app's dark background and light text | One component for the manual form and the edit step. Closes when the focus moves elsewhere or on Escape, and keeps what was picked. Opened on an empty box it starts at 4:00 PM, shown in the box |
| Clash message | Yellow border, 16 corners, bold yellow first line | "You already teach at this time": the class, See my classes on ..., the next free start in steps of 30 minutes up to 8 PM, Add anyway |
| Help window | Centred window, corners 26, question box, four group tabs, questions that open | Answers from the library; no match reads "No answer for that yet" |
| Preview card | 168 high, coach picture behind, avatar 48, greeting, headline | Changes with every tap on Make it yours |
| Header buttons | Small round-ended buttons at the top right: Profile, Skip, Help | 44 points to touch, as the app's other small buttons (05-DECISIONS section 14) |

Reduced motion stops the moving bars and the rising of the sheet (V6-R-08).

## 11. Parts that are new in V6.5

Sizes are the prototype's own (`.pt`, `.dock`, `.gl`, `.pfr`, `.pvf`, `.pbar`, `.pvc`, `.pbx`, `.shq`, `.sha`, `.shp`, `.tight`), at 390 points wide.

| Part | Look | Rules |
|---|---|---|
| Title bar | 60 high on every inner screen, under the clock row: 12 above, 4 below, 16 at the sides, 10 between things. Back is 38 round. Title 20 / 800, line 1.2. Subtitle 12 / 500, line 1.35, 2 below the title. Buttons at the right (Profile, Skip, Help) have 12 at their sides and stand 6 apart | Title and subtitle take one line each. One that is too long gets smaller in steps of half a point, the title down to 15, the subtitle down to 10.5; what is still too long ends in "…", and a screen reader hears it whole. At the phone's very large text sizes the bar may grow: nothing is cut |
| Fixed button bar | Solid, in the theme's base colour, with a line above; 11 above the button, 16 at the sides, 20 below it, or 11 when the bottom menu follows; two buttons stand 8 apart. A message stands above it: 88 from the bottom, 148 with the menu | One component for every screen (V6-R-73). A main button that is in sight stays in its place. One that would be out of sight until the coach scrolls moves into the bar, and the screen scrolls behind it. It is decided again when the screen grows, turns, or the keyboard opens. Welcome and buttons inside cards keep their place |
| Tighter spacing | Only on a screen that would scroll otherwise: cards 7 apart with 10 and 13 inside (else 11 and 15), rows 8, section headings 11 above, 10 below the last thing | Spacing only. Words, buttons and pictures keep their size |
| List that scrolls inside itself | The classes of Manual and Your week: as high as its rows; when the screen is full it scrolls, never under 104 high | The button moves down as classes are added, then stays. A class just added is scrolled into view. Reached with the keyboard as one group |
| Preview that fills the screen | Your page is ready: takes the free space, at least 290 high, and scrolls inside itself; the two share cards and both buttons stay in sight | Its tabs turn by themselves every 3 s until the coach touches, scrolls or focuses it; then they wait for a tap |
| Parent's page card | Address bar, head, four tabs, text; under it, always in sight: "Interested in Coach (name)'s classes?" 16, Enquire now and Ask a question side by side, one line of 12 | The same component in setup, on Your page and on the public page (V6-R-68) |
| Publish bar | One line under the parent's card: heading and one line of 12.5 at the left, buttons at the right | Draft: Publish my page. Live: Unpublish, Share |
| Celebration | In the middle of the screen: the coach's page as a card 206 high (picture 122, name 16, subject 12.5) in an oval of the accent colour, a green tick 54 round at its foot, 13 pieces of paper in main, accent and warning colour; title 28 / 800 | The card rises in 0.5 s, the tick at 0.4 s, the paper from 0.5 s. With reduced motion all of it stands still, and the screen waits for the tap |
| Share previews | Three equal buttons, 232 high, corners 20, 9 apart: a WhatsApp message, an Instagram story, a Facebook post, each with the app's sign and name below | They are pictures: a screen reader hears "Share on WhatsApp" and so on, once |
| Small texts | The three facts of the parent page 12.5 with the value 14 (were 11.5 and 13); its tabs 12.5 (were 12) | |

**The app keeps its own corrections** where V6.5 still shows the old fault: V6-FIX-03, 07, 08, 09, 11, 12, 14 and 15 (GAP-18). The message at the bottom keeps 14 points free on both sides and wraps.

## 12. Parts that are new in V6.6

Sizes are the prototype's own (`.nrec`, `.half`, `.full`, `.crg`, `.crd`, `.vcam`, `.vrev`, `.vbar`, `.rvi`, `.rvs`, `.sg`, `.aic`, `.tn`, `.dts`, `.aims`, `.mem`, `.alr`, `.pcard`, `.swr`), at 390 points wide. Pictures of every state: `reference/screens/drawing__rec_*` and `drawing__rev_*`; how to reach them: [03-SCREENS.md](03-SCREENS.md), "V6.6 for the builders".

| Part | Look | Rules |
|---|---|---|
| Record button | White, 50 high, corners 20, a camera and a microphone with a thin line between; around it a ring of eight soft colours with a glow; "Record" under it in the accent colour, 800 | In the middle of the bar on every screen that has the bar. An action, never marked as the open tab (V6-R-75). Its name for a screen reader: "Record anything: audio, video, photo, file or words" |
| Bottom bar | Pictures 28, in a pill 48 × 32 that is lit on the open tab. The space above the bar grows (24 under the fixed button, 30 under the content), so nothing hides behind the button | Main button and Record never cover each other from 320 to 430 wide, also at 200 percent text |
| Half sheet and full sheet | The class sheet of V6.4 in two sizes. Half: 54 percent of the phone, at least 430 high, a light dark layer, so the screen behind stays in sight. Full: the whole screen, no corners | Half while choosing and recording, full while checking and after saving. Everything behind it is out of reach |
| Three-step line | Capture · Review · Keep, as the three-step bar of V6.4 | The same in both sheets. Left out when the sheet asks a question |
| Record control | Round, microphone or white square; the coloured ring turns while it listens. Audio: 62 in the half sheet, Pause at its left | The state is in words above it: "Ready when you are", "● Recording on this device", "❚❚ Paused" |
| Video bar | Over the bottom of the picture on a see-through dark bar: Discard at the left, Record or Stop in the middle, Files or Flip at the right. Play and Pause stand in the centre of the picture, 60 to 70 round, see-through | No full screen, no download, no share, no long press, no picture-in-picture (V6-R-78). The time line under the picture is 4 high. When the app is in the background a plain cover hides it |
| Line to check | A tick box 26 (44 to touch), the words 14.5, under them the source label and the skill marks. Not kept: crossed out and quiet | A tap on the words changes them. A line that asks who is meant has a yellow border and stands first |
| Source label | 11.5 / 600, corners 8. Blue: You said, You wrote, You added, You tapped, Heard in the video. Grey: From Record, Your plan, AI saw, you checked. Dashed yellow: AI idea | One tap opens the exact words (V6-R-80) |
| Skill mark | ▲ green "going well", ○ yellow "needs practice" | Sign and word, never the colour alone |
| Notes card (AI) | A border of the ring's colours on dark green-blue; the button ✨ Fill in the notes; under it what is sent | Only after the video has played to its end (V6-R-79) |
| Then and now | Two notes side by side with an arrow between, on a soft blue and green ground, corners 24; date, words, skill mark; "From notes you kept in two classes. Not a test." | Two different classes, the same skill (10-V6.6-CHANGES section 4.5) |
| Dots | Five squares 24, corners 8: ▲ going well, ○ needs practice, · not noted | The last five classes. The line under it says the same in words, and only that is read aloud |
| Aim of the last 5 classes | Five rounds of 40 with ✓, ◐, ○ or – and the date under it | A legend stands under them |
| Moment card | A picture or letter 64 square, activity, words, skill marks, "Shared with parent" or "Not reviewed yet" | Grouped by class day |
| Activity row (Home, class in progress) | Tick, name and time, what was said last time in blue, a small white record button at the right | The tick is "we did it"; the button records inside this activity |
| Parent's card | White, corners 20: picture 190 high, coach · class · activity in grey, the caption 15 | The coach sees exactly this before sending (V6-R-87) |
| Switch row | Words at the left, switch 46 × 28 at the right, at least 44 high | The second line says what the switch does |

**The app keeps its own avatars and characters** (section 6) wherever V6.6 draws one, and its own corrections where V6.6 still shows an old fault (V6-FIX, V6-GAP-01 to 20). V6-GAP-21 to 30 say where the app has to differ from V6.6.
