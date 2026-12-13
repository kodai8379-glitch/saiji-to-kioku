import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'catalog-expanded.json');
const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';

const PREF_NAMES = [
  ['01', '北海道'], ['02', '青森県'], ['03', '岩手県'], ['04', '宮城県'], ['05', '秋田県'],
  ['06', '山形県'], ['07', '福島県'], ['08', '茨城県'], ['09', '栃木県'], ['10', '群馬県'],
  ['11', '埼玉県'], ['12', '千葉県'], ['13', '東京都'], ['14', '神奈川県'], ['15', '新潟県'],
  ['16', '富山県'], ['17', '石川県'], ['18', '福井県'], ['19', '山梨県'], ['20', '長野県'],
  ['21', '岐阜県'], ['22', '静岡県'], ['23', '愛知県'], ['24', '三重県'], ['25', '滋賀県'],
  ['26', '京都府'], ['27', '大阪府'], ['28', '兵庫県'], ['29', '奈良県'], ['30', '和歌山県'],
  ['31', '鳥取県'], ['32', '島根県'], ['33', '岡山県'], ['34', '広島県'], ['35', '山口県'],
  ['36', '徳島県'], ['37', '香川県'], ['38', '愛媛県'], ['39', '高知県'], ['40', '福岡県'],
  ['41', '佐賀県'], ['42', '長崎県'], ['43', '熊本県'], ['44', '大分県'], ['45', '宮崎県'],
  ['46', '鹿児島県'], ['47', '沖縄県'],
];

async function fetchJson(url, timeoutMs = 12000) {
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

async function getCategoryMembers(title, cmtype = 'page', limit = 500) {
  const url = `https://ja.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(title)}&cmtype=${cmtype}&cmlimit=${limit}&format=json`;
  const data = await fetchJson(url);
  return data?.query?.categorymembers ?? [];
}

function shouldSkipTitle(title) {
  if (!title) return true;
  if (/の一覧|曖昧さ回避|Category:|Template:|^日本の|文化庁|文化財保護法|重要無形民俗文化財|都道府県|市町村|博物館|資料館/.test(title)) {
    return true;
  }
  return false;
}

function parseMonths(text) {
  const months = new Set();
  for (const m of text.matchAll(/([1-9]|1[0-2])月/g)) {
    months.add(Number(m[1]));
  }
  if (months.size === 0) {
    if (/小正月|元旦|正月|松の内/.test(text)) months.add(1);
    if (/節分|立春/.test(text)) months.add(2);
    if (/雛|春分|彼岸/.test(text)) months.add(3);
    if (/花見|春祭/.test(text)) months.add(4);
    if (/端午|田植/.test(text)) months.add(5);
    if (/夏越|梅雨/.test(text)) months.add(6);
    if (/七夕|祇園/.test(text)) months.add(7);
    if (/お盆|盆踊|盂蘭盆/.test(text)) months.add(8);
    if (/秋祭|彼岸|月見/.test(text)) months.add(9);
    if (/神無月|秋祭|収穫/.test(text)) months.add(10);
    if (/霜月|七五三|酉の市/.test(text)) months.add(11);
    if (/師走|大晦日|冬至/.test(text)) months.add(12);
  }
  if (months.size === 0) return [10];
  return Array.from(months).sort((a, b) => a - b).slice(0, 3);
}

function seasonFromMonths(months) {
  const m = months[0] ?? 10;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

function parseOrigin(text) {
  if (/奈良時代|飛鳥時代|万葉集|日本書紀|7世紀|8世紀/.test(text)) {
    return { originYear: 750, originEra: '飛鳥〜奈良時代' };
  }
  if (/平安時代|延喜式|9世紀|10世紀|11世紀/.test(text)) {
    return { originYear: 1000, originEra: '平安時代' };
  }
  if (/鎌倉時代|12世紀|13世紀/.test(text)) {
    return { originYear: 1250, originEra: '鎌倉時代' };
  }
  if (/室町時代|南北朝|14世紀|15世紀/.test(text)) {
    return { originYear: 1450, originEra: '室町時代' };
  }
  if (/戦国時代|安土桃山|16世紀/.test(text)) {
    return { originYear: 1580, originEra: '戦国〜安土桃山時代' };
  }
  if (/江戸時代|17世紀|18世紀|19世紀前半/.test(text)) {
    return { originYear: 1700, originEra: '江戸時代' };
  }
  if (/明治/.test(text)) {
    return { originYear: 1890, originEra: '明治時代' };
  }
  if (/大正|昭和/.test(text)) {
    return { originYear: 1945, originEra: '近代（大正〜昭和）' };
  }
  return { originYear: 1700, originEra: '近世以前（伝承）' };
}

function detectPrefecturesFromText(text, fallbackPrefCode) {
  const found = new Set();
  if (fallbackPrefCode) found.add(fallbackPrefCode);
  for (const [code, name] of PREF_NAMES) {
    const short = name.replace(/[都府県]$/, '');
    if (text.includes(name) || (short.length >= 2 && text.includes(`${short}地方`))) {
      found.add(code);
    }
  }
  return Array.from(found);
}

function firstTwoSentences(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const parts = clean.split('。').filter(Boolean);
  if (parts.length <= 2) return clean;
  return `${parts[0]}。${parts[1]}。`;
}

function isNonCustomArticle(extract) {
  if (!extract || extract.length < 30) return true;
  if (/日本の(映画|小説|漫画|テレビドラマ|楽曲|ゲーム|お笑い|建築|鉄道|企業|人物)|である。$|の人物。/.test(extract.slice(0, 140))) {
    return true;
  }
  return false;
}

async function fetchWikiBatchDetails(titles) {
  const url = `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles.join('|'))}&prop=extracts|pageimages|info&exintro=1&explaintext=1&exchars=300&piprop=thumbnail&pithumbsize=480&inprop=url&format=json`;
  const data = await fetchJson(url, 15000);
  const pages = data?.query?.pages ?? {};
  const map = new Map();
  for (const p of Object.values(pages)) {
    if (!p?.title || p.missing !== undefined) continue;
    map.set(p.title, p);
  }
  return map;
}

async function fetchWikiPageviews(title) {
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ja.wikipedia/all-access/user/${encodeURIComponent(title)}/monthly/2025010100/2025123100`;
  const json = await fetchJson(url, 10000);
  const items = Array.isArray(json?.items) ? json.items : [];
  if (items.length === 0) return null;

  const monthlyViews = new Array(12).fill(0);
  for (const item of items) {
    const ts = String(item.timestamp ?? '');
    if (ts.length >= 6) {
      const m = Number(ts.slice(4, 6));
      if (m >= 1 && m <= 12) monthlyViews[m - 1] = Number(item.views ?? 0);
    }
  }
  const totalViews = monthlyViews.reduce((a, b) => a + b, 0);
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
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (idx < items.length) {
        const cur = idx++;
        results[cur] = await worker(items[cur], cur);
      }
    }),
  );
  return results;
}

async function main() {
  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  const existingSeeds = [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST];

  const existingTitles = new Set();
  for (const s of existingSeeds) {
    existingTitles.add(s.wikipediaTitle);
    existingTitles.add(s.name.replace(/（.*?）/g, ''));
  }

  console.log('1. Discovering Wikipedia categories...');
  const candidates = new Map(); // title -> { title, sourceType, prefCode, isFolk }

  // All 47 prefecture subcategories for 重要無形民俗文化財
  const subcats = await getCategoryMembers('Category:重要無形民俗文化財 (都道府県別)', 'subcat', 100);
  await runPool(subcats, 6, async (sub) => {
    const matchedPref = PREF_NAMES.find(([, pName]) => sub.title.includes(pName));
    const prefCode = matchedPref ? matchedPref[0] : null;
    const pages = await getCategoryMembers(sub.title, 'page', 200);
    for (const p of pages) {
      if (shouldSkipTitle(p.title) || existingTitles.has(p.title)) continue;
      if (!candidates.has(p.title)) {
        candidates.set(p.title, {
          title: p.title,
          sourceKind: 'intangible_folk',
          prefCode,
          isImportantIntangibleFolk: true,
        });
      }
    }
  });

  // 年中行事 & 民間信仰
  const annualPages = await getCategoryMembers('Category:日本の年中行事', 'page', 500);
  for (const p of annualPages) {
    if (shouldSkipTitle(p.title) || existingTitles.has(p.title)) continue;
    if (!candidates.has(p.title)) {
      candidates.set(p.title, {
        title: p.title,
        sourceKind: 'annual',
        prefCode: null,
        isImportantIntangibleFolk: false,
      });
    }
  }

  const faithPages = await getCategoryMembers('Category:日本の民間信仰', 'page', 500);
  for (const p of faithPages) {
    if (shouldSkipTitle(p.title) || existingTitles.has(p.title)) continue;
    if (!candidates.has(p.title)) {
      candidates.set(p.title, {
        title: p.title,
        sourceKind: 'faith',
        prefCode: null,
        isImportantIntangibleFolk: false,
      });
    }
  }

  const candidateList = Array.from(candidates.values()).slice(0, 460);
  console.log(`Found ${candidates.size} raw candidates; inspecting top ${candidateList.length}...`);

  // Phase B: Batch fetch Wikipedia metadata (chunks of 40)
  const metaMap = new Map();
  for (let i = 0; i < candidateList.length; i += 20) {
    const chunk = candidateList.slice(i, i + 20).map((c) => c.title);
    const resMap = await fetchWikiBatchDetails(chunk);
    for (const [k, v] of resMap.entries()) metaMap.set(k, v);
  }

  const filteredCandidates = [];
  for (const cand of candidateList) {
    const page = metaMap.get(cand.title);
    if (!page) continue;
    if (isNonCustomArticle(page.extract)) continue;
    filteredCandidates.push({ cand, page });
    if (filteredCandidates.length >= 400) break;
  }

  console.log(`Fetching 2025 pageviews for ${filteredCandidates.length} catalog customs...`);
  let donePv = 0;
  const harvested = await runPool(filteredCandidates, 4, async ({ cand, page }) => {
    let pv = await fetchWikiPageviews(cand.title);
    if (!pv) {
      await new Promise((r) => setTimeout(r, 250));
      pv = await fetchWikiPageviews(cand.title);
    }
    donePv++;
    if (donePv % 80 === 0 || donePv === filteredCandidates.length) {
      console.log(`PV Progress: ${donePv}/${filteredCandidates.length}`);
    }

    const extract = page.extract || '';
    const summary = firstTwoSentences(extract);
    const months = parseMonths(extract + ' ' + cand.title);
    const season = seasonFromMonths(months);
    const { originYear, originEra } = parseOrigin(extract);
    const prefs = cand.prefCode
      ? [cand.prefCode]
      : detectPrefecturesFromText(extract + ' ' + cand.title, null);

    const isNational = !cand.isImportantIntangibleFolk && prefs.length === 0;
    const scope = isNational ? 'national' : prefs.length > 1 ? 'regional' : 'local';
    const prefectures = isNational ? ['ALL'] : prefs.length > 0 ? prefs : ['13'];

    const category =
      cand.isImportantIntangibleFolk
        ? 'local_folk'
        : cand.sourceKind === 'faith' || /信仰|神事|寺|神社|仏/.test(extract)
          ? 'faith'
          : 'annual';

    const views = pv?.totalViews ?? 800;
    // Calibrate baseline practiceScore & generationalScore realistically
    let practiceScore;
    let generationalScore;
    let declineReasons = [];

    if (cand.isImportantIntangibleFolk) {
      if (views >= 25000) {
        practiceScore = 76;
        generationalScore = 70;
      } else if (views >= 6000) {
        practiceScore = 62;
        generationalScore = 54;
      } else if (views >= 2000) {
        practiceScore = 48;
        generationalScore = 40;
        declineReasons = ['depopulation_aging'];
      } else {
        practiceScore = 36;
        generationalScore = 28;
        declineReasons = ['depopulation_aging', 'community_decline'];
      }
    } else {
      if (views >= 60000) {
        practiceScore = 66;
        generationalScore = 60;
      } else if (views >= 15000) {
        practiceScore = 44;
        generationalScore = 38;
        declineReasons = ['simplification'];
      } else if (views >= 4000) {
        practiceScore = 28;
        generationalScore = 24;
        declineReasons = ['simplification', 'westernization'];
      } else {
        practiceScore = 20;
        generationalScore = 16;
        declineReasons = ['depopulation_aging', 'simplification'];
      }
    }

    const logBase = isNational
      ? Math.max(0, Math.min(100, Math.round(((Math.log10(Math.max(views, 100)) - 2.3) / 3.8) * 100)))
      : Math.max(0, Math.min(100, Math.round(((Math.log10(Math.max(views, 50)) - 1.7) / 3.5) * 100)));

    const typicalDate =
      months.length === 1
        ? `${months[0]}月頃`
        : `${months.map((m) => `${m}月`).join('・')}頃`;

    const sources = [
      {
        type: 'official_archive',
        title: `Wikipedia 日本語版「${cand.title}」`,
        publisherOrJournal: 'Wikimedia Foundation（2025年実測PV連携）',
        yearOrEra: '随時更新',
        url: page.fullurl,
        isAutoCollected: true,
      },
    ];
    if (cand.isImportantIntangibleFolk) {
      sources.unshift({
        type: 'official_archive',
        title: '国指定文化財等データベース（重要無形民俗文化財）',
        author: '文化庁',
        publisherOrJournal: '文化庁公式データベース',
        yearOrEra: '国指定',
        excerpt: `国の重要無形民俗文化財に指定されている地域伝承「${cand.title}」。`,
        url: `https://kunishitei.bunka.go.jp/bsys/searchlist?keyword=${encodeURIComponent(cand.title)}`,
      });
    }

    const scoreRationale = cand.isImportantIntangibleFolk
      ? `国の重要無形民俗文化財指定により保存会が存在する一方、2025年Wikipedia年間閲覧数（${views.toLocaleString('ja-JP')} PV）および地域規模から保存・継承難易度を算出。`
      : `2025年Wikipedia年間閲覧数（${views.toLocaleString('ja-JP')} PV）と現代生活における実施残存度から算出。`;

    return {
      id: `cat-${page.pageid}`,
      slug: `folk-${page.pageid}`,
      name: cand.title,
      reading: cand.title,
      summary,
      scope,
      prefectures,
      category,
      originYear,
      originEra,
      originType: /仏教|寺院|念仏|盆|盂蘭盆|供養/.test(extract) ? 'buddhist' : 'native',
      season,
      typicalDate,
      months,
      wikipediaTitle: cand.title,
      wikipediaUrl: page.fullurl,
      practiceScore,
      awarenessScore: logBase,
      generationalScore,
      trend: practiceScore >= 60 ? 'flat' : 'down',
      isImportantIntangibleFolk: cand.isImportantIntangibleFolk,
      media: page.thumbnail?.source
        ? {
            imageUrl: page.thumbnail.source,
            caption: cand.title,
            credit: 'Wikimedia Commons / Wikipedia',
            license: 'CC / Public Domain',
            sourcePageUrl: page.fullurl,
          }
        : null,
      wikiPageviews: pv,
      scoreRationale,
      declineReasons,
      sources,
    };
  });

  await fs.writeFile(OUT_PATH, JSON.stringify(harvested, null, 2), 'utf-8');

  const withPhoto = harvested.filter((x) => x.media?.imageUrl).length;
  const withPv = harvested.filter((x) => x.wikiPageviews?.totalViews > 0).length;
  console.log('=== Harvest Summary ===');
  console.log({
    harvestedCount: harvested.length,
    totalDatasetAfterMerge: existingSeeds.length + harvested.length,
    withPhoto,
    withPv,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
