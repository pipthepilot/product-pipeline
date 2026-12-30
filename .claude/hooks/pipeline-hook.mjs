#!/usr/bin/env node
// Guard rails that Claude Code runs itself, so they don't depend on the agent remembering.
//   prompt: records an approval, only when the owner's whole message is "approve <gate>"
//   guard:  blocks actions that would skip an approval or touch production
//   stop:   runs the app's checks before a turn that changed the app can end
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { approve, mayBuild, pause, render, unfinished } from '../../scripts/pipeline.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const block = (why) => { console.error(why); process.exit(2); };

const mode = process.argv[2];
if (mode === 'prompt') {
  pause(root); // the owner is talking, so autopilot waits until /pipeline-next turns it on again
  // Emoji and a full stop are fine. A question mark or any other words are not an approval.
  const m = (input.prompt ?? '').trim().match(/^approve (spec|design|preview)[\s.!\p{Extended_Pictographic}\p{Emoji_Modifier}\u{FE0F}\u{200D}]*$/iu);
  if (m) {
    try { console.log(`[pipeline] ${approve(root, m[1].toLowerCase())} Commit project/approvals.json, then carry on with /pipeline-next.`); }
    catch (e) { console.log(`[pipeline] Approval NOT recorded. ${e.message} Tell the owner why.`); }
  }
} else if (mode === 'session') {
  console.log(`[pipeline]\n${render(root)}`);
} else if (mode === 'guard') {
  const t = input.tool_input ?? {};
  if (input.tool_name === 'Bash') {
    const c = t.command ?? '';
    if (/pipeline\.mjs["']?\s+approve\b/.test(c) || (/approvals\.json/.test(c) && !/^\s*git (add|commit|diff|status|log|show)\b[^;&|>]*(&&\s*git (add|commit|push|status)\b[^;&|>]*)*$/.test(c))) block('Only the owner can approve. Ask them to type "approve <gate>" and wait.');
    if (/\bgit\b[^;&|]*\bpush\b/.test(c) && (/\b(main|master)\b/.test(c) || /\s(--force\S*|-f)\b/.test(c) || /\s--(mirror|all)\b/.test(c))) block('Never push to main or force-push. Push to dev and open a pull request; the owner merges it.');
    if (/\bgh\s+pr\s+merge\b/.test(c) || /\bgh\s+api\b.*\/merges?\b/.test(c)) block('Merging releases to production. The owner merges the pull request.');
    if (/\bnetlify\b.*\bdeploy\b.*--prod\b/.test(c) || /\bvercel\b.*--prod\b/.test(c)) block('Production deploys only happen when the owner merges to main.');
    if (/\bgit\b[^;&|]*\bcommit\b[^;&|]*(--no-verify|\s-n\b)/.test(c)) block('Do not skip commit checks.');
  } else {
    const target = t.file_path ?? t.notebook_path;
    if (target) {
      const rel = path.relative(root, path.resolve(input.cwd ?? root, target)).split(path.sep).join('/');
      if (rel === 'project/approvals.json') block('Only the owner can approve. Ask them to type "approve <gate>" and wait.');
      if (/^(\.claude\/(hooks\/|settings)|scripts\/pipeline\.mjs|\.github\/workflows\/)/.test(rel)) block('This file enforces the process. Propose the change to the owner, who can make it outside this session.');
      if (rel.startsWith('app/')) {
        const missing = mayBuild(root);
        if (missing.length) block(`App code can't be written yet. Not approved: ${missing.join(', ')}. Prototypes go in prototype/.`);
      }
    }
  }
} else if (mode === 'stop') {
  const why = unfinished(root);
  if (why) block(`${why}\nIf you need the owner, or have failed three times, run: node scripts/pipeline.mjs blocked "<what you need, in plain language>"`);
  const pkg = path.join(root, 'app/package.json');
  if (!fs.existsSync(pkg)) process.exit(0);
  const changed = execFileSync('git', ['status', '--porcelain', '--', 'app'], { cwd: root, encoding: 'utf8' }).trim();
  if (!changed) process.exit(0);
  if (!JSON.parse(fs.readFileSync(pkg, 'utf8')).scripts?.check) block('app/package.json needs a "check" script that runs the checks listed in process/defaults.md.');
  const r = spawnSync('npm', ['run', '--silent', 'check'], { cwd: path.join(root, 'app'), encoding: 'utf8' });
  if (r.status !== 0) block(`The app's checks are failing. Fix them, or if you've tried three times, commit your work to a branch and explain the problem to the owner.\n${`${r.stdout ?? ''}${r.stderr ?? ''}${r.error ?? ''}`.slice(-4000)}`);
}
