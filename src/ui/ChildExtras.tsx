import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import { SkillsChecklist } from '../teachingpath/SkillsChecklist';
import { SKILL_TEMPLATES } from '../teachingpath/skills';
import type { KV } from '../teachingpath/store';
import { PortfolioCard } from '../class-media/PortfolioCard';
import { portfolioUrls } from '../class-media/service';
import type { ClassMedia } from '../class-media/model';

// First skill subject (clay, phonics, art, craft, dance, ...) named in one of the child's batch names; null when none matches.
export function subjectForBatches(batchNames: string[]): string | null {
  const subjects = Object.keys(SKILL_TEMPLATES);
  for (const name of batchNames) { const lower = name.toLowerCase(), hit = subjects.find(s => lower.includes(s)); if (hit) return hit; }
  return null;
}
// L1 mount of P54's V7 child-profile pieces. Ideas for home stay in the coach's view; parents see them only if the coach puts them in a post.
// Portfolio: fail closed. `portfolio` must come from portfolioFor (consent and coach approval checked there); no approval store is wired yet, so it is empty and says so.
export function ChildExtras({ academy, student, name, batchNames, kv, portfolio = [] }: { academy: string; student: string; name: string; batchNames: string[]; kv: KV; portfolio?: ClassMedia[] }) {
  const subject = subjectForBatches(batchNames);
  return <View style={s.wrap}>
    {subject ? <SkillsChecklist academy={academy} student={student} name={name} subject={subject} kv={kv} onIdeas={() => {}} />
      : <Text style={s.body}>No skill list for these batches yet. Skill lists exist for {Object.keys(SKILL_TEMPLATES).join(', ')}.</Text>}
    <PortfolioCard name={name} items={portfolio} resolve={portfolioUrls} />
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 12 }, body: { fontSize: 13, lineHeight: 20, color: c.muted } });
