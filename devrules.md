# KrazzyVault — Development Rules & Build Plan

> This file is the single source of truth for how KrazzyVault is built.
> Mark tasks as you complete them using:
> - `[ ]` = not started
> - `[/]` = in progress
> - `[x]` = done

---

## Development Rules

1. **Never store the master password** — only the Argon2id-derived key, held in memory only.
2. **No cloud, no telemetry** — the app is fully local-first; no data ever leaves the machine unless the user explicitly triggers an export.
3. **All crypto in Rust** — no cryptographic operations in TypeScript/JS; the frontend only displays data.
4. **Atomic vault writes** — always write to a temp file, fsync, then rename. Never write directly over the live vault file.
5. **Zeroize all secrets** — any Rust struct holding a key, password, or secret must derive `Zeroize` and be zeroed on drop or vault lock.
6. **Unique nonces** — every AES-256-GCM encryption call uses a fresh `OsRng`-generated 96-bit nonce stored alongside the ciphertext.
7. **Shadow DOM for extension UI** — all extension-injected UI elements must live in a Shadow DOM root to avoid style leakage.
8. **No arbitrary spacing** — all spacing in the frontend must be a multiple of 4px using the defined design tokens.
9. **TypeScript strict mode on** — `strict: true` in tsconfig. No `any` types without explicit justification.
10. **All Tauri commands must be typed** — define request/response types in `ipc/types.rs` (Rust) and `lib/tauri-commands.ts` (TS).
11. **Lint before every commit** — run `cargo clippy`, `cargo audit`, and `eslint` before committing. No warnings allowed in CI.
12. **Auto-backup before destructive ops** — always create a vault backup before import, bulk delete, or restructure operations.

---

## Build Plan — Phases

---

### PHASE 0 — Project Scaffolding & Environment Setup

> Goal: Have a working dev environment and bare Tauri + React project running.

- [x] **0.1** Install and verify all tools: Rust (stable, 1.78+), Node.js (20 LTS), pnpm (9.x), Tauri CLI v2, cargo-nextest, cargo-audit
- [x] **0.2** Scaffold the Tauri v2 project using the React + TypeScript template via `pnpm create tauri-app`
- [x] **0.3** Rename root folder to `krazzyvault/` and set `package.json` name to `krazzyvault`
- [x] **0.4** Rename default Tauri app name and window title to `KrazzyVault` in `tauri.conf.json`
- [x] **0.5** Install all frontend dependencies: React 18, TypeScript 5, Tailwind CSS v4, Zustand, TanStack Query, Framer Motion, Lucide React, Radix UI, Fuse.js, Zod, otpauth, react-colorful
- [x] **0.6** Install all Rust crates: tauri 2.x, sqlx (sqlite + sqlcipher), argon2, aes-gcm, rand, zeroize, serde/serde_json, tokio, reqwest, uuid, chrono, totp-rs, keyring, interprocess, thiserror, tracing
- [x] **0.7** Set up Vite config (`vite.config.ts`) with Tauri plugin and path aliases
- [x] **0.8** Set up Tailwind v4 config with the KrazzyVault design token colour palette (all colours from `design.md §2.2`)
- [x] **0.9** Set up ESLint + Prettier with TypeScript + React rules
- [x] **0.10** Verify `pnpm tauri dev` runs without errors and shows the default Tauri window
- [x] **0.11** Set up `.github/workflows/ci.yml` — lint, test, and build jobs

---

### PHASE 1 — Vault Engine (Rust Backend Core)

> Goal: A fully working encrypted SQLite vault with master password, key derivation, and CRUD — no UI yet.

- [ ] **1.1** Create `src-tauri/src/vault/` module structure: `mod.rs`, `db.rs`, `encryption.rs`, `entries.rs`, `generator.rs`, `health.rs`, `totp.rs`, `audit.rs`, `export.rs`
- [ ] **1.2** **`encryption.rs`** — Implement Argon2id key derivation (memory=64MB, iterations=3, parallelism=4); parameters must be stored in vault header
- [ ] **1.3** **`encryption.rs`** — Implement AES-256-GCM field-level encrypt/decrypt functions; nonce generated per call with `OsRng`; nonce prepended to ciphertext
- [ ] **1.4** **`db.rs`** — Implement SQLCipher database open/close using the Argon2id-derived key; connection held in `Mutex<Option<SqlitePool>>`
- [ ] **1.5** **`db.rs`** — Write all SQLite migrations for the full schema: `entries`, `password_history`, `totp_secrets`, `custom_fields`, `folders`, `tags`, `entry_tags`, `audit_log`, `settings`
- [ ] **1.6** **`db.rs`** — Implement atomic vault write helper (write temp → fsync → rename)
- [ ] **1.7** **`entries.rs`** — Implement full CRUD: `create_entry`, `get_entries` (metadata only), `get_entry_detail` (with decryption), `update_entry` (saves to `password_history`), `delete_entry` (soft delete + audit log)
- [ ] **1.8** **`generator.rs`** — Implement cryptographically secure password generator using `OsRng`; support all options from FR-20: length, uppercase, lowercase, digits, symbols, exclude ambiguous, custom charset
- [ ] **1.9** **`generator.rs`** — Implement passphrase generator (wordlist-based, configurable word count, separator, capitalisation)
- [ ] **1.10** **`totp.rs`** — Integrate `totp-rs` crate; implement `generate_totp_code(secret, algorithm, digits, period)` → returns code + seconds remaining
- [ ] **1.11** **`audit.rs`** — Implement `log_event(event_type, entry_id, details)` that writes an AES-GCM encrypted record to `audit_log`
- [ ] **1.12** **`health.rs`** — Implement password health analysis: detect weak (entropy < threshold), reused (find duplicates), old (> 90 days), and calculate per-entry + overall score
- [ ] **1.13** **`health.rs`** — Implement HIBP k-anonymity check via `reqwest`: SHA1 hash password, send first 5 chars, compare suffix against response; must be opt-in only
- [ ] **1.14** **`export.rs`** — Implement vault export to encrypted JSON and plaintext CSV (with warning); implement import from Bitwarden JSON, 1Password CSV, and LastPass CSV formats
- [ ] **1.15** **`ipc/types.rs`** — Define all serde request/response structs for every Tauri command
- [ ] **1.16** **`ipc/commands.rs`** — Expose all Tauri commands: `unlock_vault`, `lock_vault`, `get_entries`, `get_entry_detail`, `create_entry`, `update_entry`, `delete_entry`, `generate_password`, `check_breach`, `export_vault`, `import_vault`
- [ ] **1.17** Write Rust unit tests for all `encryption.rs` functions (encrypt→decrypt roundtrip, wrong key rejection)
- [ ] **1.18** Write Rust unit tests for `generator.rs` (character set compliance, length, entropy)
- [ ] **1.19** Write Rust unit tests for `health.rs` (weak/reused/age detection)
- [ ] **1.20** Run `cargo test` and `cargo nextest` — all tests must pass

---

### PHASE 2 — Desktop UI Foundation

> Goal: A working KrazzyVault desktop window with the full design system, navigation, and lock screen.

- [ ] **2.1** Define all CSS custom property design tokens in `src/index.css`: all colours from `design.md §2.2`, all spacing tokens (4px grid), typography scale, border-radius, blur/glass values
- [ ] **2.2** Import Inter (variable) and JetBrains Mono from Google Fonts / local — set as CSS font-family defaults
- [ ] **2.3** Build the **Lock Screen** (`src/pages/LockScreen.tsx`): full-screen dark background, centred card, KrazzyVault logo, master password input with show/hide, biometric button placeholder, failed attempt counter, animated background (particle/gradient)
- [ ] **2.4** Build the **Main Layout** (`src/layouts/AppLayout.tsx`): three-zone layout — Navigation Rail (64px collapsed / 220px expanded) + Entry List Panel (320px resizable) + Detail Pane (flex)
- [ ] **2.5** Build the **Navigation Rail** (`src/components/shared/NavRail.tsx`): nav icons, section labels, vault lock button, settings link, expand/collapse toggle; active state uses neon accent left border
- [ ] **2.6** Build the **Zustand stores**: `vault.store.ts` (entries, selection, search query), `session.store.ts` (lock state, idle timer), `theme.store.ts` (active theme, custom values)
- [ ] **2.7** Build the **Tauri command wrappers** in `src/lib/tauri-commands.ts` — fully typed wrappers for all Rust commands
- [ ] **2.8** Wire up vault unlock flow: Lock Screen form → call `unlock_vault` command → on success transition to AppLayout using Framer Motion fade
- [ ] **2.9** Wire up session idle auto-lock: `session.store.ts` tracks last interaction time; after configured timeout calls `lock_vault` and routes to Lock Screen
- [ ] **2.10** Wire `Ctrl+L` global shortcut to lock vault; `Ctrl+K` to focus search; `Ctrl+N` for new entry; `Ctrl+G` for generator; `Escape` to close modals/deselect
- [ ] **2.11** Build the **Entry Card** (`src/components/vault/EntryCard.tsx`): 64px height, favicon (32px) with letter-avatar fallback, name + username/URL, quick-copy button, 2FA badge, favourite star; hover: 2px lift + glow; selected: 4px accent left border
- [ ] **2.12** Build the **Entry List Panel** (`src/components/vault/EntryList.tsx`): search bar with debounced Fuse.js fuzzy filter, sort controls, virtualised scrollable card list, FAB for new entry
- [ ] **2.13** Build the **Detail Pane** (`src/components/vault/DetailPane.tsx`): header (favicon 48px, name, URLs, actions), credentials section (username + password with reveal/copy/history), TOTP section (live code + countdown), notes, custom fields, metadata footer
- [ ] **2.14** Implement password reveal: characters blur-to-clear animation via CSS filter; copy button morphs to checkmark for 1.5s
- [ ] **2.15** Build the **Entry Form** (`src/components/vault/EntryForm.tsx`): modal for create/edit; fields for all entry properties (name, URLs, username, password, notes, tags, folder, custom fields, TOTP secret); password field with generator inline
- [ ] **2.16** Build the **Password Strength Meter** (`src/components/shared/StrengthMeter.tsx`): entropy calculation, colour bar (red→amber→green), label (Weak/Fair/Strong/Very Strong)
- [ ] **2.17** Apply staggered entry list animation (cards fade+slide in 20ms apart) on initial load using Framer Motion; panel transitions slide right (translateX 24px → 0) + fade
- [ ] **2.18** Implement system tray: app minimises to tray on close; right-click menu for quick actions; click to restore

---

### PHASE 3 — Password Generator & Folder/Tag UI

> Goal: Fully working generator screen and all organisation features (folders, tags, categories, favourites).

- [ ] **3.1** Build the **Password Generator screen** (`src/pages/GeneratorPage.tsx`): large monospace display, refresh + copy buttons, strength meter, length slider, toggle chips (Uppercase/Lowercase/Numbers/Symbols/Exclude Ambiguous), passphrase tab
- [ ] **3.2** Implement generator history drawer: last 20 generated passwords, slide-in from right, copy or save-to-vault buttons per entry
- [ ] **3.3** Clipboard auto-clear: after copy, Rust timer (configurable seconds) zeroes clipboard; show countdown in copy button tooltip
- [ ] **3.4** Build folder tree sidebar within the "By Category" nav section: nested tree (max 3 levels), expandable, drag-to-reorder, create/rename/delete folder actions
- [ ] **3.5** Build tag cloud view: colour-coded tags, click to filter, Ctrl+click for multi-select, tag management modal (create/rename/delete/recolour)
- [ ] **3.6** Build Favourites view: starred entries pinned to top of view
- [ ] **3.7** Build Secure Notes entry type: no username/password fields; rich text notes field; stored and displayed as a distinct entry type

---

### PHASE 4 — Settings & Theme System

> Goal: Fully working settings screens including the live theme editor.

- [ ] **4.1** Build **Settings layout** (`src/pages/SettingsPage.tsx`): sidebar nav within settings (Security, Themes, Extension, Backup, About)
- [ ] **4.2** **Security settings:** configure Argon2id parameters, idle auto-lock timeout, failed attempt lockout duration, clipboard clear timeout, enable/disable breach check
- [ ] **4.3** **Backup settings:** configure auto-backup folder path, backup frequency (daily/weekly/on each write), trigger manual backup now
- [ ] **4.4** Build the **Theme Editor** (`src/components/settings/ThemeEditor.tsx`):
  - Left panel: 5 preset theme cards (Midnight Neon, Arctic, Obsidian, Sunset Gradient, Classic Dark) with miniature live previews
  - Right panel: colour pickers (Background, Surface, Border, Accent, Text Primary, Text Secondary), sliders (blur intensity, glass opacity, border glow), background picker (solid/gradient/image), font selector, animation speed
  - Live preview pane updating in real time as sliders/pickers change
  - Save / Reset / Export `.kvtheme` JSON / Import `.kvtheme` buttons
- [ ] **4.5** Implement CSS var injection: when theme is changed, update all `--kv-*` CSS custom properties on `:root`; theme crossfade transition 300ms
- [ ] **4.6** Persist active theme to vault `settings` table via `set_setting` / `get_setting` Tauri commands
- [ ] **4.7** Build **font selector**: dropdown with minimum 3 built-in families + system font loader; updates `--kv-font-primary` CSS var with live preview
- [ ] **4.8** Layout density toggle: Compact / Comfortable / Spacious — adjusts spacing tokens globally via a CSS class on the root element
- [ ] **4.9** Sidebar position setting: left or right — updates layout order via CSS
- [ ] **4.10** Animation speed control: Off / Slow / Normal / Fast — sets `--kv-anim-speed` multiplier; all Framer Motion durations read this value

---

### PHASE 5 — Security Dashboard & Audit Log

> Goal: Health dashboard, breach detection, TOTP live display, and audit log screen.

- [ ] **5.1** Build the **Health Dashboard** (`src/pages/HealthPage.tsx`): circular score gauge (0–100, colour gradient), four breakdown cards (Weak / Reused / Old / Breached) — each clickable to show filtered list
- [ ] **5.2** Wire breakdown cards to entry list filter: clicking "Weak Passwords" opens All Items view filtered to weak passwords only
- [ ] **5.3** Implement HIBP check button in Health page: calls `check_breach` for all entries (in batches); show last-checked timestamp; display breach status per entry inline in list and detail pane
- [ ] **5.4** Build **Audit Log screen** (`src/pages/AuditLogPage.tsx`): chronological list of decrypted audit events (unlock, view, copy, edit, delete); filterable by event type and date range
- [ ] **5.5** Implement live **TOTP display** in Detail Pane: call `generate_totp_code` on mount and refresh every second; circular countdown timer SVG; code hidden until clicked
- [ ] **5.6** Implement **entry password history** view in Detail Pane: expandable list of up to 10 previous passwords, each with copy button and changed-at timestamp

---

### PHASE 6 — Chrome Extension

> Goal: Fully working Chrome extension with native messaging, autofill, save/update prompts, and popup UI.

- [ ] **6.1** Create `extension/` directory structure: `manifest.json`, `background/service-worker.js`, `content/autofill.js`, `content/overlay.css`, `popup/popup.html`, `popup/popup.tsx`, `icons/`
- [ ] **6.2** Write `manifest.json` for Manifest V3: declare `nativeMessaging`, `activeTab`, `storage`, `scripting` permissions; register background service worker and content scripts
- [ ] **6.3** Build the **native messaging host** (`src-tauri/src/native_host/main.rs`): standalone Rust binary; reads/writes length-prefixed JSON on stdin/stdout per Chrome Native Messaging protocol; relays messages to/from main KrazzyVault process via Unix socket / named pipe
- [ ] **6.4** Register the native messaging host during app installation: write the JSON host manifest to the correct OS path (`~/.config/google-chrome/NativeMessagingHosts/` on Linux)
- [ ] **6.5** Implement `background/service-worker.js`: connect to native host on startup; listen for tab update events; extract eTLD+1 using `publicsuffix-list`; query vault for matching entries; update extension badge count
- [ ] **6.6** Implement `content/autofill.js`: detect login forms (username/email + password fields) using common attribute heuristics; inject autofill badge into detected fields as Shadow DOM element; listen for fill messages from background worker
- [ ] **6.7** Implement autofill overlay: KrazzyVault badge appears at right edge of detected fields; click badge → dropdown of matching entries (max 5) with "More in app" link; selecting fills all form fields
- [ ] **6.8** Implement **save new credentials** flow: intercept form submit; if credentials not in vault → send `prompt_save` message → extension popup shows save dialog; user confirms → `create_entry` Tauri command called
- [ ] **6.9** Implement **update credentials** flow: if submitted credentials differ from stored → show update prompt in popup; user confirms → `update_entry` called
- [ ] **6.10** Build the **Extension Popup** (`popup/popup.tsx`): 360×500px; header (logo + lock status dot); current site section (detected domain + matching entry cards); each card: favicon, name, username, Autofill button, copy icons; "No entries for this site" state with Add New button; Generator tab; footer (Open KrazzyVault link, lock button); Locked state (full-panel unlock form)
- [ ] **6.11** Apply full KrazzyVault design language to extension popup: same colours, glassmorphism, typography, and animations as the desktop app
- [ ] **6.12** Handle locked vault state in extension: all extension UI shows locked panel with master password form; on unlock success, load matching entries
- [ ] **6.13** Write Playwright E2E tests: load a test page with login form, verify autofill overlay appears, verify fill works correctly

---

### PHASE 7 — Import / Export & Data Migration

> Goal: Fully working import from other managers and export in multiple formats.

- [ ] **7.1** Implement Bitwarden JSON import in `export.rs`: parse Bitwarden export format; map fields to KrazzyVault entry schema; handle folders, notes, and custom fields
- [ ] **7.2** Implement 1Password CSV import: parse 1Password export CSV; map to entry schema
- [ ] **7.3** Implement LastPass CSV import: parse LastPass export CSV; handle grouping and note fields
- [ ] **7.4** Implement generic CSV import: configurable field mapping UI for unknown CSV formats
- [ ] **7.5** Implement vault export to encrypted JSON: all entries encrypted with a user-supplied export password (separate from master password)
- [ ] **7.6** Implement vault export to plaintext CSV: show prominent warning dialog before export; require user to type "EXPORT" to confirm
- [ ] **7.7** Build Import/Export UI in Settings: step-by-step import wizard (select format → preview parsed entries → confirm import); export options with format selector and password input

---

### PHASE 8 — Polish, Accessibility & Edge Cases

> Goal: Production-quality app with full a11y, all edge cases handled, and all animations polished.

- [ ] **8.1** Full keyboard navigation audit: every interactive element reachable by Tab; all modals trap focus; all list items navigable by Arrow keys; Enter / Space activate
- [ ] **8.2** Verify WCAG AA contrast ratios on Midnight Neon (default) theme and all 4 other presets
- [ ] **8.3** Screen reader pass: add `aria-label`, `aria-live`, `role`, and descriptive labels to all vault operations (copy, reveal, autofill)
- [ ] **8.4** Handle first-launch onboarding: detect no vault file → show master password setup wizard → create vault → transition to main UI
- [ ] **8.5** Handle vault file not found / corrupted: show clear error with recovery options (restore from backup, create new vault)
- [ ] **8.6** Implement emergency kit printout: after master password setup, offer to print/save a recovery sheet with vault location and setup instructions (no password stored)
- [ ] **8.7** Handle Argon2id "too slow" on low-end hardware: time the KDF on first launch; if > 3 seconds, suggest lower parameters with security trade-off explanation
- [ ] **8.8** Window state persistence: remember last window size, position, sidebar width, and expanded/collapsed nav state between sessions (stored in `settings` table)
- [ ] **8.9** Polish all Framer Motion animations: verify 60fps under Chrome DevTools performance profiler; reduce complexity on low-end machines (check `prefers-reduced-motion`)
- [ ] **8.10** Final security audit: run `cargo audit`, verify no dependency vulnerabilities; review all Tauri command allow-list in `tauri.conf.json`; verify no secrets in logs
- [ ] **8.11** Code signing: set up code signing for `.deb` / `.AppImage` (Linux) builds
- [ ] **8.12** Write `README.md` in project root: project overview, build instructions, dev environment setup, security model summary

---

### PHASE 9 — Testing & Final QA

> Goal: All tests pass; app is stable and ready for personal daily use.

- [ ] **9.1** Rust unit tests: all `vault/` modules have ≥80% coverage via `cargo nextest`
- [ ] **9.2** TypeScript unit tests: all store actions, hooks, and utility functions tested with `vitest`
- [ ] **9.3** Playwright E2E tests: cover all key user stories from PRD §6 (US-01 through US-10)
- [ ] **9.4** Manual QA — Vault: unlock/lock, CRUD, TOTP, search, folders, tags, history, favourites, health dashboard, breach check, audit log
- [ ] **9.5** Manual QA — Extension: autofill on 10 different real sites, save new credential, update credential, locked state, generator
- [ ] **9.6** Manual QA — Theme editor: all 5 presets, full custom theme, export/import `.kvtheme`, all animation speeds, layout densities
- [ ] **9.7** Manual QA — Import/Export: import from Bitwarden and LastPass test exports; verify all fields; export encrypted JSON and re-import; export CSV
- [ ] **9.8** Manual QA — Edge cases: wrong master password (5x lockout), idle auto-lock, vault file missing, corrupt vault recovery, backup restore
- [ ] **9.9** Performance check: app launch < 3s, search < 100ms on 1,000 entries, UI at 60fps during animations
- [ ] **9.10** Final build: `pnpm tauri build` — produce `.deb` and `.AppImage` packages; verify they run on a clean Linux install

---

*— End of KrazzyVault Development Rules & Build Plan —*
