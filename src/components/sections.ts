import { BaseElement, COLOR, FONT, defineElement, escapeHtml, safeCssValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

class Header extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="bar">
        <div class="brand"><slot name="brand"></slot></div>
        <div class="navwrap"><slot></slot></div>
        <div class="actions"><slot name="actions"></slot></div>
      </div>`, `
      :host{position:sticky;top:0;z-index:var(--z-header,50);display:block;background:var(--color-header-bg,rgba(11,18,32,.94));backdrop-filter:var(--backdrop-header,blur(8px));border-bottom:1px solid ${COLOR.borderDark};color:${COLOR.surface};font-family:${FONT.sans}}
      .bar{max-width:var(--layout-max,1180px);margin:0 auto;padding:0 var(--space-5,1.25rem);min-height:64px;display:flex;align-items:center;gap:var(--space-5,1.25rem);flex-wrap:wrap}
      .brand{display:inline-flex;align-items:center;font-weight:700}
      .navwrap{display:flex;align-items:center}
      .actions{margin-left:auto;display:inline-flex;align-items:center;gap:10px}
      ::slotted(a){color:${COLOR.slatePale};text-decoration:none;font-weight:600;padding:8px 10px;border-radius:8px}
      ::slotted(a:hover){color:#fff;background:${COLOR.surfaceDark}}
    `);
  }
}

class Footer extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="foot">
        <div class="main"><slot></slot></div>
        <div class="bottom"><slot name="bottom"></slot></div>
      </div>`, `
      :host{display:block;background:${COLOR.deep};color:${COLOR.slatePale};font-family:${FONT.sans}}
      .foot{max-width:var(--layout-max,1180px);margin:0 auto;padding:var(--space-12,3rem) var(--space-5,1.25rem) var(--space-8,2rem)}
      .main{display:grid;gap:var(--space-8,2rem)}
      .bottom{border-top:1px solid ${COLOR.borderDark};margin-top:var(--space-8,2rem);padding-top:var(--space-5,1.25rem);display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;font-size:var(--text-13,13px);color:${COLOR.slateLight}}
      .bottom:empty{display:none}
    `);
  }
}

class Hero extends BaseElement {
  connectedCallback(): void {
    const align = this.getAttribute('align') === 'center' ? 'center' : 'left';
    this.render(`
      <div class="hero hero--${align}">
        <div class="copy">
          <div class="eyebrow"><slot name="eyebrow"></slot></div>
          <h1><slot name="title"></slot></h1>
          <div class="body"><slot></slot></div>
          <div class="actions"><slot name="actions"></slot></div>
        </div>
        <div class="visual"><slot name="visual"></slot></div>
      </div>`, `
      :host{display:block;background:linear-gradient(135deg,${COLOR.deep},${COLOR.ink} 55%,var(--color-hero-end,#134e4a));color:${COLOR.surface};font-family:${FONT.sans}}
      .hero{max-width:var(--layout-max,1180px);margin:0 auto;padding:var(--space-14,3.5rem) var(--space-5,1.25rem) var(--space-16,4rem);display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:var(--space-11,2.75rem);align-items:center}
      .hero--center{grid-template-columns:1fr;text-align:center;justify-items:center}
      .hero--center .actions{justify-content:center}
      .eyebrow{color:${COLOR.tealBright};font-weight:700;font-size:var(--text-12,12px);letter-spacing:.08em;text-transform:uppercase;margin-bottom:12px}
      .eyebrow:empty,.actions:empty,.visual:empty{display:none}
      h1{font-size:clamp(2rem,4.5vw,3.2rem);line-height:1.08;letter-spacing:-.02em;margin:0 0 16px}
      .body{color:${COLOR.slatePale};font-size:var(--text-17,17px);line-height:1.6;max-width:58ch}
      .actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:26px}
      ::slotted(img){width:100%;height:auto;border-radius:18px;box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45));display:block}
      @media (max-width:920px){ .hero{grid-template-columns:minmax(0,1fr)} }
    `);
  }
}

class Feature extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="feature">
        <div class="icon"><slot name="icon"></slot></div>
        <h3><slot name="title"></slot></h3>
        <div class="body"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .feature{font-family:${FONT.sans}}
      .icon{display:inline-flex;width:48px;height:48px;align-items:center;justify-content:center;border-radius:12px;background:var(--color-pill-teal-bg,#ccfbf1);color:${COLOR.tealDark};margin-bottom:14px}
      .icon:empty{display:none}
      h3{margin:0 0 8px;font-size:var(--text-15,15px)}
      .body{color:${COLOR.slate};line-height:1.6;font-size:var(--text-14,14px)}
    `);
  }
}

class FeatureGrid extends BaseElement {
  connectedCallback(): void {
    const min = safeCssValue(this.getAttribute('min'), '260px');
    this.render('<slot></slot>', `:host{display:grid;gap:var(--space-6,1.5rem);grid-template-columns:repeat(auto-fit,minmax(min(${min},100%),1fr))}`);
  }
}

class PricingCard extends BaseElement {
  connectedCallback(): void {
    const featured = this.hasAttribute('featured');
    const price = this.getAttribute('price') ?? '';
    const period = this.getAttribute('period') ?? '';
    this.render(`
      <div class="card${featured ? ' featured' : ''}">
        ${featured ? '<span class="flag">Popular</span>' : ''}
        <div class="name"><slot name="name"></slot></div>
        <div class="price">${escapeHtml(price)}${period ? `<span class="period">${escapeHtml(period)}</span>` : ''}</div>
        <div class="feats"><slot></slot></div>
        <div class="foot"><slot name="footer"></slot></div>
      </div>`, `
      :host{display:block}
      .card{position:relative;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:16px;padding:26px;font-family:${FONT.sans};height:100%}
      .card.featured{border:2px solid ${COLOR.teal};box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08))}
      .flag{position:absolute;top:-12px;right:18px;background:${COLOR.tealBright};color:${COLOR.deep};font-size:var(--text-12,12px);font-weight:700;padding:3px 12px;border-radius:999px}
      .name{font-weight:700;color:${COLOR.slate};text-transform:uppercase;letter-spacing:.05em;font-size:var(--text-13,13px)}
      .price{font-size:2.2rem;font-weight:800;margin:8px 0 16px;color:${COLOR.ink}}
      .period{font-size:var(--text-14,14px);color:${COLOR.slateLight};font-weight:600;margin-left:4px}
      .feats{color:${COLOR.slate};line-height:1.9;font-size:var(--text-14,14px)}
      .foot{margin-top:20px}
    `);
  }
}

class Testimonial extends BaseElement {
  connectedCallback(): void {
    const stars = Math.max(0, Math.min(5, Number.parseInt(this.getAttribute('stars') ?? '0', 10) || 0));
    const starRow = stars ? `<div class="stars" aria-label="${stars} out of 5 stars">${Array.from({ length: stars }, () => `<span class="star">${iconSvg('star', 16)}</span>`).join('')}</div>` : '';
    this.render(`
      <figure>
        ${starRow}
        <blockquote><slot></slot></blockquote>
        <figcaption><span class="avatar-slot"><slot name="avatar"></slot></span><span class="who"><span class="author"><slot name="author"></slot></span><span class="role"><slot name="role"></slot></span></span></figcaption>
      </figure>`, `
      :host{display:block}
      figure{margin:0;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:16px;padding:26px;font-family:${FONT.sans}}
      .stars{display:flex;gap:2px;color:var(--color-amber,#fbbf24);margin-bottom:12px}
      .star{display:inline-flex}
      blockquote{margin:0;font-size:var(--text-15,15px);line-height:1.65;color:${COLOR.ink}}
      figcaption{display:flex;align-items:center;gap:12px;margin-top:18px}
      .avatar-slot{display:inline-flex}
      .who{display:grid}
      .author{font-weight:700}
      .role{color:${COLOR.slate};font-size:var(--text-13,13px)}
      .role:empty,.author:empty{display:none}
    `);
  }
}

class CtaBand extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="band">
        <div class="copy"><h2><slot name="title"></slot></h2><div class="body"><slot></slot></div></div>
        <div class="actions"><slot name="actions"></slot></div>
      </div>`, `
      :host{display:block}
      .band{background:${COLOR.deep};border-radius:20px;padding:40px;display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between;color:${COLOR.surface};font-family:${FONT.sans}}
      h2{margin:0 0 8px;font-size:1.6rem;letter-spacing:-.01em}
      .body{color:${COLOR.slatePale};max-width:52ch;line-height:1.6}
      .actions{display:flex;gap:12px;flex-wrap:wrap}
      .actions:empty{display:none}
    `);
  }
}

class LogoCloud extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="cloud">
        <div class="label"><slot name="label"></slot></div>
        <div class="logos"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .cloud{font-family:${FONT.sans};text-align:center}
      .label{color:${COLOR.slateLight};font-size:var(--text-13,13px);font-weight:600;letter-spacing:.05em;text-transform:uppercase;margin-bottom:18px}
      .label:empty{display:none}
      .logos{display:flex;flex-wrap:wrap;gap:var(--space-8,2rem);align-items:center;justify-content:center}
      ::slotted(img){max-height:36px;width:auto;filter:grayscale(1);opacity:.55;transition:filter .2s ease,opacity .2s ease}
      ::slotted(img:hover){filter:none;opacity:1}
    `);
  }
}

class TeamCard extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="member">
        <div class="photo"><slot name="photo"></slot></div>
        <div class="name"><slot name="name"></slot></div>
        <div class="role"><slot name="role"></slot></div>
        <div class="bio"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .member{text-align:center;font-family:${FONT.sans};background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:16px;padding:26px 20px}
      .photo{display:inline-flex;margin-bottom:14px}
      ::slotted(img){width:88px;height:88px;border-radius:50%;object-fit:cover}
      .name{font-weight:700;font-size:var(--text-15,15px)}
      .role{color:${COLOR.tealDark};font-weight:600;font-size:var(--text-13,13px);margin-top:2px}
      .bio{color:${COLOR.slate};line-height:1.55;margin-top:10px;font-size:var(--text-14,14px)}
      .bio:empty,.role:empty{display:none}
    `);
  }
}

class BlogCard extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <article>
        <div class="media"><slot name="image"></slot></div>
        <div class="meta"><slot name="meta"></slot></div>
        <h3><slot name="title"></slot></h3>
        <div class="body"><slot></slot></div>
        <div class="foot"><slot name="footer"></slot></div>
      </article>`, `
      :host{display:block}
      article{background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:16px;overflow:hidden;font-family:${FONT.sans};height:100%}
      .media:empty{display:none}
      ::slotted(img){width:100%;height:auto;display:block}
      .meta,.body,.foot{padding-inline:20px}
      .meta{padding-top:16px;color:${COLOR.slateLight};font-size:var(--text-13,13px);font-weight:600}
      .meta:empty{padding-top:0}
      h3{margin:6px 20px 0;font-size:var(--text-17,17px);line-height:1.35}
      .body{color:${COLOR.slate};line-height:1.6;margin-top:8px}
      .foot{padding-block:16px 20px;display:flex;gap:10px;align-items:center}
      .foot:empty{display:none}
    `);
  }
}

class ProductCard extends BaseElement {
  connectedCallback(): void {
    const price = this.getAttribute('price') ?? '';
    this.render(`
      <div class="prod">
        <div class="media"><slot name="image"></slot></div>
        <div class="body">
          <div class="name"><slot name="name"></slot></div>
          <div class="desc"><slot></slot></div>
          <div class="row"><span class="price">${escapeHtml(price)}</span><span class="action"><slot name="action"></slot></span></div>
        </div>
      </div>`, `
      :host{display:block}
      .prod{background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:16px;overflow:hidden;font-family:${FONT.sans}}
      .media:empty{display:none}
      ::slotted(img){width:100%;height:auto;display:block}
      .body{padding:18px 20px 20px}
      .name{font-weight:700}
      .desc{color:${COLOR.slate};line-height:1.55;margin-top:4px;font-size:var(--text-14,14px)}
      .row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
      .price{font-weight:800;font-size:var(--text-17,17px)}
      .price:empty{display:none}
    `);
  }
}

class NewsletterForm extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <form>
        <label class="sr" for="nl-email"><slot name="label">Email address</slot></label>
        <input id="nl-email" type="email" required placeholder="${escapeHtml(this.getAttribute('placeholder') ?? 'you@example.com')}">
        <button type="submit"><slot name="button">Subscribe</slot></button>
        <span class="done" role="status" hidden>Thanks for subscribing.</span>
      </form>`, `
      :host{display:block}
      form{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-family:${FONT.sans}}
      .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
      input{flex:1;min-width:200px;min-height:var(--touch-target,44px);padding:10px 14px;border:1px solid ${COLOR.line};border-radius:999px;font:inherit;background:${COLOR.surface};color:${COLOR.ink}}
      input:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      button{min-height:var(--touch-target,44px);padding:10px 20px;border:none;border-radius:999px;background:${COLOR.tealBright};color:${COLOR.deep};font:inherit;font-weight:700;cursor:pointer}
      button:hover{filter:brightness(1.06)}
      button:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .done{color:${COLOR.tealDark};font-weight:700}
    `);
    const form = this.shadow.querySelector('form');
    const input = this.shadow.querySelector('input') as HTMLInputElement | null;
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = input?.value ?? '';
      this.dispatchEvent(new CustomEvent('ll-submit', { bubbles: true, composed: true, detail: { email } }));
      const done = this.shadow.querySelector('.done') as HTMLElement | null;
      if (done) done.hidden = false;
      if (input) input.value = '';
    });
  }
}

class ContactStrip extends BaseElement {
  connectedCallback(): void {
    const email = this.getAttribute('email');
    const phone = this.getAttribute('phone');
    const location = this.getAttribute('location');
    const row = (icon: string, label: string, value: string, href?: string) =>
      `<span class="item"><span class="icon">${iconSvg(icon, 18)}</span><span class="text"><span class="lab">${label}</span>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(value)}</a>` : escapeHtml(value)}</span></span>`;
    this.render(`<div class="strip">
      ${email ? row('mail', 'Email', email, `mailto:${email}`) : ''}
      ${phone ? row('message', 'Phone', phone, `tel:${phone.replaceAll(' ', '')}`) : ''}
      ${location ? row('globe', 'Location', location) : ''}
      <slot></slot>
    </div>`, `
      :host{display:block}
      .strip{display:flex;flex-wrap:wrap;gap:var(--space-6,1.5rem);font-family:${FONT.sans}}
      .item{display:inline-flex;align-items:center;gap:10px}
      .icon{display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:50%;background:var(--color-pill-teal-bg,#ccfbf1);color:${COLOR.tealDark}}
      .text{display:grid}
      .lab{font-size:var(--text-12,12px);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${COLOR.slateLight}}
      a{color:${COLOR.ink};font-weight:600;text-decoration:none}
      a:hover{color:${COLOR.tealDark}}
    `);
  }
}

class PageHeader extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="ph">
        <div class="crumbs"><slot name="breadcrumb"></slot></div>
        <div class="row">
          <div><h1><slot name="title"></slot></h1><div class="sub"><slot></slot></div></div>
          <div class="actions"><slot name="actions"></slot></div>
        </div>
      </div>`, `
      :host{display:block;background:${COLOR.mist};border-bottom:1px solid ${COLOR.line};font-family:${FONT.sans}}
      .ph{max-width:var(--layout-max,1180px);margin:0 auto;padding:36px var(--space-5,1.25rem) 28px}
      .crumbs:empty{display:none}
      .row{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;justify-content:space-between}
      h1{font-size:clamp(1.7rem,4vw,2.4rem);letter-spacing:-.02em;margin:0;line-height:1.15}
      .sub{color:${COLOR.slate};margin-top:8px;max-width:65ch;line-height:1.55}
      .sub:empty{display:none}
      .actions{display:flex;gap:10px;flex-wrap:wrap}
      .actions:empty{display:none}
    `);
  }
}

class SpotlightCard extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="spot">
        <div class="accent" aria-hidden="true"></div>
        <div class="icon"><slot name="icon"></slot></div>
        <h3><slot name="title"></slot></h3>
        <div class="body"><slot></slot></div>
      </div>`, `
      :host{display:block}
      .spot{position:relative;background:${COLOR.deep};color:${COLOR.surface};border-radius:16px;padding:26px;font-family:${FONT.sans};overflow:hidden}
      .accent{position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,${COLOR.tealBright},var(--color-amber,#fbbf24))}
      .icon{display:inline-flex;color:${COLOR.tealBright};margin-bottom:12px}
      .icon:empty{display:none}
      h3{margin:0 0 8px;font-size:var(--text-17,17px)}
      .body{color:${COLOR.slatePale};line-height:1.6}
    `);
  }
}

export function registerSections(): void {
  defineElement('ll-header', Header);
  defineElement('ll-footer', Footer);
  defineElement('ll-hero', Hero);
  defineElement('ll-feature', Feature);
  defineElement('ll-feature-grid', FeatureGrid);
  defineElement('ll-pricing-card', PricingCard);
  defineElement('ll-testimonial', Testimonial);
  defineElement('ll-cta-band', CtaBand);
  defineElement('ll-logo-cloud', LogoCloud);
  defineElement('ll-team-card', TeamCard);
  defineElement('ll-blog-card', BlogCard);
  defineElement('ll-product-card', ProductCard);
  defineElement('ll-newsletter-form', NewsletterForm);
  defineElement('ll-contact-strip', ContactStrip);
  defineElement('ll-page-header', PageHeader);
  defineElement('ll-spotlight-card', SpotlightCard);
}
