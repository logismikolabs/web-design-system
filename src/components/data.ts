import { BaseElement, COLOR, FONT, defineElement, escapeHtml, safeCssValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

class Card extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="media"><slot name="media"></slot></div>
      <div class="head"><slot name="header"></slot></div>
      <div class="body"><slot></slot></div>
      <div class="foot"><slot name="footer"></slot></div>`, `
      :host{display:block;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;overflow:hidden;font-family:${FONT.sans}}
      :host(:hover){box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08))}
      .media:empty,.head:empty,.foot:empty{display:none}
      ::slotted(img){width:100%;height:auto;display:block}
      .head,.body,.foot{padding-inline:var(--space-5,1.25rem)}
      .head{padding-top:var(--space-4,1rem);font-weight:700}
      .body{padding-block:var(--space-3,0.75rem);color:${COLOR.slate};line-height:1.55}
      .foot{padding-bottom:var(--space-4,1rem);display:flex;gap:10px;flex-wrap:wrap;align-items:center}
    `);
  }
}

class Table extends BaseElement {
  connectedCallback(): void {
    let columns: string[] = [];
    let rows: string[][] = [];
    try { columns = JSON.parse(this.getAttribute('columns') ?? '[]') as string[]; } catch { columns = []; }
    try { rows = JSON.parse(this.getAttribute('rows') ?? '[]') as string[][]; } catch { rows = []; }
    const caption = this.getAttribute('caption') ?? '';
    this.render(`
      <div class="wrap"><table>
        ${caption ? `<caption>${escapeHtml(caption)}</caption>` : ''}
        ${columns.length ? `<thead><tr>${columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('')}</tr></thead>` : ''}
        <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(String(c))}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div><slot></slot>`, `
      :host{display:block;font-family:${FONT.sans}}
      .wrap{overflow-x:auto;border:1px solid ${COLOR.line};border-radius:12px;background:${COLOR.surface}}
      table{width:100%;border-collapse:collapse;font-size:var(--text-14,14px)}
      caption{text-align:left;font-weight:700;padding:12px 16px}
      th,td{text-align:left;padding:12px 16px;border-bottom:1px solid ${COLOR.line};white-space:nowrap}
      th{background:${COLOR.mist};font-size:var(--text-12,12px);text-transform:uppercase;letter-spacing:.04em;color:${COLOR.slate}}
      tr:last-child td{border-bottom:none}
      tbody tr:hover td{background:${COLOR.mist}}
    `);
  }
}

class List extends BaseElement {
  connectedCallback(): void {
    this.render('<ul><slot></slot></ul>', `
      :host{display:block}
      ul{list-style:none;margin:0;padding:0;display:grid;gap:2px;font-family:${FONT.sans}}
    `);
  }
}

class ListItem extends BaseElement {
  connectedCallback(): void {
    const icon = this.getAttribute('icon');
    this.render(`<li><span class="icon">${icon ? iconSvg(icon, 18) : '<slot name="icon"></slot>'}</span><span class="body"><slot></slot></span><span class="end"><slot name="end"></slot></span></li>`, `
      :host{display:block}
      li{display:flex;align-items:center;gap:12px;min-height:44px;padding:10px 12px;border-radius:10px;font-family:${FONT.sans}}
      li:hover{background:${COLOR.mist}}
      .icon{display:inline-flex;color:${COLOR.tealDark};flex-shrink:0}
      .icon:empty{display:none}
      .body{flex:1;min-width:0}
      .end{display:inline-flex;flex-shrink:0}
      .end:empty{display:none}
    `);
  }
}

class Avatar extends BaseElement {
  connectedCallback(): void {
    const name = this.getAttribute('name') ?? '';
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
    const tone = this.getAttribute('tone') ?? 'teal';
    const tones: Record<string, string> = {
      teal: `background:${COLOR.tealDark};color:#fff`,
      dark: `background:${COLOR.deep};color:${COLOR.tealBright}`,
      amber: `background:var(--color-amber,#fbbf24);color:${COLOR.deep}`,
      slate: `background:${COLOR.slate};color:#fff`,
    };
    this.render(`<span class="avatar avatar--${escapeHtml(tone)}" role="img" aria-label="${escapeHtml(name)}"><slot><span aria-hidden="true">${escapeHtml(initials)}</span></slot></span>`, `
      :host{display:inline-flex}
      .avatar{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border-radius:50%;font-family:${FONT.sans};font-weight:700;font-size:var(--text-13,13px);overflow:hidden;${tones[tone] ?? tones.teal}}
      .avatar ::slotted(img){width:100%;height:100%;object-fit:cover}
      :host([size="sm"]) .avatar{width:32px;height:32px;font-size:var(--text-12,12px)}
      :host([size="lg"]) .avatar{width:56px;height:56px;font-size:var(--text-15,15px)}
    `);
  }
}

class AvatarGroup extends BaseElement {
  connectedCallback(): void {
    this.render('<div><slot></slot></div>', `
      :host{display:inline-flex}
      div{display:inline-flex}
      ::slotted(*) { margin-left: -10px; border: 2px solid ${COLOR.surface}; border-radius: 50%; }
      ::slotted(:first-child) { margin-left: 0; }
    `);
  }
}

class Stat extends BaseElement {
  connectedCallback(): void {
    const trend = this.getAttribute('trend');
    const trendIcon = trend === 'up' ? 'arrow-up' : trend === 'down' ? 'chevron-down' : null;
    this.render(`
      <div class="stat">
        <div class="label"><slot name="label"></slot></div>
        <div class="value"><slot name="value"></slot></div>
        <div class="sub">${trendIcon ? `<span class="trend trend--${escapeHtml(trend ?? '')}">${iconSvg(trendIcon, 14)}</span>` : ''}<slot></slot></div>
      </div>`, `
      :host{display:block}
      .stat{font-family:${FONT.sans}}
      .label{font-size:var(--text-12,12px);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${COLOR.slateLight}}
      .label:empty,.sub:empty{display:none}
      .value{font-size:2rem;font-weight:700;line-height:1.15;margin:4px 0}
      .sub{display:flex;align-items:center;gap:6px;color:${COLOR.slate};font-size:var(--text-13,13px)}
      .trend{display:inline-flex}
      .trend--up{color:${COLOR.tealDark}}
      .trend--down{color:${COLOR.danger}}
    `);
  }
}

class KeyValue extends BaseElement {
  connectedCallback(): void {
    this.render('<dl><slot></slot></dl>', `
      :host{display:block;font-family:${FONT.sans}}
      dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 20px;margin:0}
      ::slotted(dt){font-weight:700;color:${COLOR.slate}}
      ::slotted(dd){margin:0;color:${COLOR.ink}}
    `);
  }
}

class DescriptionList extends BaseElement {
  connectedCallback(): void {
    this.render('<dl><slot></slot></dl>', `
      :host{display:block;font-family:${FONT.sans}}
      dl{display:grid;grid-template-columns:minmax(120px,220px) 1fr;gap:0;margin:0}
      ::slotted(dt){font-weight:700;padding:10px 16px 10px 0;border-bottom:1px solid ${COLOR.line};color:${COLOR.slate}}
      ::slotted(dt:last-of-type){border-bottom:none}
      ::slotted(dd){margin:0;padding:10px 0;border-bottom:1px solid ${COLOR.line}}
      @media (max-width:560px){ dl{grid-template-columns:1fr} ::slotted(dd){padding-top:0} }
    `);
  }
}

class CodeBlock extends BaseElement {
  connectedCallback(): void {
    const lang = this.getAttribute('language') ?? '';
    this.render(`
      <div class="cb">
        <div class="head"><span>${escapeHtml(lang)}</span><button type="button" class="copy" aria-label="Copy code">${iconSvg('copy', 14)}<span>Copy</span></button></div>
        <pre><code><slot></slot></code></pre>
      </div>`, `
      :host{display:block}
      .cb{background:${COLOR.deep};border:1px solid ${COLOR.borderDark};border-radius:14px;overflow:hidden}
      .head{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;background:${COLOR.surfaceDark};color:${COLOR.slateLight};font-family:${FONT.mono};font-size:var(--text-12,12px);border-bottom:1px solid ${COLOR.borderDark}}
      .copy{display:inline-flex;align-items:center;gap:6px;background:none;border:none;color:${COLOR.tealBright};font:inherit;cursor:pointer;padding:4px 6px;border-radius:6px}
      .copy:focus-visible{outline:2px solid ${COLOR.tealBright};outline-offset:1px}
      pre{margin:0;padding:18px 20px;overflow-x:auto;color:#e2e8f0;font-family:${FONT.mono};font-size:var(--text-13,13px);line-height:1.65}
    `);
    this.query('.copy')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(this.textContent?.trim() ?? ''); } catch { /* ignore */ }
      const span = this.query('.copy span');
      if (span) { const orig = span.textContent; span.textContent = 'Copied'; setTimeout(() => { span.textContent = orig; }, 1600); }
    });
  }
}

class Image extends BaseElement {
  connectedCallback(): void {
    const src = this.getAttribute('src') ?? '';
    const alt = this.getAttribute('alt') ?? '';
    const ratio = this.getAttribute('ratio');
    const safeRatio = ratio ? safeCssValue(ratio, 'auto') : '';
    this.render(`<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="${escapeHtml(this.getAttribute('loading') ?? 'lazy')}" ${this.hasAttribute('width') ? `width="${escapeHtml(this.getAttribute('width') ?? '')}"` : ''} ${ratio ? `style="aspect-ratio:${safeRatio}"` : ''}>`, `
      :host{display:block}
      img{width:100%;height:auto;display:block;border-radius:var(--radius,14px)}
    `);
  }
}

class Figure extends BaseElement {
  connectedCallback(): void {
    this.render('<figure><slot></slot><figcaption><slot name="caption"></slot></figcaption></figure>', `
      :host{display:block}
      figure{margin:0}
      ::slotted(img){width:100%;height:auto;border-radius:14px;display:block}
      figcaption{margin-top:8px;font-size:var(--text-13,13px);color:${COLOR.slate};text-align:center}
      figcaption:empty{display:none}
    `);
  }
}

class Icon extends BaseElement {
  connectedCallback(): void {
    const name = this.getAttribute('name') ?? 'info';
    const size = Number(this.getAttribute('size') ?? 20) || 20;
    this.render(iconSvg(name, size), `:host{display:inline-flex;color:inherit}`);
  }
}

class TimelineItem extends BaseElement {
  connectedCallback(): void {
    const time = this.getAttribute('time') ?? '';
    this.render(`
      <li>
        <span class="dot" aria-hidden="true"></span>
        <div class="body">
          ${time ? `<div class="time">${escapeHtml(time)}</div>` : ''}
          <div class="content"><slot></slot></div>
        </div>
      </li>`, `
      :host{display:block;position:relative}
      li{display:flex;gap:16px;font-family:${FONT.sans}}
      .dot{flex-shrink:0;width:14px;height:14px;margin-top:4px;border-radius:50%;background:${COLOR.tealBright};border:3px solid ${COLOR.surface};box-shadow:0 0 0 2px ${COLOR.line};z-index:1}
      .time{font-size:var(--text-12,12px);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${COLOR.tealDark}}
      .content{color:${COLOR.slate};line-height:1.55;padding-bottom:var(--space-6,1.5rem)}
    `);
  }
}

class Timeline extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="tl"><slot></slot></div>', `
      :host{display:block}
      .tl{position:relative;display:grid;gap:0}
      .tl::before{content:"";position:absolute;left:8px;top:10px;bottom:10px;width:2px;background:${COLOR.line}}
    `);
  }
}

class TreeItem extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <li role="treeitem" aria-expanded="false">
        <div class="row"><button type="button" class="toggle" aria-expanded="false" aria-label="Toggle branch">${iconSvg('chevron-right', 16)}</button><span class="label"><slot name="label"></slot></span></div>
        <ul class="children" role="group" hidden><slot></slot></ul>
      </li>`, `
      :host{display:block}
      li{list-style:none;font-family:${FONT.sans}}
      .row{display:flex;align-items:center;gap:6px;min-height:36px}
      .toggle{display:inline-flex;border:none;background:none;cursor:pointer;color:${COLOR.slate};padding:6px;border-radius:6px}
      .toggle:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .toggle svg{transition:transform .15s ease}
      .toggle[aria-expanded="true"] svg{transform:rotate(90deg)}
      .children{margin:0 0 0 22px;padding-left:14px;border-left:1px solid ${COLOR.line};list-style:none}
      .label{font-weight:600;color:${COLOR.ink}}
    `);
    const toggle = this.query<HTMLButtonElement>('.toggle');
    const children = this.query<HTMLElement>('.children');
    const hasChildren = !!this.query<HTMLSlotElement>('slot:not([name])')?.assignedNodes().some((n: Node) => n.nodeType === 1);
    if (!hasChildren) {
      toggle?.setAttribute('disabled', '');
      if (toggle) toggle.style.visibility = 'hidden';
    }
    toggle?.addEventListener('click', () => {
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(next));
      this.querySelector('li[role="treeitem"]')?.setAttribute('aria-expanded', String(next));
      children?.toggleAttribute('hidden', !next);
    });
    this.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Enter' || ke.key === ' ') {
        toggle?.click();
        ke.preventDefault();
      }
    });
  }
}

class Tree extends BaseElement {
  connectedCallback(): void {
    this.render('<ul class="tree" role="tree"><slot></slot></ul>', `
      :host{display:block;font-family:${FONT.sans}}
      .tree{list-style:none;margin:0;padding:0}
      ::slotted(*) { display:block; }
    `);
  }
}

class CarouselItem extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="slide"><slot></slot></div>', `
      :host{display:block;flex:0 0 100%;scroll-snap-align:start}
      .slide{height:100%}
      ::slotted(img){width:100%;height:100%;object-fit:cover;display:block}
    `);
  }
}

class Carousel extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="wrap">
        <button type="button" class="nav prev" aria-label="Previous slide">${iconSvg('chevron-left', 20)}</button>
        <div class="track"><slot></slot></div>
        <button type="button" class="nav next" aria-label="Next slide">${iconSvg('chevron-right', 20)}</button>
      </div>`, `
      :host{display:block}
      .wrap{position:relative}
      .track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:14px}
      .track::-webkit-scrollbar{display:none}
      .nav{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:44px;height:44px;border-radius:50%;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08))}
      .nav:hover{background:${COLOR.mist}}
      .nav:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .prev{left:10px}.next{right:10px}
    `);
    const track = this.query('.track');
    const step = () => track?.clientWidth ?? 300;
    this.query('.prev')?.addEventListener('click', () => track?.scrollBy({ left: -step(), behavior: 'smooth' }));
    this.query('.next')?.addEventListener('click', () => track?.scrollBy({ left: step(), behavior: 'smooth' }));
  }
}

class ChartBar extends BaseElement {
  connectedCallback(): void {
    let parsed: unknown = [];
    try { parsed = JSON.parse(this.getAttribute('data') ?? '[]'); } catch { parsed = []; }
    const data = Array.isArray(parsed)
      ? parsed.map((entry) => (Number.isFinite(Number(entry)) ? Number(entry) : 0))
      : [];
    const labels = (this.getAttribute('labels') ?? '').split(',').map((s) => s.trim());
    const max = Math.max(1, ...data);
    const bars = data.map((v, i) => {
      const h = Math.round((v / max) * 1000) / 10;
      return `<div class="col"><div class="bar" style="height:${h}%"></div><span class="lab">${escapeHtml(labels[i] ?? String(i + 1))}</span><span class="val">${escapeHtml(String(v))}</span></div>`;
    }).join('');
    this.render(`<div class="chart" role="img" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Bar chart')}">${bars || '<span>No data</span>'}</div>`, `
      :host{display:block}
      .chart{display:flex;align-items:flex-end;gap:10px;height:180px;border-bottom:2px solid ${COLOR.line};padding-top:10px;font-family:${FONT.sans}}
      .col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:6px;min-width:0}
      .bar{width:min(44px,80%);background:${COLOR.teal};border-radius:6px 6px 0 0}
      .lab{font-size:var(--text-12,12px);color:${COLOR.slateLight}}
      .val{font-size:var(--text-12,12px);font-weight:700;color:${COLOR.ink}}
    `);
  }
}

export function registerData(): void {
  defineElement('ll-card', Card);
  defineElement('ll-table', Table);
  defineElement('ll-list', List);
  defineElement('ll-list-item', ListItem);
  defineElement('ll-avatar', Avatar);
  defineElement('ll-avatar-group', AvatarGroup);
  defineElement('ll-stat', Stat);
  defineElement('ll-key-value', KeyValue);
  defineElement('ll-description-list', DescriptionList);
  defineElement('ll-code-block', CodeBlock);
  defineElement('ll-image', Image);
  defineElement('ll-figure', Figure);
  defineElement('ll-icon', Icon);
  defineElement('ll-timeline', Timeline);
  defineElement('ll-timeline-item', TimelineItem);
  defineElement('ll-tree', Tree);
  defineElement('ll-tree-item', TreeItem);
  defineElement('ll-carousel', Carousel);
  defineElement('ll-carousel-item', CarouselItem);
  defineElement('ll-chart-bar', ChartBar);
}
