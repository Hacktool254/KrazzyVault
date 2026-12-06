# Tech Stack — KrazzyVault v2.0

## Overview

KrazzyVault is a monorepo with three app targets (desktop, mobile, Convex backend) and one shared package. All TypeScript where possible; Rust for the Tauri backend.

---

## Monorepo Structure

```
KrazzyVault/
├── apps/
│   ├── desktop/           # @krazzyvault/desktop — Tauri v2 desktop app
│   └── mobile/            # @krazzyvault/mobile  — Expo / React Native app
├── convex/                # @krazzyvault/convex  — Convex functions + schema
├── packages/
│   └── core/              # @krazzyvault/core    — shared types and Zod schemas
└── extension/             # Chrome extension (no package.json needed)
```

**Package manager:** pnpm workspaces

---

## apps/desktop — Tauri Desktop App

| Layer | Technology | Notes |
|---|---|---|
| Desktop shell | Tauri v2 | Rust backend, minimal attack surface |
| Frontend framework | React 18 + TypeScript | |
| Build tool | Vite 7 | |
| Styling | Tailwind CSS v4 | |
| UI components | Radix UI | Accessible primitives |
| State management | Zustand 5 | |
| Server state / sync | TanStack Query v5 | |
| Cloud sync client | Convex React SDK | |
| Animations | Framer Motion 12 | |
| Search | fuse.js | |
| TOTP | otpauth | |
| Color picker | react-colorful | |
| Shared types | @krazzyvault/core | |

### Rust (src-tauri)

| Crate | Purpose |
|---|---|
| tauri 2 | Desktop shell + IPC |
| sqlx + sqlcipher | Encrypted SQLite local vault |
| aes-gcm | AES-256-GCM encryption |
| argon2 | Argon2id key derivation |
| zeroize | Zero secrets from memory on lock |
| totp-rs | TOTP code generation |
| keyring | OS keychain (biometric helper) |
| interprocess | Named pipe for Chrome extension |
| reqwest | HIBP k-anonymity check |
| rand | Secure random |
| uuid | Entry IDs |
| chrono | Timestamps |
| thiserror / tracing | Error handling + logging |

---

## apps/mobile — Expo / React Native App

| Layer | Technology | Notes |
|---|---|---|
| Framework | Expo SDK 53 | |
| Navigation | expo-router (file-based) | |
| Language | TypeScript | |
| State management | Zustand 5 | |
| Cloud sync client | Convex React SDK | |
| Secure storage | expo-secure-store | Encrypted key-value on device |
| Biometrics | expo-local-authentication | Face ID / Touch ID / Fingerprint |
| Clipboard | expo-clipboard | |
| Animations | react-native-reanimated 3 | |
| Gestures | react-native-gesture-handler | |
| Search | fuse.js | |
| TOTP | otpauth | |
| Shared types | @krazzyvault/core | |

### Mobile Autofill
- **iOS:** AutoFill Credential Provider extension (Swift / SwiftUI)
- **Android:** AutofillService + Accessibility Service

---

## convex/ — Backend

| Layer | Technology | Notes |
|---|---|---|
| Backend | Convex | Serverless, real-time, TypeScript functions |
| Auth | Convex Auth (or Clerk) | JWT-based, user identity on every mutation |
| Database | Convex built-in | Tables: vaultSync, auditLog |
| Security | Client-side encryption only | Convex stores encrypted blobs — never plaintext |

### Key Design Decisions
- Vault push uses **optimistic version check** — clients send `expectedVersion` matching the server; mismatch returns a conflict signal
- All mutations require authentication; no anonymous access
- Audit log stores event types only — no credential data

---

## packages/core — Shared Types

| Item | Technology |
|---|---|
| Language | TypeScript |
| Validation | Zod v4 |
| Exports | VaultEntry, Folder, Vault, PasswordHealth, SyncPushResult |

Used by both `apps/desktop` and `apps/mobile` to ensure consistent vault schema across platforms.

---

## extension/ — Chrome Extension

| Layer | Technology |
|---|---|
| Communication | Chrome Native Messaging API |
| Desktop bridge | Named pipe (interprocess crate in Rust) |
| Autofill injection | Content script — DOM form detection + fill |
| UI | Vanilla JS or minimal React bundle |

The extension has no cloud access — all communication goes through the desktop app's Rust backend.

---

## CI / CD

| Platform | Purpose |
|---|---|
| GitHub Actions | Lint, typecheck, unit tests on PR |
| EAS Build | Expo mobile builds (Android APK / iOS IPA) |
| Tauri bundler | Desktop installers (.msi, .dmg, .deb / .AppImage) |

---

## Environment Variables

| App | Variable | Purpose |
|---|---|---|
| desktop | `VITE_CONVEX_URL` | Convex deployment URL |
| mobile | `EXPO_PUBLIC_CONVEX_URL` | Convex deployment URL |

---

## Key Design Principles

1. **Local-first** — the vault works fully offline; cloud sync is additive
2. **Zero-knowledge sync** — Convex never holds plaintext; encryption is always client-side
3. **Shared schema** — `@krazzyvault/core` types are the single source of truth for vault structure
4. **Monorepo** — all apps ship from one repo; shared logic lives in `packages/`
5. **Separation of concerns** — crypto in Rust (desktop) / expo-secure-store (mobile); UI in React/React Native
