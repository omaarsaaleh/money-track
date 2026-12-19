# money-track

A personal spending and income tracker. One user, phone first, works offline.

@PRODUCT.md
@ARCHITECTURE.md

## Working rules

- Follow the import rules in ARCHITECTURE.md. Do not disable an ESLint rule to get around them.
- Put calculations in `src/core/domain` with a test. Never calculate totals in a component.
- Use existing components from `src/web/ui` before making a new one.
- Colors, spacing and type sizes come from `src/web/styles/tokens.css`. No one-off values.
- Build only what PRODUCT.md lists for version 1. Ask before adding anything else.
- Update PRODUCT.md or ARCHITECTURE.md when a decision in them changes.
- Use Impeccable for design work. Run `/simplify` after finishing a feature.

## React

Use the `vercel-react-best-practices` skill when writing or reviewing React code. This app runs only in the browser, with Vite and local data, so:

- **Apply:** the `rerender-`, `rendering-`, `bundle-` and `async-` rules.
- **Skip:** the `server-` rules, the hydration rules, API routes and SWR. There is no server, and data comes from Dexie live queries.
- **Translate:** where a rule uses `next/dynamic`, use `React.lazy`.
- **Use only for a measured problem:** the `js-` and `advanced-` rules. Clear code comes first.
- If a rule conflicts with ARCHITECTURE.md, ARCHITECTURE.md wins.
