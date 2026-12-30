// Who can write feedback: the fixed rules on this phone, and what our server offers. A cloud provider is one line in the server's own list (docs/product/voice-lab/CONTRACT.md, section 2).
import type { FeedbackProvider, LabError } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { ORIGINAL } from '../../../supabase/functions/voice-lab/prompt.ts';
import type { Lab } from '../tab.ts';
import { fixedRules } from './rules.ts';

/** `original`: the instruction the server uses when none is sent. `code`: why the services are not known; null: they are. */
export type Known = { providers: FeedbackProvider[]; original: string; code: LabError | null };
export async function learn(lab: Lab): Promise<Known> {
  const a = await lab.ask('options', {}); if (!a.ok) return { providers: [fixedRules], original: ORIGINAL, code: a.code };
  const cloud = a.options.filter(o => o.option.kind === 'feedback').map(({ option, status }): FeedbackProvider => ({ option, status: async () => status, run: (input, how) => lab.ask('feedback', { engine: option.id, ...input }, how.signal) }));
  return { providers: [fixedRules, ...cloud], original: a.original, code: null };
}
export const feedbackProviders = async (lab: Lab): Promise<FeedbackProvider[]> => (await learn(lab)).providers;
