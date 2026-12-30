# Product pipeline

A reusable way to take a product from an objective to a tested release with AI agents. You approve the decisions; the agents do the work in between.

Objective → Research → Spec ✋ → Design ✋ → Plan → Backlog → Build → Verify → Preview ✋ → Release

## Start a project

You need Git, Node 20 or later, the [GitHub CLI](https://cli.github.com) and Claude Code.

1. On GitHub, choose **Use this template → Create a new repository**, then clone it.
2. In its folder, create the test branch: `git checkout -b dev && git push -u origin dev`
3. Create the board: `gh auth refresh -s project`, then `scripts/setup-github.sh`
4. Protect `main` in **Settings → Rules → Rulesets**: require a pull request, and require the `checks` status check. Private repositories need GitHub Pro for this.
5. Open Claude Code in the folder and choose to trust it when asked. The guard rails are ignored in a folder you haven't trusted. To test them, type `approve spec`: Claude should tell you it was not recorded, because there's nothing to approve yet.
6. Type `/pipeline-start` followed by your objective.

## What you type

| Type this | To |
|---|---|
| `/pipeline-start <objective>` | Begin a new product |
| `/pipeline-next` | Carry on, without stopping, until your next decision |
| `/pipeline-status` | See where things are |
| `/pipeline-request <idea or bug>` | Add new work |
| `approve spec`, `approve design`, `approve preview` | Approve. Send it as a message on its own |

You release by merging the pull request on GitHub.

## What is enforced, and what is only an instruction

**Enforced in Claude Code**
- Approvals are recorded only from your own message, and are cancelled if the approved document changes.
- App code can't be written with the file tools before the spec and design are approved.
- Work carries on between approvals. A turn can't normally end until the next approval, or until the agent says what it needs from you.
- A prototype can't be approved, or a turn that changed it end, until that exact version has a recorded pass from an independent check.
- Every PBI must come from the approved spec, and every requirement must have a PBI.
- Common commands for pushing to `main`, merging or deploying to production are blocked.
- A turn that changed the app can't normally end while its checks fail. These cover formatting, linting, complexity, unused and duplicated code, types and unit tests.

**Enforced by GitHub**, once `main` is protected
- Nothing reaches `main` unless this exact version was verified, its code was reviewed and you approved its preview.
- The code checks, the user journeys and the speed limits must all pass.

**Instructions only**
- Everything else in `AGENTS.md`, such as building no extras, and using a separate agent for the checks. The pipeline can see that a check was recorded, not who did it.

The command blocks catch mistakes, not a determined attempt to get round them. Protecting `main` is the real safeguard, so don't skip step 4.

## Using other AI tools

The process is in plain files, and `AGENTS.md` is the starting point for any agent. The `.claude` folder only connects it to Claude Code. With another tool, its guard rails don't apply: record approvals yourself in a terminal with `node scripts/pipeline.mjs approve spec`. The GitHub checks still work.

## Improving the process

Each project records where you had to step in, in `project/lessons.md`. Make lasting fixes in this template so the next project benefits. Existing projects don't update themselves.

Test the pipeline with `node --test tests/*.test.mjs`.
