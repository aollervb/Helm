# HELM
### *Personal OS Dashboard*
**Design & Architecture Document · v1.0**

> **Alex · March 2026 · Confidential · Personal Use**

---

## 1. Vision & Purpose

Helm is a personal operating system — a single desktop application that serves as the command center for your digital life. Rather than juggling a dozen separate apps for notes, calendar, finances, news, and tasks, Helm brings them together in one cohesive, fast, and beautiful interface that you own entirely.

> **Core Philosophy**
> Your data stays on your machine. No subscriptions, no cloud lock-in, no ads. Helm is a local-first application where notes are real `.md` files on disk, financial data lives in an encrypted local database, and integrations (Google Calendar, Plaid) are pull-only — your data never leaves your control.

### Design Principles

**Speed first.** Every interaction — opening a note, checking your balance, ticking a todo — should feel instant. No loading spinners for local data.

**Files over databases.** Notes are plain `.md` files stored in a folder you choose. Open them in VS Code, Obsidian, or any text editor. No vendor lock-in.

**Opinionated but flexible.** Helm has strong defaults that work out of the box, but power users can customise widget layouts, themes, and data sources.

**One codebase, two platforms.** The same React codebase runs as a macOS/Windows/Linux desktop app (via Tauri) and as an iOS/Android mobile app (via Capacitor).

---

## 2. Feature Scope

Features are prioritised across four phases. P0 items ship in the initial release; P1 and P2 follow in subsequent updates.

| Feature | Priority | Phase | Notes |
|---|---|---|---|
| Markdown Notes | **P0** | Phase 1 | Real `.md` files on disk, full file tree, auto-save |
| Note Editor (CodeMirror) | **P0** | Phase 1 | Syntax highlighting, split preview, keyboard shortcuts |
| Todo List | **P0** | Phase 1 | Tags, due dates, project grouping, persistent storage |
| Quick Links / Bookmarks | **P0** | Phase 1 | Grid layout, custom icons, categories, click to open |
| Calendar — Manual | **P0** | Phase 1 | Month/week/day view, manual event creation |
| Finance Overview | **P0** | Phase 1 | Net worth, cashflow chart, manual transactions |
| Budget Tracking | **P0** | Phase 1 | Per-category budgets, progress bars, monthly reset |
| Savings Goals | **P0** | Phase 1 | Named goals with target amounts and progress tracking |
| Google Calendar Sync | **P1** | Phase 2 | OAuth 2.0, read/write events, real-time refresh |
| Apple Calendar (CalDAV) | **P1** | Phase 2 | iCloud, app-specific password, bidirectional sync |
| News RSS Feed | **P1** | Phase 2 | Custom feed sources, category filters, read later |
| Bank Sync (Plaid) | **P1** | Phase 2 | Auto-import transactions, balance refresh, 12k+ banks |
| Global Search | **P1** | Phase 2 | Full-text across notes, todos, transactions, events |
| Weather Widget | **P2** | Phase 3 | Current + 5-day, auto-location or manual city |
| Habit Tracker | **P2** | Phase 3 | Daily streaks, GitHub-style heatmap |
| Net Worth Timeline | **P2** | Phase 3 | Historical chart, monthly snapshots |
| Investment Tracking | **P2** | Phase 3 | Portfolio value, asset allocation, P&L |
| Dashboard Layout Editor | **P2** | Phase 3 | Drag-and-drop widget grid, show/hide panels |
| Mobile App (Capacitor) | **P2** | Phase 3 | iOS + Android, same codebase, shared state |
| System Tray + Auto-launch | **P2** | Phase 3 | Background sync, notifications, launch on login |

---

## 3. Technical Architecture

### 3.1 Platform Strategy

Helm uses a single React codebase that targets two native shells depending on the platform:

| | Desktop (Tauri 2.0) | Mobile (Capacitor 6) |
|---|---|---|
| **Shell** | Native Rust window | Native iOS/Android wrapper |
| **File System** | Direct via Tauri plugin | Via Capacitor filesystem plugin |
| **Binary Size** | ~5MB | Standard app bundle |
| **Platforms** | macOS, Windows, Linux | iOS 16+, Android 13+ |

Tauri wraps the React frontend in a native Rust shell, giving Helm access to the file system (real `.md` files), system tray, native notifications, and OS-level security. Capacitor mirrors this plugin architecture for mobile, so the platform-agnostic service layer works across both targets with minimal conditional logic.

### 3.2 Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Desktop Shell | Tauri 2.0 (Rust) | Native window, file system, OS APIs, ~5MB binary |
| Mobile Shell | Capacitor 6 | iOS/Android wrapper, mirrors Tauri plugin surface |
| Frontend | React 18 + TypeScript | Component tree, hooks, type safety throughout |
| Styling | CSS Modules + CSS Custom Props | Scoped styles, zero runtime, design token system |
| State | Zustand | Lightweight store, no boilerplate, devtools support |
| Markdown Editor | CodeMirror 6 | Extensible editor, syntax highlighting, vim mode |
| Charts | Recharts | React-idiomatic, composable financial charts |
| Calendar UI | FullCalendar | Month/week/day views, drag-drop, event editing |
| Google Calendar | Google Calendar API v3 | OAuth 2.0 PKCE flow, read/write events |
| Apple Calendar | tsdav (CalDAV) | iCloud CalDAV, app-specific password auth |
| Bank Sync | Plaid Link + API | 12,000+ institutions, transaction import |
| Local DB | SQLite (Tauri plugin) | Todos, links, transactions, settings |
| Icons | Lucide React | Consistent icon system, tree-shakeable |
| Build | Vite | Fast HMR, optimised production bundles |

### 3.3 Data Architecture

Data is split into two stores based on its nature:

**File System — Notes**

Notes live as plain `.md` files inside a user-chosen directory (e.g. `~/Documents/Helm/`). Folders become sections in the sidebar. Helm watches the directory for changes, so files edited externally (in VS Code, Obsidian, etc.) are reflected immediately.

```
~/Documents/Helm/
├── Work/
│   ├── project-alpha.md
│   └── meeting-notes.md
├── Personal/
│   ├── journal.md
│   └── ideas.md
└── Finance/
    └── q1-review.md
```

**SQLite — Everything Else**

Todos, quick links, financial transactions, budget settings, savings goals, calendar events (manual), and app preferences are stored in an encrypted SQLite database at `~/Library/Application Support/Helm/helm.db`. The schema is versioned and migrated automatically on app updates.

### 3.4 Platform Service Layer

Components never call Tauri or Capacitor APIs directly. Instead, a thin service layer abstracts the platform, allowing the same component to run on desktop and mobile:

```typescript
// src/services/storage.ts — platform-agnostic interface
export const StorageService = {
  readNote:  (path: string) =>
    isTauri() ? tauriReadFile(path) : capacitorReadFile(path),

  writeNote: (path: string, data: string) =>
    isTauri() ? tauriWriteFile(path, data) : capacitorWriteFile(path, data),
};

// Your component just calls this — no platform awareness needed
const content = await StorageService.readNote('work/project.md');
```

---

## 4. Design System

### 4.1 Visual Language

Helm uses a dark, refined aesthetic — warm gold accents on near-black surfaces, serif headlines for warmth, monospace for data. The goal is a dashboard that feels like a premium instrument, not a productivity tool.

### Colour Tokens

| Token | Value | Usage |
|---|---|---|
| `--color-bg` | `#0C0C0E` | Near black background |
| `--color-surface` | `#131316` | Primary surfaces |
| `--color-surface-2` | `#1A1A1F` | Elevated cards |
| `--color-accent` | `#C8A96E` | CTAs, highlights, gold |
| `--color-green` | `#5FB88A` | Income, success states |
| `--color-red` | `#D9685A` | Expenses, warnings |
| `--color-blue` | `#6E9FCF` | Calendar, links |
| `--color-text` | `#E8E8EC` | Primary text |
| `--color-muted` | `#666672` | Secondary text |

### Typography

| Role | Typeface | Size |
|---|---|---|
| Display / Wordmark | Georgia, serif | 20–28px, italic |
| Heading | Segoe UI, system-ui | 18–26px, bold |
| Body | Segoe UI, system-ui | 13–14px, regular |
| Monospace | Monospace | 10–20px |
| Label / Badge | Segoe UI | 9–11px, uppercase, tracked |

### Styling Architecture — CSS Modules

Helm uses CSS Modules with CSS Custom Properties (not Tailwind). This approach was chosen for scalability: each component owns its styles in a scoped `.module.css` file, while global design tokens are defined once in `tokens.css` and accessed everywhere via `var()`.

- **Zero runtime cost** — compiled to static class names at build time
- **True scoping** — no class name collisions across components
- **Design tokens as CSS variables** — change the accent colour in one place
- **Full CSS power** — animations, pseudo-selectors, media queries without limitations

```css
/* src/styles/tokens.css */
:root {
  --color-bg:      #0c0c0e;
  --color-surface: #131316;
  --color-accent:  #c8a96e;
  --space-md:      16px;
  --radius-lg:     10px;
}

/* src/components/NoteEditor/NoteEditor.module.css */
.editor {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
}
```

### 4.2 Layout

The app uses a three-region layout: a fixed topbar, a collapsible sidebar, and a main content area with tabbed panels.

| Region | Description |
|---|---|
| **Topbar** | 52px fixed. Wordmark, global search bar, date, user avatar. Always visible. |
| **Sidebar** | 210px fixed. Section nav (Overview, Notes, Finance, Calendar, News, Todos), collapsible file tree, settings pinned to bottom. |
| **Tab Bar** | 40px. Open panels as editor-style tabs (VS Code style). Coloured dot per tab type. |
| **Main Content** | Remaining space. Panel-based rendering — only the active panel is mounted. Each panel manages its own scroll context. |
| **Home Grid** | CSS Grid, 3-column, auto-row. Widgets span columns as needed. Responsive down to 2-col on smaller screens. |

---

## 5. Build Phases

### Phase 1 — Foundation (Weeks 1–2)
*Goal: A working desktop app you open every day. Core shell, notes, and todos.*

- Tauri 2.0 scaffold + Vite + React 18 + TypeScript
- CSS Modules design token system (`tokens.css`)
- App shell: topbar, sidebar, tab bar, panel routing
- File system watcher — read/write `.md` files from chosen directory
- Sidebar file tree with folder expand/collapse
- Note editor: CodeMirror 6, markdown syntax highlighting, auto-save, preview toggle
- Todo widget: add/complete/delete, tags, local SQLite persistence
- Quick links grid: add/edit/reorder, click to open in browser

### Phase 2 — Widgets & Integrations (Weeks 3–4)
*Goal: Calendar, finance, and news working end-to-end.*

- Manual calendar: FullCalendar, month/week/day, event CRUD
- Google Calendar OAuth 2.0 PKCE flow → event sync
- Apple CalDAV integration via tsdav
- Finance panel: manual transactions, account management
- Budget tracking: categories, monthly limits, progress bars
- Savings goals: named goals, target amounts, gradient progress
- Cashflow chart: Recharts bar chart, income vs expenses by month
- News RSS: fetch and parse user-defined feeds, category filter

### Phase 3 — Power Features (Weeks 5–7)
*Goal: Bank sync, search, and polish that makes Helm feel complete.*

- Plaid Link integration — connect bank accounts, auto-import transactions
- Transaction categorisation — auto-tag by merchant name
- Global search — full-text across notes, todos, transactions, events
- Net worth timeline — monthly snapshots, line chart history
- Weather widget — OpenWeatherMap API, auto-location
- Habit tracker — daily check-ins, heatmap calendar
- System tray — background sync, native notifications
- App settings — theme, notes directory, connected accounts

### Phase 4 — Mobile (Week 8+)
*Goal: The same experience on iOS and Android via Capacitor.*

- Capacitor 6 scaffold alongside existing Tauri build
- Platform service layer — swap Tauri file APIs for Capacitor equivalents
- Responsive layout adjustments for mobile viewports
- Mobile-specific UX: bottom tab bar, swipe gestures, pull-to-refresh
- Push notifications for calendar events and budget alerts
- iOS App Store + Google Play Store submission

---

## 6. Project Structure

```
helm/
├── src/                          # React frontend
│   ├── components/               # UI components (one folder per component)
│   │   ├── NoteEditor/
│   │   │   ├── NoteEditor.tsx
│   │   │   └── NoteEditor.module.css
│   │   ├── Calendar/
│   │   ├── Finance/
│   │   ├── Todos/
│   │   └── Sidebar/
│   ├── services/                 # Platform-agnostic service layer
│   │   ├── storage.ts            # File read/write (Tauri ↔ Capacitor)
│   │   ├── calendar.ts           # Google + Apple calendar sync
│   │   ├── finance.ts            # Plaid + transaction management
│   │   └── database.ts           # SQLite helpers
│   ├── platform/                 # Platform-specific implementations
│   │   ├── tauri/
│   │   └── capacitor/
│   ├── store/                    # Zustand state slices
│   │   ├── notes.ts
│   │   ├── todos.ts
│   │   └── finance.ts
│   ├── styles/
│   │   ├── tokens.css            # Global design tokens
│   │   └── global.css            # Reset + base styles
│   └── App.tsx
├── src-tauri/                    # Tauri (Rust) backend
│   ├── src/main.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── ios/                          # Generated by Capacitor
├── android/                      # Generated by Capacitor
├── capacitor.config.ts
├── vite.config.ts
└── package.json
```

---

## 7. Security & Privacy

Financial and personal data is handled with a local-first, minimal-trust approach. No data is sent to Helm servers — because there are none.

**Bank Data (Plaid)**
Plaid handles bank authentication. Helm receives read-only transaction data via Plaid's API and stores it locally in an encrypted SQLite database. Plaid tokens are stored in the OS keychain (macOS Keychain / Windows Credential Store), never in plain text.

**Calendar OAuth Tokens**
Google Calendar access tokens are stored in the OS keychain. Helm requests the minimum required OAuth scopes (`calendar.readonly` for read, `calendar.events` for write). Users can revoke access at any time from Google Account settings.

**Local Database Encryption**
The SQLite database is encrypted at rest using SQLCipher. The encryption key is derived from the user's system credentials and stored in the OS keychain. The database file cannot be read without the user's system login.

---

## 8. Developer Setup

### Prerequisites

The following must be installed on macOS before scaffolding the project:

1. **Node.js v18+** — download from [nodejs.org](https://nodejs.org)
2. **Rust** — `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
3. **Xcode Command Line Tools** — `xcode-select --install`
4. Verify Rust: `rustc --version` (should show 1.77 or later)

### Scaffold & Run

```bash
# 1. Scaffold the Tauri + React + TypeScript app
npm create tauri-app@latest helm -- --template react-ts

# 2. Enter the project directory
cd helm

# 3. Install frontend dependencies
npm install

# 4. Install core packages
npm install zustand @codemirror/view @codemirror/state
npm install react-markdown @fullcalendar/react recharts lucide-react

# 5. Install Tauri plugins
npm install @tauri-apps/plugin-fs @tauri-apps/plugin-shell
npm install @tauri-apps/plugin-sql

# 6. Start development (opens native window with hot reload)
npm run tauri dev

# 7. Build for production (.app on macOS)
npm run tauri build
```

---

## 9. Roadmap

| Phase | Timeline | Deliverables |
|---|---|---|
| **Phase 1** | Weeks 1–2 | App shell, notes editor, file tree, todos, quick links |
| **Phase 2** | Weeks 3–4 | Calendar (manual + Google + Apple), finance panel, news RSS |
| **Phase 3** | Weeks 5–7 | Plaid bank sync, global search, net worth timeline, weather, habits |
| **Phase 4** | Week 8+ | Capacitor mobile (iOS + Android), system tray, auto-launch, app stores |

---

*— Helm Design Document · v1.0 · March 2026 —*
