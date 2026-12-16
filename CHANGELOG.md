# Changelog

All notable changes to this project will be documented in this file.

## 0.2.2 - 2026-12-16

- Documentation theme unified to light (white header, hero, and footer; dark reserved for code blocks), matching the light component surfaces.
- Showcase rebuilt as consistent preview cards (two columns, dotted stage, docs links, wide data table). The calendar no longer overflows its card, and the select demo uses `ll-option` children.
- Fixed component page examples for `ll-stat`, `ll-key-value`, `ll-separator`, `ll-contact-strip`, `ll-toast-region`, `ll-fab`, `ll-back-to-top`, `ll-skip-link`, `ll-aria-live`, and `ll-command-menu` after a rendered audit of all 180 demos.
- `ll-back-to-top` gains an `always` attribute to stay visible without scrolling; `ll-command-menu` gains an `open` attribute to open on connect. Both covered by tests.

## 0.2.1 - 2026-12-16

- Documentation redesign: component pages now use a sticky grouped sidebar, breadcrumb, Preview/Code tabs with copy buttons, accessibility callout, guidance cards, and previous/next navigation. The homepage catalogue is grouped cards with live search instead of one long table.
- Fixed `ll-select` initial display: an `ll-option` marked selected in markup now shows its label on connect (previously the placeholder stayed until interaction).

## 0.2.0 - 2026-12-16

shadcn/ui parity pass: coverage and documentation quality.

- New components (28): `ll-calendar`, `ll-date-picker`, `ll-data-table` (sorting, filtering, pagination), `ll-alert-dialog`, `ll-collapsible`, `ll-toggle-group`, `ll-separator`, `ll-scroll-area`, `ll-resizable`, `ll-input-otp`, `ll-input-group`, `ll-item`, `ll-label`, `ll-attachment`, `ll-bubble`, `ll-marker`, `ll-direction`, `ll-message`, `ll-message-scroller`, `ll-questionnaire`, `ll-app-sidebar`, `ll-navigation-menu`, `ll-nav-menu-item`, `ll-menubar`, `ll-context-menu`, `ll-chart`, `ll-native-select`, and `ll-option`.
- `ll-select` is now a custom listbox (button trigger, ll-option children, keyboard support) and `ll-combobox` is a filtering combobox; the previous native implementation continues as `ll-native-select`.
- Button gains `outline` and `link` variants; form controls gain `size="sm|lg"`.
- Per-component documentation pages generated from the catalogue (live demo, code, API tables, accessibility notes, when-to-use guidance) at `docs/components/`.
- Accessibility smoke test with axe-core over a composed showcase fragment.

## 0.1.0 - 2026-12-16

- Initial release of `web-design-system`: 152 zero-dependency web components in the Logismiko Labs design system (deep navy, teal, amber accent), built as framework-free Custom Elements with shadow DOM.
- Families: Layout (14), Typography (10), Actions (12), Forms (24, form-associated via ElementInternals), Feedback (14), Navigation (16), Data display (20), Overlay (8), Media (6), Sections (16), Utilities (12).
- Token system in `tokens.css`: brand colors, type scale, spacing, radius, shadows, plus dark-theme overrides via `data-theme="dark"` and `prefers-color-scheme`.
- Every component is catalogued in `src/catalogue.ts` (`COMPONENTS`), smoke-tested in jsdom, and showcased live on the documentation site.
