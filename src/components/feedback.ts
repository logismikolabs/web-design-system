import { BaseElement, COLOR, FONT, defineElement, escapeHtml, safeClassName } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';
const TONE_ICONS: Record<string, string> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert', neutral: 'info' };

class Alert extends BaseElement {
  connectedCallback(): void {
    const variant = (this.getAttribute('variant') ?? 'info') as Tone;
    const colors: Record<string, string> = {
      info: `border-color:${COLOR.teal};background:var(--color-teal-tint,#f0fdfa)`,
      success: `border-color:${COLOR.teal};background:var(--color-teal-tint,#f0fdfa)`,
      warning: `border-color:var(--color-warning,#b45309);background:var(--color-warning-bg,#fffbeb)`,
      danger: `border-color:${COLOR.danger};background:#fef2f2`,
      neutral: `border-color:${COLOR.line};background:${COLOR.mist}`,
    };
    const dismissible = this.hasAttribute('dismissible');
    this.render(`
      <div class="alert" role="${variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}">
        <span class="icon">${iconSvg(TONE_ICONS[variant] ?? 'info', 20)}</span>
        <div class="body"><slot></slot></div>
        ${dismissible ? '<button type="button" class="close" aria-label="Dismiss">' + iconSvg('x', 16) + '</button>' : ''}
      </div>`, `
      :host{display:block}
      .alert{display:flex;gap:10px;align-items:flex-start;border:1px solid;border-left-width:4px;border-radius:12px;padding:14px 16px;font-family:${FONT.sans};font-size:var(--text-14,14px);line-height:1.5;color:${COLOR.ink};${colors[variant] ?? colors.info}}
      .icon{display:inline-flex;flex-shrink:0;margin-top:1px}
      .body{flex:1;min-width:0}
      .close{border:none;background:none;cursor:pointer;color:inherit;display:inline-flex;padding:2px;border-radius:6px;flex-shrink:0}
      .close:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.query('.close')?.addEventListener('click', () => {
      this.hidden = true;
      this.dispatchEvent(new CustomEvent('ll-dismiss', { bubbles: true, composed: true }));
    });
  }
}

class Callout extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="callout">
        <div class="title"><slot name="title"></slot></div>
        <div class="body"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .callout{border:1px solid ${COLOR.line};border-left:4px solid ${COLOR.tealBright};border-radius:12px;padding:16px 18px;background:${COLOR.surface};font-family:${FONT.sans}}
      .title{font-weight:700;margin-bottom:4px}
      .title:empty{display:none}
      .body{color:${COLOR.slate};line-height:1.6;font-size:var(--text-14,14px)}
    `);
  }
}

class Toast extends BaseElement {
  #timer: ReturnType<typeof setTimeout> | undefined;
  connectedCallback(): void {
    const variant = safeClassName(this.getAttribute('variant'), 'info');
    const role = variant === 'danger' || variant === 'warning' ? 'alert' : 'status';
    this.render(`
      <div class="toast toast--${variant}" role="${role}">
        <span class="icon">${iconSvg(TONE_ICONS[variant] ?? 'info', 18)}</span>
        <span class="text"><slot></slot></span>
        <button type="button" class="close" aria-label="Dismiss notification">${iconSvg('x', 14)}</button>
      </div>`, `
      :host{display:block}
      .toast{display:flex;align-items:flex-start;gap:10px;background:${COLOR.deep};color:${COLOR.surface};border-radius:12px;padding:12px 14px;font-family:${FONT.sans};font-size:var(--text-14,14px);box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45));border-left:4px solid ${COLOR.tealBright}}
      .toast--warning{border-left-color:var(--color-amber,#fbbf24)}
      .toast--danger{border-left-color:#f87171}
      .icon{display:inline-flex;flex-shrink:0;margin-top:1px}
      .text{flex:1;min-width:0}
      .close{background:none;border:none;color:inherit;cursor:pointer;display:inline-flex;padding:2px;border-radius:6px}
      .close:focus-visible{outline:2px solid ${COLOR.tealBright};outline-offset:1px}
    `);
    this.query('.close')?.addEventListener('click', () => this.dismiss());
    const duration = Number.parseInt(this.getAttribute('duration') ?? '4000', 10);
    if (duration > 0) this.#timer = setTimeout(() => this.dismiss(), duration);
  }
  disconnectedCallback(): void {
    if (this.#timer) clearTimeout(this.#timer);
  }
  dismiss(): void {
    this.dispatchEvent(new CustomEvent('ll-dismiss', { bubbles: true, composed: true }));
    this.remove();
  }
}

class ToastRegion extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="stack"><slot></slot></div>', `
      :host{position:fixed;right:16px;bottom:16px;z-index:var(--z-toast,300);width:min(360px,calc(100vw - 32px));display:block}
      .stack{display:grid;gap:10px}
    `);
  }
  show(message: string, variant: Tone = 'info', duration = 4000): HTMLElement {
    const toast = document.createElement('ll-toast');
    toast.setAttribute('variant', variant);
    toast.setAttribute('duration', String(duration));
    toast.textContent = message;
    this.appendChild(toast);
    return toast;
  }
}

class ProgressBar extends BaseElement {
  connectedCallback(): void {
    const max = Math.max(1, Number(this.getAttribute('max') ?? 100) || 100);
    const value = Math.min(max, Math.max(0, Number(this.getAttribute('value') ?? 0) || 0));
    const pct = Math.round((value / max) * 1000) / 10;
    this.render(`
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-label="${escapeHtml(this.getAttribute('label') ?? '')}">
        <div class="fill" style="width:${pct}%"></div>
      </div>`, `
      :host{display:block}
      .bar{height:10px;border-radius:999px;background:${COLOR.line};overflow:hidden}
      .fill{height:100%;background:${COLOR.teal};border-radius:999px;transition:width .3s ease}
    `);
  }
  set value(v: number) { this.setAttribute('value', String(v)); this.connectedCallback(); }
  get value(): number { return Number(this.getAttribute('value') ?? 0); }
}

class ProgressRing extends BaseElement {
  connectedCallback(): void {
    const size = Number(this.getAttribute('size') ?? 64) || 64;
    const max = Math.max(1, Number(this.getAttribute('max') ?? 100) || 100);
    const value = Math.min(max, Math.max(0, Number(this.getAttribute('value') ?? 0) || 0));
    const r = (size - 10) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (value / max) * c;
    this.render(`
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-label="${escapeHtml(this.getAttribute('label') ?? '')}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${COLOR.line}" stroke-width="6"></circle>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${COLOR.teal}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}" transform="rotate(-90 ${size / 2} ${size / 2})"></circle>
      </svg>`, `:host{display:inline-flex}`);
  }
}

class Spinner extends BaseElement {
  connectedCallback(): void {
    const size = Number(this.getAttribute('size') ?? 24) || 24;
    this.render(`
      <span class="spinner" role="status" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Loading')}" style="width:${size}px;height:${size}px;border-width:${Math.max(2, Math.round(size / 8))}px"></span>
      <span class="sr"><slot>Loading</slot></span>`, `
      :host{display:inline-flex}
      .spinner{display:inline-block;border-radius:50%;border-style:solid;border-color:${COLOR.teal};border-right-color:transparent;animation:spin .7s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
      .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    `);
  }
}

class Skeleton extends BaseElement {
  connectedCallback(): void {
    const lines = Math.max(1, Number.parseInt(this.getAttribute('lines') ?? '1', 10) || 1);
    const variant = safeClassName(this.getAttribute('variant'), 'block');
    const rows = variant === 'text'
      ? Array.from({ length: lines }, (_, i) => `<div class="line" style="width:${i === lines - 1 && lines > 1 ? '62%' : '100%'}"></div>`).join('')
      : '<div class="block"></div>';
    this.render(`<div class="skel" aria-hidden="true">${rows}</div>`, `
      :host{display:block}
      .skel{display:grid;gap:10px}
      .line,.block{background:${COLOR.line};border-radius:8px;animation:pulse 1.4s ease-in-out infinite}
      .line{height:14px}
      .block{min-height:120px}
      @keyframes pulse{0%,100%{opacity:1}50%{opacity:.45}}
      @media (prefers-reduced-motion: reduce){ .line,.block{animation:none} }
    `);
  }
}

function badgeCss(tone: string): string {
  const tones: Record<string, string> = {
    teal: `background:var(--color-pill-teal-bg,#ccfbf1);color:${COLOR.tealDark}`,
    amber: `background:var(--color-pill-amber-bg,#fef3c7);color:var(--color-pill-amber-text,#92400e)`,
    slate: `background:${COLOR.mist};color:${COLOR.slate}`,
    danger: `background:#fee2e2;color:#991b1b`,
    success: `background:#ccfbf1;color:${COLOR.tealDark}`,
    dark: `background:${COLOR.deep};color:${COLOR.surface}`,
  };
  return tones[tone] ?? tones.teal;
}

class Badge extends BaseElement {
  connectedCallback(): void {
    const tone = this.getAttribute('tone') ?? 'teal';
    this.render('<span class="badge"><slot></slot></span>', `
      :host{display:inline-flex}
      .badge{display:inline-flex;align-items:center;gap:6px;min-height:28px;font-family:${FONT.sans};font-size:var(--text-12,12px);font-weight:700;letter-spacing:.02em;padding:3px 10px;border-radius:999px;${badgeCss(tone)}}
    `);
  }
}

class Chip extends BaseElement {
  connectedCallback(): void {
    const removable = this.hasAttribute('removable');
    this.render(`<span class="chip"><slot></slot>${removable ? `<button type="button" class="remove" aria-label="Remove">${iconSvg('x', 12)}</button>` : ''}</span>`, `
      :host{display:inline-flex}
      .chip{display:inline-flex;align-items:center;gap:6px;min-height:28px;font-family:${FONT.sans};font-size:var(--text-13,13px);font-weight:600;padding:3px 12px;border-radius:999px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink}}
      .remove{display:inline-flex;border:none;background:none;cursor:pointer;color:${COLOR.slate};padding:2px;border-radius:50%}
      .remove:hover{color:${COLOR.danger}}
      .remove:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.query('.remove')?.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('ll-remove', { bubbles: true, composed: true }));
      this.remove();
    });
  }
}

class Tag extends BaseElement {
  connectedCallback(): void {
    this.render('<span class="tag"><span class="dot" aria-hidden="true"></span><slot></slot></span>', `
      :host{display:inline-flex}
      .tag{display:inline-flex;align-items:center;gap:7px;min-height:28px;font-family:${FONT.sans};font-size:var(--text-13,13px);font-weight:600;color:${COLOR.tealDark}}
      .dot{width:8px;height:8px;border-radius:50%;background:${COLOR.tealBright};flex-shrink:0}
    `);
  }
}

class InlineMessage extends BaseElement {
  connectedCallback(): void {
    const tone = (this.getAttribute('tone') ?? 'info') as Tone;
    const color = tone === 'danger' ? 'var(--color-danger-dark,#b91c1c)' : tone === 'warning' ? 'var(--color-warning,#b45309)' : COLOR.tealDark;
    this.render(`<span class="msg" role="status"><span class="icon">${iconSvg(TONE_ICONS[tone] ?? 'info', 16)}</span><slot></slot></span>`, `
      :host{display:inline-flex}
      .msg{display:inline-flex;align-items:center;gap:7px;font-family:${FONT.sans};font-size:var(--text-13,13px);font-weight:600;color:${color}}
      .icon{display:inline-flex;flex-shrink:0}
    `);
  }
}

class EmptyState extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="empty">
        <div class="icon"><slot name="icon"></slot></div>
        <div class="title"><slot name="title"></slot></div>
        <div class="body"><slot></slot></div>
        <div class="actions"><slot name="actions"></slot></div>
      </div>`, `
      :host{display:block}
      .empty{display:grid;justify-items:center;text-align:center;gap:10px;padding:var(--space-10,2.5rem) var(--space-5,1.25rem);border:1px dashed ${COLOR.line};border-radius:14px;background:${COLOR.surface};font-family:${FONT.sans}}
      .icon{color:${COLOR.slateLight};display:inline-flex}
      .icon:empty{display:none}
      .title{font-weight:700;font-size:var(--text-15,15px)}
      .title:empty,.body:empty,.actions:empty{display:none}
      .body{color:${COLOR.slate};max-width:52ch;line-height:1.55}
      .actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    `);
  }
}

class LoadingOverlay extends BaseElement {
  connectedCallback(): void {
    const active = this.hasAttribute('active');
    this.render(`
      <div class="wrap">
        <slot></slot>
        <div class="overlay" ${active ? '' : 'hidden'} role="status" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Loading')}">
          <span class="spinner"></span><span class="text"><slot name="label">Loading</slot></span>
        </div>
      </div>`, `
      :host{display:block}
      .wrap{position:relative}
      .overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.72);backdrop-filter:blur(2px);border-radius:inherit;font-family:${FONT.sans};font-weight:600;color:${COLOR.ink};z-index:var(--z-above,2)}
      .overlay[hidden]{display:none}
      .spinner{width:34px;height:34px;border-radius:50%;border:3px solid ${COLOR.teal};border-right-color:transparent;animation:spin .7s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
    `);
  }
}

export function registerFeedback(): void {
  defineElement('ll-alert', Alert);
  defineElement('ll-callout', Callout);
  defineElement('ll-toast', Toast);
  defineElement('ll-toast-region', ToastRegion);
  defineElement('ll-progress-bar', ProgressBar);
  defineElement('ll-progress-ring', ProgressRing);
  defineElement('ll-spinner', Spinner);
  defineElement('ll-skeleton', Skeleton);
  defineElement('ll-badge', Badge);
  defineElement('ll-chip', Chip);
  defineElement('ll-tag', Tag);
  defineElement('ll-inline-message', InlineMessage);
  defineElement('ll-empty-state', EmptyState);
  defineElement('ll-loading-overlay', LoadingOverlay);
}
