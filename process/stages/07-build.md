# 7. Build

**Role:** builder · **Output:** `app/`, `project/progress.md`, `project/evidence/`

For each PBI, in order:

1. Work on `dev` or a branch from it. Move the card to Building.
2. Write a failing test for each acceptance criterion, then the code.
3. Run `npm run check` in `app/`, and `npm run test:speed` if a page changed. Save the output, and a screenshot of any screen you changed, in `project/evidence/`.
4. The reviewer checks the PBI against its acceptance criteria in the running app. Fix what it finds.
5. Commit, push, and tick the PBI in `progress.md` as `- [x] PBI-001 …` with a link to the evidence. Move the card to Review.

**Rules**
- Build only what the PBI says. Put other ideas in `lessons.md` as suggestions.
- After three failed attempts at the same problem, stop and explain it to the owner.
- Never weaken a test, a lint rule or a speed limit to make it pass, or silence one with a comment.
- Leave the code you touch simpler than you found it, but don't restructure code the PBI doesn't need.
- Content must follow the domain pack. Facts come from its trusted data.
