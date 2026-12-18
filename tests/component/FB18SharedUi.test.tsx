// @vitest-environment happy-dom
// FB18 lane A: shared EditableBox + SmallBackButton. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditableBox } from '../../src/ui/EditableBox';
import { SmallBackButton } from '../../src/ui/SmallBackButton';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };

describe('EditableBox', () => {
  it('shows the pre-filled value and an edit control labelled by editLabel', async () => {
    await act(async () => { root.render(<EditableBox value="Asha Rao" editLabel="Edit name" label="Name" />); });
    expect(host.textContent).toContain('Asha Rao');
    expect(host.textContent).toContain('Name');
    expect(host.querySelector('[aria-label="Edit name"]')).not.toBeNull();
  });
  it('tapping the pencil calls onEdit once', async () => {
    const onEdit = vi.fn();
    await act(async () => { root.render(<EditableBox value="Asha Rao" editLabel="Edit name" onEdit={onEdit} />); });
    await click(host.querySelector('[aria-label="Edit name"]')!);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
  it('renders children in place of nothing and an empty value without crashing', async () => {
    await act(async () => { root.render(<EditableBox value="" editLabel="Edit city" onEdit={() => {}}><span>extra</span></EditableBox>); });
    expect(host.textContent).toContain('extra');
    expect(host.querySelector('[aria-label="Edit city"]')).not.toBeNull();
  });
  it('pencil has a 44 px hit area', async () => {
    await act(async () => { root.render(<EditableBox value="x" editLabel="Edit x" onEdit={() => {}} />); });
    const el = host.querySelector('[aria-label="Edit x"]') as HTMLElement;
    expect(getComputedStyle(el).width).toBe('44px');
    expect(getComputedStyle(el).height).toBe('44px');
  });
});

describe('SmallBackButton', () => {
  it('has the accessible label Back by default and calls onPress', async () => {
    const onPress = vi.fn();
    await act(async () => { root.render(<SmallBackButton onPress={onPress} />); });
    const b = host.querySelector('[aria-label="Back"]')!;
    expect(b).not.toBeNull();
    await click(b);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('accepts a custom label and keeps a 44 px target', async () => {
    await act(async () => { root.render(<SmallBackButton onPress={() => {}} label="Back to setup" />); });
    const el = host.querySelector('[aria-label="Back to setup"]') as HTMLElement;
    expect(el).not.toBeNull();
    expect(getComputedStyle(el).width).toBe('44px');
  });
});
