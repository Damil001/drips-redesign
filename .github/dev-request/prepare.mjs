// Prepares a dev request for the agent: reads the issue, downloads screenshots,
// fetches the Figma frame, collects reviewer feedback, and writes the prompt.
// Runs in GitHub Actions with GH_TOKEN, ISSUE, ISSUE_BODY, REPO and (optionally) FIGMA_TOKEN set.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchFrame } from './figma.mjs';

const out = (key, value) => {
  const delim = `EOF_${Math.random().toString(36).slice(2)}`;
  appendFileSync(process.env.GITHUB_OUTPUT, `${key}<<${delim}\n${value}\n${delim}\n`);
};
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });

const body = process.env.ISSUE_BODY ?? '';
const match = body.match(/dda:request (\{.*?\}) -->/);
if (!match) throw new Error('Issue has no dda:request block');
const req = JSON.parse(match[1]);
const task = (body.split('### Task')[1] ?? '').split(/### Screenshots|### Content/)[0].split('\n---')[0].trim();
const content = (body.match(/<!-- dda:content-start -->\n?([\s\S]*?)\n?<!-- dda:content-end -->/) ?? [])[1]?.trim() ?? '';

// Keep working files out of git.
mkdirSync('.dda/screenshots', { recursive: true });
appendFileSync('.git/info/exclude', '\n.dda/\n');

// Screenshots live on the assets branch of this (private) repo; fetch them through the API.
const shots = [];
for (const [i, url] of (req.screenshots ?? []).entries()) {
  const m = url.match(/\/blob\/([^/]+)\/(.+?)\?raw=true$/);
  if (!m) continue;
  const [, ref, path] = m;
  const file = `.dda/screenshots/${i + 1}.${path.split('.').pop()}`;
  const data = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw', `repos/${process.env.REPO}/contents/${path}?ref=${ref}`], { maxBuffer: 50 * 1024 * 1024 });
  writeFileSync(file, data);
  shots.push(file);
}

// Figma frame for new pages.
let figmaNote = '';
if (req.type === 'page' && req.figmaUrl) {
  if (!process.env.FIGMA_TOKEN) throw new Error('FIGMA_TOKEN secret is missing');
  const f = await fetchFrame(req.figmaUrl);
  figmaNote = [
    `- Design render: \`${f.png}\` (open it with Read to see the design)`,
    `- Design structure: \`${f.json}\` (frame "${f.name}", ${f.width}×${f.height}). Text, colours, font sizes, spacing and node ids are in here.`,
    `- To export an image, icon or logo from the design into the site: \`node .github/dev-request/figma.mjs export <nodeId>[,<nodeId>…] svg|png\`. It saves to public/assets/ and prints the paths.`,
  ].join('\n');
}

// Content-doc pages: save the doc for the agent and switch the prompt to design-system mode.
let buildMode = '';
if (req.type === 'page' && req.source === 'content') {
  if (!content) throw new Error('Content-doc request has no content');
  writeFileSync('.dda/content.md', content);
  buildMode = [
    '## Build mode: page from a content doc',
    '',
    `The requester pasted the page's content doc. It's saved at \`.dda/content.md\`. Build the page **only from the Drips design system**:`,
    '',
    '1. Read `DESIGN_SYSTEM.md` first. It lists the blocks, their fields and limits, and the rules for turning a doc into a page.',
    `2. Create \`src/content/pages/${req.slug}.json\` with \`"slug": "${req.slug}"\`. That file is the whole page: don't create .astro pages or new components, and don't edit existing ones.`,
    '3. Keep the doc’s copy word for word, leave out notes addressed to the team, and never invent stats or claims.',
    '4. Run `npm run build`. The schema check will name any field that doesn’t fit; fix the JSON until it passes.',
    '5. In your summary, list anything from the doc you couldn’t place, shortened, or left out (including team notes you followed), so the reviewer can check it.',
  ].join('\n');
}

// Reviewer feedback and answers from earlier rounds.
const comments = JSON.parse(gh('api', `repos/${process.env.REPO}/issues/${process.env.ISSUE}/comments`, '--paginate'));
const feedback = comments
  .map((c) => c.body ?? '')
  .filter((b) => b.includes('dda:changes') || b.startsWith('**Answer from') || b.includes('dda:needs-info'))
  .map((b) => b.replace(/<!--.*?-->/gs, '').trim());

const template = readFileSync('.github/dev-request/prompt.md', 'utf8');
const prompt = template
  .replaceAll('{{ISSUE}}', process.env.ISSUE)
  .replaceAll('{{TYPE}}', req.type === 'bug' ? 'Fix a bug' : req.source === 'content' ? 'Build a new page from a content doc' : 'Build a new page from a Figma design')
  .replaceAll('{{BUILD_MODE}}', buildMode)
  .replaceAll('{{URL}}', req.url)
  .replaceAll('{{VIEWPORT}}', req.viewport ?? 'not specified')
  .replaceAll('{{TASK}}', task)
  .replaceAll('{{SCREENSHOTS}}', shots.length ? shots.map((s) => `- \`${s}\``).join('\n') : '- none provided')
  .replaceAll('{{FIGMA}}', figmaNote || '- not applicable')
  .replaceAll('{{FEEDBACK}}', feedback.length ? feedback.map((f) => `> ${f.replace(/\n/g, '\n> ')}`).join('\n\n') : 'None. This is the first attempt.')
  .replaceAll('{{FRESH}}', process.env.FRESH_START ? 'The previous attempt conflicted with newer changes on main, so you are starting again from the latest main. Redo the change, taking all feedback into account.' : '');

out('prompt', prompt);
out('type', req.type);
console.log(prompt);
