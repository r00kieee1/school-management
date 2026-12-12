# School Management

A school records app that runs entirely in the browser. It keeps classes, students and scores, works out grades and class positions, and prints report cards. Data is stored on the device in IndexedDB, so there is no server and no login.

## Features

- **Sections and classes** for Nursery, Primary and Secondary, each with its own subject list
- **Student profiles** with a passport photo (compressed on upload), date of birth and allergies
- **Scores per term**: test (40) and exam (60) marks for each subject, across three terms and any session
- **Absences**: a mark left blank means the student did not sit that test or exam and reads "Absent"; a 0 is a score of zero
- **Grades and class positions**, worked out again whenever scores change or a student is removed
- **Report cards** with the school's name and logo, for one term or the session so far, ready to print
- **CSV export** of a student's results
- **Backup**: export everything the school has in the app to one file, and import it back

## Run it

Needs Node 20 or later.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Type-check and build for production |
| `npm run test` | Run the unit tests |
| `npm run lint` | Lint the source |

## Working on it

The rules for changing this repository, including how a change is tested before it counts as done, are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Built with

Vue 3, TypeScript, Vite, Vue Router, Dexie and Vitest.

This is a rebuild of an earlier plain HTML, CSS and JavaScript version, [Report-system](https://github.com/r00kieee1/Report-system). The original plan for the rebuild is in [docs/implementation_plan.md](docs/implementation_plan.md).
