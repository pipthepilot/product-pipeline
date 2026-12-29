# 6. Backlog ✋

**Role:** lead agent · **Output:** `project/backlog.md`, then GitHub issues

1. Break the spec into Epic → Feature → PBI, using the headings in the template. PBI headings must read `### PBI-001 Title`.
2. Each PBI delivers one thing the owner could notice, links to a requirement and has acceptance criteria. Make PBI-001 a thin version that works end to end, is deployed and has every check in `process/defaults.md` running.
3. Tasks are not tracked here. The builder manages its own.
4. **Approval:** the owner types `approve backlog`.
5. After approval, create an issue for each item and move the PBIs to Ready on the board (see `process/board.md`).

**New requests later:** add PBIs to `backlog.md`. That cancels the old approval, so the owner approves the addition before it's built. If the request changes the product, update the spec first.
