// Module 23 Sharing Engine (MODULE-CONTRACTS section 2). Owns nothing persistent. Reads only the published snapshot (section 5.2).
export const SHARE_FORMATS = ['page', 'card', 'dp', 'group', 'brochure', 'qr', 'status'] as const;
export type ShareFormat = (typeof SHARE_FORMATS)[number];
export type ShareLang = 'en' | 'hi';
// The published coaching page as the sharing studio sees it. Built from module 21's published snapshot, never the draft.
export type ShareSnapshot = { published: boolean; url: string | null; coachName: string; subject: string; version?: number };
export type ShareResult = { ok: true; text: string } | { ok: false; reason: string };
// What may leave the app: only public marketing text. Child reports, feedback and progress never do (AGENTS.md A8).
export type ShareKind = 'public' | 'child-report';
export type Entitlements = { identityAssets: boolean; teachingStudio: boolean };
export type ShareRole = 'owner' | 'admin' | 'coach' | 'assistant';
