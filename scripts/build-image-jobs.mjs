import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const STYLE =
  'Gentle Japanese folk-art illustration on warm washi paper texture, muted traditional colors (indigo, vermilion, moss green, ochre), flat woodblock-print inspired shapes, calm balanced composition, 16:9 landscape. Absolutely no text, no letters, no logos, no photorealism, no recognizable real people or faces. Subject: ';

const { MOTIFS } = await import(pathToFileURL(path.join(ROOT, 'src/lib/motifs.ts')).href);
const nat = await import(pathToFileURL(path.join(ROOT, 'src/data/customs-national.ts')).href);
const east = await import(pathToFileURL(path.join(ROOT, 'src/data/customs-local-east.ts')).href);
const west = await import(pathToFileURL(path.join(ROOT, 'src/data/customs-local-west.ts')).href);
const cache = read('src/data/enriched-cache.json');
const editorial = read('src/data/editorial-imported.json');
const generated = read('src/data/generated-images.json');

const seeds = [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST];
const hasImg = (m) => Boolean(m && m.imageUrl);

const targets = [
  ...seeds.filter((s) => !hasImg(cache[s.slug]?.media)),
  ...editorial.filter((e) => !hasImg(e.media)),
];

const individual = targets
  .filter((t) => !generated.individual[t.slug])
  .map((t) => ({
    slug: t.slug,
    name: t.name,
    imageName: `c_${t.slug.replace(/[^a-zA-Z0-9]/g, '_')}`,
    subject: `symbolic still-life or distant scene evoking the Japanese custom "${t.name}" (${t.season}). Context: ${String(t.summary || '').slice(0, 110)} Show only generic objects and atmosphere (no specific real shrine buildings, no faces, no readable signs).`,
    out: `public/generated/custom/${t.slug}.jpg`,
    prompt:
      STYLE +
      `symbolic still-life or distant scene evoking the Japanese custom "${t.name}" (${t.season}). ` +
      `Context: ${String(t.summary || '').slice(0, 160)} ` +
      'Show only generic objects and atmosphere (no specific real shrine buildings, no faces).',
  }));

const motifs = MOTIFS.filter((m) => !generated.motifs[m.id]).map((m) => ({
  id: m.id,
  label: m.label,
  imageName: `motif_${m.id.replace(/[^a-zA-Z0-9]/g, '_')}`,
  subject: m.prompt,
  out: `public/generated/motif/${m.id}.jpg`,
  prompt: STYLE + m.prompt,
}));

fs.writeFileSync(
  path.join(ROOT, 'editorial-inbox', 'image-jobs.json'),
  JSON.stringify({ individual, motifs }, null, 2),
  'utf8',
);
console.log('individual jobs:', individual.length, 'motif jobs:', motifs.length);

