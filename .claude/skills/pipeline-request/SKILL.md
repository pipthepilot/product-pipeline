---
name: pipeline-request
description: Turn a new feature request or bug report into approved work.
---

The request: $ARGUMENTS
If it's empty, look for issues in the board's Inbox and shape the oldest one.

1. Repeat the request back in one or two sentences.
2. If it's a fix, or the spec already covers it, add PBIs to `project/backlog.md`, following `process/stages/06-backlog.md`, and carry on as `/pipeline-next` does.
3. If it changes what the product does, update the spec first. Show the owner the change and its effect, and ask them to type `approve spec`.
4. Never reuse a PBI number.
