// Figma helpers for the dev-request agent.
//   fetchFrame(url)  -> renders the frame to PNG and saves a compact JSON of its structure (used by prepare.mjs)
//   CLI: node .github/dev-request/figma.mjs export <nodeId>[,<nodeId>...] [svg|png]
//        exports nodes from the same file into public/assets/ (used by the agent)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const API = 'https://api.figma.com/v1';
const headers = () => ({ 'X-Figma-Token': process.env.FIGMA_TOKEN ?? '' });

async function api(path) {
  const res = await fetch(`${API}${path}`, { headers: headers() });
  if (!res.ok) throw new Error(`Figma API ${res.status} on ${path}: ${await res.text()}`);
  return res.json();
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

export function parseFigmaUrl(raw) {
  const url = new URL(raw);
  const key = url.pathname.split('/').filter(Boolean)[1];
  const nodeId = (url.searchParams.get('node-id') ?? '').replace('-', ':');
  if (!key || !nodeId) throw new Error('Figma URL needs a file key and node-id');
  return { key, nodeId };
}

const hex = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('') + (c.a !== undefined && c.a < 1 ? Math.round(c.a * 255).toString(16).padStart(2, '0') : '');

/** Keep only what's useful for building the page, so the JSON stays readable. */
function simplify(n, origin) {
  const b = n.absoluteBoundingBox;
  const out = { id: n.id, name: n.name, type: n.type };
  if (b) Object.assign(out, { x: Math.round(b.x - origin.x), y: Math.round(b.y - origin.y), w: Math.round(b.width), h: Math.round(b.height) });
  if (n.visible === false) out.hidden = true;
  if (n.characters) out.text = n.characters;
  if (n.style) {
    const s = n.style;
    out.font = { family: s.fontFamily, weight: s.fontWeight, size: s.fontSize, lineHeight: s.lineHeightPx && Math.round(s.lineHeightPx), letterSpacing: s.letterSpacing, align: s.textAlignHorizontal };
  }
  const fills = (n.fills ?? []).filter((f) => f.visible !== false);
  if (fills.length) out.fills = fills.map((f) => (f.type === 'SOLID' ? hex({ ...f.color, a: f.opacity ?? f.color.a }) : f.type === 'IMAGE' ? 'image' : f.type.toLowerCase()));
  const strokes = (n.strokes ?? []).filter((s) => s.visible !== false && s.type === 'SOLID');
  if (strokes.length) out.stroke = { color: hex(strokes[0].color), weight: n.strokeWeight };
  if (n.cornerRadius) out.radius = n.cornerRadius;
  if (n.layoutMode && n.layoutMode !== 'NONE') {
    out.layout = { dir: n.layoutMode === 'HORIZONTAL' ? 'row' : 'column', gap: n.itemSpacing, pad: [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft], align: n.primaryAxisAlignItems, cross: n.counterAxisAlignItems };
  }
  if (n.effects?.length) out.effects = n.effects.filter((e) => e.visible !== false).map((e) => e.type.toLowerCase());
  if (n.children?.length) out.children = n.children.map((c) => simplify(c, origin));
  return out;
}

export async function fetchFrame(figmaUrl) {
  const { key, nodeId } = parseFigmaUrl(figmaUrl);
  mkdirSync('.dda/figma', { recursive: true });

  const nodes = await api(`/files/${key}/nodes?ids=${encodeURIComponent(nodeId)}`);
  const doc = nodes.nodes[nodeId]?.document;
  if (!doc) throw new Error(`Node ${nodeId} not found. Is the file shared with the token's account?`);
  const box = doc.absoluteBoundingBox;
  writeFileSync('.dda/figma/structure.json', JSON.stringify(simplify(doc, box), null, 1));

  // Long pages render tall; scale down so the image stays readable.
  const scale = box.height > 6000 ? 0.5 : 1;
  const img = await api(`/images/${key}?ids=${encodeURIComponent(nodeId)}&format=png&scale=${scale}`);
  await download(img.images[nodeId], '.dda/figma/frame.png');

  writeFileSync('.dda/figma/meta.json', JSON.stringify({ key, nodeId }));
  return { png: '.dda/figma/frame.png', json: '.dda/figma/structure.json', name: doc.name, width: Math.round(box.width), height: Math.round(box.height) };
}

async function exportNodes(ids, format) {
  const { key } = JSON.parse(readFileSync('.dda/figma/meta.json', 'utf8'));
  const res = await api(`/images/${key}?ids=${encodeURIComponent(ids.join(','))}&format=${format}${format === 'png' ? '&scale=2' : ''}`);
  mkdirSync('public/assets', { recursive: true });
  for (const id of ids) {
    const url = res.images[id];
    if (!url) {
      console.log(`${id}: no image (empty or invisible node)`);
      continue;
    }
    const file = `public/assets/figma-${id.replace(/[^0-9a-z]/gi, '-')}.${format}`;
    await download(url, file);
    console.log(`${id} -> ${file}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ids, format = 'svg'] = process.argv.slice(2);
  if (cmd !== 'export' || !ids || !['svg', 'png'].includes(format)) {
    console.log('Usage: node .github/dev-request/figma.mjs export <nodeId>[,<nodeId>...] svg|png');
    process.exit(1);
  }
  await exportNodes(ids.split(','), format);
}
