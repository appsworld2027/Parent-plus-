import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { homeIdeas, skillsForSubject, tickSkill, tickedSkills, type TickEvent } from './skills';
import { loadTicks, saveTicks, type KV } from './store';
// V7 S-28: the coach ticks what a child can do; home ideas come only from ticked skills. Parents see ideas only when the coach puts them in a post.
export function SkillsChecklist({ academy, student, name, subject, kv, onIdeas }: { academy: string; student: string; name: string; subject: string; kv: KV; onIdeas: (ideas: string[]) => void }) {
  const [hist, setHist] = useState<TickEvent[] | null>(null), [error, setError] = useState('');
  useEffect(() => { let on = true; setHist(null); setError(''); loadTicks(kv, academy, student).then(h => { if (on) setHist(h); }, () => { if (on) setError('The skills could not be read. Nothing was changed.'); }); return () => { on = false; }; }, [kv, academy, student]);
  const ticked = hist ? tickedSkills(hist) : [], ideas = homeIdeas(ticked);
  useEffect(() => { if (hist) onIdeas(ideas); }, [hist]); // eslint-disable-line react-hooks/exhaustive-deps
  async function toggle(skill: string) {
    if (!hist) return; const next = tickSkill(hist, skill, !ticked.includes(skill), new Date().toISOString());
    try { await saveTicks(kv, academy, student, next); setHist(next); setError(''); onIdeas(homeIdeas(tickedSkills(next))); } catch { setError('The tick could not be saved. Try again.'); }
  }
  const levels = Object.entries(skillsForSubject(subject));
  if (error && !hist) return <Text accessibilityRole="alert" style={s.err}>{error}</Text>;
  if (!hist) return <Text style={s.body}>Loading skills…</Text>;
  return <View style={s.card}><Text style={s.title}>Skills: {name}</Text>
    {levels.length === 0 && <Text style={s.body}>No skill list for this subject yet.</Text>}
    {levels.map(([level, skills]) => <View key={level} style={s.group}><Text style={s.name}>{level}</Text>
      {skills.map(k => <Pressable key={k} accessibilityRole="checkbox" accessibilityLabel={k} accessibilityState={{ checked: ticked.includes(k) }} onPress={() => { void toggle(k); }} style={s.row}><Text style={s.body}>{ticked.includes(k) ? '☑' : '☐'} {k}</Text></Pressable>)}</View>)}
    <Text style={s.name}>Ideas for home</Text>
    {ideas.length === 0 ? <Text style={s.body}>Tick a skill to see ideas for home.</Text> : ideas.map(i => <Text key={i} style={s.body}>• {i}</Text>)}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 8 }, title: { fontSize: 16, fontWeight: '800', color: c.text }, name: { fontSize: 14, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text }, group: { gap: 4 }, row: { paddingVertical: 8 }, err: { color: c.rose ?? '#b00', fontSize: 13 } });
