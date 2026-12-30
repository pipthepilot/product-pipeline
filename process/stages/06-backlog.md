# 6. Backlog

**Role:** lead agent · **Output:** `project/backlog.md`, then GitHub issues

1. Break the spec into Epic → Feature → PBI, using the headings in the template. PBI headings must read `### PBI-001 Title`.
2. Each PBI delivers one thing the owner could notice, links to a requirement and has acceptance criteria. Make PBI-001 a thin version that works end to end, is deployed and has every check in `process/defaults.md` running.
3. Tasks are not tracked here. The builder manages its own.
4. Every PBI needs a `Requirement:` line naming a requirement in the approved spec, and every requirement needs a PBI. The pipeline checks this, so no approval is needed.
5. Then create an issue for each item and move the PBIs to Ready on the board (see `process/board.md`).

**New requests later:** a fix, or work the spec already covers, goes straight into `backlog.md`. Anything that changes what the product does goes into the spec first, and the owner approves that.
