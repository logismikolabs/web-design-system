import { BaseElement, COLOR, defineElement, FONT } from '../internal/base.js';

type Ctor = new () => HTMLElement;

function staticEl(hostCss: string, css: string, html = '<slot></slot>'): Ctor {
  return class extends BaseElement {
    connectedCallback(): void {
      this.render(html, `:host{${hostCss}} ${css}`);
    }
  } as Ctor;
}

const containerCss = `
  .wrap { max-width: var(--layout-max, 1180px); margin-inline: auto; padding-inline: var(--space-5, 1.25rem); width: 100%; }
  .wrap--narrow { max-width: var(--layout-narrow, 860px); }
`;
class Container extends BaseElement {
  connectedCallback(): void {
    const narrow = this.hasAttribute('narrow');
    this.render(`<div class="wrap${narrow ? ' wrap--narrow' : ''}"><slot></slot></div>`, `:host{display:block} ${containerCss}`);
  }
}

class Stack extends BaseElement {
  connectedCallback(): void {
    const gap = this.getAttribute('gap') ?? 'var(--space-4, 1rem)';
    this.render('<slot></slot>', `
      :host{display:flex;flex-direction:column;gap:${gap}}
      ::slotted(*) { margin: 0; }
    `);
  }
}

class Cluster extends BaseElement {
  connectedCallback(): void {
    const gap = this.getAttribute('gap') ?? 'var(--space-3, 0.75rem)';
    this.render('<slot></slot>', `:host{display:flex;flex-wrap:wrap;gap:${gap};align-items:center}`);
  }
}

class Grid extends BaseElement {
  connectedCallback(): void {
    const min = this.getAttribute('min') ?? '240px';
    const gap = this.getAttribute('gap') ?? 'var(--space-5, 1.25rem)';
    this.render('<slot></slot>', `:host{display:grid;gap:${gap};grid-template-columns:repeat(auto-fit,minmax(min(${min},100%),1fr))}`);
  }
}

class Sidebar extends BaseElement {
  connectedCallback(): void {
    const width = this.getAttribute('width') ?? '280px';
    this.render(
      '<div class="side"><slot name="side"></slot></div><div class="main"><slot></slot></div>',
      `:host{display:flex;flex-wrap:wrap;gap:var(--space-6,1.5rem)}
       .side{flex-basis:${width};flex-grow:1;max-width:100%}
       .main{flex-basis:0;flex-grow:999;min-width:min(320px,100%)}`,
    );
  }
}

class Cover extends BaseElement {
  connectedCallback(): void {
    this.render(
      '<div class="top"><slot name="top"></slot></div><div class="center"><slot></slot></div><div class="bottom"><slot name="bottom"></slot></div>',
      `:host{display:flex;flex-direction:column;min-height:var(--cover-min-height,60vh);gap:var(--space-4,1rem)}
       .center{margin-block:auto}`,
    );
  }
}

const centerCss = `:host{display:grid;place-items:center;text-align:center} .inner{max-width:var(--measure-wide,70ch)}`;
class Center extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="inner"><slot></slot></div>', centerCss);
  }
}

class Frame extends BaseElement {
  connectedCallback(): void {
    const ratio = this.getAttribute('ratio') ?? '16 / 9';
    this.render('<slot></slot>', `
      :host{display:block;aspect-ratio:${ratio};overflow:hidden}
      ::slotted(*) { width:100%; height:100%; object-fit:cover; display:block; }
    `);
  }
}

const SPACER_SIZES: Record<string, string> = {
  xs: '0.25rem', sm: '0.5rem', md: '1rem', lg: '2rem', xl: '4rem',
};
class Spacer extends BaseElement {
  connectedCallback(): void {
    const size = SPACER_SIZES[this.getAttribute('size') ?? 'md'] ?? this.getAttribute('size') ?? '1rem';
    this.render('', `:host{display:block;height:${size}}`);
  }
}

class Divider extends BaseElement {
  connectedCallback(): void {
    this.render(
      '<div class="line"></div><span class="label"><slot></slot></span><div class="line"></div>',
      `:host{display:flex;align-items:center;gap:var(--space-4,1rem);color:${COLOR.slateLight};font-size:var(--text-13,13px)}
       .line{flex:1;border-top:1px solid ${COLOR.line}}
       .label:empty{display:none}`,
    );
  }
}

class Section extends BaseElement {
  connectedCallback(): void {
    const shade = this.getAttribute('shade');
    const shadeCss = shade === 'muted'
      ? `background:${COLOR.mist}`
      : shade === 'dark'
        ? `background:${COLOR.deep};color:${COLOR.surface}`
        : '';
    this.render('<slot></slot>', `:host{display:block;padding-block:var(--section-pad-y,var(--space-14,3.5rem));${shadeCss}}`);
  }
}

class Columns extends BaseElement {
  connectedCallback(): void {
    const count = this.getAttribute('count') ?? '2';
    this.render('<slot></slot>', `
      :host{display:grid;gap:var(--space-6,1.5rem);grid-template-columns:1fr}
      @media (min-width: 760px){ :host{grid-template-columns:repeat(${count},minmax(0,1fr))} }
    `);
  }
}

class Masonry extends BaseElement {
  connectedCallback(): void {
    const cols = this.getAttribute('cols') ?? '3';
    this.render('<slot></slot>', `
      :host{display:block;columns:${cols};column-gap:var(--space-5,1.25rem)}
      ::slotted(*) { break-inside: avoid; margin-bottom: var(--space-5, 1.25rem); }
      @media (max-width: 760px){ :host{columns:1} }
      @media (min-width: 761px) and (max-width: 1020px){ :host{columns:2} }
    `);
  }
}

class Reel extends BaseElement {
  connectedCallback(): void {
    this.render('<slot></slot>', `
      :host{display:flex;gap:var(--space-4,1rem);overflow-x:auto;padding-bottom:var(--space-2,0.5rem);scroll-snap-type:x mandatory;scrollbar-width:thin}
      ::slotted(*) { scroll-snap-align:start; flex-shrink:0; }
    `);
  }
}

export function registerLayout(): void {
  defineElement('ll-container', Container);
  defineElement('ll-stack', Stack);
  defineElement('ll-cluster', Cluster);
  defineElement('ll-grid', Grid);
  defineElement('ll-sidebar', Sidebar);
  defineElement('ll-cover', Cover);
  defineElement('ll-center', Center);
  defineElement('ll-frame', Frame);
  defineElement('ll-spacer', Spacer);
  defineElement('ll-divider', Divider);
  defineElement('ll-section', Section);
  defineElement('ll-columns', Columns);
  defineElement('ll-masonry', Masonry);
  defineElement('ll-reel', Reel);
}

export { FONT };
