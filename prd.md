# KrazzyVault — Product Requirements Document
**Personal Intelligent Password Manager — Cross-Platform**
`v2.0 · Draft — Ready for Development`

| Field | Value |
|---|---|
| Project Name | KrazzyVault |
| Version | 2.0 — Cross-Platform with Cloud Sync |
| Target Platforms | Windows 10/11, macOS 13+, Linux (Ubuntu 22+), iOS, Android |
| Status | Draft — Ready for Development |

---

## 1. Executive Summary

KrazzyVault is a personal password manager that runs natively on desktop (Windows, macOS, Linux) and mobile (iOS, Android). It stores all credentials encrypted locally on each device. Optionally, users can enable encrypted cloud sync powered by Convex — the vault blob is encrypted client-side before upload, so the sync server never sees plaintext credentials.

The product solves three core problems:
- Dependency on closed-source cloud password managers with privacy trade-offs
- No single tool that works seamlessly across desktop and mobile with local-first guarantees
- Lack of personalisation and aesthetic quality in existing tools

---

## 2. Goals & Success Metrics

### 2.1 Primary Goals
- **Local-first vault** on every device — works fully offline, forever
- **Optional encrypted cloud sync** via Convex — pull vault on any device, conflict-safe
- **Chrome extension** for desktop autofill and save-on-submit
- **Mobile app** (iOS + Android) with biometric unlock and autofill service
- **Visually premium, customisable UI** on both desktop and mobile

### 2.2 Success Metrics

| Metric | Target |
|---|---|
| Vault unlock time | < 1 second |
| Cloud sync round-trip | < 2 seconds on standard connection |
| Autofill accuracy | > 98% correct site match |
| Password generation speed | < 100ms |
| Encryption strength | AES-256-GCM (client-side before sync) |
| Crash-free sessions | > 99.9% |

---

## 3. Target User

A single technically literate individual who:
- Values privacy and local data ownership above all
- Uses both a desktop (Windows/macOS/Linux) and a mobile device daily
- Wants their vault accessible on all devices without trusting a third party with plaintext data
- Wants a polished, aesthetically elevated tool — not a plain utility
- Manages 50–500+ credentials across personal, work, and service accounts

---

## 4. Architecture

```
KrazzyVault/
├── apps/
│   ├── desktop/           # Tauri v2 — React + Rust, Windows/macOS/Linux
│   └── mobile/            # Expo (React Native) — iOS + Android
├── convex/                # Convex backend — schema, sync mutations, audit log
├── packages/
│   └── core/              # Shared types and Zod schemas (VaultEntry, Folder, etc.)
└── extension/             # Chrome extension (native messaging to desktop app)
```

### Security Model
- Master password is **never stored** anywhere — used only at runtime to derive the AES-256-GCM vault key via Argon2id
- Local vault: encrypted SQLite (desktop) / encrypted JSON (mobile via expo-secure-store)
- Cloud sync: the entire vault blob is re-encrypted client-side before every push to Convex
- Convex stores only ciphertext + nonce — it cannot decrypt vault contents
- TOTP secrets are encrypted as part of the vault; codes are generated client-side

---

## 5. Core Features

### 5.1 Vault & Encryption

- **FR-01:** Master password set on first launch; never persisted
- **FR-02:** Local vault stored encrypted (AES-256-GCM, Argon2id KDF)
- **FR-03:** 5 failed unlock attempts → configurable lockout timeout
- **FR-04:** Biometric unlock — Windows Hello / macOS Touch ID / Face ID / Fingerprint
- **FR-05:** Auto-lock after configurable idle period (default 5 min)
- **FR-06:** Export: encrypted JSON, or plaintext CSV with warning
- **FR-07:** Import: CSV, Bitwarden JSON, 1Password, LastPass
- **FR-08:** Automatic encrypted local backup to user-defined folder

### 5.2 Cloud Sync (Convex)

- **FR-09:** Optional — user must explicitly enable sync
- **FR-10:** Vault encrypted client-side before every push; Convex stores only ciphertext
- **FR-11:** Optimistic version check on push — conflict detection if two devices push simultaneously
- **FR-12:** On conflict: prompt user to choose local vs server version, or merge manually
- **FR-13:** Pull on launch (if sync enabled) and on manual "Sync now"
- **FR-14:** Sync status indicator — last synced time, conflict indicator
- **FR-15:** Audit log events written to Convex (event type only, no plaintext)

### 5.3 Credential Management

- **FR-16:** CRUD on vault entries
- **FR-17:** Entry fields: site name, URL(s), username, password, notes, tags, custom fields, favicon, timestamps
- **FR-18:** Multiple URLs per entry
- **FR-19:** Custom fields: text, hidden, date, URL
- **FR-20:** Password history — last 10 passwords per entry
- **FR-21:** Folders with nested support (max 3 levels)
- **FR-22:** Tags with colour coding and multi-tag filtering
- **FR-23:** Starred / favourite entries
- **FR-24:** Secure notes — encrypted rich text, no username/password
- **FR-25:** TOTP / 2FA — live code generation, RFC 6238 compliant

### 5.4 Password Generator

- **FR-26:** Standalone generator in main UI and Chrome extension
- **FR-27:** Options: length (8–128), charset flags, exclude ambiguous chars, custom sets
- **FR-28:** Passphrase mode — configurable word count, separator, capitalisation
- **FR-29:** Password strength meter with real-time entropy display
- **FR-30:** Last 20 generated passwords in history
- **FR-31:** One-click copy; auto-clear clipboard after configurable seconds

### 5.5 Chrome Extension (Desktop Only)

- **FR-32:** Communicates with desktop app via Chrome Native Messaging (local socket)
- **FR-33:** Site detection — reads active tab URL, queries vault for matches
- **FR-34:** Autofill — inject credentials into detected form fields
- **FR-35:** Save-on-submit prompts; update-on-change prompts
- **FR-36:** Password generation in extension popup
- **FR-37:** Extension disabled / shows locked state when desktop vault is locked
- **FR-38:** Extension badge shows match count for current site

### 5.6 Mobile Autofill (iOS / Android)

- **FR-39:** iOS AutoFill Credential Provider extension
- **FR-40:** Android Autofill Service / Accessibility Service
- **FR-41:** Biometric re-auth before autofill
- **FR-42:** Clipboard copy fallback when autofill unavailable

### 5.7 Search & Discovery

- **FR-43:** Fuzzy search across all fields (fuse.js)
- **FR-44:** Search ranked by relevance + access frequency
- **FR-45:** Global hotkey (desktop) to open vault and focus search

### 5.8 Security & Audit

- **FR-46:** Password health dashboard — weak, reused, old password detection
- **FR-47:** Breach detection — HIBP via k-anonymity (opt-in, no full password transmitted)
- **FR-48:** Security score per entry and overall vault score
- **FR-49:** Local + cloud audit log — event types only

### 5.9 UI Customisation

- **FR-50:** 5 built-in themes: Midnight Neon, Arctic, Obsidian, Sunset Gradient, Classic Dark
- **FR-51:** Full custom theme editor — colours, blur intensity, background
- **FR-52:** Compact / Comfortable / Spacious density modes
- **FR-53:** Font selection — 3 built-in families + system fonts
- **FR-54:** Animation enable/disable and speed control

---

## 6. Non-Functional Requirements

- **NFR-01:** Master password never stored; key zeroed from memory on lock
- **NFR-02:** No network traffic except: HIBP check (opt-in) and Convex sync (opt-in)
- **NFR-03:** App launch to usable: < 3 seconds on mid-range hardware
- **NFR-04:** Search < 100ms for vaults up to 1,000 entries
- **NFR-05:** Vault file writes atomic (temp + rename) — never corrupt on crash
- **NFR-06:** Full keyboard navigation; WCAG AA contrast on default theme

---

## 7. User Stories — Key Flows

| ID | Story | Acceptance Criteria |
|---|---|---|
| US-01 | Unlock my vault | Biometric or password unlock < 1s |
| US-02 | Desktop Chrome autofill | Extension detects site, fills, submits |
| US-03 | Mobile autofill | iOS/Android autofill provider fills login form |
| US-04 | Generate a strong password | < 100ms, all options respected |
| US-05 | Sync to mobile | Enable sync → push from desktop → pull on mobile → same vault |
| US-06 | Handle sync conflict | Prompted to choose local vs server; no silent data loss |
| US-07 | See breach status | Health dashboard shows HIBP result per entry |
| US-08 | Customise theme | Live preview in theme editor, persists across sessions |
| US-09 | Store TOTP | Add secret → live 6-digit code with countdown |
| US-10 | Import from old manager | Bitwarden/1Password/LastPass import — all entries appear |

---

## 8. Out of Scope (v2.0)

- Firefox, Edge, or Safari extensions
- Multi-user or team features
- Passkey / WebAuthn management
- Credit card / identity document storage
- Mobile Safari extension

---

## 9. Milestones & Phasing

| Phase | Scope | Apps |
|---|---|---|
| Phase 1 | Core vault engine — encryption, CRUD, local storage | Desktop (Rust/Tauri) ✅ |
| Phase 2 | Desktop UI — main app, search, themes, generator | Desktop |
| Phase 3 | Convex sync — schema, push/pull, conflict handling | Desktop + Convex |
| Phase 4 | Mobile app — vault UI, biometrics, TOTP, sync | Mobile |
| Phase 5 | Chrome extension | Desktop |
| Phase 6 | Mobile autofill (iOS provider + Android service) | Mobile |
| Phase 7 | Security features — health dashboard, HIBP, audit log | Desktop + Mobile |
| Phase 8 | Polish — import/export, theme editor, a11y, animations | Desktop + Mobile |

---

*— End of KrazzyVault PRD v2.0 —*
