<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Rules (vyqora)

## Stack & Architecture
- **Framework**: Next.js 16 (App Router in `app/`), React 19, TypeScript (`strict: true`, `@/*` path alias to repo root).
- **Package Manager**: `npm` (`package-lock.json`).
- **Server vs. Client Components**: Default to React Server Components in `app/`. Add `"use client"` only when hooks, browser APIs, or client event handlers are required, and keep client boundaries as small as possible.

## UI & shadcn/ui Conventions
- **Configuration**: `components.json` uses style `radix-nova`, base `radix`, `rsc: true`, `rtl: true`, `iconLibrary: "lucide"`, and `neutral` base color.
- **Adding Components (Official CLI Only)**: Only add shadcn/ui components using official shadcn CLI commands (e.g., `npx shadcn@latest add <component>`). Never hand-write or manually copy-paste primitives into `components/ui/`.
- **Do Not Modify Core `components/ui/` Primitives**: Keep core/default shadcn/ui components in `components/ui/` untouched so CLI updates remain clean. If customization is strictly necessary, override styles or behavior at the call site (via `className` / props) or wrap the primitive in a dedicated component under `components/`.
- **Radix Primitives**: Import from the unified `radix-ui` package (e.g., `import { Slot } from "radix-ui"`), not individual `@radix-ui/react-*` packages.
- **Icons & Utilities**: Use `lucide-react` for icons, `class-variance-authority` (`cva`) for component variants, and `cn` (from `@/lib/utils` or `"cn"`) for merging Tailwind classes.
- **Directory Structure**:
  - `app/`: Routes, layouts, metadata, and `globals.css`
  - `components/ui/`: Core/default shadcn/ui primitives (do not edit directly; override in usage/wrappers only when strictly needed)
  - `components/`: Shared application, wrapper, and feature components
  - `hooks/`: Custom React hooks
  - `lib/`: Shared utilities and helpers

## Styling, Theming & RTL
- **Tailwind CSS v4**: Configured via CSS in `app/globals.css` (`@import "tailwindcss";`, `@import "shadcn/tailwind.css";`, `@theme inline`). Do not introduce a legacy `tailwind.config.*` file.
- **Design Tokens & Dark Mode**: Always use semantic CSS variable tokens (`bg-background`, `text-foreground`, `bg-muted`, `text-muted-foreground`, `border-border`, `bg-primary`, etc.) rather than hardcoded colors so light and `.dark` themes (`next-themes` in `components/theme-provider.tsx`) stay consistent.
- **RTL Support**: Because `rtl: true` is enabled, use logical Tailwind utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`, `rounded-s-*`, `rounded-e-*`) instead of physical directional classes (`pl-*`, `pr-*`, `ml-*`, `mr-*`, `left-*`, `right-*`, `text-left`, `text-right`) unless layout direction must explicitly remain physical.
- **Interactive Elements & Pointer**: `app/globals.css` applies `cursor: pointer` to enabled `button` and `[role="button"]` elements. Use semantic `<button>` / `<Button>` elements for actions and `<Link>` / `<a>` for navigation rather than clickable `<div>` elements.

## Code Style & Quality
- Follow `.prettierrc`: no semicolons (`semi: false`), double quotes, 2-space indent, `trailingComma: "es5"`, `printWidth: 80`, LF line endings, and `prettier-plugin-tailwindcss` class ordering.
- Avoid `any`; keep TypeScript types explicit at module boundaries and component props.
- Keep ESLint clean (`eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`).

## Verification Commands
Run relevant checks after code changes:
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm run format` — Prettier formatting (`**/*.{ts,tsx}`)
- `npm run build` — Production Next.js build verification
