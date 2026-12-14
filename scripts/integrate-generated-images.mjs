import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR =
  process.env.AI_IMAGE_SRC_DIR ||
  'C:\\Users\\kodai\\.gemini\\antigravity\\brain\\6f31e73b-eda2-4074-b236-978a03127513';
const OUT_CUSTOM = path.join(ROOT, 'public', 'generated', 'custom');
const OUT_MOTIF = path.join(ROOT, 'public', 'generated', 'motif');
const JSON_PATH = path.join(ROOT, 'src', 'data', 'generated-images.json');

const jobs = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'editorial-inbox', 'image-jobs.json'), 'utf8'),
);
const artFiles = fs.readdirSync(ART_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));

// ワークフローが返した imageName -> 保存パス の対応表（あれば優先）
const RESULTS_PATH = path.join(ROOT, 'editorial-inbox', 'image-results.json');
const resultMap = new Map();
if (fs.existsSync(RESULTS_PATH)) {
  for (const r of JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'))) {
    if (r && r.imageName && r.path && fs.existsSync(r.path)) resultMap.set(r.imageName, r.path);
  }
}

const imageName = (kind, key) =>
  `${kind === 'motif' ? 'motif_' : 'c_'}${key.replace(/[^a-zA-Z0-9]/g, '_')}`;

function findLatest(name) {
  if (resultMap.has(name)) return resultMap.get(name);
  const re = new RegExp(`^${name}_\\d+\\.(jpg|jpeg|png|webp)$`, 'i');
  const hits = artFiles.filter((f) => re.test(f));
  if (!hits.length) return null;
  hits.sort((a, b) => fs.statSync(path.join(ART_DIR, b)).mtimeMs - fs.statSync(path.join(ART_DIR, a)).mtimeMs);
  return path.join(ART_DIR, hits[0]);
}

async function compress(src, dest) {
  const buf = await sharp(src)
    .resize({ width: 960, withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync(dest, buf);
}

fs.mkdirSync(OUT_CUSTOM, { recursive: true });
fs.mkdirSync(OUT_MOTIF, { recursive: true });

let added = 0;
for (const j of jobs.individual) {
  const dest = path.join(OUT_CUSTOM, `${j.slug}.jpg`);
  if (fs.existsSync(dest)) continue;
  const src = findLatest(imageName('custom', j.slug));
  if (!src) continue;
  await compress(src, dest);
  added++;
}
for (const m of jobs.motifs) {
  const dest = path.join(OUT_MOTIF, `${m.id}.jpg`);
  if (fs.existsSync(dest)) continue;
  const src = findLatest(imageName('motif', m.id));
  if (!src) continue;
  await compress(src, dest);
  added++;
}

// 既存ファイル（パイロット含む）を再圧縮（巨大なものだけ）し、JSONへ登録
const result = { individual: {}, motifs: {} };
for (const f of fs.readdirSync(OUT_CUSTOM).filter((x) => x.endsWith('.jpg'))) {
  const p = path.join(OUT_CUSTOM, f);
  if (fs.statSync(p).size > 300 * 1024) await compress(p, p + '.tmp'), fs.renameSync(p + '.tmp', p);
  result.individual[f.replace(/\.jpg$/, '')] = `/generated/custom/${f}`;
}
for (const f of fs.readdirSync(OUT_MOTIF).filter((x) => x.endsWith('.jpg'))) {
  const p = path.join(OUT_MOTIF, f);
  if (fs.statSync(p).size > 300 * 1024) await compress(p, p + '.tmp'), fs.renameSync(p + '.tmp', p);
  result.motifs[f.replace(/\.jpg$/, '')] = `/generated/motif/${f}`;
}
fs.writeFileSync(JSON_PATH, JSON.stringify(result, null, 2) + '\n', 'utf8');

const missing = {
  individual: jobs.individual.filter((j) => !result.individual[j.slug]).map((j) => j.slug),
  motifs: jobs.motifs.filter((m) => !result.motifs[m.id]).map((m) => m.id),
};
console.log(
  JSON.stringify({
    newlyAdded: added,
    individualTotal: Object.keys(result.individual).length,
    motifTotal: Object.keys(result.motifs).length,
    missingIndividual: missing.individual.length,
    missingMotifs: missing.motifs.length,
  }),
);
fs.writeFileSync(
  path.join(ROOT, 'editorial-inbox', 'image-missing.json'),
  JSON.stringify(missing, null, 2),
  'utf8',
);
