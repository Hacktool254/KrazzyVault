# KrazzyVault

A fully local, zero-cloud personal password manager built as a cross-platform desktop application. KrazzyVault keeps all credentials encrypted on your machine — no sync servers, no telemetry, no third-party dependencies — with a visually immersive UI and seamless browser integration.

---

## Features

- **Encrypted local vault** — all credentials stored with AES-256-GCM encryption, master password never persisted
- **TOTP / 2FA** — built-in authenticator using `otpauth`, no need for a separate app
- **Password generator** — configurable length, character sets, pronounceable mode
- **Chrome extension** — site detection, one-click autofill, password generation in-browser
- **Vault health dashboard** — identifies weak, reused, and breached passwords
- **Custom themes** — personalise the UI with colour themes
- **Import / Export** — import from CSV or common password manager formats
- **Automatic backups** — scheduled encrypted backup to a local directory
- **Fuzzy search** — instant vault search powered by `fuse.js`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Tauri v2 (Rust backend) |
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS |
| UI components | Radix UI |
| State management | TanStack Query v5 |
| TOTP | `otpauth` |
| Search | `fuse.js` |
| Animations | Framer Motion |

---

## Architecture

```
KrazzyVault/
├── krazzyvault/
│   ├── src/             # React frontend
│   ├── src-tauri/       # Rust backend (encryption, file I/O, system integration)
│   └── public/          # Static assets
├── prd.md               # Product requirements document
├── design.md            # Design system
└── techstack.md         # Tech stack decisions
```

The Tauri architecture keeps all cryptographic operations and file access inside the Rust backend. The React frontend communicates via Tauri's IPC bridge — no Node.js process, minimal attack surface.

---

## Platform Support

| Platform | Status |
|---|---|
| Windows 10/11 | Supported |
| macOS 13+ | Supported |
| Ubuntu 22+ | Supported |

---

## Prerequisites

- **Node.js** 18+ and **pnpm**
- **Rust** (latest stable) — install via [rustup](https://rustup.rs/)
- **Tauri prerequisites** — see [Tauri prerequisites guide](https://tauri.app/start/prerequisites/)

---

## Getting Started

### Install dependencies

```bash
pnpm install
```

### Development

```bash
pnpm tauri dev
```

### Production build

```bash
pnpm tauri build
```

Outputs a platform-native installer in `src-tauri/target/release/bundle/`.

---

## Chrome Extension Setup

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `extension/` directory
4. The KrazzyVault icon will appear in the toolbar

---

## Security Model

- Master password is never stored — it is used to derive the vault encryption key at runtime
- Vault file is encrypted with **AES-256-GCM** with a unique nonce per write
- All cryptographic operations run in the Rust backend, isolated from the renderer
- Zero network access required for core vault operations
