# 5. Plan

**Role:** builder · **Output:** `project/plan.md`

1. Start from `process/defaults.md`. Explain any change.
2. Record the architecture, data model, hosting, running cost, and how privacy and secrets are handled.
3. Say how each requirement will be tested.
4. Set speed targets for the pages that matter, on a phone. Start from the limits in `process/quality/lighthouserc.json`. Include how much data the app should cope with.
5. Say how a release is undone.

**Passes when** cost, hosting and personal data are explained in plain language. If the plan costs more than £10 a month, sends personal data to a service the spec doesn't mention, or can't meet a requirement, ask the owner before carrying on. Otherwise carry on, and summarise it at Preview.
