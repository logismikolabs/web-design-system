# Agent Guidelines

- Never use em dashes (`U+2014`) in prose, documentation, comments, alt text, or commit messages. Use commas, colons, parentheses, or separate sentences instead.
- Run `npm run typecheck`, `npm run build`, and `npm test` after code changes.
- Keep the runtime dependency list empty: components use only platform APIs. Dev dependencies (TypeScript, Vitest, jsdom) are for build and tests only.
- Theme through the tokens in `src/tokens.css` (copied to the package root and `dist/` at build time). Components reference token custom properties with brand fallbacks; do not hardcode hex values outside `src/internal/base.ts` fallbacks and `src/tokens.css`.
- New components must be added to `src/catalogue.ts` in the same change, with a smoke test passing for the new tag.
