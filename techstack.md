# Tech Stack

# KrazzyVault — Technology Stack Document
**v1.0 · Architecture, Dependencies & Engineering Decisions**

---

## 1. Technology Selection Criteria

Every technology in the KrazzyVault stack was chosen against five criteria:

- **Security** — auditable, minimal attack surface
- **Performance** — native-feel speed
- **Maintainability** — well-documented, actively maintained
- **Developer Experience** — rapid iteration, good tooling
- **Offline-First** — zero mandatory cloud dependency

---

## 2. Core Technology Stack — Overview

| Category | Technology | Justification |
|---|---|---|
| Framework | Tauri v2 (Rust + WebView2/WKWebView) | Native performance, tiny binary, no Electron memory bloat, Rust backend = memory safety |
| Backend Language | Rust (stable) | Memory safety without GC, ideal for crypto operations, cross-platform system APIs |
| Frontend Framework | React 18 + TypeScript | Mature ecosystem, type safety, component model ideal for complex UI |
| UI Styling | Tailwind CSS v4 + CSS Custom Properties | Utility-first, theme tokens via CSS vars, no runtime CSS-in-JS overhead |
| State Management | Zustand + React Query | Lightweight global state; server-sync pattern for vault data |
| Vault Storage | SQLite via sqlx (Rust) | Local, embedded, reliable, ACID transactions, encrypted with SQLCipher |
| Encryption | AES-256-GCM + Argon2id via RustCrypto | Audited crates, memory-hard KDF, authenticated encryption |
| Browser Extension | Chrome Extension Manifest V3 | Native messaging to desktop app; MV3 required for modern Chrome |
| IPC (app ↔ extension) | Chrome Native Messaging + Unix/Named Pipe | Local-only, no network; Tauri exposes named pipe; extension sends messages |
| Build System | Cargo (Rust) + Vite (frontend) | Fast incremental builds; HMR in development |
| Packaging | Tauri bundler | Produces .msi (Windows), .dmg (macOS), .deb/.AppImage (Linux) |
| Testing | Rust: cargo test + cargo nextest; TS: Vitest + Playwright | Unit, integration, and end-to-end coverage |

---

## 3. Architecture Deep Dive

### 3.1 Why Tauri over Electron

Tauri uses the OS's native WebView (Edge WebView2 on Windows, WKWebView on macOS, WebKitGTK on Linux) instead of bundling Chromium. This results in:

- **Binary size:** ~10MB vs Electron's ~150MB+
- **RAM usage:** ~50MB at idle vs Electron's ~200MB+
- **Rust backend:** all vault operations, crypto, and file I/O run in Rust — not in a Node.js process
- **Stronger security model:** frontend and backend are isolated; frontend can only call whitelisted Tauri commands
- **Faster startup:** no Chromium initialisation overhead

---

### 3.2 Vault Storage Architecture

#### Database Schema Overview

SQLite is used as the vault database, encrypted with SQLCipher using the Argon2id-derived key.

| Table | Key Columns | Purpose |
|---|---|---|
| `entries` | id, title, urls, username, password_enc, notes_enc, tags, folder_id, created_at, updated_at | Core credential entries |
| `password_history` | id, entry_id, password_enc, changed_at | Per-entry password version history (max 10) |
| `totp_secrets` | id, entry_id, secret_enc, algorithm, digits, period | TOTP/2FA secrets per entry |
| `custom_fields` | id, entry_id, label, value_enc, field_type | Arbitrary extra fields per entry |
| `folders` | id, parent_id, name, icon, colour | Nested folder tree (max 3 levels) |
| `tags` | id, name, colour | Tag definitions |
| `entry_tags` | entry_id, tag_id | Many-to-many join |
| `audit_log` | id, event_type, entry_id, timestamp, details_enc | Local access event log |
| `settings` | key, value | App configuration key-value store |

#### Encryption Flow

1. On first launch: user sets master password. Argon2id derives a 256-bit key (salt stored in vault header, not the key itself).
2. The derived key is used to open the SQLCipher database. The key exists only in memory during the session.
3. Sensitive fields (password, notes, TOTP secrets, custom field values) are additionally encrypted with AES-256-GCM before being written to SQLite — double-encrypted at the field level for defence in depth.
4. On vault lock: the in-memory key is zeroed using the `zeroize` crate; SQLite connection is closed; memory pages are cleared.
5. Clipboard auto-clear: after copying a password, a Rust timer zeroes the clipboard after the configured interval.

---

### 3.3 Chrome Extension Architecture

#### Communication Model

The Chrome extension communicates with the KrazzyVault desktop app via **Chrome Native Messaging** — a Chrome API that allows extensions to launch and communicate with a native application registered on the OS. KrazzyVault registers itself as a native messaging host during installation.

- The native messaging host is a small Rust binary (separate from the main app) that acts as a relay.
- It communicates with the main KrazzyVault process via a local named pipe (Windows) or Unix domain socket (macOS/Linux).
- Messages are JSON encoded, length-prefixed per the Native Messaging protocol.
- The extension can only send/receive when the vault is unlocked — the main app controls the socket availability.

#### Extension File Structure

```
krazzyvault-extension/
  manifest.json           — MV3 manifest; declares native messaging permission
  background/
    service-worker.js     — Handles native messaging, tab detection, message routing
  content/
    autofill.js           — Injected into pages; detects forms, injects overlay UI
    overlay.css           — Shadow DOM styles for autofill badge
  popup/
    popup.html            — Extension popup shell
    popup.tsx             — React component (compiled)
  icons/                  — 16, 32, 48, 128px extension icons
```

#### Site Detection Algorithm

When the user navigates to a page, the background service worker:

1. Extracts the effective top-level domain+1 (eTLD+1) from the tab URL using the publicsuffix list.
2. Sends a query to the KrazzyVault main process: find entries where any stored URL matches this domain.
3. Matching is fuzzy: exact domain match scores 100; subdomain match scores 80; path prefix match adds +10.
4. Results sorted by score, then by last-used timestamp.
5. Badge count updated to reflect matched entry count; content script notified if autofill should be offered.

---

### 3.4 Frontend Architecture

#### Component Structure

```
src/
  components/
    vault/              — EntryList, EntryCard, DetailPane, EntryForm
    generator/          — PasswordGenerator, PassphraseGenerator, StrengthMeter
    health/             — HealthDashboard, BreachReport, PasswordAgeChart
    settings/           — ThemeEditor, SecuritySettings, BackupSettings
    shared/             — Button, Input, Modal, Tooltip, Badge, Icon
  stores/
    vault.store.ts      — Zustand: entries, search, selection state
    theme.store.ts      — Zustand: active theme, custom theme values
    session.store.ts    — Zustand: lock state, session timeout
  hooks/
    useVault.ts         — Tauri command wrappers for vault ops
    useSearch.ts        — Fuzzy search with debounce
    useKeyboard.ts      — Global keyboard shortcut registry
  lib/
    tauri-commands.ts   — Typed wrappers for all Tauri IPC calls
    crypto-utils.ts     — Frontend-side TOTP generation (otpauth library)
    theme-utils.ts      — Theme token generation, CSS var injection
```

#### Tauri Command Interface (IPC)

All vault operations are exposed as typed Tauri commands from Rust to TypeScript.

| Command | Purpose |
|---|---|
| `unlock_vault` | Derive key from master password, open DB, start session |
| `lock_vault` | Zero key, close DB, clear state |
| `get_entries` | Return all entries (metadata only, no passwords) |
| `get_entry_detail` | Return full entry including decrypted password |
| `create_entry` | Create new credential entry |
| `update_entry` | Update existing entry, save to history |
| `delete_entry` | Soft delete with audit log event |
| `generate_password` | Rust-side cryptographically random password |
| `check_breach` | k-anonymity HIBP check for entry password |
| `export_vault` | Export to encrypted JSON or CSV |
| `import_vault` | Import from Bitwarden/1Password/LastPass format |

---

## 4. Full Dependency List

### 4.1 Rust Dependencies (`Cargo.toml`)

| Package | Version | Purpose |
|---|---|---|
| `tauri` | 2.x | Desktop app framework — window management, IPC, system tray |
| `sqlx` | 0.8 | Async SQLite driver with compile-time query checking |
| `sqlcipher` | via sqlx feature | SQLite encryption extension — AES-256-CBC for DB file |
| `argon2` | 0.5 | Argon2id key derivation — password hashing crate by RustCrypto |
| `aes-gcm` | 0.10 | AES-256-GCM authenticated encryption for field-level encryption |
| `rand` | 0.8 | Cryptographically secure random number generation |
| `zeroize` | 1.7 | Secure memory zeroing — wipe keys and secrets from RAM |
| `serde` / `serde_json` | 1.x | Serialisation for IPC messages and vault export |
| `tokio` | 1.x | Async runtime for Tauri backend |
| `reqwest` | 0.12 | HTTP client for HIBP breach check (k-anonymity API) |
| `uuid` | 1.x | UUID generation for entry IDs |
| `chrono` | 0.4 | Timestamps — entry creation, audit log, TOTP |
| `totp-rs` | 5.x | RFC 6238 TOTP code generation |
| `keyring` | 2.x | OS keychain integration for biometric-protected key storage |
| `interprocess` | 2.x | Named pipe / Unix socket for native messaging relay |
| `thiserror` | 1.x | Ergonomic error type definitions |
| `tracing` / `tracing-subscriber` | 0.1 | Structured logging for debug and audit |

---

### 4.2 Frontend Dependencies (`package.json`)

| Package | Version | Purpose |
|---|---|---|
| `react` | 18.x | UI component framework |
| `react-dom` | 18.x | React DOM renderer |
| `typescript` | 5.x | Type safety across the frontend |
| `@tauri-apps/api` | 2.x | Typed bindings for Tauri IPC from TypeScript |
| `zustand` | 4.x | Lightweight global state management |
| `@tanstack/react-query` | 5.x | Async data fetching, caching, and synchronisation |
| `tailwindcss` | 4.x | Utility CSS — compiled at build time, zero runtime |
| `framer-motion` | 11.x | Declarative animations and micro-interactions |
| `lucide-react` | 0.4x | Line-style icon set — consistent with design system |
| `otpauth` | 9.x | Frontend TOTP code generation and display |
| `fuse.js` | 7.x | Fuzzy search library for client-side entry filtering |
| `@radix-ui/react-*` | latest | Accessible headless UI primitives (dialogs, dropdowns, tooltips) |
| `react-colorful` | 5.x | Colour picker for theme editor |
| `zod` | 3.x | Runtime schema validation for form inputs and IPC payloads |
| `vite` | 5.x | Frontend build tool and dev server with HMR |
| `vitest` | 1.x | Unit testing framework (Vite-native) |
| `playwright` | 1.x | End-to-end testing (E2E) for critical user flows |

---

### 4.3 Chrome Extension Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@types/chrome` | 0.0.x | TypeScript types for Chrome Extension APIs |
| `webextension-polyfill` | 0.10 | Promise-based wrapper for Chrome extension APIs |
| `publicsuffix-list` | latest | eTLD+1 extraction for site matching |
| `vite-plugin-web-extension` | latest | Vite build plugin for Chrome extension output format |

---

## 5. Development Environment & Tooling

| Tool | Version | Purpose |
|---|---|---|
| Rust | 1.78+ (stable) | Backend language and Tauri runtime |
| Node.js | 20 LTS | Frontend build tooling |
| pnpm | 9.x | Fast, disk-efficient package manager |
| Tauri CLI | 2.x | Dev server, build, and bundle |
| VS Code | latest | Recommended IDE with rust-analyzer + ESLint |
| rust-analyzer | latest | Rust LSP — autocomplete, type hints, diagnostics |
| ESLint + Prettier | latest | Code style enforcement — TypeScript and React |
| Clippy | bundled with Rust | Rust linting — enforces idioms and catches bugs |
| cargo-audit | latest | Audit Rust dependencies for known vulnerabilities |
| cargo-nextest | latest | Faster parallel test runner for Rust tests |
| GitHub Actions | — | CI: lint, test, build, security audit on every push |

---

## 6. Security Architecture Summary

### 6.1 Threat Model

- **Primary threat:** physical access to encrypted vault file — mitigated by AES-256-GCM + SQLCipher + Argon2id
- **Secondary threat:** malicious process reading vault data from memory — mitigated by zeroize, short session windows, auto-lock
- **Extension threat:** malicious website reading injected credentials — mitigated by Shadow DOM isolation, no data exposed in page DOM
- **Network threat:** no vault data is ever sent over the network in plaintext — HIBP uses k-anonymity (only 5-char SHA1 prefix sent)
- **Supply chain threat:** minimal dependency count; Rust crates pinned to specific versions; cargo-audit in CI

### 6.2 Security Checklist for Agent Implementation

- Never store master password — only the Argon2id-derived key, and only in memory
- Use `argon2` crate with: memory = 64MB, iterations = 3, parallelism = 4 (adjustable per device)
- Generate random salts with `rand::rngs::OsRng` — never use predictable seeds
- Use AES-256-GCM with a unique random 96-bit nonce per encryption operation
- Store nonce alongside ciphertext in the database (nonce is not secret, but must be unique)
- Implement atomic vault writes: write to temp file → fsync → rename (prevents corruption)
- Auto-backup vault file before any bulk operation (import, restructure)
- Clipboard clear after configurable timeout using Tauri's clipboard API + Rust timer
- Log all vault access events to encrypted `audit_log` table
- Sign all release binaries with code signing certificate

---

## 7. Full Project Folder Structure

```
krazzyvault/
  src-tauri/                    — Rust backend (Tauri)
    src/
      main.rs                   — Tauri app entry point, command registration
      vault/
        mod.rs                  — Vault module root
        db.rs                   — SQLite/SQLCipher connection management
        encryption.rs           — AES-GCM + Argon2id key derivation
        entries.rs              — CRUD operations for vault entries
        generator.rs            — Cryptographically secure password generator
        health.rs               — Password health analysis logic
        totp.rs                 — TOTP code generation
        audit.rs                — Audit log write operations
        export.rs               — Export/import logic
      ipc/
        commands.rs             — All #[tauri::command] handlers
        types.rs                — Shared request/response types (serde)
      native_host/
        main.rs                 — Standalone native messaging host binary
        pipe.rs                 — IPC with main KrazzyVault process
    Cargo.toml
  src/                          — React TypeScript frontend
    components/
    stores/
    hooks/
    lib/
  extension/                    — Chrome extension
    manifest.json
    background/
    content/
    popup/
    icons/
  public/                       — Static assets
  package.json
  vite.config.ts
  tailwind.config.ts
  tsconfig.json
  .github/
    workflows/
      ci.yml                    — GitHub Actions CI pipeline
```

---

*— End of KrazzyVault Technology Stack Document v1.0 —*
