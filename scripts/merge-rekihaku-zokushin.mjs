import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_ZOKUSHIN_DIR = path.join(ROOT, 'public', 'data', 'rekihaku-zokushin');
const STATS_PATH = path.join(ROOT, 'src', 'data', 'rekihaku-zokushin-stats.json');
const ENRICHMENT_PATH = path.join(ROOT, 'src', 'data', 'folk-zokushin-enrichment.json');
const CITATIONS_PATH = path.join(ROOT, 'src', 'data', 'ndl-lab-citations.json');

const SOURCE_TITLE = '俗信データベース（国立歴史民俗博物館）';
const SOURCE_URL = 'https://www.rekihaku.ac.jp/doc/zoku.html';

const normKana = (s) =>
  String(s || '')
    .normalize('NFKC')
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/[・･\s　\-‐‑–—―「」『』\[\]【】]/g, '')
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .toLowerCase()
    .trim();

const isPureHiragana = (s) => /^[ぁ-んー]+$/.test(s);
const isHiraganaChar = (c) => Boolean(c && /^[ぁ-んー]$/.test(c));

// Unambiguous folkway keywords -> featured slug (national / pan-regional)
const FEATURED_TERM_ALIASES = [
  ['冬至', 'toji-yuzuyu'],
  ['ゆず湯', 'toji-yuzuyu'],
  ['柚子湯', 'toji-yuzuyu'],
  ['節分', 'setsubun'],
  ['豆まき', 'setsubun'],
  ['土用の丑', 'doyo-no-ushi'],
  ['七夕', 'tanabata'],
  ['お盆', 'obon'],
  ['盂蘭盆', 'obon'],
  ['彼岸', 'higan'],
  ['十五夜', 'jugoya'],
  ['十三夜', 'jusanya'],
  ['卯月八日', 'uzukiyoka-tentobana'],
  ['端午', 'tango-no-sekku'],
  ['菖蒲湯', 'tango-no-sekku'],
  ['亥の子', 'inoko'],
  ['初午', 'hatsuuma'],
  ['七草がゆ', 'nanakusa-gayu'],
  ['七草粥', 'nanakusa-gayu'],
  ['ひな祭', 'hinamatsuri'],
  ['雛祭', 'hinamatsuri'],
  ['小正月', 'koshogatsu-dondoyaki'],
  ['どんど焼', 'koshogatsu-dondoyaki'],
  ['どんと焼', 'koshogatsu-dondoyaki'],
  ['左義長', 'koshogatsu-dondoyaki'],
  ['庚申', 'koshin-machi'],
  ['灌仏会', 'kanbutsue-hanamatsuri'],
  ['花まつり', 'kanbutsue-hanamatsuri'],
  ['針供養', 'harikuyo'],
  ['虫送り', 'mushi-okuri'],
  ['虫追い', 'mushi-okuri'],
  ['事八日', 'kotoyoka'],
  ['八朔', 'hassaku'],
  ['鏡開き', 'kagamibiraki'],
  ['お宮参り', 'omiyamairi'],
  ['宮参り', 'omiyamairi'],
  ['お食い初め', 'okuizome'],
  ['百日祝い', 'okuizome'],
  ['煤払い', 'susuharai'],
  ['虫干し', 'mushiboshi'],
  ['土用干し', 'mushiboshi'],
  ['重陽', 'choyo-no-sekku'],
  ['夏越', 'nagoshi-no-harae'],
  ['茅の輪', 'nagoshi-no-harae'],
  ['地蔵盆', 'jizobon'],
  ['酉の市', 'torinoichi'],
  ['ふいご祭', 'fuigo-matsuri'],
  ['鞴祭', 'fuigo-matsuri'],
  ['川浸り', 'kawabitarimochi'],
  ['厄落とし', 'tsujigiri-yakubarai'],
  ['除夜の鐘', 'joya-no-kane'],
  ['年越しそば', 'toshikoshi-soba'],
  ['年越そば', 'toshikoshi-soba'],
  ['おせち', 'osechi-ryori'],
  ['初詣', 'hatsumode'],
  ['十日夜', 'tokan-ya'],
  ['山の神講', 'ko-yama-no-kami'],
  ['田の神講', 'ko-yama-no-kami'],
];

// Terms that commonly cause substring false positives in folk-belief text
const TEXT_STOPLIST = new Set([
  '花見',
  'さつま',
  'にごみ',
  '七五三',
  '正月',
  '祭り',
  'まつり',
  'お祭り',
  '年中行事',
  '神事',
  '講',
  '盆',
  '節句',
  '供養',
  '祝い',
  'お祝い',
  '見合い',
  '潮干狩',
  '海水浴',
  'だんご',
  '団子',
  'もち',
  '餅',
  '雑煮',
]);

function loadAllCustoms() {
  const customs = [];
  const seenSlugs = new Set();

  const pushCustom = (slug, name, scope, prefs, tier) => {
    if (!slug || !name || seenSlugs.has(slug)) return;
    seenSlugs.add(slug);
    const core = String(name).replace(/（.*?）|\(.*?\)/g, '').trim();
    customs.push({
      slug,
      name,
      core,
      normName: normKana(core),
      scope: scope || 'local',
      prefs: Array.isArray(prefs) ? prefs : [],
      tier,
    });
  };

  for (const file of [
    'src/data/customs-national.ts',
    'src/data/customs-local-east.ts',
    'src/data/customs-local-west.ts',
  ]) {
    const txt = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const blocks = txt.split(/\{\s*\r?\n\s*(?:id|slug):/).slice(1);
    for (const b of blocks) {
      const slug = (b.match(/\bslug:\s*['"]([^'"]+)['"]/) || [])[1];
      const name = (b.match(/\bname:\s*['"]([^'"]+)['"]/) || [])[1];
      const scope = (b.match(/\bscope:\s*['"]([^'"]+)['"]/) || [])[1] || 'local';
      const prefBlock = (b.match(/\bprefectures:\s*\[([^\]]*)\]/) || [])[1] || '';
      const prefs = [...prefBlock.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
      pushCustom(slug, name, scope, prefs, 'featured');
    }
  }

  for (const [file, tier] of [
    ['src/data/editorial-imported.json', 'editorial'],
    ['src/data/catalog-expanded.json', 'catalog'],
    ['src/data/ndl-pdm-customs.json', 'ndl_pdm'],
    ['src/data/interpreted-public-customs.json', 'interpreted_public'],
  ]) {
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p)) continue;
    const arr = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const item of arr) {
      pushCustom(item.slug, item.name, item.scope, item.prefectures, tier);
    }
  }

  return { customs, seenSlugs };
}

function matchesTermInText(text, term) {
  let idx = text.indexOf(term);
  while (idx !== -1) {
    if (isPureHiragana(term) && term.length <= 4) {
      const prev = idx > 0 ? text[idx - 1] : '';
      const next = idx + term.length < text.length ? text[idx + term.length] : '';
      if (isHiraganaChar(prev) || isHiraganaChar(next)) {
        idx = text.indexOf(term, idx + 1);
        continue;
      }
    }
    return true;
  }
  return false;
}

function main() {
  if (!fs.existsSync(path.join(PUBLIC_ZOKUSHIN_DIR, 'manifest.json'))) {
    throw new Error('manifest.json not found. Run harvest-rekihaku-zokushin.mjs first.');
  }

  const { customs, seenSlugs } = loadAllCustoms();
  console.log(`Loaded ${customs.length} existing customs.`);

  // 1. Exact single-word headword index: `${pref}|${normName}` -> slug (same-prefecture only, name match, len >= 3)
  const headwordIndex = new Map();
  for (const c of customs) {
    if (c.normName.length < 3) continue;
    const prefs = c.scope === 'national' ? ['ALL', ...c.prefs] : c.prefs;
    for (const p of prefs) {
      const key = `${p}|${c.normName}`;
      if (!headwordIndex.has(key)) headwordIndex.set(key, c.slug);
    }
  }

  // 2. Active curated aliases (verified slug exists)
  const activeAliases = FEATURED_TERM_ALIASES.filter(([, slug]) => seenSlugs.has(slug));
  const aliasTerms = new Set(activeAliases.map(([t]) => t));

  // 3. Text match candidates by prefecture (and national), len >= 3, not in stoplist
  const nationalTextCandidates = [];
  const prefTextCandidates = new Map(); // pref -> Array<{ core, slug }>

  for (const c of customs) {
    if (!c.core || c.core.length < 3) continue;
    if (TEXT_STOPLIST.has(c.core) || aliasTerms.has(c.core)) continue;
    // Skip generic anniversary names like "〇〇の日" unless already handled via aliases
    if (c.core.endsWith('の日') && c.tier !== 'featured') continue;

    if (c.scope === 'national') {
      nationalTextCandidates.push({ core: c.core, slug: c.slug });
    } else {
      for (const p of c.prefs) {
        if (!prefTextCandidates.has(p)) prefTextCandidates.set(p, []);
        prefTextCandidates.get(p).push({ core: c.core, slug: c.slug });
      }
    }
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_ZOKUSHIN_DIR, 'manifest.json'), 'utf8'));
  const stats = JSON.parse(fs.readFileSync(STATS_PATH, 'utf8'));
  const citations = JSON.parse(fs.readFileSync(CITATIONS_PATH, 'utf8'));

  // Clean out any prior auto-collected Zokushin DB citations before re-applying
  for (const slug of Object.keys(citations)) {
    if (Array.isArray(citations[slug])) {
      citations[slug] = citations[slug].filter(
        (c) => c.url !== SOURCE_URL && !(c.title && c.title.includes('俗信データベース')),
      );
      if (citations[slug].length === 0) delete citations[slug];
    }
  }

  const enrichment = {};
  const matchedIdToSlug = new Map();

  function addEnrichment(slug, entry) {
    if (!Array.isArray(enrichment[slug])) enrichment[slug] = [];
    const list = enrichment[slug];
    if (list.some((n) => n.id === entry.id)) return;
    if (list.length < 8) {
      // Prefer diversity: if we already have >= 4 notes and this exact (place+headword) already exists, skip to leave room for others
      if (list.length >= 4 && list.some((n) => n.place === (entry.p || '') && n.headword === entry.h)) {
        return;
      }
      list.push({
        id: entry.id,
        headword: entry.h,
        place: entry.p || '',
        meaning: entry.m || '',
        categories: entry.c || [],
        sourceTitle: SOURCE_TITLE,
        sourceUrl: SOURCE_URL,
      });
    }

    if (!Array.isArray(citations[slug])) citations[slug] = [];
    const hasCitation = citations[slug].some(
      (c) => c.url === SOURCE_URL || (c.title && c.title.includes('俗信データベース')),
    );
    if (!hasCitation) {
      citations[slug].push({
        type: 'official_archive',
        title: SOURCE_TITLE,
        author: '国立歴史民俗博物館',
        publisherOrJournal: '国立歴史民俗博物館（動植物編・身体・病編）',
        yearOrEra: 'DB公開',
        url: SOURCE_URL,
        isAutoCollected: true,
      });
    }
  }

  for (const cat of manifest.categories) {
    const filePath = path.join(PUBLIC_ZOKUSHIN_DIR, cat.file);
    const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let fileChanged = false;

    for (const entry of items) {
      // Clear stale ms first
      if ('ms' in entry) {
        delete entry.ms;
        fileChanged = true;
      }

      const text = entry.m || '';
      const entryPrefs = entry.pr || [];
      let matchedSlug = null;

      // Priority 1: Curated featured folkway mentions in Zokushin sentence
      for (const [term, slug] of activeAliases) {
        if (text.includes(term)) {
          matchedSlug = slug;
          break;
        }
      }

      // Priority 2: Exact single-word headword match (same prefecture) against custom name
      if (!matchedSlug && entry.h && !/[\s　]/.test(entry.h.trim())) {
        const nk = normKana(entry.h);
        if (nk.length >= 3) {
          for (const p of entryPrefs) {
            const hit = headwordIndex.get(`${p}|${nk}`);
            if (hit) {
              matchedSlug = hit;
              break;
            }
          }
        }
      }

      // Priority 3: Same-prefecture custom core name (>= 3 chars) in Zokushin sentence
      if (!matchedSlug) {
        for (const p of entryPrefs) {
          const cands = prefTextCandidates.get(p);
          if (!cands) continue;
          for (const cand of cands) {
            if (matchesTermInText(text, cand.core)) {
              matchedSlug = cand.slug;
              break;
            }
          }
          if (matchedSlug) break;
        }
      }

      // Priority 4: National custom core name (>= 3 chars) in Zokushin sentence
      if (!matchedSlug) {
        for (const cand of nationalTextCandidates) {
          if (matchesTermInText(text, cand.core)) {
            matchedSlug = cand.slug;
            break;
          }
        }
      }

      if (matchedSlug) {
        matchedIdToSlug.set(entry.id, matchedSlug);
        entry.ms = matchedSlug;
        fileChanged = true;
        addEnrichment(matchedSlug, entry);
      }
    }

    if (fileChanged) {
      fs.writeFileSync(filePath, JSON.stringify(items), 'utf8');
    }
  }

  // Stamp `ms` onto prefecture files too (and clear stale `ms`)
  for (const pref of manifest.prefectures) {
    const filePath = path.join(PUBLIC_ZOKUSHIN_DIR, pref.file);
    const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let changed = false;
    for (const entry of items) {
      const slug = matchedIdToSlug.get(entry.id);
      if (slug) {
        if (entry.ms !== slug) {
          entry.ms = slug;
          changed = true;
        }
      } else if ('ms' in entry) {
        delete entry.ms;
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
        totalZokushin: stats.totalCount,
        mergedZokushinCount,
        enrichedCustomsCount,
        sampleEnrichedSlugs: Object.keys(enrichment).slice(0, 20),
      },
      null,
      2,
    ),
  );
}

main();
