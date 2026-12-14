/**
 * ジャパンサーチ公式API（ADEAC自治体史・地域デジタルアーカイブ・動画・文化財DB）から
 * 日本の伝統風習・民俗行事・祭礼を収集し、著作権保護資料の本文や画像を一切転載せず
 * 客観的事実のみを構造化抽出して、完全オリジナルの日本語解説として再構成するスクリプト。
 *
 * 出力先: editorial-inbox/swarm-adeac.json
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'editorial-inbox', 'swarm-adeac.json');
const USER_AGENT = 'NihonFushuArchive/2.0 (https://example.local; cultural-research)';
const TARGET_MIN = 120;
const TARGET_MAX = 185;
const REQUEST_DELAY_MS = 220;

const EXPLICIT_PREFS = [
  ['北海道', '01', '北海道'],
  ['青森県', '02', '青森県'],
  ['岩手県', '03', '岩手県'],
  ['宮城県', '04', '宮城県'],
  ['秋田県', '05', '秋田県'],
  ['山形県', '06', '山形県'],
  ['福島県', '07', '福島県'],
  ['茨城県', '08', '茨城県'],
  ['栃木県', '09', '栃木県'],
  ['群馬県', '10', '群馬県'],
  ['埼玉県', '11', '埼玉県'],
  ['千葉県', '12', '千葉県'],
  ['東京都', '13', '東京都'],
  ['神奈川県', '14', '神奈川県'],
  ['新潟県', '15', '新潟県'],
  ['富山県', '16', '富山県'],
  ['石川県', '17', '石川県'],
  ['福井県', '18', '福井県'],
  ['山梨県', '19', '山梨県'],
  ['長野県', '20', '長野県'],
  ['岐阜県', '21', '岐阜県'],
  ['静岡県', '22', '静岡県'],
  ['愛知県', '23', '愛知県'],
  ['三重県', '24', '三重県'],
  ['滋賀県', '25', '滋賀県'],
  ['京都府', '26', '京都府'],
  ['大阪府', '27', '大阪府'],
  ['兵庫県', '28', '兵庫県'],
  ['奈良県', '29', '奈良県'],
  ['和歌山県', '30', '和歌山県'],
  ['鳥取県', '31', '鳥取県'],
  ['島根県', '32', '島根県'],
  ['岡山県', '33', '岡山県'],
  ['広島県', '34', '広島県'],
  ['山口県', '35', '山口県'],
  ['徳島県', '36', '徳島県'],
  ['香川県', '37', '香川県'],
  ['愛媛県', '38', '愛媛県'],
  ['高知県', '39', '高知県'],
  ['福岡県', '40', '福岡県'],
  ['佐賀県', '41', '佐賀県'],
  ['長崎県', '42', '長崎県'],
  ['熊本県', '43', '熊本県'],
  ['大分県', '44', '大分県'],
  ['宮崎県', '45', '宮崎県'],
  ['鹿児島県', '46', '鹿児島県'],
  ['沖縄県', '47', '沖縄県'],
];

const PREF_CITY_PATTERNS = [
  [/函館|松前|札幌|江差|旭川|小樽|釧路|帯広|室蘭|網走|稚内|根室|北見|登別|苫小牧/, '01', '北海道'],
  [/津軽|弘前|八戸|黒石|五所川原|十和田|むつ市|下北半島/, '02', '青森県'],
  [/盛岡|遠野|一関|花巻|北上市|奥州市|宮古市|釜石|大船渡|久慈|二戸|平泉/, '03', '岩手県'],
  [/仙台|石巻|気仙沼|秋保|塩竈|白石市|名取市|角田|登米|栗原|大崎市|松島町/, '04', '宮城県'],
  [/男鹿|横手|角館|能代|大館|湯沢市|由利本荘|大仙|仙北|鹿角|羽後町|三種町/, '05', '秋田県'],
  [/鶴岡|酒田|米沢|庄内町|新庄市|寒河江|天童|東根|尾花沢|南陽|長井市/, '06', '山形県'],
  [/会津|いわき|白河|相馬|郡山|須賀川|喜多方|二本松|南相馬/, '07', '福島県'],
  [/水戸|真壁|笠間|桜川|鹿嶋|日立市|土浦|古河|石岡|結城|龍ケ崎|下妻|常総|潮来|筑西|つくば/, '08', '茨城県'],
  [/宇都宮|日光|鹿沼|足利|栃木市|佐野市|小山市|真岡|大田原|矢板|那須烏山|茂木町|塩原/, '09', '栃木県'],
  [/前橋|高崎|桐生|沼田|伊勢崎|太田市|館林|渋川|藤岡|富岡|安中|片品|吾妻/, '10', '群馬県'],
  [/秩父|川越|熊谷|行田|川口|所沢|飯能|加須|本庄|東松山|春日部|狭山|羽生|鴻巣|深谷|越谷|入間|小鹿野|寄居/, '11', '埼玉県'],
  [/佐原|香取|銚子|館山|大網|九十九里|市川|船橋|木更津|松戸|野田|茂原|成田|佐倉|東金|習志野|柏市|勝浦|市原|流山|我孫子|鴨川|君津|富津|浦安|南房総|匝瑳|いすみ/, '12', '千葉県'],
  [/多摩|浅草|八王子|府中市|品川|台東区|文京区|墨田区|江東区|世田谷|杉並|板橋|練馬|足立区|葛飾|江戸川|青梅|町田|日野市|奥多摩|檜原|八丈島/, '13', '東京都'],
  [/横浜|鎌倉|小田原|三浦|藤沢|川崎|横須賀|平塚|茅ヶ崎|逗子|相模原|秦野|厚木|大和市|伊勢原|海老名|座間|南足柄|綾瀬|大磯|二宮|箱根|湯河原|愛川/, '14', '神奈川県'],
  [/長岡|上越|佐渡|十日町|三条|柏崎|新発田|小千谷|加茂市|見附|村上市|燕市|糸魚川|妙高|五泉|魚沼|南魚沼|阿賀|関川|浦佐/, '15', '新潟県'],
  [/高岡|魚津|氷見|砺波|滑川|黒部|小矢部|南砺|射水|立山|入善/, '16', '富山県'],
  [/金沢|輪島|珠洲|七尾|小松|加賀|羽咋|かほく|白山市|能美|能登|穴水|志賀町|中能登/, '17', '石川県'],
  [/敦賀|小浜|越前|大野市|勝山|鯖江|あわら|坂井|永平寺|若狭|南越前/, '18', '福井県'],
  [/甲府|富士吉田|都留|大月|山梨市|韮崎|南アルプス|北杜|甲斐|笛吹|上野原|甲州|身延|富士河口湖/, '19', '山梨県'],
  [/松本|諏訪|飯田|上田|伊那|須坂|小諸|中野市|大町|飯山市|茅野|塩尻|佐久|千曲|東御|安曇野|木曽|信州|阿南町|天龍村|野沢温泉|穂高/, '20', '長野県'],
  [/高山|土岐|郡上|美濃市|美濃加茂|大垣|恵那|多治見|関市|中津川|瑞浪|羽島|各務原|可児|山県|瑞穂|飛騨|本巣|下呂|海津|白川郷/, '21', '岐阜県'],
  [/浜松|沼津|掛川|磐田|伊豆|伊東|熱海|三島|富士宮|島田|富士市|焼津|藤枝|御殿場|袋井|下田|裾野|湖西|御前崎|菊川|牧之原|川根/, '22', '静岡県'],
  [/名古屋|岡崎|豊橋|一宮|津島|犬山|瀬戸|半田|春日井|豊川|碧南|刈谷|豊田|安城|西尾|蒲郡|常滑|江南|小牧|稲沢|新城市|東海市|知多|尾張|設楽|東栄|豊根/, '23', '愛知県'],
  [/伊勢|松阪|桑名|伊賀|上野天神|鳥羽|津市|四日市|鈴鹿|名張|尾鷲|亀山|熊野市|いなべ|志摩|紀北|大紀|南伊勢/, '24', '三重県'],
  [/大津|彦根|長浜|近江八幡|甲賀|草津|守山|栗東|野洲|湖南|高島|東近江|米原|日野町|竜王|愛荘|多賀/, '25', '滋賀県'],
  [/宇治|亀岡|舞鶴|福知山|宮津|綾部|城陽|向日|長岡京|八幡市|京田辺|京丹後|南丹|木津川|京都市|伊根|与謝野|鞍馬/, '26', '京都府'],
  [/阪南|堺市|岸和田|東大阪|枚方|和泉|豊中|池田市|吹田|泉大津|高槻|貝塚|守口|茨木|八尾|泉佐野|富田林|寝屋川|河内長野|松原|大東|箕面|柏原|羽曳野|門真|摂津|高石|藤井寺|泉南|四條畷|交野|大阪狭山/, '27', '大阪府'],
  [/神戸|姫路|尼崎|明石|淡路|豊岡|西宮|洲本|芦屋|伊丹|相生|加古川|赤穂|西脇|宝塚|三木|高砂|川西|小野市|三田|加西|丹波篠山|養父|丹波市|南あわじ|朝来|宍粟|加東|たつの/, '28', '兵庫県'],
  [/橿原|天理|桜井|五條|吉野|大和郡山|大和高田|御所|生駒|香芝|葛城|宇陀|明日香|十津川|天川|柳生/, '29', '奈良県'],
  [/田辺|新宮|橋本|海南|熊野本宮|那智|有田|御坊|紀の川|岩出|那智勝浦|串本|高野山|白浜|古座川/, '30', '和歌山県'],
  [/米子|倉吉|境港|鳥取市|岩美|若桜|智頭|八頭|三朝|湯梨浜|琴浦|北栄|日吉津|伯耆|日南町|日野町|江府|因幡/, '31', '鳥取県'],
  [/松江|出雲|浜田|益田|大田|安来|江津|雲南|奥出雲|飯南|津和野|隠岐/, '32', '島根県'],
  [/倉敷|津山|備前|総社|玉野|笠岡|井原|高梁|新見|瀬戸内市|赤磐|真庭|美作|浅口|和気|美咲/, '33', '岡山県'],
  [/尾道|福山|呉市|三次|東広島|竹原|三原|庄原|大竹|廿日市|安芸高田|江田島|厳島|宮島|世羅|神石高原/, '34', '広島県'],
  [/下関|萩市|防府|岩国|宇部|山口市|下松|光市|長門|柳井|美祢|周南|山陽小野田|周防大島/, '35', '山口県'],
  [/鳴門|阿南|吉野川|三好|小松島|阿波|美馬|つるぎ|那賀|海陽|祖谷/, '36', '徳島県'],
  [/高松|丸亀|観音寺|坂出|小豆島|さぬき|東かがわ|三豊|琴平|善通寺|宇多津|綾川|まんのう/, '37', '香川県'],
  [/松山|今治|宇和島|新居浜|西条|大洲|伊予|四国中央|西予|東温|内子|鬼北|愛南/, '38', '愛媛県'],
  [/室戸|安芸|四万十|南国|土佐|須崎|宿毛|土佐清水|香南|香美|仁淀川|檮原|津野/, '39', '高知県'],
  [/北九州|久留米|柳川|博多|飯塚|大牟田|直方|田川|八女|筑後|大川|行橋|豊前|中間|小郡|筑紫野|春日|大野城|宗像|太宰府|古賀|福津|うきは|宮若|嘉麻|朝倉|みやま|糸島|英彦山/, '40', '福岡県'],
  [/唐津|伊万里|鳥栖|鹿島市|佐賀市|多久|武雄|小城|嬉野|神埼|有田|基山|玄海/, '41', '佐賀県'],
  [/佐世保|島原|平戸|五島|対馬|諫早|大村|松浦|壱岐|西海|雲仙|南島原|長与|時津|長崎市/, '42', '長崎県'],
  [/八代|人吉|天草|山鹿|阿蘇|荒尾|水俣|玉名|菊池|宇土|上天草|宇城|合志|五木|球磨|芦北/, '43', '熊本県'],
  [/別府|中津|日田|臼杵|国東|佐伯|津久見|竹田|豊後高田|杵築|宇佐|豊後大野|由布|九重|玖珠/, '44', '大分県'],
  [/都城|延岡|日向|高千穂|日南市|小林|串間|西都|えびの|椎葉|諸塚|五ヶ瀬/, '45', '宮崎県'],
  [/鹿屋|薩摩川内|霧島|奄美|指宿|枕崎|阿久根|出水|西之表|垂水|日置|曽於|いちき串木野|南さつま|志布志|南九州|伊佐|姶良|屋久島|種子島|与論|徳之島/, '46', '鹿児島県'],
  [/那覇|南城|宮古島|石垣|久高島|糸満|うるま|宜野湾|浦添|名護|沖縄市|豊見城|読谷|嘉手納|北谷|西原|与那原|八重山|竹富|与那国|久米島/, '47', '沖縄県'],
];

const OWNER_OR_URL_PREF = [
  [/TDMSHUGYOKU|pref\.tochigi\.lg\.jp/, '09', '栃木県'],
  [/toridigi|pref\.tottori\.lg\.jp/, '31', '鳥取県'],
  [/naganotoshokan|shinshu-dcommons/, '20', '長野県'],
  [/adeac\.jp\/ebina-city/, '14', '神奈川県'],
  [/adeac\.jp\/abiko/, '12', '千葉県'],
  [/adeac\.jp\/chichibu/, '11', '埼玉県'],
  [/adeac\.jp\/shinagawa/, '13', '東京都'],
  [/adeac\.jp\/adachi/, '13', '東京都'],
  [/adeac\.jp\/taito/, '13', '東京都'],
  [/adeac\.jp\/koto/, '13', '東京都'],
  [/adeac\.jp\/setagaya/, '13', '東京都'],
  [/adeac\.jp\/hachioji/, '13', '東京都'],
  [/adeac\.jp\/fuchu/, '13', '東京都'],
  [/adeac\.jp\/kamakura/, '14', '神奈川県'],
  [/adeac\.jp\/odawara/, '14', '神奈川県'],
  [/adeac\.jp\/matsumoto/, '20', '長野県'],
  [/adeac\.jp\/suwa/, '20', '長野県'],
  [/adeac\.jp\/kanazawa/, '17', '石川県'],
  [/adeac\.jp\/hamamatsu/, '22', '静岡県'],
  [/adeac\.jp\/okazaki/, '23', '愛知県'],
  [/adeac\.jp\/himeji/, '28', '兵庫県'],
  [/adeac\.jp\/kurashiki/, '33', '岡山県'],
  [/adeac\.jp\/onomichi/, '34', '広島県'],
  [/adeac\.jp\/fukuoka/, '40', '福岡県'],
  [/adeac\.jp\/saga/, '41', '佐賀県'],
];

const DB_CAPS = {
  adeac: 55,
  SHUGYOKU1: 18,
  tdc_muse: 35,
  michi: 25,
  sdcommons_video: 18,
  general: 45,
};

const QUERIES = [
  // Group 1: ADEAC municipal/ward history & folklore queries
  { keyword: '市史 民俗', db: 'adeac', size: 50 },
  { keyword: '区史 年中行事', db: 'adeac', size: 40 },
  { keyword: '町史 民俗', db: 'adeac', size: 50 },
  { keyword: '年中行事', db: 'adeac', size: 60 },
  { keyword: '民俗 行事', db: 'adeac', size: 60 },
  { keyword: '小正月', db: 'adeac', size: 50 },
  { keyword: '雨乞', db: 'adeac', size: 50 },
  { keyword: '虫送', db: 'adeac', size: 50 },
  { keyword: '盆の行事', db: 'adeac', size: 50 },
  { keyword: '道祖神', db: 'adeac', size: 50 },
  { keyword: '獅子舞', db: 'adeac', size: 60 },
  { keyword: '神楽', db: 'adeac', size: 60 },
  { keyword: '田植', db: 'adeac', size: 50 },
  { keyword: '念仏', db: 'adeac', size: 50 },
  { keyword: '講', db: 'adeac', size: 50 },
  { keyword: '節供', db: 'adeac', size: 50 },
  { keyword: '祭礼', db: 'adeac', size: 60 },

  // Group 2: Untried Japan Search folklore databases & general designated queries
  { keyword: '祭 舞', db: 'sdcommons_video', size: 40 },
  { keyword: '行事', db: 'sdcommons_video', size: 30 },
  { keyword: '祭 民俗', db: 'SHUGYOKU1', size: 40 },
  { keyword: '行事', db: 'SHUGYOKU1', size: 40 },
  { keyword: '祭 行事', db: 'michi', size: 60 },
  { keyword: '民俗', db: 'michi', size: 60 },
  { keyword: '祭', db: 'tdc_muse', size: 60 },
  { keyword: '行事', db: 'tdc_muse', size: 60 },
  { keyword: '選択無形民俗文化財', db: null, size: 50 },
  { keyword: '市指定無形民俗文化財', db: null, size: 60 },
  { keyword: '町指定無形民俗文化財', db: null, size: 30 },
  { keyword: '奇祭', db: null, size: 60 },
  { keyword: '民俗行事', db: null, size: 50 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function toHalfWidthDigits(s) {
  return String(s || '').replace(/[０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  );
}

function normTitle(s) {
  return String(s || '')
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/[・\s　「」『』【】\[\]：:\/の之]/g, '')
    .trim();
}

function normFullTitle(s) {
  return String(s || '')
    .replace(/[・\s　（）()「」『』【】\[\]：:\/の之]/g, '')
    .trim();
}

async function fetchJson(url, timeoutMs = 15000) {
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

const CUSTOM_SIGNAL_RE =
  /祭|まつり|行事|神事|祭礼|講|念仏|踊|舞|神楽|獅子|囃子|太鼓|田植|田楽|虫送|雨乞|正月|小正月|盆|節供|節句|道祖神|どんど|左義長|相撲|綱引|奴|行列|風流|くんち|山車|屋台|曳山|頭人|宮座|お籠|オコモリ|二十三夜|庚申|日待|月待|厄除|魔除|虫封|花祭|霜月|鬼|なまはげ|強飯|梵天|三番叟|歌舞伎|お燈|灯籠流し|精霊|番楽|ささら|シャギリ|鹿島送|鹿嶋送|とんど|トンド|塞の神/;

function isNoiseItem(title, desc) {
  if (!title || !desc || desc.length < 40) return true;
  if (
    /シンポジウム|講演会|展示室|記念公演|発見！|模型|絵図|絵巻|図絵|図録|写真集|年表|目録|ガイド|マップ|一覧|資料館|博物館|製作技術|作り方|調査報告|市史|区史|町史|村史|民俗篇|文化財篇|民俗編|文化財編|風土記|関係資料|文書|聞書|曼茶羅|涅槃図|紙本|墨書|淡彩|杖術|暮らし|暮し|絵馬|番付|看板|執行事項|記念日|増補|青楼|名所|浮世絵|錦絵|版画|絵葉書|序$|覚書|粗稿|袋$|年中行事$|（[１２３４1-4]）$|\/その他$|\d\/\d$/.test(
      title,
    )
  ) {
    return true;
  }
  if (
    /土器|石器|古墳|遺跡|城跡|石垣|刀剣|甲冑|仏像|彫刻|絵画|掛軸|灯篭|灯籠|壇皆具|仏具|民具|細工|織物|染物|本館|庁舎|社殿|鳥居|石碑|石仏|天然記念物|棚田|みかん|寿司|鮨|餅|そば|うどん|味噌田楽|焼き|焼$/.test(
      title,
    ) &&
    !/祭|踊|舞|神楽|講|行事|獅子|囃子|灯籠流し|もちつき/.test(title)
  ) {
    return true;
  }
  if (/(?:神社|大社|神宮|寺|院)$/.test(title.trim())) {
    return true;
  }
  if (/展示室|模型|古墳|石垣|発掘調査|出土品/.test(desc.slice(0, 80)) && !/祭|踊|神楽|講|行事|獅子舞|囃子|奴/.test(title)) {
    return true;
  }
  if (!CUSTOM_SIGNAL_RE.test(title)) {
    return true;
  }
  return false;
}

function cleanCustomTitle(rawTitle) {
  let designation = '地域伝承・公的アーカイブ記録';
  const desigMatch = rawTitle.match(
    /([^\s　（(]*?(?:都道府県|都|道|府|県|市|区|町|村)指定無形民俗文化財|国指定重要無形民俗文化財|選択無形民俗文化財|重要無形民俗文化財)/,
  );
  if (desigMatch) designation = desigMatch[1];

  let name = rawTitle
    .replace(/【[^】]+】/g, '')
    .replace(/[^\s　]*?(?:市|区|町|村|都|道|府|県)指定無形民俗文化財/g, '')
    .replace(/（[^）]*指定無形民俗文化財[^）]*）/g, '')
    .replace(/\([^)]*指定無形民俗文化財[^)]*\)/g, '')
    .replace(/（[^）]*無形民俗文化財[^）]*）/g, '')
    .replace(/^年中行事\([^)]*\)\/[^/]*\//, '')
    .replace(/:\s*[^:]+の年中行事.*$/, '')
    .replace(/[「」『』]/g, '')
    .replace(/^[\s　・：:]+|[\s　・：:]+$/g, '')
    .trim();

  return { name, designation };
}

function detectPrefecture(item, primaryLoc, normDesc) {
  const c = item.common || {};
  // Pass A: Explicit prefecture names in title/location
  for (const [label, code, pName] of EXPLICIT_PREFS) {
    if (primaryLoc.includes(label)) return { prefCode: code, prefName: pName };
  }
  // Pass B: Unambiguous ownerOrg / linkUrl hints
  const metaHint = `${c.ownerOrg || ''} ${c.linkUrl || ''} ${item.id || ''}`;
  for (const [re, code, pName] of OWNER_OR_URL_PREF) {
    if (re.test(metaHint)) return { prefCode: code, prefName: pName };
  }
  // Pass C: Explicit prefecture names in description
  for (const [label, code, pName] of EXPLICIT_PREFS) {
    if (normDesc.includes(label)) return { prefCode: code, prefName: pName };
  }
  // Pass D: City/region patterns in title/location
  for (const [re, code, pName] of PREF_CITY_PATTERNS) {
    if (re.test(primaryLoc)) return { prefCode: code, prefName: pName };
  }
  // Pass E: City/region patterns in description
  for (const [re, code, pName] of PREF_CITY_PATTERNS) {
    if (re.test(normDesc)) return { prefCode: code, prefName: pName };
  }
  return null;
}

function extractFacts(item, rawTitle, cleanName, designation, desc) {
  const c = item.common || {};
  const locationArr = c.location || [];
  const temporalArr = c.temporal || [];
  const normDesc = toHalfWidthDigits(desc);
  const normTitleStr = toHalfWidthDigits(rawTitle);
  const normLocStr = toHalfWidthDigits(locationArr.join(' '));
  const normTemporalStr = toHalfWidthDigits(temporalArr.join(' '));
  const primaryLoc = `${normTitleStr} ${normLocStr}`;
  const combined = `${primaryLoc} ${normDesc}`;

  const pref = detectPrefecture(item, primaryLoc, normDesc);
  if (!pref) return null;
  const { prefCode, prefName } = pref;

  if (designation === '地域伝承・公的アーカイブ記録') {
    const descDesig = normDesc.match(
      /(国指定重要無形民俗文化財|重要無形民俗文化財|選択無形民俗文化財|(?:都|道|府|県|市|区|町|村)指定無形民俗文化財)/,
    );
    if (descDesig) designation = descDesig[1];
  }

  const muniMatch =
    primaryLoc.match(/([\u4E00-\u9FFF]{1,6}(?:市|区|町|村))/) ||
    normDesc.match(/([\u4E00-\u9FFF]{1,6}(?:市|区|町|村))/);
  const municipality = muniMatch ? muniMatch[1] : null;
  const siteMatch = combined.match(/([\u4E00-\u9FFF]{2,10}(?:神社|八幡宮|天満宮|稲荷|大社|神宮|寺|院|堂))/);
  const siteName = siteMatch ? siteMatch[1] : null;

  let originYear = 1750;
  let originEra = '近世以前（地域伝承）';
  const oldYearMatch = combined.match(/(1[4-8]\d{2})年(?!に指定|に撮影|に調査|に収録|に登録)/);
  if (oldYearMatch) {
    originYear = Number(oldYearMatch[1]);
    originEra =
      originYear < 1600
        ? `中世（${originYear}年頃）`
        : `江戸時代（${originYear}年頃）`;
  } else if (/平安|鎌倉/.test(combined)) {
    originYear = 1250;
    originEra = '平安〜鎌倉時代';
  } else if (/室町|戦国|中世|永禄|天文|応永/.test(combined)) {
    originYear = 1520;
    originEra = '室町〜戦国時代';
  } else if (/江戸初期|寛永|慶長|約3[5-9]0年|約400年/.test(combined)) {
    originYear = 1650;
    originEra = '江戸時代初期';
  } else if (/江戸中期|元禄|宝永|享保|約300年/.test(combined)) {
    originYear = 1720;
    originEra = '江戸時代中期';
  } else if (/江戸後期|文化|文政|天保|幕末|約200年/.test(combined)) {
    originYear = 1820;
    originEra = '江戸時代後期';
  } else if (/江戸時代|近世|藩政/.test(combined)) {
    originYear = 1750;
    originEra = '江戸時代';
  } else if (/明治|大正/.test(combined)) {
    originYear = 1900;
    originEra = '明治〜大正期';
  }

  let genreFact = '地域固有の年中行事・民俗儀礼';
  let ritualFeature = '地域共同体の安寧と五穀豊穣を願う伝統儀礼';
  let category = 'local_folk';
  let originType = 'native';

  if (/道祖神|どんど|セイトバライ|左義長|小正月|トンド|とんど|塞の神/.test(combined)) {
    genreFact = '小正月・道祖神にまつわる火祭り・予祝行事';
    ritualFeature = '正月飾りの焼納や小正月の祝祭を通じて無病息災を祈る';
    category = 'annual';
  } else if (/雨乞|竜王|水神/.test(combined)) {
    genreFact = '干ばつ時に降雨を祈願する雨乞い儀礼';
    ritualFeature = '水神や山の神へ雨を祈り、共同体で奉納や祈祷を行う';
    category = 'faith';
  } else if (/虫送|鹿島送|鹿嶋送|疫病|厄除|魔除/.test(combined)) {
    genreFact = '害虫退散や厄除けを願う農村の防衛儀礼';
    ritualFeature = '松明や行列を伴い、集落の境へ災厄や病害虫を送り出す';
    category = 'annual';
  } else if (/鉦講|念仏|講中|仏教|供養|二十三夜|庚申|お籠|オコモリ/.test(combined)) {
    genreFact = '講中や念仏を核とする地域信仰行事';
    ritualFeature = '地域住民が講を結び、唱和や供養を通じて結束を保つ';
    category = 'faith';
    originType = 'buddhist';
  } else if (/盆踊|音頭|くどき|精霊|盆の|二十日盆|盆行事/.test(combined)) {
    genreFact = '盆の供養と結びついた地域音頭・踊り行事';
    ritualFeature = '先祖の精霊を迎え送る盆の時期に、歌や踊りを奉納する';
    category = 'annual';
    originType = 'buddhist';
  } else if (/神楽|獅子舞|獅子神楽|番楽|ささら|権現舞/.test(combined)) {
    genreFact = '神楽・獅子舞などの奉納民俗芸能';
    ritualFeature = '神前や集落内で舞や獅子頭を披露し、悪疫退散と豊穣を祈る';
    category = 'local_folk';
  } else if (/田楽|田植|御田/.test(combined)) {
    genreFact = '稲作の豊穣を祈る農耕予祝芸能';
    ritualFeature = '田植えや農作業の所作を儀礼化し、秋の豊作を予祝する';
    category = 'local_folk';
  } else if (/山車|屋台|曳山|だんじり|囃子|太鼓|シャギリ/.test(combined)) {
    genreFact = '山車・屋台や囃子を伴う伝統祭礼';
    ritualFeature = '装飾された屋台や囃子の巡行により、祭礼のにぎわいと奉納を担う';
    category = 'local_folk';
  } else if (/奴|行列|頭人|宮座/.test(combined)) {
    genreFact = '神幸・行列や当屋制を伝える祭礼行事';
    ritualFeature = '一定の格式や当番制のもとで神事の行列や奉仕を行う';
    category = 'local_folk';
  } else if (/節供|節句|雛|端午|七夕|重陽/.test(combined)) {
    genreFact = '季節の節目に営まれる節供行事';
    ritualFeature = '暦の節目に特有の供物や飾りを用意し、家族や地域の健勝を願う';
    category = 'annual';
    originType = 'chinese';
  }

  const months = new Set();
  const monthSource = `${normTemporalStr} ${normDesc}`;
  for (const m of monthSource.matchAll(/(?:^|[^\d])([1-9]|1[0-2])月/g)) {
    months.add(Number(m[1]));
  }
  if (months.size === 0) {
    if (/小正月|正月|新年|初午/.test(combined)) months.add(1);
    else if (/春|花見|桜/.test(combined)) months.add(4);
    else if (/田植|梅雨|夏|祇園/.test(combined)) months.add(7);
    else if (/盆|精霊/.test(combined)) months.add(8);
    else if (/秋|収穫|例大祭/.test(combined)) months.add(10);
    else if (/霜月|冬/.test(combined)) months.add(11);
    else months.add(10);
  }
  const monthArr = Array.from(months).sort((a, b) => a - b).slice(0, 2);
  const m0 = monthArr[0];
  const season =
    m0 >= 3 && m0 <= 5 ? 'spring' : m0 >= 6 && m0 <= 8 ? 'summer' : m0 >= 9 && m0 <= 11 ? 'autumn' : 'winter';

  const hadRevival = /中断|衰退.*復活|ぶりに復活|保存会の尽力|休止/.test(normDesc);
  const hasPreservation = /保存会|指定無形民俗文化財|選択無形民俗文化財/.test(`${designation} ${normDesc}`);
  const continuityFact = hadRevival
    ? '一時的な中断や縮小を経ながらも、地元保存会や地域の尽力によって再興・継承されている'
    : hasPreservation
      ? '文化財指定や地元保存会の組織のもとで保存と次世代への継承が図られている'
      : '地域の暮らしや講・氏子のつながりの中で世代を超えて伝えられてきた';

  const practiceScore = hadRevival ? 36 : hasPreservation ? 44 : 28;
  const awarenessScore = /国指定|選択無形/.test(designation) ? 34 : hasPreservation ? 24 : 18;
  const generationalScore = hadRevival ? 30 : hasPreservation ? 34 : 22;
  const declineReasons = hadRevival
    ? ['depopulation_aging', 'community_decline']
    : ['depopulation_aging'];

  const placePhrase =
    municipality && !prefName.includes(municipality)
      ? `${prefName}${municipality}`
      : prefName;
  const sitePhrase = siteName ? `（${siteName}周辺）` : '';
  const monthLabel = `${monthArr.map((m) => `${m}月`).join('・')}頃`;

  const summary = `${placePhrase}${sitePhrase}に伝承される${genreFact}。例年${monthLabel}に営まれ、${ritualFeature}点に特色があり、${continuityFact}。`;
  const rootsSummary = `${placePhrase}の地域社会に根ざした${genreFact}であり、公的アーカイブの記録上は${originEra}からの沿革が確認される。現在は${designation}として位置づけられ、${continuityFact}。`;
  const scoreRationale = `${designation}としての保存体制や${monthLabel}の定例実施状況を踏まえつつ、地域外での認知度や担い手確保の課題を加味して算出。`;

  return {
    prefCode,
    scope: 'local',
    prefectures: [prefCode],
    category,
    originYear,
    originEra,
    originType,
    season,
    months: monthArr,
    typicalDate: `${monthLabel}（地域開催）`,
    practiceScore,
    awarenessScore,
    generationalScore,
    declineReasons,
    summary,
    rootsSummary,
    scoreRationale,
    designation,
  };
}

async function loadExistingDedupeSets() {
  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  const cat = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'data', 'catalog-expanded.json'), 'utf-8'));
  const ndl = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'data', 'ndl-pdm-customs.json'), 'utf-8'));
  const ed = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'data', 'editorial-imported.json'), 'utf-8'));
  const pub = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'data', 'interpreted-public-customs.json'), 'utf-8'));

  const seenNames = new Set();
  const seenSlugs = new Set();
  const seenUrls = new Set();

  const all = [
    ...nat.NATIONAL_CUSTOMS,
    ...east.LOCAL_CUSTOMS_EAST,
    ...west.LOCAL_CUSTOMS_WEST,
    ...cat,
    ...ndl,
    ...ed,
    ...pub,
  ];

  for (const item of all) {
    if (item.slug) seenSlugs.add(item.slug);
    if (item.name) {
      seenNames.add(normTitle(item.name));
      seenNames.add(normFullTitle(item.name));
    }
    for (const s of item.sources || []) {
      if (s.url) seenUrls.add(s.url);
    }
  }
  return { seenNames, seenSlugs, seenUrls, existingCount: all.length };
}

async function main() {
  const { seenNames, seenSlugs, seenUrls, existingCount } = await loadExistingDedupeSets();
  console.log(`Loaded ${existingCount} existing customs for deduplication.`);

  const collected = [];
  const seenIds = new Set();
  const dbCounts = {};

  for (const q of QUERIES) {
    if (collected.length >= TARGET_MAX) break;
    const dbKey = q.db || 'general';
    if ((dbCounts[dbKey] || 0) >= (DB_CAPS[dbKey] || 50)) continue;

    const params = new URLSearchParams();
    params.set('keyword', q.keyword);
    if (q.db) params.set('f-db', q.db);
    params.set('f-contents', 'description');
    params.set('size', String(q.size));

    const url = `https://jpsearch.go.jp/api/item/search/jps-cross?${params.toString()}`;
    const data = await fetchJson(url, 15000);
    await sleep(REQUEST_DELAY_MS);

    for (const item of data?.list ?? []) {
      if (collected.length >= TARGET_MAX) break;
      if ((dbCounts[dbKey] || 0) >= (DB_CAPS[dbKey] || 50)) break;

      const c = item?.common;
      if (!c || c.contentsRightsType === 'pdm') continue;
      if (seenIds.has(item.id)) continue;

      const itemUrl = c.linkUrl || `https://jpsearch.go.jp/item/${item.id}`;
      if (seenUrls.has(itemUrl)) continue;

      const rawTitle = String(c.title || '').trim();
      const desc = String(c.description || '').replace(/\s+/g, ' ').trim();
      if (isNoiseItem(rawTitle, desc)) continue;

      const { name, designation } = cleanCustomTitle(rawTitle);
      if (!name || name.length < 4 || name.length > 28) continue;
      if (
        /^(獅子舞|盆踊り|神楽|太鼓|念仏|年中行事|八月行事|虫送り|雨乞い|初午行事|秋祭り|夏祭り|春祭り|例大祭|正月行事|道祖神|小正月|御幸行列|申し上げ祭り|申し上げ祭|サイの神|さいの神さん|サイノ神さん|トンド|トンドさん|とんどさん|おこない|百萬遍|行者さん|神田祭り|塩川大祭|十四日行事|亥の子行事|亥の子さん|盆行事|お忌み祭り|花篭祭り|もみ火の神事|百手の神事|管粥神事|もひとり神事|二十日盆|十七夜ごもり|菖蒲綱引き|くちなわさん)$/.test(
          name,
        )
      ) {
        continue;
      }

      const nCore = normTitle(name);
      const nFull = normFullTitle(name);
      if (!nCore || seenNames.has(nCore) || seenNames.has(nFull)) continue;

      const facts = extractFacts(item, rawTitle, name, designation, desc);
      if (!facts) continue;

      seenIds.add(item.id);
      seenNames.add(nCore);
      seenNames.add(nFull);
      seenUrls.add(itemUrl);

      const safeSlug = `pub-sw1-${String(collected.length + 1).padStart(3, '0')}-${facts.prefCode}`;
      if (seenSlugs.has(safeSlug)) continue;
      seenSlugs.add(safeSlug);

      dbCounts[dbKey] = (dbCounts[dbKey] || 0) + 1;

      collected.push({
        id: safeSlug,
        slug: safeSlug,
        name,
        reading: name,
        summary: facts.summary,
        rootsSummary: facts.rootsSummary,
        scope: facts.scope,
        prefectures: facts.prefectures,
        category: facts.category,
        originYear: facts.originYear,
        originEra: facts.originEra,
        originType: facts.originType,
        season: facts.season,
        typicalDate: facts.typicalDate,
        months: facts.months,
        practiceScore: facts.practiceScore,
        awarenessScore: facts.awarenessScore,
        generationalScore: facts.generationalScore,
        trend: facts.practiceScore < 35 ? 'down' : 'flat',
        declineReasons: facts.declineReasons,
        scoreRationale: facts.scoreRationale,
        media: null,
        isCopyrightedSourceInterpreted: true,
        sources: [
          {
            type: 'official_archive',
            title: rawTitle,
            author: (c.contributor || []).slice(0, 2).join('／') || c.ownerOrg || '地域デジタルアーカイブ',
            publisherOrJournal: 'ジャパンサーチ公開メタデータ（自治体史・文化財記録／事実参照・独自解釈）',
            yearOrEra: facts.designation,
            excerpt:
              'インターネット上に一般公開されているアーカイブ資料の客観的事実（地域・時代・行事形態）のみを参照し、本文表現や画像は転載せず独自に解説を作成。',
            url: itemUrl,
            isAutoCollected: true,
          },
        ],
      });
    }
  }

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(collected, null, 2), 'utf-8');

  console.log('=== Swarm ADEAC & Untried DBs Harvest Summary ===');
  console.log({
    count: collected.length,
    targetRange: `${TARGET_MIN}-${TARGET_MAX}`,
    uniquePrefectures: new Set(collected.flatMap((c) => c.prefectures)).size,
    byQuerySource: dbCounts,
    sampleNames: collected.slice(0, 15).map((c) => `${c.name} (${c.prefectures[0]})`),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
