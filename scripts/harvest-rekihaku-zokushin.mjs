import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://www.rekihaku.ac.jp';
const LOGIN_URL_ZOKU = `${BASE_URL}/up-cgi/login.pl?p=param/zoku/db_param`;
const LOGIN_URL_ZOKU_SB = `${BASE_URL}/up-cgi/login.pl?p=param/zoku_sb/db_param`;
const SEARCH_URL = `${BASE_URL}/up-cgi/searchrd.pl`;
const PAGE_URL = `${BASE_URL}/up-cgi/getconditionrd.pl`;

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
const OUT_PUBLIC_DIR = path.join(ROOT, 'public', 'data', 'rekihaku-zokushin');
const OUT_STATS_PATH = path.join(ROOT, 'src', 'data', 'rekihaku-zokushin-stats.json');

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

import https from 'https';
const agent = new https.Agent({ rejectUnauthorized: false });

async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        agent,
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
    const meaning = decodeHtml(tds[1]);
    const headword = decodeHtml(tds[2]);
    const place = decodeHtml(tds[3]);
    if (!meaning) continue;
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

async function initSearch(type) {
  const loginUrl = type === 'zoku' ? LOGIN_URL_ZOKU : LOGIN_URL_ZOKU_SB;
  const p = type === 'zoku' ? 'param/zoku/db_param' : 'param/zoku_sb/db_param';
  
  const loginHtml = await fetchWithRetry(loginUrl);
  const hMatch = loginHtml.match(/NAME="HISTORY"\s+VALUE="([^"]+)"/i);
  if (!hMatch) throw new Error(`Failed to get HISTORY token for ${type}`);
  const h = hMatch[1];
  
  const body = new URLSearchParams({
    HISTORY: h, h: h, p: p, outd_s: '1', base: '0', sort_flg: '0',
    SEARCH: '検索',
    COL1: 'INDEX_1', FLD1: '', INDEX_ALL: '',
    COL2: 'INDEX_5', FLD2: '',
    COL3: 'INDEX_8', FLD3: '', FLD4: '',
    LOG4: 'OR', LOG5: 'OR',
    COL5: 'INDEX_10',
    FLD5: '*',
    kensuu: '500' // max out
  });
  if (type === 'zoku') {
    body.set('COL4', 'INDEX_9');
  }

  const resHtml = await fetchWithRetry(SEARCH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  
  const countMatch = resHtml.match(/(\d+)件データが見つかりました/);
  const expectedCount = countMatch ? parseInt(countMatch[1], 10) : 0;
  
  return { h, expectedCount, firstHtml: resHtml, firstRows: parseRows(resHtml) };
}

async function fetchPage(currentH, p, crnt_name, page, pageSize = 500) {
  const pageBody = new URLSearchParams({
    outd_s: String(page * pageSize + 1),
    kensuu: String(pageSize),
    sort_flg: '0',
    sort_opt: '',
    h: currentH,
    p: p,
    crnt_history: '1',
    crnt_name: crnt_name,
    page: String(page),
    function: 'ジャンプ',
  });
  const pageHtml = await fetchWithRetry(PAGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: pageBody.toString(),
  });
  return parseRows(pageHtml);
}

async function harvestCategory(type) {
  const cpPath = path.join(RAW_DIR, `zokushin-${type}.json`);
  const pageSize = 500;
  const p = type === 'zoku' ? 'param/zoku/db_param' : 'param/zoku_sb/db_param';
  const crnt_name = type === 'zoku' ? 'zoku_idx_vie' : 'zoku_sb_idx_vie';

  if (fs.existsSync(cpPath)) {
    const cached = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
    if (cached.rows && cached.rows.length >= cached.expectedCount) {
      console.log(`[Cache] ${type}: ${cached.rows.length}/${cached.expectedCount} rows`);
      return cached;
    }
    console.log(`[Patch] ${type}: patching missing page 0 (${cached.rows.length}/${cached.expectedCount})...`);
    const { h, expectedCount, firstHtml } = await initSearch(type);
    const h2Match = firstHtml.match(/NAME="h"\s+VALUE="([^"]+)"/i);
    const currentH = h2Match ? h2Match[1] : h;
    await sleep(350);
    const page0Rows = await fetchPage(currentH, p, crnt_name, 0, pageSize);
    const byTi = new Map();
    for (const r of [...page0Rows, ...cached.rows]) {
      if (!byTi.has(r.ti)) byTi.set(r.ti, r);
    }
    const merged = [...byTi.values()].sort((a, b) => a.ti - b.ti);
    if (merged.length >= expectedCount) {
      const result = { type, expectedCount, rows: merged };
      fs.writeFileSync(cpPath, JSON.stringify(result), 'utf8');
      console.log(`  ${type}: patched to ${merged.length}/${expectedCount} rows`);
      return result;
    }
    console.log(`  ${type}: still short (${merged.length}/${expectedCount}), falling back to full harvest`);
  }

  const { h, expectedCount, firstHtml } = await initSearch(type);
  console.log(`[Init] ${type}: ${expectedCount} expected rows`);

  if (expectedCount === 0) {
    const empty = { type, expectedCount: 0, rows: [] };
    fs.writeFileSync(cpPath, JSON.stringify(empty), 'utf8');
    return empty;
  }

  const allRows = [];
  const h2Match = firstHtml.match(/NAME="h"\s+VALUE="([^"]+)"/i);
  const currentH = h2Match ? h2Match[1] : h;

  const totalPages = Math.ceil(expectedCount / pageSize);

  for (let page = 0; page < totalPages; page++) {
    await sleep(350);
    try {
      const rows = await fetchPage(currentH, p, crnt_name, page, pageSize);
      allRows.push(...rows);
      if ((page + 1) % 5 === 0 || page + 1 === totalPages) {
        console.log(`  ${type}: page ${page + 1}/${totalPages} (${allRows.length} rows)`);
      }
    } catch (err) {
      console.error(`Error on page ${page}:`, err);
      await sleep(2000);
      const rows = await fetchPage(currentH, p, crnt_name, page, pageSize);
      allRows.push(...rows);
    }
  }

  const byTi = new Map();
  for (const r of allRows) {
    if (!byTi.has(r.ti)) byTi.set(r.ti, r);
  }
  const result = {
    type,
    expectedCount,
    rows: [...byTi.values()].sort((a, b) => a.ti - b.ti),
  };
  fs.writeFileSync(cpPath, JSON.stringify(result), 'utf8');
  return result;
}

async function main() {
  const TYPES = ['zoku', 'zoku_sb'];
  const TYPE_NAMES = { 'zoku': '動植物', 'zoku_sb': '身体・病' };
  const catResults = [];
  
  for (const t of TYPES) {
    const res = await harvestCategory(t);
    catResults.push(res);
  }

  // Assign distinct fake TI ranges if they overlap across the two DBs, or use a composite key.
  // Wait, Zokushin and Zokushin SB might have overlapping TIs (e.g. ti=1, ti=2 for both).
  // So we prefix them.
  const byId = new Map();
  for (const { type, rows } of catResults) {
    for (const r of rows) {
      const globalId = `${type}-${r.ti}`;
      const existing = byId.get(globalId);
      if (existing) {
        if (!existing.c.includes(TYPE_NAMES[type])) existing.c.push(TYPE_NAMES[type]);
      } else {
        byId.set(globalId, {
          id: globalId,
          h: r.h,
          p: r.p,
          pr: extractPrefectures(r.p, r.m),
          m: r.m,
          c: [TYPE_NAMES[type]],
        });
      }
    }
  }

  const allEntries = [...byId.values()];
  console.log(`Total unique Rekihaku Zokushin entries: ${allEntries.length}`);

  // Write category files
  const catManifest = [];
  for (const type of TYPES) {
    const catName = TYPE_NAMES[type];
    const items = allEntries.filter((e) => e.c.includes(catName));
    const fileName = `cat-${type}.json`;
    fs.writeFileSync(path.join(OUT_PUBLIC_DIR, fileName), JSON.stringify(items), 'utf8');
    catManifest.push({ id: type, name: catName, count: items.length, file: fileName });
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
    sourceTitle: '俗信データベース',
    sourceUrl: 'https://www.rekihaku.ac.jp/doc/zoku.html',
    harvestedAt: new Date().toISOString(),
    totalCount: allEntries.length,
    categories: catManifest,
    prefectures: prefManifest,
  };
  fs.writeFileSync(path.join(OUT_PUBLIC_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const stats = {
    totalCount: allEntries.length,
    harvestedAt: manifest.harvestedAt,
    mergedZokushinCount: 0,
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
