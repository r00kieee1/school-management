# School Management System — Comprehensive Improvement Plan

> [!NOTE]
> **Historical document.** This is the original plan, written in September 2026, and it is kept as a record of how the project was built. It is not kept up to date: file names below are as they were at the time (several `.js` files have since moved to TypeScript), and later work such as terms and sessions (PRs #29 to #33) is not covered here.

## Status

18 of the 19 planned improvements are merged. The remaining one is PR 19, the component tests.

| # | Branch | Outcome |
|---|--------|---------|
| 1 | `fix/clamp-negative-marks` | Merged in #13 |
| 2 | `fix/db-schema-harmonize` | Merged in #12 |
| 3 | `fix/style-pollution` | Merged in #11 |
| 4 | `fix/recalculate-rank-on-delete` | Merged in #10 |
| 5 | `feat/design-system` | Merged in #15 |
| 6 | `feat/breadcrumb-navigation` | Merged in #16 |
| 7 | `feat/homepage-dashboard` | Merged in #17 |
| 8 | `feat/grade-badge-contrast` | Merged in #18 |
| 9 | `feat/student-profile-card` | Merged in #19 |
| 10 | `feat/class-search-filter-sort` | Merged in #20 |
| 11 | `feat/toast-confirm-modals` | Merged in #21 |
| 12 | `feat/contextual-subjects` | Merged in #22 |
| 13 | `feat/remove-row-dedup-subjects` | Merged in #23 |
| 14 | `feat/report-card-print-export` | Merged in #24 |
| 15 | `feat/image-compression` | Merged in #25 |
| 16 | `feat/404-route` | Merged in #26 |
| 17 | `refactor/composition-api` | Merged in #27 (as `refactor/composition-api-ts`) |
| 18 | `chore/cleanup-scaffold` | Merged in #14 (as `chore/cleanup-scaffold-readme-ci`) |
| 19 | `test/expand-coverage` | Not done: no component tests yet |

---

Apply 19 improvements across UI, features, and codebase quality. Each improvement maps to **one atomic PR** (one branch → one commit → one merged PR), executed sequentially so each PR builds cleanly on top of the last.

> [!IMPORTANT]
> All 19 PRs will be executed in the order listed below. Each branch is named after the improvement and squash-merged into `master` before the next begins.

## User Decisions (Design)

| # | Question | Decision |
|---|----------|----------|
| 1 | Report card school branding | Store school **name + logo URL/path** in a `schoolSettings` Dexie table. The image file itself is NOT stored in the DB — only the URL string. A settings page (or modal) lets admins enter the school name and paste a logo URL. |
| 2 | Composition API refactor | Migrate to `<script setup lang="ts">` **with TypeScript** at the same time. Add `vue-tsc` + `typescript` as dev deps. Convert relevant `.js` utils to `.ts`. |
| 3 | Breadcrumb placement | Render `<Breadcrumb>` **inside the header bar**, below the title row. |

---

## Execution Order & Branch Map

| # | Branch | Area | Description |
|---|--------|------|-------------|
| 1 | `fix/clamp-negative-marks` | Bug | Prevent negative test/exam marks in `clampMark` |
| 2 | `fix/db-schema-harmonize` | Bug | Fix Dexie schema to match actual field names; drop unused `scores` table |
| 3 | `fix/style-pollution` | Bug | Scope `StudentPage` and `ClassPage` styles to prevent leakage |
| 4 | `fix/recalculate-rank-on-delete` | Bug | Recalculate class rankings after student deletion |
| 5 | `feat/design-system` | UI | Global CSS vars, typography, color palette, design tokens |
| 6 | `feat/breadcrumb-navigation` | UI | Dynamic `<Breadcrumb>` component wired into all pages |
| 7 | `feat/homepage-dashboard` | UI | Dashboard with stat cards and section cards |
| 8 | `feat/grade-badge-contrast` | UI | Accessible grade badge pills replacing raw text colors |
| 9 | `feat/student-profile-card` | UI | Student detail view with profile card (photo, DOB, allergy, rank) |
| 10 | `feat/class-search-filter-sort` | UI | Search bar + sort options + view toggle on ClassPage |
| 11 | `feat/toast-confirm-modals` | UI | Custom toast notifications + accessible confirm dialog |
| 12 | `feat/contextual-subjects` | Feature | Section-aware subject lists (Nursery / Primary / Secondary) |
| 13 | `feat/remove-row-dedup-subjects` | Feature | Delete subject row button + disable already-selected subjects |
| 14 | `feat/report-card-print-export` | Feature | Print report card + Export CSV for class rosters |
| 15 | `feat/image-compression` | Feature | Canvas-based passport photo compression (≤50 KB) |
| 16 | `feat/404-route` | Feature | Catch-all 404 view + graceful unknown-route handling |
| 17 | `refactor/composition-api` | Refactor | Migrate all components to `<script setup>` + composables |
| 18 | `chore/cleanup-scaffold` | Chore | Delete unused `HomeView.vue`, `AboutView.vue`; reorganize views vs components |
| 19 | `test/expand-coverage` | Test | Add `@vue/test-utils` component tests for ClassPage validations, score saving, ranking |

---

## Proposed Changes by PR

---

### PR 1 — `fix/clamp-negative-marks`

#### [MODIFY] `src/utils/grading.js`
- Update `clampMark` to use `Math.max(0, Math.min(mark, max))`.

#### [MODIFY] `src/utils/grading.test.js`
- Add test cases for negative mark inputs (e.g., `-5` clamped to `0`).

---

### PR 2 — `fix/db-schema-harmonize`

#### [MODIFY] `src/db.js`
- Replace `name` index with `fullName`.
- Remove unused `scores` table declaration.
- Add `position` to the `students` schema.

---

### PR 3 — `fix/style-pollution`

#### [MODIFY] `src/components/StudentPage.vue`
- Change `<style>` to `<style scoped>`.

#### [MODIFY] `src/components/ClassPage.css`
- Remove or namespace the global `input { width: 60%; left: 10%; margin-top: 20px; }` block so it only applies inside the form container.

---

### PR 4 — `fix/recalculate-rank-on-delete`

#### [MODIFY] `src/components/ClassPage.vue`
- After `db.students.delete(id)`, call a shared `rankStudents` utility and update each remaining student's `position`.

---

### PR 5 — `feat/design-system`

#### [NEW] `src/assets/main.css`
- Define `:root` CSS variables: `--color-primary`, `--color-primary-hover`, `--color-surface`, `--color-surface-alt`, `--color-text`, `--color-text-muted`, `--color-border`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--shadow-sm`, `--shadow-md`, `--font-body`.
- Import Google Fonts (Inter).
- Global reset and base body styles.

#### [MODIFY] `src/main.js`
- Import `./assets/main.css`.

#### [MODIFY] `src/App.vue`
- Replace hardcoded hex values with CSS variables.
- Update header layout with consistent padding, font, and shadow.

#### [MODIFY] `src/components/HomePage.vue`
- Update button styles to use CSS variables and smooth transitions.

#### [MODIFY] `src/components/ClassPage.css`
- Replace all hardcoded hex values with CSS variables.

#### [MODIFY] `src/components/StudentPage.vue`
- Replace `#42b983` buttons with CSS variable-based styling.

---

### PR 6 — `feat/breadcrumb-navigation`

#### [NEW] `src/components/ui/Breadcrumb.vue`
- Accepts a `crumbs` prop: `[{ label, to }]`. Renders clickable `<router-link>` chain with `›` separators. Final item is not a link.

#### [MODIFY] `src/App.vue`
- Add `<Breadcrumb>` below the header.
- Compute crumbs from `$route` params.

---

### PR 7 — `feat/homepage-dashboard`

#### [MODIFY] `src/components/HomePage.vue`
- Fetch total student count from Dexie.
- Fetch per-section student counts.
- Display stat cards (Total Students, Total Classes, Sections).
- Replace plain buttons with rich section cards (icon, name, student count, "View Classes →").

---

### PR 8 — `feat/grade-badge-contrast`

#### [NEW] `src/components/ui/GradeBadge.vue`
- Accepts a `grade` prop. Renders a styled pill with WCAG-AA background + text combos.

#### [MODIFY] `src/components/StudentPage.vue`
- Replace the inline `:style="{ color: result.gradeColor }"` grade cell with `<GradeBadge :grade="result.grade" />`.

#### [MODIFY] `src/utils/grading.js`
- `gradeFor()` no longer needs to return `gradeColor`. Remove it (or keep as a fallback) — the badge component owns color mapping.

---

### PR 9 — `feat/student-profile-card`

#### [NEW] `src/components/ui/StudentProfileCard.vue`
- Renders: passport photo, full name, DOB/age, gender, blood group, allergy alert badge (conditional), guardian name + click-to-call phone link, class position badge.

#### [MODIFY] `src/components/StudentPage.vue`
- Add `<StudentProfileCard :student="student" />` above the marks table.
- Fetch and bind `student.position`.

---

### PR 10 — `feat/class-search-filter-sort`

#### [MODIFY] `src/components/ClassPage.vue`
- Add search `<input>` bound to a `searchQuery` ref.
- Add sort `<select>` (A–Z, Z–A, Rank, Gender).
- Add a view toggle button (list / grid).
- Replace list items with a conditional card grid for grid view.
- All changes as computed filtered/sorted list, no changes to Dexie data.

---

### PR 11 — `feat/toast-confirm-modals`

#### [NEW] `src/components/ui/ToastNotification.vue`
- Fixed-position toast container. Accepts: `message`, `type` (success/error/info). Auto-dismisses after 3s.

#### [NEW] `src/components/ui/ConfirmDialog.vue`
- Accessible modal with overlay. `confirm/cancel` events.

#### [MODIFY] `src/App.vue`
- Mount `<ToastNotification>` globally (via provide/inject or a simple event bus).

#### [MODIFY] `src/components/ClassPage.vue`
- Replace `window.confirm()` with `<ConfirmDialog>`. Replace implicit success feedback with toast.

#### [MODIFY] `src/components/StudentPage.vue`
- Replace `window.alert()` with toast notifications.

---

### PR 12 — `feat/contextual-subjects`

#### [NEW] `src/utils/subjects.js`
- Exports `getSubjectsForSection(sectionName)` returning the correct subject list.

#### [MODIFY] `src/components/StudentPage.vue`
- Replace the hardcoded `subjects` array with `getSubjectsForSection(sectionName)`.

---

### PR 13 — `feat/remove-row-dedup-subjects`

#### [MODIFY] `src/components/StudentPage.vue`
- Add "✕" delete button per subject row.
- In each row's `<select>`, filter out subjects already selected in other rows.

---

### PR 14 — `feat/report-card-print-export`

#### [MODIFY] `src/db.js`
- Add `schoolSettings` table: `'id, name, logoUrl'`.
- Only the URL/path string is stored — never raw image data.

#### [NEW] `src/components/ui/ReportCard.vue`
- Print-optimized A4 layout: school logo (`<img>` from `logoUrl`), school name, student info, results table, total, position, footer.
- Uses `@media print` CSS to hide the rest of the app.

#### [NEW] `src/views/SettingsView.vue`
- Simple settings page for admin: text input for school name, URL/path input for logo. Reads/writes `schoolSettings` table (id=1, upsert).

#### [MODIFY] `src/components/StudentPage.vue`
- Add "🖨 Print Report Card" button → shows `<ReportCard>` overlay → `window.print()`.
- Add "📥 Export CSV" button → downloads a `.csv` of the student's scores.

#### [NEW] `src/utils/export.js`
- `exportStudentCSV(student, results)` utility.

---

### PR 15 — `feat/image-compression`

#### [MODIFY] `src/components/ClassPage.vue`
- Replace the direct `FileReader.readAsDataURL()` preview with a canvas-based compress step (max 300×300px, JPEG 80%).

#### [NEW] `src/utils/imageUtils.js`
- `compressImage(file, maxWidth, maxHeight, quality)` → returns a `Promise<string>` (base64).

---

### PR 16 — `feat/404-route`

#### [NEW] `src/views/NotFoundView.vue`
- Styled 404 page with "Go Home" button.

#### [MODIFY] `src/router/index.js`
- Add catch-all route `{ path: '/:pathMatch(.*)*', component: NotFoundView }`.
- Validate `sectionName` param and redirect to `/` if unknown.

---

### PR 17 — `refactor/composition-api`

#### Install `typescript` + `vue-tsc` as dev dependencies.

#### [NEW] `tsconfig.json` + `tsconfig.app.json`
- Standard Vue 3 TypeScript config.

#### [MODIFY] `vite.config.js` → `vite.config.ts`
- Add `vue-tsc` check step.

#### [MODIFY] `src/mixins/validationMixin.js` → [DELETE]
#### [NEW] `src/composables/useGrading.ts`
- Fully typed composable exporting `validateTestMark`, `validateExamMark`, `calculateTotalAndGrade`.

#### [MODIFY] `src/utils/grading.ts` + `src/utils/subjects.ts` + `src/utils/export.ts` + `src/utils/imageUtils.ts`
- Convert util files to `.ts` with full type annotations.

#### [MODIFY] All `*.vue` components
- Convert from Options API (`export default {}`) to `<script setup lang="ts">` syntax.
- Replace mixin usage with composable import.
- Add prop types and emits types.

---

### PR 18 — `chore/cleanup-scaffold`

#### [DELETE] `src/views/HomeView.vue`
#### [DELETE] `src/views/AboutView.vue`
- These are unused Vite scaffold files.

---

### PR 19 — `test/expand-coverage`

#### Install `@vue/test-utils` and `jsdom` as dev dependencies.

#### [NEW] `src/components/ClassPage.test.js`
- Test: form validation blocks save on empty required fields.
- Test: student appears in list after save.

#### [NEW] `src/components/StudentPage.test.js`
- Test: score save triggers rank recalculation.
- Test: invalid mark (null subject) shows alert.
- Test: negative marks are clamped to 0.

---

## Verification Plan

### Automated Tests
```bash
npm test          # Vitest unit tests (all PRs)
npm run lint      # ESLint (all PRs)
npm run build     # Vite production build to catch import/compile errors
```

### Manual Verification
- Spin up `npm run dev` and walk through all pages after each PR.
- Test student add/edit/delete workflow end-to-end.
- Verify print report card triggers browser print dialog.
- Verify CSV download works.
- Verify breadcrumbs update on each navigation step.
- Verify 404 page appears on unknown routes.
