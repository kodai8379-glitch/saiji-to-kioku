import type {
  CustomCategory,
  CustomScope,
  CustomSummary,
  CustomTier,
  DeclineReason,
  EndangermentLevel,
  Season,
  VerificationStatus,
} from '@/types/custom';

const TIERS: CustomTier[] = [
  'featured',
  'editorial',
  'catalog',
  'ndl_pdm',
  'interpreted_public',
];
const VERIF: VerificationStatus[] = [
  'featured',
  'verified_editorial',
  'unverified_editorial',
  'stub',
];
const SCOPES: CustomScope[] = ['national', 'regional', 'local'];
const CATS: CustomCategory[] = [
  'annual',
  'lifecycle',
  'modern_import',
  'local_folk',
  'faith',
];
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter', 'all'];
const ENDANGER: EndangermentLevel[] = [
  'thriving',
  'stable',
  'declining',
  'endangered',
];
const DECLINES: DeclineReason[] = [
  'calendar_shift',
  'urbanization_fire_rules',
  'depopulation_aging',
  'westernization',
  'commercial_replacement',
  'community_decline',
  'disaster_isolation',
  'simplification',
];

// Compact tuple row:
// [0:slug, 1:tierIdx, 2:verifIdx, 3:flags(bitmask), 4:name, 5:reading(or "" if == name),
//  6:shortSummary, 7:scopeIdx, 8:prefIdxList(or codes), 9:catIdx, 10:originYear,
//  11:eraIdx, 12:seasonIdx, 13:typicalDate, 14:declineMask, 15:sourceCount,
//  16:imgIdx(-1 if null), 17:totalScore, 18:practiceScore, 19:awarenessScore,
//  20:gap, 21:endangerIdx, 22:pv(0 if null), 23:monthsMask]
export type CompactCustomRow = [
  string,
  number,
  number,
  number,
  string,
  string,
  string,
  number,
  string[],
  number,
  number,
  number,
  number,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface CompactCustomsIndexPayload {
  v: 2;
  eras: string[];
  imgs: string[];
  rows: CompactCustomRow[];
}

export function encodeCustomsIndex(items: CustomSummary[]): CompactCustomsIndexPayload {
  const eras: string[] = [];
  const eraMap = new Map<string, number>();
  const imgs: string[] = [];
  const imgMap = new Map<string, number>();

  const getEraIdx = (era: string): number => {
    let idx = eraMap.get(era);
    if (idx === undefined) {
      idx = eras.length;
      eras.push(era);
      eraMap.set(era, idx);
    }
    return idx;
  };

  const getImgIdx = (url: string | undefined): number => {
    if (!url) return -1;
    let idx = imgMap.get(url);
    if (idx === undefined) {
      idx = imgs.length;
      imgs.push(url);
      imgMap.set(url, idx);
    }
    return idx;
  };

  const rows: CompactCustomRow[] = items.map((item) => {
    const flags =
      (item.practiceStatusUnknown ? 1 : 0) |
      (item.isImportantIntangibleFolk ? 2 : 0) |
      (item.isUndocumentedOnWiki ? 4 : 0) |
      (item.isCopyrightedSourceInterpreted ? 8 : 0) |
      (item.media?.isAiGenerated ? 16 : 0);

    let declineMask = 0;
    for (const d of item.declineReasons) {
      const bit = DECLINES.indexOf(d);
      if (bit >= 0) declineMask |= 1 << bit;
    }

    let monthsMask = 0;
    for (const m of item.months) {
      if (m >= 1 && m <= 12) monthsMask |= 1 << (m - 1);
    }

    const shortSummary =
      item.summary.length > 56 ? `${item.summary.slice(0, 54)}…` : item.summary;

    return [
      item.slug,
      Math.max(0, TIERS.indexOf(item.tier)),
      Math.max(0, VERIF.indexOf(item.verificationStatus)),
      flags,
      item.name,
      item.reading === item.name ? '' : item.reading,
      shortSummary,
      Math.max(0, SCOPES.indexOf(item.scope)),
      item.prefectures,
      Math.max(0, CATS.indexOf(item.category)),
      item.originYear,
      getEraIdx(item.originEra),
      Math.max(0, SEASONS.indexOf(item.season)),
      item.typicalDate,
      declineMask,
      item.sourceCount,
      getImgIdx(item.media?.imageUrl),
      item.metrics.totalScore,
      item.metrics.practiceScore,
      item.metrics.awarenessScore,
      item.metrics.awarenessPracticeGap,
      Math.max(0, ENDANGER.indexOf(item.metrics.endangerment)),
      item.metrics.wikiViews2025 ?? 0,
      monthsMask,
    ];
  });

  return { v: 2, eras, imgs, rows };
}

export function decodeCustomsIndex(
  payload: CompactCustomsIndexPayload | CustomSummary[],
): CustomSummary[] {
  if (Array.isArray(payload)) return payload;
  const { eras, imgs, rows } = payload;
  return rows.map((r) => {
    const flags = r[3];
    const declineMask = r[14];
    const declineReasons: DeclineReason[] = [];
    for (let i = 0; i < DECLINES.length; i++) {
      if (declineMask & (1 << i)) declineReasons.push(DECLINES[i]);
    }
    const monthsMask = r[23] ?? 0;
    const months: number[] = [];
    for (let m = 1; m <= 12; m++) {
      if (monthsMask & (1 << (m - 1))) months.push(m);
    }
    const imgUrl = r[16] >= 0 ? imgs[r[16]] : undefined;
    return {
      id: r[0],
      slug: r[0],
      tier: TIERS[r[1]] ?? 'catalog',
      verificationStatus: VERIF[r[2]] ?? 'stub',
      practiceStatusUnknown: Boolean(flags & 1),
      name: r[4],
      reading: r[5] || r[4],
      summary: r[6],
      scope: SCOPES[r[7]] ?? 'local',
      prefectures: r[8],
      category: CATS[r[9]] ?? 'local_folk',
      originYear: r[10],
      originEra: eras[r[11]] ?? '',
      season: SEASONS[r[12]] ?? 'all',
      typicalDate: r[13],
      months,
      isImportantIntangibleFolk: Boolean(flags & 2),
      isUndocumentedOnWiki: Boolean(flags & 4),
      isCopyrightedSourceInterpreted: Boolean(flags & 8),
      declineReasons,
      sourceCount: r[15],
      media: imgUrl
        ? {
            imageUrl: imgUrl,
            isAiGenerated: Boolean(flags & 16),
          }
        : null,
      metrics: {
        totalScore: r[17],
        practiceScore: r[18],
        awarenessScore: r[19],
        awarenessPracticeGap: r[20],
        endangerment: ENDANGER[r[21]] ?? 'declining',
        wikiViews2025: r[22] > 0 ? r[22] : null,
      },
    };
  });
}
