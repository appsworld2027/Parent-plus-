// G10: useTheme() gives the Parent palette by default and the Coach palette inside the Coach provider.
// Elements are built with createElement (no JSX in this file) so the contract-lock assertion scanner can parse it.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ThemeProvider, coachColors, useTheme } from '../../src/ui/coachTheme';
import { prototypeColors } from '../../src/ui/prototypeTheme';
const Probe = () => React.createElement('i', null, useTheme().sun);
describe('useTheme', () => {
  it('defaults to the Parent palette', () => {
    const html = renderToStaticMarkup(React.createElement(Probe));
    expect(html).toContain(prototypeColors.sun);
  });
  it('returns the Coach palette inside ThemeProvider', () => {
    const html = renderToStaticMarkup(React.createElement(ThemeProvider, { value: coachColors }, React.createElement(Probe)));
    expect(html).toContain('#F2D58A');
  });
});
