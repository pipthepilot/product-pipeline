---
name: pipeline-request
description: Turn a new feature request or bug report into approved work.
---

The request: $ARGUMENTS
If it's empty, look for issues in the board's Inbox and shape the oldest one.

1. Repeat the request back in one or two sentences.
2. Say whether it changes the spec or design. If it does, update those documents first; they'll need approving again.
3. Add PBIs to `project/backlog.md`, following `process/stages/06-backlog.md`. Never reuse a PBI number.
4. Show the owner what was added and its effect, and ask them to type `approve backlog` (after `approve spec` or `approve design` if those changed).
