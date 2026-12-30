/** Opens the app again as whoever is signed in now. A sheet that closes with its coach takes its own step back in the browser (ui/v6/back.ts), and that step stops an opening under way: then once more,
 * and only after the step is over: until `popstate` has been told to everybody the browser may drop an opening without a word (S5-A4-09). */
export const reopen = () => { const open = () => globalThis.location?.reload(); globalThis.addEventListener?.('popstate', () => { setTimeout(open, 0); }); open(); };
