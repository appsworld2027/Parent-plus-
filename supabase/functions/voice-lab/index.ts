// The Voice lab in the Admin portal, on Supabase. Installed with verify_jwt true, a second lock: handler.ts asks Auth and library_admin_check itself, for every door.
import { createVoiceLab } from './handler.ts';
import { realDeps } from './deps.ts';
import { feedbackOptions, mayUsePrompt, ORIGINAL } from './feedback/list.ts';
import { runFeedback } from './feedback/run.ts';
declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (r: Request) => Promise<Response>): void };
Deno.serve(createVoiceLab({ ...realDeps(name => Deno.env.get(name), fetch), feedback: { original: ORIGINAL, options: feedbackOptions, mayUsePrompt, run: runFeedback } }));
