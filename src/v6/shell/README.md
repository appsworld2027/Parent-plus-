# V6 shell: how a lane plugs in

Owner: lane W1 (`src/v6/shell/**`, `src/ui/v6/**`, `App.tsx`). Lanes edit only their own folder.

1. **Add your screen** in `src/v6/<lane>/index.ts`, under the prototype's own route name (`routes.ts` lists all 63 and which lane owns each):
   ```ts
   export const lane: LaneModule = { screens: { classes: ClassesScreen, class: ClassScreen } };
   ```
   Until then the app shows the earlier screen named in `routes.ts`. `EXPO_PUBLIC_COACH_V6=off` switches every V6 screen off.
2. **Move** with `useShell()`: `go(route, params)`, `replace(route, params)` after a finished form, `back()`, `tab('today')`, `earlier('Support')` for a screen V6 has no place for, `toast(text)`, `setWaiting(true)` for the bell's red dot. `useUnsaved(dirty)` asks before unsaved work is lost. A step back inside one screen goes through `leave(then)`; a form in a sheet says `<Sheet unsaved={dirty}>`.
   **Back** is one list for the browser and the phone (`src/ui/v6/back.ts`). `TitleBar`, `Sheet` and the shell are already in it: a screen that gives `TitleBar` its own `onBack` for an inner step gets the browser's Back with it. Only a Back you draw yourself needs `useBack(STEP, close)`. `useShell().behind` says whether another screen is behind this one.
   **The two sheets of V6.6** open over any screen, which stays as it is under them: `record({ way, class, activity, studentIds, purpose, back })` is Record anything, `review({ class, start, words, sounds })` the class review. Everything is optional; `sheets.ts` says what each one means. Record in the bottom bar is `record()`; `BottomBar` finds it by itself. What both sheets are drawn with is in `src/v6/record/parts.tsx`, its interface at the top of the file.
3. **Look** with `useLook()`: `t('today.next-class', {…})` for words, `lib.toneText`, `lib.themeText`, `lib.picture`, `c.main`, `c.accent`, `c.panelFrom` … for colours, `coach` for name, subject and gender, `chosen` and `change()` for the saved look. No screen holds a colour, a font or a sentence: `tests/v6-own-nothing.test.ts` fails if it does.
4. **New words** go in your own file `src/library/data/copy/lanes/<lane>.en.json` as `"<screen>.<short-name>": "…"`, then run `node scripts/build-copy-seed.mjs`. Never edit another lane's file.
5. **Start somewhere else than Today** (unfinished setup, an invitation): add `start` for the lanes week, invited or look in `registry.ts`, from a small file of its own (`week/start.ts`): it is asked before any of their screens is fetched. Asked once per sign-in, in the order invited, week, look.
6. **The shell draws** the theme's background. Your screen draws its bars and body with the shared parts in `src/ui/v6`.
7. **Role checks** stay in your screen, as in the earlier one: the shell does not know who may see fees.

## The shared parts

See them all: open the app with `?v6parts` (never in a production build). `?v6parts&looks` shows every theme and palette, `&people` the characters and avatars, `&only=hero,band&subject=football&size=L&font=classic` a choice.

| Need | Use |
|---|---|
| A tab screen, an inner page, a screen without bars | `TabScreen`, `Page`, `FullScreen` (`src/v6/shell`) |
| Words | `Title`, `Label` (small capitals), `Quiet`, `ScreenTitle`, `SectionTitle`, `GroupLabel`; anything else `T` |
| Cards and bands | `Card` (`next`: the one blue outline), `LinkCard`, `Hero` + `HeroMain` + `Tick`, `ActivityCard`, `NextClassBand`, `RoadmapBand`, `AddButtons`, `Doors` |
| Lists and tiles | `ListRow` with `Mark` or `Initial`, `Rail`, `Tiles`, `Stats` |
| Choices | `Segments`, `Days`, `Pill`, `Chip` in `Chips`, `PictureChoice`, `NamedChoice`, `ThemeChoice`, `PaletteChoice` |
| Buttons and fields | `Btn` (main, plain, accent, ghost; `small`), `RoundButton`, `LaterLink`, `FieldBox` (`multiline` for a message box) |
| Progress | `Steps`, `ProgressBar`, `TimeRing`, `RhythmCard` (Today and Sent), `WeekDots` |
| States (`Loading` and `ErrorCard` are for the whole screen and change its top as V6 does; `part` on `ErrorCard` for one card) | `Loading`, `ErrorCard`, `EmptyCard`, `OfflineBanner` (Body shows it by itself), `Banner`, `Confetti`; `Ask` and `Sheet` |
| The parent page and shared cards | `Paper`, `BrowserBar`, `PageTop`, `Facts`, `PaperTabs`, `ShareCard`, `CharacterScene` |
| The coach | `CharacterRing`, `CoachAvatar` |
| A message in a hook that reads data | `useWords()` from `src/ui/v6/look.tsx`: the screen's own words, as one function that never changes, so newly published wording starts no second read. A rule outside React takes the words last: `rule(…, t: Words = shipped)` |
| A date | `v6Date(value, { timeZone })` from `src/ui/v6/dates.ts`: "Mon, 21 Dec 2026". `year: false` or `weekday: false` where there is no room. Give a moment the academy's time zone; a day without a time ("2026-01-05") needs none. With a clock: `v6Moment(iso, timeZone)`, "Mon, 21 Dec, 16:00". A line from a shared file that holds database days: `v6Days(line)`. Never `toLocaleDateString`: its commas and month names differ between phones |

A control drawn smaller than 44 by 44 uses `Tap` with `reach`: the drawing stays, the touch area grows, also on the web. In rows closer than 44 add `under` (`Chip`, `Pill` and `Btn small rows` do). An empty `View` used as space gets `pointerEvents="none"`, or it covers the reach above it. Things that share a line take `useRoom()`, so very large text wraps instead of being cut. Pictures by id: `lib.picture('road/drawing', width)` is the roadmap screen's picture.

**The main button is always in sight (V6.5, V6-R-73).** The last full-width `Btn kind="main"` in a `Body` that is not in a `Card` or a `Sheet` moves into a fixed bar under the screen when the coach would have to scroll to it. Nobody asks for it. `<MainAction>` keeps two buttons together; `<Btn stays>` keeps one where it is, for a part that opens inside a screen. A screen outside the shell draws `<PlainBody>`.
**A list that scrolls inside itself**: `<ScrollInside min={104} label="…">` rows `</ScrollInside>`, one in a screen; `fill` takes all free space; its ref has `reveal(index)`.
**Closer spacing**: a screen that would scroll otherwise gets V6.5's closer cards by itself (`Card`, `ListRow`, `SectionTitle`, `GroupLabel`, `LaterLink`, the space above a `Btn`). For V6's empty 10 points use `<Space />`, not a `View` of 10. In a part of your own: `closer(space, useTight())`, inside the body.

`top` is the space above a part: in V6 the larger of the two neighbours' margins, never their sum. Text size reaches only what is inside `Body`.

## Look and motion are measured, not judged

- Every spec that calls `measure` and `differences` (`testing/v6/compare.ts`) on a whole screen also **photographs both sides at 390 by 812** and, when the screen scrolls, at its full length (`testing/v6/pixels.ts`). Gradients, shadows, backgrounds, glow, blur, faded areas and wrong pictures fail the test: `picture, as it opens: 704 points differ at 16,480 (342 by 97): V6 #fdd8c8, app #786863`. There is nothing to add to a spec.
- What it allows: a thing may sit 2 points away (as for words), a colour may be 3 of 255 off (rounding), and fewer than 12 different points together are the edge of a curve. Words are hidden in the photograph because `compare.ts` checks each one. Not compared: the pattern of a real QR code, and the prototype's review tags.
- `V6_PIXELS_OUT=<folder>` keeps V6, the app and the difference (8 times stronger) side by side.
- `node scripts/build-v6-side-by-side.mjs` makes the founder's pictures: every screen, V6 beside the app, one page per subject in `test-results/v6-side-by-side/` that opens on a phone. A new comparison appears there by itself. `--app <version>` names what the pictures show; `--checked "<result>"` adds the ordinary run's result, because this run does not take the point-by-point photographs.
- `node scripts/photograph-welcome.mjs` takes the four app screens of Welcome from the running app again and puts them into the library. Run it when Today, Attendance, Feedback or Fees changes its look.
- `testing/v6/pixels.spec.ts` damages copies of the prototype on purpose. Never raise the limits to pass: find the cause.
- **A gradient in a box with a see-through line** needs `underLine(angle, stops)` on the box and `<Gradient under …>` inside: V6 paints it under the line too.
- **Motion** lives in `src/ui/v6/motion.tsx`: V6's own keyframes on the web, the same numbers on Animated on a phone. `Appear` (a message, the last button of Building), `Light` (a line of Building), `move(name, ms, …)`. `Tap press="card"` or `"button"` shrinks under a finger as V6 does; everything else stays still, as in V6. With reduced motion nothing moves. `testing/v6/motion.spec.ts` compares each one with the prototype's own animations.

**How a lane is fetched:** Today comes with the shell; every other lane is a file of its own, fetched when one of its screens is opened and otherwise behind Today (`registry.ts`, ARCHITECTURE.md section 3). `screenFor` answers by the route's name before the lane is there; `tests/component/V6LaneParts.test.tsx` holds each lane to it.
