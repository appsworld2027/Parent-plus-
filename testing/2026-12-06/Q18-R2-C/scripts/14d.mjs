import { open, login, snap } from './lib.mjs';
const B = await open(); const P = await open({ browser: B.browser }); await login(P.page, 'parentC'); await P.page.waitForTimeout(3000); await snap(P.page, 'Q43-DIAG', 'peek2-parentC'); await B.browser.close();
