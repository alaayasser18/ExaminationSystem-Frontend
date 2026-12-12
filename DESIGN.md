# Design System Overview (`DESIGN.md`)

## 1. Design Tokens (`src/styles.css`)

All colors, radii, shadows, and spacing are defined as CSS custom properties in `:root` (with automatic `prefers-color-scheme: dark` overrides):

- **Brand / Primary**
  - `--primary: #c62828`
  - `--primary-dark: #7f0000`
  - `--primary-soft: #fdecec`
- **Neutrals**
  - `--bg: #f7f7f9`
  - `--surface: #ffffff`
  - `--surface-subtle: #fafafb`
  - `--border: #e5e7eb`
  - `--text: #1b1f27`
  - `--muted: #64748b`
- **Semantic**
  - Success: `--success: #16a34a`, `--success-soft: #e8f8ee`
  - Danger: `--danger: #991b1b`, `--danger-soft: #fdecec`
  - Warning: `--warning: #d97706`, `--warning-soft: #fff4e0`
  - Info: `--info: #475569`, `--info-soft: #eef2f6`
- **Radius & Elevation**
  - `--radius-sm: 8px`, `--radius: 12px`, `--radius-lg: 16px`
  - `--shadow-sm`, `--shadow-md`, `--focus-ring`
- **Spacing Scale**
  - `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`
- **Typography**
  - Font stack: `Inter, system-ui, -apple-system, "Segoe UI", Arial, sans-serif`
  - Numeric alignment: `font-variant-numeric: tabular-nums` (`.tabular`)

## 2. Components

- **App Shell (`Dashboard.jsx`)**: Sticky left sidebar with ITI brand mark, course navigation, instructor profile card, and logout button; slim top bar with breadcrumb and responsive drawer toggle.
- **Login (`Login.jsx`)**: Split-screen brand panel + login form card with icon alerts, spinner button, and collapsible demo credentials helper.
- **Icons (`Icon.jsx`)**: Self-contained inline SVG icon set (`courses`, `students`, `exam`, `question`, `topic`, `check`, `cross`, `search`, `sort`, `download`, `edit`, `trash`, `plus`, `logout`, `menu`, `close`, `warning`, `info`, `lock`, `clock`, `award`, `eye`, `chevron-left`, `chevron-right`).
- **Feedback (`Toast.jsx`, `ConfirmModal.jsx`)**: Top-right auto-dismissing (`4s`) toast stack (`aria-live="polite"`) plus focus-trapped accessible confirmation modal (`Esc` and backdrop dismiss) for destructive actions.
- **Data Views (`StudentsTab.jsx`, `ExamsTab.jsx`, `Questions.jsx`, `ExamPaper.jsx`)**: Stat cards with tinted icons, CSS score distribution bars, sticky-header tables, pill badges, pagination, skeleton shimmer loaders, empty-state illustrations, and styled exam question cards.

## 3. Responsive Breakpoints & Print

- **Desktop (`>= 1024px`)**: Persistent `260px` sidebar, multi-column course grid, 2-column editor/generator forms.
- **Tablet (`640px - 1023px`)**: Sidebar collapses into top bar hamburger + slide-out drawer with backdrop.
- **Mobile (`< 640px`)**: Login brand panel hidden (form only), single-column forms, full-width search/filter controls, horizontally scrollable tables.
- **Print (`@media print`)**: Hides navigation chrome and action buttons for clean exam paper printing.
