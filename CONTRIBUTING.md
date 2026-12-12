# Working on this project

The rules for changing this repository. They apply to every change, whoever or whatever makes it.

## What this is

A school management app that runs entirely in the browser: Vue 3, TypeScript, Vite, Vue Router, Dexie (IndexedDB) and Vitest. There is no server. Every record lives in the browser's IndexedDB.

| Where | What is there |
|---|---|
| `src/components/`, `src/views/` | Pages and UI components (`<script setup lang="ts">`) |
| `src/utils/` | Pure logic: grading, terms, subjects, limits, export. No Vue, no Dexie |
| `src/data/` | Reading and writing the database, and the list of sections and classes |
| `src/composables/` | Shared Vue state, such as the session and term in use |
| `src/db.ts` | The database schema and its upgrades |
| `src/data/types.ts` | The shape of every record the database holds |
| `docs/implementation_plan.md` | The original plan. Historical; do not update it |

## Commands

Needs Node 20 or later.

| Command | What it does |
|---|---|
| `npm ci` | Install exactly what the lockfile says |
| `npm run dev` | Start the app for development |
| `npm run test` | Run the unit and component tests |
| `npm run lint` | Lint the source |
| `npm run build` | Type-check and build for production |

## When a change is done

Nothing is called done, ready or finished until it has been tested end to end. All of these, every time:

1. **Tests pass:** `npm run test`. New behaviour comes with tests; changed behaviour has its tests changed to match.
2. **Lint passes:** `npm run lint`.
3. **The build passes:** `npm run build`. This is also the type check.
4. **It works in a real browser,** wherever the change can be seen or used in one. See the next section.

A step that was not run is said so, plainly, in the pull request. "Should work" is not a test result.

A change with nothing to see in a browser (documentation, a pure refactor of tested logic) skips step 4, and the pull request says that it was skipped and why.

## The real-browser check

The component tests run in jsdom, which is not a browser: it has no layout, no canvas, no printing and no real navigation. So anything a user can see or do is also checked in a real browser, by driving the app and not only by looking at it.

There is no end-to-end suite in the repository yet. Until there is, the check is a script written for the change, run with Playwright against Chromium, and kept outside the repository.

What the check covers:

- **The real path.** Do it the way a user would: click, type, pick, save. Seed data straight into the database only to set the scene.
- **The result, not the click.** Read back what is on screen and what is in the database.
- **A reload.** Whatever was saved is still there afterwards.
- **The console.** No errors.
- **Old data,** when the database version changes: build a database as the previous version left it, then open the app on it.
- **The built app,** when the change is about what ships (fonts, assets, anything offline): run against `npm run build` and `npm run preview`, with requests outside the app blocked.
- **Phone width,** when layout changes: check at about 390px as well as desktop.
- **Printing,** when the report card changes.

The pull request says what was checked and what was seen, with the actual values.

## Commits

- **Small and atomic.** One logical change per commit.
- **One line.** No body, no trailers, no footers.
- **Conventional Commits:** `type(scope): summary`, with the scope optional and lowercase, and no full stop at the end. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- **At most 100 characters.**
- **No mention of AI tools or assistants,** and no co-author lines for them. This holds for commits, pull request titles and bodies, issues, comments and files in the repository.

Example: `fix(ranking): give students with the same total the same class position`

## Branches and pull requests

- **One issue, one branch, one pull request.** Branch from `master`, named `type/short-name`, for example `fix/tied-positions`.
- **Small: about 7 to 10 files at most,** tests included. Atomic commits do not make a large pull request acceptable.
- **A bigger issue is split before it is written,** into a sequence of small pull requests that each pass tests, lint and build on their own. Order them so nothing changes for users until the last one. Each says which issue it is part of, and only the last says `Closes #N`.
- **Every pushed branch gets a pull request, straight away.** Pushing without opening one is not finished.
- **Base:** `master`.
- **Title:** the same as the commit message.
- **Assignee:** `r00kieee1`, always.
- **Labels and reviewers:** none.
- **Body:** starts with `Closes #N`, then what changed in plain words, then how it was tested and what was seen. Mention anything a reviewer would not expect.
- **Merging:** only when the owner says so. Use a merge commit, not squash or rebase. Wait for CI to pass first.

### When one branch needs another that is not merged yet

- Build the later branch on top of the earlier one, but still open its pull request against `master`.
- Say in the body which pull request has to merge first.
- Merge in that order. After the earlier ones are in, merge `master` into the later branch if GitHub asks for it, run the tests again, push, and wait for CI before merging.

## Issues

- **Title:** the problem or the feature, in plain words.
- **Body:** `## Problem`, `## Expected behaviour` (numbered, each one checkable), `## Where it shows up` (the files). Add `## To decide` for open questions.
- **Assignee:** `r00kieee1`. No labels.

## Before choosing a convention

If this file does not cover something (a name, a format, a place to put a file), look at how the earlier commits, pull requests, issues and code did it, and do the same. Do not fall back on a tool's default.

## Rules of the product

These were decided by the owner. A change that touches marks, positions, subjects or classes has to keep them.

**A blank mark means absent**
- A test or exam mark left blank means the student did not sit it. It reads "Absent", never `0`. A typed `0` is a score of zero.
- One part absent: the total is what was sat, still out of 100, and the grade follows from it.
- Both parts absent: the two cells read "Absent", the total reads `0` and the grade `F`. The subject still counts as 0 in the total, the average and the class position.
- `isAbsent`, `markLabel` and `clampMark` in `src/utils/grading.ts` are the one place that decides this.

**Class positions**
- Students with the same total share a position, and the next position skips: 90, 90, 70 gives 1, 1, 3.

**Subject limits**
- Each section has one limit on how many subjects a student can have. The defaults are Nursery 10, Primary 12, Secondary 16.
- Only SS-1, SS-2 and SS-3 can have a limit of their own. One with none uses the Secondary limit.
- Lowering a limit never removes subjects a student already has.

**Sections and classes**
- `src/data/sections.ts` is the only list. Nothing else names a section or a class.
- A section or class that is not on the list shows the Not Found page.

**Unsaved marks**
- Marks on screen that differ from what is saved are never dropped without asking: save, discard or stay.

## Principles of the code

Two principles, followed strictly, and three working rules that come with them.

**DRY: one copy of everything**
- Before writing something, look for it. Reuse the function, component, composable or style that already does the job, the way the other screens use it.
- If the second use needs a slightly different shape, extend or extract the existing code. Never write a second copy of the logic.
- Duplication found while working is refactored, not added to. If removing it is outside the issue in hand, open an issue for it.
- In this codebase that means, for example: marks go through `src/utils/grading.ts`, sections and classes through `src/data/sections.ts`, confirmations through `ConfirmDialog`, messages through `showToast`, images through `compressImage`.

**SOLID: each thing has one job and one home**
- **Single responsibility.** A unit does one thing. Rules and calculations live in `src/utils/`, database access in `src/data/`, shared state in `src/composables/`, and a component only shows things and passes on what the user did.
- **Open to extension, closed to modification.** Add behaviour by extending what is there (a new prop, a new option, a new function beside the old one) where the code allows it, instead of rewriting something that works and is tested.
- **Substitution.** Anything that takes the place of another keeps its promises: a new version of a function or component still does everything its callers rely on.
- **Small interfaces.** A component takes the props it needs and no more; a function takes the values it needs, not a whole record it reads one field from.
- **Depend on abstractions.** Components call the functions in `src/data/` and `src/utils/`; they do not reach into the database or repeat a rule themselves.
- For every new responsibility, be able to say where it lives and why there.

**Stay inside the issue**
- A change does what its issue asks and nothing else. Work that belongs to another issue, even in the same file, even if it is cheap, goes into that issue or a new one.

**Moving code keeps its behaviour**
- When code is extracted or moved, list everything the old code also did (what it reset, what it saved, what it showed, its labels for screen readers) and keep each one, with a test.

**Write code like the code around it**
- Match the naming, the idiom and the amount of commenting of the file being changed.

## Rules of the code

- **The database.** Never edit a `db.version(...)` that has shipped. Add a new version with an `upgrade`, and check it against data from the version before.
- **Pure logic goes in `src/utils/`,** with no Vue and no Dexie, so it can be tested directly.
- **Database access goes in `src/data/`,** not in components.
- **Tests sit beside the file they test,** named `*.test.js`. A test name says what the app does, in plain words.
- **Comments say why,** not what the next line does.
- **Nothing is fetched from the internet to make the app work or look right.** Fonts and images ship with the app or are stored in it.
