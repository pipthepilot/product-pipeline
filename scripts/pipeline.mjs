#!/usr/bin/env node
// Product pipeline: works out the current stage from the files, records approvals, and
// checks that nothing has moved ahead of an approval. No dependencies. Needs Node 20+.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const GATES = {
  spec: ['objective.md', 'research.md', 'spec.md'],
  design: ['design-brief.md', 'design.md', 'prototype-feedback.md'],
  preview: ['verification.md'],
};
// Commands every app must provide, so that the checks can't be quietly left out.
export const APP_COMMANDS = ['check', 'build', 'test:e2e', 'test:speed'];
const APPROVALS = 'project/approvals.json';
const TEMPLATES = ['objective', 'research', 'spec', 'design-brief', 'design', 'prototype-feedback',
  'prototype-check', 'plan', 'backlog', 'progress', 'verification', 'release', 'lessons'];

const sha = (s) => createHash('sha256').update(s).digest('hex');
const read = (root, f) => {
  const p = path.join(root, f);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') : null;
};
const doc = (root, f) => read(root, `project/${f}`);
// A document counts as finished when it exists and has no TODO: markers left.
export const finished = (root, f) => { const t = doc(root, f); return !!t && t.trim() !== '' && !t.includes('TODO:'); };

const git = (root, args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
function filesIn(root, dir) {
  if (!fs.existsSync(path.join(root, dir))) return [];
  const out = git(root, ['ls-files', '-co', '--exclude-standard', '-z', '--', dir]);
  return [...new Set(out.split('\0'))].filter((f) => f && !f.endsWith('/.gitkeep') && fs.existsSync(path.join(root, f)) && fs.lstatSync(path.join(root, f)).isFile()).sort();
}
export const appFiles = (root) => filesIn(root, 'app');
// Fingerprints of the app and the prototype. They change whenever any of their files change.
export const appVersion = (root) => version(root, 'app');
export const prototypeVersion = (root) => version(root, 'prototype');
function version(root, dir) {
  const files = filesIn(root, dir);
  if (!files.length) return null;
  return sha(files.map((f) => `${f}\0${sha(fs.readFileSync(path.join(root, f)))}`).join('\n')).slice(0, 12);
}

function approvals(root) {
  const t = read(root, APPROVALS);
  if (!t) return {};
  try { return JSON.parse(t); } catch { throw new Error(`${APPROVALS} is damaged. Restore it from Git.`); }
}
function fingerprint(root, gate) {
  const body = GATES[gate].map((f) => `${f}\0${doc(root, f) ?? ''}`).join('\n');
  return sha(gate === 'preview' ? `${body}\n${appVersion(root)}` : body);
}
// 'approved', 'changed' (edited since approval) or 'none'
export function gateState(root, gate) {
  const a = approvals(root)[gate];
  if (!a) return 'none';
  return a.fingerprint === fingerprint(root, gate) ? 'approved' : 'changed';
}

export const pbiIds = (root) => [...new Set((doc(root, 'backlog.md') ?? '').match(/^### (PBI-\d+)/gm) ?? [])].map((s) => s.slice(4));
export function openPbis(root) {
  const done = new Set([...(doc(root, 'progress.md') ?? '').matchAll(/^- \[x\] (PBI-\d+)\b/gim)].map((m) => m[1].toUpperCase()));
  return pbiIds(root).filter((id) => !done.has(id));
}
const field = (t, name) => (t ?? '').match(new RegExp(`^${name}:[ \\t]*(.+?)[ \\t]*$`, 'mi'))?.[1] ?? '';
const matchesApp = (root, f) => { const v = appVersion(root); return !!v && field(doc(root, f), 'App version') === v; };
const verified = (root) => finished(root, 'verification.md') && field(doc(root, 'verification.md'), 'Verdict') === 'PASS' && field(doc(root, 'verification.md'), 'Code quality') === 'PASS' && matchesApp(root, 'verification.md');
const released = (root) => finished(root, 'release.md') && field(doc(root, 'release.md'), 'Result') === 'LIVE' && matchesApp(root, 'release.md');

// The prototype may only be shown to the owner when this exact version has passed an independent check.
export const prototypeChecked = (root) => {
  const t = doc(root, 'prototype-check.md');
  return finished(root, 'prototype-check.md') && field(t, 'Verdict') === 'PASS' && field(t, 'Prototype version') === prototypeVersion(root);
};

// Every requirement in the approved spec needs a PBI, and every PBI must come from a requirement.
export function backlogProblems(root) {
  const reqs = new Set([...(doc(root, 'spec.md') ?? '').matchAll(/^### (R\d+)\b/gm)].map((m) => m[1]));
  const covered = new Set();
  const problems = [];
  for (const part of (doc(root, 'backlog.md') ?? '').split(/^(?=### PBI-\d+)/m).filter((x) => /^### PBI-\d+/.test(x))) {
    const id = part.match(/^### (PBI-\d+)/)[1];
    const found = field(part, 'Requirement').match(/R\d+/g) ?? [];
    if (!found.some((r) => reqs.has(r))) problems.push(`${id} doesn't come from a requirement in the spec`);
    found.forEach((r) => covered.add(r));
  }
  const missing = [...reqs].filter((r) => !covered.has(r));
  if (missing.length) problems.push(`no PBI covers ${missing.join(', ')}`);
  return problems;
}

const STEPS = [
  { stage: 'Objective', done: (r) => finished(r, 'objective.md') },
  { stage: 'Research', done: (r) => finished(r, 'research.md') },
  { stage: 'Spec', done: (r) => finished(r, 'spec.md'), gate: 'spec' },
  { stage: 'Design', done: (r) => GATES.design.every((f) => finished(r, f)) && prototypeChecked(r), gate: 'design' },
  { stage: 'Plan', done: (r) => finished(r, 'plan.md') },
  { stage: 'Backlog', done: (r) => finished(r, 'backlog.md') && pbiIds(r).length > 0 && !backlogProblems(r).length },
  { stage: 'Build', done: (r) => openPbis(r).length === 0 && !!appVersion(r) },
  { stage: 'Verify', done: verified },
  { stage: 'Preview', done: () => true, gate: 'preview' },
  { stage: 'Release', done: released },
];

export function status(root) {
  if (!doc(root, 'objective.md')) return { stage: 'Not started', waiting: false, message: 'No project yet. Start one with /pipeline-start.', rows: [] };
  let current = null;
  const rows = STEPS.map((s) => {
    const g = s.gate ? gateState(root, s.gate) : null;
    const ready = s.done(root);
    const complete = ready && (!s.gate || g === 'approved');
    if (!complete && !current) current = { stage: s.stage, gate: s.gate, waiting: ready && !!s.gate, changed: g === 'changed' };
    return { stage: s.stage, gate: s.gate, state: complete && !current ? 'done' : current?.stage === s.stage ? (current.waiting ? 'waiting for you' : 'in progress') : 'to do' };
  });
  if (!current) return { stage: 'Live', waiting: false, message: 'Released. Add new work with /pipeline-request.', rows };
  let message = `Work on the ${current.stage} stage.`;
  if (current.waiting) message = `${current.changed ? 'The approved content has changed. ' : ''}Waiting for the owner to type: approve ${current.gate}`;
  else if (current.stage === 'Design' && prototypeVersion(root) && !prototypeChecked(root)) message = "The prototype hasn't passed an independent check. Don't show it to the owner yet.";
  else if (current.stage === 'Backlog' && pbiIds(root).length) message = `Fix the backlog: ${backlogProblems(root).join('; ')}.`;
  else if (current.stage === 'Build') message = openPbis(root).length ? `Still to build: ${openPbis(root).join(', ')}` : 'Every PBI is ticked off, but there is no app code yet.';
  return { ...current, message, rows };
}

export function approve(root, gate) {
  if (!GATES[gate]) throw new Error(`Unknown approval "${gate}". Use one of: ${Object.keys(GATES).join(', ')}.`);
  if (gateState(root, gate) === 'approved') return `The ${gate} is already approved and hasn't changed.`;
  const s = status(root);
  if (!(s.waiting && s.gate === gate)) throw new Error(`The ${gate} can't be approved yet. ${s.message}`);
  const all = approvals(root);
  all[gate] = { approvedAt: new Date().toISOString(), fingerprint: fingerprint(root, gate) };
  fs.writeFileSync(path.join(root, APPROVALS), `${JSON.stringify(all, null, 2)}\n`);
  return `Approved: ${gate}. ${status(root).message}`;
}

// Autopilot. While it's on, a turn can't end between approvals unless the agent says why it's stuck.
const AUTO = ['Research', 'Design', 'Plan', 'Backlog', 'Build', 'Verify'];
const local = (root, f) => path.join(root, '.pipeline', f);
const snapshot = (root) => `${prototypeVersion(root)} ${appVersion(root)} ${status(root).stage}`;
export function run(root) {
  fs.mkdirSync(local(root, ''), { recursive: true });
  fs.rmSync(local(root, 'blocked.json'), { force: true });
  fs.writeFileSync(local(root, 'running'), '');
  return render(root);
}
export const pause = (root) => fs.rmSync(local(root, 'running'), { force: true });
export function blocked(root, reason) {
  if (!reason) throw new Error('Say what is needed from the owner: blocked "<reason>"');
  fs.mkdirSync(local(root, ''), { recursive: true });
  fs.writeFileSync(local(root, 'blocked.json'), JSON.stringify({ reason, at: snapshot(root) }));
  return `Paused. Tell the owner, in plain language: ${reason}`;
}
// Why the turn can't end yet, or null if it can.
export function unfinished(root) {
  const s = status(root);
  if (fs.existsSync(local(root, 'blocked.json')) && JSON.parse(fs.readFileSync(local(root, 'blocked.json'), 'utf8')).at === snapshot(root)) return null;
  if (s.stage === 'Design' && prototypeVersion(root) && !prototypeChecked(root)) return "The prototype has changed and hasn't passed an independent check. Have the reviewer subagent use it against every requirement in the spec, fix what it finds, and repeat until project/prototype-check.md records a PASS for this version.";
  if (fs.existsSync(local(root, 'running')) && !s.waiting && AUTO.includes(s.stage)) return `Autopilot is on. ${s.message} Carry on with process/stages for ${s.stage}.`;
  return null;
}

export const mayBuild = (root) => ['spec', 'design'].filter((g) => gateState(root, g) !== 'approved');

export function missingCommands(root) {
  const t = read(root, 'app/package.json');
  if (!t) return APP_COMMANDS;
  const scripts = JSON.parse(t).scripts ?? {};
  return APP_COMMANDS.filter((c) => !scripts[c]);
}

// Used by GitHub. With release=true it also needs a passed verification and an approved preview.
export function check(root, release = false) {
  if (!appFiles(root).length) return [];
  const problems = mayBuild(root).map((g) => `The app has code, but the ${g} ${gateState(root, g) === 'changed' ? 'has changed since it was approved' : 'has not been approved'}.`);
  const missing = missingCommands(root);
  if (missing.length) problems.push(`app/package.json is missing these commands: ${missing.join(', ')}.`);
  problems.push(...backlogProblems(root).map((p) => `Backlog: ${p}.`));
  if (release) {
    if (openPbis(root).length) problems.push(`Unfinished PBIs: ${openPbis(root).join(', ')}.`);
    if (!verified(root)) problems.push('This version of the app has not passed verification.');
    if (gateState(root, 'preview') !== 'approved') problems.push('This version of the app has not been approved in preview.');
  }
  return problems;
}

export function start(root, name) {
  if (doc(root, 'objective.md')) throw new Error('A project has already been started in this repository.');
  fs.mkdirSync(path.join(root, 'project/domain-pack'), { recursive: true });
  fs.mkdirSync(path.join(root, 'project/evidence'), { recursive: true });
  for (const t of TEMPLATES) {
    fs.writeFileSync(path.join(root, `project/${t}.md`), read(root, `process/templates/${t}.md`).replaceAll('{{PROJECT}}', name || 'Untitled project'));
  }
  fs.copyFileSync(path.join(root, 'process/templates/domain-pack/README.md'), path.join(root, 'project/domain-pack/README.md'));
  return 'Project started. First stage: Objective.';
}

export function render(root) {
  const s = status(root);
  const icon = { done: '✓', 'waiting for you': '✋', 'in progress': '▶', 'to do': '·' };
  return [...s.rows.map((r) => `${icon[r.state]} ${r.stage.padEnd(10)} ${r.state}`), '', `Now: ${s.stage}. ${s.message}`].join('\n').trim();
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [cmd = 'status', ...args] = process.argv.slice(2);
  try {
    if (cmd === 'status') console.log(render(root));
    else if (cmd === 'start') console.log(start(root, args.join(' ')));
    else if (cmd === 'run') console.log(run(root));
    else if (cmd === 'blocked') console.log(blocked(root, args.join(' ')));
    else if (cmd === 'approve') console.log(approve(root, args[0]));
    else if (cmd === 'app-version') console.log(appVersion(root) ?? 'no app code yet');
    else if (cmd === 'prototype-version') console.log(prototypeVersion(root) ?? 'no prototype yet');
    else if (cmd === 'check') {
      const problems = check(root, args.includes('--release'));
      if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
      console.log('Pipeline check passed.');
    } else throw new Error('Commands: status, start <name>, run, blocked <reason>, approve <spec|design|preview>, app-version, prototype-version, check [--release]');
  } catch (e) { console.error(e.message); process.exit(1); }
}
