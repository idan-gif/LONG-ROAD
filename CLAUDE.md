# CLAUDE.md - Personal Budget Manager (ניהול תקציב אישי)

## Project Overview

A client-side personal budget management web application built with vanilla HTML, CSS, and JavaScript. The UI is entirely in **Hebrew** with **RTL (right-to-left)** layout. All data persists in the browser's `localStorage` — there is no backend or server.

## File Structure

```
├── index.html    # HTML structure: forms, sections, modals, category definitions
├── app.js        # All application logic: state, event handlers, rendering, charts
├── style.css     # Complete styling: CSS variables, responsive layout, animations
└── CLAUDE.md     # This file
```

There are only 3 source files. There is no build system, package manager, bundler, or transpiler.

## How to Run

Open `index.html` directly in a browser, or serve with any static file server:
```bash
python3 -m http.server 8000
# Then open http://localhost:8000
```

## Development Workflow

- **No build step** — edit files and refresh the browser
- **No package manager** — no npm, yarn, or dependencies
- **No tests** — no testing framework is configured
- **No linter/formatter** — no ESLint, Prettier, or editorconfig

## Architecture

### State Management (`app.js:1-4`)

Three global variables hold all application state:
- `transactions` — array of transaction objects (loaded from `localStorage` key `budget_transactions`)
- `budgetGoals` — object mapping category names to spending limits (key `budget_goals`)
- `editingId` — ID of the transaction currently being edited, or `null`

### Data Model

**Transaction object:**
```js
{
  id: string,          // Generated via Date.now().toString(36) + random
  type: "income" | "expense",
  amount: number,      // Always positive
  category: string,    // Hebrew category name
  date: string,        // "YYYY-MM-DD" format
  description: string  // Free text, max 100 chars
}
```

**Budget goals:** `{ [categoryName: string]: number }` — max monthly spend per category.

### Categories (defined in `index.html:68-85`)

**Expense categories:** מזון, דיור, תחבורה, בילויים, קניות, חשבונות, בריאות, חינוך, אחר
**Income categories:** משכורת, פרילנס, השקעות, מתנה, הכנסה אחרת

### Rendering Pattern

All UI updates go through `renderAll()` (`app.js:574`), which calls in sequence:
1. `renderSummary()` — balance/income/expense cards
2. `updateFilterCategories()` — populate filter dropdown from existing transactions
3. `renderTransactions()` — filtered + sorted transaction list
4. `renderExpenseChart()` — pie chart on canvas
5. `renderMonthlyChart()` — bar chart on canvas (last 6 months)
6. `renderGoals()` — budget goal progress bars

After any data mutation (add/edit/delete transaction, set/remove goal), the code calls `save()` then `renderAll()`.

### Charts

Charts are rendered using the **Canvas API** directly (no chart library). Colors are defined in `CHART_COLORS` (`app.js:36-39`), a 10-element array reused cyclically.

### Modal System (`app.js:160-185`)

A single confirmation modal is reused for all destructive actions. `showModal(message, callback)` displays the modal; the confirm button invokes the callback.

## Key Conventions

- **Language**: All user-facing strings are in Hebrew. Keep this consistent.
- **RTL layout**: The HTML root has `dir="rtl"` and `lang="he"`. CSS uses `border-right` for colored transaction indicators (visually on the leading edge in RTL).
- **Currency**: Israeli Shekel (₪), formatted via `formatCurrency()` using `he-IL` locale.
- **Date format**: Hebrew locale (`he-IL`) for display; `YYYY-MM-DD` for storage.
- **CSS variables**: All theme colors, shadows, radii are in `:root` variables in `style.css:2-18`. Use these instead of hardcoded values.
- **Visibility toggle**: The `.hidden` class (`display: none !important`) is used throughout to show/hide elements.
- **DOM queries**: All DOM element references are cached in constants at the top of `app.js:7-33`.
- **ID generation**: `generateId()` produces short alphanumeric IDs via `Date.now().toString(36)`.
- **No modules**: Everything is in a single script file using global scope. Functions called from HTML `onclick` attributes must remain global.
- **CSV export**: Includes a UTF-8 BOM (`\uFEFF`) for proper Hebrew encoding in Excel.

## Responsive Breakpoints

- **768px**: Single-column layout for cards, charts, forms, and filters
- **480px**: Reduced padding and smaller font sizes

## Potential XSS Note

Transaction descriptions and categories are inserted via `innerHTML` (`app.js:320-336`, `app.js:556-568`). If modifying this code, be aware that user input flows into `innerHTML` without sanitization. Consider using `textContent` or DOM creation methods for any new user-facing content.
