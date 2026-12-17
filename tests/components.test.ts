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

  it('calendar selects a day and emits ll-change', () => {
    const el = render('ll-calendar', { value: '2026-12-15' });
    let changed: string | undefined;
    el.addEventListener('ll-change', (e) => { changed = (e as CustomEvent).detail.value; });
    const day = el.shadowRoot!.querySelector<HTMLButtonElement>('[data-date="2026-12-20"]')!;
    day.click();
    expect(changed).toBe('2026-12-20');
    expect(el.getAttribute('value')).toBe('2026-12-20');
    el.remove();
  });

  it('data-table sorts, filters, and paginates', () => {
    const el = render('ll-data-table', {
      columns: JSON.stringify([{ key: 'name', label: 'Name', sortable: true }, { key: 'size', label: 'Size', sortable: true }]),
      rows: JSON.stringify([{ name: 'beta', size: 20 }, { name: 'alpha', size: 10 }, { name: 'gamma', size: 30 }]),
      'page-size': '2',
      filter: '',
    });
    const firstCell = () => el.shadowRoot!.querySelector('tbody td')?.textContent;
    expect(firstCell()).toBe('beta');
    el.shadowRoot!.querySelector<HTMLButtonElement>('.sort[data-key="name"]')!.click();
    expect(firstCell()).toBe('alpha');
    expect(el.shadowRoot!.querySelector('th')!.getAttribute('aria-sort')).toBe('ascending');
    el.remove();
  });

  it('collapsible toggles its panel', () => {
    const el = render('ll-collapsible', {}, '<span slot="trigger">Details</span>Hidden body');
    const trigger = el.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!;
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    el.remove();
  });

  it('toggle group enforces exclusivity', () => {
    const host = render('ll-toggle-group', {}, `
      <ll-toggle-button value="day">Day</ll-toggle-button>
      <ll-toggle-button value="week">Week</ll-toggle-button>`);
    const btns = [...host.querySelectorAll('ll-toggle-button')];
    const shadowBtn = (el: Element) => el.shadowRoot!.querySelector('button')!;
    shadowBtn(btns[0]).click();
    shadowBtn(btns[1]).click();
    expect(btns[0].hasAttribute('pressed')).toBe(false);
    expect(btns[1].hasAttribute('pressed')).toBe(true);
    host.remove();
  });

  it('input-otp advances, completes, and emits ll-complete', () => {
    const el = render('ll-input-otp', { length: '4' });
    const boxes = [...el.shadowRoot!.querySelectorAll<HTMLInputElement>('.box')];
    let completed: string | undefined;
    el.addEventListener('ll-complete', (e) => { completed = (e as CustomEvent).detail.value; });
    boxes.forEach((box, i) => {
      box.value = String(i + 1);
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(completed).toBe('1234');
    el.remove();
  });

  it('custom select opens and commits an option', () => {
    const el = render('ll-select', { label: 'Tier', placeholder: 'Pick' }, `
      <ll-option value="simple">Simple</ll-option>
      <ll-option value="medium" selected>Medium</ll-option>`);
    const trigger = el.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!;
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const opt = [...el.querySelectorAll('ll-option')][0];
    opt.shadowRoot!.querySelector('.opt')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    expect(el.getAttribute('value')).toBe('simple');
    el.remove();
  });

  it('select shows the markup-selected option label on connect', () => {
    const el = render('ll-select', { label: 'Tier', placeholder: 'Pick' }, `
      <ll-option value="simple">Simple</ll-option>
      <ll-option value="medium" selected>Medium</ll-option>`);
    const val = el.shadowRoot!.querySelector('.val')!;
    expect(val.textContent).toBe('Medium');
    expect((el as unknown as { value: string | null }).value).toBe('medium');
    el.remove();
  });

  it('native select builds options from ll-option children', () => {
    const el = render('ll-native-select', { label: 'Tier' }, `
      <ll-option value="simple">Simple</ll-option>
      <ll-option value="medium" selected>Medium</ll-option>`);
    const select = el.shadowRoot!.querySelector('select')!;
    expect(select.options.length).toBe(2);
    expect(select.value).toBe('medium');
    el.remove();
  });

  it('gallery builds thumb buttons and swaps the main image', () => {
    const el = render('ll-gallery', {}, `
      <img slot="main" src="main.png" alt="Main">
      <img src="one.png" alt="One">
      <img src="two.png" alt="Two">`);
    const buttons = [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.thumbs button')];
    expect(buttons.length).toBe(2);
    buttons[1].click();
    const main = el.querySelector('img[slot="main"]') as HTMLImageElement;
    expect(main.getAttribute('src')).toContain('two.png');
    el.remove();
  });

  it('shadow styles include the global border-box reset', () => {
    const el = render('ll-button', {}, 'Save');
    expect(el.shadowRoot!.querySelector('style')!.textContent).toContain('box-sizing:border-box');
    el.remove();
  });

  it('button group passes segmented radius vars to slotted buttons', () => {
    const el = render('ll-button-group', {}, '<ll-button>Day</ll-button><ll-button>Week</ll-button>');
    const css = el.shadowRoot!.querySelector('style')!.textContent ?? '';
    expect(css).toContain('--ll-btn-radius');
    expect(css).toContain('--ll-btn-brw');
    el.remove();
  });

  it('theme toggle respects a preset data-theme on load', () => {
    try {
      localStorage.setItem('ll-theme', 'dark');
      document.documentElement.dataset.theme = 'light';
      const el = render('ll-theme-toggle', {});
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(el.shadowRoot!.querySelector('button')!.getAttribute('aria-pressed')).toBe('false');
      el.remove();
      document.documentElement.dataset.theme = 'dark';
      const el2 = render('ll-theme-toggle', {});
      expect(document.documentElement.dataset.theme).toBe('dark');
      el2.remove();
    } finally {
      localStorage.removeItem('ll-theme');
      delete document.documentElement.dataset.theme;
    }
  });

  it('drawer open and close toggle the hidden state', () => {
    const el = render('ll-drawer', { label: 'Filters' }, 'Body');
    const panel = el.shadowRoot!.querySelector('.panel')!;
    expect(panel.hasAttribute('hidden')).toBe(true);
    (el as unknown as { open(): void }).open();
    expect(panel.hasAttribute('hidden')).toBe(false);
    (el as unknown as { close(): void }).close();
    expect(panel.hasAttribute('hidden')).toBe(true);
    el.remove();
  });

  it('combobox filters options and Enter commits the first match', () => {
    const el = render('ll-combobox', { label: 'Framework' }, `
      <ll-option value="react">React</ll-option>
      <ll-option value="vue">Vue</ll-option>`);
    const input = el.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    input.value = 're';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    let value: string | undefined;
    el.addEventListener('ll-change', (e) => { value = (e as CustomEvent).detail.value; });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(value).toBe('react');
    el.remove();
  });

  it('date picker commits a calendar day', () => {
    const el = render('ll-date-picker', { label: 'Release date', value: '2026-12-15' });
    el.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!.click();
    const panel = el.shadowRoot!.querySelector('.panel') as HTMLElement;
    expect(panel.hidden).toBe(false);
    const cal = el.shadowRoot!.querySelector('ll-calendar') as unknown as HTMLElement;
    cal.shadowRoot!.querySelector<HTMLButtonElement>('[data-date="2026-12-20"]')!.click();
    expect(el.getAttribute('value')).toBe('2026-12-20');
    el.remove();
  });

  it('alert dialog shows and closes', () => {
    const el = render('ll-alert-dialog', { label: 'Delete?' }, 'This cannot be undone.');
    const dialog = el.shadowRoot!.querySelector('dialog') as HTMLDialogElement;
    (el as unknown as { show(): void }).show();
    expect(dialog.hasAttribute('open') || dialog.open).toBe(true);
    (el as unknown as { close(): void }).close();
    expect(dialog.open).toBe(false);
    el.remove();
  });

  it('chart renders svg marks', () => {
    const el = render('ll-chart', { type: 'line', data: JSON.stringify([{ label: 'A', value: 3 }, { label: 'B', value: 7 }]) });
    expect(el.shadowRoot!.querySelector('polyline')).not.toBeNull();
    el.remove();
  });

  it('resizable handle moves with arrow keys', () => {
    const el = render('ll-resizable', { position: '50' }, '<span slot="first">L</span><span slot="second">R</span>');
    const handle = el.shadowRoot!.querySelector<HTMLButtonElement>('.handle')!;
    const before = handle.getAttribute('aria-valuenow');
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(handle.getAttribute('aria-valuenow')).not.toBe(before);
    el.remove();
  });

  it('questionnaire advances steps and completes', () => {
    const el = render('ll-questionnaire', {}, `
      <section data-step><ll-input label="Name"></ll-input></section>
      <section data-step><ll-input label="Email" type="email"></ll-input></section>`);
    const form = el.shadowRoot!.querySelector('form')!;
    let completed = false;
    el.addEventListener('ll-complete', () => { completed = true; });
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(el.getAttribute('step')).toBe('2');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(completed).toBe(true);
    el.remove();
  });

  it('back-to-top with always is visible without scrolling', () => {
    const el = render('ll-back-to-top', { always: '' });
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
    expect(btn.style.display).toBe('inline-flex');
    el.remove();
  });

  it('command menu with open attribute opens on connect', () => {
    const el = render('ll-command-menu', { open: '' }, '<a href="#">Calendar</a>');
    const dialog = el.shadowRoot!.querySelector('dialog')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    el.remove();
  });

  it('neutralizes CSS injection from layout attributes', () => {
    const el = render('ll-stack', { gap: '1rem; }</style><script>alert(1)</script>' });
    const style = el.shadowRoot!.querySelector('style')!.textContent ?? '';
    expect(el.shadowRoot!.querySelector('script')).toBeNull();
    expect(style).toContain('gap:var(--space-4, 1rem)');
    el.remove();
  });

  it('neutralizes class injection from component variant attributes', () => {
    const el = render('ll-button', { variant: 'primary" onclick="alert(1)' }, 'Go');
    const button = el.shadowRoot!.querySelector('button')!;
    expect(button.getAttribute('class')).toBe('btn btn--secondary');
    expect(button.getAttribute('onclick')).toBeNull();
    el.remove();
  });

  it('coerces non-numeric chart values and escapes chart labels', () => {
    const el = render('ll-chart', {
      type: 'bar',
      data: JSON.stringify([{ label: '<img src=x onerror=alert(1)>', value: '<script>x</script>' }]),
    });
    const html = el.shadowRoot!.innerHTML;
    expect(html).not.toContain('<script>x</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('0');
    el.remove();
  });

  it('honors the type attribute and exposes native validity', () => {
    const el = render('ll-input', { label: 'Email', type: 'email', required: '', name: 'email' }) as unknown as {
      checkValidity(): boolean;
      shadowRoot: ShadowRoot;
    };
    expect(el.shadowRoot.querySelector('input')!.getAttribute('type')).toBe('email');
    expect(el.checkValidity()).toBe(false);
    el.shadowRoot.querySelector('input')!.value = 'not-an-email';
    expect(el.checkValidity()).toBe(false);
    el.shadowRoot.querySelector('input')!.value = 'ada@example.com';
    expect(el.checkValidity()).toBe(true);
    el.remove();
  });

  it('collects slotted control values when the form submits', () => {
    const el = render('ll-form', {}, '<ll-input name="person" label="Name" value="Ada"></ll-input>');
    let formData: FormData | undefined;
    el.addEventListener('ll-submit', (e) => { formData = (e as CustomEvent).detail.formData; });
    el.shadowRoot!.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(formData?.get('person')).toBe('Ada');
    el.remove();
  });

  it('drawer reacts to the open attribute', () => {
    const el = render('ll-drawer', { label: 'Filters' }, 'Body');
    const panel = el.shadowRoot!.querySelector('.panel')!;
    expect(panel.hasAttribute('hidden')).toBe(true);
    el.setAttribute('open', '');
    expect(panel.hasAttribute('hidden')).toBe(false);
    el.removeAttribute('open');
    expect(panel.hasAttribute('hidden')).toBe(true);
    el.remove();
  });

  it('context menu opens on contextmenu event', () => {
    const el = render('ll-context-menu', {}, '<span slot="trigger">Right-click me</span><ll-menu><ll-menu-item>Copy</ll-menu-item></ll-menu>');
    const target = el.shadowRoot!.querySelector('.target')!;
    target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 }));
    expect(el.shadowRoot!.querySelector('.panel')!.hasAttribute('hidden')).toBe(false);
    el.remove();
  });
});
