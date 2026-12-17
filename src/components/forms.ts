import { BaseElement, COLOR, FONT, attachInternals, defineElement, escapeHtml, setFormValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

const fieldCss = `
  *{box-sizing:border-box}
  .field{display:grid;gap:6px;font-family:${FONT.sans};color:${COLOR.ink}}
  .label-text{font-weight:600;font-size:var(--text-14,14px)}
  .help{font-size:var(--text-13,13px);color:${COLOR.slate}}
  .help:empty,.label-text:empty{display:none}
  .error{font-size:var(--text-13,13px);color:var(--color-danger-dark,#b91c1c);display:none}
  .error.show{display:block}
  input:not([type="checkbox"]):not([type="radio"]),select,textarea{
    font:inherit;line-height:1.2;min-height:var(--touch-target,44px);padding:10px 12px;width:100%;
    border:1px solid ${COLOR.line};border-radius:var(--radius-10,10px);
    background:${COLOR.surface};color:${COLOR.ink};
  }
  textarea{min-height:96px;resize:vertical}
  input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px;border-color:${COLOR.teal}}
  input[aria-invalid="true"]{border-color:${COLOR.danger}}
  input[type="checkbox"],input[type="radio"]{width:20px;height:20px;accent-color:${COLOR.tealDark};flex-shrink:0}
  input[type="color"]{padding:2px;height:44px}
  input[type="file"]{padding:8px 12px}
  input[type="range"]{padding:0;border:none;background:transparent;accent-color:${COLOR.tealDark}}
`;

let errorIdCounter = 0;

class TextInputBase extends HTMLElement {
  static formAssociated = true;
  protected shadow: ShadowRoot;
  protected internals: ElementInternals | null;
  protected input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null = null;
  protected optionsObserver: MutationObserver | null = null;
  #initialized = false;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.internals = attachInternals(this);
  }

  protected controlType(): string { return 'text'; }
  protected controlTag(): string { return 'input'; }
  protected extraAttributes(): string { return ''; }
  protected declaredType(): string {
    const explicit = this.getAttribute('type');
    const allowed = ['text', 'email', 'url', 'tel', 'password', 'search', 'number', 'date', 'time', 'datetime-local', 'color'];
    return explicit && allowed.includes(explicit) ? explicit : this.controlType();
  }
  protected innerControl(): string {
    if (this.controlTag() === 'textarea') {
      return `<textarea id="c" name="${escapeHtml(this.getAttribute('name') ?? '')}" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}" ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} rows="${escapeHtml(this.getAttribute('rows') ?? '4')}"></textarea>`;
    }
    if (this.controlTag() === 'select') {
      return `<select id="c" name="${escapeHtml(this.getAttribute('name') ?? '')}" ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''}></select>`;
    }
    return `<input id="c" type="${this.declaredType()}" name="${escapeHtml(this.getAttribute('name') ?? '')}" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? '')}" ${this.extraAttributes()} ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} ${this.hasAttribute('readonly') ? 'readonly' : ''}>`;
  }

  connectedCallback(): void {
    if (this.#initialized) {
      if (this.optionsObserver && this.input instanceof HTMLSelectElement) {
        this.optionsObserver.observe(this, { childList: true });
      }
      this.pushFormValue();
      return;
    }
    errorIdCounter += 1;
    const errorId = `err-${errorIdCounter}`;
    const labelText = this.getAttribute('label') ?? '';
    const labelHtml = labelText
      ? `<span class="label-text" id="lbl">${escapeHtml(labelText)}</span>`
      : `<span class="label-text" id="lbl"><slot name="label"></slot></span>`;
    this.shadow.innerHTML = `<style>${fieldCss}${extraCss}</style>
      <label class="field">${labelHtml}${this.innerControl()}
        <span class="help"><slot name="help"></slot></span>
        <span class="error" id="${errorId}" role="alert"></span>
      </label>`;
    this.input = this.shadow.querySelector('#c');
    if (this.input instanceof HTMLSelectElement) {
      this.buildSelectOptions();
      this.optionsObserver = new MutationObserver(() => this.buildSelectOptions());
      this.optionsObserver.observe(this, { childList: true });
    }
    this.syncValue();
    this.input?.addEventListener('input', () => this.onInput());
    this.input?.addEventListener('blur', () => this.validate());
    this.#initialized = true;
  }

  attributeChangedCallback(name: string): void {
    if (!this.#initialized || !this.input) return;
    if (name === 'value') {
      const isFile = this.input instanceof HTMLInputElement && this.input.type === 'file';
      const value = this.getAttribute('value');
      if (value !== null && !isFile) this.input.value = value;
      this.pushFormValue();
    } else if (name === 'disabled') {
      this.input.toggleAttribute('disabled', this.hasAttribute('disabled'));
    } else if (name === 'placeholder') {
      this.input.setAttribute('placeholder', this.getAttribute('placeholder') ?? '');
    } else if (name === 'name') {
      this.input.setAttribute('name', this.getAttribute('name') ?? '');
    }
  }

  formResetCallback(): void {
    if (!this.input) return;
    this.input.value = this.getAttribute('value') ?? '';
    this.pushFormValue();
  }

  formDisabledCallback(disabled: boolean): void {
    this.toggleAttribute('disabled', disabled);
    this.input?.toggleAttribute('disabled', disabled);
  }

  // Slotted <option> elements do not render inside a shadow-root <select>
  // in Chrome, so mirror light-DOM option children (native <option> or
  // ll-option elements) into real option elements on connect and whenever
  // the option set changes.
  protected buildSelectOptions(): void {
    const select = this.input as HTMLSelectElement | null;
    if (!select) return;
    const wanted = this.getAttribute('value');
    const kids = [...this.querySelectorAll('option, ll-option')];
    select.replaceChildren(...kids.map((k) => {
      const opt = document.createElement('option');
      opt.value = k.getAttribute('value') ?? k.textContent?.trim() ?? '';
      opt.textContent = k.getAttribute('label') ?? k.textContent?.trim() ?? '';
      opt.disabled = k.hasAttribute('disabled');
      opt.selected = k.hasAttribute('selected') || (wanted !== null && opt.value === wanted);
      return opt;
    }));
    this.pushFormValue();
  }

  disconnectedCallback(): void {
    this.optionsObserver?.disconnect();
  }

  protected syncValue(): void {
    if (this.input && 'value' in this.input) {
      const isFile = this.input instanceof HTMLInputElement && this.input.type === 'file';
      const v = this.getAttribute('value');
      if (v !== null && !isFile) this.input.value = v;
    }
    this.pushFormValue();
  }

  protected pushFormValue(): void {
    setFormValue(this.internals, this.input && 'value' in this.input ? (this.input.value || null) : null);
    this.syncValidity();
  }

  protected syncValidity(): void {
    const el = this.input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (!el || !('validity' in el) || !this.internals) return;
    try {
      if (el.validity.valid) {
        this.internals.setValidity({});
      } else {
        this.internals.setValidity(
          {
            valueMissing: el.validity.valueMissing,
            typeMismatch: el.validity.typeMismatch,
            patternMismatch: el.validity.patternMismatch,
            tooLong: el.validity.tooLong,
            tooShort: el.validity.tooShort,
            rangeUnderflow: el.validity.rangeUnderflow,
            rangeOverflow: el.validity.rangeOverflow,
            stepMismatch: el.validity.stepMismatch,
            badInput: el.validity.badInput,
            customError: el.validity.customError,
          },
          el.validationMessage,
          el,
        );
      }
    } catch {
      // ElementInternals validity is progressive enhancement.
    }
  }

  checkValidity(): boolean {
    return this.validate();
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  get formValue(): string | FormData | null {
    const input = this.input as HTMLInputElement | null;
    if (input instanceof HTMLInputElement && input.type === 'checkbox') {
      return input.checked ? input.value || 'on' : null;
    }
    return this.input && 'value' in this.input ? (this.input.value || null) : null;
  }

  protected onInput(): void {
    this.pushFormValue();
    this.clearError();
  }

  protected validate(): boolean {
    const el = this.input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (!el || !('validity' in el)) return true;
    this.syncValidity();
    const errorEl = this.shadow.querySelector('.error') as HTMLElement | null;
    if (!el.validity.valid) {
      el.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = el.validationMessage;
        errorEl.classList.add('show');
      }
      return false;
    }
    this.clearError();
    return true;
  }

  protected clearError(): void {
    this.input?.removeAttribute('aria-invalid');
    this.shadow.querySelector('.error')?.classList.remove('show');
  }

  static get observedAttributes(): string[] { return ['value', 'disabled', 'placeholder', 'name']; }
}

class TextInput extends TextInputBase {
  protected controlType(): string { return 'text'; }
}
class Textarea extends TextInputBase {
  protected controlTag(): string { return 'textarea'; }
}
class NativeSelect extends TextInputBase {
  protected controlTag(): string { return 'select'; }
}

// Option value/label are read from attributes and text directly, not via
// the Option class getters: inside a parsed page the select can connect
// before its ll-option children have upgraded, so prototype getters may
// not exist yet when the initial sync runs.
function optionValueOf(el: Element): string {
  return el.getAttribute('value') ?? el.textContent?.trim() ?? '';
}
function optionLabelOf(el: Element): string {
  return el.getAttribute('label') ?? el.textContent?.trim() ?? '';
}
function setOptionSelected(el: Element, selected: boolean): void {
  el.toggleAttribute('selected', selected);
  el.shadowRoot?.querySelector('.opt')?.setAttribute('aria-selected', String(selected));
}

class Option extends BaseElement {
  connectedCallback(): void {
    const selected = this.hasAttribute('selected');
    const disabled = this.hasAttribute('disabled');
    this.render(`<div class="opt" role="option" id="${escapeHtml(this.id || '')}" aria-selected="${selected}" aria-disabled="${disabled}"><slot></slot></div>`, `
      :host{display:block}
      .opt{display:flex;align-items:center;gap:8px;min-height:var(--touch-target,44px);padding:8px 12px;border-radius:8px;font-family:${FONT.sans};font-size:var(--text-14,14px);color:${COLOR.ink};cursor:pointer}
      .opt:hover,.opt.active{background:${COLOR.mist}}
      .opt[aria-disabled="true"]{opacity:.45;pointer-events:none}
      .opt[aria-selected="true"]{font-weight:700;color:${COLOR.tealDark}}
    `);
  }
  get optionValue(): string { return this.getAttribute('value') ?? this.textContent?.trim() ?? ''; }
  get optionLabel(): string { return this.getAttribute('label') ?? this.textContent?.trim() ?? ''; }
  set selected(v: boolean) {
    this.toggleAttribute('selected', v);
    this.shadow.querySelector('.opt')?.setAttribute('aria-selected', String(v));
  }
  get selected(): boolean { return this.hasAttribute('selected'); }
}

const listboxCss = `
  .panel{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:var(--z-overlay,200);background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:12px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:6px;max-height:260px;overflow-y:auto}
  .panel[hidden]{display:none}
`;

class Select extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  #value: string | null = null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
  }
  connectedCallback(): void {
    const labelText = this.getAttribute('label') ?? '';
    const placeholder = this.getAttribute('placeholder') ?? 'Select…';
    this.render(`
      <span class="field">
        ${labelText ? `<span class="label-text">${escapeHtml(labelText)}</span>` : ''}
        <span class="wrap">
          <button type="button" class="trigger" aria-haspopup="listbox" aria-expanded="false" ${this.hasAttribute('disabled') ? 'disabled' : ''}>
            <span class="val">${escapeHtml(placeholder)}</span>
            <span class="chev">${iconSvg('chevron-down', 16)}</span>
          </button>
          <span class="panel" role="listbox" hidden><slot></slot></span>
        </span>
        <span class="help"><slot name="help"></slot></span>
      </span>`, `
      :host{display:block;font-family:${FONT.sans};color:${COLOR.ink}}
      .field{display:grid;gap:6px}
      .label-text{font-weight:600;font-size:var(--text-14,14px)}
      .help{font-size:var(--text-13,13px);color:${COLOR.slate}}
      .help:empty{display:none}
      .wrap{position:relative;display:block}
      .trigger{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:var(--touch-target,44px);padding:10px 14px;border:1px solid ${COLOR.line};border-radius:10px;background:${COLOR.surface};color:${COLOR.ink};font:inherit;line-height:1.2;cursor:pointer;text-align:left}
      .trigger:hover{background:${COLOR.mist}}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .trigger[disabled]{opacity:.55;pointer-events:none}
      .chev{display:inline-flex;color:${COLOR.slate};flex-shrink:0;transition:transform .15s ease}
      .trigger[aria-expanded="true"] .chev{transform:rotate(180deg)}
      .val{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .val.placeholder{color:${COLOR.slateLight}}
      ${listboxCss}
    `);
    const trigger = this.query<HTMLButtonElement>('.trigger');
    const panel = this.query('.panel');
    let open = false;
    const options = () => [...this.querySelectorAll('ll-option')] as unknown as Option[];
    const syncFromAttr = () => {
      const wanted = this.getAttribute('value');
      let found: Option | null = null;
      for (const o of options()) {
        // With no value attribute on the select, an ll-option marked
        // selected in markup wins; with one, the matching value wins.
        const match = !found && (wanted !== null
          ? optionValueOf(o) === wanted
          : o.hasAttribute('selected'));
        setOptionSelected(o, match);
        if (match) found = o;
      }
      const valEl = this.query('.val');
      if (valEl) {
        valEl.textContent = found ? optionLabelOf(found) : (this.getAttribute('placeholder') ?? 'Select…');
        valEl.classList.toggle('placeholder', !found);
      }
      this.#value = found ? optionValueOf(found) : null;
      setFormValue(this.#internals, this.#value);
    };
    const setOpen = (v: boolean) => {
      open = v;
      panel?.toggleAttribute('hidden', !v);
      trigger?.setAttribute('aria-expanded', String(v));
      if (v) {
        const sel = options().find((o) => o.hasAttribute('selected')) ?? options()[0];
        sel?.shadowRoot?.querySelector('.opt')?.classList.add('active');
      }
    };
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    this.listenDocument('click', () => setOpen(false));
    this.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Escape') { setOpen(false); trigger?.focus(); }
      if ((ke.key === 'ArrowDown' || ke.key === 'ArrowUp') && !open) { setOpen(true); ke.preventDefault(); }
    });
    this.addEventListener('click', (e) => {
      const opt = (e as MouseEvent).composedPath().find((n) => (n as Element)?.tagName === 'LL-OPTION') as unknown as Option | undefined;
      if (!opt) return;
      const chosen = optionValueOf(opt);
      for (const o of options()) setOptionSelected(o, o === opt);
      this.#value = chosen;
      this.setAttribute('value', chosen);
      setFormValue(this.#internals, chosen);
      const valEl = this.query('.val');
      if (valEl) { valEl.textContent = optionLabelOf(opt); valEl.classList.remove('placeholder'); }
      setOpen(false);
      trigger?.focus();
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value: chosen } }));
    });
    const slot = this.shadow.querySelector('slot');
    slot?.addEventListener('slotchange', syncFromAttr);
    syncFromAttr();
  }
  get value(): string | null { return this.#value; }
}

class Combobox extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
  }
  connectedCallback(): void {
    const labelText = this.getAttribute('label') ?? '';
    this.render(`
      <span class="field">
        ${labelText ? `<span class="label-text">${escapeHtml(labelText)}</span>` : ''}
        <span class="wrap">
          <input type="text" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-autocomplete="list"
            placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}"
            value="${escapeHtml(this.getAttribute('value') ?? '')}"
            ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} autocomplete="off">
          <span class="panel" role="listbox" hidden><slot></slot></span>
        </span>
        <span class="help"><slot name="help"></slot></span>
      </span>`, `
      :host{display:block;font-family:${FONT.sans};color:${COLOR.ink}}
      .field{display:grid;gap:6px}
      .label-text{font-weight:600;font-size:var(--text-14,14px)}
      .help{font-size:var(--text-13,13px);color:${COLOR.slate}}
      .help:empty{display:none}
      .wrap{position:relative;display:block}
      input{width:100%;min-height:var(--touch-target,44px);padding:10px 12px;border:1px solid ${COLOR.line};border-radius:10px;background:${COLOR.surface};color:${COLOR.ink};font:inherit;line-height:1.2}
      input:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      input[disabled]{opacity:.55}
      ${listboxCss}
    `);
    const input = this.query<HTMLInputElement>('input');
    const panel = this.query('.panel');
    const options = () => [...this.querySelectorAll('ll-option')] as unknown as Option[];
    const setOpen = (v: boolean) => {
      panel?.toggleAttribute('hidden', !v);
      input?.setAttribute('aria-expanded', String(v));
    };
    const filter = () => {
      const q = (input?.value ?? '').toLowerCase();
      for (const o of options()) {
        const matches = !q || optionLabelOf(o).toLowerCase().includes(q);
        const host = o as unknown as HTMLElement;
        host.style.display = matches ? '' : 'none';
      }
    };
    input?.addEventListener('focus', () => { filter(); setOpen(true); });
    input?.addEventListener('input', () => {
      filter();
      setOpen(true);
      setFormValue(this.#internals, input.value || null);
    });
    input?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Escape') setOpen(false);
      if (ke.key === 'Enter') {
        const first = options().find((o) => (o as unknown as HTMLElement).style.display !== 'none');
        if (first) {
          const chosen = optionValueOf(first);
          input.value = optionLabelOf(first);
          this.setAttribute('value', chosen);
          setFormValue(this.#internals, chosen);
          this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value: chosen } }));
          setOpen(false);
        }
      }
    });
    this.listenDocument('click', () => setOpen(false));
    this.addEventListener('click', (e) => {
      const opt = (e as MouseEvent).composedPath().find((n) => (n as Element)?.tagName === 'LL-OPTION') as unknown as Option | undefined;
      if (!opt || !input) return;
      const chosen = optionValueOf(opt);
      input.value = optionLabelOf(opt);
      this.setAttribute('value', chosen);
      setFormValue(this.#internals, chosen);
      this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value: chosen } }));
      setOpen(false);
    });
  }
}
class SearchInput extends TextInputBase {
  protected controlType(): string { return 'search'; }
}
class PasswordInput extends TextInputBase {
  protected controlType(): string { return 'password'; }
  protected extraAttributes(): string { return 'autocomplete="current-password"'; }
}
class NumberInput extends TextInputBase {
  protected controlType(): string { return 'number'; }
  protected extraAttributes(): string {
    const min = this.getAttribute('min'); const max = this.getAttribute('max'); const step = this.getAttribute('step');
    return `${min ? `min="${escapeHtml(min)}"` : ''} ${max ? `max="${escapeHtml(max)}"` : ''} ${step ? `step="${escapeHtml(step)}"` : ''}`;
  }
}
class EmailInput extends TextInputBase { protected controlType(): string { return 'email'; } }
class UrlInput extends TextInputBase { protected controlType(): string { return 'url'; } }
class TelInput extends TextInputBase { protected controlType(): string { return 'tel'; } }
class DateInput extends TextInputBase { protected controlType(): string { return 'date'; } }
class TimeInput extends TextInputBase { protected controlType(): string { return 'time'; } }
class DateTimeInput extends TextInputBase { protected controlType(): string { return 'datetime-local'; } }
class ColorInput extends TextInputBase { protected controlType(): string { return 'color'; } }

class CheckboxBase extends TextInputBase {
  protected controlType(): string { return 'checkbox'; }
  protected override innerControl(): string {
    return `<span class="row"><input id="c" type="${this.controlType()}" name="${escapeHtml(this.getAttribute('name') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? 'on')}" ${this.hasAttribute('checked') ? 'checked' : ''} ${this.hasAttribute('disabled') ? 'disabled' : ''}><span class="choice-label"><slot></slot></span></span>`;
  }
  protected override syncValue(): void {
    const input = this.input as HTMLInputElement | null;
    if (input) input.checked = this.hasAttribute('checked');
    this.pushFormValue();
  }
  protected override pushFormValue(): void {
    const input = this.input as HTMLInputElement | null;
    setFormValue(this.internals, input?.checked ? (input.value || 'on') : null);
    this.syncValidity();
  }
  syncChecked(): void {
    const input = this.input as HTMLInputElement | null;
    if (input) input.checked = this.hasAttribute('checked');
    this.pushFormValue();
  }
}
class Checkbox extends CheckboxBase { protected controlType(): string { return 'checkbox'; } }
class Radio extends CheckboxBase {
  protected controlType(): string { return 'radio'; }
  protected override onInput(): void {
    super.onInput();
    const input = this.input as HTMLInputElement | null;
    if (input?.checked) {
      this.setAttribute('checked', '');
      this.dispatchEvent(new CustomEvent('ll-radio-select', { bubbles: true, composed: true, detail: { group: this.closest('ll-radio-group'), radio: this } }));
    }
  }
}

class RadioGroup extends BaseElement {
  connectedCallback(): void {
    this.render('<slot></slot>', `:host{display:block} ::slotted(*) { margin: 0; }`);
    const role = this.getAttribute('role') ?? 'radiogroup';
    this.setAttribute('role', role);
    const name = this.getAttribute('name') ?? '';
    if (name) {
      for (const el of this.querySelectorAll('ll-radio')) el.setAttribute('name', name);
    }
    const label = this.getAttribute('label');
    if (label) this.setAttribute('aria-label', label);
    this.addEventListener('ll-radio-select', (e) => {
      const selected = (e as CustomEvent).detail?.radio as Element | undefined;
      for (const el of this.querySelectorAll('ll-radio')) {
        const isSelected = el === selected;
        el.toggleAttribute('checked', isSelected);
        (el as unknown as { syncChecked(): void }).syncChecked?.();
      }
    });
  }
}

class Switch extends CheckboxBase {
  protected controlType(): string { return 'checkbox'; }
  protected override innerControl(): string {
    return `<span class="row switch-row"><input id="c" type="checkbox" role="switch" name="${escapeHtml(this.getAttribute('name') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? 'on')}" ${this.hasAttribute('checked') ? 'checked' : ''} ${this.hasAttribute('disabled') ? 'disabled' : ''}><span class="track" aria-hidden="true"><span class="knob"></span></span><span class="choice-label"><slot></slot></span></span>`;
  }
  // switch-specific styles appended through the shared field stylesheet below
}

class Slider extends TextInputBase {
  protected controlType(): string { return 'range'; }
  protected override extraAttributes(): string {
    const min = this.getAttribute('min') ?? '0';
    const max = this.getAttribute('max') ?? '100';
    const step = this.getAttribute('step') ?? '1';
    return `min="${escapeHtml(min)}" max="${escapeHtml(max)}" step="${escapeHtml(step)}"`;
  }
  protected override onInput(): void {
    super.onInput();
    const out = this.shadow.querySelector('output');
    if (out && this.input && 'value' in this.input) out.textContent = this.input.value;
  }
  protected override innerControl(): string {
    return `<span class="slider-row"><input id="c" type="range" name="${escapeHtml(this.getAttribute('name') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? '50')}" ${this.extraAttributes()} ${this.hasAttribute('disabled') ? 'disabled' : ''}><output aria-hidden="true">${escapeHtml(this.getAttribute('value') ?? '50')}</output></span>`;
  }
}

class Rating extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
  }
  connectedCallback(): void {
    const max = Number.parseInt(this.getAttribute('max') ?? '5', 10) || 5;
    let value = Number.parseInt(this.getAttribute('value') ?? '0', 10) || 0;
    const label = this.getAttribute('label') ?? 'Rating';
    const star = (i: number, filled: boolean) =>
      `<button type="button" role="radio" aria-checked="${i === value}" aria-label="${i} star${i === 1 ? '' : 's'}" data-value="${i}" tabindex="${i === Math.max(1, value) ? 0 : -1}" class="star${filled ? ' filled' : ''}">${iconSvg('star', 22)}</button>`;
    const draw = () => Array.from({ length: max }, (_, idx) => star(idx + 1, idx + 1 <= value)).join('');
    this.render(`<div class="rating" role="radiogroup" aria-label="${escapeHtml(label)}">${draw()}</div>`, `
      :host{display:inline-block}
      .rating{display:inline-flex;gap:2px}
      .star{background:none;border:none;padding:4px;min-width:36px;min-height:36px;align-items:center;justify-content:center;cursor:pointer;color:${COLOR.slateLight};display:inline-flex}
      .star.filled{color:var(--color-amber,#fbbf24)}
      .star.filled svg{fill:currentColor}
      .star:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px;border-radius:6px}
    `);
    const root = this.shadow.querySelector('.rating');
    const apply = (next: number, emit: boolean) => {
      value = Math.max(0, Math.min(max, next));
      this.setAttribute('value', String(value));
      setFormValue(this.#internals, value ? String(value) : null);
      if (root) root.innerHTML = draw();
      root?.querySelectorAll('.star').forEach((b) => b.addEventListener('click', onClick));
      if (emit) {
        const active = root?.querySelector<HTMLElement>(`.star[data-value="${Math.max(1, value)}"]`);
        active?.focus();
      }
      if (emit) this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value } }));
    };
    const onClick = (e: Event) => apply(Number.parseInt((e.currentTarget as HTMLElement).dataset.value ?? '0', 10), true);
    root?.querySelectorAll('.star').forEach((b) => b.addEventListener('click', onClick));
    root?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'ArrowRight' || ke.key === 'ArrowUp') { apply(value + 1, true); ke.preventDefault(); }
      if (ke.key === 'ArrowLeft' || ke.key === 'ArrowDown') { apply(value - 1, true); ke.preventDefault(); }
    });
    setFormValue(this.#internals, value ? String(value) : null);
  }
}

class FileUpload extends TextInputBase {
  protected controlType(): string { return 'file'; }
  protected override innerControl(): string {
    const accept = this.getAttribute('accept') ?? '';
    const multiple = this.hasAttribute('multiple') ? 'multiple' : '';
    return `<span class="file-row"><input id="c" type="file" name="${escapeHtml(this.getAttribute('name') ?? '')}" accept="${escapeHtml(accept)}" ${multiple} ${this.hasAttribute('disabled') ? 'disabled' : ''}><span class="file-names" aria-live="polite"></span></span>`;
  }
  protected override onInput(): void {
    this.pushFormValue();
    const input = this.input as HTMLInputElement | null;
    const names = this.shadow.querySelector('.file-names');
    if (names && input) names.textContent = [...input.files ?? []].map((f) => f.name).join(', ');
  }
  override get formValue(): string | FormData | null {
    const input = this.input as HTMLInputElement | null;
    if (!input?.files?.length) return null;
    const data = new FormData();
    const name = this.getAttribute('name') ?? 'file';
    for (const file of input.files) data.append(name, file, file.name);
    return data;
  }
  protected override pushFormValue(): void {
    setFormValue(this.internals, this.formValue);
    this.syncValidity();
  }
}

class Form extends BaseElement {
  connectedCallback(): void {
    this.render('<form novalidate><slot></slot></form>', `:host{display:block} form{display:grid;gap:var(--space-4,1rem)}`);
    const form = this.shadow.querySelector('form');
    const controls = () =>
      [...this.querySelectorAll<HTMLElement>('*')].filter(
        (el) =>
          typeof (el as unknown as { checkValidity?: unknown }).checkValidity === 'function' &&
          Boolean((el as unknown as { name?: string }).name),
      );
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      for (const control of controls()) {
        valid = (control as unknown as { checkValidity(): boolean }).checkValidity() && valid;
      }
      if (!valid) {
        this.dispatchEvent(new CustomEvent('ll-invalid', { bubbles: true, composed: true }));
        return;
      }
      const formData = new FormData();
      for (const control of controls()) {
        const name = (control as unknown as { name: string }).name;
        const value = (control as unknown as { formValue: string | FormData | null }).formValue;
        if (value instanceof FormData) {
          for (const [key, entry] of value) formData.append(key, entry);
        } else if (value !== null && value !== undefined) {
          formData.append(name, value);
        }
      }
      this.dispatchEvent(
        new CustomEvent('ll-submit', { bubbles: true, composed: true, detail: { formData } }),
      );
    });
    this.addEventListener('click', (e) => {
      const path = (e as MouseEvent).composedPath();
      const button = path.find(
        (n) => (n as Element)?.tagName === 'LL-BUTTON',
      ) as Element | undefined;
      if (button?.getAttribute('type') === 'submit' && form) form.requestSubmit();
    });
  }
}

class FormField extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="field">
        <span class="label-text"><slot name="label"></slot></span>
        <slot></slot>
        <span class="help"><slot name="help"></slot></span>
        <span class="error" role="alert"><slot name="error"></slot></span>
      </div>`, `
      :host{display:block}
      .field{display:grid;gap:6px;font-family:${FONT.sans}}
      .label-text{font-weight:600;font-size:var(--text-14,14px)}
      .label-text:empty{display:none}
      .help{font-size:var(--text-13,13px);color:${COLOR.slate}}
      .help:empty,.error:empty{display:none}
      .error{font-size:var(--text-13,13px);color:var(--color-danger-dark,#b91c1c)}
    `);
  }
}

class FormRow extends BaseElement {
  connectedCallback(): void {
    this.render('<slot></slot>', `
      :host{display:grid;gap:var(--space-4,1rem);grid-template-columns:1fr}
      @media (min-width: 641px){ :host{grid-template-columns:repeat(2,minmax(0,1fr))} }
    `);
  }
}

// Extra field styles for switch/slider/file rows.
const extraCss = `
  .row{display:flex;align-items:center;gap:10px;font-weight:400}
  .switch-row input[type="checkbox"]{position:absolute;opacity:0;width:1px;height:1px}
  .switch-row .track{width:48px;height:28px;border-radius:999px;background:${COLOR.line};display:inline-flex;align-items:center;padding:3px;transition:background .15s ease;flex-shrink:0}
  .switch-row .knob{width:22px;height:22px;border-radius:50%;background:${COLOR.surface};transition:transform .15s ease;box-shadow:0 1px 3px rgb(0 0 0 / .25)}
  .switch-row input:checked ~ .track{background:${COLOR.tealDark}}
  .switch-row input:checked ~ .track .knob{transform:translateX(20px)}
  .switch-row input:focus-visible ~ .track{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
  .slider-row{display:flex;align-items:center;gap:12px}
  .slider-row output{font-family:${FONT.mono};font-size:var(--text-13,13px);min-width:3ch;text-align:right}
  .file-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .file-names{font-size:var(--text-13,13px);color:${COLOR.slate}}
  :host([size="sm"]) input:not([type="checkbox"]):not([type="radio"]),:host([size="sm"]) select,:host([size="sm"]) textarea{min-height:36px;padding:7px 10px;font-size:var(--text-13,13px)}
  :host([size="lg"]) input:not([type="checkbox"]):not([type="radio"]),:host([size="lg"]) select,:host([size="lg"]) textarea{min-height:52px;padding:12px 16px;font-size:var(--text-15,15px)}
`;
export function registerForms(): void {
  defineElement('ll-form', Form);
  defineElement('ll-form-field', FormField);
  defineElement('ll-form-row', FormRow);
  defineElement('ll-input', TextInput);
  defineElement('ll-textarea', Textarea);
  defineElement('ll-select', Select);
  defineElement('ll-native-select', NativeSelect);
  defineElement('ll-option', Option);
  defineElement('ll-combobox', Combobox);
  defineElement('ll-checkbox', Checkbox);
  defineElement('ll-radio', Radio);
  defineElement('ll-radio-group', RadioGroup);
  defineElement('ll-switch', Switch);
  defineElement('ll-slider', Slider);
  defineElement('ll-rating', Rating);
  defineElement('ll-search-input', SearchInput);
  defineElement('ll-file-upload', FileUpload);
  defineElement('ll-date-input', DateInput);
  defineElement('ll-time-input', TimeInput);
  defineElement('ll-datetime-input', DateTimeInput);
  defineElement('ll-color-input', ColorInput);
  defineElement('ll-password-input', PasswordInput);
  defineElement('ll-number-input', NumberInput);
  defineElement('ll-email-input', EmailInput);
  defineElement('ll-url-input', UrlInput);
  defineElement('ll-tel-input', TelInput);
}
