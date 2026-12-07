import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import { SkillsChecklist } from '../teachingpath/SkillsChecklist';
import { SKILL_TEMPLATES } from '../teachingpath/skills';
import type { KV } from '../teachingpath/store';
import { PortfolioCard } from '../class-media/PortfolioCard';
import { loadPortfolio as loadApprovedPortfolio, portfolioUrls } from '../class-media/service';
import type { ClassMedia } from '../class-media/model';

// First skill subject (clay, phonics, art, craft, dance, ...) named in one of the child's batch names; null when none matches.
export function subjectForBatches(batchNames: string[]): string | null {
  const subjects = Object.keys(SKILL_TEMPLATES);
  for (const name of batchNames) { const lower = name.toLowerCase(), hit = subjects.find(s => lower.includes(s)); if (hit) return hit; }
  return null;
}
// L1 mount of P54's V7 child-profile pieces. Ideas for home stay in the coach's view; parents see them only if the coach puts them in a post.
// Portfolio (P70): P54's loadPortfolio (#244) returns only coach-approved, consented items for this child. Fail closed: any failed read shows nothing approved.
type PortfolioLoad = (academy: string, child: string) => Promise<ClassMedia[]>;
export function ChildExtras({ academy, student, name, batchNames, kv, loadPortfolio = loadApprovedPortfolio, resolvePortfolio = portfolioUrls }: { academy: string; student: string; name: string; batchNames: string[]; kv: KV; loadPortfolio?: PortfolioLoad; resolvePortfolio?: (items: ClassMedia[]) => Promise<Record<string, string>> }) {
  const subject = subjectForBatches(batchNames), [portfolio, setPortfolio] = useState<ClassMedia[]>([]);
  useEffect(() => { let on = true; setPortfolio([]); loadPortfolio(academy, student).then(items => { if (on) setPortfolio(items); }, () => { if (on) setPortfolio([]); }); return () => { on = false; }; }, [academy, student, loadPortfolio]);
  return <View style={s.wrap}>
    {subject ? <SkillsChecklist academy={academy} student={student} name={name} subject={subject} kv={kv} onIdeas={() => {}} />
      : <Text style={s.body}>No skill list for these batches yet. Skill lists exist for {Object.keys(SKILL_TEMPLATES).join(', ')}.</Text>}
    <PortfolioCard name={name} items={portfolio} resolve={resolvePortfolio} />
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 12 }, body: { fontSize: 13, lineHeight: 20, color: c.muted } });
