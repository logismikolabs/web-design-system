# Changelog

All notable changes to this project will be documented in this file.

## 0.1.0 - 2026-12-16

- Initial release of `web-design-system`: 152 zero-dependency web components in the Logismiko Labs design system (deep navy, teal, amber accent), built as framework-free Custom Elements with shadow DOM.
- Families: Layout (14), Typography (10), Actions (12), Forms (24, form-associated via ElementInternals), Feedback (14), Navigation (16), Data display (20), Overlay (8), Media (6), Sections (16), Utilities (12).
- Token system in `tokens.css`: brand colors, type scale, spacing, radius, shadows, plus dark-theme overrides via `data-theme="dark"` and `prefers-color-scheme`.
- Every component is catalogued in `src/catalogue.ts` (`COMPONENTS`), smoke-tested in jsdom, and showcased live on the documentation site.
