// W3.2 (8.10): the editor host is invisible with the flag off (V4 unchanged) and shows a plain loading state with it on. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
const flag = { enabled: false, ready: true };
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../src/space/mount', () => ({ useSpaceFlag: () => flag }));
import { PageEditorHost } from '../../../src/coachpage/PageEditorHost';

describe('PageEditorHost', () => {
  it('renders nothing with the flag off', () => { flag.enabled = false; expect(renderToStaticMarkup(<PageEditorHost />)).toBe(''); });
  it('renders nothing while the flag is still loading', () => { flag.enabled = true; flag.ready = false; expect(renderToStaticMarkup(<PageEditorHost />)).toBe(''); flag.ready = true; });
  it('shows a loading line with the flag on', () => { flag.enabled = true; expect(renderToStaticMarkup(<PageEditorHost />)).toContain('Loading your page editor'); });
});
