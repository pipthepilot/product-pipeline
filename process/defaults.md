# Default stack

Use this for web apps unless the plan gives a reason not to.

| Part | Default |
|---|---|
| Language | TypeScript, strict mode. Use the newest version that the linter supports: in December 2026 that meant 6.0, not 7 |
| App | Next.js and React, in `app/` |
| Data and sign-in | Supabase, EU or UK region. Leave out if the app has no saved data |
| Hosting | Netlify: `main` is live, `dev` is the test address |
| Tests | Vitest for logic, Playwright for journeys |

`app/package.json` must provide these scripts, because the guard rails and GitHub run them:

- `check`: every code check below, then unit tests
- `build`: production build
- `test:e2e`: Playwright journeys. Its configuration must start the app itself
- `test:speed`: Lighthouse against the production build

## Code quality checks

Copy the settings from `process/quality/` into `app/`, including the hidden files. They have been tested together on a Next.js app.

| Tool | Stops |
|---|---|
| Prettier | Inconsistent formatting |
| ESLint | Likely bugs, and code that's too long, too nested or too complex |
| TypeScript | Mismatched data |
| Knip | Unused files, code and packages |
| jscpd | Copied and pasted code, above 3% |
| Lighthouse | Slow or inaccessible pages |

```json
"format": "prettier --write .",
"check": "prettier --check . && eslint . --max-warnings 0 && tsc --noEmit && knip && jscpd . && vitest run",
"test:speed": "lhci autorun"
```

Packages: `eslint @eslint/js typescript-eslint eslint-config-next prettier knip jscpd @lhci/cli vitest`.

In `lighthouserc.json`, list the pages named in the plan and set its speed targets. The limits may be tightened. Loosening one, or switching a rule off, needs a reason in `plan.md`, which the code reviewer checks and the owner is told about at Preview. For another stack, use equivalent tools behind the same command names.

Confirm current versions, prices and free-tier limits during Plan.
