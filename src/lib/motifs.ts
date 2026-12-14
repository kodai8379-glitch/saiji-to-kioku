export interface MotifDef {
  id: string;
  label: string;
  keywords: RegExp;
  prompt: string;
}

// 共有モチーフ画像（実在行事の具体的な光景ではなく、象徴的な題材のみ）
export const MOTIFS: MotifDef[] = [
  { id: 'fire', label: '火祭り・松明', keywords: /火祭|松明|たいまつ|どんど|左義長|火焚|火渡|火の|送り火|篝火|焚き/, prompt: 'a ceremonial bonfire with tall flames and sparks at a village shrine at night, silhouettes of straw bundles' },
  { id: 'lantern', label: '灯籠・盆', keywords: /灯籠|灯篭|盆|精霊|施餓鬼|流灯|供養|霊/, prompt: 'rows of paper lanterns glowing softly along a quiet river at dusk, offerings of flowers' },
  { id: 'rice-planting', label: '田植え・稲作', keywords: /田植|早苗|さなぶり|田の神|稲|苗|収穫|刈り上げ|穂|初穂|種蒔|田打|農耕/, prompt: 'terraced rice paddies with young green seedlings and a small straw-wrapped offering to the field god' },
  { id: 'snow', label: '雪・冬の行事', keywords: /雪|かまくら|寒|氷|凍/, prompt: 'a snow-covered village with warm glowing windows and straw decorations at the doorway' },
  { id: 'mikoshi', label: '神輿・山車', keywords: /神輿|御輿|山車|屋台|曳山|山鉾|巡行|渡御|練り|だんじり/, prompt: 'a decorated portable shrine and festival float carried in a procession, banners and lanterns, drawn as symbolic silhouettes without faces' },
  { id: 'dango', label: '団子・餅の飾り', keywords: /団子|繭玉|餅|鏡餅|削り|ミズキ|正月飾り|粥|小豆/, prompt: 'a branch decorated with red and white rice dumplings and mochi in a farmhouse, small bowl of red bean porridge' },
  { id: 'kagura', label: '神楽・芸能', keywords: /神楽|田楽|能|舞|踊|囃子|獅子|芸能|音頭|太鼓/, prompt: 'a traditional shrine stage with a lion dance mask, drum and flute, abstract performers shown in silhouette' },
  { id: 'nenbutsu', label: '念仏・講', keywords: /念仏|念佛|講|待|庚申|地蔵|観音|大師|天神|信仰/, prompt: 'villagers gathered in a circle around a small stone Buddhist statue and offerings, seen from far away in silhouette' },
  { id: 'rain', label: '雨乞い・水', keywords: /雨乞|雨|水神|川|井戸|池|水掛|禊|浜降|海/, prompt: 'a dry riverbank and dark rain clouds gathering over a shrine, a ritual rope and a bucket of water as offerings' },
  { id: 'insect', label: '虫送り・予祝', keywords: /虫送|虫除|鳥追|害鳥|予祝|疫神|厄/, prompt: 'a line of small torches through rice fields at twilight to drive away pests, straw figure' },
  { id: 'market', label: '市・縁日', keywords: /市|縁日|商|初荷|買初|歳の市|露店/, prompt: 'a lively traditional festival market street with stalls, paper lanterns and hanging charms, no readable signs' },
  { id: 'wedding', label: '婚礼・人生儀礼', keywords: /婚礼|結納|見合|媒酌|嫁|祝言|誕生|七夜|節句|成人|元服|年祝|寿|還暦|初|産/, prompt: 'a calm indoor ceremonial scene with ceremonial sake cups, folding screen and celebratory knots, no faces' },
  { id: 'funeral', label: '葬送・法要', keywords: /葬|墓|法要|年忌|通夜|入棺|形見|忌|慰霊/, prompt: 'a quiet graveyard path with stone lanterns, incense smoke and chrysanthemum offerings in muted colors' },
  { id: 'new-year', label: '正月', keywords: /正月|年神|門松|しめ飾り|書初|初夢|お年玉|雑煮|おせち|初詣|年始|年越/, prompt: 'a traditional new year entrance with pine and bamboo decoration, a rope ornament and rising sun, auspicious colors' },
  { id: 'harvest-feast', label: '収穫・食', keywords: /郷土料理|行事食|料理|食|煮|漬|酒|味噌/, prompt: 'a table of seasonal ritual foods in lacquer bowls and wooden trays, steam rising, still life' },
  { id: 'mountain', label: '山の神・修験', keywords: /山の神|山伏|修験|山初|山仕舞|入山|登拝|富士|神山/, prompt: 'a sacred mountain in mist with a torii gate and a stone path, ritual rope around a large tree' },
  { id: 'horse', label: '馬・牛・動物', keywords: /馬|牛|鹿|犬|鳥|鶴|亀|動物|相撲/, prompt: 'a decorated horse standing before a shrine gate, ribbons and straw sandals, calm folk-art style' },
  { id: 'moon', label: '月・夜の信仰', keywords: /月|夜|十五夜|二十六夜|三夜/, prompt: 'a large full moon above susuki grass with dumplings and a small offering stand' },
  { id: 'shrine', label: '神社・祭礼（汎用）', keywords: /祭|神事|神社|例祭|奉納|祈願/, prompt: 'a quiet village shrine approach with a torii gate, stone lanterns and festival banners, early morning light' },
  { id: 'temple', label: '寺・法会（汎用）', keywords: /寺|会式|法会|修二会|涅槃|灌仏|報恩/, prompt: 'a temple hall and pagoda with incense smoke and a row of lanterns, quiet atmosphere' },
];

const SEASON_FALLBACK: Record<string, string> = {
  spring: 'shrine',
  summer: 'lantern',
  autumn: 'harvest-feast',
  winter: 'snow',
  all: 'shrine',
};

export function pickMotifId(item: {
  name: string;
  summary?: string;
  season: string;
}): string {
  const text = `${item.name} ${item.summary ?? ''}`;
  // 名称の一致を優先し、本文一致は補助的に使う
  for (const m of MOTIFS) {
    if (m.keywords.test(item.name)) return m.id;
  }
  for (const m of MOTIFS) {
    if (m.keywords.test(text)) return m.id;
  }
  return SEASON_FALLBACK[item.season] ?? 'shrine';
}
