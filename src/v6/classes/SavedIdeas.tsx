// V6-XSC-15 Your saved ideas (QA-DEF-13338). V6 says "Saved to your ideas" and draws no place to see them; this is that place, reached from Ideas.
import React from 'react';
import { View } from 'react-native';
import type { Library } from '../../library';
import type { ExpertisePack } from '../../curriculum';
import { BottomBar } from '../../ui/v6/bars';
import { TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, LinkCard, ListRow, Mark, Quiet, Title } from '../../ui/v6/parts';
import { STEPS } from '../growth/steps';
import { useShell } from '../shell/context';
import { Body } from '../shell/Frame';
import { DraftNotice, isDraftSport } from './DraftNotice';
import { agesIn, type Offered } from './lesson';

/** Three ideas every coach was offered until 24 Dec 2026. Nobody is offered them now; one that was saved then still opens. No line of its own: the warm-up of the coach's course. */
const EARLIER = [['v6-warm-up', 'ideas.warm-up-in-3-minutes', null], ['v6-closing-ritual', 'ideas.a-calm-closing-ritual', 'ideas.share-one-thing-you-tried-today'], ['v6-rainy-day', 'ideas.rainy-day-backup', 'ideas.a-quiet-version-of-today-s-activity']] as const;
export const warmUp = (pack: ExpertisePack | null) => pack?.sessionTemplates[0]?.stages.find(s => s.kind === 'warmup')?.title ?? '';

export type Idea = { id: string; title: string; line: string; steps: readonly string[]; /** A step to grow: it opens the page it was saved on. */ grow: boolean; /** The course it comes from. */ pack?: ExpertisePack | null; /** Sport: the ages and kit it is made for, because a saved idea is not of one class. */ made?: string };
/** What can be shown of the saved ids, in their order. An idea of a course the coach no longer teaches has no words here and is left out,
    and so is an activity `pack` does not hold: the caller gives only what one of the coach's classes may be shown. */
export function ideasOf(ids: readonly string[], pack: Offered | null, t: Library['text']): Idea[] {
  const offered = pack?.activities ?? [];
  return ids.flatMap((id): Idea[] => {
    const more = EARLIER.find(m => m[0] === id), step = STEPS.find(s => s.id === id), activity = offered.find(a => a.id === id), grow = pack?.growthIdeas?.find(g => g.id === id);
    if (more) return [{ id, title: t(more[1]), line: more[2] ? t(more[2]) : warmUp(pack), steps: [], grow: false, ...(more[2] ? {} : { pack }) }];
    if (step) return [{ id, title: t(step.head), line: t(step.line), steps: [], grow: true }];
    if (grow) return [{ id, title: grow.title, line: grow.text, steps: [], grow: true, pack: pack!.from[id] }];
    if (!activity) return []; const from = pack!.from[id];
    return [{ id, title: activity.title, line: activity.objective, steps: activity.steps, grow: false, pack: from, ...(isDraftSport(from) ? { made: t('ideas.made-for', { ages: agesIn(activity.ageBands), kit: activity.equipment.join(', ') }) } : {}) }];
  });
}
export function SavedIdeas({ ideas, onBack }: { ideas: Idea[]; onBack: () => void }) {
  const { t } = useLook(), shell = useShell();
  return <View testID="v6-saved-ideas" style={{ flex: 1 }}><TitleBar title={t('ideas.your-saved-ideas')} onBack={onBack} /><Body>
    {ideas.map(i => (i.grow ? <LinkCard key={i.id} title={i.title} sub={i.line} onPress={() => shell.go('opps')} />
      : <Card key={i.id}><Title>{i.title}</Title>{!!i.line && <Quiet>{i.line}</Quiet>}{!!i.made && <Quiet>{i.made}</Quiet>}{i.steps.map((s, n) => <ListRow key={n} lead={<Mark tone="number">{n + 1}</Mark>} plain={s} last={n === i.steps.length - 1} />)}</Card>))}<DraftNotice pack={ideas.find(i => isDraftSport(i.pack))?.pack} />
  </Body><BottomBar tab="today" onTab={shell.tab} /></View>;
}
