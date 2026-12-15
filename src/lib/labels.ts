import type {
  CustomCategory,
  CustomScope,
  DeclineReason,
  EndangermentLevel,
  EvidenceLevel,
  OriginType,
  Season,
  SourceType,
  VerificationStatus,
} from '@/types/custom';

export const REDLIST_CODE_META: Record<
  EndangermentLevel,
  {
    code: '盛行' | '継続' | '減少' | '希少';
    label: string;
    shortDesc: string;
    badgeClass: string;
    dotColor: string;
  }
> = {
  thriving: {
    code: '盛行',
    label: '隆盛定着（推定・非公式）',
    shortDesc: '認知・実施ともに高く定着・拡大（非公式推定）',
    badgeClass: 'border-[#B53D26]/40 text-[#9B2F1B] bg-[#B53D26]/6',
    dotColor: '#B53D26',
  },
  stable: {
    code: '継続',
    label: '安定継承（推定・非公式）',
    shortDesc: '定番の暮らし・地域行事として継続（非公式推定）',
    badgeClass: 'border-[#275E43]/40 text-[#1F4D36] bg-[#275E43]/6',
    dotColor: '#275E43',
  },
  declining: {
    code: '減少',
    label: '減少傾向（推定・非公式）',
    shortDesc: '記憶は残るが実施が細りつつある（非公式推定）',
    badgeClass: 'border-[#9E6A12]/45 text-[#7D5209] bg-[#9E6A12]/8',
    dotColor: '#9E6A12',
  },
  endangered: {
    code: '希少',
    label: '消滅危惧（推定・非公式）',
    shortDesc: '歴史は深いが急速に失われつつある（非公式推定）',
    badgeClass: 'border-[#3F536E]/45 text-[#2E3E54] bg-[#3F536E]/8',
    dotColor: '#3F536E',
  },
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; shortDesc: string; badgeClass: string }
> = {
  featured: {
    label: '特集',
    shortDesc: '編集部で文献・背景・出典を重点編纂した特集項目',
    badgeClass: 'border-[#B53D26]/45 text-[#9B2F1B] bg-[#B53D26]/10',
  },
  verified_editorial: {
    label: '精査済み',
    shortDesc: '根拠・実測PVまたは個別出典を確認済みの項目',
    badgeClass: 'border-[#275E43]/45 text-[#1F4D36] bg-[#275E43]/10',
  },
  unverified_editorial: {
    label: '未精査',
    shortDesc: '公開資料・目録等から取り込んだ未精査項目（実施状況は不明）',
    badgeClass: 'border-[#9E6A12]/45 text-[#7D5209] bg-[#9E6A12]/10',
  },
  stub: {
    label: 'スタブ',
    shortDesc: '文化財目録・PDM古書索引等からの基礎レコード（実施状況は不明）',
    badgeClass: 'border-[#5A544B]/40 text-[#5A544B] bg-[#EBE4D4]/70',
  },
};

// 後方互換エイリアス
export const ENDANGERMENT_META = REDLIST_CODE_META;

export const DECLINE_REASON_LABELS: Record<DeclineReason, string> = {
  calendar_shift: '新暦移行・旧暦との季節ズレ',
  urbanization_fire_rules: '都市化・防火規制・住宅事情',
  depopulation_aging: '少子高齢化・地域の担い手不足',
  westernization: '洋風化・生活様式の変化',
  commercial_replacement: '現代イベント・商業行事への置換',
  community_decline: '町内会・講など地縁組織の縮小',
  disaster_isolation: '災害・離島など地理的制約',
  simplification: '家庭行事の簡略化・時短志向',
};

export const CATEGORY_LABELS: Record<CustomCategory, string> = {
  annual: '年中行事',
  lifecycle: '人生儀礼',
  modern_import: '近代定着・商業行事',
  local_folk: '郷土民俗・祭り',
  faith: '民間信仰・社寺',
};

export const ORIGIN_LABELS: Record<OriginType, string> = {
  native: '日本固有・農耕/民間伝承',
  chinese: '中国・大陸由来（節句等）',
  buddhist: '仏教由来・神仏習合',
  western: '西洋・近代受容',
  commercial: '商業・近代都市起源',
};

export const SEASON_LABELS: Record<Season, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
  all: '通年・定期',
};

export const SCOPE_LABELS: Record<CustomScope, string> = {
  national: '全国共通',
  regional: '広域・地方',
  local: '地域固有',
};

export const SOURCE_TYPE_META: Record<
  SourceType,
  { label: string; badgeClass: string }
> = {
  classical_book: {
    label: '古書・古典籍',
    badgeClass: 'bg-[#1B3554]/10 text-[#1B3554] border-[#1B3554]/30',
  },
  published_book: {
    label: '市販書籍・事典',
    badgeClass: 'bg-[#6B4C35]/10 text-[#5A3E2A] border-[#6B4C35]/30',
  },
  academic_paper: {
    label: '学術論文',
    badgeClass: 'bg-[#275E43]/10 text-[#1F4D36] border-[#275E43]/30',
  },
  official_archive: {
    label: 'アーカイブ',
    badgeClass: 'bg-[#3F536E]/10 text-[#2E3E54] border-[#3F536E]/30',
  },
  survey_report: {
    label: '統計・定点調査',
    badgeClass: 'bg-[#9E6A12]/10 text-[#7D5209] border-[#9E6A12]/35',
  },
};

export const EVIDENCE_META: Record<
  EvidenceLevel,
  { label: string; tooltip: string; badgeClass: string }
> = {
  measured: {
    label: '実測＋調査',
    tooltip: 'Wikipedia 2025年実測PVと公的記録・定点調査データを統合',
    badgeClass: 'border-[#1B3554]/30 text-[#1B3554] bg-[#1B3554]/6',
  },
  hybrid: {
    label: '実測PV統合',
    tooltip: 'Wikipedia 2025年実測PVと文献ベースの評価を統合',
    badgeClass: 'border-[#275E43]/30 text-[#1F4D36] bg-[#275E43]/6',
  },
  estimated: {
    label: '文献ベース',
    tooltip: '民俗学文献・保存状況に基づく算出',
    badgeClass: 'border-[#5A544B]/30 text-[#5A544B] bg-[#5A544B]/6',
  },
};

export const LUNAR_MONTH_NAMES: Record<number, { kanji: string; wareki: string; season: string }> = {
  1: { kanji: '一月', wareki: '睦月', season: '新春・小正月' },
  2: { kanji: '二月', wareki: '如月', season: '立春・早春' },
  3: { kanji: '三月', wareki: '弥生', season: '上巳・彼岸' },
  4: { kanji: '四月', wareki: '卯月', season: '灌仏・春山' },
  5: { kanji: '五月', wareki: '皐月', season: '端午・田植え' },
  6: { kanji: '六月', wareki: '水無月', season: '夏越・梅雨' },
  7: { kanji: '七月', wareki: '文月', season: '七夕・新盆' },
  8: { kanji: '八月', wareki: '葉月', season: '月遅れ盆' },
  9: { kanji: '九月', wareki: '長月', season: '重陽・名月' },
  10: { kanji: '十月', wareki: '神無月', season: '十三夜・秋祭' },
  11: { kanji: '十一月', wareki: '霜月', season: '亥の子・七五三' },
  12: { kanji: '十二月', wareki: '師走', season: '事八日・年越' },
};
