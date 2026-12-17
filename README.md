<p align="center">
  <img src="./assets/social-preview.jpg" alt="web-design-system by Logismiko Labs: 180 zero-dependency web components on brand tokens" width="100%" />
</p>

# web-design-system

> 180 ready-to-use web components in the Logismiko Labs design system: buttons, forms, overlays, navigation, data display, layout, and page sections. Zero dependencies, framework-free Custom Elements.

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7.0" />
  <img src="https://img.shields.io/badge/Dependencies-0-0D9488" alt="Zero dependencies" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=node.js&logoColor=white" alt="Node.js >= 20" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-0D9488" alt="License: MIT" /></a>
  <a href="https://github.com/logismikolabs"><img src="https://img.shields.io/badge/by-Logismiko_Labs-0B1220?logo=github&logoColor=2DD4BF" alt="by Logismiko Labs" /></a>
  <a href="https://github.com/logismikolabs/web-design-system/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/logismikolabs/web-design-system/ci.yml?branch=main" alt="CI" /></a>
  <a href="https://github.com/logismikolabs/web-design-system/releases"><img src="https://img.shields.io/github/v/release/logismikolabs/web-design-system" alt="Latest release" /></a>
</p>

<p align="center">
  <a href="https://logismikolabs.github.io/web-design-system/"><img src="https://img.shields.io/badge/Documentation-334155?style=for-the-badge" alt="Documentation" /></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/Quick_Start-0F766E?style=for-the-badge" alt="Quick Start" /></a>
  <a href="#catalogue"><img src="https://img.shields.io/badge/Catalogue-334155?style=for-the-badge" alt="Catalogue" /></a>
</p>

`web-design-system` is the Logismiko Labs design system as code: 180 Custom Elements (plus the token layer they share) for websites and web applications, styled with the brand palette used across Logismiko Labs sites and docs (deep navy `#0b1220`, teal `#0d9488`, bright teal `#2dd4bf`, amber accent `#fbbf24`). No framework, no runtime dependencies, no build step required on the consumer side. One import registers every element.

Research note: mainstream systems ship 37-82 components (GOV.UK 37, Material 37, Carbon 42, USWDS 48, Shoelace/Web Awesome about 58, Primer 62). This library reaches 180 by also shipping the layout primitives, form variants, page sections, and formatting utilities a product team needs daily, each one a real, styled, usable element rather than a wrapper stub.

---

## Features

- **180 components, zero dependencies**: plain TypeScript Custom Elements on platform APIs only. No Lit, no framework runtime, nothing to audit in your dependency tree.
- **Token-themed**: colors, type, spacing, radius, and shadows are CSS custom properties with brand fallbacks built in. Override variables to rebrand; flip `data-theme="dark"` (or honor `prefers-color-scheme`) for dark mode.
- **Form-associated**: inputs, selects, checkboxes, radios, switches, and sliders participate in native forms via `ElementInternals`, with labels, help text, and validation messages.
- **Accessible patterns**: keyboard support for tabs, menus, dialogs, sliders, and ratings; visible focus rings (deep teal on light, bright teal on dark); 44px touch targets on interactive controls.
- **Framework-free**: attributes, slots, properties, and `ll-*` CustomEvents. Drop into static HTML, React, Vue, Angular, or a single-page app island.
- **Catalogue as code**: `COMPONENTS` is exported from the entry point, so docs, tests, and downstream tooling always agree on what exists.

---

## Installation

Install directly from the latest GitHub Release (no npm registry or auth required):

```bash
npm install https://github.com/logismikolabs/web-design-system/releases/download/v0.1.0/web-design-system-0.1.0.tgz
```

Or run directly from source:

```bash
git clone https://github.com/logismikolabs/web-design-system.git
cd web-design-system
npm install
npm run build
```

---

## Quick Start

Link the tokens, import once, then write plain HTML:

```html
<link rel="stylesheet" href="node_modules/web-design-system/tokens.css">
<script type="module">
  import 'web-design-system';
</script>

<ll-button variant="primary">Ship it</ll-button>
<ll-input label="Email" type="email" required></ll-input>
<ll-card>
  <span slot="header">Release v0.1.0</span>
  <p>All gates green.</p>
</ll-card>
```

Prefer per-component imports? Family subpaths (`web-design-system/components/forms.js`) register only that family; the entry point registers everything. `tokens.css` works standalone if you want only the design tokens.

Live demos of buttons, forms, tabs, dialogs, toasts, and more run on the [documentation site](https://logismikolabs.github.io/web-design-system/#showcase).

---

## Catalogue

180 components in 12 families. Every tag below is registered by importing the package; the same list is exported as `COMPONENTS`.

| Family | Count | Examples |
| --- | --- | --- |
| Layout | 14 | `ll-container`, `ll-stack`, `ll-grid`, `ll-sidebar`, `ll-section` |
| Typography | 10 | `ll-display`, `ll-heading`, `ll-lead`, `ll-eyebrow`, `ll-blockquote` |
| Actions | 12 | `ll-button`, `ll-icon-button`, `ll-toggle-button`, `ll-copy-button` |
| Forms | 26 | `ll-input`, `ll-select`, `ll-checkbox`, `ll-switch`, `ll-slider`, `ll-rating` |
| Feedback | 14 | `ll-alert`, `ll-toast`, `ll-progress-bar`, `ll-skeleton`, `ll-badge` |
| Navigation | 16 | `ll-tabs`, `ll-accordion`, `ll-dropdown`, `ll-pagination`, `ll-steps` |
| Data display | 20 | `ll-card`, `ll-table`, `ll-stat`, `ll-chart-bar`, `ll-carousel` |
| Overlay | 8 | `ll-dialog`, `ll-drawer`, `ll-popover`, `ll-tooltip`, `ll-command-menu` |
| Media | 6 | `ll-gallery`, `ll-lightbox`, `ll-video-embed`, `ll-audio-player` |
| Sections | 16 | `ll-header`, `ll-hero`, `ll-pricing-card`, `ll-testimonial`, `ll-cta-band` |
| Utilities | 12 | `ll-format-bytes`, `ll-relative-time`, `ll-theme-toggle`, `ll-include` |
| Advanced | 26 | `ll-calendar`, `ll-data-table`, `ll-chart`, `ll-input-otp`, `ll-resizable`, `ll-app-sidebar` |

---

## Tokens

`tokens.css` defines the brand token layer (color, type scale, spacing, radius, shadows, motion, layout measures) plus dark-theme overrides under `[data-theme="dark"]` and `prefers-color-scheme`. Components reference semantic variables such as `--color-teal`, `--color-ink`, `--color-line`, `--space-4`, and `--font-sans`, each with a literal brand fallback, so components render correctly even before the token stylesheet loads. Override any variable on `:root` or a subtree to theme a section.

Focus rings always use teal (`#0f766e` on light, `#2dd4bf` on dark), never the amber accent: amber marks the single most important point in a composition, focus stays a state.

---

## Development

```bash
npm run typecheck   # Type-check with TypeScript
npm run build       # Compile ESM + .d.ts to dist/, copy tokens.css
npm test            # Smoke + behavior tests with Vitest (jsdom)
npm run test:visual # Browser layout audit of every component page (Playwright, desktop + mobile)
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for release history.

## License

[MIT](./LICENSE) Copyright (c) 2026 [logismikolabs](https://github.com/logismikolabs)

---

<p align="center">
  Built and maintained by <a href="https://github.com/logismikolabs"><strong>Logismiko Labs</strong></a> · <a href="mailto:logismikolabs@gmail.com">logismikolabs@gmail.com</a>
</p>
