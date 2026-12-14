import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://www.rekihaku.ac.jp';
const LOGIN_URL = `${BASE_URL}/up-cgi/login.pl?p=param/goi/db_param`;
const SEARCH_URL = `${BASE_URL}/up-cgi/searchrd.pl`;
const PAGE_URL = `${BASE_URL}/up-cgi/getconditionrd.pl`;

const CATEGORIES = [
  '居住', '衣服', '食習', '村制', '農業', '山林', '漁業', '労働',
  '交通・交易', '族制', '婚姻', '産育', '葬送', '年齢', '児童', '年中行事',
  '命名', '謎', '諺', '民謡', '昔話', '伝説', '信仰', '霊怪',
  '芸能', '競技', '予兆', '夢', '卜占', '禁忌', '呪術', '医療',
];

const PREFECTURES = [
  ['01', '北海道'], ['02', '青森県'], ['03', '岩手県'], ['04', '宮城県'],
  ['05', '秋田県'], ['06', '山形県'], ['07', '福島県'], ['08', '茨城県'],
  ['09', '栃木県'], ['10', '群馬県'], ['11', '埼玉県'], ['12', '千葉県'],
  ['13', '東京都'], ['14', '神奈川県'], ['15', '新潟県'], ['16', '富山県'],
  ['17', '石川県'], ['18', '福井県'], ['19', '山梨県'], ['20', '長野県'],
  ['21', '岐阜県'], ['22', '静岡県'], ['23', '愛知県'], ['24', '三重県'],
  ['25', '滋賀県'], ['26', '京都府'], ['27', '大阪府'], ['28', '兵庫県'],
  ['29', '奈良県'], ['30', '和歌山県'], ['31', '鳥取県'], ['32', '島根県'],
  ['33', '岡山県'], ['34', '広島県'], ['35', '山口県'], ['36', '徳島県'],
  ['37', '香川県'], ['38', '愛媛県'], ['39', '高知県'], ['40', '福岡県'],
  ['41', '佐賀県'], ['42', '長崎県'], ['43', '熊本県'], ['44', '大分県'],
  ['45', '宮崎県'], ['46', '鹿児島県'], ['47', '沖縄県'],
];

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'editorial-inbox', 'rekihaku-raw');
const OUT_PUBLIC_DIR = path.join(ROOT, 'public', 'data', 'rekihaku-glossary');
const OUT_STATS_PATH = path.join(ROOT, 'src', 'data', 'rekihaku-glossary-stats.json');

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_PUBLIC_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function decodeHtml(s) {
  return String(s || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SaijiToKiokuBot/1.0)',
          ...(options.headers || {}),
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.text();
    } catch (err) {
      if (attempt === retries) throw err;
      console.warn(`  Retry ${attempt}/${retries} after error: ${err.message}`);
      await sleep(3000);
    }
  }
}

function parseRows(html) {
  const rows = [];
  const trMatches = html.matchAll(/<TR\b[^>]*>([\s\S]*?)<\/TR>/gi);
  for (const tr of trMatches) {
    const trBody = tr[1];
    const tiMatch = trBody.match(/getdocrd\.pl\?[^"'<>]*\bti=(\d+)/i);
    if (!tiMatch) continue;
    const ti = Number(tiMatch[1]);
    const tds = [...trBody.matchAll(/<TD\b[^>]*>([\s\S]*?)<\/TD>/gi)].map((m) => m[1]);
    if (tds.length < 4) continue;
    const headword = decodeHtml(tds[1]);
    const place = decodeHtml(tds[2]);
    const meaning = decodeHtml(tds[3]);
    if (!headword) continue;
    rows.push({ ti, h: headword, p: place, m: meaning });
  }
  return rows;
}

function extractPrefectures(place, meaning) {
  const codes = new Set();
  const target = `${place || ''} ${(meaning || '').slice(0, 60)}`;
  for (const [code, name] of PREFECTURES) {
    if (target.includes(name)) codes.add(code);
  }
  // Handle short forms at start of place if full suffix omitted (rare, e.g. "青森県" vs "青森・岩手")
  if (codes.size === 0 && place) {
    for (const [code, name] of PREFECTURES) {
      const short = name.replace(/[都府県]$/, '');
      if (short.length >= 2 && place.includes(short)) {
        codes.add(code);
      }
    }
  }
  return [...codes];
}

async function initSearch(catName) {
  const loginHtml = await fetchWithRetry(LOGIN_URL);
  const hMatch = loginHtml.match(/NAME="HISTORY"\s+VALUE="([^"]+)"/i);
  if (!hMatch) throw new Error(`Failed to get HISTORY token for ${catName}`);
  const h = hMatch[1];

  await sleep(350);
  const searchBody = new URLSearchParams({
    HISTORY: h,
    h,
    p: 'param/goi/db_param',
    outd_s: '1',
    base: '0',
    sort_flg: '0',
    COL1: 'INDEX_3 INDEX_7 INDEX_11 INDEX_15 INDEX_19',
    FLD1: catName,
  });
  const searchHtml = await fetchWithRetry(SEARCH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: searchBody.toString(),
  });
  const countMatch = searchHtml.match(/検索結果：(\d+)件データが見つかりました/);
  const expectedCount = countMatch ? Number(countMatch[1]) : 0;
  return { h, expectedCount };
}

async function fetchPageZero(h) {
  await sleep(350);
  const firstBody = new URLSearchParams({
    outd_s: '1',
    kensuu: '100',
    sort_flg: '0',
    sort_opt: '',
    h,
    p: 'param/goi/db_param',
    crnt_history: '1',
    crnt_name: 'goi_idx_vie',
    page: '0',
    function: 'ジャンプ',
  });
  const firstHtml = await fetchWithRetry(PAGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: firstBody.toString(),
  });
  return { firstHtml, firstRows: parseRows(firstHtml) };
}

async function harvestCategory(idx, catName) {
  const cpPath = path.join(RAW_DIR, `${String(idx).padStart(2, '0')}-${catName}.json`);
  if (fs.existsSync(cpPath)) {
    const cached = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
    if (cached.rows.length >= cached.expectedCount) {
      console.log(`[${idx + 1}/${CATEGORIES.length}] ${catName}: loaded complete checkpoint (${cached.rows.length}/${cached.expectedCount})`);
      return cached;
    }
    console.log(`[${idx + 1}/${CATEGORIES.length}] ${catName}: patching missing page 0 (${cached.rows.length}/${cached.expectedCount})...`);
    const { h, expectedCount } = await initSearch(catName);
    const { firstRows } = await fetchPageZero(h);
    const byTi = new Map();
    for (const r of [...firstRows, ...cached.rows]) {
      if (!byTi.has(r.ti)) byTi.set(r.ti, r);
    }
    const merged = [...byTi.values()];
    if (merged.length >= expectedCount) {
      const updated = { category: catName, expectedCount, rows: merged };
      fs.writeFileSync(cpPath, JSON.stringify(updated), 'utf8');
      console.log(`  ${catName}: patched to ${merged.length}/${expectedCount}`);
      return updated;
    }
    console.log(`  ${catName}: still short (${merged.length}/${expectedCount}), falling back to full harvest`);
  }

  const { h, expectedCount } = await initSearch(catName);
  console.log(`[${idx + 1}/${CATEGORIES.length}] ${catName}: ${expectedCount} expected rows`);

  if (expectedCount === 0) {
    const empty = { category: catName, expectedCount: 0, rows: [] };
    fs.writeFileSync(cpPath, JSON.stringify(empty), 'utf8');
    return empty;
  }

  const { firstHtml, firstRows } = await fetchPageZero(h);
  const allRows = [...firstRows];

  // Extract updated history token if present
  const h2Match = firstHtml.match(/NAME="h"\s+VALUE="([^"]+)"/i);
  const currentH = h2Match ? h2Match[1] : h;

  const pageSize = firstRows.length >= 90 ? 100 : 50;
  const totalPages = Math.ceil(expectedCount / pageSize);

  for (let page = 1; page < totalPages; page++) {
    await sleep(350);
    const pageBody = new URLSearchParams({
      outd_s: String((page - 1) * pageSize + 1),
      kensuu: String(pageSize),
      sort_flg: '0',
      sort_opt: '',
      h: currentH,
      p: 'param/goi/db_param',
      crnt_history: '1',
      crnt_name: 'goi_idx_vie',
      page: String(page),
      function: 'ジャンプ',
    });
    const pageHtml = await fetchWithRetry(PAGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: pageBody.toString(),
    });
    const rows = parseRows(pageHtml);
    allRows.push(...rows);
    if ((page + 1) % 10 === 0 || page + 1 === totalPages) {
      console.log(`  ${catName}: page ${page + 1}/${totalPages} (${allRows.length} rows)`);
    }
  }

  // Deduplicate within category by ti just in case
  const byTi = new Map();
  for (const r of allRows) {
    if (!byTi.has(r.ti)) byTi.set(r.ti, r);
  }
  const result = {
    category: catName,
    expectedCount,
    rows: [...byTi.values()],
  };
  fs.writeFileSync(cpPath, JSON.stringify(result), 'utf8');
  return result;
}

async function main() {
  const catResults = [];
  for (let i = 0; i < CATEGORIES.length; i++) {
    const res = await harvestCategory(i, CATEGORIES[i]);
    catResults.push(res);
  }

  // Merge globally by ti
  const byTi = new Map();
  for (const { category, rows } of catResults) {
    for (const r of rows) {
      const existing = byTi.get(r.ti);
      if (existing) {
        if (!existing.c.includes(category)) existing.c.push(category);
      } else {
        byTi.set(r.ti, {
          ti: r.ti,
          h: r.h,
          p: r.p,
          pr: extractPrefectures(r.p, r.m),
          m: r.m,
          c: [category],
        });
      }
    }
  }

  const allEntries = [...byTi.values()];
  console.log(`Total unique Rekihaku glossary entries: ${allEntries.length}`);

  // Write category files
  const catManifest = [];
  for (let i = 0; i < CATEGORIES.length; i++) {
    const catName = CATEGORIES[i];
    const items = allEntries.filter((e) => e.c.includes(catName));
    const fileName = `cat-${String(i).padStart(2, '0')}.json`;
    fs.writeFileSync(path.join(OUT_PUBLIC_DIR, fileName), JSON.stringify(items), 'utf8');
    catManifest.push({ id: String(i).padStart(2, '0'), name: catName, count: items.length, file: fileName });
  }

  // Write prefecture files
  const prefManifest = [];
  for (const [code, name] of PREFECTURES) {
    const items = allEntries.filter((e) => e.pr.includes(code));
    const fileName = `pref-${code}.json`;
    fs.writeFileSync(path.join(OUT_PUBLIC_DIR, fileName), JSON.stringify(items), 'utf8');
    prefManifest.push({ code, name, count: items.length, file: fileName });
  }
  const unknownItems = allEntries.filter((e) => e.pr.length === 0);
  fs.writeFileSync(path.join(OUT_PUBLIC_DIR, 'pref-00.json'), JSON.stringify(unknownItems), 'utf8');
  prefManifest.push({ code: '00', name: '全国・地域未特定', count: unknownItems.length, file: 'pref-00.json' });

  const manifest = {
    sourceTitle: '民俗語彙データベース（綜合日本民俗語彙）',
    sourceUrl: 'https://www.rekihaku.ac.jp/up-cgi/login.pl?p=param/goi/db_param',
    harvestedAt: new Date().toISOString(),
    totalCount: allEntries.length,
    categories: catManifest,
    prefectures: prefManifest,
  };
  fs.writeFileSync(path.join(OUT_PUBLIC_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const stats = {
    totalCount: allEntries.length,
    harvestedAt: manifest.harvestedAt,
    mergedGlossaryCount: 0,
    enrichedCustomsCount: 0,
    categories: catManifest.map(({ id, name, count }) => ({ id, name, count })),
    prefectures: prefManifest.map(({ code, name, count }) => ({ code, name, count })),
  };
  fs.writeFileSync(OUT_STATS_PATH, JSON.stringify(stats, null, 2), 'utf8');
  console.log('Saved manifest and stats.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
