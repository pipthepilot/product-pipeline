---
name: pipeline-next
description: Carry on with the product pipeline from its current stage until the next approval.
---

1. Run `node scripts/pipeline.mjs run`. This turns on autopilot and shows the current stage.
2. If it's waiting for the owner, give them the summary that the stage file asks for, in plain language, ending with the exact words to type. Then stop.
3. Otherwise follow the current stage's file, using the subagent for its role, and carry on from stage to stage until you reach an approval. Don't stop to report progress or ask whether to continue.
4. If only the owner can settle something, or you've failed three times, run `node scripts/pipeline.mjs blocked "<what you need>"`, then ask them.
