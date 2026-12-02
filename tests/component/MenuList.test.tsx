import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MenuList } from '../../src/ui/MenuList';
import { MENU_ROWS, NEW_IN_V3 } from '../../src/ui/menuRows';

const html = (rows = MENU_ROWS) => renderToStaticMarkup(<MenuList rows={rows} onOpen={() => {}} />);
describe('MenuList', () => {
  it('renders avatar initial, title, subtitle and chevron per row, with the title as the accessible name', () => {
    const h = html([MENU_ROWS[0]]);
    expect(h).toContain('aria-label="Reports"');
    expect(h).toContain('>R<');
    expect(h).toContain('>Reports<');
    expect(h).toContain('>Attendance, enrolment, fees, updates<');
    expect(h).toContain('>›<');
  });
  it('marks rows that are not built yet with a visible tag, but keeps them tappable', () => {
    const h = html(NEW_IN_V3.filter(r => r.key === 'waitlist'));
    expect(h).toContain('Not built yet');
    expect(h).not.toContain('aria-disabled="true"');
  });
  it('does not tag built rows', () => { expect(html(MENU_ROWS.filter(r => r.key === 'profile'))).not.toContain('Not built yet'); });
});
