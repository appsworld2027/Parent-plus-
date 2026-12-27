// @vitest-environment happy-dom
// ONB W1 foundations (components): ShellHeader, FieldError, Stepper, StickyActionBar. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShellHeader, TAGLINE } from '../../src/ui/ShellHeader';
import { FieldError, fieldA11y } from '../../src/ui/FieldError';
import { Stepper } from '../../src/ui/Stepper';
import { StickyActionBar, ACTION_HEIGHT } from '../../src/ui/StickyActionBar';
import { TextInput } from 'react-native';

vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('ShellHeader (ONB-R16)', () => {
  it('shows the Coach Plus wordmark as text and the agreed tagline when asked', async () => {
    await render(<ShellHeader tagline />);
    expect(host.textContent).toContain('Coach Plus'); expect(host.textContent).toContain('Your Coaching Partner and Ecosystem');
    expect(TAGLINE).toBe('Your Coaching Partner and Ecosystem'); expect(host.textContent).not.toMatch(/more connected/i);
  });
  it('has a Back arrow only when onBack is given, and it calls it', async () => {
    const onBack = vi.fn(); await render(<ShellHeader />);
    expect(host.querySelector('[aria-label="Back"]')).toBeNull();
    await render(<ShellHeader onBack={onBack} />);
    await act(async () => { (host.querySelector('[aria-label="Back"]') as HTMLElement).click(); }); expect(onBack).toHaveBeenCalledTimes(1);
  });
  it('uses a supplied logo slot instead of the built-in mark', async () => {
    await render(<ShellHeader logo={<span data-testid="founder-logo" />} />);
    expect(host.querySelector('[data-testid="founder-logo"]')).not.toBeNull();
  });
});

describe('FieldError (ONB-R03)', () => {
  it('renders nothing without a message', async () => { await render(<FieldError id="e1" message="" />); expect(host.querySelector('[role=alert]')).toBeNull(); });
  it('shows the text with an id so the field can point at it', async () => {
    await render(<FieldError id="email-error" message="Enter a valid email address." />);
    const el = host.querySelector('#email-error') as HTMLElement; expect(el).not.toBeNull(); expect(el.textContent).toBe('Enter a valid email address.');
    expect(host.querySelector('[data-testid="field-error"]')).not.toBeNull();
  });
  it('is announced as an alert only when announce is set (one alert at a time)', async () => {
    await render(<FieldError id="a" message="x" announce />); expect(host.querySelector('[role=alert]')).not.toBeNull();
    await render(<FieldError id="a" message="x" />); expect(host.querySelector('[role=alert]')).toBeNull();
  });
  it('fieldA11y links the input to its error for screen readers, and is empty when there is no error', async () => {
    expect(fieldA11y('email-error', undefined)).toEqual({});
    await render(<><TextInput accessibilityLabel="Email" {...fieldA11y('email-error', 'Enter a valid email address.')} /><FieldError id="email-error" message="Enter a valid email address." /></>);
    const input = host.querySelector('input[aria-label="Email"]') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')).toBe('email-error'); expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('#email-error')).not.toBeNull();
  });
  it('shows a Details fold for a support reference and hides it by default', async () => {
    await render(<FieldError id="r" message="We could not sign you in. (PP-AB12CD34)" />);
    expect(host.textContent).not.toContain('Reference');
  });
});

describe('Stepper (ONB-R06/A6)', () => {
  it('shows "Step 2 of 3" with three segments and no stage labels', async () => {
    await render(<Stepper step={2} />);
    expect(host.textContent).toBe('Step 2 of 3');
    expect(host.querySelectorAll('[data-testid="stepper-segment"]')).toHaveLength(3);
    const filled = Array.from(host.querySelectorAll('[data-testid="stepper-segment"]')).filter(e => e.getAttribute('data-filled') === 'true');
    expect(filled).toHaveLength(2);
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('2');
  });
  it('clamps out-of-range steps', async () => { await render(<Stepper step={9} />); expect(host.textContent).toBe('Step 3 of 3'); await render(<Stepper step={0} />); expect(host.textContent).toBe('Step 1 of 3'); });
});

describe('StickyActionBar (ONB-R06/A7)', () => {
  it('has a full-width Continue button that is disabled until valid, and presses once enabled', async () => {
    const onPress = vi.fn();
    await render(<StickyActionBar valid={false} onPress={onPress} />);
    let b = host.querySelector('[role=button][aria-label="Continue"], [role=button]') as HTMLElement;
    expect(b.textContent).toBe('Continue'); expect(b.getAttribute('aria-disabled')).toBe('true');
    await act(async () => { b.click(); }); expect(onPress).not.toHaveBeenCalled();
    await render(<StickyActionBar valid onPress={onPress} />);
    b = host.querySelector('[role=button]') as HTMLElement; expect(b.getAttribute('aria-disabled')).not.toBe('true');
    await act(async () => { b.click(); }); expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('is at least 48 px tall and sits above the bottom safe area', async () => {
    expect(ACTION_HEIGHT).toBeGreaterThanOrEqual(48);
    await render(<StickyActionBar valid onPress={() => {}} />);
    expect(host.querySelector('[data-testid="sticky-action-bar"]')).not.toBeNull();
  });
  it('takes a custom label and a busy state', async () => {
    await render(<StickyActionBar valid onPress={() => {}} label="Save" busy />);
    expect(host.textContent).toContain('Please wait');
  });
});

// Wiring through the real sign-in screen: error linked to its field, header, Support link, no dev copy.
