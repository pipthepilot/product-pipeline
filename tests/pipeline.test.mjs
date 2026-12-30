import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function repo() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pipeline test ')));
  for (const d of ['scripts', 'process', '.claude', '.gitignore']) fs.cpSync(path.join(source, d), path.join(root, d), { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: root });
  const cli = (...a) => { const r = spawnSync('node', ['scripts/pipeline.mjs', ...a], { cwd: root, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
  const hook = (mode, input) => { const r = spawnSync('node', ['.claude/hooks/pipeline-hook.mjs', mode], { cwd: root, encoding: 'utf8', input: JSON.stringify({ cwd: root, ...input }) }); return { code: r.status, out: r.stdout + r.stderr }; };
  const write = (f, t) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), t); };
  const say = (prompt) => hook('prompt', { prompt });
  const edit = (f) => hook('guard', { tool_name: 'Write', tool_input: { file_path: path.join(root, f) } }).code;
  const bash = (command) => hook('guard', { tool_name: 'Bash', tool_input: { command } }).code;
  const now = () => cli('status').out.match(/Now: (.*?)\./)?.[1];
  return { root, cli, write, say, edit, bash, now, hook };
}
const PKG = JSON.stringify({ scripts: { check: 'x', build: 'x', 'test:e2e': 'x', 'test:speed': 'x' } });
const fill = (r, ...names) => names.forEach((n) => r.write(`project/${n}.md`, `# ${n}\nreal content\n${n === 'spec' ? '### R1 First\n### R2 Second\n' : ''}`));
const pbi = (n, req) => `### PBI-00${n} Thing\nRequirement: ${req}\n`;
const BACKLOG = pbi(1, 'R1') + pbi(2, 'R2');
function design(r) {
  fill(r, 'design-brief', 'design', 'prototype-feedback'); r.write('prototype/index.html', 'v1');
  r.write('project/prototype-check.md', `Prototype version: ${r.cli('prototype-version').out.trim()}\nVerdict: PASS\n`);
}
function toBuild(r) {
  r.cli('start', 'Demo');
  fill(r, 'objective', 'research', 'spec'); r.say('approve spec');
  design(r); r.say('approve design');
  fill(r, 'plan'); r.write('project/backlog.md', BACKLOG);
}

test('a project runs from objective to live, stopping at each approval', () => {
  const r = repo();
  assert.equal(r.now(), 'Not started');
  r.cli('start', 'Demo');
  assert.equal(r.now(), 'Objective');
  fill(r, 'objective'); assert.equal(r.now(), 'Research');
  fill(r, 'research'); assert.equal(r.now(), 'Spec');
  fill(r, 'spec'); assert.match(r.cli('status').out, /type: approve spec/);
  assert.match(r.say('approve spec').out, /Approved: spec/); assert.equal(r.now(), 'Design');
  assert.equal(r.edit('app/a.ts'), 2); design(r); r.say('Approve design.'); assert.equal(r.now(), 'Plan');
  fill(r, 'plan'); assert.equal(r.now(), 'Backlog');
  r.write('project/backlog.md', BACKLOG); assert.equal(r.now(), 'Build'); assert.equal(r.edit('app/a.ts'), 0);
  r.write('app/a.ts', '1'); r.write('app/package.json', PKG); r.write('project/progress.md', '- [x] PBI-001 One\n');
  assert.match(r.cli('status').out, /Still to build: PBI-002/);
  r.write('project/progress.md', '- [x] PBI-001 One\n- [x] PBI-002 Two\n'); assert.equal(r.now(), 'Verify');
  const v = r.cli('app-version').out.trim();
  r.write('project/verification.md', `App version: ${v}\nVerdict: FAIL\n`); assert.equal(r.now(), 'Verify');
  r.write('project/verification.md', `App version: ${v}\nVerdict: PASS\nCode quality: PASS\n`); assert.match(r.cli('status').out, /approve preview/);
  assert.equal(r.cli('check').code, 0); assert.equal(r.cli('check', '--release').code, 1);
  r.say('approve preview'); assert.equal(r.now(), 'Release'); assert.equal(r.cli('check', '--release').code, 0);
  r.write('project/release.md', `App version: ${v}\nResult: LIVE\n`); assert.equal(r.now(), 'Live');
  // work the spec already covers needs approval only at Preview
  r.write('project/backlog.md', BACKLOG + pbi(3, 'R1')); assert.equal(r.now(), 'Build');
  r.write('app/a.ts', '2'); r.write('project/progress.md', '- [x] PBI-001\n- [x] PBI-002\n- [x] PBI-003\n');
  assert.equal(r.now(), 'Verify'); assert.equal(r.cli('check', '--release').code, 1);
});

test('only an explicit approval counts, and only at the right time', () => {
  const r = repo(); r.cli('start', 'Demo'); fill(r, 'objective', 'research');
  assert.match(r.say('approve spec').out, /NOT recorded/);
  fill(r, 'spec');
  for (const p of ['ok', 'ok,', 'looks good', 'yes', 'should I approve spec', 'do not approve spec', 'approve design']) r.say(p);
  assert.equal(r.now(), 'Spec');
  r.say('approve spec'); assert.equal(r.now(), 'Design');
});

test('changing an approved document cancels its approval', () => {
  const r = repo(); toBuild(r); r.write('app/package.json', PKG); r.write('app/a.ts', '1'); assert.equal(r.cli('check').code, 0);
  r.write('project/spec.md', 'different'); assert.equal(r.now(), 'Spec');
  assert.match(r.cli('status').out, /has changed/); assert.equal(r.cli('check').code, 1); assert.equal(r.edit('app/a.ts'), 2);
});

test('changing the app after verification or preview cancels both', () => {
  const r = repo(); toBuild(r); r.write('app/package.json', PKG); r.write('app/a.ts', '1'); r.write('project/progress.md', '- [x] PBI-001\n- [x] PBI-002\n');
  r.write('project/verification.md', `App version: ${r.cli('app-version').out.trim()}\nVerdict: PASS\nCode quality: PASS\n`); r.say('approve preview');
  assert.equal(r.cli('check', '--release').code, 0);
  r.write('app/node_modules/x.js', 'ignored'); assert.equal(r.cli('check', '--release').code, 0);
  r.write('app/a.ts', '2'); assert.equal(r.now(), 'Verify'); assert.equal(r.cli('check', '--release').code, 1);
});

test('unfinished templates never count as done', () => {
  const r = repo(); r.cli('start', 'Demo');
  for (const f of ['objective', 'research', 'spec', 'design-brief', 'design', 'prototype-feedback', 'prototype-check', 'plan', 'backlog', 'verification', 'release'])
    assert.match(fs.readFileSync(path.join(r.root, `project/${f}.md`), 'utf8'), /TODO:/, f);
  assert.equal(r.cli('start', 'Again').code, 1);
});

test('guard rails block agents but allow normal work', () => {
  const r = repo(); r.cli('start', 'Demo');
  for (const c of ['node scripts/pipeline.mjs approve spec', 'echo {} > project/approvals.json', 'git add . && echo {} > project/approvals.json', 'git push origin main', 'git push origin dev:main', 'git push --force', 'git push -f origin dev', 'cd app && git push origin HEAD:main', 'gh pr merge 4 --squash', 'npx netlify deploy --prod', 'vercel deploy --prod', 'git commit -m x --no-verify'])
    assert.equal(r.bash(c), 2, c);
  for (const c of ['git push', 'git push -u origin dev', 'git add project/approvals.json && git commit -m "Record approval"', 'gh pr create --base main', 'node scripts/pipeline.mjs status', 'npm test', 'netlify deploy', 'git commit -m "Add main menu"'])
    assert.equal(r.bash(c), 0, c);
  for (const f of ['project/approvals.json', 'app/x.ts', '.claude/settings.json', '.claude/hooks/pipeline-hook.mjs', 'scripts/pipeline.mjs']) assert.equal(r.edit(f), 2, f);
  for (const f of ['project/spec.md', 'prototype/index.html', 'project/domain-pack/data.md']) assert.equal(r.edit(f), 0, f);
});

test('a turn cannot end while the app checks fail', () => {
  const r = repo(); toBuild(r); assert.equal(r.hook('stop', {}).code, 0);
  r.write('app/package.json', '{"scripts":{}}'); assert.equal(r.hook('stop', {}).code, 2);
  r.write('app/package.json', '{"scripts":{"check":"echo broken && exit 1"}}'); const s = r.hook('stop', {}); assert.equal(s.code, 2); assert.match(s.out, /broken/);
  r.write('app/package.json', '{"scripts":{"check":"exit 0"}}'); assert.equal(r.hook('stop', {}).code, 0);
});

test('good behaviour with poor code does not pass verification', () => {
  const r = repo(); toBuild(r); r.write('app/package.json', PKG); r.write('project/progress.md', '- [x] PBI-001\n- [x] PBI-002\n');
  const v = r.cli('app-version').out.trim();
  for (const q of ['', 'Code quality: FAIL\n']) { r.write('project/verification.md', `App version: ${v}\nVerdict: PASS\n${q}`); assert.equal(r.now(), 'Verify'); }
  r.write('project/verification.md', `App version: ${v}\nVerdict: PASS\nCode quality: PASS\n`); assert.equal(r.now(), 'Preview');
});

test('an app cannot leave out a required check', () => {
  const r = repo(); toBuild(r); r.write('app/a.ts', '1'); assert.match(r.cli('check').out, /missing these commands: check, build, test:e2e, test:speed/);
  r.write('app/package.json', JSON.stringify({ scripts: { check: 'x', build: 'x', 'test:e2e': 'x' } }));
  const c = r.cli('check'); assert.equal(c.code, 1); assert.match(c.out, /missing these commands: test:speed/);
  r.write('app/package.json', PKG); assert.equal(r.cli('check').code, 0);
});

test('emoji and full stops are fine in an approval, questions are not', () => {
  for (const [p, ok] of [['approve spec 🙂', true], ['Approve spec! 👍🏽', true], ['approve spec?', false], ['approve spec later', false], ['approve spec 2', false]]) {
    const r = repo(); r.cli('start', 'Demo'); fill(r, 'objective', 'research', 'spec'); r.say(p);
    assert.equal(r.now(), ok ? 'Design' : 'Spec', p);
  }
});

test('an unchecked prototype cannot be approved or left for the owner', () => {
  const r = repo(); r.cli('start', 'Demo'); fill(r, 'objective', 'research', 'spec'); r.say('approve spec');
  assert.equal(r.hook('stop', {}).code, 0); // free to ask about the brief
  design(r); assert.equal(r.hook('stop', {}).code, 0);
  r.write('prototype/index.html', 'v2'); assert.equal(r.hook('stop', {}).code, 2);
  assert.match(r.say('approve design').out, /NOT recorded/);
  const v = r.cli('prototype-version').out.trim();
  r.write('project/prototype-check.md', `Prototype version: ${v}\nVerdict: FAIL\n`); assert.equal(r.hook('stop', {}).code, 2);
  r.write('project/prototype-check.md', `Prototype version: ${v}\nVerdict: PASS\n`); assert.equal(r.hook('stop', {}).code, 0);
  assert.match(r.say('approve design').out, /Approved/);
});

test('autopilot keeps going between approvals, and stops for the owner', () => {
  const r = repo(); r.cli('start', 'Demo'); fill(r, 'objective', 'research', 'spec'); r.cli('run');
  assert.equal(r.hook('stop', {}).code, 0); // waiting for an approval
  r.say('approve spec'); design(r); r.say('approve design');
  assert.equal(r.hook('stop', {}).code, 0); // the owner spoke, so autopilot is off
  r.cli('run'); assert.equal(r.hook('stop', {}).code, 2);
  r.cli('blocked', 'Which bank account?'); assert.equal(r.hook('stop', {}).code, 0);
  fill(r, 'plan'); assert.equal(r.hook('stop', {}).code, 2); // it moved on, so the old reason no longer counts
  r.write('project/backlog.md', BACKLOG); assert.match(r.hook('stop', {}).out, /Build/);
  r.say('how is it going?'); assert.equal(r.hook('stop', {}).code, 0);
});

test('the backlog must match the approved spec', () => {
  const r = repo(); toBuild(r); assert.equal(r.now(), 'Build');
  r.write('project/backlog.md', pbi(1, 'R1')); assert.match(r.cli('status').out, /no PBI covers R2/);
  r.write('project/backlog.md', BACKLOG + pbi(3, 'R9')); assert.match(r.cli('status').out, /PBI-003 doesn't come from/);
});
