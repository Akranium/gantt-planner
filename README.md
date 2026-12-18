# Mapplan - Gantt Chart Project Planner

Plan a project as a Gantt chart in your browser. Live at
[mapplan.vercel.app](https://mapplan.vercel.app).

## Features

- Add, edit and delete tasks with start/end dates and progress
- Gantt timeline with day, week and month zoom, weekends and a today line
- Drag bars to move tasks, drag their ends to resize, click to edit
- Drag the small triangle under a bar to set its progress (in steps of 5%)
- Task dependencies shown as arrows (red when a task starts too early)
- Saved automatically in your browser (localStorage)
- Export and import projects as JSON files
- Light and dark mode, following your system setting

There is no server: all data stays in your browser. Export a JSON backup if
you clear your browser data or switch devices.

## Dates

Dates are stored as `YYYY-MM-DD` strings. **End dates are exclusive**: a task
from 2026-07-01 to 2026-07-02 lasts one day.

## Development

```bash
npm install
npm run dev          # start the dev server
npm test             # run unit tests (Vitest)
npm run build        # type-check and build for production
npm run lint         # ESLint
npm run format       # format with Prettier
```

## Project structure

| Folder            | Contents                                            |
| ----------------- | --------------------------------------------------- |
| `src/types/`      | Data types (`Project`, `Task`)                      |
| `src/state/`      | The reducer: every change to the project            |
| `src/storage/`    | localStorage saving, JSON import/export, validation |
| `src/utils/`      | Pure, tested logic: dates, timeline scale, deps     |
| `src/components/` | React components                                    |
| `src/data/`       | Sample project shown on first visit                 |
