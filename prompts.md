# KrazzyVault — Prompts

*Use this file to document AI prompts used during development.*

You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 0: Project Scaffolding & Environment Setup.
Complete tasks 0.1 through 0.11 in order.

RULES FOR THIS PHASE:
- The framework is Tauri v2 with React 18 + TypeScript 5 frontend.
- The package manager is pnpm (9.x). Do not use npm or yarn.
- The app name is "KrazzyVault" everywhere: window title, tauri.conf.json, package.json.
- Tailwind CSS v4 must be configured with CSS custom properties for all design tokens.
  Use the full colour palette from the design doc §2.2 as CSS vars prefixed with --kv-*.
- TypeScript strict mode must be ON (strict: true in tsconfig.json). No `any` types.
- ESLint and Prettier must be configured for TypeScript + React with zero-warning policy.
- The CI workflow (.github/workflows/ci.yml) must run: lint, cargo clippy, cargo audit, and build jobs.

TASKS:
0.1 - Verify all required tools are installed: Rust stable 1.78+, Node.js 20 LTS, pnpm 9.x, Tauri CLI v2, cargo-nextest, cargo-audit. Print versions for each.
0.2 - Scaffold the Tauri v2 project using: pnpm create tauri-app — select React + TypeScript template.
0.3 - Rename root folder to krazzyvault/ and set package.json name field to "krazzyvault".
0.4 - In tauri.conf.json: set productName to "KrazzyVault", window title to "KrazzyVault", and identifier to "com.krazzyvault.app".
0.5 - Install all frontend dependencies listed in TechStack §4.2.
0.6 - Add all Rust crates listed in TechStack §4.1 to src-tauri/Cargo.toml with correct versions.
0.7 - Create vite.config.ts with the Tauri Vite plugin, path aliases (@/ → src/), and any required config.
0.8 - Create the Tailwind v4 config. Define ALL design tokens from DesignDoc §2.2 as CSS custom properties in src/index.css under :root. Naming: --kv-color-bg, --kv-color-surface, --kv-color-border, --kv-color-accent, --kv-color-text-primary, --kv-color-text-secondary, --kv-color-success, --kv-color-warning, --kv-color-danger. Also define spacing tokens (--kv-space-1 through --kv-space-16 on a 4px grid) and blur tokens (--kv-blur-sm: 8px, --kv-blur-md: 16px, --kv-blur-lg: 24px).
0.9 - Set up ESLint (with @typescript-eslint and eslint-plugin-react) and Prettier. Add lint script to package.json.
0.10 - Run pnpm tauri dev and confirm the default Tauri window opens without errors. Show terminal output.
0.11 - Create .github/workflows/ci.yml with jobs: (1) frontend-lint: runs pnpm lint, (2) rust-check: runs cargo clippy --all-targets -- -D warnings and cargo audit, (3) build: runs pnpm tauri build.

ACCEPTANCE CRITERIA:
- pnpm tauri dev runs and shows a Tauri window titled "KrazzyVault" with no console errors.
- All --kv-* CSS custom properties are defined and visible in browser DevTools.
- cargo clippy produces zero warnings.
- ESLint produces zero warnings or errors on the scaffolded code.
- CI workflow file is valid YAML with all three jobs defined.