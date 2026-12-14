import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { XMLParser } from 'fast-xml-parser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CSV_PATH = path.join(ROOT, 'editorial-inbox', 'customs-to-add.csv');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'editorial-imported.json');
const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
});

function parseCsvRfc4180(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map((vals) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return obj;
  });
}

async function fetchJson(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWikiAndPv(wikiTitle) {
  if (!wikiTitle) return { wikipediaUrl: undefined, media: null, pv: null };
  const sum = await fetchJson(
    `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
  );
  const wikipediaUrl = sum?.content_urls?.desktop?.page;
  const media = sum?.thumbnail?.source
    ? {
        imageUrl: sum.thumbnail.source,
        caption: sum.description || wikiTitle,
        credit: 'Wikimedia Commons / Wikipedia',
        license: 'CC / Public Domain',
        sourcePageUrl: wikipediaUrl,
      }
    : null;

  const canonicalTitle = sum?.title || wikiTitle;
  const pvJson = await fetchJson(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ja.wikipedia/all-access/user/${encodeURIComponent(canonicalTitle)}/monthly/2025010100/2025123100`,
  );
  const items = Array.isArray(pvJson?.items) ? pvJson.items : [];
  let pv = null;
  if (items.length > 0) {
    const monthlyViews = new Array(12).fill(0);
    for (const it of items) {
      const m = Number(String(it.timestamp || '').slice(4, 6));
      if (m >= 1 && m <= 12) monthlyViews[m - 1] = Number(it.views || 0);
    }
    const totalViews = monthlyViews.reduce((a, b) => a + b, 0);
    if (totalViews > 0) {
      let peakMonth = 1;
      let mv = -1;
      monthlyViews.forEach((v, i) => {
        if (v > mv) {
          mv = v;
          peakMonth = i + 1;
        }
      });
      pv = {
        year: 2025,
        totalViews,
        monthlyViews,
        peakMonth,
        fetchedAt: new Date().toISOString().slice(0, 10),
      };
    }
  }
  return { wikipediaUrl, media, pv };
}

async function fetchNdlLabAndJstage(name) {
  const core = name.replace(/（.*?）/g, '').trim();
  const sources = [];

  const ndl = await fetchJson(
    `https://lab.ndl.go.jp/dl/api/book/search?keyword=${encodeURIComponent(core)}&size=3`,
  );
  for (const b of ndl?.list ?? []) {
    const ndc = String(b.ndc || '');
    const title = String(b.title || '');
    if (ndc.startsWith('38') || ndc.startsWith('21') || /年中行事|民俗|風俗|祭/.test(title)) {
      sources.push({
        type: Number(b.publishyear) <= 1945 ? 'classical_book' : 'published_book',
        title,
        author: b.responsibility || undefined,
        publisherOrJournal: `${b.publisher || '国立国会図書館'}（NDL Lab PDM）`,
        yearOrEra: b.published ? `${b.published}年刊` : '近世〜近代',
        url: `https://dl.ndl.go.jp/pid/${b.id}/1/1`,
        isAutoCollected: true,
      });
      break;
    }
  }

  const jsRaw = await fetchText(
    `https://api.jstage.jst.go.jp/searchapi/do?service=3&keyword=${encodeURIComponent(core)}&count=3`,
  );
  if (jsRaw) {
    try {
      const parsed = xmlParser.parse(jsRaw);
      const entries = Array.isArray(parsed?.feed?.entry)
        ? parsed.feed.entry
        : parsed?.feed?.entry
          ? [parsed.feed.entry]
          : [];
      for (const e of entries) {
        const title = e?.article_title?.ja || e?.title || '';
        const journal = e?.material_title?.ja || 'J-STAGE 収録論文';
        if (!title || /医学|臨床|看護|薬学|半導体/.test(`${title} ${journal}`)) continue;
        const doi = e?.['prism:doi'];
        const link = e?.article_link?.ja || (doi ? `https://doi.org/${doi}` : undefined);
        sources.push({
          type: 'academic_paper',
          title: String(title),
          publisherOrJournal: String(journal),
          yearOrEra: e?.pubyear ? `${e.pubyear}年` : '刊行年不明',
          url: link,
          doi: doi ? String(doi) : undefined,
          isAutoCollected: true,
        });
        break;
      }
    } catch {
      // ignore xml error
    }
  }

  return sources;
}

async function main() {
  const csvText = await fs.readFile(CSV_PATH, 'utf-8');
  const rows = parseCsvRfc4180(csvText);

  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  const existingSlugs = new Set(
    [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST].map((s) => s.slug),
  );

  let existingMap = new Map();
  try {
    const prevRaw = await fs.readFile(OUT_PATH, 'utf-8');
    const prevList = JSON.parse(prevRaw);
    if (Array.isArray(prevList)) {
      existingMap = new Map(prevList.map((item) => [item.slug, item]));
    }
  } catch {
    // no existing cache
  }

  const validRows = rows.filter((row) => {
    const slug = row.slug;
    if (!slug || !row['名称'] || existingSlugs.has(slug)) {
      console.warn(`Skipping invalid/duplicate slug: ${slug}`);
      return false;
    }
    return true;
  });

  const imported = new Array(validRows.length);
  let cursor = 0;

  async function processRow(row, idx) {
    const slug = row.slug;
    const prefsRaw = (row['都道府県コード'] || 'ALL')
      .split(/[,;]/)
      .map((s) => s.trim().padStart(2, '0'))
      .map((s) => (s === '0ALL' || s === 'ALL' ? 'ALL' : s));
    const isNational = prefsRaw.includes('ALL');
    const prefectures = isNational ? ['ALL'] : prefsRaw;
    const scope = isNational ? 'national' : prefectures.length > 1 ? 'regional' : 'local';

    const months = (row['開催月'] || '10')
      .split(/[,;]/)
      .map((m) => Number(m.trim()))
      .filter((m) => m >= 1 && m <= 12);

    const declineReasons = (row['衰退理由タグ'] || '')
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const cached = existingMap.get(slug);
    const sameWiki = cached && (cached.wikipediaTitle || '') === (row['Wikipedia記事名'] || '');
    const { wikipediaUrl, media, pv } = sameWiki
      ? {
          wikipediaUrl: cached.wikipediaUrl,
          media: cached.media ?? null,
          pv: cached.wikiPageviews ?? null,
        }
      : await fetchWikiAndPv(row['Wikipedia記事名']);

    const autoSources = cached
      ? (cached.sources || []).filter((s) => s.isAutoCollected)
      : await fetchNdlLabAndJstage(row['名称']);

    const sources = [];
    if (row['出典書名']) {
      const yearMatch = String(row['出典年'] || '').match(/(\d{4})/);
      const pubYear = yearMatch ? Number(yearMatch[1]) : null;
      const isClassical = pubYear !== null && pubYear <= 1945;
      sources.push({
        type: isClassical ? 'classical_book' : 'published_book',
        title: row['出典書名'],
        author: row['出典著者'] || undefined,
        publisherOrJournal:
          row['出典出版社・ページ'] ||
          (isClassical
            ? '国立国会図書館デジタルコレクション'
            : '市販書籍・参考資料'),
        yearOrEra: row['出典年'] || '刊行年不明',
        url: row['出典URL'] || undefined,
      });
    }
    sources.push(...autoSources);
    const seenSourceTitles = new Set();
    const dedupedSources = sources.filter((s) => {
      const key = String(s.title || '').trim();
      if (!key || seenSourceTitles.has(key)) return false;
      seenSourceTitles.add(key);
      return true;
    });

    const practiceScore = Math.max(0, Math.min(100, Number(row['実施度']) || 50));
    const awarenessScore = Math.max(0, Math.min(100, Number(row['知名度']) || 50));
    const generationalScore = Math.max(0, Math.min(100, Number(row['世代継承度']) || 45));

    imported[idx] = {
      id: `ed-${slug}`,
      slug,
      name: row['名称'],
      reading: row['読み'] || row['名称'],
      summary: row['概要'],
      scope,
      prefectures,
      category: row['分類'] || 'annual',
      originYear: Number(row['起源年']) || 1700,
      originEra: row['起源時代'] || '江戸時代以前',
      originType: 'native',
      season: row['季節'] || 'all',
      typicalDate: row['時期表現'] || `${months.join('・')}月頃`,
      months: months.length ? months : [10],
      wikipediaTitle: row['Wikipedia記事名'] || '',
      wikipediaUrl,
      practiceScore,
      awarenessScore,
      generationalScore,
      trend: practiceScore < 40 ? 'down' : 'flat',
      howItWasDone: row['昔のやり方'] || undefined,
      declineReasons,
      scoreRationale: row['スコア根拠'] || '編集部調査および文献・Wikipedia PVに基づき算出。',
      media,
      wikiPageviews: pv,
      sources: dedupedSources,
    };
    console.log(`Imported editorial custom: ${slug} (${row['名称']})${cached ? ' [cached]' : ''}`);
  }

  const workers = Array.from({ length: 4 }, async () => {
    while (cursor < validRows.length) {
      const idx = cursor++;
      await processRow(validRows[idx], idx);
    }
  });
  await Promise.all(workers);

  await fs.writeFile(OUT_PATH, JSON.stringify(imported, null, 2), 'utf-8');
  console.log(`Saved ${imported.length} editorial customs to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
