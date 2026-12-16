# Contributing to web-design-system

Thank you for your interest in contributing to `web-design-system`!

## Development Setup

1. Ensure Node.js `>= 20.0.0` is installed.
2. Run:

```bash
npm install
npm run typecheck
npm run build
npm test
```

## Adding a Component

- Implement it in the matching family file under `src/components/` (layout, typography, actions, forms, feedback, navigation, data, overlay, sections, utilities), or a new family file registered from `src/index.ts`.
- Register the tag in the family `register*` function and add an entry to `src/catalogue.ts` (tag, name, category, one-line description). The catalogue count is asserted in tests, so the docs and the code cannot drift apart.
- Style only through token custom properties (`var(--color-*)`, `var(--space-*)`, and friends) with brand-color fallbacks. Keep the runtime dependency list empty; platform APIs only.
- Interactive components need keyboard support and visible focus (teal on light, bright teal on dark, never amber). Add behavior tests to `tests/components.test.ts` for anything with state.
- Never use em dashes (`U+2014`) in prose, comments, or documentation.
- Always run `npm run typecheck`, `npm run build`, and `npm test` before opening a PR.
