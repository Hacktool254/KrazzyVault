# Design Specifications

# KrazzyVault — UI/UX & Design Document
**v1.0 · Futuristic. Elegant. Yours.**

---

## 1. Design Philosophy

KrazzyVault's design language is built on three pillars: **Clarity**, **Depth**, and **Ownership**. Every visual decision serves the goal of making a powerful security tool feel like a personal, premium instrument — not a corporate utility.

| Pillar | Principle |
|---|---|
| **CLARITY** | Every element has purpose. No clutter. Information appears when needed. |
| **DEPTH** | Glassmorphism, layered surfaces, and subtle shadows create visual richness. |
| **OWNERSHIP** | Full theme control. Feels like YOUR tool, not a product you borrowed. |

---

## 2. Visual Identity

### 2.1 Design Style: Glassmorphic Futurism

The primary visual style combines glassmorphism (frosted-glass UI panels with backdrop blur) with a dark, high-contrast base. Neon accent colours provide focal points and interactivity cues. The overall effect is a "command centre" aesthetic — powerful but precise.

- **Background:** Deep dark base (near-black, deep navy or custom image)
- **Surfaces:** Semi-transparent panels with backdrop blur (8–24px) and subtle border glow
- **Interactivity:** Hover states produce glow pulses; clicks trigger micro-animations
- **Typography:** Clean, geometric sans-serif — Inter or Geist as default
- **Icons:** Line-style icons (Lucide or Phosphor icon set) — never filled for primary UI

---

### 2.2 Default Colour Palette — "Midnight Neon" Theme

| Name | Hex | Usage |
|---|---|---|
| Void Black | `#0A0F1E` | App background, deepest layer |
| Obsidian | `#121929` | Sidebar, secondary panels |
| Carbon | `#1C2A40` | Card / entry backgrounds |
| Steel | `#2D3F58` | Borders, dividers, inactive states |
| Neon Cyan | `#00D4FF` | Primary accent, interactive elements, active states |
| Electric Blue | `#0088CC` | Secondary accent, hover states |
| Arctic White | `#E8F4FF` | Primary text |
| Mist | `#8892A4` | Secondary text, placeholders, hints |
| Success Green | `#00C896` | Strength indicators, success states |
| Warning Amber | `#FFB300` | Weak passwords, caution states |
| Danger Red | `#FF4444` | Errors, breached passwords, critical alerts |

---

### 2.3 Typography System

| Property | Value |
|---|---|
| Primary Font | Inter (Variable) — UI labels, body text, inputs |
| Display Font | Geist or JetBrains Mono — password display, code-like elements |
| Fallback Stack | system-ui, -apple-system, sans-serif |
| Base Size | 14px |
| Scale | 10, 12, 14, 16, 20, 24, 32, 48px — strict 8pt grid |
| Weight Usage | 400 body / 500 labels / 600 headings / 700 display titles |
| Line Height | 1.5 body / 1.2 headings / 1.0 mono/password display |
| Letter Spacing | +0.02em labels / +0.08em ALL CAPS / -0.01em display |

---

### 2.4 Spacing & Grid

All spacing is based on a strict **4px base unit**, with common spacing tokens at 4, 8, 12, 16, 24, 32, 48, 64px. The layout uses a 12-column grid within the content area. No arbitrary spacing values are permitted — all must be multiples of 4px.

---

## 3. Application Layout

### 3.1 Main Window Structure

The main application window is divided into three primary zones:

| Zone | Width | Contents |
|---|---|---|
| Navigation Rail | 64px (collapsed) / 220px (expanded) | App logo, nav icons, section labels, vault lock button, settings |
| Entry List Panel | 320px (resizable, min 260px) | Search bar, filter/sort controls, scrollable entry cards |
| Detail Pane | Remaining width (flex) | Selected entry details, field display, copy buttons, edit form |

A floating action button (FAB) in the bottom-right of the entry list panel opens the "New Entry" form. The window minimum size is 900×600px; default launch size is 1280×800px.

---

### 3.2 Navigation Structure

| Section | Contents |
|---|---|
| All Items | Complete credential list, sortable by name / date / usage |
| Favourites | Starred entries — pinned to top of this view |
| By Category | Tree: Login, Secure Note, 2FA, Custom — with folder sub-tree |
| Tags | Tag cloud — click to filter; multi-select with Ctrl+click |
| Generator | Standalone password / passphrase generator panel |
| Health | Security score dashboard, weak/reused/breached password reports |
| Audit Log | Chronological access event log |
| Settings | All app preferences — security, themes, extension, backup |

---

### 3.3 Entry Card Design

Each entry in the list panel is represented as a compact card (height: 64px). The card displays:

- **Left:** Site favicon (32px) with fallback to auto-generated letter avatar using entry name initial
- **Centre:** Entry name (bold, 14px) + username or URL (secondary, 12px, muted)
- **Right:** Quick-copy password button (icon only); 2FA badge if TOTP is stored; favourite star

On hover, the card elevates slightly (2px translateY) with a subtle glow on the border. The selected card uses the accent colour as a left border indicator (4px) and a slightly lighter background.

---

### 3.4 Detail Pane Layout

The detail pane renders the full entry when selected. Sections within the pane:

- **Header:** Favicon (48px), entry name, URL(s) as clickable chips, edit / delete / favourite actions
- **Credentials section:** Username field with copy button; Password field (masked by default) with reveal/copy/history buttons; strength meter bar
- **TOTP section** (if present): Live 6-digit code with circular countdown timer, copy button
- **Notes section:** Rich text display, expandable
- **Custom fields section:** Rendered by field type
- **Metadata footer:** Created, modified dates; last copied timestamp; password age indicator

---

## 4. Screen-by-Screen Design Specifications

### 4.1 Lock Screen

The lock screen is the first thing the user sees when the vault is locked.

- Full-screen dark background matching the current theme
- Centred card: app logo (64px) + "KrazzyVault" wordmark + "Enter master password" label
- Password input with show/hide toggle; no username field
- Biometric button (if available): fingerprint icon, "Unlock with Windows Hello / Touch ID"
- Subtle animated particle or gradient background — reinforces "vault" aesthetic
- Failed attempt counter shown after 3rd failure; lockout countdown after 5th

---

### 4.2 Generator Screen

Accessible from the nav rail or Chrome extension popup.

- Large generated password display — monospace font, 24px, with refresh and copy buttons
- Strength meter (colour bar + entropy in bits + label: Weak / Fair / Strong / Very Strong)
- Slider: length (8–128), with numeric input
- Toggle chips: Uppercase (A–Z), Lowercase (a–z), Numbers (0–9), Symbols (!@#...), Exclude Ambiguous
- Passphrase tab: word count slider, separator input, capitalise toggle
- History drawer (slide-in from right): last 20 generated passwords
- "Save to Vault" button: opens entry creation form pre-populated with generated password

---

### 4.3 Health Dashboard

- Hero metric: circular score gauge (0–100) with colour gradient (red → amber → green)
- Breakdown cards: Weak Passwords (count), Reused Passwords (count), Old Passwords >90 days (count), Breached (count)
- Each card is clickable — opens filtered entry list showing the affected entries
- HIBP check button with last-checked timestamp; results shown inline per entry

---

### 4.4 Settings — Theme Editor

The most personally expressive screen in the app:

- **Left:** Theme presets gallery — 5+ cards with live miniature previews
- **Right:** Custom theme editor panel
  - Colour pickers for: Background, Surface, Border, Accent, Text Primary, Text Secondary
  - Sliders: Blur intensity (0–24px), glass opacity (0–80%), border glow (0–100%)
  - Background picker: Solid / Gradient / Image upload
  - Font selector: dropdown with live preview sentence
  - Animation speed: Off / Slow / Normal / Fast
- **Live preview pane:** shows a miniature app mockup updating in real time as settings change
- Save / Reset / Export theme (as `.kvtheme` JSON file) / Import theme buttons

---

## 5. Interaction & Motion Design

### 5.1 Animation Principles

Animations in KrazzyVault follow the principle of **purposeful motion** — every animation conveys meaning or improves orientation, never purely decorative.

| Property | Value |
|---|---|
| Default Duration | 150–200ms for micro-interactions; 250–350ms for panel transitions |
| Easing | ease-out for entrances; ease-in for exits; ease-in-out for state changes |
| Entry List | Cards fade+slide in staggered by 20ms each on initial load |
| Panel Transitions | Detail pane slides in from right (translateX 24px → 0) + fade |
| Lock/Unlock | Vault icon animates: opens/closes on lock/unlock with glow pulse |
| Copy Feedback | Button icon morphs to checkmark for 1.5s; brief glow on field |
| Password Reveal | Characters blur-to-clear on reveal; clear-to-blur on hide |
| Theme Switch | Crossfade transition 300ms — no jarring colour flash |

---

### 5.2 Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+L` (global) | Open KrazzyVault and focus search |
| `Ctrl+K` | Focus search (within app) |
| `Ctrl+N` | New entry |
| `Ctrl+G` | Open generator |
| `Ctrl+C` (on entry) | Copy password |
| `Ctrl+B` (on entry) | Copy username |
| `Ctrl+L` | Lock vault |
| `Ctrl+,` | Open settings |
| `Escape` | Close modal / deselect / cancel edit |
| `Arrow Up/Down` | Navigate entry list |
| `Enter` (on entry) | Open detail pane |

---

## 6. Chrome Extension Design

### 6.1 Extension Popup

The extension popup is a **360×500px** panel that opens from the Chrome toolbar. It mirrors the KrazzyVault design language exactly — same colours, fonts, and glassmorphic style.

- **Header:** KrazzyVault logo + lock status indicator (green/red dot)
- **Current site section:** Detected domain shown; entry cards for all matching credentials
- **Each entry card:** favicon + name + username; "Autofill" button (fills all fields); copy username/password icons
- **If no match:** "No entries for this site" with "Add New" button
- **Generator tab:** Compact generator with length slider, toggles, generate + copy buttons
- **Footer:** "Open KrazzyVault" link; vault lock button
- **Locked state:** Full-panel lock screen with master password input

---

### 6.2 Autofill Overlay

When the extension detects a login form on a page, it injects a subtle overlay UI:

- A small KrazzyVault badge appears at the right edge of detected username/email field
- Clicking the badge opens a dropdown showing matching entries
- Selecting an entry fills all visible form fields (username + password)
- The overlay respects site CSS — it is injected as a **Shadow DOM** element to avoid style conflicts
- If multiple entries match, a short picker list is shown (max 5, with "More in app" link)

---

## 7. Responsiveness & Window Behaviour

- **Minimum window:** 900×600px — below this, layout switches to two-panel mode (nav + list, no detail pane)
- **Below 700px width:** nav rail collapses to icon-only; entry list fills remaining space
- The entry list panel is drag-resizable (min 260px, max 480px)
- Window remembers last size and position between sessions
- **System tray icon** — app minimises to tray by default; click to restore; right-click for quick actions

---

*— End of KrazzyVault Design Document v1.0 —*
