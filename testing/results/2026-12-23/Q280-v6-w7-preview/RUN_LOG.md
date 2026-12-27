# Q280: the coach's first journey on the real preview (session P280, 24 Dec 2026)

**Allowed by:** the founder in chat, 24 Dec 2026 ("Allow the preview walk with made-up names").
**Where:** the preview of `v6/integration`, which served `bdde83648` (deployment read from Vercel after the walk), with the development database parentplus-dev. The branch itself was already at `575cf6bc3`; that commit was used only for the rehearsal on local services.
**What was made there:** one coach account (Ananya Rao, a made-up address at example.test), one class, three made-up first names, one course, one plan, one attendance, and the message of the last step, sent once for certain and probably twice (the first run left the page while it was sending). No family is connected. No page was published, no SQL was run. The account is still there; nothing was deleted.
**How:** `testing/v6/w7/preview-walk.probe.ts`, rehearsed first on local services. It blocks every host but the preview and the database. Three later sign-ins with the same account: two only looked, one repeated the last step and waited for it.
**Not covered:** the name correction (13552), a parent's side, voice, photo, push, a real phone, subjects other than craft.
