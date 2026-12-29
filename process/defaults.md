# Default stack

Use this for web apps unless the plan gives a reason not to.

| Part | Default |
|---|---|
| Language | TypeScript, strict mode |
| App | Next.js and React, in `app/` |
| Data and sign-in | Supabase, EU or UK region. Leave out if the app has no saved data |
| Hosting | Netlify: `main` is live, `dev` is the test address |
| Tests | Vitest for logic, Playwright for journeys |

`app/package.json` must provide these scripts, because the guard rails and GitHub run them:

- `check`: lint, type check and unit tests
- `build`: production build
- `test:e2e`: Playwright journeys. Its configuration must start the app itself

Confirm current versions, prices and free-tier limits during Plan.
