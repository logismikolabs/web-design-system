// Smoke tests: every catalogued component registers, renders shadow
// content, and the interactive core behaves (button, tabs, accordion,
// dialog, pagination, form controls, formatters).
import { describe, expect, it } from 'vitest';
import { COMPONENTS, COMPONENT_TAGS } from '../src/catalogue.js';
import '../src/index.js';

function render(tag: string, attrs: Record<string, string> = {}, html = ''): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (html) el.innerHTML = html;
  document.body.appendChild(el);
  return el;
}

describe('catalogue', () => {
  it('ships at least 150 components', () => {
    expect(COMPONENTS.length).toBeGreaterThanOrEqual(150);
  });

  it('has unique tags', () => {
    expect(new Set(COMPONENT_TAGS).size).toBe(COMPONENT_TAGS.length);
  });

  it('registers every catalogued element', () => {
    for (const tag of COMPONENT_TAGS) {
      expect(customElements.get(tag), tag).toBeDefined();
    }
  });

  it('renders shadow content for every component', () => {
    for (const tag of COMPONENT_TAGS) {
      const el = render(tag, { icon: 'check', label: 'Sample', value: '1' }, 'Sample content');
      expect(el.shadowRoot, tag).not.toBeNull();
      expect(el.shadowRoot!.innerHTML.length, tag).toBeGreaterThan(0);
      el.remove();
    }
  });
});

describe('interactive behaviour', () => {
  it('button renders a native button and respects href', () => {
    const btn = render('ll-button', {}, 'Save');
    const slot = btn.shadowRoot!.querySelector('slot:not([name])') as HTMLSlotElement;
    expect(slot.assignedNodes().map((n) => n.textContent).join('')).toContain('Save');
    btn.remove();
    const link = render('ll-button', { href: 'https://example.com' }, 'Go');
    expect(link.shadowRoot!.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
    link.remove();
  });

  it('toggle button flips aria-pressed and emits ll-toggle', () => {
    const el = render('ll-toggle-button', {}, 'Filter');
    let pressed: boolean | undefined;
    el.addEventListener('ll-toggle', (e) => { pressed = (e as CustomEvent).detail.pressed; });
    el.shadowRoot!.querySelector('button')!.click();
    expect(pressed).toBe(true);
    expect(el.shadowRoot!.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
    el.remove();
  });

  it('tabs select panels by click', () => {
    const host = render('ll-tabs', {}, `
      <ll-tab slot="tab" selected>First</ll-tab>
      <ll-tab slot="tab">Second</ll-tab>
      <ll-tab-panel slot="panel" selected>Panel one</ll-tab-panel>
      <ll-tab-panel slot="panel">Panel two</ll-tab-panel>`);
    const tabs = [...host.querySelectorAll('ll-tab')];
    (tabs[1] as HTMLElement).shadowRoot!.querySelector('button')!.dispatchEvent(new Event('click', { bubbles: true, composed: true }));
    host.dispatchEvent(new Event('click', { bubbles: true, composed: true }));
    // Parent listens on the host for clicks bubbling from shadow buttons.
    (tabs[1] as HTMLElement).shadowRoot!.querySelector('button')!.click();
    const panels = [...host.querySelectorAll('ll-tab-panel')];
    expect(panels[1].hasAttribute('selected')).toBe(true);
    host.remove();
  });

  it('accordion item toggles aria-expanded', () => {
    const el = render('ll-accordion-item', {}, '<span slot="title">Section</span>Body');
    const btn = el.shadowRoot!.querySelector('button')!;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    btn.click();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    el.remove();
  });

  it('dialog opens and closes', () => {
    const el = render('ll-dialog', { label: 'Confirm' }, 'Are you sure?');
    const dialog = el.shadowRoot!.querySelector('dialog') as HTMLDialogElement;
    (el as unknown as { show(): void }).show();
    expect(dialog.hasAttribute('open') || dialog.open).toBe(true);
    (el as unknown as { close(): void }).close();
    expect(dialog.open).toBe(false);
    el.remove();
  });

  it('pagination emits ll-pagechange', () => {
    const el = render('ll-pagination', { total: '5', page: '2' });
    let page: number | undefined;
    el.addEventListener('ll-pagechange', (e) => { page = (e as CustomEvent).detail.page; });
    el.shadowRoot!.querySelector<HTMLButtonElement>('[data-act="next"]')!.click();
    expect(page).toBe(3);
    el.remove();
  });

  it('input holds its value and validates required', () => {
    const el = render('ll-input', { label: 'Name', required: '', placeholder: 'Ada' });
    const input = el.shadowRoot!.querySelector('input')!;
    expect(input.placeholder).toBe('Ada');
    input.dispatchEvent(new Event('blur'));
    expect(el.shadowRoot!.querySelector('.error')!.classList.contains('show')).toBe(true);
    el.remove();
  });

  it('format-bytes renders human sizes', () => {
    const el = render('ll-format-bytes', { value: '1536' });
    expect(el.shadowRoot!.textContent).toContain('1.5 KB');
    el.remove();
  });

  it('format-number renders grouped currency', () => {
    const el = render('ll-format-number', { value: '1234.5', style: 'currency', currency: 'USD', locale: 'en-US' });
    expect(el.shadowRoot!.textContent).toContain('$1,234.50');
    el.remove();
  });

  it('copy button emits ll-copy', async () => {
    const el = render('ll-copy-button', { text: 'hello' });
    let copied = false;
    el.addEventListener('ll-copy', () => { copied = true; });
    el.shadowRoot!.querySelector('button')!.click();
    expect(copied).toBe(true);
    el.remove();
  });
});
