import { BaseElement, COLOR, FONT, defineElement, escapeHtml, safeClassName } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

class Nav extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? 'Primary';
    this.render(`<nav aria-label="${escapeHtml(label)}"><slot></slot></nav>`, `
      :host{display:block}
      nav{display:flex;flex-wrap:wrap;gap:var(--space-2,0.5rem);align-items:center;font-family:${FONT.sans}}
      ::slotted(a){color:${COLOR.slate};text-decoration:none;font-weight:600;font-size:var(--text-14,14px);padding:8px 12px;border-radius:8px}
      ::slotted(a:hover){color:${COLOR.ink};background:${COLOR.mist}}
    `);
  }
}

class Breadcrumb extends BaseElement {
  connectedCallback(): void {
    this.render('<nav aria-label="Breadcrumb"><ol><slot></slot></ol></nav>', `
      :host{display:block}
      nav{font-family:${FONT.sans}}
      ol{display:flex;flex-wrap:wrap;gap:2px;align-items:center;list-style:none;margin:0;padding:0}
      ::slotted(*) { display:inline-flex; align-items:center; }
    `);
  }
}

class BreadcrumbItem extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href');
    const current = this.hasAttribute('aria-current') || this.getAttribute('aria-current') === 'page';
    const inner = href && !current
      ? `<a href="${escapeHtml(href)}"><slot></slot></a>`
      : `<span aria-current="${current ? 'page' : 'false'}"><slot></slot></span>`;
    this.render(inner, `
      :host{display:inline-flex;align-items:center;font-family:${FONT.sans};font-size:var(--text-14,14px)}
      :host(:not(:last-child))::after{content:"/";margin:0 8px;color:${COLOR.slateLight}}
      a{color:${COLOR.tealDark};text-decoration:none;font-weight:600}
      a:hover{text-decoration:underline}
      span{color:${COLOR.slate};font-weight:600}
      a:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px;border-radius:4px}
    `);
  }
}

class Pagination extends BaseElement {
  connectedCallback(): void {
    const total = Math.max(1, Number.parseInt(this.getAttribute('total') ?? '1', 10) || 1);
    let page = Math.min(total, Math.max(1, Number.parseInt(this.getAttribute('page') ?? '1', 10) || 1));
    const renderAll = () => {
      const windowPages: number[] = [];
      const start = Math.max(1, Math.min(page - 2, total - 4));
      for (let i = start; i <= Math.min(total, start + 4); i++) windowPages.push(i);
      this.render(`
        <nav aria-label="Pagination">
          <button type="button" data-act="prev" ${page <= 1 ? 'disabled' : ''} aria-label="Previous page">${iconSvg('chevron-left', 16)}</button>
          ${windowPages.map((n) => `<button type="button" data-page="${n}" ${n === page ? 'aria-current="page" class="current"' : ''}>${n}</button>`).join('')}
          <button type="button" data-act="next" ${page >= total ? 'disabled' : ''} aria-label="Next page">${iconSvg('chevron-right', 16)}</button>
        </nav>`, `
        :host{display:inline-block}
        nav{display:inline-flex;gap:6px;align-items:center;font-family:${FONT.sans}}
        button{min-width:var(--touch-target,44px);min-height:var(--touch-target,44px);padding:0 12px;border-radius:10px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};font:inherit;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
        button:hover:not([disabled]){background:${COLOR.mist}}
        button[disabled]{opacity:.45;cursor:not-allowed}
        button.current{background:${COLOR.tealDark};border-color:${COLOR.tealDark};color:#fff}
        button:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      `);
      this.shadow.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const target = b as HTMLElement;
        if (target.dataset.act === 'prev') page = Math.max(1, page - 1);
        else if (target.dataset.act === 'next') page = Math.min(total, page + 1);
        else page = Number.parseInt(target.dataset.page ?? '1', 10);
        this.setAttribute('page', String(page));
        this.dispatchEvent(new CustomEvent('ll-pagechange', { bubbles: true, composed: true, detail: { page, total } }));
        renderAll();
      }));
    };
    renderAll();
  }
}

class Tab extends BaseElement {
  connectedCallback(): void {
    const selected = this.hasAttribute('selected');
    const disabled = this.hasAttribute('disabled');
    this.render(`<button type="button" role="tab" id="${escapeHtml(this.id || 'tab')}" aria-selected="${selected}" tabindex="${selected && !disabled ? 0 : -1}" ${disabled ? 'disabled' : ''}><slot></slot></button>`, `
      :host{display:inline-flex}
      button{font-family:${FONT.sans};font-weight:600;font-size:var(--text-14,14px);color:${COLOR.slate};background:none;border:none;border-bottom:3px solid transparent;padding:12px 16px;min-height:var(--touch-target,44px);cursor:pointer}
      button:hover{color:${COLOR.ink}}
      button[aria-selected="true"]{color:${COLOR.tealDark};border-bottom-color:${COLOR.tealDark}}
      button[disabled]{opacity:.45;cursor:not-allowed}
      button:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
  }
  set selected(v: boolean) {
    this.toggleAttribute('selected', v);
    const btn = this.shadow.querySelector('button');
    btn?.setAttribute('aria-selected', String(v));
    btn?.setAttribute('tabindex', v ? '0' : '-1');
  }
  get selected(): boolean { return this.hasAttribute('selected'); }
}

class TabPanel extends BaseElement {
  connectedCallback(): void {
    const selected = this.hasAttribute('selected');
    this.render(`<section role="tabpanel" id="${escapeHtml(this.id || 'panel')}" ${selected ? '' : 'hidden'} tabindex="0"><slot></slot></section>`, `
      :host{display:block}
      section{font-family:${FONT.sans};line-height:1.6;padding-top:var(--space-4,1rem)}
      section:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
    `);
  }
  set selected(v: boolean) {
    this.toggleAttribute('selected', v);
    const panel = this.shadow.querySelector('section');
    if (panel) panel.toggleAttribute('hidden', !v);
  }
  get selected(): boolean { return this.hasAttribute('selected'); }
}

class Tabs extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="tablist" role="tablist"><slot name="tab"></slot></div>
      <slot name="panel"></slot>`, `
      :host{display:block;font-family:${FONT.sans}}
      .tablist{display:flex;gap:4px;border-bottom:1px solid ${COLOR.line};overflow-x:auto}
    `);
    const select = (tabEl: Element) => {
      const tabs = [...this.querySelectorAll('ll-tab')];
      const panels = [...this.querySelectorAll('ll-tab-panel')];
      tabs.forEach((t) => { (t as unknown as Tab).selected = t === tabEl; });
      const idx = tabs.indexOf(tabEl);
      panels.forEach((p, i) => { (p as unknown as TabPanel).selected = i === idx; });
      const btn = (tabEl as HTMLElement).shadowRoot?.querySelector('button');
      btn?.focus();
    };
    this.addEventListener('click', (e) => {
      const path = (e as MouseEvent).composedPath();
      const tabEl = path.find((n) => (n as Element)?.tagName === 'LL-TAB') as Element | undefined;
      if (tabEl) select(tabEl);
    });
    this.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key !== 'ArrowRight' && ke.key !== 'ArrowLeft') return;
      const tabs = [...this.querySelectorAll('ll-tab')].filter((t) => !t.hasAttribute('disabled'));
      if (tabs.length === 0) return;
      const idx = tabs.findIndex((t) => (t as unknown as Tab).selected);
      const from = idx === -1 ? 0 : idx;
      const next = ke.key === 'ArrowRight'
        ? tabs[(from + 1) % tabs.length]
        : tabs[(from - 1 + tabs.length) % tabs.length];
      if (next) { select(next); ke.preventDefault(); }
    });
    const slot = this.shadow.querySelector('slot[name="tab"]');
    slot?.addEventListener('slotchange', () => {
      const tabs = [...this.querySelectorAll('ll-tab')];
      const active = tabs.find((t) => (t as unknown as Tab).selected) ?? tabs[0];
      if (active) {
        if (!(active as unknown as Tab).selected) (active as unknown as Tab).selected = true;
        const panels = [...this.querySelectorAll('ll-tab-panel')];
        const idx = tabs.indexOf(active);
        panels.forEach((p, i) => { (p as unknown as TabPanel).selected = i === idx; });
      }
    });
  }
}

class AccordionItem extends BaseElement {
  connectedCallback(): void {
    const openAttr = this.hasAttribute('open');
    this.render(`
      <div class="item">
        <h3 class="head"><button type="button" aria-expanded="${openAttr}"><span class="htitle"><slot name="title"></slot></span><span class="chev" aria-hidden="true">${iconSvg('chevron-down', 18)}</span></button></h3>
        <div class="panel" ${openAttr ? '' : 'hidden'}><div class="panel-inner"><slot></slot></div></div>
      </div>`, `
      :host{display:block}
      .item{border:1px solid ${COLOR.line};border-radius:12px;background:${COLOR.surface};overflow:hidden}
      .head{margin:0}
      button{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:var(--touch-target,44px);padding:14px 18px;background:none;border:none;font:inherit;font-weight:700;font-size:var(--text-15,15px);color:${COLOR.ink};cursor:pointer;text-align:left}
      button:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:-2px}
      .chev{display:inline-flex;transition:transform .2s ease;color:${COLOR.slate}}
      button[aria-expanded="true"] .chev{transform:rotate(180deg)}
      .panel-inner{padding:0 18px 16px;color:${COLOR.slate};line-height:1.6;font-family:${FONT.sans}}
    `);
    this.query('button')?.addEventListener('click', () => {
      const btn = this.query('button');
      const panel = this.query('.panel');
      const next = btn?.getAttribute('aria-expanded') !== 'true';
      btn?.setAttribute('aria-expanded', String(next));
      this.toggleAttribute('open', next);
      if (panel) panel.toggleAttribute('hidden', !next);
    });
  }
}

class Accordion extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="acc"><slot></slot></div>', `
      :host{display:block}
      .acc{display:grid;gap:10px}
    `);
  }
}

class Menu extends BaseElement {
  connectedCallback(): void {
    this.render('<div role="menu"><slot></slot></div>', `
      :host{display:block;min-width:200px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:12px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:6px;font-family:${FONT.sans}}
    `);
    const items = (): HTMLElement[] =>
      [...this.querySelectorAll<HTMLElement>('ll-menu-item')].filter((el) => !el.hasAttribute('disabled'));
    const focusItem = (index: number): void => {
      const list = items();
      if (list.length === 0) return;
      const wrapped = (index + list.length) % list.length;
      list[wrapped]?.shadowRoot?.querySelector<HTMLElement>('a,button')?.focus();
    };
    this.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'ArrowDown') { focusItem(0); ke.preventDefault(); }
      else if (ke.key === 'ArrowUp') { focusItem(-1); ke.preventDefault(); }
      else if (ke.key === 'Escape') { this.dispatchEvent(new CustomEvent('ll-menu-close', { bubbles: true, composed: true })); }
    });
  }
  close(): void {
    this.dispatchEvent(new CustomEvent('ll-menu-close', { bubbles: true, composed: true }));
  }
}

class MenuItem extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href');
    const disabled = this.hasAttribute('disabled');
    const icon = this.getAttribute('icon');
    const inner = `${icon ? `<span class="icon">${iconSvg(icon, 16)}</span>` : ''}<slot></slot>`;
    const html = href
      ? `<a role="menuitem" href="${escapeHtml(href)}" ${disabled ? 'aria-disabled="true" tabindex="-1"' : ''}>${inner}</a>`
      : `<button type="button" role="menuitem" ${disabled ? 'disabled' : ''}>${inner}</button>`;
    this.render(html, `
      :host{display:block}
      a,button{display:flex;align-items:center;gap:10px;width:100%;min-height:var(--touch-target,44px);padding:8px 10px;border-radius:8px;border:none;background:none;font:inherit;font-weight:600;font-size:var(--text-14,14px);color:${COLOR.ink};text-decoration:none;cursor:pointer;text-align:left}
      a:hover,button:hover{background:${COLOR.mist}}
      a:focus-visible,button:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:-2px}
      [disabled],[aria-disabled="true"]{opacity:.5;pointer-events:none}
      .icon{display:inline-flex;color:${COLOR.slate};flex-shrink:0}
    `);
  }
}

class MenuLabel extends BaseElement {
  connectedCallback(): void {
    this.render('<div role="presentation"><slot></slot></div>', `
      :host{display:block}
      div{padding:8px 10px 4px;font-family:${FONT.sans};font-size:var(--text-12,12px);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${COLOR.slateLight}}
    `);
  }
}

class Dropdown extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? 'Menu';
    this.render(`
      <div class="wrap">
        <button type="button" class="trigger" aria-haspopup="menu" aria-expanded="false"><slot name="trigger">${escapeHtml(label)}</slot><span class="chev">${iconSvg('chevron-down', 16)}</span></button>
        <div class="panel" role="menu"><slot></slot></div>
      </div>`, `
      :host{display:inline-block;position:relative}
      .wrap{position:relative;display:inline-block}
      .trigger{display:inline-flex;align-items:center;gap:8px;min-height:var(--touch-target,44px);padding:10px 16px;border-radius:999px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};font-family:${FONT.sans};font-weight:600;font-size:var(--text-14,14px);cursor:pointer}
      .trigger:hover{background:${COLOR.mist}}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .chev{display:inline-flex;transition:transform .2s ease}
      .trigger[aria-expanded="true"] .chev{transform:rotate(180deg)}
      .panel{display:none;position:absolute;top:calc(100% + 6px);left:0;z-index:var(--z-overlay,200);min-width:220px}
      .panel.open{display:block}
    `);
    const trigger = this.query<HTMLButtonElement>('.trigger');
    const panel = this.query('.panel');
    let open = false;
    const setOpen = (v: boolean) => {
      open = v;
      panel?.classList.toggle('open', v);
      trigger?.setAttribute('aria-expanded', String(v));
    };
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    this.listenDocument('click', () => setOpen(false));
    this.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape') { setOpen(false); trigger?.focus(); }
    });
  }
}

class Step extends BaseElement {
  connectedCallback(): void {
    const state = safeClassName(this.getAttribute('state'), 'upcoming');
    const icon = state === 'complete' ? iconSvg('check', 14) : '<span class="dotnum"></span>';
    this.render(`
      <div class="step step--${state}">
        <span class="marker" aria-hidden="true">${icon}</span>
        <span class="body"><slot></slot></span>
      </div>`, `
      :host{display:block;flex:1;min-width:0}
      .step{display:flex;gap:10px;align-items:flex-start;font-family:${FONT.sans}}
      .marker{flex-shrink:0;width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:2px solid ${COLOR.line};color:${COLOR.slateLight};background:${COLOR.surface}}
      .marker .dotnum{width:8px;height:8px;border-radius:50%;background:currentColor}
      .step--current .marker{border-color:${COLOR.tealDark};color:${COLOR.tealDark}}
      .step--complete .marker{background:${COLOR.tealDark};border-color:${COLOR.tealDark};color:#fff}
      .body{padding-top:3px;font-weight:600;color:${COLOR.slate};font-size:var(--text-14,14px)}
      .step--current .body{color:${COLOR.ink}}
    `);
  }
}

class Steps extends BaseElement {
  connectedCallback(): void {
    this.render('<ol><slot></slot></ol>', `
      :host{display:block}
      ol{display:flex;flex-wrap:wrap;gap:var(--space-4,1rem);list-style:none;margin:0;padding:0;font-family:${FONT.sans}}
    `);
  }
}

class SkipLink extends BaseElement {
  connectedCallback(): void {
    const href = this.getAttribute('href') ?? '#main';
    this.render(`<a class="skip" href="${escapeHtml(href)}"><slot>Skip to content</slot></a>`, `
      :host{display:inline-block}
      .skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;background:${COLOR.tealBright};color:${COLOR.deep};font-family:${FONT.sans};font-weight:700;padding:12px 18px;border-radius:0 0 12px 0;z-index:var(--z-skip,100)}
      .skip:focus{position:fixed;left:0;top:0;width:auto;height:auto}
    `);
  }
}

export function registerNavigation(): void {
  defineElement('ll-nav', Nav);
  defineElement('ll-breadcrumb', Breadcrumb);
  defineElement('ll-breadcrumb-item', BreadcrumbItem);
  defineElement('ll-pagination', Pagination);
  defineElement('ll-tabs', Tabs);
  defineElement('ll-tab', Tab);
  defineElement('ll-tab-panel', TabPanel);
  defineElement('ll-accordion', Accordion);
  defineElement('ll-accordion-item', AccordionItem);
  defineElement('ll-menu', Menu);
  defineElement('ll-menu-item', MenuItem);
  defineElement('ll-menu-label', MenuLabel);
  defineElement('ll-dropdown', Dropdown);
  defineElement('ll-steps', Steps);
  defineElement('ll-step', Step);
  defineElement('ll-skip-link', SkipLink);
}
