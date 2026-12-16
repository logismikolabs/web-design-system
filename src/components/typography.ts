import { BaseElement, COLOR, defineElement, FONT } from '../internal/base.js';

const headingCss = (size: string, lh = '1.15') => `
  :host{display:block;font-family:${FONT.sans};color:inherit}
  h1,h2,h3,h4,h5,h6{font-size:${size};line-height:${lh};letter-spacing:-0.015em;margin:0;font-weight:700}
`;

class Display extends BaseElement {
  connectedCallback(): void {
    this.render('<h1><slot></slot></h1>', headingCss('clamp(2.4rem, 6vw, 3.6rem)', '1.05'));
  }
}

class Heading extends BaseElement {
  connectedCallback(): void {
    const level = Math.min(6, Math.max(1, Number.parseInt(this.getAttribute('level') ?? '2', 10) || 2));
    const sizes: Record<number, string> = { 1: '2rem', 2: '1.6rem', 3: '1.3rem', 4: '1.1rem', 5: '1rem', 6: '0.9rem' };
    this.render(`<h${level}><slot></slot></h${level}>`, headingCss(sizes[level] ?? '1.6rem'));
  }
}

class Lead extends BaseElement {
  connectedCallback(): void {
    this.render('<p><slot></slot></p>', `
      :host{display:block}
      p{margin:0;font-size:var(--text-17,17px);line-height:1.55;color:${COLOR.slate};max-width:var(--measure-intro,68ch)}
    `);
  }
}

class Text extends BaseElement {
  connectedCallback(): void {
    const size = this.getAttribute('size');
    const sizeCss = size === 'sm' ? 'font-size:var(--text-13,13px)' : size === 'lg' ? 'font-size:var(--text-17,17px)' : '';
    const tone = this.getAttribute('tone') === 'muted' ? `color:${COLOR.slate}` : '';
    this.render('<slot></slot>', `
      :host{display:block;font-family:${FONT.sans};font-size:var(--text-prose,16.5px);line-height:var(--prose-line-height,1.6);${sizeCss}${tone}}
      ::slotted(p){margin:0 0 var(--prose-para-gap,0.75em)}
    `);
  }
}

class Eyebrow extends BaseElement {
  connectedCallback(): void {
    this.render('<span><slot></slot></span>', `
      :host{display:block}
      span{display:inline-block;font-family:${FONT.sans};font-size:var(--text-12,12px);font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${COLOR.tealDark}}
    `);
  }
}

class Caption extends BaseElement {
  connectedCallback(): void {
    this.render('<span><slot></slot></span>', `
      :host{display:block}
      span{font-family:${FONT.sans};font-size:var(--text-13,13px);color:${COLOR.slateLight}}
    `);
  }
}

class CodeInline extends BaseElement {
  connectedCallback(): void {
    this.render('<code><slot></slot></code>', `
      :host{display:inline}
      code{font-family:${FONT.mono};font-size:0.92em;background:${COLOR.mist};border:1px solid ${COLOR.line};border-radius:6px;padding:1px 6px;color:${COLOR.ink}}
    `);
  }
}

class Kbd extends BaseElement {
  connectedCallback(): void {
    this.render('<kbd><slot></slot></kbd>', `
      :host{display:inline}
      kbd{font-family:${FONT.mono};font-size:0.8em;background:${COLOR.surface};border:1px solid ${COLOR.line};border-bottom-width:2px;border-radius:6px;padding:1px 6px;color:${COLOR.ink}}
    `);
  }
}

class Mark extends BaseElement {
  connectedCallback(): void {
    this.render('<mark><slot></slot></mark>', `
      :host{display:inline}
      mark{background:var(--color-pill-amber-bg,#fef3c7);color:inherit;padding:0 4px;border-radius:4px}
    `);
  }
}

class Blockquote extends BaseElement {
  connectedCallback(): void {
    this.render('<blockquote><slot></slot><footer><slot name="cite"></slot></footer></blockquote>', `
      :host{display:block}
      blockquote{margin:0;border-left:4px solid ${COLOR.teal};padding:var(--space-1,0.25rem) 0 var(--space-1,0.25rem) var(--space-4,1rem);font-size:var(--text-17,17px);line-height:1.55;color:${COLOR.ink}}
      footer{margin-top:var(--space-2,0.5rem);font-size:var(--text-13,13px);color:${COLOR.slate}}
      footer:empty{display:none}
    `);
  }
}

export function registerTypography(): void {
  defineElement('ll-display', Display);
  defineElement('ll-heading', Heading);
  defineElement('ll-lead', Lead);
  defineElement('ll-text', Text);
  defineElement('ll-eyebrow', Eyebrow);
  defineElement('ll-caption', Caption);
  defineElement('ll-code', CodeInline);
  defineElement('ll-kbd', Kbd);
  defineElement('ll-mark', Mark);
  defineElement('ll-blockquote', Blockquote);
}
