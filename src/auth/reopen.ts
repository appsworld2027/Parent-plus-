/** Opens the app again as whoever is signed in now. A sheet that closes with its coach takes its own step back in the browser (ui/v6/back.ts), and that step stops an opening under way: then once more. */
export const reopen = () => { const open = () => globalThis.location?.reload(); globalThis.addEventListener?.('popstate', open); open(); };
