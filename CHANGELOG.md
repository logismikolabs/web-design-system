# Changelog

All notable changes to this project will be documented in this file.

## 0.1.0 - 2026-12-16

- Initial release of `web-design-system`: 180 zero-dependency web components in the Logismiko Labs design system (deep navy, teal, amber accent), built as framework-free Custom Elements with shadow DOM.
- Families: Layout, Typography, Actions, Forms (form-associated via ElementInternals), Feedback, Navigation, Data display, Overlay, Media, Sections, and Utilities. Every component is catalogued in `src/catalogue.ts` (`COMPONENTS`), smoke-tested in jsdom, and showcased live on the documentation site.
- Token system in `tokens.css`: brand colors, type scale, spacing, radius, shadows, plus dark-theme overrides via `data-theme="dark"` and `prefers-color-scheme`.
- shadcn/ui parity pass: added 28 components (`ll-calendar`, `ll-date-picker`, `ll-data-table`, `ll-alert-dialog`, `ll-collapsible`, `ll-toggle-group`, `ll-separator`, `ll-scroll-area`, `ll-resizable`, `ll-input-otp`, `ll-input-group`, `ll-item`, `ll-label`, `ll-attachment`, `ll-bubble`, `ll-marker`, `ll-direction`, `ll-message`, `ll-message-scroller`, `ll-questionnaire`, `ll-app-sidebar`, `ll-navigation-menu`, `ll-nav-menu-item`, `ll-menubar`, `ll-context-menu`, `ll-chart`, `ll-native-select`, and `ll-option`). `ll-select` is a custom listbox with `ll-option` children, `ll-combobox` filters as you type, the button gains `outline` and `link` variants, and form controls gain `sm` and `lg` sizes.
- Per-component documentation pages generated from the catalogue (live demo, code, API tables, accessibility notes, when-to-use guidance), with a sticky grouped sidebar, breadcrumb, Preview/Code tabs, and a grouped searchable catalogue on the homepage.
- Accessibility: axe-core smoke test over a composed showcase fragment, a light docs theme that no longer flips with the OS preference, and contrast fixes for muted labels, footer links, chart axes, and avatar initials.
- Browser visual audit (`npm run test:visual`, Playwright in CI): every component page is checked in Chromium on desktop and mobile for console errors, overflow, blank or invisible demo hosts, fixed-position visibility, broken images, and targeted interaction contracts.
- Rendered reviews of all 180 demos fixed components and examples across the library, including `ll-drawer`, `ll-gallery`, `ll-lightbox`, `ll-native-select`, `ll-app-sidebar`, `ll-select`, `ll-button-group`, `ll-back-to-top`, `ll-command-menu`, `ll-calendar`, `ll-chart`, `ll-data-table`, and `ll-dialog`.
- Uniform control sizing: a global `box-sizing: border-box` reset inside every shadow root, with outliers normalized to the touch-target scale (calendar days, pager, menu rows, OTP boxes, avatars, rating stars, and chips).
