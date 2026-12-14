import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const VALID_CATEGORIES = new Set([
  'annual',
  'lifecycle',
  'modern_import',
  'local_folk',
  'faith',
]);
const VALID_SEASONS = new Set(['spring', 'summer', 'autumn', 'winter', 'all']);
const VALID_ORIGIN_TYPES = new Set([
  'native',
  'chinese',
  'buddhist',
  'western',
  'commercial',
]);
const VALID_DECLINE_REASONS = new Set([
  'calendar_shift',
  'urbanization_fire_rules',
  'depopulation_aging',
  'westernization',
  'commercial_replacement',
  'community_decline',
  'disaster_isolation',
  'simplification',
]);
const VALID_SOURCE_TYPES = new Set([
  'classical_book',
  'published_book',
  'academic_paper',
  'official_archive',
  'survey_report',
]);

const normCoreName = (s) =>
  String(s || '')
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/[・\s　の之]/g, '')
    .replace(/祭り$/, '祭')
    .replace(/まつり$/, '祭')
    .trim();

function sanitizePrefs(prefs) {
  const arr = Array.isArray(prefs) ? prefs : [];
  const cleaned = arr
    .map((p) => String(p || '').trim())
    .map((p) => (p === 'ALL' ? 'ALL' : p.padStart(2, '0')))
    .filter((p) => p === 'ALL' || /^(0[1-9]|[1-3]\d|4[0-7])$/.test(p));
  return cleaned.length > 0 ? [...new Set(cleaned)] : ['13'];
}

function sanitizeMonths(months) {
  const arr = Array.isArray(months) ? months : [];
  const cleaned = arr
    .map((m) => Number(m))
    .filter((m) => Number.isInteger(m) && m >= 1 && m <= 12);
  return cleaned.length > 0 ? [...new Set(cleaned)] : [10];
}

function sanitizeSources(sources) {
  if (!Array.isArray(sources)) return [];
  return sources
    .filter((s) => s && typeof s.title === 'string' && s.title.trim().length > 0)
    .map((s) => ({
      ...s,
      type: VALID_SOURCE_TYPES.has(s.type) ? s.type : 'official_archive',
      title: s.title.trim(),
    }));
}

function validateCommon(item) {
  if (!item || typeof item !== 'object') return false;
  if (!item.slug || typeof item.slug !== 'string') return false;
  if (!item.name || typeof item.name !== 'string' || item.name.trim().length < 2)
    return false;
  if (!item.summary || typeof item.summary !== 'string' || item.summary.trim().length < 25)
    return false;
  const sources = sanitizeSources(item.sources);
  if (sources.length === 0) return false;

  item.name = item.name.trim();
  item.reading = String(item.reading || item.name).trim();
  item.summary = item.summary.trim();
  item.category = VALID_CATEGORIES.has(item.category) ? item.category : 'local_folk';
  item.season = VALID_SEASONS.has(item.season) ? item.season : 'all';
  item.originType = VALID_ORIGIN_TYPES.has(item.originType) ? item.originType : 'native';
  item.prefectures = sanitizePrefs(item.prefectures);
  item.scope = item.prefectures.includes('ALL')
    ? 'national'
    : item.prefectures.length > 1
      ? 'regional'
      : 'local';
  item.months = sanitizeMonths(item.months);
  item.declineReasons = Array.isArray(item.declineReasons)
    ? item.declineReasons.filter((d) => VALID_DECLINE_REASONS.has(d))
    : [];
  item.sources = sources;
  item.practiceScore = Math.max(0, Math.min(100, Number(item.practiceScore) || 35));
  item.awarenessScore = Math.max(0, Math.min(100, Number(item.awarenessScore) || 30));
  item.generationalScore = Math.max(
    0,
    Math.min(100, Number(item.generationalScore) || 30),
  );
  item.trend =
    item.trend === 'up' || item.trend === 'flat' || item.trend === 'down'
      ? item.trend
      : 'flat';
  return true;
}

async function readJson(relPath, fallback = []) {
  try {
    const raw = await fs.readFile(path.join(ROOT, relPath), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed;
  } catch {
    return fallback;
  }
}

async function main() {
  const nat = await import(
    pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href
  );
  const east = await import(
    pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href
  );
  const west = await import(
    pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href
  );

  const editorial = await readJson('src/data/editorial-imported.json', []);
  const catalog = await readJson('src/data/catalog-expanded.json', []);
  const ndlPdm = await readJson('src/data/ndl-pdm-customs.json', []);
  const ndlExcerpts = await readJson('src/data/ndl-lab-excerpts.json', {});
  const interpreted = await readJson('src/data/interpreted-public-customs.json', []);

  const seenSlugs = new Set();
  const seenNames = new Set();
  for (const item of [
    ...nat.NATIONAL_CUSTOMS,
    ...east.LOCAL_CUSTOMS_EAST,
    ...west.LOCAL_CUSTOMS_WEST,
    ...editorial,
    ...catalog,
    ...ndlPdm,
    ...interpreted,
  ]) {
    if (item.slug) seenSlugs.add(item.slug);
    if (item.name) seenNames.add(normCoreName(item.name));
  }

  const initialTotal =
    nat.NATIONAL_CUSTOMS.length +
    east.LOCAL_CUSTOMS_EAST.length +
    west.LOCAL_CUSTOMS_WEST.length +
    editorial.length +
    catalog.length +
    ndlPdm.length +
    interpreted.length;

  const stats = {
    adeac: 0,
    municipal: 0,
    academicFood: 0,
    ndlGunshi: 0,
    catalogExtra: 0,
    skippedInvalid: 0,
    skippedDup: 0,
  };

  function tryRegister(item) {
    if (!validateCommon(item)) {
      stats.skippedInvalid++;
      return false;
    }
    const core = normCoreName(item.name);
    if (!core || seenSlugs.has(item.slug) || seenNames.has(core)) {
      stats.skippedDup++;
      return false;
    }
    seenSlugs.add(item.slug);
    seenNames.add(core);
    return true;
  }

  // 1. Interpreted public sources (ADEAC, Municipal Web, J-STAGE + MAFF)
  for (const [key, relPath] of [
    ['adeac', 'editorial-inbox/swarm-adeac.json'],
    ['municipal', 'editorial-inbox/swarm-municipal.json'],
    ['academicFood', 'editorial-inbox/swarm-academic-food.json'],
  ]) {
    const items = await readJson(relPath, []);
    for (const item of items) {
      if (!tryRegister(item)) continue;
      item.isCopyrightedSourceInterpreted = true;
      item.media = null;
      item.rootsSummary = String(item.rootsSummary || item.summary).trim();
      interpreted.push(item);
      stats[key]++;
    }
  }

  // 2. NDL PDM Gunshi
  const ndlGunshi = await readJson('editorial-inbox/swarm-ndl-gunshi.json', []);
  for (const item of ndlGunshi) {
    if (!tryRegister(item)) continue;
    item.tier = 'ndl_pdm';
    item.media =
      item.media && typeof item.media.imageUrl === 'string' && item.media.imageUrl.includes('wikimedia.org')
        ? item.media
        : null;
    if (item.classicalExcerpt && item.classicalExcerpt.snippet) {
      ndlExcerpts[item.slug] = item.classicalExcerpt;
    }
    ndlPdm.push(item);
    stats.ndlGunshi++;
  }

  // 3. Wikipedia Untried Categories
  const catalogExtra = await readJson('editorial-inbox/swarm-catalog-extra.json', []);
  for (const item of catalogExtra) {
    if (!tryRegister(item)) continue;
    item.tier = 'catalog';
    catalog.push(item);
    stats.catalogExtra++;
  }

  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'interpreted-public-customs.json'),
    JSON.stringify(interpreted, null, 2) + '\n',
    'utf8',
  );
  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'ndl-pdm-customs.json'),
    JSON.stringify(ndlPdm, null, 2) + '\n',
    'utf8',
  );
  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'ndl-lab-excerpts.json'),
    JSON.stringify(ndlExcerpts, null, 2) + '\n',
    'utf8',
  );
  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'catalog-expanded.json'),
    JSON.stringify(catalog, null, 2) + '\n',
    'utf8',
  );

  const addedTotal =
    stats.adeac +
    stats.municipal +
    stats.academicFood +
    stats.ndlGunshi +
    stats.catalogExtra;

  console.log('=== Swarm Integration Summary ===');
  console.log(JSON.stringify({ initialTotal, addedTotal, ...stats }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
