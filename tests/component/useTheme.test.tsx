// G10: useTheme() gives the Parent palette by default and the Coach palette inside the Coach provider.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ThemeProvider, coachColors, useTheme } from '../../src/ui/coachTheme';
import { prototypeColors } from '../../src/ui/prototypeTheme';
const Probe = () => <i>{useTheme().sun}</i>;
describe('useTheme', () => {
  it('defaults to the Parent palette', () => expect(renderToStaticMarkup(<Probe />)).toContain(prototypeColors.sun));
  it('returns the Coach palette inside ThemeProvider', () => expect(renderToStaticMarkup(<ThemeProvider value={coachColors}><Probe /></ThemeProvider>)).toContain('#F2D58A'));
});
