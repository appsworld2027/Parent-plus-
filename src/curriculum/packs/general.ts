// General fallback pack: used when the subject is not recognised. Subject-neutral teaching structure.
import type { ExpertisePack } from '../types';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12', '13+'] as ('3-5' | '6-8' | '9-12' | '13+')[];
const t = (id: string, title: string, objective: string, main: string) => template({ id, title, objective, ageBands: A,
  stages: [stage('warmup', 'Warm-up', 1, 'A quick game that gets everyone ready.'), stage('main', 'Main learning', 3, main),
    stage('explore', 'Practise', 2, 'Children try it on their own or in pairs.'), stage('close', 'Share and recall', 1, 'Each child shares one thing they learnt.')],
  materials: ['whatever your subject needs'], observe: ['participation', 'confidence', 'focus'] });

export const general: ExpertisePack = {
  code: 'general', version: 1, label: 'Your classes',
  keywords: [], specialisations: {}, physical: false,
  theme: { accent: 'gold', mood: ['Warm', 'Gold', 'Encouraging'] },
  avatarProps: ['star', 'book'],
  copy: { headlines: [['Little steps.', 'Big progress.'], ['Every class.', 'A little better.']], roadmapTitle: 'A month of progress awaits.', monthTheme: 'progress' },
  sessionTemplates: [
    t('ge-explore', 'Explore and practise', 'Introduce one new idea and practise it.', 'Show one new idea with a simple example.'),
    t('ge-review', 'Look back, step forward', 'Review last class and build on it.', 'Recap last class, then add one small step.'),
    t('ge-together', 'Bring it together', 'Combine what was learnt into one piece of work.', 'Children combine recent ideas into one piece.'),
  ],
  activities: [
    activity('ge-a-warmup', 'One-minute warm-up', 5, 'Start the class with energy.', ['None.'], ['Ask a fun question; everyone answers in one word.'], 'Coach answers first.', 'Answer in a sentence.', A),
    activity('ge-a-teach-back', 'Teach it back', 5, 'Check understanding.', ['None.'], ['A child explains today\'s idea to the group.'], 'Explain to a partner.', 'Explain with an example.', A),
    activity('ge-a-question', 'Question jar', 5, 'Invite curiosity.', ['A jar and paper slips.'], ['Children write or say one question; pick two to answer.'], 'Coach reads the questions.', 'Children answer each other.', A),
  ],
  roadmaps: [{ id: 'ge-month-1', title: 'Steady progress', ageBands: A, weeks: [
    { theme: 'Getting started', templateIds: ['ge-explore'] }, { theme: 'Building skills', templateIds: ['ge-explore', 'ge-review'] },
    { theme: 'Practise and grow', templateIds: ['ge-review'] }, { theme: 'Bring it all together', templateIds: ['ge-together'] }] }],
  observationDimensions: ['participation', 'confidence', 'focus', 'effort'],
  faqDefaults: { learn: 'Step-by-step learning in small groups.', bring: 'Ask the coach what to bring.' },
  opportunities: { weekend: ['Weekend workshop'], oneToOne: 'One-to-one sessions', short: ['Two-week starter programme'], seasonal: [{ months: [4, 5], idea: 'Summer camp' }], advanced: 'Advanced batch', onlineAllowed: true, complementary: [] },
  welcomeKit: { bring: ['A water bottle'], howClassesRun: 'Each class has a warm-up, one main idea, practice and sharing.' },
  review: { reviewer: 'AI-drafted fallback', date: '2026-12-13', safetyChecked: true },
};
