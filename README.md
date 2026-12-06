# KrazzyVault

A cross-platform personal password manager with optional zero-knowledge cloud sync. Runs natively on Windows, macOS, Linux, iOS, and Android. All credentials are encrypted locally on your device — cloud sync is end-to-end encrypted via Convex before upload.

---

## Features

- [x] **Encrypted local vault** — AES-256-GCM, master password never stored
- [x] **Cross-platform** — desktop (Tauri) + mobile (Expo / React Native)
- [x] **Zero-knowledge cloud sync** — Convex backend stores only ciphertext
- [x] **TOTP / 2FA** — built-in authenticator, no separate app needed
- [x] **Password generator** — length, charset, passphrase modes
- [x] **Chrome extension** — site detection, autofill, save-on-submit
- [x] **Mobile autofill** — iOS AutoFill Provider + Android AutofillService
- [x] **Vault health dashboard** — weak, reused, breached password detection (HIBP)
- [x] **Custom themes** — 5 built-in + full theme editor
- [x] **Import / Export** — Bitwarden, 1Password, LastPass, CSV
- [x] **Automatic backups** — scheduled encrypted backup to local folder
- [x] **Fuzzy search** — instant results via fuse.js

---

## Monorepo Structure

```
KrazzyVault/
├── apps/
│   ├── desktop/           # Tauri v2 — React + Rust desktop app
│   └── mobile/            # Expo SDK 53 — iOS + Android app
├── convex/                # Convex backend — sync schema, push/pull, audit log
├── packages/
│   └── core/              # Shared TypeScript types and Zod schemas
├── extension/             # Chrome extension
├── package.json           # pnpm workspace root
└── pnpm-workspace.yaml
```

---

## Tech Stack

| App | Key Technologies |
|---|---|
| Desktop | Tauri v2, React 18, TypeScript, Vite, Tailwind CSS, Radix UI, Framer Motion, Zustand |
| Desktop (Rust) | sqlx + SQLCipher, aes-gcm, argon2, zeroize, totp-rs, keyring |
| Mobile | Expo 53, React Native, expo-router, expo-secure-store, expo-local-authentication |
| Cloud sync | Convex (serverless, TypeScript, built-in DB) |
| Shared | @krazzyvault/core (Zod schemas, shared types) |

---

## Prerequisites

### Desktop
- **Node.js** 18+ and **pnpm**
- **Rust** (latest stable) — install via [rustup](https://rustup.rs/)
- **Tauri prerequisites** — see [Tauri docs](https://tauri.app/start/prerequisites/)

### Mobile
- **Node.js** 18+ and **pnpm**
- **Expo CLI** — `npm i -g expo-cli`
- For iOS builds: macOS + Xcode
- For Android builds: Android Studio

### Convex
- A Convex account — [convex.dev](https://convex.dev)

---

## Getting Started

### 1. Install dependencies (all workspaces)

```bash
pnpm install
```

### 2. Set up Convex

```bash
cd convex
npx convex dev
```

Copy your deployment URL into:
- `apps/desktop/.env` → `VITE_CONVEX_URL=...`
- `apps/mobile/.env` → `EXPO_PUBLIC_CONVEX_URL=...`

### 3. Run the desktop app

```bash
pnpm dev:desktop
```

### 4. Run the mobile app

```bash
pnpm dev:mobile
# Then press i (iOS Simulator) or a (Android Emulator)
```

---

## Build

### Desktop (production installers)

```bash
pnpm build:desktop
# Outputs: apps/desktop/src-tauri/target/release/bundle/
```

### Mobile

```bash
pnpm build:mobile:android   # EAS or local Expo build
pnpm build:mobile:ios
```

---

## Security Model

| Concern | Solution |
|---|---|
| Local vault | AES-256-GCM, key derived with Argon2id from master password |
| Master password | Never stored — used only in memory during active session |
| Memory cleanup | Secrets zeroed on vault lock (Rust `zeroize`) |
| Cloud sync | Entire vault re-encrypted client-side before every push to Convex |
| Convex | Stores only ciphertext + nonce — cannot decrypt vault contents |
| Network | Zero network access for core operations; sync and HIBP check are opt-in |

---

## Chrome Extension Setup

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** → select `extension/`
4. The KrazzyVault icon will appear in the toolbar

The extension communicates with the desktop app only — no direct cloud access.

---

## Platform Support

| Platform | Status |
|---|---|
| Windows 10/11 | Supported |
| macOS 13+ | Supported |
| Ubuntu 22+ | Supported |
| iOS 16+ | Supported |
| Android 10+ | Supported |
