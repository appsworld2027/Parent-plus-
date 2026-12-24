// Before the first test: the server builds the app on the first request, which took up to 20 of the first test's 30 seconds on GitHub (#846). Now that is over before any test's clock starts.
import type { FullConfig } from '@playwright/test';

export default async function warm(config: FullConfig) {
  const base = config.projects[0].use.baseURL!, page = await (await fetch(base)).text(), app = page.match(/src="([^"]+\.bundle[^"]*)"/)?.[1].replace(/&amp;/g, '&');
  if (!app) return; // an exported build has nothing to build
  const built = await fetch(new URL(app, base)); if (!built.ok) throw new Error(`The app does not build: ${built.status} ${(await built.text()).slice(0, 400)}`); await built.arrayBuffer();
}
