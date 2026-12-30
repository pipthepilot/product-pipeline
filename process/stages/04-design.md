# 4. Design ✋

**Role:** designer · **Output:** `project/design-brief.md`, `project/design.md`, `project/prototype-feedback.md`, `prototype/`

1. **Brief.** Agree the tone, products the owner likes, and what it must not feel like. Ask for references: designs made without them come out generic.
2. **Flows.** Every screen and state: empty, loading, error, first use, returning.
3. **Directions.** Two or three genuinely different looks for one key screen. The owner chooses. Skip this if a design system already exists.
4. **System.** Record colours, type, spacing and components in `design.md`.
5. **Prototype.** Build the main journey in `prototype/` with 20 to 30 real items of content, at the level of the person who'll try it, so they can go round more than once. It must work on a phone.
6. **Independent check.** The reviewer uses the prototype as a real person would and compares it with every requirement in the spec that it covers, plus every past complaint. The designer fixes what's found. Repeat until it passes. Record it in `prototype-check.md`, with the version from `node scripts/pipeline.mjs prototype-version`. Any change to the prototype cancels the pass.
7. **Let the owner use it.** Open it for them (`open prototype/index.html` on a Mac), say what to try, and list the choices you made for them. Record their reactions word for word in `prototype-feedback.md`. Revise until they'd use it again. Update the spec if the product changes; it will need approving again.

Don't write more content or app code before this is approved.

**Approval:** the owner types `approve design`.
