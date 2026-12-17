// Shared helpers for web-design-system components.
// Zero runtime dependencies: everything here is vanilla Custom Elements.

export function defineElement(tag: string, ctor: CustomElementConstructor): void {
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}

/** Token reference with a brand-default fallback. */
export function v(name: string, fallback: string): string {
  return `var(${name}, ${fallback})`;
}

export const COLOR = {
  ink: v('--color-ink', '#0f172a'),
  deep: v('--color-deep', '#0b1220'),
  teal: v('--color-teal', '#0d9488'),
  tealDark: v('--color-teal-dark', '#0f766e'),
  tealHover: v('--color-teal-hover', '#115e59'),
  tealBright: v('--color-teal-bright', '#2dd4bf'),
  amber: v('--color-amber', '#fbbf24'),
  slate: v('--color-slate', '#475569'),
  slateLight: v('--color-slate-light', '#94a3b8'),
  slatePale: v('--color-slate-pale', '#cbd5e1'),
  line: v('--color-line', '#e2e8f0'),
  mist: v('--color-mist', '#f1f5f9'),
  surface: v('--color-surface', '#ffffff'),
  surfaceDark: v('--color-surface-dark', '#1e293b'),
  danger: v('--color-danger', '#dc2626'),
  borderDark: v('--color-border-dark', '#334155'),
} as const;

export const FONT = {
  sans: v('--font-sans', 'ui-sans-system, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'),
  mono: v('--font-mono', 'ui-monospace, "SF Mono", Consolas, monospace'),
} as const;

/**
 * Base class: open shadow root plus a one-shot render helper.
 * Subclasses set `html` and `css` in connectedCallback (or a
 * `render()` override) and keep DOM event wiring in their own code.
 */
export abstract class BaseElement extends HTMLElement {
  protected shadow: ShadowRoot;
  #documentListeners: Array<[string, EventListener]> = [];

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  /** Add a document-level listener that is removed automatically on disconnect. */
  protected listenDocument(type: string, handler: EventListener): void {
    document.addEventListener(type, handler);
    this.#documentListeners.push([type, handler]);
  }

  disconnectedCallback(): void {
    for (const [type, handler] of this.#documentListeners) {
      document.removeEventListener(type, handler);
    }
    this.#documentListeners = [];
  }

  protected render(html: string, css: string): void {
    // Border-box everywhere inside the shadow root: without this reset,
    // min-height tokens render at different total heights per element
    // type (buttons are border-box by UA style, anchors are not), so the
    // same 44px token measured 44px on a button and 66px on a link-button.
    // Control line-height is pinned for the same reason: the page prose
    // line-height (1.6) inherits into shadow controls and inflates
    // single-line inputs past their min-height token.
    const safeCss = css.replace(/<\/style/gi, '<\\/style');
    this.shadow.innerHTML = `<style>*{box-sizing:border-box}button,input,select,textarea{line-height:1.2}${safeCss}</style>${html}`;
  }

  protected query<T extends Element = Element>(selector: string): T | null {
    return this.shadow.querySelector<T>(selector);
  }
}

/** Attach form internals when the platform supports it (jsdom may not). */
export function attachInternals(el: HTMLElement): ElementInternals | null {
  try {
    return el.attachInternals();
  } catch {
    return null;
  }
}

export function setFormValue(internals: ElementInternals | null, value: string | FormData | null): void {
  try {
    internals?.setFormValue(value);
  } catch {
    // Form participation is progressive enhancement; ignore failures.
  }
}

/** Validate a CSS value from an attribute; falls back when unsafe characters appear. */
export function safeCssValue(value: string | null, fallback: string): string {
  if (value === null) return fallback;
  const trimmed = value.trim();
  if (!trimmed || !/^[a-zA-Z0-9.,%#() _/-]{1,80}$/.test(trimmed)) return fallback;
  return trimmed;
}

/** Validate a single CSS class token from an attribute; falls back when invalid. */
export function safeClassName(value: string | null, fallback: string): string {
  if (value === null) return fallback;
  const trimmed = value.trim();
  return /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(trimmed) ? trimmed : fallback;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
