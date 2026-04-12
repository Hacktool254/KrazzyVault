# KrazzyVault — Agent Prompts
> Copy-paste each prompt to your agent at the start of each phase.
> Complete all tasks in a phase and verify before moving to the next.

---

## How to Use This File

1. Feed your agent the three reference documents (`prd.md`, `design.md`, `techstack.md`) and the `devrules.md` at the start of every session.
2. Use the prompt for the current phase. Each prompt is self-contained and references the build plan task numbers.
3. After the agent completes a phase, manually verify the acceptance criteria before proceeding.
4. Mark tasks `[x]` in `devrules.md` as they are completed.

---

## PHASE 0 — Project Scaffolding & Environment Setup

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: devrules.md, prd.md, design.md, techstack.md.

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
```

---

## PHASE 1 — Vault Engine (Rust Backend Core)

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 1: Vault Engine (Rust Backend Core).
Complete tasks 1.1 through 1.20 in order. There is NO UI work in this phase.

CRITICAL SECURITY RULES — NEVER VIOLATE:
- The master password is NEVER stored anywhere — not in memory, not on disk, not in logs.
- Only the Argon2id-derived 256-bit key is held in memory, inside a Mutex<Option<...>> and zeroized on lock.
- Every AES-256-GCM encryption call generates a fresh OsRng 96-bit nonce, prepended to the ciphertext.
- Atomic vault writes only: temp file → fsync → rename. Never write directly over the live vault file.
- Every struct holding a secret (key, plaintext password, TOTP secret) must derive Zeroize and be zeroed on drop.
- HIBP breach check is opt-in only and uses k-anonymity: only the first 5 chars of the SHA1 hash are sent.
- All Tauri commands must be registered in main.rs and typed in ipc/types.rs.

TASKS:
1.1 - Create the module structure under src-tauri/src/vault/: mod.rs, db.rs, encryption.rs, entries.rs, generator.rs, health.rs, totp.rs, audit.rs, export.rs. Also create src-tauri/src/ipc/mod.rs, types.rs, commands.rs and src-tauri/src/native_host/ (empty for now).

1.2 - encryption.rs: Implement derive_key(password: &str, salt: &[u8]) -> Result<[u8; 32]> using the argon2 crate with Argon2id variant, memory=65536 (64MB), iterations=3, parallelism=4. The salt must be stored in the vault file header. Generate a new random salt with OsRng on first vault creation.

1.3 - encryption.rs: Implement encrypt(key: &[u8; 32], plaintext: &[u8]) -> Result<Vec<u8>> and decrypt(key: &[u8; 32], ciphertext: &[u8]) -> Result<Vec<u8>> using AES-256-GCM. Each encrypt call generates a fresh 96-bit nonce with OsRng. Output format: [nonce (12 bytes) || ciphertext]. decrypt reads the nonce from the first 12 bytes.

1.4 - db.rs: Implement open_vault(path: &Path, key: &[u8; 32]) -> Result<SqlitePool> using sqlx with SQLCipher. The derived key is passed as the SQLCipher encryption key (PRAGMA key). Store the active pool in a Tauri-managed state: Mutex<Option<SqlitePool>>.

1.5 - db.rs: Write SQLite migrations (using sqlx migrate! macro or embedded SQL) for the full schema from TechStack §3.2: tables entries, password_history, totp_secrets, custom_fields, folders, tags, entry_tags, audit_log, settings. Include all columns exactly as specified in the schema table.

1.6 - db.rs: Implement atomic_write(path: &Path, data: &[u8]) -> Result<()>: write to a .tmp file in the same directory, call sync_all(), then fs::rename() over the target path.

1.7 - entries.rs: Implement all five CRUD functions:
  - create_entry(pool, key, entry: NewEntry) -> Result<Uuid>: encrypts password + notes, inserts to entries table, logs to audit_log.
  - get_entries(pool) -> Result<Vec<EntryMeta>>: returns all entries with metadata only (no passwords decrypted).
  - get_entry_detail(pool, key, id: Uuid) -> Result<EntryDetail>: decrypts password, notes, custom fields for one entry. Logs "view" event.
  - update_entry(pool, key, update: UpdateEntry) -> Result<()>: saves current password to password_history before updating. Logs "edit" event.
  - delete_entry(pool, id: Uuid) -> Result<()>: sets deleted_at timestamp (soft delete). Logs "delete" event.

1.8 - generator.rs: Implement generate_password(opts: PasswordOptions) -> String using OsRng. Options struct must support: length (8–128), include_uppercase, include_lowercase, include_digits, include_symbols, exclude_ambiguous (removes 0, O, l, 1, I), custom_chars: Option<String>. If custom_chars is provided, use only those characters. Reject calls where no character set is selected.

1.9 - generator.rs: Implement generate_passphrase(opts: PassphraseOptions) -> String. Embed a wordlist of at least 2048 words compiled into the binary with include_str!. Options: word_count (3–8), separator: String, capitalise: bool.

1.10 - totp.rs: Implement generate_totp(secret: &str, algorithm: &str, digits: u32, period: u64) -> Result<TotpResult> using the totp-rs crate. TotpResult contains: code: String, seconds_remaining: u64. Algorithm must support SHA1, SHA256, SHA512.

1.11 - audit.rs: Implement log_event(pool, key, event_type: &str, entry_id: Option<Uuid>, details: &str) -> Result<()>. Encrypts the details field with AES-256-GCM before writing. Stores event_type, entry_id, timestamp, and encrypted details in audit_log.

1.12 - health.rs: Implement analyse_vault(pool, key) -> Result<VaultHealth>. VaultHealth contains: overall_score: u8, weak_entry_ids: Vec<Uuid>, reused_entry_ids: Vec<Uuid>, old_entry_ids: Vec<Uuid>, breached_entry_ids: Vec<Uuid>. Weak = entropy < 50 bits. Reused = password appears in more than one entry. Old = password not changed in > 90 days.

1.13 - health.rs: Implement check_hibp(password: &str) -> Result<bool> using reqwest. SHA1-hash the password, take the first 5 hex chars as prefix, send GET to https://api.pwnedpasswords.com/range/{prefix}, check if the remaining suffix appears in the response. Return true if found (breached). This function must only be called when the user explicitly triggers a breach check.

1.14 - export.rs: Implement export_json(pool, key, export_password: &str) -> Result<Vec<u8>>: serialise all entries to JSON, then encrypt the JSON bytes with a key derived from export_password via Argon2id. Implement import_bitwarden(pool, key, json: &str) -> Result<ImportSummary>, import_1password(pool, key, csv: &str) -> Result<ImportSummary>, import_lastpass(pool, key, csv: &str) -> Result<ImportSummary>. Each import function must call auto-backup before writing.

1.15 - ipc/types.rs: Define serde Serialize/Deserialize structs for all command inputs and outputs: NewEntryRequest, UpdateEntryRequest, EntryMeta, EntryDetail, PasswordOptions, PassphraseOptions, TotpResult, VaultHealth, ImportSummary, ExportRequest.

1.16 - ipc/commands.rs: Implement all Tauri commands as #[tauri::command] async functions: unlock_vault, lock_vault, get_entries, get_entry_detail, create_entry, update_entry, delete_entry, generate_password, generate_passphrase, generate_totp, check_breach, export_vault, import_vault, get_audit_log, get_vault_health, get_setting, set_setting. Register all of them in main.rs via tauri::Builder::invoke_handler(tauri::generate_handler![...]).

1.17 - Write Rust unit tests in encryption.rs: test encrypt→decrypt roundtrip succeeds; test that decrypting with a wrong key returns an error; test that two encryptions of the same plaintext produce different ciphertexts (different nonces).

1.18 - Write Rust unit tests in generator.rs: test that generated password length matches requested length; test that uppercase-only charset produces only uppercase; test that exclude_ambiguous removes 0/O/l/1/I; test that entropy of 100-sample outputs is adequate (no obvious repetition).

1.19 - Write Rust unit tests in health.rs: test weak detection (known low-entropy string flagged); test reuse detection (same password in two entries flagged); test age detection (entry with updated_at > 90 days ago flagged).

1.20 - Run: cargo test and cargo nextest run. All tests must pass with zero failures. Run cargo clippy --all-targets -- -D warnings and fix all warnings. Show final output.

ACCEPTANCE CRITERIA:
- cargo nextest run shows all tests passing.
- cargo clippy --all-targets -- -D warnings shows zero warnings.
- The vault can be created, unlocked, and locked via direct Rust function calls in tests.
- Encryption roundtrip test passes. Wrong-key rejection test passes.
- All 16 Tauri commands are registered and will respond to invoke() calls from the frontend.
```

---

## PHASE 2 — Desktop UI Foundation

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 2: Desktop UI Foundation.
Complete tasks 2.1 through 2.18 in order. The Rust backend from Phase 1 is complete.

DESIGN RULES — FOLLOW EXACTLY:
- All colours must use the --kv-* CSS custom properties. No hardcoded hex values in components.
- All spacing must be multiples of 4px using the --kv-space-* tokens. No arbitrary pixel values.
- The design style is Glassmorphic Futurism: dark base, semi-transparent panels, backdrop blur, neon cyan accents.
- Use Framer Motion for ALL transitions and animations. No CSS transitions on layout elements.
- Use Lucide React for all icons — line style only.
- Use Radix UI primitives for all interactive overlays (modals, dropdowns, tooltips).
- TypeScript strict mode is on. Every component must be fully typed. No `any`.
- All Tauri command calls must go through the typed wrappers in src/lib/tauri-commands.ts.

TASKS:
2.1 - In src/index.css, define all CSS custom properties under :root. This must include: all 11 colours from DesignDoc §2.2 as --kv-color-* vars, spacing scale --kv-space-1 (4px) through --kv-space-16 (64px), typography scale --kv-text-xs through --kv-text-5xl, border radius tokens, and glass/blur tokens (--kv-blur-sm: 8px, --kv-blur-md: 16px, --kv-blur-lg: 24px, --kv-glass-opacity: 0.12, --kv-glow-intensity: 1). Also define --kv-anim-speed: 1 for animation multiplier.

2.2 - Import Inter (variable weight) and JetBrains Mono from Google Fonts in index.html or via @import in index.css. Set Inter as --kv-font-primary and JetBrains Mono as --kv-font-mono. Apply font-family: var(--kv-font-primary) to the html element.

2.3 - Build src/pages/LockScreen.tsx: Full-screen layout using --kv-color-bg. Centred glassmorphic card (blur: var(--kv-blur-lg), bg: rgba surface colour at var(--kv-glass-opacity), 1px border with --kv-color-border, subtle neon glow). Contents: KrazzyVault logo/wordmark in --kv-color-accent, "Enter master password" label, password input with show/hide toggle, biometric button (greyed out / placeholder for now). Failed attempt counter appears after 3rd wrong attempt. Lockout countdown timer appears after 5th. Animated background: use CSS or Framer Motion for a slow-moving gradient or particle effect behind the card.

2.4 - Build src/layouts/AppLayout.tsx: Three-zone layout using CSS Grid or Flexbox — NavRail (fixed width) + EntryListPanel (resizable) + DetailPane (flex). The list panel must be drag-resizable between 260px and 480px using a drag handle. Min window enforced at 900×600px.

2.5 - Build src/components/shared/NavRail.tsx: Renders the navigation rail. Collapsed state: 64px wide, icons only. Expanded state: 220px wide, icons + labels. Toggle button at bottom. Nav items: All Items, Favourites, By Category, Tags, Generator, Health, Audit Log, Settings. Active item: 4px left border in --kv-color-accent + lighter background. Lock button at bottom of rail with Lucide Lock icon. Clicking lock calls lock_vault() command and routes to LockScreen.

2.6 - Create the three Zustand stores:
  - src/stores/vault.store.ts: state = { entries: EntryMeta[], selectedId: string | null, searchQuery: string }. Actions: setEntries, setSelected, setSearchQuery, clearVault.
  - src/stores/session.store.ts: state = { isLocked: boolean, lastActivity: number, lockTimeoutMs: number }. Actions: setLocked, updateActivity, setLockTimeout. Include an effect that polls lastActivity and auto-locks when idle.
  - src/stores/theme.store.ts: state = { activeTheme: string, customValues: ThemeValues }. Actions: setTheme, updateCustomValue, applyThemeToDOM (injects CSS vars to :root).

2.7 - Create src/lib/tauri-commands.ts: Export a fully typed async function for every Tauri command from Phase 1. Each function wraps invoke() with the correct request type and return type. Example: export const unlockVault = (password: string): Promise<void> => invoke('unlock_vault', { password }). All 16 commands must have wrappers.

2.8 - Wire up vault unlock flow in App.tsx or a root router: if session.isLocked → render LockScreen. LockScreen form submit calls unlockVault(password). On success: call getEntries() → store in vault.store → setLocked(false) → transition to AppLayout using Framer Motion AnimatePresence (fade: opacity 0→1, duration 300ms).

2.9 - Idle auto-lock in session.store.ts: every user interaction (mouse move, keydown) calls updateActivity(). A setInterval checks if (Date.now() - lastActivity > lockTimeoutMs). If true: call lockVault() command, clearVault() store action, setLocked(true). Default timeout: 5 minutes.

2.10 - Global keyboard shortcuts in src/hooks/useKeyboard.ts: register document-level keydown listeners. Ctrl+L → lock vault. Ctrl+K → focus search input (dispatch custom event). Ctrl+N → open new entry modal. Ctrl+G → navigate to Generator. Escape → close active modal or deselect entry. Arrow Up/Down → navigate entry list. Enter on selected entry → open detail pane. All shortcuts must be configurable (read from a shortcuts config object, not hardcoded).

2.11 - Build src/components/vault/EntryCard.tsx: Fixed height 64px. Left: favicon img (32px, rounded) with fallback letter-avatar (first letter of entry name, coloured bg based on name hash). Centre: entry name (bold, --kv-text-sm) + username or domain (muted, --kv-text-xs). Right: copy-password icon button, conditional 2FA badge (Lucide Shield icon in accent colour), favourite star toggle. Hover: translateY(-2px) + box-shadow glow. Selected: 4px left border in --kv-color-accent. All states animated with Framer Motion.

2.12 - Build src/components/vault/EntryList.tsx: Search bar at top (Lucide Search icon, debounced 150ms, updates vault.store searchQuery). Fuse.js fuzzy search runs on entries array filtered by searchQuery. Sort controls: by name / date modified / last used. Virtualised list using a simple windowing approach (or @tanstack/react-virtual if available). FAB in bottom-right: Lucide Plus icon in --kv-color-accent, opens new entry modal on click.

2.13 - Build src/components/vault/DetailPane.tsx: Renders when selectedId is set. Header section: favicon (48px), entry name (large), URL chips (clickable, open in browser via Tauri shell), edit button (Lucide Pencil), delete button (Lucide Trash2, requires confirmation), favourite toggle. Credentials section: username row (label + value + copy button); password row (label + masked value + reveal button + copy button + history button + strength bar). TOTP section: renders if entry has totp_secret — shows placeholder "TOTP: [load in Phase 5]" for now. Notes section: pre-formatted text, expand/collapse if long. Custom fields: render by field type. Metadata footer: created date, modified date, last copied timestamp, password age in days.

2.14 - Password reveal in DetailPane: on click of reveal button, toggle a isRevealed boolean in local state. When false: render password as blur(4px) using CSS filter. When true: show plaintext in JetBrains Mono font. Animate the transition with Framer Motion (blur value animated). Copy button: on click, write to clipboard, switch icon from Lucide Copy to Lucide Check for 1.5s, then revert. Use Framer Motion layoutId or AnimatePresence for the icon swap.

2.15 - Build src/components/vault/EntryForm.tsx: Modal (Radix Dialog). Fields: name (text), URLs (multi-input, add/remove rows), username (text), password (text with show/hide + inline generator button), notes (textarea), tags (multi-select chip input), folder (dropdown of existing folders), custom fields (add/remove rows with label + value + type selector), TOTP secret (text, hidden). Password field: when inline generator button is clicked, generate a password using current default settings, populate the field. Save button calls createEntry() or updateEntry() based on mode. Cancel closes modal.

2.16 - Build src/components/shared/StrengthMeter.tsx: Takes password: string as prop. Calculates entropy: count unique char classes present, multiply by length factor. Map to four levels: Weak (< 40 bits), Fair (40–60), Strong (60–80), Very Strong (> 80). Render: full-width bar divided into 4 segments, filled segments coloured (red/amber/green/cyan), label text. Animate bar fill with Framer Motion width transition.

2.17 - Animations:
  - Entry list initial load: each EntryCard animates in with staggerChildren (staggerDelay: 20ms), each card: opacity 0→1 + y 8→0.
  - Detail pane open: AnimatePresence, slide in from right (x: 24→0) + opacity 0→1, duration 250ms, ease-out.
  - Lock/unlock transition: AnimatePresence between LockScreen and AppLayout, crossfade 300ms.
  - All durations must multiply by a var read from theme.store (--kv-anim-speed) so the speed control in Phase 4 works from day one.

2.18 - System tray: in src-tauri/src/main.rs, configure Tauri system tray with a KrazzyVault icon. On window close event, minimise to tray instead of quitting. Tray right-click menu: "Open KrazzyVault", "Lock Vault", "Quit". Clicking the tray icon restores the window.

ACCEPTANCE CRITERIA:
- App launches to LockScreen. Entering a correct master password transitions to AppLayout.
- Wrong password increments the failed attempt counter. 5 failures shows lockout timer.
- Entry cards render correctly with hover and selected states.
- Search filters entry list in real time with no lag.
- Detail pane slides in when an entry is selected.
- Password reveal blur/unblur animation works. Copy button shows checkmark feedback.
- Ctrl+L locks the vault and returns to LockScreen.
- Auto-lock triggers after 5 minutes of inactivity.
- System tray works — minimise to tray, restore, lock from tray.
```

---

## PHASE 3 — Password Generator & Folder/Tag UI

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 3: Password Generator & Folder/Tag UI.
Complete tasks 3.1 through 3.7 in order. Phases 1 and 2 are complete.

DESIGN RULES:
- All components follow the Glassmorphic Futurism design language.
- Spacing is strictly on the 4px grid using --kv-space-* tokens.
- All interactive state changes use Framer Motion, not CSS transitions.

TASKS:
3.1 - Build src/pages/GeneratorPage.tsx: Full-panel layout. Top section: large password display (JetBrains Mono, --kv-text-3xl, --kv-color-text-primary, on a glassmorphic card). Right of display: Refresh button (Lucide RefreshCw, spins on click) and Copy button (Lucide Copy → Check). Below display: StrengthMeter component. Controls section: Length slider (8–128) with numeric input synced to slider. Toggle chip row: Uppercase / Lowercase / Numbers / Symbols / Exclude Ambiguous — each is a pill button that toggles on/off with accent colour when active. Below: "Passphrase" tab toggle — switches the entire generator to passphrase mode. Passphrase mode controls: word count slider (3–8), separator input (default "-"), capitalise toggle. At the bottom: "Save to Vault" button — opens EntryForm modal with the current password pre-filled in the password field.

3.2 - Generator history drawer: Lucide History button in the generator header. Click opens a drawer that slides in from the right (Framer Motion x: 100%→0). Drawer shows the last 20 generated passwords in reverse chronological order. Each row: password value (masked, click to reveal), copy button, "Save to Vault" button. History is stored in React state (not persisted between sessions). When the generator produces a new password, prepend it to the history array (max 20 items — drop oldest).

3.3 - Clipboard auto-clear: When any copy action occurs (generator, detail pane, entry card), call the Rust clipboard_copy Tauri command (add this command to Phase 1's commands if not already present) instead of using navigator.clipboard directly. The Rust side writes to clipboard and starts a timer (duration from settings, default 30 seconds). When the timer expires, the Rust side clears the clipboard. The copy button tooltip must show a countdown: "Clears in 28s..." updating every second using a local useEffect interval. When the clipboard is cleared by Rust, update the tooltip to "Clipboard cleared".

3.4 - Folder tree in "By Category" nav section: When the user clicks "By Category" in the NavRail, the Entry List Panel shows a folder tree above the entry list. Render the folder tree from the folders table (fetched via a getFolders Tauri command — add if missing). Each folder is a collapsible row with a Lucide ChevronRight/ChevronDown toggle and a Lucide Folder icon. Max 3 nesting levels. Clicking a folder filters the entry list to that folder's entries. Right-click on a folder opens a context menu (Radix ContextMenu): "New Subfolder", "Rename", "Delete". Drag-to-reorder using @dnd-kit/core if available, or a simple up/down button approach.

3.5 - Tag cloud view: When the user clicks "Tags" in the NavRail, render a tag cloud in the main content area. Each tag is a pill with its stored colour as background. Click a tag to filter entries — entry list updates to show only tagged entries. Ctrl+click multiple tags for AND filtering. "Manage Tags" button opens a modal (Radix Dialog): list of all tags with colour swatch, rename input, delete button, and a "New Tag" form at the bottom with name input and colour picker (react-colorful).

3.6 - Favourites view: NavRail "Favourites" item filters the entry list to entries where is_favourite = true, with a label "Favourites" above the list. Favourite toggle in EntryCard (star icon) calls update_entry with toggled is_favourite. Optimistic update: update local Zustand store immediately, revert on error.

3.7 - Secure Notes entry type: EntryForm must detect when "Secure Note" is selected from a "Type" dropdown (types: Login, Secure Note, Custom). In Secure Note mode: hide the username and password fields; show only the notes textarea (expanded, rich height). In EntryCard: render a Lucide FileText icon instead of a favicon. In DetailPane: render only the notes section prominently with no credentials section. Secure notes are stored in the entries table with type = 'secure_note' and empty username/password fields.

ACCEPTANCE CRITERIA:
- Generator produces passwords matching all selected options.
- Refreshing produces a new password each time (different from previous).
- History drawer shows last 20 generated passwords; oldest is removed when 21st is generated.
- Copy action shows clipboard countdown timer in tooltip; clipboard is cleared after the configured duration.
- Folder tree renders, is collapsible, and filters entry list when a folder is clicked.
- Tags display as coloured pills; clicking filters entries; Ctrl+click applies AND filter.
- Favourites view shows only starred entries; starring/unstarring works from the entry card.
- Secure Note type hides username/password fields in form and detail pane.
```

---

## PHASE 4 — Settings & Theme System

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 4: Settings & Theme System.
Complete tasks 4.1 through 4.10 in order. Phases 1–3 are complete.

DESIGN RULES:
- The Theme Editor is the most expressive screen in the app — it must look polished and feel premium.
- The live preview pane must update in real time (< 16ms per change, no debounce on sliders).
- Theme export format is JSON with .kvtheme extension. Include a version field and all token values.
- All settings are persisted via the set_setting / get_setting Tauri commands (stored in the settings table).

TASKS:
4.1 - Build src/pages/SettingsPage.tsx: Two-panel layout — left sidebar with settings section nav (Security, Themes, Extension, Backup, About), right content area rendering the selected section. Sidebar items use the same style as NavRail items. Route between sections using React state (not URL routing).

4.2 - Security settings section: Render a form with these controls:
  - Argon2id parameters: memory slider (16MB / 32MB / 64MB / 128MB), iterations slider (1–5) — with a "Test Speed" button that runs a benchmark and shows "~Xms" next to the current settings.
  - Idle auto-lock timeout: dropdown (1 min / 5 min / 15 min / 30 min / Never).
  - Failed attempt lockout duration: dropdown (30s / 1 min / 5 min / 10 min).
  - Clipboard clear timeout: slider (10–120 seconds, step 5).
  - Enable breach check: toggle switch — shows a note "Requires internet connection. Uses k-anonymity (HIBP). Your passwords are never sent."
  All values saved via set_setting on change with debounce 500ms.

4.3 - Backup settings section: Controls:
  - Backup folder path: text input + "Browse" button (uses Tauri dialog::open to pick a folder).
  - Backup frequency: radio group (On every write / Daily / Weekly / Manual only).
  - "Backup Now" button: calls a backup_vault Tauri command (add to Phase 1 if missing) — show success toast on completion.
  - Backup history list: show last 5 backups with filename, date, and size.

4.4 - Build src/components/settings/ThemeEditor.tsx. This is a two-panel component:
  LEFT PANEL — Preset gallery: 5 preset theme cards rendered as 160×100px miniature app previews (use CSS to draw simplified vault-like UI in the card using the preset's colour values). Presets: Midnight Neon (#0A0F1E bg, #00D4FF accent), Arctic (#E8F4FF bg, #0088CC accent), Obsidian (#1A1A2E bg, #9D4EDD accent), Sunset Gradient (#1A0A00 bg, #FF6B35 accent), Classic Dark (#1C1C1C bg, #FFFFFF accent). Clicking a preset card applies it immediately.
  RIGHT PANEL — Custom editor:
    - Colour pickers (react-colorful) for: Background, Surface, Border, Accent, Text Primary, Text Secondary.
    - Sliders for: Blur intensity (0–24px), Glass opacity (0–80%), Border glow (0–100%).
    - Background type selector: Solid / Gradient (two colour pickers) / Image (file upload via Tauri dialog).
    - Font selector: dropdown with Inter, JetBrains Mono, and Geist. Shows a preview sentence "The quick brown fox jumps..." in the selected font.
    - Animation speed: button group Off / Slow / Normal / Fast (sets --kv-anim-speed to 0 / 0.5 / 1 / 2).
  LIVE PREVIEW PANE: A 300×200px scaled-down replica of the main app UI (nav rail + entry list + detail pane) drawn with CSS, reading from the current theme values in real time. Updates immediately as any slider/picker changes.
  ACTIONS: Save button (persists to settings table), Reset button (reverts to last saved state), Export .kvtheme (downloads JSON file via Tauri), Import .kvtheme (opens file picker, parses JSON, applies values).

4.5 - CSS var injection in theme.store.ts: applyThemeToDOM(values: ThemeValues) iterates over the values object and calls document.documentElement.style.setProperty('--kv-color-*', value) for each token. On theme switch, wrap the DOM update in a 300ms crossfade: set document.documentElement.style.transition = 'background-color 300ms, color 300ms' before the update, remove it after.

4.6 - Theme persistence: on app startup, call get_setting('active_theme') and get_setting('custom_theme_values') via Tauri commands. If values exist, call applyThemeToDOM before the first render to prevent flash of default theme. Store the loaded values in theme.store.

4.7 - Font selector in ThemeEditor: on font change, update --kv-font-primary CSS var. The live preview sentence in the selector updates immediately. The entire app UI re-renders with the new font within one frame (no reload).

4.8 - Layout density toggle in Settings (or a persistent toggle in the NavRail footer): three options Compact / Comfortable / Spacious. Implementation: set a data-density attribute on the html element. Define CSS rules for each density that override --kv-space-* tokens: Compact multiplies all spacing by 0.75, Comfortable is default (1x), Spacious multiplies by 1.25.

4.9 - Sidebar position setting in Settings > Themes: "Sidebar Position" toggle: Left / Right. Implementation: set a data-sidebar attribute on the AppLayout root. CSS: [data-sidebar="right"] reverses the flex/grid order of NavRail and content. Transition with Framer Motion layout animation.

4.10 - Animation speed: all Framer Motion durations throughout the app must multiply by the value of --kv-anim-speed (read from theme.store, not from CSS). When speed is "Off" (value 0), set duration to 0 for all animations — no transitions at all. Implement a useAnimDuration(baseDuration: number): number hook that returns baseDuration * animSpeed from theme.store.

ACCEPTANCE CRITERIA:
- Settings page renders all four sections; switching sections updates the right panel.
- Security settings save to vault settings table and reload on next app launch.
- Backup Now works and shows a success message with the backup file path.
- All 5 preset themes apply correctly and update the entire UI immediately.
- Custom colour pickers update the live preview pane in real time with no visible lag.
- Exported .kvtheme file is valid JSON; it can be re-imported to restore all values exactly.
- Font change takes effect across the entire app without a page reload.
- Layout density change visibly adjusts spacing across all UI elements.
- Animation speed "Off" removes all transitions app-wide.
```

---

## PHASE 5 — Security Dashboard & Audit Log

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 5: Security Dashboard & Audit Log.
Complete tasks 5.1 through 5.6 in order. Phases 1–4 are complete.

TASKS:
5.1 - Build src/pages/HealthPage.tsx: Hero section: circular SVG score gauge (0–100). Draw two concentric circles — a grey track and a coloured arc that fills based on score. Arc colour: red below 40, amber 40–70, green above 70. Score number centred in large text. Below the gauge: four breakdown cards in a 2×2 grid. Each card: icon, count (large number), label ("Weak Passwords", "Reused Passwords", "Old Passwords", "Breached"). Card background glassmorphic. Count in --kv-color-danger for Weak/Reused/Breached, --kv-color-warning for Old. On mount: call getVaultHealth() Tauri command and populate the gauge and cards.

5.2 - Breakdown card click-through: each card navigates to the All Items view with a pre-applied filter. Implement this by dispatching a filter action to vault.store: e.g. setHealthFilter('weak'). In EntryList, if a healthFilter is active, apply it to the entry list and show a dismissible filter banner at the top ("Showing weak passwords — Clear filter ×").

5.3 - HIBP breach check in HealthPage: "Check for Breaches" button with Lucide ShieldAlert icon. When clicked (and breach check is enabled in settings): call checkBreach() for each entry in sequence (not all at once — rate limit to 1 request per 1.5 seconds). Show a progress bar during the check. On completion: update vault.store with breached entry IDs, refresh the health gauge. Show last-checked timestamp below the button ("Last checked: 2 minutes ago"). In EntryCard and DetailPane: if an entry ID is in the breached set, show a red Lucide AlertTriangle badge.

5.4 - Build src/pages/AuditLogPage.tsx: Full-panel scrollable list of audit events fetched via getAuditLog() Tauri command. Each row: event type icon (Lucide icons: LogIn for unlock, Eye for view, Copy for copy, Pencil for edit, Trash2 for delete), event type label, entry name (if applicable), timestamp (formatted as "Today at 14:32" or "3 Jan 2025 at 09:15"), and decrypted details. Filter bar at top: event type multi-select chips + date range picker (two date inputs). Pagination or infinite scroll for large logs. Export log button: downloads log as plaintext CSV.

5.5 - Live TOTP display in DetailPane: When an entry has a totp_secret, render the TOTP section. On mount: call generateTotp(secret, algorithm, digits, period) → receive { code, seconds_remaining }. Display the 6-digit code in JetBrains Mono, grouped as "123 456". Render a circular SVG countdown timer (similar to the gauge in HealthPage): full circle at period start, drains to empty at 0, refills on next period. Use setInterval to call generateTotp every second and update the display. The code is hidden (blurred) by default — click to reveal, auto-re-hides after 30 seconds. Copy button copies the current code.

5.6 - Entry password history in DetailPane: "History" button next to the password field (Lucide History icon). Click expands a collapsible section below the password row (Framer Motion height animation). Shows up to 10 previous passwords in reverse chronological order. Each row: masked password value (click to reveal), copy button, "Changed at" timestamp + "X days ago" relative time. First row is labelled "Current". The history data is fetched from the password_history table via a getPasswordHistory(entryId) Tauri command (add if not present).

ACCEPTANCE CRITERIA:
- Health gauge renders with correct score and updates when entries change.
- Clicking a breakdown card filters the entry list to the relevant entries.
- HIBP check runs with rate limiting; breached entries show red badge in card and detail pane.
- Audit log shows all events in reverse chronological order; filter by event type works.
- TOTP display shows correct live code; countdown circle drains in sync with code expiry.
- Password history expands inline with up to 10 previous passwords, each with copy and timestamp.
```

---

## PHASE 6 — Chrome Extension

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app with a Chrome extension.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 6: Chrome Extension.
Complete tasks 6.1 through 6.13 in order. Phases 1–5 are complete.

CRITICAL ARCHITECTURE RULES:
- The extension communicates with the KrazzyVault desktop app via Chrome Native Messaging ONLY — no HTTP server, no WebSocket, no cloud relay.
- All extension-injected UI elements must live inside a Shadow DOM root — no style leakage into the host page.
- The extension must gracefully handle the vault being locked — show a locked state and prompt to unlock.
- The extension popup is 360×500px and must exactly match KrazzyVault's design language (same colours, fonts, glass effect).
- No credentials are stored in Chrome storage (local or session). All data comes from the native app on demand.

TASKS:
6.1 - Create the extension/ directory with this structure: manifest.json, background/service-worker.js, content/autofill.js, content/overlay.css, popup/popup.html, popup/popup.tsx, icons/ (placeholder PNGs at 16/32/48/128px). Set up a separate vite.config.extension.ts that builds the extension into dist-extension/.

6.2 - Write extension/manifest.json for Manifest V3:
  - name: "KrazzyVault", version: "1.0.0"
  - permissions: ["nativeMessaging", "activeTab", "storage", "scripting", "tabs"]
  - background: { service_worker: "background/service-worker.js", type: "module" }
  - content_scripts: [{ matches: ["<all_urls>"], js: ["content/autofill.js"], run_at: "document_idle" }]
  - action: { default_popup: "popup/popup.html", default_icon: "icons/icon32.png" }
  - host permissions: ["<all_urls>"]
  - native_messaging_hosts: ["com.krazzyvault.app"]

6.3 - Build the native messaging host binary at src-tauri/src/native_host/main.rs: a separate Rust binary (add [[bin]] entry to Cargo.toml) that reads length-prefixed JSON messages from stdin and writes length-prefixed JSON responses to stdout (per Chrome Native Messaging protocol: 4-byte little-endian length prefix). This binary connects to the main KrazzyVault process via a Unix domain socket (Linux/macOS: /tmp/krazzyvault.sock) or named pipe (Windows: \\.\pipe\krazzyvault). The main KrazzyVault app must create and listen on this socket at startup. The host binary forwards messages both ways between Chrome and the main app.

6.4 - Native messaging host registration: on KrazzyVault app install/first launch, write the native messaging host manifest JSON to the correct OS path. Linux: ~/.config/google-chrome/NativeMessagingHosts/com.krazzyvault.app.json. macOS: ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/com.krazzyvault.app.json. Windows: registry key HKCU\Software\Google\Chrome\NativeMessagingHosts\com.krazzyvault.app. The manifest JSON must contain: name, description, path (absolute path to the native host binary), type: "stdio", allowed_origins: ["chrome-extension://YOUR_EXTENSION_ID/"].

6.5 - background/service-worker.js: On chrome.runtime.onStartup and chrome.runtime.onInstalled: connect to native host via chrome.runtime.connectNative('com.krazzyvault.app'). Listen for tab update events (chrome.tabs.onUpdated). On tab update where url changes: extract eTLD+1 using a bundled publicsuffix-list. Send message to native host: { type: "query_entries", domain: eTLD+1 }. Receive response { entries: EntryMeta[], isLocked: boolean }. Update extension badge: chrome.action.setBadgeText({ text: entries.length > 0 ? String(entries.length) : '' }). Badge colour: --kv-color-accent (#00D4FF). Store matched entries and isLocked in chrome.storage.session for the popup to read.

6.6 - content/autofill.js: On document load, scan for login form fields. Detection heuristics: find input[type="password"]. From there, find the nearest preceding input[type="text"], input[type="email"], or input[name*="user" i] or input[name*="email" i]. If a password field is found, the form is a login form. For each detected username/password field pair, inject a KrazzyVault badge element as a Shadow DOM child appended to the field's parent. Position the badge absolutely at the right edge of the username field using getBoundingClientRect.

6.7 - Autofill overlay (Shadow DOM): The badge is a small KrazzyVault logo button (24×24px, using the icon PNG). Styles are defined in a <style> tag inside the Shadow DOM root — no external CSS. When clicked, the badge sends a message to the background worker: { type: "get_matches_for_current_tab" }. The background worker responds with matching entries. The badge renders a dropdown below itself (inside Shadow DOM) showing up to 5 matching entries. Each entry row: favicon (16px) + name + username. Clicking an entry sends { type: "autofill", entryId } to the background worker, which relays to native host, which decrypts and returns { username, password }. The content script then sets the values on the detected input fields using .value = and dispatches input and change events.

6.8 - Save new credentials flow: in content/autofill.js, listen for form submit events on detected login forms. If the submitted username is not in the vault (checked via background worker) → background worker sends { type: "prompt_save", username, url } to the popup via chrome.runtime.sendMessage. The popup renders a "Save this login?" card with entry name (pre-filled from page title), username, and a password input (pre-filled, masked). Confirm → sends createEntry command to native host → native host calls create_entry Tauri command.

6.9 - Update credentials flow: if the submitted username IS in the vault but the password differs → background worker sends { type: "prompt_update", entryId, newPassword }. Popup renders "Update password for [entry name]?" with confirm/dismiss. Confirm → sendMessage to native host → update_entry called.

6.10 - Build popup/popup.tsx as a React component compiled by the extension Vite build. Structure:
  - LOCKED STATE: full-panel — KrazzyVault logo, "Vault is locked" label, master password input, Unlock button. On unlock: send { type: "unlock", password } to native host → on success, load current tab's matches and render UNLOCKED STATE.
  - UNLOCKED STATE header: KrazzyVault logo (small) + green status dot + domain label.
  - Matches section: if entries exist → list EntryCard components (simplified version: 48px height, favicon 24px, name + username, Autofill button, copy icons). If no entries → "No saved logins for [domain]" + Add New button.
  - Generator tab: compact generator (length slider + toggles + passphrase mode + generate button + copy button).
  - Footer: "Open KrazzyVault" button (sends openApp message to native host) + Lock button.
  - Apply full KrazzyVault design language: import the CSS tokens, use glassmorphic card styles, Inter font, Lucide icons.

6.11 - Popup CSS: The popup HTML sets width: 360px; height: 500px; overflow: hidden on the body. Import the same --kv-* CSS custom properties as the main app. The popup background uses --kv-color-bg with a glassmorphic overlay. All component styles mirror the desktop app exactly.

6.12 - Locked vault handling in extension: if the native host responds with isLocked: true to any query, the background worker sets chrome.storage.session to { isLocked: true }. The popup reads this on open and renders the locked state. The badge dropdown shows "Vault is locked — click to unlock" text.

6.13 - Playwright E2E test for autofill: create a test HTML page with a standard login form (username + password + submit). Load the page in a Playwright browser with the extension loaded. Verify: (1) the KrazzyVault badge appears next to the username field, (2) clicking the badge shows a dropdown, (3) selecting an entry fills both username and password fields correctly.

ACCEPTANCE CRITERIA:
- The extension builds successfully via pnpm build:extension.
- The native messaging host binary compiles and passes a round-trip message test.
- The native host registration files are written to the correct OS path on first app launch.
- The extension popup opens, shows "Vault is locked" when vault is locked, and unlocks correctly.
- On a site with a matching entry, the badge count appears on the extension icon.
- The autofill badge appears in the username field on a login form.
- Selecting an entry from the badge dropdown fills username and password fields.
- Save and update credential prompts appear correctly in the popup.
- Playwright autofill test passes.
```

---

## PHASE 7 — Import / Export & Data Migration

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 7: Import / Export & Data Migration.
Complete tasks 7.1 through 7.7 in order. Phases 1–6 are complete.

CRITICAL RULE: Auto-backup must be called BEFORE any import operation writes to the vault. If the backup fails, the import must be aborted.

TASKS:
7.1 - export.rs — Bitwarden JSON import: Parse a Bitwarden encrypted or unencrypted JSON export. Handle the "items" array. Map fields: item.name → entries.title, item.login.username → entries.username, item.login.password → AES-GCM encrypted and stored, item.login.uris[].uri → entries.urls (JSON array), item.notes → encrypted notes, item.login.totp → totp_secrets table if present, item.folderId → map to existing folder or create new one. item.fields[] → custom_fields table. Return ImportSummary { imported: u32, skipped: u32, errors: Vec<String> }.

7.2 - export.rs — 1Password CSV import: Parse 1Password 1PUX or CSV export. Map: Title → title, Username → username, Password → encrypted password, URLs → urls array, Notes → encrypted notes, Tags → tag names (create tags if not exist). Handle the "Credit Card" and "Secure Note" type rows by mapping to KrazzyVault's type field.

7.3 - export.rs — LastPass CSV import: Parse LastPass CSV with columns: url, username, password, extra (notes), name, grouping, fav. Map: name → title, url → urls, username → username, password → encrypted, extra → encrypted notes, grouping → folder name (create if not exist), fav → is_favourite. Handle LastPass "Secure Note" rows (url = "http://sn") as secure_note type.

7.4 - export.rs — Generic CSV import: implement import_generic_csv(csv: &str, mapping: FieldMapping) -> Result<ImportSummary>. FieldMapping is a struct with optional column index for each KrazzyVault field (title, username, password, url, notes). The UI (task 7.7) will let the user define this mapping before committing the import.

7.5 - export.rs — Export to encrypted JSON: serialize all entries (with decrypted fields) to a JSON structure. Derive an export key from the user-supplied export_password using Argon2id (separate derivation from the vault key). Encrypt the entire JSON blob with AES-256-GCM. Output: a binary file with a header (magic bytes "KVEXP", version, Argon2id params, nonce) followed by the ciphertext. Also implement import_encrypted_json(data: &[u8], export_password: &str) to reverse this.

7.6 - export.rs — Export to plaintext CSV: serialize all entries to a standard CSV (columns: name, url, username, password, notes, folder, tags). This function must ONLY be callable after the UI has confirmed the user typed "EXPORT" in a confirmation input.

7.7 - Build Import/Export UI in Settings > Import/Export section:
  IMPORT WIZARD (step-based UI using React state):
    Step 1 — Format selection: radio buttons for Bitwarden JSON / 1Password CSV / LastPass CSV / Generic CSV / KrazzyVault Encrypted JSON. File upload input (Tauri dialog or drag-and-drop).
    Step 2 — Preview: parse the file client-side where possible and show a table of the first 10 entries to be imported. For Generic CSV: show column headers and let the user assign each header to a KrazzyVault field via dropdowns. Show total entry count.
    Step 3 — Confirmation: show "X entries will be imported. A backup will be created first." Import button triggers the Tauri import command.
    Step 4 — Result: show ImportSummary (X imported, Y skipped, Z errors). List any errors with entry name and reason. "Done" button returns to the main settings page.
  EXPORT SECTION (below the import wizard):
    "Export Encrypted Backup" button: opens a modal with an export password input (+ confirm input) and an Export button. Calls export_vault Tauri command. On success: Tauri save dialog to choose file location.
    "Export Plaintext CSV" button: opens a danger modal (red border, warning icon) with the text "This will export all your passwords in plain text. This is a security risk. Type EXPORT below to continue." A text input — the Export button is disabled until the value equals "EXPORT". On confirm: calls export_csv Tauri command → Tauri save dialog.

ACCEPTANCE CRITERIA:
- Bitwarden JSON import correctly maps all fields including TOTP and folders. Test with a real Bitwarden export file.
- LastPass CSV import correctly maps grouping to folders and fav to favourites.
- Generic CSV import with a custom field mapping produces correct entries.
- Encrypted JSON export produces a binary file; importing that file restores all entries exactly.
- Plaintext CSV export is blocked until the user types "EXPORT".
- A vault backup is created before every import; if the backup fails, the import does not proceed.
- The import wizard shows a correct entry preview before committing.
```

---

## PHASE 8 — Polish, Accessibility & Edge Cases

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 8: Polish, Accessibility & Edge Cases.
Complete tasks 8.1 through 8.12 in order. Phases 1–7 are complete.

TASKS:
8.1 - Full keyboard navigation audit: Tab through every interactive element in the app. Every button, input, link, card, and toggle must be reachable. All modal dialogs must trap focus (focus cannot leave the modal while it is open). Entry list must respond to Arrow Up/Down to move selection, Enter to open. Implement a FocusTrap component using Radix FocusScope if not already in place. Add visible focus rings using --kv-color-accent with 2px offset — never remove outlines without a visible alternative.

8.2 - WCAG AA contrast audit: using a contrast checker tool or manual calculation, verify that all text/background combinations on all 5 preset themes meet at least 4.5:1 ratio for normal text and 3:1 for large text. If any combination fails, adjust the colour value and update the preset definition. Document the contrast ratios for each theme in a comment in the theme definitions file.

8.3 - Screen reader pass: add aria-label to every icon-only button (copy, reveal, refresh, favourite, delete). Add aria-live="polite" regions for: search results count, copy feedback ("Password copied"), lock status changes. Add role="list" and role="listitem" to entry lists. Add aria-expanded to all collapsible sections. Add aria-describedby linking password fields to the StrengthMeter output. Test with a screen reader (NVDA on Windows or VoiceOver on macOS) and verify all vault operations are narrated correctly.

8.4 - First-launch onboarding: on app start, check for the existence of the vault file (via a Tauri command vault_exists() -> bool). If no vault: render a full-screen onboarding wizard (not the LockScreen). Steps:
  Step 1: Welcome screen — "Welcome to KrazzyVault" + brief value proposition text.
  Step 2: Create master password — password input + confirm input + strength meter. Warn clearly: "If you forget this password, your vault cannot be recovered."
  Step 3: Setup complete — offer "Print Emergency Kit" button (opens a Tauri print dialog with a page showing vault file path, setup date, and instructions — no password stored). "Get Started" button creates the vault and transitions to AppLayout.

8.5 - Vault error handling: if on startup the vault file exists but cannot be opened (wrong key after OS migration, corruption, etc.), show an error screen (not the normal LockScreen) with: error message ("Vault file could not be opened"), "Try Again" button, "Restore from Backup" button (opens Tauri file picker to select a .kvbackup file), "Create New Vault" button (warns that this will not recover existing data).

8.6 - Emergency kit printout: The "Print Emergency Kit" button from onboarding (8.4) must also be accessible at Settings > Security > "Print Emergency Kit". The printed page must include: app name, vault file location (from Tauri path API), date of creation, instructions for restoring from backup, and a prominent note that the master password is NOT stored and cannot be recovered.

8.7 - Argon2id speed detection: on first vault creation (step 2 of onboarding), run a benchmark: time how long derive_key() takes with the default parameters (memory=64MB, iterations=3). If the result > 3000ms: show an inline warning with a recommendation to lower parameters, explaining the security trade-off. Provide a "Use Faster Settings" button that sets memory=32MB, iterations=2 and re-runs the benchmark showing the new time.

8.8 - Window state persistence: on app close (before hiding to tray), save to the settings table: window_width, window_height, window_x, window_y, sidebar_width, nav_expanded (bool). On app start, read these values and apply them via Tauri's WebviewWindow API before showing the window, to prevent layout flash.

8.9 - Animation performance: run Chrome DevTools performance profiler during: (a) initial entry list load with 200 entries, (b) typing in the search box, (c) opening the detail pane, (d) switching themes. Target: no frame drops below 60fps during any of these. If any animation drops frames: simplify (reduce blur layers, use transform-only animations, add will-change hints). Add a check for prefers-reduced-motion: if the media query matches, set animSpeed to 0 in theme.store on startup.

8.10 - Final security audit:
  - Run cargo audit — zero known vulnerabilities allowed. Update any flagged crates.
  - Review tauri.conf.json allowlist: verify only the exact Tauri APIs used in the app are enabled. Disable all unused APIs.
  - Grep the entire codebase for any logging of passwords, keys, or secrets. Remove any such log statements.
  - Verify all Tauri command handlers validate their inputs (no SQL injection possible, all IDs validated as UUIDs before querying).
  - Verify the native messaging host binary only accepts messages from the registered Chrome extension (check allowed_origins in the host manifest).

8.11 - Code signing for Linux builds: in tauri.conf.json, configure the Tauri bundler to sign .deb and .AppImage outputs. Set up a self-signed certificate for personal use (openssl req -x509 ...). Document the signing process in the README.

8.12 - Write README.md in the project root with sections: Project Overview, Features, Build Requirements (with exact versions), Development Setup (step-by-step commands), Chrome Extension Setup (how to load unpacked), Security Model (summary of encryption approach, no-cloud guarantee, threat model), Backup & Recovery instructions, and Licence.

ACCEPTANCE CRITERIA:
- Every interactive element is reachable by Tab with a visible focus ring.
- All modal dialogs trap focus correctly.
- WCAG AA contrast passes on all 5 preset themes (documented in code).
- Screen reader narrates copy, unlock, and search result count correctly.
- First-launch wizard appears when no vault file exists; vault is created correctly.
- Vault corruption error screen appears and backup restore works.
- Argon2id benchmark runs during onboarding and shows the timing result.
- Window restores to previous size and position on relaunch.
- No frame drops during entry list load, search, or theme switch (verified in DevTools).
- cargo audit returns zero vulnerabilities.
- README.md is complete with all required sections.
```

---

## PHASE 9 — Testing & Final QA

```
You are building KrazzyVault — a fully local, encrypted personal password manager desktop app.
Your reference documents are: KrazzyVault_BuildPlan.md, NexVault_PRD.md, NexVault_DesignDoc.md, NexVault_TechStack.md.

Your goal for this phase is PHASE 9: Testing & Final QA.
Complete tasks 9.1 through 9.10 in order. Phases 1–8 are complete.

This is the final phase. The goal is a stable, fully tested app ready for daily personal use.

TASKS:
9.1 - Rust test coverage: run cargo nextest run --workspace. All vault/ module tests must pass. Use cargo-tarpaulin or similar to measure coverage — target ≥80% line coverage across all files in src-tauri/src/vault/. Write any missing tests to reach the coverage target. Pay special attention to: encryption edge cases (empty plaintext, max length), generator boundary values (length 8, length 128), health scoring with mixed entry sets.

9.2 - TypeScript unit tests with Vitest: write tests for:
  - vault.store.ts: setEntries, setSelected, clearVault actions behave correctly.
  - session.store.ts: setLocked transitions; updateActivity resets timer; auto-lock fires after timeout.
  - theme.store.ts: applyThemeToDOM sets CSS vars correctly on a jsdom document.
  - useSearch hook: fuzzy matching returns correct results; empty query returns all entries; special characters do not throw.
  - StrengthMeter: entropy calculation returns correct level for known passwords.
  - tauri-commands.ts: mock invoke and verify each wrapper calls the correct command name with correct argument shape.
  Run: pnpm vitest run. All tests must pass.

9.3 - Playwright E2E tests: write and run E2E tests covering all 10 user stories from PRD §6:
  - US-01: App launches → lock screen → enter correct password → vault opens in < 3s.
  - US-02: (Stub) Extension autofill test from Phase 6 task 6.13 — reference the test file.
  - US-03: Navigate to Generator → adjust options → generate → copy → verify clipboard (mocked).
  - US-04: (Stub) Extension save credential flow — reference Phase 6.
  - US-05: Type in search box → results appear → press Enter → detail pane opens.
  - US-06: Navigate to Health → "Check for Breaches" button exists; with mocked HIBP API, breached entry shows badge.
  - US-07: Navigate to Settings → Themes → select Arctic preset → verify bg colour changes.
  - US-08: Navigate to Settings → Backup → "Backup Now" → verify success toast and file appears.
  - US-09: Open entry with TOTP → live 6-digit code renders → countdown timer visible.
  - US-10: Navigate to Settings → Import → select Bitwarden format → upload test JSON → confirm → verify entries appear in vault.
  Run: pnpm playwright test. All tests must pass.

9.4 - Manual QA — Core vault operations: perform each of these manually and confirm expected behaviour:
  - Create 5 new entries of different types (Login, Secure Note, entry with TOTP).
  - Edit an entry — verify password history saves the old password.
  - Delete an entry — verify it disappears from the list (soft delete with audit log entry).
  - Search for each entry by name, username, and URL — verify all match.
  - Navigate by folder and by tag — verify correct filtering.
  - Star/unstar entries and verify Favourites view.
  - Open Health dashboard — verify scores reflect the current vault state.
  - Check breach status on a test entry.
  - View audit log — verify all above actions created log entries.
  Report: create a QA_REPORT.md file listing each test case with PASS/FAIL and any notes.

9.5 - Manual QA — Chrome Extension: perform each of these manually on 10 different real websites:
  - Visit a site with a saved entry → badge count appears on extension icon.
  - Open popup → matching entry appears → Autofill fills fields correctly.
  - Visit a site with no entry → popup shows "No saved logins".
  - Submit new credentials on a site → save prompt appears → entry saved → appears in desktop app.
  - Change password on a site → update prompt appears → entry updated in desktop app.
  - Lock vault from desktop app → extension popup shows locked state.
  - Unlock from extension popup → entries load correctly.
  - Use generator in extension popup → generated password copies to clipboard.
  Report results in QA_REPORT.md.

9.6 - Manual QA — Theme editor: verify each of these manually:
  - Apply all 5 presets — UI updates correctly for each.
  - Use custom colour picker — live preview updates in real time.
  - Export theme as .kvtheme → import it → all values restored exactly.
  - Test all 4 animation speeds — Off removes all transitions, Fast doubles speed.
  - Test all 3 layout densities — Compact visibly tighter, Spacious visibly looser.
  Report results in QA_REPORT.md.

9.7 - Manual QA — Import/Export:
  - Import a real Bitwarden export JSON (minimum 10 entries). Verify all fields, folders, and TOTP entries are correct.
  - Import a real LastPass export CSV. Verify grouping → folders mapping.
  - Export vault as encrypted JSON → delete all entries → import the exported file → verify all entries restored.
  - Attempt plaintext CSV export → verify "EXPORT" confirmation is required.
  Report results in QA_REPORT.md.

9.8 - Manual QA — Edge cases:
  - Enter wrong master password 5 times → verify lockout timer activates.
  - Lock via idle timeout → verify vault locks after configured period.
  - Close the vault file externally during a session (simulate corruption) → reopen app → verify error screen appears.
  - Restore from backup → verify entries are correctly restored.
  - Trigger a backup → manually inspect the backup file is encrypted (not readable as plain text).
  Report results in QA_REPORT.md.

9.9 - Performance verification: using Chrome DevTools or system profiler, measure and document:
  - App launch time: from clicking the app icon to the lock screen being interactive. Must be < 3 seconds.
  - Search latency: with 1,000 dummy entries in the vault, type a search query and measure time to first rendered result. Must be < 100ms.
  - Animation frame rate: open Chrome DevTools performance panel, record 5 seconds of scrolling the entry list with 1,000 entries. Verify no frames below 60fps.
  - Theme switch: measure time from clicking a preset card to the UI fully reflecting the new theme. Must be < 300ms.
  Document all measured values in QA_REPORT.md.

9.10 - Final build and distribution:
  - Run: pnpm tauri build
  - Verify the build produces: a .deb package and an .AppImage file (Linux), or .msi (Windows), or .dmg (macOS) depending on the build machine.
  - Install the .deb or .AppImage on a clean Linux environment (a fresh VM or Docker container with a desktop). Verify:
    (a) App launches with no errors.
    (b) Chrome extension can be loaded from the installed app's extension/ directory.
    (c) Native messaging host is registered correctly.
    (d) Full unlock → browse → autofill workflow works end-to-end on the clean install.
  - Verify the final binary is code-signed (from Phase 8 task 8.11).
  - Tag the commit as v1.0.0 in git.
  Document the final build artefacts and their file sizes in QA_REPORT.md.

FINAL ACCEPTANCE CRITERIA:
- cargo nextest run: all tests pass, ≥80% coverage on vault/ modules.
- pnpm vitest run: all tests pass.
- pnpm playwright test: all 10 E2E tests pass.
- QA_REPORT.md exists with PASS status on all manual test cases.
- App launch < 3s, search < 100ms on 1,000 entries, animations at 60fps.
- Final build installs and runs correctly on a clean machine.
- v1.0.0 git tag exists.
- cargo audit: zero vulnerabilities.
```

---

*— End of KrazzyVault Agent Prompts —*