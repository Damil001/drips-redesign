// After the agent runs: enforce file limits, verify the build, push the branch, open or update the PR,
// and hand the request back to the Teams bot through labels and marked comments.
// Env: GH_TOKEN, ISSUE, TITLE, BRANCH, RESULT (structured output JSON), FRESH_START (optional).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts }).trim();
const issue = process.env.ISSUE;
const branch = process.env.BRANCH;

const setStatus = (status) => {
  const all = ['queued', 'working', 'needs-info', 'in-review', 'changes-requested', 'failed'].filter((s) => s !== status);
  sh('gh', ['issue', 'edit', issue, ...all.flatMap((s) => ['--remove-label', `status:${s}`]), '--add-label', `status:${status}`]);
};
const comment = (body) => sh('gh', ['issue', 'comment', issue, '--body', body]);

let result;
try {
  result = JSON.parse(process.env.RESULT || '{}');
} catch {
  result = {};
}

/** When Claude returns no result, pull its error text out of the execution log (only the final message, no tool output). */
function claudeError() {
  const file = process.env.EXEC_FILE;
  if (!file || !existsSync(file)) return 'Claude did not start (no execution log).';
  try {
    const raw = readFileSync(file, 'utf8');
    const entries = raw.trim().startsWith('[') ? JSON.parse(raw) : raw.trim().split('\n').map((l) => JSON.parse(l));
    const last = [...entries].reverse().find((e) => e.type === 'result') ?? {};
    const assistant = [...entries].reverse().find((e) => e.type === 'assistant');
    const text = last.result || last.error || assistant?.message?.content?.map((c) => c.text).filter(Boolean).join(' ') || '';
    return (text || `Claude ended with "${last.subtype ?? 'unknown'}" and no message.`).slice(0, 600);
  } catch (e) {
    return `Couldn't read the execution log: ${e.message}`;
  }
}

if (!result.status) {
  const reason = claudeError();
  console.log(`Claude error: ${reason}`);
  comment(`<!-- dda:failed -->\nThe agent couldn't run: ${reason}`);
  setStatus('failed');
  process.exit(0);
}

if (result.status === 'needs-info') {
  comment(`<!-- dda:needs-info -->\n${result.question || result.summary}`);
  setStatus('needs-info');
  process.exit(0);
}
if (result.status !== 'done') {
  comment(`<!-- dda:failed -->\n${result.summary || 'The agent finished without a result.'}`);
  setStatus('failed');
  process.exit(0);
}

// Throw away anything outside src/ and public/: the agent isn't allowed to change CI, dependencies or config.
const changed = sh('git', ['status', '--porcelain', '--untracked-files=all'])
  .split('\n')
  .filter(Boolean)
  .map((l) => l.slice(3).replace(/^"|"$/g, ''));
const outside = changed.filter((f) => !f.startsWith('src/') && !f.startsWith('public/'));
for (const f of outside) {
  try {
    sh('git', ['checkout', 'HEAD', '--', f]);
  } catch {
    sh('git', ['clean', '-fdq', '--', f]); // new file
  }
}
if (outside.length) console.log(`Reverted changes outside src/ and public/: ${outside.join(', ')}`);

if (!sh('git', ['status', '--porcelain'])) {
  comment('<!-- dda:failed -->\nThe agent finished but made no changes to the site.');
  setStatus('failed');
  process.exit(0);
}

// The build has to pass before anything is pushed.
try {
  execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
} catch {
  comment('<!-- dda:failed -->\nThe change didn’t build, so nothing was pushed. See the run log for the error.');
  setStatus('failed');
  process.exit(0);
}

sh('git', ['add', '-A', 'src', 'public']);
sh('git', ['commit', '-m', `${process.env.TITLE} (#${issue})`]);
sh('git', ['push', ...(process.env.FRESH_START ? ['--force-with-lease'] : []), '-u', 'origin', branch]);

const body = `Closes #${issue}\n\n${result.summary}`;
const existing = sh('gh', ['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number', '--jq', '.[0].number']);
if (existing) {
  sh('gh', ['pr', 'edit', existing, '--body', body]);
  sh('gh', ['pr', 'comment', existing, '--body', `Updated after feedback:\n\n${result.summary}`]);
} else {
  sh('gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', process.env.TITLE, '--body', body]);
}

// The bot sends the review card once the preview for this commit is live.
setStatus('in-review');
