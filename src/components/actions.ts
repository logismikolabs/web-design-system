import { BaseElement, COLOR, defineElement, FONT, escapeHtml, safeClassName } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

export const buttonCss = `
  .btn{
    display:inline-flex;align-items:center;justify-content:center;gap:8px;
    font-family:${FONT.sans};font-weight:600;font-size:var(--text-14,14px);line-height:1.2;
    min-height:var(--touch-target,44px);padding:10px 18px;border-radius:var(--ll-btn-radius,var(--radius-pill,999px));
    border:1px solid ${COLOR.line};border-right-width:var(--ll-btn-brw,1px);background:${COLOR.surface};color:${COLOR.ink};
    cursor:pointer;text-decoration:none;transition:background .15s ease,border-color .15s ease;
  }
  .btn:hover{background:${COLOR.mist}}
  .btn:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
  .btn[disabled],.btn[aria-disabled="true"]{opacity:.55;pointer-events:none}
  .btn--primary{background:${COLOR.tealBright};border-color:${COLOR.tealBright};color:${COLOR.deep}}
  .btn--primary:hover{background:${COLOR.tealBright};filter:brightness(1.06)}
  .btn--dark{background:${COLOR.ink};border-color:${COLOR.ink};color:${COLOR.surface}}
  .btn--dark:hover{background:${COLOR.surfaceDark}}
  .btn--danger{background:${COLOR.danger};border-color:${COLOR.danger};color:#fff}
  .btn--danger:hover{filter:brightness(1.05)}
  .btn--ghost{background:transparent;border-color:transparent;color:${COLOR.tealDark}}
  .btn--ghost:hover{background:${COLOR.mist}}
  .btn--outline{background:transparent;border-color:${COLOR.tealDark};color:${COLOR.tealDark}}
  .btn--outline:hover{background:var(--color-teal-tint,#f0fdfa)}
  .btn--link{background:none;border-color:transparent;color:${COLOR.tealDark};padding-inline:4px}
  .btn--link:hover{background:none;text-decoration:underline;text-underline-offset:3px}
  .btn--sm{min-height:36px;padding:6px 14px;font-size:var(--text-13,13px)}
  .btn--lg{min-height:52px;padding:14px 26px;font-size:var(--text-15,15px)}
  .spinner{width:16px;height:16px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite;flex-shrink:0}
  @keyframes spin{to{transform:rotate(360deg)}}
  ::slotted([slot="icon-start"]),::slotted([slot="icon-end"]){display:inline-flex;flex-shrink:0}
`;

function variantClass(el: HTMLElement): string {
  const v = safeClassName(el.getAttribute('variant'), 'secondary');
  const s = safeClassName(el.getAttribute('size'), 'md');
  return `btn btn--${v}${s !== 'md' ? ` btn--${s}` : ''}`;
}

class Button extends BaseElement {
  connectedCallback(): void {
    const cls = variantClass(this);
    const loading = this.hasAttribute('loading');
    const inner = `${loading ? '<span class="spinner" aria-hidden="true"></span>' : ''}<slot name="icon-start" slot="icon-start"></slot><slot></slot><slot name="icon-end" slot="icon-end"></slot>`;
    const href = this.getAttribute('href');
    if (href) {
      const disabled = this.hasAttribute('disabled');
      this.render(`<a class="${cls}" href="${escapeHtml(href)}" ${disabled ? 'aria-disabled="true" tabindex="-1"' : ''} ${loading ? 'aria-busy="true"' : ''}>${inner}</a>`, `:host{display:inline-flex} ${buttonCss}`);
    } else {
      const type = this.getAttribute('type') ?? 'button';
      const disabled = this.hasAttribute('disabled') ? 'disabled' : '';
      this.render(`<button class="${cls}" type="${escapeHtml(type)}" ${disabled} ${loading ? 'aria-busy="true"' : ''}>${inner}</button>`, `:host{display:inline-flex} ${buttonCss}`);
    }
  }
}

class IconButton extends BaseElement {
  connectedCallback(): void {
    const name = this.getAttribute('icon') ?? 'info';
    const label = this.getAttribute('label') ?? name;
    const variant = safeClassName(this.getAttribute('variant'), 'ghost');
    this.render(
      `<button class="icon-btn icon-btn--${variant}" type="button" aria-label="${escapeHtml(label)}" ${this.hasAttribute('disabled') ? 'disabled' : ''}>${iconSvg(name)}</button>`,
      `:host{display:inline-flex}
       .icon-btn{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border-radius:50%;border:1px solid transparent;background:transparent;color:${COLOR.ink};cursor:pointer}
       .icon-btn:hover{background:${COLOR.mist}}
       .icon-btn:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
       .icon-btn[disabled]{opacity:.5;pointer-events:none}
       .icon-btn--primary{background:${COLOR.tealBright};color:${COLOR.deep}}
       .icon-btn--primary:hover{filter:brightness(1.06)}
       .icon-btn--outline{border-color:${COLOR.line};background:${COLOR.surface}}
       .icon-btn--dark{background:${COLOR.ink};color:${COLOR.surface}}`,
    );
  }
}

class ButtonGroup extends BaseElement {
  connectedCallback(): void {
    this.render('<slot></slot>', `
      :host{display:inline-flex}
      ::slotted(*) { --ll-btn-radius: 0px; }
      ::slotted(:first-child) { --ll-btn-radius: var(--radius-pill,999px) 0 0 var(--radius-pill,999px); }
      ::slotted(:last-child) { --ll-btn-radius: 0 var(--radius-pill,999px) var(--radius-pill,999px) 0; }
      ::slotted(:only-child) { --ll-btn-radius: var(--radius-pill,999px); --ll-btn-brw: 1px; }
      ::slotted(:not(:last-child)) { --ll-btn-brw: 0; }
    `);
  }
}

class LinkButton extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href') ?? '#';
    const variant = safeClassName(this.getAttribute('variant'), 'ghost');
    this.render(`<a class="btn btn--${variant}" href="${escapeHtml(href)}"><slot></slot></a>`, `:host{display:inline-flex} ${buttonCss}`);
  }
}

class ToggleButton extends BaseElement {
  connectedCallback(): void {
    const pressed = this.hasAttribute('pressed');
    this.render(`<button class="${variantClass(this)}" type="button" aria-pressed="${pressed}"><slot></slot></button>`, `:host{display:inline-flex} ${buttonCss} [aria-pressed="true"]{background:${COLOR.teal};color:#fff;border-color:${COLOR.teal}}`);
    this.query<HTMLButtonElement>('button')?.addEventListener('click', () => {
      const next = !this.hasAttribute('pressed');
      this.toggleAttribute('pressed', next);
      const btn = this.query<HTMLButtonElement>('button');
      btn?.setAttribute('aria-pressed', String(next));
      this.dispatchEvent(new CustomEvent('ll-toggle', { bubbles: true, composed: true, detail: { pressed: next, source: this } }));
    });
  }
}

class CopyButton extends BaseElement {
  connectedCallback(): void {
    this.render(`<button class="${variantClass(this)}" type="button">${iconSvg('copy', 16)}<span class="label"><slot>${escapeHtml(this.getAttribute('label') ?? 'Copy')}</slot></span></button>`, `:host{display:inline-flex} ${buttonCss}`);
    this.query<HTMLButtonElement>('button')?.addEventListener('click', async () => {
      const text = this.getAttribute('text') ?? this.textContent?.trim() ?? '';
      try { await navigator.clipboard.writeText(text); } catch { /* clipboard unavailable */ }
      const label = this.query('.label');
      if (label) {
        const original = label.textContent;
        label.textContent = this.getAttribute('copied-label') ?? 'Copied';
        setTimeout(() => { label.textContent = original; }, 1600);
      }
      this.dispatchEvent(new CustomEvent('ll-copy', { bubbles: true, composed: true, detail: { text } }));
    });
  }
}

class CloseButton extends BaseElement {
  connectedCallback(): void {
    this.render(`<button class="icon-btn" type="button" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Close')}">${iconSvg('x')}</button>`, `
      :host{display:inline-flex}
      .icon-btn{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border-radius:50%;border:none;background:transparent;color:inherit;cursor:pointer}
      .icon-btn:hover{background:${COLOR.mist}}
      .icon-btn:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
    this.query<HTMLButtonElement>('button')?.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('ll-close', { bubbles: true, composed: true }));
    });
  }
}

class Fab extends BaseElement {
  connectedCallback(): void {
    const name = this.getAttribute('icon') ?? 'plus';
    const label = this.getAttribute('label') ?? 'Action';
    this.render(`<button class="fab" type="button" aria-label="${escapeHtml(label)}">${iconSvg(name, 22)}<slot></slot></button>`, `
      :host{display:inline-flex}
      .fab{position:fixed;right:20px;bottom:20px;z-index:var(--z-above,2);display:inline-flex;align-items:center;gap:8px;min-height:56px;padding:0 22px;border:none;border-radius:999px;background:${COLOR.tealBright};color:${COLOR.deep};font-family:${FONT.sans};font-weight:700;font-size:var(--text-14,14px);cursor:pointer;box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45))}
      .fab:hover{filter:brightness(1.06)}
      .fab:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
  }
}

class SplitButton extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="wrap">
        <button class="btn main" type="button"><slot></slot></button>
        <button class="btn toggle" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="More options">${iconSvg('chevron-down', 16)}</button>
        <div class="panel" role="menu"><slot name="menu"></slot></div>
      </div>`, `
      :host{display:inline-flex;position:relative}
      .wrap{display:inline-flex;position:relative}
      .btn{font-family:${FONT.sans};font-weight:600;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};cursor:pointer;min-height:var(--touch-target,44px)}
      .main{border-radius:999px 0 0 999px;padding:10px 18px}
      .toggle{border-radius:0 999px 999px 0;padding:10px 12px;border-left:none}
      .panel{display:none;position:absolute;top:calc(100% + 6px);right:0;min-width:200px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:12px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:6px;z-index:var(--z-overlay,200)}
      .panel.open{display:block}
      ::slotted([slot="menu"] a),::slotted([slot="menu"]) a{display:flex;align-items:center;min-height:var(--touch-target,44px);padding:6px 10px;border-radius:8px;color:${COLOR.ink};text-decoration:none}
    `);
    const toggle = this.query('.toggle');
    const panel = this.query('.panel');
    const main = this.query('.main');
    let open = false;
    const setOpen = (v: boolean) => {
      open = v;
      panel?.classList.toggle('open', v);
      toggle?.setAttribute('aria-expanded', String(v));
    };
    toggle?.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    main?.addEventListener('click', () => this.dispatchEvent(new CustomEvent('ll-action', { bubbles: true, composed: true })));
    document.addEventListener('click', () => setOpen(false));
    this.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape') setOpen(false); });
  }
}

class DownloadButton extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href') ?? '#';
    this.render(`<a class="${variantClass(this)}" href="${escapeHtml(href)}" download="${escapeHtml(this.getAttribute('download') ?? '')}">${iconSvg('download', 16)}<slot>Download</slot></a>`, `:host{display:inline-flex} ${buttonCss}`);
  }
}

class PrintButton extends BaseElement {
  connectedCallback(): void {
    this.render(`<button class="${variantClass(this)}" type="button">${iconSvg('printer', 16)}<slot>Print</slot></button>`, `:host{display:inline-flex} ${buttonCss}`);
    this.query<HTMLButtonElement>('button')?.addEventListener('click', () => window.print());
  }
}

class BackToTop extends BaseElement {
  #onScroll = (): void => {
    const btn = this.query<HTMLButtonElement>('button');
    if (btn) btn.style.display = this.hasAttribute('always') || window.scrollY > 600 ? 'inline-flex' : 'none';
  };
  connectedCallback(): void {
    this.render(`<button class="top-btn" type="button" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Back to top')}" style="display:none">${iconSvg('arrow-up', 20)}</button>`, `
      :host{display:inline-flex}
      .top-btn{position:fixed;right:20px;bottom:20px;z-index:var(--z-above,2);align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};cursor:pointer;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08))}
      .top-btn:hover{background:${COLOR.mist}}
      .top-btn:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
    this.query<HTMLButtonElement>('button')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', this.#onScroll, { passive: true });
    this.#onScroll();
  }
  disconnectedCallback(): void {
    window.removeEventListener('scroll', this.#onScroll);
  }
}

export function registerActions(): void {
  defineElement('ll-button', Button);
  defineElement('ll-icon-button', IconButton);
  defineElement('ll-button-group', ButtonGroup);
  defineElement('ll-link-button', LinkButton);
  defineElement('ll-toggle-button', ToggleButton);
  defineElement('ll-copy-button', CopyButton);
  defineElement('ll-close-button', CloseButton);
  defineElement('ll-fab', Fab);
  defineElement('ll-split-button', SplitButton);
  defineElement('ll-download-button', DownloadButton);
  defineElement('ll-print-button', PrintButton);
  defineElement('ll-back-to-top', BackToTop);
}

