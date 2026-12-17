import { BaseElement, COLOR, FONT, defineElement, escapeHtml, safeCssValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

class Dialog extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? 'Dialog';
    this.render(`
      <dialog aria-label="${escapeHtml(label)}">
        <div class="head">
          <span class="title" id="title"><slot name="title"></slot></span>
          <button type="button" class="close" aria-label="Close dialog">${iconSvg('x', 18)}</button>
        </div>
        <div class="body"><slot></slot></div>
        <div class="foot"><slot name="footer"></slot></div>
      </dialog>`, `
      :host{display:inline-block}
      dialog{border:none;border-radius:16px;padding:0;width:min(560px,calc(100vw - 40px));max-height:calc(100vh - 80px);box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45));font-family:${FONT.sans};color:${COLOR.ink}}
      dialog::backdrop{background:rgba(11,18,32,.55);backdrop-filter:blur(3px)}
      .head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid ${COLOR.line};font-weight:700;font-size:var(--text-15,15px)}
      .body{padding:18px 20px;line-height:1.6;color:${COLOR.slate}}
      .foot{display:flex;gap:10px;justify-content:flex-end;padding:14px 20px;border-top:1px solid ${COLOR.line}}
      .foot:empty{display:none}
      .close{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border:none;background:none;cursor:pointer;color:${COLOR.slate};padding:6px;border-radius:8px}
      .close:hover{color:${COLOR.ink};background:${COLOR.mist}}
      .close:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    const syncName = (): void => {
      const hasTitle = (titleSlot?.assignedNodes({ flatten: true }) ?? []).some((n) => n.textContent?.trim());
      if (hasTitle) {
        dialog?.setAttribute('aria-labelledby', 'title');
        dialog?.removeAttribute('aria-label');
      } else {
        dialog?.removeAttribute('aria-labelledby');
        dialog?.setAttribute('aria-label', label);
      }
    };
    titleSlot?.addEventListener('slotchange', syncName);
    syncName();
    this.query('.close')?.addEventListener('click', () => this.close());
    dialog?.addEventListener('click', (e) => {
      if (e.target === dialog) this.close();
    });
    dialog?.addEventListener('close', () => {
      this.dispatchEvent(new CustomEvent('ll-close', { bubbles: true, composed: true }));
    });
    dialog?.addEventListener('cancel', () => {
      this.dispatchEvent(new CustomEvent('ll-cancel', { bubbles: true, composed: true }));
    });
  }
  show(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }
  close(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else {
      dialog.removeAttribute('open');
      this.dispatchEvent(new CustomEvent('ll-close', { bubbles: true, composed: true }));
    }
  }
}

class Drawer extends BaseElement {
  connectedCallback(): void {
    const side = this.getAttribute('side') ?? 'right';
    const open = this.hasAttribute('open');
    this.render(`
      <div class="scrim" ${open ? '' : 'hidden'}></div>
      <div class="panel panel--${escapeHtml(side)}" role="dialog" aria-modal="true" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Panel')}" tabindex="-1" ${open ? '' : 'hidden'}>
        <div class="head"><span class="title"><slot name="title"></slot></span><button type="button" class="close" aria-label="Close panel">${iconSvg('x', 18)}</button></div>
        <div class="body"><slot></slot></div>
      </div>`, `
      :host{display:inline-block}
      .scrim{position:fixed;inset:0;background:rgba(11,18,32,.55);z-index:var(--z-overlay,200)}
      .panel{position:fixed;z-index:calc(var(--z-overlay,200) + 1);background:${COLOR.surface};color:${COLOR.ink};font-family:${FONT.sans};display:flex;flex-direction:column;box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45))}
      .panel[hidden],.scrim[hidden]{display:none}
      .panel--right{top:0;right:0;height:100%;width:min(380px,90vw)}
      .panel--left{top:0;left:0;height:100%;width:min(380px,90vw)}
      .panel--top{top:0;left:0;width:100%;max-height:80vh}
      .panel--bottom{bottom:0;left:0;width:100%;max-height:80vh}
      .head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid ${COLOR.line};font-weight:700}
      .body{padding:18px 20px;overflow-y:auto;line-height:1.6}
      .close{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border:none;background:none;cursor:pointer;color:${COLOR.slate};padding:6px;border-radius:8px}
      .close:hover{color:${COLOR.ink};background:${COLOR.mist}}
      .close:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.query('.close')?.addEventListener('click', () => this.close());
    this.query('.scrim')?.addEventListener('click', () => this.close());
    this.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Escape') {
        this.close();
        return;
      }
      if (ke.key !== 'Tab') return;
      const panel = this.query('.panel') as HTMLElement | null;
      if (!panel || panel.hasAttribute('hidden')) return;
      const focusable = [
        ...panel.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => !el.hasAttribute('disabled'));
      if (focusable.length === 0) {
        ke.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (ke.shiftKey && document.activeElement === first) {
        ke.preventDefault();
        last.focus();
      } else if (!ke.shiftKey && document.activeElement === last) {
        ke.preventDefault();
        first.focus();
      }
    });
  }
  #returnFocus: HTMLElement | null = null;
  attributeChangedCallback(name: string): void {
    if (name !== 'open') return;
    const isOpen = this.hasAttribute('open');
    this.query('.scrim')?.toggleAttribute('hidden', !isOpen);
    this.query('.panel')?.toggleAttribute('hidden', !isOpen);
    if (isOpen) {
      const panel = this.query('.panel') as HTMLElement | null;
      const first = panel?.querySelector<HTMLElement>('button, [href], input, select, textarea');
      (first ?? panel)?.focus();
    }
  }
  static get observedAttributes(): string[] { return ['open']; }
  open(): void {
    this.#returnFocus = document.activeElement as HTMLElement | null;
    this.setAttribute('open', '');
  }
  close(): void {
    this.removeAttribute('open');
    this.dispatchEvent(new CustomEvent('ll-close', { bubbles: true, composed: true }));
    this.#returnFocus?.focus();
    this.#returnFocus = null;
  }
}

class Popover extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="wrap">
        <button type="button" class="trigger" aria-haspopup="dialog" aria-expanded="false"><slot name="trigger">Open</slot></button>
        <div class="panel" role="dialog" hidden><slot></slot></div>
      </div>`, `
      :host{display:inline-block;position:relative}
      .wrap{position:relative;display:inline-block}
      .trigger{display:inline-flex;align-items:center;gap:8px;min-height:var(--touch-target,44px);padding:10px 16px;border-radius:999px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};font-family:${FONT.sans};font-weight:600;font-size:var(--text-14,14px);cursor:pointer}
      .trigger:hover{background:${COLOR.mist}}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .panel{position:absolute;top:calc(100% + 8px);left:0;z-index:var(--z-overlay,200);min-width:240px;max-width:320px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:16px;font-family:${FONT.sans};line-height:1.55}
    `);
    const trigger = this.query<HTMLButtonElement>('.trigger');
    const panel = this.query('.panel');
    let open = false;
    const setOpen = (v: boolean) => {
      open = v;
      panel?.toggleAttribute('hidden', !v);
      trigger?.setAttribute('aria-expanded', String(v));
    };
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    this.listenDocument('click', () => setOpen(false));
    this.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key !== 'Escape') return;
      setOpen(false);
      trigger?.focus();
    });
  }
}

class Tooltip extends BaseElement {
  connectedCallback(): void {
    const side = this.getAttribute('placement') ?? 'top';
    this.render(`
      <span class="wrap">
        <slot></slot>
        <span class="tip tip--${escapeHtml(side)}" role="tooltip"><slot name="content"></slot></span>
      </span>`, `
      :host{display:inline-block}
      .wrap{position:relative;display:inline-flex}
      .tip{position:absolute;z-index:var(--z-overlay,200);background:${COLOR.deep};color:${COLOR.surface};font-family:${FONT.sans};font-size:var(--text-13,13px);line-height:1.45;padding:8px 12px;border-radius:8px;max-width:240px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .15s ease,visibility .15s;white-space:normal}
      .tip--top{bottom:calc(100% + 8px);left:50%;transform:translateX(-50%)}
      .tip--bottom{top:calc(100% + 8px);left:50%;transform:translateX(-50%)}
      .tip--left{right:calc(100% + 8px);top:50%;transform:translateY(-50%)}
      .tip--right{left:calc(100% + 8px);top:50%;transform:translateY(-50%)}
      .wrap:hover .tip,.wrap:focus-within .tip{opacity:1;visibility:visible}
      .tip:empty{display:none}
    `);
  }
}

class HoverCard extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <span class="wrap">
        <slot name="trigger"></slot>
        <span class="card" role="tooltip"><slot></slot></span>
      </span>`, `
      :host{display:inline-block}
      .wrap{position:relative;display:inline-flex}
      .card{position:absolute;top:calc(100% + 10px);left:0;z-index:var(--z-overlay,200);width:min(320px,80vw);background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:16px;font-family:${FONT.sans};line-height:1.55;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .15s ease,visibility .15s}
      .wrap:hover .card,.wrap:focus-within .card{opacity:1;visibility:visible;pointer-events:auto}
    `);
  }
}

class CommandMenu extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <dialog aria-label="${escapeHtml(this.getAttribute('label') ?? 'Command menu')}">
        <div class="search"><span class="icon">${iconSvg('search', 18)}</span><input type="text" placeholder="${escapeHtml(this.getAttribute('placeholder') ?? 'Type a command…')}" aria-label="Filter commands"></div>
        <div class="results"><slot></slot></div>
      </dialog>`, `
      :host{display:inline-block}
      dialog{border:none;border-radius:16px;padding:0;width:min(560px,calc(100vw - 40px));box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45));font-family:${FONT.sans};overflow:hidden}
      dialog::backdrop{background:rgba(11,18,32,.55)}
      .search{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid ${COLOR.line};color:${COLOR.slate}}
      .search input{flex:1;border:none;font:inherit;font-size:var(--text-15,15px);color:${COLOR.ink};background:none}
      .search input:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:-2px;border-radius:6px}
      .results{padding:8px;max-height:320px;overflow-y:auto}
      ::slotted(a),::slotted(button){display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;border-radius:8px;border:none;background:none;font:inherit;font-weight:600;color:${COLOR.ink};text-decoration:none;cursor:pointer;text-align:left}
      ::slotted(a:hover),::slotted(button:hover){background:${COLOR.mist}}
    `);
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    const input = this.query<HTMLInputElement>('input');
    const onFilter = () => {
      const q = (input?.value ?? '').toLowerCase();
      for (const el of this.querySelectorAll<HTMLElement>('a,button,ll-menu-item')) {
        el.style.display = el.textContent?.toLowerCase().includes(q) ? '' : 'none';
      }
    };
    input?.addEventListener('input', onFilter);
    input?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') {
        const first = [...this.querySelectorAll<HTMLElement>('a,button,ll-menu-item')].find((el) => el.style.display !== 'none');
        if (first) {
          if (first.tagName === 'LL-MENU-ITEM') {
            (first.shadowRoot?.querySelector('a,button') as HTMLElement | null)?.click();
          } else {
            first.click();
          }
        }
        this.close();
      }
    });
    dialog?.addEventListener('click', (e) => { if (e.target === dialog) this.close(); });
    if (this.hasAttribute('open')) this.open();
  }
  open(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog?.setAttribute('open', '');
    this.query<HTMLInputElement>('input')?.focus();
  }
  close(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (dialog && typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog?.removeAttribute('open');
  }
}

class ImageComparer extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="wrap">
        <slot name="after"></slot>
        <div class="before"><slot name="before"></slot></div>
        <div class="handle" aria-hidden="true"><span class="knob">${iconSvg('chevron-left', 14)}${iconSvg('chevron-right', 14)}</span></div>
        <input type="range" min="0" max="100" value="50" aria-label="Comparison position">
      </div>`, `
      :host{display:block}
      .wrap{position:relative;overflow:hidden;border-radius:14px;line-height:0}
      ::slotted(img){width:100%;height:auto;display:block}
      .before{position:absolute;inset:0;width:50%;overflow:hidden}
      .before ::slotted(img){width:var(--compare-w,100%);max-width:none}
      .handle{position:absolute;top:0;bottom:0;left:50%;width:3px;background:#fff;transform:translateX(-50%);box-shadow:0 0 12px rgb(0 0 0 / .4)}
      .knob{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;border-radius:50%;background:#fff;color:${COLOR.ink};display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgb(0 0 0 / .3)}
      input[type="range"]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
      input:focus-visible{outline:none}
      .wrap:focus-within{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
    const range = this.query<HTMLInputElement>('input');
    const before = this.query<HTMLElement>('.before');
    const handle = this.query<HTMLElement>('.handle');
    const apply = (v: number) => {
      if (before) before.style.width = `${v}%`;
      if (handle) handle.style.left = `${v}%`;
      const wrap = this.query('.wrap') as HTMLElement | null;
      if (wrap) wrap.style.setProperty('--compare-w', `${10000 / Math.max(1, v)}%`);
    };
    range?.addEventListener('input', () => apply(Number(range.value)));
    apply(50);
  }
}

class SplitPanel extends BaseElement {
  connectedCallback(): void {
    const initial = Number.parseInt(this.getAttribute('position') ?? '50', 10) || 50;
    this.render(`
      <div class="wrap">
        <div class="first"><slot name="first"></slot></div>
        <div class="second"><slot name="second"></slot></div>
        <button type="button" class="divider" aria-label="Resize panels" aria-valuemin="10" aria-valuemax="90" aria-valuenow="${initial}"><span class="grip" aria-hidden="true"></span></button>
      </div>`, `
      :host{display:block}
      .wrap{position:relative;display:flex;min-height:120px}
      .first{width:${initial}%;min-width:10%;overflow:hidden}
      .second{flex:1;min-width:10%;overflow:hidden}
      .divider{position:absolute;top:0;bottom:0;left:${initial}%;width:28px;transform:translateX(-50%);background:transparent;border:none;cursor:ew-resize;display:flex;align-items:center;justify-content:center;padding:0}
      .grip{width:4px;height:56px;border-radius:999px;background:${COLOR.slateLight};box-shadow:0 0 0 1px ${COLOR.surface}}
      .divider:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:-2px}
    `);
    const divider = this.query('.divider') as HTMLElement | null;
    const wrap = this.query('.wrap') as HTMLElement | null;
    const first = this.query('.first') as HTMLElement | null;
    let dragging = false;
    const move = (clientX: number) => {
      if (!wrap || !first || !divider) return;
      const rect = wrap.getBoundingClientRect();
      const pct = Math.round(((clientX - rect.left) / rect.width) * 1000) / 10;
      const clamped = Math.max(10, Math.min(90, pct));
      first.style.width = `${clamped}%`;
      divider.style.left = `${clamped}%`;
      divider.setAttribute('aria-valuenow', String(Math.round(clamped)));
    };
    divider?.addEventListener('pointerdown', (e) => { dragging = true; (e as PointerEvent).preventDefault(); });
    const onMove = (e: PointerEvent) => { if (dragging) move(e.clientX); };
    const onUp = () => { dragging = false; };
    this.listenDocument('pointermove', onMove as EventListener);
    this.listenDocument('pointerup', onUp);
    divider?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      const current = Number.parseInt(divider.getAttribute('aria-valuenow') ?? '50', 10);
      if (ke.key === 'ArrowLeft') move(wrap!.getBoundingClientRect().left + ((current - 2) / 100) * wrap!.clientWidth);
      if (ke.key === 'ArrowRight') move(wrap!.getBoundingClientRect().left + ((current + 2) / 100) * wrap!.clientWidth);
    });
  }
}

class Gallery extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="gallery">
        <div class="main"><slot name="main"></slot></div>
        <div class="thumbs"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .main{border-radius:14px;overflow:hidden;background:${COLOR.mist}}
      ::slotted(img){width:100%;height:auto;display:block}
      .slot-main-img{width:100%}
      .thumbs{display:flex;gap:10px;margin-top:10px;overflow-x:auto;padding-bottom:4px}
      .thumbs slot{display:none}
      .thumbs button{border:2px solid transparent;border-radius:10px;padding:0;background:none;cursor:pointer;flex-shrink:0;line-height:0}
      .thumbs button[aria-current="true"]{border-color:${COLOR.tealDark}}
      .thumbs ::slotted(img){width:88px;height:64px;object-fit:cover;border-radius:8px;display:block}
      .thumbs button img{width:88px;height:64px;object-fit:cover;border-radius:8px;display:block}
    `);
    const mainSlot = this.shadow.querySelector('slot[name="main"]') as HTMLSlotElement | null;
    const thumbSlot = this.shadow.querySelector('slot:not([name])') as HTMLSlotElement | null;
    const thumbs = thumbSlot?.assignedElements() ?? [];
    thumbs.forEach((thumb, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Show image ${idx + 1}`);
      if (idx === 0) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', () => {
        const src = (thumb as HTMLImageElement).src;
        const alt = (thumb as HTMLImageElement).alt ?? '';
        const mainImg = mainSlot?.assignedElements()[0] as HTMLImageElement | undefined;
        if (mainImg) {
          mainImg.src = src;
          mainImg.alt = alt;
        } else if (mainSlot) {
          mainSlot.innerHTML = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" style="width:100%;height:auto;display:block">`;
        }
        this.shadow.querySelectorAll('.thumbs button').forEach((b) => b.removeAttribute('aria-current'));
        btn.setAttribute('aria-current', 'true');
      });
      btn.appendChild(thumb.cloneNode(true));
      this.shadow.querySelector('.thumbs')?.appendChild(btn);
    });
  }
}

class Lightbox extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <button type="button" class="thumb"><slot></slot></button>
      <dialog aria-label="${escapeHtml(this.getAttribute('label') ?? 'Image preview')}">
        <button type="button" class="close" aria-label="Close preview">${iconSvg('x', 20)}</button>
        <div class="full"><slot name="full"></slot></div>
      </dialog>`, `
      :host{display:inline-block}
      .thumb{border:none;background:none;padding:0;cursor:zoom-in;line-height:0;border-radius:12px}
      .thumb:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .thumb ::slotted(img){width:120px;height:auto;display:block;border-radius:12px}
      dialog{border:none;padding:0;background:transparent;max-width:min(1100px,94vw);max-height:92vh}
      dialog::backdrop{background:rgba(11,18,32,.82)}
      .full ::slotted(img){width:100%;height:auto;display:block;border-radius:12px}
      .close{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(11,18,32,.75);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:1}
      .close:focus-visible{outline:2px solid ${COLOR.tealBright};outline-offset:2px}
    `);
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    this.query('.thumb')?.addEventListener('click', () => {
      if (dialog && typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
      else dialog?.setAttribute('open', '');
    });
    this.query('.close')?.addEventListener('click', () => {
      if (dialog && typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog?.removeAttribute('open');
    });
  }
}

class VideoEmbed extends BaseElement {
  connectedCallback(): void {
    const src = this.getAttribute('src') ?? '';
    const title = this.getAttribute('title') ?? 'Video';
    this.render(`<div class="frame"><iframe src="${escapeHtml(src)}" title="${escapeHtml(title)}" loading="lazy" allowfullscreen></iframe></div>`, `
      :host{display:block}
      .frame{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:${COLOR.deep}}
      iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
    `);
  }
}

class AudioPlayer extends BaseElement {
  connectedCallback(): void {
    const src = this.getAttribute('src') ?? '';
    const title = this.getAttribute('title') ?? '';
    this.render(`
      <div class="player">
        ${title ? `<div class="title">${escapeHtml(title)}</div>` : ''}
        <audio controls src="${escapeHtml(src)}" preload="none"><slot>Your browser does not support audio playback.</slot></audio>
      </div>`, `
      :host{display:block}
      .player{display:grid;gap:8px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;padding:16px;font-family:${FONT.sans}}
      .title{font-weight:700}
      audio{width:100%}
    `);
  }
}

class AspectRatio extends BaseElement {
  connectedCallback(): void {
    const ratio = safeCssValue(this.getAttribute('ratio'), '16 / 9');
    this.render('<slot></slot>', `
      :host{display:block;aspect-ratio:${ratio};overflow:hidden}
      ::slotted(*) { width:100%; height:100%; object-fit:cover; display:block; }
    `);
  }
}

class MediaObject extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="media">
        <div class="thumb"><slot name="media"></slot></div>
        <div class="body"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .media{display:flex;gap:16px;align-items:flex-start;font-family:${FONT.sans}}
      .thumb{flex-shrink:0;line-height:0}
      .thumb:empty{display:none}
      ::slotted(img){width:88px;height:88px;object-fit:cover;border-radius:12px}
      .body{flex:1;min-width:0;line-height:1.55;color:${COLOR.slate}}
      @media (max-width:520px){ .media{flex-direction:column} }
    `);
  }
}

export function registerOverlay(): void {
  defineElement('ll-dialog', Dialog);
  defineElement('ll-drawer', Drawer);
  defineElement('ll-popover', Popover);
  defineElement('ll-tooltip', Tooltip);
  defineElement('ll-hover-card', HoverCard);
  defineElement('ll-command-menu', CommandMenu);
  defineElement('ll-image-comparer', ImageComparer);
  defineElement('ll-split-panel', SplitPanel);
}

export function registerMedia(): void {
  defineElement('ll-gallery', Gallery);
  defineElement('ll-lightbox', Lightbox);
  defineElement('ll-video-embed', VideoEmbed);
  defineElement('ll-audio-player', AudioPlayer);
  defineElement('ll-aspect-ratio', AspectRatio);
  defineElement('ll-media-object', MediaObject);
}
