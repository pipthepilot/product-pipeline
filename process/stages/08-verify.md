# 8. Verify

**Role:** independent reviewer, plus domain reviewer for content · **Output:** `project/verification.md`

The reviewer must start fresh: give it the spec, design, domain pack and app, never the builder's explanation.

1. Run every check yourself. Don't trust recorded results.
2. Test each acceptance criterion in the running app, as a user would.
3. Test every past complaint listed in the objective.
4. Compare screenshots with the approved design at phone and desktop size. Check keyboard use, contrast and labels.
5. Check content against the domain pack's test set.
6. Check for exposed secrets, missing access control and unsafe input.
7. Report only gaps that affect correctness, safety or the approved design. Leave out style preferences.

Record `App version:` from `node scripts/pipeline.mjs app-version`, and `Verdict: PASS` or `Verdict: FAIL`. The lead agent writes the report from the reviewers' findings and may not soften them.

**If it fails,** go back to Build. After three rounds, stop and tell the owner. Any change to the app cancels the pass.
