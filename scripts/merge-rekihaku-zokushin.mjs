import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_ZOKUSHIN_DIR = path.join(ROOT, 'public', 'data', 'rekihaku-zokushin');
const STATS_PATH = path.join(ROOT, 'src', 'data', 'rekihaku-zokushin-stats.json');

// Zokushin has a separate enrichment file or merge into the existing one?
// The user said "既存風習と一致・関連するものは説明強化マージしてください" (merge to enhance existing descriptions).
// We can use a separate enrichment file `folk-zokushin-enrichment.json` to keep it clean.
const ENRICHMENT_PATH = path.join(ROOT, 'src', 'data', 'folk-zokushin-enrichment.json');
const CITATIONS_PATH = path.join(ROOT, 'src', 'data', 'ndl-lab-citations.json');

const SOURCE_TITLE = '俗信データベース';
const SOURCE_URL = 'https://www.rekihaku.ac.jp/doc/zoku.html';

const normHira = (s) =>
  String(s || '')
    .normalize('NFKC')
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/[・･\s　\-‐‑–—―「」『』\[\]【】]/g, '')
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .toLowerCase()
    .trim();

const normCore = (s) =>
  normHira(s)
    .replace(/まつり|祭り/g, '祭');

function buildCustomIndex() {
  const index = new Map();
  const register = (prefList, slug, name, reading, tier) => {
    if (!slug) return;
    const keys = new Set();
    for (const raw of [name, reading]) {
      const k1 = normHira(raw);
      const k2 = normCore(raw);
      if (k1.length >= 2) keys.add(k1); // reduced min length to 2 since Zokushin names can be short
      if (k2.length >= 2) keys.add(k2);
    }
    const prefs = prefList && prefList.length > 0 ? prefList : ['ALL'];
    for (const p of prefs) {
      for (const k of keys) {
        const mapKey = `${p}|${k}`;
        if (!index.has(mapKey)) {
          index.set(mapKey, { slug, tier });
        }
      }
    }
  };

  for (const file of ['src/data/customs-national.ts', 'src/data/customs-local-east.ts', 'src/data/customs-local-west.ts']) {
    const txt = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const blocks = txt.split(/\{\s*\r?\n\s*(?:id|slug):/).slice(1);
    for (const b of blocks) {
      const slug = (b.match(/\bslug:\s*['"]([^'"]+)['"]/) || [])[1];
      const name = (b.match(/\bname:\s*['"]([^'"]+)['"]/) || [])[1];
      const reading = (b.match(/\breading:\s*['"]([^'"]+)['"]/) || [])[1] || '';
      const scope = (b.match(/\bscope:\s*['"]([^'"]+)['"]/) || [])[1] || 'local';
      const prefBlock = (b.match(/\bprefectures:\s*\[([^\]]*)\]/) || [])[1] || '';
      const prefs = [...prefBlock.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
      if (scope === 'national') prefs.push('ALL');
      register(prefs, slug, name, reading, 'featured');
    }
  }

  const editorial = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/editorial-imported.json'), 'utf8'));
  for (const item of editorial) {
    const prefs = item.scope === 'national' ? ['ALL', ...(item.prefectures || [])] : item.prefectures || [];
    register(prefs, item.slug, item.name, item.reading, 'editorial');
  }

  for (const [file, tier] of [
    ['src/data/catalog-expanded.json', 'catalog'],
    ['src/data/ndl-pdm-customs.json', 'ndl_pdm'],
    ['src/data/interpreted-public-customs.json', 'interpreted_public'],
  ]) {
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p)) continue;
    const arr = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const item of arr) {
      const prefs = item.scope === 'national' ? ['ALL', ...(item.prefectures || [])] : item.prefectures || [];
      register(prefs, item.slug, item.name, item.reading, tier);
    }
  }

  return index;
}

function main() {
  if (!fs.existsSync(path.join(PUBLIC_ZOKUSHIN_DIR, 'manifest.json'))) {
    throw new Error('manifest.json not found. Run harvest-rekihaku-zokushin.mjs first.');
  }

  const index = buildCustomIndex();
  console.log(`Built custom index with ${index.size} lookup keys.`);

  const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_ZOKUSHIN_DIR, 'manifest.json'), 'utf8'));
  const stats = JSON.parse(fs.readFileSync(STATS_PATH, 'utf8'));
  const citations = JSON.parse(fs.readFileSync(CITATIONS_PATH, 'utf8'));
  const enrichment = {};

  const matchedIdToSlug = new Map();

  for (const cat of manifest.categories) {
    const filePath = path.join(PUBLIC_ZOKUSHIN_DIR, cat.file);
    const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let fileChanged = false;

    for (const entry of items) {
      if (matchedIdToSlug.has(entry.id)) {
        const slug = matchedIdToSlug.get(entry.id);
        if (entry.ms !== slug) {
          entry.ms = slug;
          fileChanged = true;
        }
        continue;
      }

      const k1 = normHira(entry.h);
      const k2 = normCore(entry.h);
      if (k1.length < 2) continue;

      const prefsToTry = [...(entry.pr || []), 'ALL'];
      let hit = null;
      for (const p of prefsToTry) {
        hit = index.get(`${p}|${k1}`) || index.get(`${p}|${k2}`);
        if (hit) break;
      }

      if (hit) {
        matchedIdToSlug.set(entry.id, hit.slug);
        entry.ms = hit.slug;
        fileChanged = true;

        if (!Array.isArray(enrichment[hit.slug])) {
          enrichment[hit.slug] = [];
        }
        if (
          enrichment[hit.slug].length < 8 &&
          !enrichment[hit.slug].some((n) => n.id === entry.id)
        ) {
          enrichment[hit.slug].push({
            id: entry.id,
            headword: entry.h,
            place: entry.p || '',
            meaning: entry.m || '',
            categories: entry.c || [],
            sourceTitle: '俗信データベース（国立歴史民俗博物館）',
            sourceUrl: SOURCE_URL,
          });
        }

        if (!Array.isArray(citations[hit.slug])) citations[hit.slug] = [];
        const hasRekihaku = citations[hit.slug].some((c) => c.title === SOURCE_TITLE || c.title.includes('俗信データベース'));
        if (!hasRekihaku) {
          citations[hit.slug].push({
            type: 'official_archive',
            title: '俗信データベース',
            author: '国立歴史民俗博物館',
            publisherOrJournal: '国立歴史民俗博物館',
            yearOrEra: '不明（DB公開）',
            url: SOURCE_URL,
            isAutoCollected: true,
          });
        }
      }
    }

    if (fileChanged) {
      fs.writeFileSync(filePath, JSON.stringify(items), 'utf8');
    }
  }

  for (const pref of manifest.prefectures) {
    const filePath = path.join(PUBLIC_ZOKUSHIN_DIR, pref.file);
    const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let changed = false;
    for (const entry of items) {
      const slug = matchedIdToSlug.get(entry.id);
      if (slug && entry.ms !== slug) {
        entry.ms = slug;
        changed = true;
      }
    }
    if (changed) {
      fs.writeFileSync(filePath, JSON.stringify(items), 'utf8');
    }
  }

  const enrichedCustomsCount = Object.keys(enrichment).length;
  const mergedZokushinCount = matchedIdToSlug.size;

  stats.mergedZokushinCount = mergedZokushinCount;
  stats.enrichedCustomsCount = enrichedCustomsCount;

  fs.writeFileSync(ENRICHMENT_PATH, JSON.stringify(enrichment, null, 2) + '\n', 'utf8');
  fs.writeFileSync(CITATIONS_PATH, JSON.stringify(citations, null, 2) + '\n', 'utf8');
  fs.writeFileSync(STATS_PATH, JSON.stringify(stats, null, 2) + '\n', 'utf8');

  console.log(
    JSON.stringify(
      {
        mergedZokushinCount,
        enrichedCustomsCount,
      },
      null,
      2,
    ),
  );
}

main();