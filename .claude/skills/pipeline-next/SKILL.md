---
name: pipeline-next
description: Carry on with the product pipeline from its current stage until the next approval.
---

1. Run `node scripts/pipeline.mjs status`.
2. If it's waiting for the owner, give them the summary that the stage file asks for and end with the exact words to type. Then stop.
3. Otherwise follow the current stage's file, using the subagent for its role. Run the status command again and carry on until you reach an approval, a question only the owner can answer, or three failed attempts.
