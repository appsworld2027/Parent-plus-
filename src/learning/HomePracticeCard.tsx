// Home practice card (W4 lane L11; requirement 14.05). Prototype route 'feedback' card "Home practice (optional)". The
// suggestion comes from the plan's Try This idea (L3 homePractice); saving makes an unapproved, in-app draft for this one
// child (onSaveDraft); the coach approves it before the family sees it. Movement packs: reason, no save. Behind the flag.
import React, { useState } from 'react';
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import type { PreviewItem } from './homePractice';
import { homePracticeView, type FamilyStudent } from './familyView';
import { Body, Button, Card, Small } from './familyParts';

const SAVE_FAILED = 'Could not save the draft. Check your connection and try again.';
type Props = { flag?: SpaceFlagInput; plan: SessionPlan; pack: ExpertisePack; student: FamilyStudent; onSaveDraft: (item: PreviewItem) => Promise<void> };

export function HomePracticeCard({ flag, plan, pack, student, onSaveDraft }: Props) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  if (!personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null })) return null;
  const view = homePracticeView(plan, pack, student);
  const save = async () => {
    if (!view.draft) return;
    setState('saving');
    try { await onSaveDraft(view.draft); setState('saved'); } catch { setState('failed'); }
  };
  return <Card title="Home practice (optional)">
    {view.text ? <>
      <Body>{view.text}</Body>
      <Small>Sent in the app only, after you approve it.</Small>
      {state === 'saved' ? <Body>{`Saved as a draft for ${student.name}.`}</Body>
        : <Button label={`Save home practice draft for ${student.name}`} text={state === 'saving' ? 'Saving…' : 'Save as draft'} disabled={state === 'saving'} onPress={() => { void save(); }} />}
      {state === 'failed' ? <Body alert>{SAVE_FAILED}</Body> : null}
    </> : <Body>{view.reason ?? 'No home practice for this plan. Add a Try This idea to suggest one.'}</Body>}
  </Card>;
}
