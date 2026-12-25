// QA-DEF-13376: nobody is asked for a specialisation; it is read from what the coach already calls their classes.
import { describe, expect, it } from 'vitest';
import { specialisationFrom } from '../src/v6/look/specialisation';

describe('the specialisation read from class names', () => {
  it('a watercolour or kathak coach gets their own', () => {
    expect(specialisationFrom('painting', ['Watercolour · Ages 5–7'])).toBe('watercolour'); // watercolour is a specialisation of Painting since it has its own course
    expect(specialisationFrom('dance', ['Kathak beginners'])).toBe('kathak');
  });
  it('the one most classes name wins', () => expect(specialisationFrom('drawing', ['Mandala art', 'Sketching juniors', 'Sketching seniors'])).toBe('sketching'));
  it('another subject’s specialisation is not taken', () => expect(specialisationFrom('football', ['Watercolour club'])).toBeUndefined());
  it('plain or missing names give none', () => { expect(specialisationFrom('drawing', ['Beginners', ''])).toBeUndefined(); expect(specialisationFrom('drawing', [])).toBeUndefined(); });
});
