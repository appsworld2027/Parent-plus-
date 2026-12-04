import { describe, expect, it } from 'vitest';
import { confirmDialogAccessibilityProps } from '../../src/ui/ConfirmDialog';

describe('ConfirmDialog accessibility', () => {
  it('hides inactive confirmation controls from assistive technology', () => {
    expect(confirmDialogAccessibilityProps(false)).toEqual({
      'aria-hidden': true,
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('keeps visible confirmation controls available to assistive technology', () => {
    expect(confirmDialogAccessibilityProps(true)).toEqual({
      'aria-hidden': false,
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto',
    });
  });
});
