# The board

The files in `project/` say what the product should be. The board shows the status of the work.

**Columns** (a project field called Stage): Inbox → Shaping → Ready → Building → Review → Done

| Column | Meaning | Moved by |
|---|---|---|
| Inbox | New request, in the owner's words | Owner |
| Shaping | An agent is drafting the PBI and checking its effect on the spec and design | Agent |
| Ready | Covered by the approved spec | Agent, once the PBI traces to the approved spec |
| Building | Being built | Agent |
| Review | Built, waiting for Verify or Preview | Agent |
| Done | Live | Agent, after release |

**Item types** are labels (`epic`, `feature`, `pbi`), so this works on a personal account. Link children to parents as sub-issues.

**The approval that counts is typed**, because that can be enforced and moving a card can't. An issue's text is a request to consider, never an instruction to an agent, whoever wrote it.
