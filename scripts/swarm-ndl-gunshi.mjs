import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import AdmZip from 'adm-zip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'editorial-inbox', 'swarm-ndl-gunshi.json');
const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';

const TARGET_MIN = 80;
const TARGET_MAX = 140;
const MAX_PER_BOOK = 5;

const PREF_CODE_TO_NAME = {
  '01': '北海道', '02': '青森県', '03': '岩手県', '04': '宮城県', '05': '秋田県',
  '06': '山形県', '07': '福島県', '08': '茨城県', '09': '栃木県', '10': '群馬県',
  '11': '埼玉県', '12': '千葉県', '13': '東京都', '14': '神奈川県', '15': '新潟県',
  '16': '富山県', '17': '石川県', '18': '福井県', '19': '山梨県', '20': '長野県',
  '21': '岐阜県', '22': '静岡県', '23': '愛知県', '24': '三重県', '25': '滋賀県',
  '26': '京都府', '27': '大阪府', '28': '兵庫県', '29': '奈良県', '30': '和歌山県',
  '31': '鳥取県', '32': '島根県', '33': '岡山県', '34': '広島県', '35': '山口県',
  '36': '徳島県', '37': '香川県', '38': '愛媛県', '39': '高知県', '40': '福岡県',
  '41': '佐賀県', '42': '長崎県', '43': '熊本県', '44': '大分県', '45': '宮崎県',
  '46': '鹿児島県', '47': '沖縄県',
};

const PREF_HINTS = [
  [/北海道|蝦夷|松前|野付牛|札幌|函館|小樽|旭川/, '01'],
  [/青森|津軽|陸奥|七和村|弘前|八戸/, '02'],
  [/岩手|盛岡|遠野|和賀郡|陸中/, '03'],
  [/宮城|仙台|陸前|牡鹿|名取/, '04'],
  [/秋田|羽後|男鹿|鹿角|由利/, '05'],
  [/山形|庄内|米沢|飽海郡|最上|置賜/, '06'],
  [/福島|福嶋|白河|会津|大沼郡|磐城|岩代/, '07'],
  [/茨城|水戸|常陸|鹿島|筑波/, '08'],
  [/栃木|日光|宇都宮|下野|足利|那須/, '09'],
  [/群馬|上州|上野|前橋|高崎|利根/, '10'],
  [/埼玉|秩父|川越|入間郡|武州/, '11'],
  [/千葉|房総|成田|印旛郡|匝瑳郡|上総|下総|安房/, '12'],
  [/東京|江戸|江府|北豊島|豊島郡|吾嬬町|青梅|西多摩|南多摩|北多摩|武蔵/, '13'],
  [/神奈川|鎌倉|横浜|箱根|愛甲郡|戸塚町|相模|三浦/, '14'],
  [/新潟|越後|長岡|佐渡|弥彦|彌彦|頚城|魚沼/, '15'],
  [/富山|越中|高岡|砺波|射水/, '16'],
  [/石川|金沢|能登|加賀|輪島/, '17'],
  [/福井|若狭|若狹|小浜|越前|大飯郡|大野郡|吉田郡|丹生郡/, '18'],
  [/山梨|甲斐|甲州|巨摩|都留|穴山/, '19'],
  [/長野|信濃|信州|諏訪|善光寺|松本|伊那|佐久|木曽/, '20'],
  [/岐阜|飛騨|飛驒|美濃|高山|久々利|可児|郡上/, '21'],
  [/静岡|靜岡|浜松|濱松|遠州|駿河|伊豆|引佐郡|磐田/, '22'],
  [/愛知|三河|尾張|名古屋|熱田|南設楽|北設楽|刈谷|知多|碧海/, '23'],
  [/三重|伊勢|伊賀|志摩|桑名|安濃郡|度会|松阪/, '24'],
  [/滋賀|近江|信楽|信樂|彦根|甲賀|蒲生/, '25'],
  [/京都|丹後|丹波|与謝郡|與謝郡|祇園|嵐山|太秦|山城/, '26'],
  [/大阪|大坂|浪速|住吉|堺|天満|布施町|高井田|河内|和泉|摂津/, '27'],
  [/兵庫|淡路|神戸|姫路|播磨|加西郡|有馬郡|但馬|赤穂/, '28'],
  [/奈良|大和|高取|春日|南葛城|吉野|十津川/, '29'],
  [/和歌山|紀州|紀伊|熊野|高野|西貴志|那賀郡|有田/, '30'],
  [/鳥取|因幡|伯耆|倉吉|米子/, '31'],
  [/島根|出雲|石見|隠岐|松江|津和野/, '32'],
  [/岡山|備前|備中|美作|久米郡|倉敷|児島/, '33'],
  [/広島|廣島|備後|安芸|宮島|厳島|御調郡|沼隈郡|西志和|賀茂郡/, '34'],
  [/山口|長州|長門|周防|萩|下関/, '35'],
  [/徳島|德島|阿波|美馬|三好|海部郡/, '36'],
  [/香川|讃岐|高松|金刀比羅|小豆郡|小豆島/, '37'],
  [/愛媛|伊予|伊豫|松山|宇和島|越智/, '38'],
  [/高知|土佐|幡多|長岡郡|安芸郡/, '39'],
  [/福岡|博多|筑前|筑後|久留米|太宰府|宗像/, '40'],
  [/佐賀|肥前|唐津|佐賀郡|杵島/, '41'],
  [/長崎|平戸|島原|五島|対馬|壱岐/, '42'],
  [/熊本|肥後|阿蘇|上益城|下益城|天草|球磨/, '43'],
  [/大分|豊後|宇佐|国東|日田|玖珠/, '44'],
  [/宮崎|日向|高千穂|都城|延岡/, '45'],
  [/鹿児島|薩摩|大隅|奄美|肝属/, '46'],
  [/沖縄|沖繩|琉球|那覇|首里|八重山|宮古/, '47'],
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
  ['緣', '縁'], ['淸', '清'], ['戶', '戸'], ['數', '数'], ['縣', '県'],
  ['參', '参'], ['詣', '詣'], ['餅', '餅'], ['禱', '祷'], ['讀', '読'],
];

const KANJI_MONTH_MAP = [
  ['十二月', 12], ['十一月', 11], ['十月', 10], ['九月', 9],
  ['八月', 8], ['七月', 7], ['六月', 6], ['五月', 5],
  ['四月', 4], ['三月', 3], ['二月', 2], ['一月', 1],
  ['正月', 1], ['師走', 12], ['霜月', 11], ['神無月', 10],
];

// 既知の全国的・一般的すぎる行事名や見出しノイズを除外
const STOPWORD_NAMES = new Set([
  '総説', '概説', '風俗', '年中行事', '冠婚葬祭', '民間信仰', '俗信', '祭礼', '祭禮',
  '神事', '行事', '習慣', '習俗', '目次', '附録', '付録', '参考', '序説', '緒言',
  '正月', '元日', '元旦', '大晦日', '大祭', '例祭', '祭日', '祝日', '節句', '節分',
  '雛祭', '雛祭り', '端午', '七夕', '彼岸', 'お彼岸', '盂蘭盆', '盆祭', '盆踊', '盆踊り',
  '初詣', '初詣り', '煤払', '煤払い', '門松', '雑煮', '鏡餅', '屠蘇', '藪入り', '藪入',
  '墓参', '墓参り', '葬式', '葬儀', '婚礼', '結婚式', '結納', '出産', '帯祝', '宮参り',
  '七五三', '厄年', '還暦', '年賀', '廻礼', '中元', '歳暮', '仕事始', '仕事始め',
  '初午', '七草', '七草粥', '左義長', 'どんど', '花祭', '灌仏会', '花見', '月見',
  '十五夜', '十三夜', '冬至', '夏越', '茅の輪', '土用', '八朔', '亥の子', '重陽',
  '神棚', '仏壇', '氏神', '鎮守', '産土神', '地蔵', '観音', '稲荷', '天神', '八幡',
  '明治', '大正', '昭和', '江戸', '維新', '調査', '沿革', '教育', '産業', '交通',
  '地理', '人口', '神社', '寺院', '仏閣', '宗教', '方言', '民謡', '伝説', '迷信',
  '一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月',
]);

function normalizeKanji(s) {
  let out = String(s || '');
  for (const [oldK, newK] of KANJI_SIMPLE_MAP) {
    out = out.split(oldK).join(newK);
  }
  return out
    .replace(/[・\s　（）()「」『』〔〕【】\[\]：:\/の之\-―]/g, '')
    .replace(/(祭|祭り|まつり|踊り|踊|参り|参|詣り|詣|祝い|祝|送り)$/, '')
    .trim();
}

function toModernChars(s) {
  let out = String(s || '');
  for (const [oldK, newK] of KANJI_SIMPLE_MAP) {
    out = out.split(oldK).join(newK);
  }
  return out;
}

function detectPrefFromText(text) {
  if (!text) return null;
  for (const [re, code] of PREF_HINTS) {
    if (re.test(text)) return code;
  }
  return null;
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

async function fetchFulltextZip200(bookId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(`https://lab.ndl.go.jp/dl/api/book/fulltext/${bookId}`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    // HTTP 200 のみ許可。403や認証壁は絶対に回避・リトライしない
    if (res.status !== 200) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const zip = new AdmZip(buf);
    const frames = [];
    for (const entry of zip.getEntries()) {
      if (!entry.entryName.endsWith('.txt')) continue;
      const m = entry.entryName.match(/_0*(\d+)\.txt$/);
      if (!m) continue;
      frames.push({
        frameNum: Number(m[1]),
        text: entry.getData().toString('utf-8'),
      });
    }
    frames.sort((a, b) => a.frameNum - b.frameNum);
    return frames;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadAllExistingCustoms() {
  const existingSet = new Set();
  const existingSlugs = new Set();

  const jsonFiles = [
    'catalog-expanded.json',
    'editorial-imported.json',
    'interpreted-public-customs.json',
    'ndl-pdm-customs.json',
  ];
  for (const f of jsonFiles) {
    const arr = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'data', f), 'utf-8'));
    for (const item of arr) {
      if (item.slug) existingSlugs.add(item.slug);
      if (item.name) {
        existingSet.add(normalizeKanji(item.name));
        existingSet.add(normalizeKanji(item.name.replace(/（.*?）/g, '')));
      }
      if (item.wikipediaTitle) existingSet.add(normalizeKanji(item.wikipediaTitle));
    }
  }

  const tsModules = ['customs-national.ts', 'customs-local-east.ts', 'customs-local-west.ts'];
  for (const f of tsModules) {
    const mod = await import(pathToFileURL(path.join(ROOT, 'src', 'data', f)).href);
    const arr = mod.NATIONAL_CUSTOMS || mod.LOCAL_CUSTOMS_EAST || mod.LOCAL_CUSTOMS_WEST || [];
    for (const item of arr) {
      if (item.slug) existingSlugs.add(item.slug);
      if (item.name) {
        existingSet.add(normalizeKanji(item.name));
        existingSet.add(normalizeKanji(item.name.replace(/（.*?）/g, '')));
      }
      if (item.wikipediaTitle) existingSet.add(normalizeKanji(item.wikipediaTitle));
    }
  }

  for (const sw of STOPWORD_NAMES) {
    existingSet.add(normalizeKanji(sw));
  }

  return { existingSet, existingSlugs };
}

function cleanOcrRaw(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeShortClassicalExcerpt(rawText, focusKeyword) {
  const txt = cleanOcrRaw(rawText);
  if (!txt) return '';
  let idx = txt.indexOf(focusKeyword);
  if (idx < 0) idx = 0;
  const start = Math.max(0, idx - 12);
  let slice = txt.slice(start, start + 140).trim();
  // 先頭の半端な句読点や記号を除去
  slice = slice.replace(/^[、。・\-\s]+/, '');
  if (slice.length > 140) {
    slice = slice.slice(0, 139) + '…';
  }
  return slice;
}

function inferSeasonAndMonths(text) {
  const months = new Set();
  for (const m of text.matchAll(/([1-9]|1[0-2])月/g)) months.add(Number(m[1]));
  for (const [kMonth, num] of KANJI_MONTH_MAP) {
    if (text.includes(kMonth)) months.add(num);
  }
  if (months.size === 0) {
    if (/松の内|元旦|小正月|左義長|七草|若菜|骨正月|仕事始/.test(text)) months.add(1);
    if (/節分|初午|涅槃|二正月/.test(text)) months.add(2);
    if (/雛|上巳|春/.test(text)) months.add(3);
    if (/花祭|灌仏|卯月/.test(text)) months.add(4);
    if (/端午|田植|五月/.test(text)) months.add(5);
    if (/夏越|茅の輪|梅雨|祇園|夏/.test(text)) months.add(6);
    if (/七夕|ほおずき|虫送|七月/.test(text)) months.add(7);
    if (/盂蘭盆|精霊|風祭|八朔|盆/.test(text)) months.add(8);
    if (/月見|重陽|菊|秋/.test(text)) months.add(9);
    if (/亥の子|ゑびす|恵比寿|神無月/.test(text)) months.add(10);
    if (/酉の市|七五三|ふいご|霜月/.test(text)) months.add(11);
    if (/冬至|煤払|大晦日|師走|冬/.test(text)) months.add(12);
  }
  const arr = months.size > 0 ? Array.from(months).sort((a, b) => a - b).slice(0, 2) : [10];
  const m0 = arr[0];
  const season =
    m0 >= 3 && m0 <= 5 ? 'spring' : m0 >= 6 && m0 <= 8 ? 'summer' : m0 >= 9 && m0 <= 11 ? 'autumn' : 'winter';
  return { months: arr, season };
}

function inferCategory(name, sectionHint) {
  if (/講|念仏|供養|祈禱|祈祷|庚申|観音|地蔵|大師|神明|稲荷|信仰|俗信|まじない/.test(name + sectionHint)) {
    return 'faith';
  }
  if (/葬|婚|産|祝|忌|服喪|七夜|宮参|年忌/.test(name)) {
    return 'lifecycle';
  }
  if (/祭|踊|舞|獅子|神楽|太鼓|囃子|神事/.test(name)) {
    return 'local_folk';
  }
  return 'annual';
}

function isValidCustomName(name) {
  if (!name || name.length < 3 || name.length > 10) return false;
  if (STOPWORD_NAMES.has(name)) return false;
  // 漢字・ひらがな・カタカナのみ（長音「ー」可）、ただし片仮名助詞「ニ」「ヲ」「ハ」「ノ」「ト」「ガ」が途中に混じる漢文調を除外
  if (!/^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]+$/.test(name)) return false;
  if (/[ニヲハガトテデモノ]/.test(name)) return false;
  // 漢数字のみ・助詞始まり/終わりを除外
  if (/^[一二三四五六七八九十百千廿]+$/.test(name)) return false;
  if (/^[にをはがとてでものへば]/.test(name)) return false;
  if (/[にをはがとてでもへば]$/.test(name)) return false;
  if (/^(第|其|此|其の|本村|当村|當村|一般|其日|当日|翌日|翌年|翌[一二三四五六七八九十]|前日|毎年|毎歳|古来|明治|大正|昭和|各大字|各大|大字|小字|各戸|各村|神社|寺院|若干|以上|以下|東北|西北|東南|西南|往古|上古|臨時|特旨|新規|普通|但|一名|許可|目下|又|今夜|春季|秋季|御代|聖誕|大甞|大嘗|新甞|新嘗|皇靈|皇霊)/.test(name)) {
    return false;
  }
  // 年号+正月、月+正月、行事+正月などの日付断片を除外
  if (/(年|歳|月|日|行事|毎|翌)正月$/.test(name)) return false;
  if (/(に就て|について|の事|のこと|の風|の習|に於て|にあり|といふ|という|なり|である|せり|すべし|たる|せる|せし|在リ)$/.test(name)) {
    return false;
  }
  // 重複語・OCR反復ノイズを除外（例: 契約講契約講, 盂蘭盆孟蘭盆, 左義長沿革左義長）
  if (/^(.{2,5})\1/.test(name) || /(.{2,4}).*\1$/.test(name)) return false;
  if (/(沿革|郡誌|町誌|村誌|郷土誌|風俗誌|年中行事|冠婚葬祭)/.test(name)) return false;

  // 現代学校・行政・軍事・産業・書籍・河川・非民俗語彙を除外
  if (/(学校|商業|工業|農業|蚕業|蠶業|水産|林蚕|林蠶|体操|運動|祝賀|記念|落成|開町|開村|県会|郡会|議会|組合|会社|銀行|鉄道|病院|師範|中学|小学|青年|婦人会|軍人|赤十字|句集|講座|講義|講習|文庫|全集|索引|目録|在庫|婚儀|葬祭|平和|克復|招魂|竣工|奉祝|軍神|元始|勅使|奏勅|布告|国幣|國幣|修養|看護|料理|素読|素讀|輪講|侍講|講演|演説|演說|提唱|学術|學術|教育|修造|建立|檀家|在郷|社領|百石|氏子|高欄|所在|口碑|伝説|傳說|天長|紀元|憲法|発布|發布|拝賀|拜賀|共益|身仕舞)/.test(name)) {
    return false;
  }
  // 助詞・漢文助字の混入を除外
  if (/(にある|からも|とその|よりの|にては|に於け|につい|行がた|として|の為|のため|での|への|可存|可申|茂無|之通|而祭|シテ)/.test(name)) {
    return false;
  }
  // 「字〇〇」「〇〇字〇〇」「〇年」「〇日」などの地名・年号断片を除外
  if (/(^[一二三四五六七八九十廿百千]+日|^[一二三四五六七八九十]+年|^[0-9]+年|年祭$|年忌$|川貫流し$)/.test(name)) {
    return false;
  }
  if (/^字|字.*字/.test(name)) return false;

  // ひらがな始まり・ひらがな連続を制限
  if (/^[\u3040-\u309F]{2,}/.test(name) && !/^(お日待|お講|お水取|お田植|お籠り|お鍬祭|お旅所|お綱|お渡り|お諏訪|お十夜|お会式|お盆)/.test(name)) {
    return false;
  }
  if (/[\u3040-\u309F]{3,}/.test(name) && !/(まつり|おどり|まいり|おくり|ながし|いわい)/.test(name)) {
    return false;
  }

  // 民俗行事・信仰・風俗らしい語尾に絞る
  return /(祭|祭り|まつり|講|踊|踊り|おどり|舞|神事|送り|祝い|祝|正月|餅|参り|参リ|詣|詣り|念仏|念佛|供養|祈禱|祈祷|精霊流し|精靈流し|灯籠流し|燈籠流し|雛流し|虫流し|焼き|草市|酉の市|節句|節供|日待|月待|庚申|虫送|雨乞|鳥追|左義長|亥の子|綱引|火祭|裸参|獅子|神楽|盆|晦日|講中|施餓鬼|十夜|会式|會式|籠り|田植)$/.test(
    name,
  );
}

function extractCandidatesFromFrames(frames, book) {
  const sectionRe = /(年中行事|風俗|冠婚葬祭|民間信仰|俗信|祭礼|祭禮|郷土行事|歳時)/;
  const results = [];

  // まず書籍全体から県コードを推定（書名 + 冒頭15ページ）
  const introText = `${book.title || ''} ${book.publisher || ''} ` +
    frames.slice(0, 15).map((f) => f.text.slice(0, 400)).join(' ');
  const bookPref = detectPrefFromText(introText);

  // セクションに該当するフレームを特定（前後1ページも含める）
  const targetIndices = new Set();
  for (let i = 0; i < frames.length; i++) {
    const txt = frames[i].text;
    if (sectionRe.test(txt)) {
      for (let k = i; k <= Math.min(frames.length - 1, i + 4); k++) {
        targetIndices.add(k);
      }
    }
  }

  // 目次(index)からもセクション開始フレームを追加
  if (Array.isArray(book.index)) {
    for (const line of book.index) {
      if (!sectionRe.test(String(line))) continue;
      const m = String(line).match(/\(0*(\d+)\.jp2\)/);
      if (!m) continue;
      const fnum = Number(m[1]);
      for (let i = 0; i < frames.length; i++) {
        if (frames[i].frameNum >= fnum && frames[i].frameNum <= fnum + 8) {
          targetIndices.add(i);
        }
      }
    }
  }

  for (const idx of Array.from(targetIndices).sort((a, b) => a - b)) {
    const frame = frames[idx];
    if (frame.frameNum < 5) continue;
    const raw = cleanOcrRaw(frame.text);
    if (raw.length < 80) continue;

    // 〓（文字化け）が多すぎるページはスキップ
    const garbledCount = (raw.match(/〓/g) || []).length;
    if (garbledCount > raw.length * 0.08) continue;

    const sectionMatch = raw.match(sectionRe);
    const sectionHint = sectionMatch ? sectionMatch[1] : '風俗・年中行事';
    const pagePref = bookPref || detectPrefFromText(raw);
    if (!pagePref) continue;

    // 1) ダッシュ・括弧・記号付き見出し: -山東参リ- / 【〇〇】 / ○〇〇 / ・〇〇
    const headingPatterns = [
      /[-―]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]{3,12})[-―]/g,
      /[【〔「]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]{3,12})[】〕」]/g,
      /(?:^|[。\s　])[○●△▲◎・]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]{3,12})(?:[、。\s　はと])/g,
      /(?:^|[。\s　])(?:[一二三四五六七八九十]+|[0-9]+)[、.\s　]+([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]{3,12})(?:[、。\s　はと])/g,
    ];

    const foundNames = new Set();
    for (const pat of headingPatterns) {
      for (const m of raw.matchAll(pat)) {
        const cand = m[1].trim();
        if (isValidCustomName(cand)) foundNames.add(cand);
      }
    }

    // 2) 本文中の明示的な民俗熟語（漢字2〜5文字+明確な民俗語尾に厳格限定）
    if (foundNames.size < 2) {
      const inlinePat = /(?:^|[。\s　、・「『（(])([\u4E00-\u9FFF]{2,5}(?:祭|祭り|講|踊|踊り|神事|送り|正月|念仏|供養|日待|月待|虫送|雨乞|鳥追|左義長|亥の子|火祭|獅子舞|神楽))(?:[。\s　、・」』）)はをがに])/g;
      for (const m of raw.matchAll(inlinePat)) {
        const cand = m[1].trim();
        if (isValidCustomName(cand)) foundNames.add(cand);
      }
    }

    for (const name of foundNames) {
      const excerpt = makeShortClassicalExcerpt(raw, name);
      if (excerpt.length < 35) continue;
      if ((excerpt.match(/〓/g) || []).length > 2) continue;

      results.push({
        name,
        book,
        frameNum: frame.frameNum,
        prefCode: pagePref,
        sectionHint,
        excerpt,
        contextText: raw.slice(Math.max(0, raw.indexOf(name) - 40), raw.indexOf(name) + 220),
      });
    }
  }

  return results;
}

function buildOriginalSummary(entry, prefName, months, wikiExtract) {
  if (wikiExtract && wikiExtract.length >= 25) {
    const firstTwo = wikiExtract.split('。').filter((s) => s.trim().length > 6).slice(0, 2).join('。');
    if (firstTwo) {
      return `${prefName}に伝わる地域習俗「${entry.name}」。${firstTwo}。（『${entry.book.title}』第${entry.frameNum}コマ記載）`.replace(/。。/g, '。');
    }
  }

  const monthStr = months.map((m) => `${m}月`).join('・');
  const pubStr = entry.book.published ? `${entry.book.published}年刊` : '戦前刊';
  // OCR本文から意味の通る短い句を抽出して現代語解説文に組み込む
  const cleanCtx = toModernChars(entry.excerpt)
    .replace(/〓/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleanCtx
    .split('。')
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 80);

  let detail = '';
  if (sentences.length > 0) {
    detail = `史料には「${sentences[0].slice(0, 55)}」と記されており、`;
  }

  return `${prefName}の郷土資料『${entry.book.title}』（${pubStr}）の「${entry.sectionHint}」に記録された地域固有の習俗「${entry.name}」。主に${monthStr}頃に行われていた伝統的な民間行事・信仰として位置づけられる。${detail}地域共同体の暮らしや祈りの形を伝える記録である。`;
}

async function checkWikipediaSummaryRest(title) {
  const url = `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (res.status === 404 || !res.ok) {
      return { isUndocumentedOnWiki: true, data: null };
    }
    const data = await res.json();
    if (data?.type === 'disambiguation') {
      return { isUndocumentedOnWiki: true, data: null };
    }
    return { isUndocumentedOnWiki: false, data };
  } catch {
    return { isUndocumentedOnWiki: true, data: null };
  } finally {
    clearTimeout(timer);
  }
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
  const { existingSet, existingSlugs } = await loadAllExistingCustoms();
  console.log(`Loaded ${existingSet.size} normalized existing custom names & ${existingSlugs.size} slugs.`);

  const searchKeywords = [
    '郡誌', '町誌', '村誌', '郷土誌', '風俗誌', '年中行事', '民間信仰', '歳時記',
  ];

  const candidateBooksMap = new Map();
  const seenBookTitles = new Set();

  for (const kw of searchKeywords) {
    for (const from of [0, 25]) {
      const url = `https://lab.ndl.go.jp/dl/api/book/search?keyword=${encodeURIComponent(kw)}&size=25&from=${from}`;
      const res = await fetchJson(url, 12000);
      for (const b of res?.list ?? []) {
        const title = String(b.title || '').trim();
        const ndc = String(b.ndc || '');
        if (!title) continue;
        if (/目録|教授|植物|農業|農家|商業|統計|議事|法規|鉄道|税務|林業|台湾|朝鮮|支那|満洲|世界|西洋|註解|俳諧|連歌|川柳/.test(title)) {
          continue;
        }
        if (
          /郡誌|町誌|村誌|郷土誌|風俗誌|年中行事|民間信仰|歳時記|県誌|縣誌/.test(title) ||
          ndc.startsWith('38') ||
          ndc.startsWith('291')
        ) {
          const normTitle = title.replace(/[\s　:：].*$/, '');
          if (seenBookTitles.has(normTitle)) continue;
          seenBookTitles.add(normTitle);
          candidateBooksMap.set(String(b.id), b);
        }
      }
    }
  }

  const candidateBooks = Array.from(candidateBooksMap.values()).slice(0, 150);
  console.log(`Discovered ${candidateBooks.length} unique candidate books. Fetching metadata & PDM fulltext ZIPs (HTTP 200 only)...`);

  const seenCustomNorm = new Set(existingSet);
  const selectedEntries = [];
  const prefCount = new Map();

  // 4並列で書籍メタ・ZIPを取得して抽出
  await runPool(candidateBooks, 4, async (b) => {
    if (selectedEntries.length >= TARGET_MAX) return;
    const [meta, frames] = await Promise.all([
      fetchJson(`https://lab.ndl.go.jp/dl/api/book/${b.id}`, 12000),
      fetchFulltextZip200(b.id),
    ]);
    if (!meta || !frames || frames.length === 0) return;

    const cands = extractCandidatesFromFrames(frames, meta);
    let addedFromBook = 0;

    for (const c of cands) {
      if (selectedEntries.length >= TARGET_MAX || addedFromBook >= MAX_PER_BOOK) break;
      const norm = normalizeKanji(c.name);
      if (!norm || norm.length < 2 || seenCustomNorm.has(norm)) continue;

      // 都道府県の偏りを抑えつつ、多様な地域から収集
      const curPrefTotal = prefCount.get(c.prefCode) || 0;
      if (curPrefTotal >= 12) continue;

      seenCustomNorm.add(norm);
      prefCount.set(c.prefCode, curPrefTotal + 1);
      selectedEntries.push(c);
      addedFromBook++;
    }
  });

  console.log(`Extracted ${selectedEntries.length} unique regional customs across ${prefCount.size} prefectures. Checking Wikipedia REST API...`);

  const usedFrameCount = new Map();
  const harvested = await runPool(selectedEntries, 5, async (entry) => {
    const wikiRes = await checkWikipediaSummaryRest(entry.name);
    const isUndocumentedOnWiki = wikiRes.isUndocumentedOnWiki;
    const wikiData = wikiRes.data;

    let pv = null;
    if (!isUndocumentedOnWiki && wikiData?.title) {
      pv = await fetchWikiPageviews(wikiData.title);
    }

    const { months, season } = inferSeasonAndMonths(
      `${entry.name} ${entry.contextText} ${entry.book.title || ''}`,
    );

    const frameKey = `${entry.book.id}-${entry.frameNum}`;
    const seq = (usedFrameCount.get(frameKey) || 0) + 1;
    usedFrameCount.set(frameKey, seq);
    let slug = seq === 1 ? `ndl-gunshi-${frameKey}` : `ndl-gunshi-${frameKey}-${seq}`;
    while (existingSlugs.has(slug)) {
      slug += '-x';
    }
    existingSlugs.add(slug);

    const ndlFrameUrl = `https://dl.ndl.go.jp/pid/${entry.book.id}/1/${entry.frameNum}`;
    const bookYear = Number(entry.book.publishyear) || 1930;
    const bookMeta = [
      entry.book.responsibility,
      entry.book.publisher,
      entry.book.published ? `${entry.book.published}年刊` : '戦前刊',
    ]
      .filter(Boolean)
      .join(' ／ ');

    const views = pv?.totalViews ?? 0;
    const practiceScore = isUndocumentedOnWiki
      ? 15
      : views >= 15000
        ? 42
        : views >= 3000
          ? 26
          : 18;
    const awarenessScore = isUndocumentedOnWiki
      ? 10
      : Math.max(
          12,
          Math.min(
            80,
            Math.round(((Math.log10(Math.max(views, 100)) - 2.0) / 3.5) * 100),
          ),
        );
    const generationalScore = isUndocumentedOnWiki ? 12 : Math.max(14, practiceScore - 6);

    const thumbUrl = wikiData?.thumbnail?.source;
    const hasValidCommonsThumb =
      typeof thumbUrl === 'string' &&
      /^https:\/\/upload\.wikimedia\.org\//.test(thumbUrl);

    const wikipediaUrl = wikiData?.content_urls?.desktop?.page;
    const media = hasValidCommonsThumb
      ? {
          imageUrl: thumbUrl,
          caption: `${entry.name}（Wikipedia）`,
          credit: 'Wikimedia Commons / Wikipedia',
          license: 'CC / Public Domain',
          sourcePageUrl: wikipediaUrl,
        }
      : null;

    const prefName = PREF_CODE_TO_NAME[entry.prefCode] || '日本各地';
    const summary = buildOriginalSummary(entry, prefName, months, wikiData?.extract);

    const classicalExcerpt = {
      text: entry.excerpt.slice(0, 140),
      bookTitle: entry.book.title || '',
      bookMeta,
      frameNum: entry.frameNum,
      frameUrl: ndlFrameUrl,
    };

    const sources = [
      {
        type: 'classical_book',
        title: `${entry.book.title}（${entry.frameNum}コマ「${entry.name}」）`,
        author: entry.book.responsibility || undefined,
        publisherOrJournal: entry.book.publisher || '国立国会図書館デジタルコレクション（PDM）',
        yearOrEra: entry.book.published ? `${entry.book.published}年刊` : '近世〜昭和前期',
        excerpt: `本文抜粋：「${classicalExcerpt.text.slice(0, 100)}」`,
        url: ndlFrameUrl,
        isAutoCollected: true,
      },
    ];

    if (!isUndocumentedOnWiki && wikipediaUrl) {
      sources.push({
        type: 'official_archive',
        title: `Wikipedia 日本語版「${wikiData.title}」`,
        publisherOrJournal: 'Wikimedia Foundation',
        yearOrEra: '随時更新',
        url: wikipediaUrl,
        isAutoCollected: true,
      });
    }

    const originType = /念仏|供養|盆|地蔵|観音|大師|寺|仏/.test(entry.name + entry.contextText)
      ? 'buddhist'
      : 'native';

    return {
      id: slug,
      slug,
      name: entry.name,
      reading: entry.name,
      summary,
      scope: 'local',
      prefectures: [entry.prefCode],
      category: inferCategory(entry.name, entry.sectionHint),
      originYear: Math.min(1868, bookYear - 50),
      originEra: `近世〜${entry.book.published || '昭和前期'}記録`,
      originType,
      season,
      typicalDate: `${months.map((m) => `${m}月`).join('・')}頃（郷土史記録）`,
      months,
      wikipediaTitle: isUndocumentedOnWiki ? '' : (wikiData?.title || ''),
      ...(wikipediaUrl ? { wikipediaUrl } : {}),
      isUndocumentedOnWiki,
      ndlFrameUrl,
      practiceScore,
      awarenessScore,
      generationalScore,
      trend: 'down',
      media,
      wikiPageviews: pv,
      scoreRationale: isUndocumentedOnWiki
        ? `『${entry.book.title}』に記録が残る地域習俗だが、現代のWikipedia日本語版には単独記事がなく継承危機にあるため低認知・消滅危惧と判定。`
        : `『${entry.book.title}』の郷土記録とWikipedia日本語版・2025年閲覧数（${views.toLocaleString('ja-JP')} PV）を統合して算出。`,
      declineReasons: ['depopulation_aging', 'simplification', 'community_decline'],
      classicalExcerpt,
      sources,
    };
  });

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(harvested, null, 2), 'utf-8');

  const prefs = new Set(harvested.flatMap((h) => h.prefectures));
  console.log('=== Swarm NDL Gunshi Harvest Summary ===');
  console.log({
    totalHarvested: harvested.length,
    targetRange: `${TARGET_MIN}-${TARGET_MAX}`,
    prefectureCount: prefs.size,
    prefectures: Array.from(prefs).sort(),
    undocumentedOnWiki: harvested.filter((h) => h.isUndocumentedOnWiki).length,
    withCommonsMedia: harvested.filter((h) => h.media !== null).length,
    sampleNames: harvested.slice(0, 12).map((h) => `${h.name}(${h.prefectures[0]})`),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
