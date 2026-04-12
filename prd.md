# Product Requirements Document (PRD)
# KrazzyVault — Product Requirements Document
**Personal Intelligent Password Manager**
`v1.0 · Draft — Ready for Development`

| Field | Value |
|---|---|
| Project Name | KrazzyVault — Personal Intelligent Password Manager |
| Version | 1.0 — Initial Release |
| Target Platform | Windows 10/11, macOS 13+, Linux (Ubuntu 22+) |
| Document Owner | Product Team |
| Status | Draft — Ready for Development |

---

## 1. Executive Summary

KrazzyVault is a fully local, elegantly designed personal password manager built as a desktop PC application. It is engineered to function like a premium commercial password manager — but owned, controlled, and customised entirely by you. KrazzyVault stores all credentials locally with military-grade encryption, integrates with the Chrome browser for seamless autofill and password generation, and provides an immersive, futuristic UI that can be personalised to your taste.

The product solves three core problems:

- Dependency on cloud-based password managers with privacy trade-offs
- Fragmented credential management across browsers and apps
- Lack of personalisation and aesthetic control in existing tools

---

## 2. Goals & Success Metrics

### 2.1 Primary Goals

- **Provide a secure, zero-cloud personal vault** for all passwords and credentials
- **Enable frictionless Chrome browser integration** — site detection, autofill, password generation
- **Deliver a visually stunning, futuristic, and fully customisable UI/UX**
- **Keep everything local-first** — no telemetry, no sync servers, no third-party dependencies

### 2.2 Success Metrics

| Metric | Target | Measurement Method |
|---|---|---|
| Vault unlock time | < 1 second | Benchmark test on mid-range PC |
| Autofill trigger accuracy | > 98% correct site match | Manual QA across 100 sites |
| Password generation speed | < 100ms | Benchmark test |
| Vault file encryption strength | AES-256-GCM | Code audit |
| UI theme load time | < 200ms | Profiling tool |
| Crash-free sessions | > 99.9% | Error reporting |

---

## 3. Target User

KrazzyVault is built for a single primary user: you. The application is designed as a personal tool rather than a multi-user product. The design principles reflect a technically literate individual who:

- Values privacy and local data ownership above all
- Wants a polished, aesthetically elevated tool — not a plain utility
- Uses Chrome as primary browser on a Windows/macOS/Linux desktop
- Manages 50–500+ credentials across personal, work, and service accounts
- Wants full control over password policies, themes, and UI behaviour

---

## 4. Core Features & Requirements

### 4.1 Vault & Encryption

The password vault is the core of KrazzyVault. All data must be encrypted at rest using AES-256-GCM with a key derived from the master password via Argon2id (memory-hard KDF).

**Functional Requirements**

- **FR-01:** User must set a master password on first launch. This is the only key to the vault.
- **FR-02:** Vault file must be stored locally in an encrypted binary format.
- **FR-03:** If master password is entered incorrectly 5 times, vault must lock for a configurable timeout.
- **FR-04:** Support optional biometric unlock (Windows Hello / macOS Touch ID) as secondary method.
- **FR-05:** Vault must auto-lock after a configurable idle period (default: 5 minutes).
- **FR-06:** Full vault export to encrypted JSON or CSV (plaintext, with warning).
- **FR-07:** Full vault import from CSV, Bitwarden JSON, 1Password, or LastPass export formats.
- **FR-08:** Vault backup — scheduled automatic encrypted backup to a user-defined local folder.

---

### 4.2 Credential Management

**Functional Requirements**

- **FR-09:** Create, read, update, and delete credential entries.
- **FR-10:** Each entry stores: site name, URL(s), username, password, notes, tags, custom fields, favicon, creation/modified date.
- **FR-11:** Support multiple URLs per entry (e.g., staging and production versions of a site).
- **FR-12:** Custom fields — text, hidden text (treated as password), date, URL types.
- **FR-13:** Entry history — retain up to 10 previous passwords per entry.
- **FR-14:** Folders / categories with nested support (max 3 levels).
- **FR-15:** Tags with colour coding and multi-tag filtering.
- **FR-16:** Starred / favourite entries with dedicated quick-access view.
- **FR-17:** Secure notes — entries with no username/password, only encrypted rich text.
- **FR-18:** TOTP / 2FA code storage and live generation (RFC 6238 compliant).

---

### 4.3 Password Generator

**Functional Requirements**

- **FR-19:** Standalone password generator accessible from main UI and Chrome extension.
- **FR-20:** Generator options: length (8–128), uppercase, lowercase, digits, symbols, exclude ambiguous characters, custom character sets.
- **FR-21:** Passphrase generator — word-based, configurable word count (3–8), separator, capitalisation.
- **FR-22:** Password strength meter with real-time entropy calculation and visual indicator.
- **FR-23:** Generated password history (last 20) — copy or save to vault from history.
- **FR-24:** One-click copy with configurable auto-clear clipboard after X seconds.

---

### 4.4 Chrome Browser Extension

The Chrome extension is the primary bridge between KrazzyVault and the web. It communicates with the desktop app via a local native messaging host (no cloud relay).

**Functional Requirements**

- **FR-25:** Chrome extension communicates with desktop app via Chrome Native Messaging API over a local socket.
- **FR-26:** Site detection — extension reads the active tab's URL/domain and queries the vault for matching entries.
- **FR-27:** Autofill — inject username and password into detected form fields automatically or on user prompt.
- **FR-28:** Autofill must handle: standard login forms, email-first flows (separate steps), custom form attribute names.
- **FR-29:** Password generation directly in the extension popup with all generator options.
- **FR-30:** Save new credentials — when a new login form is submitted, prompt to save to vault.
- **FR-31:** Update credentials — detect if submitted credentials differ from stored, prompt to update.
- **FR-32:** Extension icon badge shows count of matching entries for current site.
- **FR-33:** Extension must work only when the desktop vault is unlocked — display locked state and prompt to unlock.
- **FR-34:** Extension popup shows entry list for current site, with copy username/password buttons.

---

### 4.5 Search & Discovery

- **FR-35:** Global search across all fields — name, URL, username, notes, tags.
- **FR-36:** Search results ranked by relevance and access frequency.
- **FR-37:** Keyboard shortcut to open vault and focus search (global hotkey, configurable).
- **FR-38:** Fuzzy search — typo-tolerant matching.

---

### 4.6 Security & Audit

- **FR-39:** Password health dashboard — detect weak, reused, and old passwords.
- **FR-40:** Breach detection — check passwords against Have I Been Pwned via k-anonymity API (no full password transmitted).
- **FR-41:** Security score per entry and overall vault score.
- **FR-42:** Audit log — local encrypted log of vault access events (unlock, view, copy, edit).

---

### 4.7 UI Customisation

This is a defining differentiator of KrazzyVault. The UI must be deeply customisable.

- **FR-43:** Built-in theme library — minimum 5 themes: Midnight Neon, Arctic, Obsidian, Sunset Gradient, Classic Dark.
- **FR-44:** Full custom theme editor — primary colour, accent colour, background, text, glass effect intensity, blur level.
- **FR-45:** Custom background — solid colour, gradient, or image (user-supplied).
- **FR-46:** Font selection — minimum 3 built-in font families; ability to load system fonts.
- **FR-47:** Compact / Comfortable / Spacious layout density modes.
- **FR-48:** Sidebar position — left or right.
- **FR-49:** Custom application name and window title.
- **FR-50:** Animations — enable/disable, speed control (0.5x to 2x).

---

## 5. Non-Functional Requirements

### 5.1 Security

- **NFR-01:** Master password is never stored anywhere — only its derived key hash is held in memory during an active session.
- **NFR-02:** Vault file must be unreadable without the master password — verified by independent security review.
- **NFR-03:** No network traffic except for HIBP breach check (opt-in) and optional update check.
- **NFR-04:** Memory is zeroed after vault lock — sensitive strings cleared from RAM.
- **NFR-05:** Application code must be signed for distribution.

### 5.2 Performance

- **NFR-06:** App launch to usable state: < 3 seconds on a mid-range machine (i5/Ryzen 5, 8GB RAM, SSD).
- **NFR-07:** Search results: < 100ms for vaults up to 1,000 entries.
- **NFR-08:** UI frame rate: consistent 60fps during animations.
- **NFR-09:** Vault file write: < 500ms including encryption.

### 5.3 Reliability

- **NFR-10:** Vault file must never be corrupted on unexpected shutdown — use atomic write with temp file + rename.
- **NFR-11:** Auto-backup before any destructive operation (delete entry, import, vault restructure).

### 5.4 Accessibility

- **NFR-12:** Full keyboard navigation throughout the app.
- **NFR-13:** Minimum WCAG AA contrast ratios on default theme.
- **NFR-14:** Screen reader compatibility for core vault operations.

---

## 6. User Stories — Key Flows

| ID | As a user, I want to... | Acceptance Criteria |
|---|---|---|
| US-01 | Unlock my vault quickly | Biometric or password unlock < 1s; vault ready to use |
| US-02 | Have Chrome autofill my login | Extension detects site, fills fields, submits — no manual steps |
| US-03 | Generate a strong password | Generator produces password meeting my rules in < 100ms |
| US-04 | Save a new login from Chrome | Extension prompts on form submit; entry appears in vault |
| US-05 | Find an entry fast | Type in search box; results appear instantly; press Enter to copy |
| US-06 | Know if my password was breached | Health dashboard shows breach status with HIBP check |
| US-07 | Change how the app looks | Open theme editor, pick colours, see live preview, save |
| US-08 | Back up my vault | Vault auto-backs up daily to my chosen folder, encrypted |
| US-09 | Store a 2FA code | Add TOTP secret to entry; see live 6-digit code with timer |
| US-10 | Import from my old manager | Import Bitwarden/1Password/LastPass export — all entries appear |

---

## 7. Out of Scope (v1.0)

- Cloud sync or cross-device sync
- Mobile application (iOS / Android)
- Firefox, Edge, or Safari extensions
- Multi-user or team features
- Self-hosted sync server
- Credit card / identity document storage
- Passkey / WebAuthn management

---

## 8. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Master password lost — vault unrecoverable | Medium | High | Warn prominently; encourage emergency kit printout |
| Chrome extension blocked by site CSP | Medium | Medium | Fallback: open extension popup for manual copy |
| Vault file corruption on crash | Low | High | Atomic writes; auto-backup before writes |
| Native messaging breaks on Chrome update | Low | High | Version lock native messaging schema; CI tests on Chrome beta |
| Argon2id too slow on low-end hardware | Low | Medium | Tune memory/iteration params; provide user-adjustable setting |

---

## 9. Milestones & Phasing

| Phase | Scope | Target Duration |
|---|---|---|
| Phase 1 — Core Vault | Vault engine, encryption, CRUD, master password, local storage | 3 weeks |
| Phase 2 — Desktop UI | Main app UI, search, themes, generator, settings | 4 weeks |
| Phase 3 — Chrome Extension | Native messaging, site detection, autofill, save/update prompts | 3 weeks |
| Phase 4 — Security Features | Health dashboard, HIBP check, audit log, TOTP, biometrics | 2 weeks |
| Phase 5 — Polish | Import/export, animations, theme editor, a11y, edge cases, testing | 2 weeks |

---

*— End of KrazzyVault PRD v1.0 —*