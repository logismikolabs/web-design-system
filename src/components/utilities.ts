import { BaseElement, COLOR, FONT, defineElement, escapeHtml } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

class VisuallyHidden extends BaseElement {
  connectedCallback(): void {
    this.render('<span><slot></slot></span>', `
      :host{display:inline}
      span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    `);
  }
}

class AriaLive extends BaseElement {
  connectedCallback(): void {
    const mode = this.getAttribute('mode') ?? 'polite';
    this.render(`<span class="live" aria-live="${escapeHtml(mode)}" aria-atomic="true"><slot></slot></span>`, `
      :host{display:inline}
      .live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    `);
  }
  say(message: string): void {
    const live = this.shadow.querySelector('.live');
    if (!live) return;
    live.textContent = '';
    setTimeout(() => { live.textContent = message; }, 30);
  }
}

class FormatBytes extends BaseElement {
  static observedAttributes = ['value'];
  connectedCallback(): void { this.update(); }
  attributeChangedCallback(): void { this.update(); }
  protected update(): void {
    const raw = Number(this.getAttribute('value') ?? this.textContent ?? 0) || 0;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let v = Math.abs(raw);
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    const text = `${raw < 0 ? '-' : ''}${i === 0 ? Math.round(v) : Math.round(v * 10) / 10} ${units[i]}`;
    this.shadow.innerHTML = `<span>${escapeHtml(text)}</span>`;
    this.setAttribute('title', `${raw} bytes`);
  }
}

class FormatDate extends BaseElement {
  static observedAttributes = ['value', 'locale', 'style'];
  connectedCallback(): void { this.update(); }
  attributeChangedCallback(): void { this.update(); }
  protected update(): void {
    const raw = this.getAttribute('value') ?? this.textContent?.trim() ?? '';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      this.shadow.innerHTML = `<span>${escapeHtml(raw)}</span>`;
      return;
    }
    const style = this.getAttribute('style') ?? 'medium';
    const options: Intl.DateTimeFormatOptions =
      style === 'short' ? { dateStyle: 'short' }
      : style === 'long' ? { dateStyle: 'full' }
      : style === 'datetime' ? { dateStyle: 'medium', timeStyle: 'short' }
      : { dateStyle: 'medium' };
    const text = new Intl.DateTimeFormat(this.getAttribute('locale') ?? undefined, options).format(date);
    this.shadow.innerHTML = `<time datetime="${escapeHtml(raw)}">${escapeHtml(text)}</time>`;
  }
}

class FormatNumber extends BaseElement {
  static observedAttributes = ['value', 'locale', 'style', 'currency'];
  connectedCallback(): void { this.update(); }
  attributeChangedCallback(): void { this.update(); }
  protected update(): void {
    const raw = Number(this.getAttribute('value') ?? this.textContent ?? 0);
    if (Number.isNaN(raw)) {
      this.shadow.innerHTML = `<span>${escapeHtml(this.textContent ?? '')}</span>`;
      return;
    }
    const style = this.getAttribute('style') ?? 'decimal';
    const fmt = new Intl.NumberFormat(this.getAttribute('locale') ?? undefined, {
      style: style as Intl.NumberFormatOptions['style'],
      currency: this.getAttribute('currency') ?? 'USD',
      maximumFractionDigits: style === 'decimal' ? 0 : 2,
    });
    this.shadow.innerHTML = `<span>${escapeHtml(fmt.format(raw))}</span>`;
  }
}

class RelativeTime extends BaseElement {
  static observedAttributes = ['value', 'locale'];
  #timer: ReturnType<typeof setInterval> | undefined;
  connectedCallback(): void {
    this.update();
    this.#timer = setInterval(() => this.update(), 60_000);
  }
  disconnectedCallback(): void {
    if (this.#timer) clearInterval(this.#timer);
  }
  attributeChangedCallback(): void { this.update(); }
  protected update(): void {
    const raw = this.getAttribute('value') ?? this.textContent?.trim() ?? '';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      this.shadow.innerHTML = `<span>${escapeHtml(raw)}</span>`;
      return;
    }
    const diffMs = date.getTime() - Date.now();
    const abs = Math.abs(diffMs);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
      ['year', 31_536_000_000], ['month', 2_592_000_000], ['week', 604_800_000],
      ['day', 86_400_000], ['hour', 3_600_000], ['minute', 60_000], ['second', 1_000],
    ];
    const [unit, ms] = units.find(([, size]) => abs >= size) ?? ['second', 1_000];
    const value = Math.round(diffMs / ms);
    const text = new Intl.RelativeTimeFormat(this.getAttribute('locale') ?? undefined, { numeric: 'auto' }).format(value, unit);
    this.shadow.innerHTML = `<time datetime="${escapeHtml(raw)}">${escapeHtml(text)}</time>`;
  }
}

class Include extends BaseElement {
  #abort: AbortController | null = null;
  #connected = false;

  connectedCallback(): void {
    this.#connected = true;
    const url = this.getAttribute('url') ?? '';
    if (!url) {
      this.render('<div class="inc"><slot>Nothing to include.</slot></div>', `:host{display:block}`);
      return;
    }
    let target: URL;
    try {
      target = new URL(url, document.baseURI);
    } catch {
      this.render('<div class="err"><slot>Invalid include URL.</slot></div>', `:host{display:block;color:${COLOR.slate}}`);
      return;
    }
    if (target.origin !== window.location.origin) {
      this.render(
        '<div class="err"><slot>Refusing to include cross-origin content.</slot></div>',
        `:host{display:block;color:${COLOR.slate}}`,
      );
      return;
    }
    this.#abort?.abort();
    this.#abort = new AbortController();
    const signal = this.#abort.signal;
    fetch(target, { signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (!(res.headers.get('content-type') ?? '').includes('text/html')) {
          throw new Error('not HTML');
        }
        return res.text();
      })
      .then((html) => {
        if (!this.#connected || signal.aborted) return;
        const template = document.createElement('template');
        template.innerHTML = html;
        for (const el of template.content.querySelectorAll('script, iframe, object, embed, link, meta, base')) {
          el.remove();
        }
        for (const el of template.content.querySelectorAll('*')) {
          for (const attr of [...el.attributes]) {
            if (/^on/i.test(attr.name) || (/^(href|src|action|formaction)$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value))) {
              el.removeAttribute(attr.name);
            }
          }
        }
        this.render('', `:host{display:block}`);
        this.shadow.querySelector('style')?.after(template.content);
      })
      .catch(() => {
        if (!this.#connected || signal.aborted) return;
        this.render('<div class="err"><slot>Could not load content.</slot></div>', `:host{display:block;color:${COLOR.slate}}`);
      });
    this.render('<div class="inc" aria-busy="true"><slot>Loading…</slot></div>', `:host{display:block}`);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#connected = false;
    this.#abort?.abort();
    this.#abort = null;
  }
}

class ThemeToggle extends BaseElement {
  #media: MediaQueryList | null = null;
  #mediaHandler: (() => void) | null = null;

  connectedCallback(): void {
    const stored = (() => { try { return localStorage.getItem('ll-theme'); } catch { return null; } })();
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    // An explicit preset on the root element (for example a docs page that
    // pins light theme) wins over storage and OS preference on load, so the
    // toggle never flips a deliberately themed page behind the author's back.
    const preset = document.documentElement.dataset.theme;
    const presetTheme = preset === 'light' || preset === 'dark' ? preset : null;
    let theme = presetTheme ?? stored ?? (prefersDark ? 'dark' : 'light');
    let userSelected = false;
    const apply = (next: string, persist: boolean) => {
      theme = next;
      document.documentElement.dataset.theme = next;
      if (persist) {
        try { localStorage.setItem('ll-theme', next); } catch { /* ignore */ }
      }
      const btn = this.shadow.querySelector('button');
      btn?.setAttribute('aria-pressed', String(next === 'dark'));
      const iconSpan = this.shadow.querySelector('.icon');
      if (iconSpan) iconSpan.innerHTML = iconSvg(next === 'dark' ? 'sun' : 'moon', 18);
      const labelSpan = this.shadow.querySelector('.label');
      if (labelSpan) labelSpan.textContent = next === 'dark' ? 'Light' : 'Dark';
    };
    this.render(`<button type="button" class="toggle" aria-pressed="false"><span class="icon">${iconSvg(theme === 'dark' ? 'sun' : 'moon', 18)}</span><span class="label">${theme === 'dark' ? 'Light' : 'Dark'}</span></button>`, `
      :host{display:inline-flex}
      .toggle{display:inline-flex;align-items:center;gap:8px;min-height:var(--touch-target,44px);padding:8px 16px;border-radius:999px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};font-family:${FONT.sans};font-weight:600;cursor:pointer}
      .toggle:hover{background:${COLOR.mist}}
      .toggle:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .icon{display:inline-flex}
    `);
    apply(theme, false);
    this.#media = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
    this.#mediaHandler = () => {
      if (userSelected || presetTheme) return;
      apply(this.#media?.matches ? 'dark' : 'light', false);
    };
    this.#media?.addEventListener('change', this.#mediaHandler);
    this.query('button')?.addEventListener('click', () => {
      userSelected = true;
      apply(theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.#media && this.#mediaHandler) {
      this.#media.removeEventListener('change', this.#mediaHandler);
    }
    this.#media = null;
    this.#mediaHandler = null;
  }
}

class CopyText extends BaseElement {
  connectedCallback(): void {
    this.render('<button type="button" class="copy"><slot></slot></button>', `
      :host{display:inline-flex}
      .copy{display:inline-flex;align-items:center;gap:6px;background:none;border:none;padding:4px 6px;border-radius:8px;font:inherit;color:${COLOR.tealDark};font-weight:600;cursor:pointer}
      .copy:hover{background:${COLOR.mist}}
      .copy:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.query('button')?.addEventListener('click', async () => {
      const text = this.getAttribute('text') ?? this.textContent?.trim() ?? '';
      try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
      this.dispatchEvent(new CustomEvent('ll-copy', { bubbles: true, composed: true, detail: { text } }));
    });
  }
}

class CurrentYear extends BaseElement {
  connectedCallback(): void {
    this.render(`<span>${new Date().getFullYear()}</span>`, `:host{display:inline}`);
  }
}

class ExternalLink extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href') ?? '#';
    this.render(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><slot></slot><span class="icon">${iconSvg('external', 14)}</span></a>`, `
      :host{display:inline-flex}
      a{display:inline-flex;align-items:center;gap:6px;color:${COLOR.tealDark};font-weight:600;text-decoration:none}
      a:hover{text-decoration:underline}
      a:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px;border-radius:4px}
      .icon{display:inline-flex;flex-shrink:0}
    `);
  }
}

class PrintOnly extends BaseElement {
  connectedCallback(): void {
    this.render('<slot></slot>', `
      :host{display:none}
      @media print { :host{display:block} }
    `);
  }
}

export function registerUtilities(): void {
  defineElement('ll-visually-hidden', VisuallyHidden);
  defineElement('ll-aria-live', AriaLive);
  defineElement('ll-format-bytes', FormatBytes);
  defineElement('ll-format-date', FormatDate);
  defineElement('ll-format-number', FormatNumber);
  defineElement('ll-relative-time', RelativeTime);
  defineElement('ll-include', Include);
  defineElement('ll-theme-toggle', ThemeToggle);
  defineElement('ll-copy-text', CopyText);
  defineElement('ll-current-year', CurrentYear);
  defineElement('ll-external-link', ExternalLink);
  defineElement('ll-print-only', PrintOnly);
}
