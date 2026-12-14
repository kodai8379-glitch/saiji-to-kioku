import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { XMLParser } from 'fast-xml-parser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_PATH = path.join(ROOT, 'src', 'data', 'enriched-cache.json');

const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
});

function toArray(val) {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function stripHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractText(val) {
  if (val == null) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val).trim();
  if (typeof val === 'object') {
    if ('#text' in val) return String(val['#text']).trim();
    if ('ja' in val) return extractText(val.ja);
    if ('en' in val) return extractText(val.en);
  }
  return '';
}

async function fetchWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json, application/xml, text/xml, */*',
      },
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

function extractCommonsFilename(imageUrl) {
  if (!imageUrl) return null;
  try {
    const u = new URL(imageUrl);
    if (!u.hostname.includes('wikimedia.org')) return null;
    const thumbMatch = u.pathname.match(/\/thumb\/[^/]+\/[^/]+\/([^/]+)\//);
    if (thumbMatch) return decodeURIComponent(thumbMatch[1]);
    const directMatch = u.pathname.match(/\/commons\/[^/]+\/[^/]+\/([^/]+)$/);
    if (directMatch) return decodeURIComponent(directMatch[1]);
    return null;
  } catch {
    return null;
  }
}

async function fetchWikipediaAndMedia(wikipediaTitle) {
  if (!wikipediaTitle) return { wikipediaUrl: undefined, media: null };
  const url = `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikipediaTitle)}`;
  const raw = await fetchWithTimeout(url, 10000);
  if (!raw) return { wikipediaUrl: undefined, media: null };

  try {
    const data = JSON.parse(raw);
    if (data.type === 'disambiguation') {
      return {
        canonicalTitle: data.title || wikipediaTitle,
        wikipediaUrl: data.content_urls?.desktop?.page,
        media: null,
      };
    }
    const canonicalTitle = data.title || wikipediaTitle;
    const wikipediaUrl = data.content_urls?.desktop?.page;
    const thumb = data.thumbnail?.source;
    if (!thumb) return { canonicalTitle, wikipediaUrl, media: null };

    let credit = 'Wikimedia Commons';
    let license = 'Creative Commons / Public Domain';
    let sourcePageUrl = wikipediaUrl;

    const fileName = extractCommonsFilename(thumb);
    if (fileName) {
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${fileName}`)}&prop=imageinfo&iiprop=extmetadata|url&format=json`;
      const commonsRaw = await fetchWithTimeout(commonsUrl, 10000);
      if (commonsRaw) {
        try {
          const cj = JSON.parse(commonsRaw);
          const pages = cj?.query?.pages ?? {};
          const firstPage = Object.values(pages)[0];
          const info = firstPage?.imageinfo?.[0];
          if (info) {
            sourcePageUrl = info.descriptionurl ?? sourcePageUrl;
            const ext = info.extmetadata ?? {};
            if (ext.LicenseShortName?.value) {
              license = stripHtml(ext.LicenseShortName.value);
            }
            if (ext.Artist?.value) {
              const artist = stripHtml(ext.Artist.value).slice(0, 80);
              if (artist) credit = artist;
            }
          }
        } catch {
          // ignore
        }
      }
    }

    return {
      canonicalTitle,
      wikipediaUrl,
      media: {
        imageUrl: thumb,
        caption: data.description || `${wikipediaTitle}（Wikipedia / Wikimedia Commons）`,
        credit,
        license,
        sourcePageUrl,
      },
    };
  } catch {
    return { wikipediaUrl: undefined, media: null };
  }
}

async function fetchJapanSearchPdmFallback(customName) {
  const core = customName.replace(/（.*?）/g, '').trim();
  if (!core) return { media: null, pdmSources: [] };

  const url = `https://jpsearch.go.jp/api/item/search/jps-cross?keyword=${encodeURIComponent(core)}&f-rights=pdm&f-contents=thumb&size=5`;
  const raw = await fetchWithTimeout(url, 10000);
  if (!raw) return { media: null, pdmSources: [] };

  try {
    const json = JSON.parse(raw);
    const list = toArray(json.list);
    // タイトルかメタデータに関連キーワードが含まれるPDM資料を優先
    const relevant = list.filter((entry) => {
      const t = String(entry?.common?.title ?? '');
      if (!t || /株式|決算|官報|職員録/.test(t)) return false;
      return (
        t.includes(core) ||
        /年中行事|歳時|風俗|民俗|祭|双六|図会/.test(t)
      );
    });

    const picked = relevant[0];
    if (!picked) return { media: null, pdmSources: [] };

    const c = picked.common;
    const thumb = toArray(c.thumbnailUrl)[0];
    const contributors = toArray(c.contributor).slice(0, 2).join('／');
    const yearStr = toArray(c.temporal).join(' ') || '近世〜近代';
    const linkUrl = c.linkUrl;

    const media = thumb
      ? {
          imageUrl: thumb,
          caption: `${c.title}（国立国会図書館デジタルコレクション／パブリックドメイン）`,
          credit: contributors
            ? `${contributors}・国立国会図書館（ジャパンサーチ経由）`
            : '国立国会図書館デジタルコレクション（ジャパンサーチ経由）',
          license: 'PDM（パブリックドメイン）',
          sourcePageUrl: linkUrl,
        }
      : null;

    const pdmSources = c.title
      ? [
          {
            type: 'classical_book',
            title: c.title,
            author: contributors || undefined,
            publisherOrJournal: '国立国会図書館デジタルコレクション（ジャパンサーチ PDM）',
            yearOrEra: yearStr,
            excerpt: 'ジャパンサーチ経由で取得したパブリックドメインの古典・歴史資料図版。',
            url: linkUrl,
            isAutoCollected: true,
          },
        ]
      : [];

    return { media, pdmSources };
  } catch {
    return { media: null, pdmSources: [] };
  }
}

async function fetchWikiPageviews(wikipediaTitle) {
  if (!wikipediaTitle) return null;
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ja.wikipedia/all-access/user/${encodeURIComponent(wikipediaTitle)}/monthly/2025010100/2025123100`;
  const raw = await fetchWithTimeout(url, 10000);
  if (!raw) return null;

  try {
    const json = JSON.parse(raw);
    const items = toArray(json.items);
    if (items.length === 0) return null;

    const monthlyViews = new Array(12).fill(0);
    for (const item of items) {
      const ts = String(item.timestamp ?? '');
      if (ts.length >= 6) {
        const m = Number(ts.slice(4, 6));
        if (m >= 1 && m <= 12) monthlyViews[m - 1] = Number(item.views ?? 0);
      }
    }
    const totalViews = monthlyViews.reduce((acc, v) => acc + v, 0);
    if (totalViews <= 0) return null;

    let peakMonth = 1;
    let maxVal = -1;
    monthlyViews.forEach((v, idx) => {
      if (v > maxVal) {
        maxVal = v;
        peakMonth = idx + 1;
      }
    });

    return {
      year: 2025,
      totalViews,
      monthlyViews,
      peakMonth,
      fetchedAt: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

function isCleanAcademicPaper(title, journal, customName) {
  const core = customName.replace(/（.*?）/g, '');
  const hay = `${title} ${journal}`;
  if (/医学|臨床|看護|薬学|半導体|遺伝子|癌|手術|臨床検査|細胞|分子|歯科|建築構造/.test(hay)) {
    return hay.includes(core) && /民俗|文化|歴史|行事|食/.test(hay);
  }
  return title.includes(core) || /民俗|年中行事|祭礼|伝承|文化|食|儀礼|風習/.test(hay);
}

async function fetchJstagePapers(query, customName) {
  if (!query) return [];
  const url = `https://api.jstage.jst.go.jp/searchapi/do?service=3&keyword=${encodeURIComponent(query)}&count=5`;
  const raw = await fetchWithTimeout(url, 12000);
  if (!raw) return [];

  try {
    const parsed = xmlParser.parse(raw);
    const entries = toArray(parsed?.feed?.entry);
    const results = [];
    for (const entry of entries) {
      const title =
        extractText(entry?.article_title?.ja) ||
        extractText(entry?.title) ||
        extractText(entry?.article_title?.en);
      if (!title) continue;

      const journal =
        extractText(entry?.material_title?.ja) ||
        extractText(entry?.material_title?.en) ||
        'J-STAGE 収録論文';

      if (!isCleanAcademicPaper(title, journal, customName)) continue;

      const jaAuthors = toArray(entry?.author?.ja?.name).map(extractText).filter(Boolean);
      const enAuthors = toArray(entry?.author?.en?.name).map(extractText).filter(Boolean);
      const author = (jaAuthors.length ? jaAuthors : enAuthors).slice(0, 3).join('・') || undefined;
      const pubyear = extractText(entry?.pubyear) || '刊行年不明';
      const doi = extractText(entry?.['prism:doi']) || undefined;
      const linkObj = toArray(entry?.link)[0];
      const linkUrl =
        extractText(entry?.article_link?.ja) ||
        linkObj?.['@_href'] ||
        (doi ? `https://doi.org/${doi}` : undefined);

      results.push({
        type: 'academic_paper',
        title,
        author,
        publisherOrJournal: journal,
        yearOrEra: pubyear ? `${pubyear}年` : '刊行年不明',
        url: linkUrl,
        doi,
        isAutoCollected: true,
      });
      if (results.length >= 2) break;
    }
    return results;
  } catch {
    return [];
  }
}

function isRelevantNdlItem(item, customName) {
  const title = extractText(item?.title);
  if (!title) return false;
  if (/遺稿|小説|コミック|写真集|詩集|歌集|株式会社|決算|議事録|時刻表/.test(title)) {
    return false;
  }
  const subjects = toArray(item?.['dc:subject']).map(extractText);
  const hasCultureNdc = subjects.some((s) => /^(38|21|16|17|18|77|78|29)/.test(s));
  const core = customName.replace(/（.*?）/g, '');
  if (hasCultureNdc && (title.includes(core) || /民俗|行事|祭|風俗|郷土|信仰|歳時/.test(title))) {
    return true;
  }
  return title.includes(core);
}

async function fetchNdlBooks(query, customName) {
  if (!query) return [];
  const url = `https://ndlsearch.ndl.go.jp/api/opensearch?title=${encodeURIComponent(query)}&cnt=8`;
  const raw = await fetchWithTimeout(url, 15000);
  if (!raw) return [];

  try {
    const parsed = xmlParser.parse(raw);
    const items = toArray(parsed?.rss?.channel?.item);
    const relevant = items.filter((item) => isRelevantNdlItem(item, customName));

    const results = [];
    for (const item of relevant) {
      const title = extractText(item?.title);
      const link = extractText(item?.link);
      if (!title || !link) continue;

      const author = extractText(item?.['dc:creator']) || extractText(item?.author) || undefined;
      const publisher = extractText(item?.['dc:publisher']) || '国立国会図書館サーチ';
      const dateStr = extractText(item?.['dc:date']) || extractText(item?.['dcterms:issued']);
      const yearMatch = dateStr.match(/(1[0-9]{3}|20[0-2][0-9])/);
      const yearNum = yearMatch ? Number(yearMatch[1]) : 2000;

      results.push({
        type: yearNum <= 1945 ? 'classical_book' : 'published_book',
        title,
        author,
        publisherOrJournal: publisher,
        yearOrEra: dateStr || '刊行年不明',
        url: link,
        isAutoCollected: true,
      });
      if (results.length >= 2) break;
    }
    return results;
  } catch {
    return [];
  }
}

async function loadSeeds() {
  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  return [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST];
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (idx < items.length) {
        const current = idx++;
        results[current] = await worker(items[current], current);
      }
    }),
  );
  return results;
}

async function main() {
  const seeds = await loadSeeds();
  console.log(`Enriching & precision-cleaning ${seeds.length} featured customs...`);

  const updated = {};
  let completed = 0;

  await runPool(seeds, 4, async (seed) => {
    const [wikiRes, jstagePapers, ndlBooks] = await Promise.all([
      fetchWikipediaAndMedia(seed.wikipediaTitle),
      fetchJstagePapers(seed.jstageQuery, seed.name),
      fetchNdlBooks(seed.ndlQuery, seed.name),
    ]);
    const pvRes = await fetchWikiPageviews(
      wikiRes.canonicalTitle || seed.wikipediaTitle,
    );

    let finalMedia = wikiRes.media;
    let pdmSources = [];
    // 画像がない、またはクラシック関連ならジャパンサーチPDM図版を取得
    if (!finalMedia) {
      const pdm = await fetchJapanSearchPdmFallback(seed.name);
      if (pdm.media) finalMedia = pdm.media;
      pdmSources = pdm.pdmSources;
    }

    updated[seed.slug] = {
      slug: seed.slug,
      wikipediaTitle: seed.wikipediaTitle,
      wikipediaUrl: wikiRes.wikipediaUrl,
      media: finalMedia,
      wikiPageviews: pvRes,
      jstagePapers,
      ndlBooks,
      pdmSources,
      fetchedAt: new Date().toISOString().slice(0, 10),
    };

    completed++;
    if (completed % 18 === 0 || completed === seeds.length) {
      console.log(`Progress: ${completed}/${seeds.length}`);
    }
  });

  await fs.writeFile(CACHE_PATH, JSON.stringify(updated, null, 2), 'utf-8');

  const entries = Object.values(updated);
  console.log('=== Cleaned Enrichment Summary ===');
  console.log({
    totalCached: entries.length,
    withMedia: entries.filter((e) => e.media?.imageUrl).length,
    withPdmFallback: entries.filter((e) => e.media?.license?.includes('PDM')).length,
    withPv: entries.filter((e) => e.wikiPageviews?.totalViews > 0).length,
    jstageCount: entries.reduce((acc, e) => acc + (e.jstagePapers?.length ?? 0), 0),
    ndlCount: entries.reduce((acc, e) => acc + (e.ndlBooks?.length ?? 0), 0),
    pdmSourceCount: entries.reduce((acc, e) => acc + (e.pdmSources?.length ?? 0), 0),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
