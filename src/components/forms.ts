import { BaseElement, COLOR, FONT, attachInternals, defineElement, escapeHtml, setFormValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

const fieldCss = `
  .field{display:grid;gap:6px;font-family:${FONT.sans};color:${COLOR.ink}}
  .label-text{font-weight:600;font-size:var(--text-14,14px)}
  .help{font-size:var(--text-13,13px);color:${COLOR.slate}}
  .help:empty{display:none}
  .error{font-size:var(--text-13,13px);color:var(--color-danger-dark,#b91c1c);display:none}
  .error.show{display:block}
  input:not([type="checkbox"]):not([type="radio"]),select,textarea{
    font:inherit;min-height:var(--touch-target,44px);padding:10px 12px;width:100%;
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

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.internals = attachInternals(this);
  }

  protected controlType(): string { return 'text'; }
  protected controlTag(): string { return 'input'; }
  protected extraAttributes(): string { return ''; }
  protected innerControl(): string {
    if (this.controlTag() === 'textarea') {
      return `<textarea id="c" name="${escapeHtml(this.getAttribute('name') ?? '')}" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}" ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} rows="${escapeHtml(this.getAttribute('rows') ?? '4')}"></textarea>`;
    }
    if (this.controlTag() === 'select') {
      return `<select id="c" name="${escapeHtml(this.getAttribute('name') ?? '')}" ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''}><slot></slot></select>`;
    }
    return `<input id="c" type="${this.controlType()}" name="${escapeHtml(this.getAttribute('name') ?? '')}" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? '')}" ${this.extraAttributes()} ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} ${this.hasAttribute('readonly') ? 'readonly' : ''}>`;
  }

  connectedCallback(): void {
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
    this.syncValue();
    this.input?.addEventListener('input', () => this.onInput());
    this.input?.addEventListener('blur', () => this.validate());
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
  }

  protected onInput(): void {
    this.pushFormValue();
    this.clearError();
  }

  protected validate(): void {
    const el = this.input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (!el || !('validity' in el)) return;
    const errorEl = this.shadow.querySelector('.error') as HTMLElement | null;
    if (!el.validity.valid) {
      el.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = el.validationMessage;
        errorEl.classList.add('show');
      }
    } else {
      this.clearError();
    }
  }

  protected clearError(): void {
    this.input?.removeAttribute('aria-invalid');
    this.shadow.querySelector('.error')?.classList.remove('show');
  }

  attributeChangedCallback(): void { /* initial sync happens in connectedCallback */ }
  static get observedAttributes(): string[] { return ['value', 'disabled', 'placeholder', 'name']; }
}

class TextInput extends TextInputBase {
  protected controlType(): string { return 'text'; }
}
class Textarea extends TextInputBase {
  protected controlTag(): string { return 'textarea'; }
}
class Select extends TextInputBase {
  protected controlTag(): string { return 'select'; }
}
class Combobox extends TextInputBase {
  protected controlType(): string { return 'text'; }
  protected override innerControl(): string {
    const listId = `list-${this.getAttribute('name') ?? 'cb'}`;
    return `<input id="c" type="text" list="${listId}" name="${escapeHtml(this.getAttribute('name') ?? '')}" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? '')}" value="${escapeHtml(this.getAttribute('value') ?? '')}" ${this.hasAttribute('disabled') ? 'disabled' : ''} ${this.hasAttribute('required') ? 'required' : ''} autocomplete="off"><datalist id="${listId}"><slot></slot></datalist>`;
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
    const name = this.getAttribute('name') ?? '';
    if (name) {
      for (const el of this.querySelectorAll('ll-radio')) el.setAttribute('name', name);
    }
    const label = this.getAttribute('label');
    if (label) this.setAttribute('aria-label', label);
    this.addEventListener('ll-radio-select', (e) => {
      const selected = (e as CustomEvent).detail?.radio as Element | undefined;
      for (const el of this.querySelectorAll('ll-radio')) {
        if (el !== selected) el.removeAttribute('checked');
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
      .star{background:none;border:none;padding:4px;cursor:pointer;color:${COLOR.slateLight};display:inline-flex}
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
      if (emit) this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value } }));
    };
    const onClick = (e: Event) => apply(Number.parseInt((e.currentTarget as HTMLElement).dataset.value ?? '0', 10), true);
    root?.querySelectorAll('.star').forEach((b) => b.addEventListener('click', onClick));
    root?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'ArrowRight' || ke.key === 'ArrowUp') { apply(value + 1, true); ke.preventDefault(); }
      if (ke.key === 'ArrowLeft' || ke.key === 'ArrowDown') { apply(value - 1, true); ke.preventDefault(); }
      const active = root.querySelector<HTMLElement>('.star:focus');
      active?.focus();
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
  protected override pushFormValue(): void {
    const input = this.input as HTMLInputElement | null;
    if (input?.files?.length) setFormValue(this.internals, input.files[0].name);
  }
}

class Form extends BaseElement {
  connectedCallback(): void {
    this.render('<form><slot></slot></form>', `:host{display:block} form{display:grid;gap:var(--space-4,1rem)}`);
    const form = this.shadow.querySelector('form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      let data: FormData | null = null;
      try { data = new FormData(form); } catch { data = null; }
      this.dispatchEvent(new CustomEvent('ll-submit', { bubbles: true, composed: true, detail: { formData: data } }));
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
`;
export function registerForms(): void {
  defineElement('ll-form', Form);
  defineElement('ll-form-field', FormField);
  defineElement('ll-form-row', FormRow);
  defineElement('ll-input', TextInput);
  defineElement('ll-textarea', Textarea);
  defineElement('ll-select', Select);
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
