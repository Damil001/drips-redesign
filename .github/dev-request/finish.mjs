// After the agent runs: enforce file limits, verify the build, push the branch, open or update the PR,
// and hand the request back to the Teams bot through labels and marked comments.
// Env: GH_TOKEN, ISSUE, TITLE, BRANCH, RESULT (structured output JSON), FRESH_START (optional).
import { execFileSync } from 'node:child_process';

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
