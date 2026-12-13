import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import AdmZip from 'adm-zip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_CUSTOMS_PATH = path.join(ROOT, 'src', 'data', 'ndl-pdm-customs.json');
const OUT_CITATIONS_PATH = path.join(ROOT, 'src', 'data', 'ndl-lab-citations.json');
const OUT_EXCERPTS_PATH = path.join(ROOT, 'src', 'data', 'ndl-lab-excerpts.json');
const CATALOG_PATH = path.join(ROOT, 'src', 'data', 'catalog-expanded.json');
const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';

const CURATED_PDM_BOOK_IDS = [
  '1901351', // 諸國年中行事 (1939)
  '1455514', // 自慢白島年中行事 (1928, 広島・白島)
  '1460055', // 諸国風俗問状答 : 校註 (1942)
  '1464045', // 江戸年中行事 (1927)
];

const REGION_OR_PREF_HINTS = [
  [/北海道|蝦夷|松前/, '01'],
  [/青森|津軽|南部/, '02'],
  [/岩手|盛岡|遠野/, '03'],
  [/宮城|仙台/, '04'],
  [/秋田/, '05'],
  [/山形|庄内|米沢/, '06'],
  [/福島|白川|白河|会津/, '07'],
  [/茨城|水戸|常陸/, '08'],
  [/栃木|日光|宇都宮/, '09'],
  [/群馬|上州/, '10'],
  [/埼玉|秩父|川越/, '11'],
  [/千葉|房総|成田/, '12'],
  [/東京|江戸|江府|江都|浅草|吉原|武江/, '13'],
  [/神奈川|鎌倉|横浜|箱根/, '14'],
  [/新潟|越後|長岡|佐渡|彌彦|弥彦/, '15'],
  [/富山|越中/, '16'],
  [/石川|金沢|能登|加賀/, '17'],
  [/福井|若狹|若狭|小濱|小浜|越前/, '18'],
  [/山梨|甲斐|吉田/, '19'],
  [/長野|信濃|諏訪|善光寺/, '20'],
  [/岐阜|飛騨|美濃|高山/, '21'],
  [/靜岡|静岡|濱松|浜松|遠州|駿河|伊豆|伊東/, '22'],
  [/愛知|三河|尾張|名古屋|熱田/, '23'],
  [/三重|伊勢|伊賀|桑名/, '24'],
  [/滋賀|近江|信樂|信楽/, '25'],
  [/京都|丹後|峯山|祇園|嵐山|平安|太秦/, '26'],
  [/大阪|大坂|浪速|住吉|堺|天滿/, '27'],
  [/兵庫|淡路|神戸|姫路|播磨/, '28'],
  [/奈良|大和|高取|春日|二月堂/, '29'],
  [/和歌山|紀州|熊野|高野|神倉/, '30'],
  [/鳥取|因幡|伯耆/, '31'],
  [/島根|出雲|石見/, '32'],
  [/岡山|備前|備中|美作/, '33'],
  [/広島|廣島|白島|備後|安芸|宮島|厳島/, '34'],
  [/山口|長州|萩|下関/, '35'],
  [/徳島|阿波/, '36'],
  [/香川|讃岐|高松|金刀比羅/, '37'],
  [/愛媛|伊予|松山|宇和島/, '38'],
  [/高知|土佐/, '39'],
  [/福岡|博多|筑前|久留米|太宰府/, '40'],
  [/佐賀|肥前|唐津/, '41'],
  [/長崎|平戸|島原|ベーロン|ペーロン/, '42'],
  [/熊本|肥後|阿蘇/, '43'],
  [/大分|豊後|宇佐/, '44'],
  [/宮崎|日向|高千穂/, '45'],
  [/鹿児島|薩摩|大隅/, '46'],
  [/沖縄|琉球|那覇|首里/, '47'],
];

const KANJI_SIMPLE_MAP = [
  ['祭', '祭'], ['禮', '礼'], ['國', '国'], ['會', '会'], ['繪', '絵'],
  ['舊', '旧'], ['廣', '広'], ['濱', '浜'], ['櫻', '桜'], ['澤', '沢'],
  ['彌', '弥'], ['彥', '彦'], ['萬', '万'], ['龍', '竜'], ['佛', '仏'],
  ['氣', '気'], ['歸', '帰'], ['來', '来'], ['傳', '伝'], ['藝', '芸'],
  ['圖', '図'], ['觀', '観'], ['燈', '灯'], ['狹', '狭'], ['狀', '状'],
  ['壽', '寿'], ['齋', '斎'], ['晝', '昼'], ['蟲', '虫'], ['藥', '薬'],
  ['寶', '宝'], ['餘', '余'], ['歲', '歳'], ['邊', '辺'], ['關', '関'],
  ['與', '与'], ['嚴', '厳'], ['變', '変'], ['體', '体'], ['豐', '豊'],
  ['雜', '雑'], ['靜', '静'], ['雙', '双'], ['滿', '満'], ['藏', '蔵'],
  ['緣', '縁'], ['淸', '清'], ['戶', '戸'], ['數', '数'],
];

const KANJI_MONTH_MAP = [
  ['十二月', 12], ['十一月', 11], ['十月', 10], ['九月', 9],
  ['八月', 8], ['七月', 7], ['六月', 6], ['五月', 5],
  ['四月', 4], ['三月', 3], ['二月', 2], ['一月', 1],
  ['正月', 1], ['師走', 12], ['霜月', 11], ['神無月', 10],
];

function normalizeKanji(s) {
  let out = String(s || '');
  for (const [oldK, newK] of KANJI_SIMPLE_MAP) {
    out = out.split(oldK).join(newK);
  }
  return out
    .replace(/[・\s　（）()「」『』〔〕\[\]：:\/の之]/g, '')
    .replace(/(祭|祭り|まつり)$/, '')
    .trim();
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<\/?em>/g, '')
    .replace(/&#x2F;/gi, '/')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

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

const fulltextCache = new Map(); // bookId -> Map<frameNum, string>

async function getBookFramesMap(bookId) {
  if (fulltextCache.has(bookId)) return fulltextCache.get(bookId);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const res = await fetch(`https://lab.ndl.go.jp/dl/api/book/fulltext/${bookId}`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) {
      fulltextCache.set(bookId, new Map());
      return fulltextCache.get(bookId);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const zip = new AdmZip(buf);
    const frameMap = new Map();
    for (const entry of zip.getEntries()) {
      if (!entry.entryName.endsWith('.txt')) continue;
      const m = entry.entryName.match(/_0*(\d+)\.txt$/);
      if (!m) continue;
      const frameNum = Number(m[1]);
      frameMap.set(frameNum, entry.getData().toString('utf-8'));
    }
    fulltextCache.set(bookId, frameMap);
    return frameMap;
  } catch {
    fulltextCache.set(bookId, new Map());
    return fulltextCache.get(bookId);
  } finally {
    clearTimeout(timer);
  }
}

function cleanOcrText(rawText, bookTitle, focusKeyword) {
  if (!rawText) return '';
  let txt = String(rawText)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 柱（ページのランニングヘッダ 例: -事行中年國諸-）を除去
  const revTitle = bookTitle.split('').reverse().join('').slice(0, 6);
  txt = txt.replace(/^-[^-]{2,20}-\s*/, '');
  if (revTitle.length >= 3 && txt.startsWith(revTitle)) {
    txt = txt.slice(revTitle.length).trim();
  }

  // focusKeyword が後半に出てくる場合はその周辺から切り出す
  let startIdx = 0;
  if (focusKeyword) {
    const core = focusKeyword.replace(/（.*?）/g, '').trim();
    const idx = txt.indexOf(core);
    if (idx > 60) {
      startIdx = Math.max(0, idx - 30);
    }
  }

  let excerpt = txt.slice(startIdx, startIdx + 380).trim();
  const lastPeriod = excerpt.lastIndexOf('。');
  if (lastPeriod >= 140) {
    excerpt = excerpt.slice(0, lastPeriod + 1);
  } else if (excerpt.length >= 360) {
    excerpt += '…';
  }
  return excerpt;
}

function makeSummaryFromOcr(excerpt, bookTitle, bookPublished, frameNum, title) {
  if (!excerpt || excerpt.length < 40) {
    return `『${bookTitle}』（${bookPublished || '戦前刊'}）第${frameNum}コマに収録された日本の民俗・年中行事記録。`;
  }
  const clean = excerpt.replace(/^[^\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]+/, '');
  const sentences = clean.split('。').filter((s) => s.trim().length > 8);
  let picked = sentences.slice(0, 2).join('。');
  if (picked.length > 155) picked = picked.slice(0, 152) + '…';
  else if (picked && !picked.endsWith('。')) picked += '。';
  return picked || `『${bookTitle}』第${frameNum}コマ記載の「${title}」。`;
}

function detectPrefFromText(text) {
  for (const [re, code] of REGION_OR_PREF_HINTS) {
    if (re.test(text)) return code;
  }
  return null;
}

function parseTocEntry(rawEntry) {
  const frameMatch = rawEntry.match(/\(0*(\d+)\.jp2\)/);
  if (!frameMatch) return null;
  const frameNum = Number(frameMatch[1]);
  if (!frameNum || frameNum < 3) return null;

  let label = rawEntry
    .replace(/\(0*\d+\.jp2\)/g, '')
    .replace(/\s*\/\s*\d*\s*$/g, '')
    .trim();
  label = decodeHtmlEntities(label);

  if (/^〔.*〕$/.test(label) || /風俗問[状狀]答|之部$|年中行事$/.test(label)) {
    return { isHeader: true, label, frameNum };
  }
  return { isHeader: false, label, frameNum };
}

function isNoiseTocHeading(label) {
  if (!label || label.length < 2 || label.length > 22) return true;
  if (
    /^(標題|表紙|扉|目次|序|自序|序文|緒言|例言|凡例|解題|奥付|索引|附録|附錄|付録|追記|概説|槪說|總論|総論|総説|各説|あとがき|解説|挿絵|口絵|写真|図版|巻頭|発端|發端|正誤|年表|参考文献|結語|跋|補遺|一覽|一覧)/.test(
      label,
    ) ||
    /(附録|附錄|解題|拔萃|抜萃|一覽|一覧|卷[上中下]|巻[上中下]|の練習|と作物|の区分|の決定|と暦本|の解|作業要旨|栽培要旨|施肥要旨|に於ける副業|の式礼|江府年行事)/.test(
      label,
    )
  ) {
    return true;
  }
  if (
    /^(第[一二三四五六七八九十\d]+[章節編篇巻]|[上中下]巻|[前後]編|[春夏秋冬]之部|[一二三四五六七八九十\d]+月(の部|上旬|中旬|下旬)?|正月|二月|三月|四月|五月|六月|七月|八月|九月|十月|十一月|十二月)$/.test(
      label,
    )
  ) {
    return true;
  }
  if (/風俗問[状狀]答|御城之儀式|大芝居三座|新吉原|四時遊|遊觀|名勝一覽|之部|發端/.test(label)) {
    return true;
  }
  if (/^[0-9０-９一二三四五六七八九十・\s]+$/.test(label)) return true;
  return false;
}

function inferSeasonAndMonths(text) {
  const months = new Set();
  for (const m of text.matchAll(/([1-9]|1[0-2])月/g)) months.add(Number(m[1]));
  for (const [kMonth, num] of KANJI_MONTH_MAP) {
    if (text.includes(kMonth)) months.add(num);
  }
  if (months.size === 0) {
    if (/松の内|元旦|小正月|左義長|七草|若菜/.test(text)) months.add(1);
    if (/節分|初午|涅槃/.test(text)) months.add(2);
    if (/雛|上巳/.test(text)) months.add(3);
    if (/花祭|灌仏/.test(text)) months.add(4);
    if (/端午|田植/.test(text)) months.add(5);
    if (/夏越|茅の輪|梅雨/.test(text)) months.add(6);
    if (/七夕|ほおずき|虫送/.test(text)) months.add(7);
    if (/盂蘭盆|精霊|風祭|八朔/.test(text)) months.add(8);
    if (/月見|重陽|菊/.test(text)) months.add(9);
    if (/亥の子|ゑびす|恵比寿/.test(text)) months.add(10);
    if (/酉の市|七五三|ふいご/.test(text)) months.add(11);
    if (/冬至|煤払|大晦日/.test(text)) months.add(12);
  }

  const arr = months.size > 0 ? Array.from(months).sort((a, b) => a - b).slice(0, 2) : [10];
  const m0 = arr[0];
  const season =
    m0 >= 3 && m0 <= 5 ? 'spring' : m0 >= 6 && m0 <= 8 ? 'summer' : m0 >= 9 && m0 <= 11 ? 'autumn' : 'winter';
  return { months: arr, season };
}

async function checkWikipediaBatch(titles) {
  const url = `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles.join('|'))}&prop=extracts|pageimages|info&exintro=1&explaintext=1&exchars=180&piprop=thumbnail&pithumbsize=480&inprop=url&format=json`;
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

async function loadExistingNormTitles() {
  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  const cat = JSON.parse(await fs.readFile(CATALOG_PATH, 'utf-8'));

  const featuredSeeds = [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST];
  const existingSet = new Set();
  for (const s of [...featuredSeeds, ...cat]) {
    existingSet.add(normalizeKanji(s.name));
    existingSet.add(normalizeKanji(s.name.replace(/（.*?）/g, '')));
    if (s.wikipediaTitle) existingSet.add(normalizeKanji(s.wikipediaTitle));
  }
  for (const alias of [
    '生剝', '侫武多', '七種の粥', '二月堂お水取', '八戶えんぶり',
    '秋田竿燈', '吉田火祭', '太秦牛祭',
  ]) {
    existingSet.add(normalizeKanji(alias));
  }
  return { existingSet, featuredSeeds };
}

async function harvestPart1(existingSet) {
  console.log('Part 1: Discovering NDL Lab PDM folklore books...');
  const bookIds = new Set(CURATED_PDM_BOOK_IDS);

  for (const kw of ['年中行事', '民間風俗', '郷土行事', '歳時習俗']) {
    const res = await fetchJson(
      `https://lab.ndl.go.jp/dl/api/book/search?keyword=${encodeURIComponent(kw)}&size=15`,
    );
    for (const b of res?.list ?? []) {
      const ndc = String(b.ndc || '');
      const title = String(b.title || '');
      if (
        (ndc.startsWith('38') || (!ndc.startsWith('6') && /年中行事|歳時|風俗|民俗/.test(title))) &&
        !/農業|農家|栽培|商業|議事録|統計|註解/.test(title)
      ) {
        bookIds.add(String(b.id));
      }
      if (bookIds.size >= 16) break;
    }
  }

  console.log(`Inspecting ${bookIds.size} PDM books (metadata + fulltext OCR ZIP)...`);
  const books = (
    await runPool(Array.from(bookIds), 4, async (id) => {
      return await fetchJson(`https://lab.ndl.go.jp/dl/api/book/${id}`, 12000);
    })
  ).filter((b) => b && Array.isArray(b.index) && b.index.length > 0);

  // Download full-text OCR ZIP for each book
  await runPool(books, 3, async (book) => {
    await getBookFramesMap(book.id);
  });

  const rawEntries = [];
  const seenNorm = new Set(existingSet);

  for (const book of books) {
    const bookDefaultPref = detectPrefFromText(book.title || '');
    let currentPref = bookDefaultPref;

    for (const rawLine of book.index) {
      const parsed = parseTocEntry(String(rawLine));
      if (!parsed) continue;

      if (parsed.isHeader) {
        const hdrPref = detectPrefFromText(parsed.label);
        if (hdrPref) currentPref = hdrPref;
        else if (/関東|中部|近畿|東北|九州/.test(parsed.label)) currentPref = null;
        continue;
      }

      const cleanTitle = parsed.label
        .replace(/^[一二三四五六七八九十\d]+[、.\s]+/, '')
        .trim();
      if (isNoiseTocHeading(cleanTitle)) continue;

      const norm = normalizeKanji(cleanTitle);
      if (seenNorm.has(norm) || norm.length < 2) continue;
      seenNorm.add(norm);

      const itemPref = detectPrefFromText(cleanTitle) || currentPref;
      rawEntries.push({
        book,
        title: cleanTitle,
        frameNum: parsed.frameNum,
        prefCode: itemPref,
      });

      if (rawEntries.length >= 105) break;
    }
    if (rawEntries.length >= 105) break;
  }

  console.log(`Extracted ${rawEntries.length} customs. Reading OCR frames & checking Wikipedia...`);
  const wikiMap = new Map();
  for (let i = 0; i < rawEntries.length; i += 20) {
    const chunk = rawEntries.slice(i, i + 20).map((e) => e.title);
    const resMap = await checkWikipediaBatch(chunk);
    for (const [k, v] of resMap.entries()) wikiMap.set(k, v);
  }

  const usedFrameCount = new Map();
  const harvested = await runPool(rawEntries, 4, async (entry) => {
    const wikiPage = wikiMap.get(entry.title);
    const isUndocumentedOnWiki = !wikiPage;
    let pv = null;
    if (wikiPage) {
      pv = await fetchWikiPageviews(wikiPage.title);
      if (!pv) {
        await new Promise((r) => setTimeout(r, 150));
        pv = await fetchWikiPageviews(wikiPage.title);
      }
    }

    // Read real OCR body text from downloaded ZIP
    const frameMap = await getBookFramesMap(entry.book.id);
    const rawFrame =
      (frameMap.get(entry.frameNum) || '') +
      ' ' +
      (frameMap.get(entry.frameNum + 1) || '').slice(0, 300);

    const cleanedExcerpt = cleanOcrText(rawFrame, entry.book.title || '', entry.title);
    const bodyPref = detectPrefFromText(`${entry.title} ${cleanedExcerpt.slice(0, 260)}`);
    const finalPref = bodyPref || entry.prefCode;

    const { months, season } = inferSeasonAndMonths(
      `${entry.title} ${cleanedExcerpt.slice(0, 280)} ${entry.book.title}`,
    );

    const paddedFrame = String(entry.frameNum).padStart(7, '0');
    const ndlFrameUrl = `https://dl.ndl.go.jp/pid/${entry.book.id}/1/${entry.frameNum}`;
    const ndlThumbUrl = `https://www.dl.ndl.go.jp/api/iiif/${entry.book.id}/R${paddedFrame}/full/256,/0/default.jpg`;

    const frameKey = `${entry.book.id}-${entry.frameNum}`;
    const seq = (usedFrameCount.get(frameKey) || 0) + 1;
    usedFrameCount.set(frameKey, seq);
    const uniqueSlug = seq === 1 ? `ndl-${frameKey}` : `ndl-${frameKey}-${seq}`;

    const views = pv?.totalViews ?? 0;
    const practiceScore = isUndocumentedOnWiki
      ? 16
      : views >= 15000
        ? 44
        : views >= 3000
          ? 28
          : 20;
    const awarenessScore = isUndocumentedOnWiki
      ? 12
      : Math.max(
          14,
          Math.min(
            82,
            Math.round(((Math.log10(Math.max(views, 100)) - 2.0) / 3.5) * 100),
          ),
        );
    const generationalScore = isUndocumentedOnWiki ? 12 : Math.max(14, practiceScore - 6);

    const bookYear = Number(entry.book.publishyear) || 1930;
    const bookMeta = [
      entry.book.responsibility,
      entry.book.publisher,
      entry.book.published ? `${entry.book.published}年刊` : '戦前刊',
    ]
      .filter(Boolean)
      .join(' ／ ');

    const summary = wikiPage?.extract
      ? wikiPage.extract.split('。').slice(0, 2).join('。') + '。'
      : makeSummaryFromOcr(
          cleanedExcerpt,
          entry.book.title,
          entry.book.published,
          entry.frameNum,
          entry.title,
        );

    const classicalExcerpt =
      cleanedExcerpt.length >= 40
        ? {
            text: cleanedExcerpt,
            bookTitle: entry.book.title,
            bookMeta,
            frameNum: entry.frameNum,
            frameUrl: ndlFrameUrl,
          }
        : undefined;

    const media = wikiPage?.thumbnail?.source
      ? {
          imageUrl: wikiPage.thumbnail.source,
          caption: `${entry.title}（Wikipedia）`,
          credit: 'Wikimedia Commons / Wikipedia',
          license: 'CC / Public Domain',
          sourcePageUrl: wikiPage.fullurl,
        }
      : {
          imageUrl: ndlThumbUrl,
          caption: `『${entry.book.title}』${entry.frameNum}コマ（国立国会図書館デジタルコレクション）`,
          credit: `${entry.book.title}（PDM・${entry.frameNum}コマ）`,
          license: 'PDM（パブリックドメイン）',
          sourcePageUrl: ndlFrameUrl,
        };

    const scope = finalPref ? 'local' : 'national';
    const prefectures = finalPref ? [finalPref] : ['ALL'];

    const sources = [
      {
        type: 'classical_book',
        title: `${entry.book.title}（該当箇所：${entry.frameNum}コマ「${entry.title}」）`,
        author: entry.book.responsibility || undefined,
        publisherOrJournal: entry.book.publisher || '国立国会図書館デジタルコレクション（PDM）',
        yearOrEra: entry.book.published ? `${entry.book.published}年刊` : '近世〜昭和前期',
        excerpt: classicalExcerpt
          ? `本文抜粋：「${classicalExcerpt.text.slice(0, 110)}…」`
          : `次世代デジタルライブラリー収録のパブリックドメイン資料（NDC ${entry.book.ndc || '38'}）。`,
        url: ndlFrameUrl,
        isAutoCollected: true,
      },
    ];

    if (wikiPage) {
      sources.push({
        type: 'official_archive',
        title: `Wikipedia 日本語版「${wikiPage.title}」`,
        publisherOrJournal: 'Wikimedia Foundation（2025年実測PV連携）',
        yearOrEra: '随時更新',
        url: wikiPage.fullurl,
        isAutoCollected: true,
      });
    }

    return {
      id: uniqueSlug,
      slug: uniqueSlug,
      name: entry.title,
      reading: entry.title,
      summary,
      scope,
      prefectures,
      category: /祭|踊|舞/.test(entry.title) ? 'local_folk' : /神|仏|堂|講|大師|祈/.test(entry.title) ? 'faith' : 'annual',
      originYear: Math.min(1868, bookYear - 50),
      originEra: `近世〜${entry.book.published || '昭和前期'}記録`,
      originType: 'native',
      season,
      typicalDate: `${months.map((m) => `${m}月`).join('・')}頃（古書記録）`,
      months,
      wikipediaTitle: wikiPage?.title || '',
      wikipediaUrl: wikiPage?.fullurl,
      isUndocumentedOnWiki,
      ndlFrameUrl,
      classicalExcerpt,
      practiceScore,
      awarenessScore,
      generationalScore,
      trend: 'down',
      media,
      wikiPageviews: pv,
      scoreRationale: isUndocumentedOnWiki
        ? `『${entry.book.title}』に記録が残るものの、現代のWikipedia日本語版には単独記事が存在せず、暮らしからの忘却が進んでいるため消滅危惧（CR）と判定。`
        : `『${entry.book.title}』の本文記載と2025年Wikipedia年間閲覧数（${views.toLocaleString('ja-JP')} PV）を統合して算出。`,
      declineReasons: ['depopulation_aging', 'simplification', 'calendar_shift'],
      sources,
    };
  });

  await fs.writeFile(OUT_CUSTOMS_PATH, JSON.stringify(harvested, null, 2), 'utf-8');
  return harvested;
}

async function harvestPart2(featuredSeeds) {
  console.log(`Part 2: Matching NDL Lab classical highlights & fulltext excerpts for ${featuredSeeds.length} featured customs...`);
  const citationsMap = {};
  const excerptsMap = {};
  const excerptQueue = [];

  await runPool(featuredSeeds, 4, async (seed) => {
    const core = seed.name.replace(/（.*?）/g, '').trim();
    const url = `https://lab.ndl.go.jp/dl/api/book/search?keyword=${encodeURIComponent(core)}&size=5`;
    const res = await fetchJson(url, 12000);
    const list = res?.list ?? [];

    const matches = [];
    for (const b of list) {
      const ndc = String(b.ndc || '');
      const title = String(b.title || '');
      if (
        !(
          ndc.startsWith('38') ||
          ndc.startsWith('21') ||
          ndc.startsWith('16') ||
          ndc.startsWith('17') ||
          ndc.startsWith('18') ||
          /年中行事|歳時|風俗|民俗|祭|郷土|伝説|神事/.test(title)
        )
      ) {
        continue;
      }

      const rawHl = Array.isArray(b.highlights) ? b.highlights[0] : '';
      const cleanHl = decodeHtmlEntities(rawHl);
      const frameMatch = cleanHl.match(/\(0*(\d+)\.jp2\)/);
      const frameNum = frameMatch ? Number(frameMatch[1]) : 1;
      const frameUrl = `https://dl.ndl.go.jp/pid/${b.id}/1/${frameNum}`;

      matches.push({
        type: Number(b.publishyear) <= 1945 ? 'classical_book' : 'published_book',
        title: `${title}${frameMatch ? `（${frameNum}コマ該当）` : ''}`,
        author: b.responsibility || undefined,
        publisherOrJournal: `${b.publisher || '国立国会図書館'}（NDL Lab PDM全文検索）`,
        yearOrEra: b.published ? `${b.published}年刊` : '戦前刊',
        excerpt: cleanHl
          ? `該当抜粋：「${cleanHl.slice(0, 120)}」`
          : '国立国会図書館次世代デジタルライブラリー収録の保護期間満了資料。',
        url: frameUrl,
        isAutoCollected: true,
      });

      if (frameMatch && frameNum >= 3 && !excerptsMap[seed.slug]) {
        excerptQueue.push({
          slug: seed.slug,
          core,
          book: b,
          frameNum,
          frameUrl,
        });
      }

      if (matches.length >= 2) break;
    }

    if (matches.length > 0) {
      citationsMap[seed.slug] = matches;
    }
  });

  // 実際の全文OCR ZIPから特集記事用の古書本文抜粋を抽出（ユニーク書籍は最大20冊まで追加ダウンロード）
  const uniqueBooks = new Set(Array.from(fulltextCache.keys()));
  const selectedTargets = [];
  for (const t of excerptQueue) {
    if (excerptsMap[t.slug]) continue;
    if (!uniqueBooks.has(String(t.book.id)) && uniqueBooks.size >= 36) continue;
    uniqueBooks.add(String(t.book.id));
    selectedTargets.push(t);
  }

  console.log(`Reading real OCR fulltext excerpts for ${selectedTargets.length} featured customs...`);
  await runPool(selectedTargets, 3, async (t) => {
    const frameMap = await getBookFramesMap(String(t.book.id));
    const raw =
      (frameMap.get(t.frameNum) || '') +
      ' ' +
      (frameMap.get(t.frameNum + 1) || '').slice(0, 260);
    const cleaned = cleanOcrText(raw, t.book.title || '', t.core);
    if (cleaned.length >= 45) {
      excerptsMap[t.slug] = {
        text: cleaned,
        bookTitle: t.book.title,
        bookMeta: [
          t.book.responsibility,
          t.book.publisher,
          t.book.published ? `${t.book.published}年刊` : '戦前刊',
        ]
          .filter(Boolean)
          .join(' ／ '),
        frameNum: t.frameNum,
        frameUrl: t.frameUrl,
      };
    }
  });

  await fs.writeFile(OUT_CITATIONS_PATH, JSON.stringify(citationsMap, null, 2), 'utf-8');
  await fs.writeFile(OUT_EXCERPTS_PATH, JSON.stringify(excerptsMap, null, 2), 'utf-8');
  return {
    matchedCount: Object.keys(citationsMap).length,
    totalCitations: Object.values(citationsMap).reduce((a, b) => a + b.length, 0),
    featuredWithRealBody: Object.keys(excerptsMap).length,
  };
}

async function main() {
  const { existingSet, featuredSeeds } = await loadExistingNormTitles();
  const harvested = await harvestPart1(existingSet);
  const part2Stats = await harvestPart2(featuredSeeds);

  console.log('=== NDL Lab PDM Fulltext Harvest Summary ===');
  console.log({
    ndlHarvestedCustoms: harvested.length,
    withRealBodyText: harvested.filter((h) => Boolean(h.classicalExcerpt)).length,
    undocumentedOnWiki: harvested.filter((h) => h.isUndocumentedOnWiki).length,
    featuredMatchedWithNdlLab: part2Stats.matchedCount,
    featuredWithRealBodyText: part2Stats.featuredWithRealBody,
    totalNdlLabCitationsAttached: part2Stats.totalCitations,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
