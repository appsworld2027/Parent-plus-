# V6 shell: how a lane plugs in

Owner: lane W1 (`src/v6/shell/**`, `src/ui/v6/**`, `App.tsx`). Lanes edit only their own folder.

1. **Add your screen** in `src/v6/<lane>/index.ts`, under the prototype's own route name (`routes.ts` lists all 54 and which lane owns each):
   ```ts
   export const lane: LaneModule = { screens: { classes: ClassesScreen, class: ClassScreen } };
   ```
   Until then the app shows the earlier screen named in `routes.ts`. `EXPO_PUBLIC_COACH_V6=off` switches every V6 screen off.
2. **Move** with `useShell()`: `go(route, params)`, `replace(route, params)` after a finished form, `back()`, `tab('today')`, `earlier('Support')` for a screen V6 has no place for, `toast(text)`, `setWaiting(true)` for the bell's red dot. `useUnsaved(dirty)` asks before unsaved work is lost.
3. **Look** with `useLook()`: `t('today.next-class', {…})` for words, `lib.toneText`, `lib.themeText`, `lib.picture`, `c.main`, `c.accent`, `c.panelFrom` … for colours, `coach` for name, subject and gender, `chosen` and `change()` for the saved look. No screen holds a colour, a font or a sentence: `tests/v6-own-nothing.test.ts` fails if it does.
4. **New words** go in your own file `src/library/data/copy/lanes/<lane>.en.json` as `"<screen>.<short-name>": "…"`, then run `node scripts/build-copy-seed.mjs`. Never edit another lane's file.
5. **Start somewhere else than Today** (unfinished setup, an invitation): export `start` from the lanes week, invited or look. Asked once per sign-in, in the order invited, week, look.
6. **The shell draws** the theme's background. Your screen draws its bars and body with the shared parts in `src/ui/v6`.
7. **Role checks** stay in your screen, as in the earlier one: the shell does not know who may see fees.
