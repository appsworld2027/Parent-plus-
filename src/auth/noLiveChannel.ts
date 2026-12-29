// Stands in for @supabase/realtime-js in the web app (metro.config.js): the live channel weighs 66 KB, comes before the sign-in, and nothing in the app uses it.
// The Supabase client makes one at the start and tells it the session; that is all that is answered here. Needed one day? Take it out of metro.config.js (tests/no-live-channel.test.ts).
const no = (): never => { throw new Error('The live channel is not part of the web app: see metro.config.js'); };
export class RealtimeClient {
  async setAuth(): Promise<void> { /* no channel, so nobody to tell */ }
  channel(): never { return no(); }
  removeChannel(): never { return no(); }
  getChannels(): [] { return []; }
  async removeAllChannels(): Promise<[]> { return []; }
}
