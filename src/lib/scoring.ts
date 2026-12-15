import type {
  CatalogHarvestedItem,
  ClassicalExcerpt,
  CustomItem,
  CustomSeed,
  EditorialImportedItem,
  EndangermentLevel,
  EnrichedEntry,
  EvidenceLevel,
  InterpretedPublicItem,
  NdlPdmHarvestedItem,
  SourceReference,
  VerificationStatus,
} from '@/types/custom';
import { VERIFIED_BOOKS } from '@/data/reference-books';
import {
  EDITORIAL_DEEPENING,
  buildDefaultScoreRationale,
  inferMonthsFromSeed,
} from '@/data/editorial-deepening';

const clamp = (min: number, max: number, value: number): number =>
  Math.max(min, Math.min(max, value));

export function computeMeasuredAwarenessScore(
  totalViews: number,
  scope: CustomSeed['scope'],
): number {
  if (scope === 'national') {
    const logV = Math.log10(Math.max(totalViews, 100));
    return clamp(0, 100, Math.round(((logV - 2.3) / (6.1 - 2.3)) * 100));
  }
  const logV = Math.log10(Math.max(totalViews, 50));
  return clamp(0, 100, Math.round(((logV - 1.7) / (5.2 - 1.7)) * 100));
}

export function computeCuratedAwarenessScore(
  baseAwareness: number,
  practiceScore: number,
  measuredAwarenessScore: number | null,
): number {
  // 実際に生活で行われている風習ほど「常識飽和」が起き、事典検索数は落ち着くため実施度を下限フロアとする
  const effectiveBase = clamp(0, 100, Math.max(baseAwareness, practiceScore));
  if (measuredAwarenessScore === null) return effectiveBase;

  const saturation = clamp(0, 1, (effectiveBase - 45) / 45);
  const pvDownWeight = 0.55 * (1 - 0.88 * saturation);
  const saturatedBlend = Math.round(
    measuredAwarenessScore * pvDownWeight + effectiveBase * (1 - pvDownWeight),
  );
  // 話題性・メディア露出等で実測PVが基礎値より高い場合は上方反映をそのまま活かす
  const upwardBlend = Math.round(
    measuredAwarenessScore * 0.65 + effectiveBase * 0.35,
  );
  return clamp(0, 100, Math.max(practiceScore, saturatedBlend, upwardBlend));
}

export function classifyEndangerment(
  totalScore: number,
  practiceScore: number,
): EndangermentLevel {
  if (practiceScore < 28) return 'endangered';
  if (totalScore >= 80) return 'thriving';
  if (totalScore >= 60) return 'stable';
  if (totalScore >= 40) return 'declining';
  return 'endangered';
}

function dedupeSources(list: SourceReference[]): SourceReference[] {
  const seen = new Set<string>();
  const out: SourceReference[] = [];
  for (const src of list) {
    const key = src.title.trim();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(src);
    }
  }
  return out;
}

export function buildCustomItem(
  seed: CustomSeed,
  enriched?: EnrichedEntry,
  ndlLabCitations?: SourceReference[],
  classicalExcerpt?: ClassicalExcerpt,
): CustomItem {
  const bookSources: SourceReference[] = (seed.bookIds ?? [])
    .map((id) => VERIFIED_BOOKS[id])
    .filter((b): b is SourceReference => Boolean(b));

  const mergedSources = dedupeSources([
    ...seed.sources,
    ...bookSources,
    ...(ndlLabCitations ?? []),
    ...(enriched?.jstagePapers ?? []),
    ...(enriched?.ndlBooks ?? []),
    ...(enriched?.pdmSources ?? []),
  ]);

  const wikiPV = enriched?.wikiPageviews ?? null;
  const measuredAwarenessScore =
    wikiPV && wikiPV.totalViews > 0
      ? computeMeasuredAwarenessScore(wikiPV.totalViews, seed.scope)
      : null;

  const finalPractice = clamp(0, 100, seed.practiceScore);
  const finalAwareness = computeCuratedAwarenessScore(
    seed.awarenessScore,
    finalPractice,
    measuredAwarenessScore,
  );
  const finalGenerational = clamp(0, 100, seed.generationalScore);
  const totalScore = Math.round(
    finalPractice * 0.45 + finalAwareness * 0.35 + finalGenerational * 0.2,
  );

  const hasSurveyOrOfficial = mergedSources.some(
    (s) => s.type === 'survey_report' || s.type === 'official_archive',
  );
  const evidenceLevel: EvidenceLevel =
    measuredAwarenessScore !== null
      ? hasSurveyOrOfficial
        ? 'measured'
        : 'hybrid'
      : 'estimated';

  const endangerment = classifyEndangerment(totalScore, finalPractice);
  const deep = EDITORIAL_DEEPENING[seed.slug];
  const firstNdlFrame = (ndlLabCitations ?? []).find((s) => s.url?.includes('dl.ndl.go.jp/pid/'))?.url;

  return {
    id: seed.id,
    slug: seed.slug,
    tier: seed.tier ?? 'featured',
    verificationStatus: (seed.tier ?? 'featured') === 'featured' ? 'featured' : 'verified_editorial',
    practiceStatusUnknown: evidenceLevel === 'estimated',
    name: seed.name,
    reading: seed.reading,
    summary: seed.summary,
    scope: seed.scope,
    prefectures: seed.prefectures,
    category: seed.category,
    originYear: seed.originYear,
    originEra: seed.originEra,
    originType: seed.originType,
    season: seed.season,
    typicalDate: seed.typicalDate,
    months: seed.months ?? inferMonthsFromSeed(seed),
    isImportantIntangibleFolk:
      seed.isImportantIntangibleFolk ??
      Boolean(seed.bookIds?.includes('bunka_kunishitei')),
    ndlFrameUrl: classicalExcerpt?.frameUrl ?? firstNdlFrame,
    classicalExcerpt,
    wikipediaTitle: seed.wikipediaTitle,
    ndlQuery: seed.ndlQuery,
    jstageQuery: seed.jstageQuery,
    metrics: {
      totalScore,
      practiceScore: finalPractice,
      awarenessScore: finalAwareness,
      generationalScore: finalGenerational,
      measuredAwarenessScore,
      awarenessPracticeGap: finalAwareness - finalPractice,
      endangerment,
      trend: seed.trend,
      evidenceLevel,
    },
    rootsSummary: seed.rootsSummary,
    howItWasDone: seed.howItWasDone ?? deep?.howItWasDone,
    declineReasons: seed.declineReasons ?? deep?.declineReasons ?? [],
    scoreRationale: seed.scoreRationale ?? buildDefaultScoreRationale(seed),
    timeline: seed.timeline,
    sources: mergedSources,
    media: enriched?.media ?? null,
    wikipediaUrl: enriched?.wikipediaUrl,
    wikiPageviews: wikiPV,
    realtimePulse: seed.realtimePulse,
  };
}

export function buildCatalogCustomItem(raw: CatalogHarvestedItem): CustomItem {
  const wikiPV = raw.wikiPageviews ?? null;
  const measuredAwarenessScore =
    wikiPV && wikiPV.totalViews > 0
      ? computeMeasuredAwarenessScore(wikiPV.totalViews, raw.scope)
      : null;

  const finalPractice = clamp(0, 100, raw.practiceScore);
  const finalAwareness = Math.max(
    finalPractice,
    measuredAwarenessScore ?? raw.awarenessScore,
  );
  const finalGenerational = clamp(0, 100, raw.generationalScore);
  const totalScore = Math.round(
    finalPractice * 0.45 + finalAwareness * 0.35 + finalGenerational * 0.2,
  );
  const endangerment = classifyEndangerment(totalScore, finalPractice);

  return {
    id: raw.id,
    slug: raw.slug,
    tier: 'catalog',
    verificationStatus: 'stub',
    practiceStatusUnknown: true,
    name: raw.name,
    reading: raw.reading,
    summary: raw.summary,
    scope: raw.scope,
    prefectures: raw.prefectures,
    category: raw.category,
    originYear: raw.originYear,
    originEra: raw.originEra,
    originType: raw.originType,
    season: raw.season,
    typicalDate: raw.typicalDate,
    months: raw.months?.length ? raw.months : [10],
    isImportantIntangibleFolk: raw.isImportantIntangibleFolk,
    wikipediaTitle: raw.wikipediaTitle,
    ndlQuery: raw.name,
    jstageQuery: raw.name,
    metrics: {
      totalScore,
      practiceScore: finalPractice,
      awarenessScore: finalAwareness,
      generationalScore: finalGenerational,
      measuredAwarenessScore,
      awarenessPracticeGap: finalAwareness - finalPractice,
      endangerment,
      trend: raw.trend,
      evidenceLevel: measuredAwarenessScore !== null ? 'measured' : 'estimated',
    },
    rootsSummary: `${raw.summary}（${raw.originEra}頃の伝承に基づく地域・民間文化として記録されています。）`,
    declineReasons: raw.declineReasons ?? [],
    scoreRationale: raw.scoreRationale,
    timeline: [
      {
        era: raw.originEra,
        description: `${raw.name}の伝承・祭礼が形成され、地域や生活の中で受け継がれてきた。`,
      },
      {
        era: '現代',
        description: raw.isImportantIntangibleFolk
          ? '国の重要無形民俗文化財として記録・保護されつつ、保存会により継承が続けられている。'
          : '現代の生活変化の中で、一部地域や研究資料を通じて記録が継承されている。',
      },
    ],
    sources: raw.sources,
    media: raw.media,
    wikipediaUrl: raw.wikipediaUrl,
    wikiPageviews: wikiPV,
    realtimePulse: {
      updatedAt: '2026-12-12',
      summary: raw.scoreRationale,
      eventStatus: raw.isImportantIntangibleFolk
        ? '地域の保存会・神社等により例年実施（文化財保護対象）'
        : '各地域・伝承記録における継承状況を監視中',
      searchTrendNote: wikiPV
        ? `2025年 Wikipedia 年間閲覧数：${wikiPV.totalViews.toLocaleString('ja-JP')} PV（ピーク：${wikiPV.peakMonth}月）`
        : '地域資料・民俗目録として記録',
      source: 'curated',
    },
  };
}

export function buildNdlPdmCustomItem(raw: NdlPdmHarvestedItem): CustomItem {
  const wikiPV = raw.wikiPageviews ?? null;
  const measuredAwarenessScore =
    wikiPV && wikiPV.totalViews > 0
      ? computeMeasuredAwarenessScore(wikiPV.totalViews, raw.scope)
      : null;

  const finalPractice = clamp(0, 100, raw.practiceScore);
  const finalAwareness = Math.max(
    finalPractice,
    measuredAwarenessScore ?? raw.awarenessScore,
  );
  const finalGenerational = clamp(0, 100, raw.generationalScore);
  const totalScore = Math.round(
    finalPractice * 0.45 + finalAwareness * 0.35 + finalGenerational * 0.2,
  );
  const endangerment = classifyEndangerment(totalScore, finalPractice);

  return {
    id: raw.id,
    slug: raw.slug,
    tier: 'ndl_pdm',
    verificationStatus: 'stub',
    practiceStatusUnknown: true,
    name: raw.name,
    reading: raw.reading,
    summary: raw.summary,
    scope: raw.scope,
    prefectures: raw.prefectures,
    category: raw.category,
    originYear: raw.originYear,
    originEra: raw.originEra,
    originType: raw.originType,
    season: raw.season,
    typicalDate: raw.typicalDate,
    months: raw.months?.length ? raw.months : [10],
    isImportantIntangibleFolk: false,
    isUndocumentedOnWiki: raw.isUndocumentedOnWiki,
    ndlFrameUrl: raw.ndlFrameUrl,
    classicalExcerpt: raw.classicalExcerpt,
    wikipediaTitle: raw.wikipediaTitle,
    ndlQuery: raw.name,
    jstageQuery: raw.name,
    metrics: {
      totalScore,
      practiceScore: finalPractice,
      awarenessScore: finalAwareness,
      generationalScore: finalGenerational,
      measuredAwarenessScore,
      awarenessPracticeGap: finalAwareness - finalPractice,
      endangerment,
      trend: raw.trend,
      evidenceLevel: measuredAwarenessScore !== null ? 'hybrid' : 'estimated',
    },
    rootsSummary: `${raw.summary} 国立国会図書館デジタルコレクションの保護期間満了資料（パブリックドメイン）から直接目録化された歴史的記録です。`,
    declineReasons: raw.declineReasons ?? ['depopulation_aging', 'simplification'],
    scoreRationale: raw.scoreRationale,
    timeline: [
      {
        era: raw.originEra,
        description: `当時の歳時・民俗書に「${raw.name}」として記録される。`,
      },
      {
        era: '現代',
        description: raw.isUndocumentedOnWiki
          ? '現代のオンライン百科事典（Wikipedia日本語版）には単独項目が見当たらず、文献資料の奥に眠る記憶となっている。'
          : '文献記録に加え、地域や調査記事の中でわずかに言及が残る。',
      },
    ],
    sources: raw.sources,
    media: raw.media,
    wikipediaUrl: raw.wikipediaUrl,
    wikiPageviews: wikiPV,
    realtimePulse: {
      updatedAt: '2026-12-12',
      summary: raw.scoreRationale,
      eventStatus: raw.isUndocumentedOnWiki
        ? '現代の一般行事・Web事典からはほぼ忘却（古書記録のみ確認）'
        : '一部地域・郷土史記録として言及あり',
      searchTrendNote: wikiPV
        ? `2025年 Wikipedia 年間閲覧数：${wikiPV.totalViews.toLocaleString('ja-JP')} PV`
        : 'Wikipedia 日本語版未立項（古書発掘項目）',
      source: 'curated',
    },
  };
}

export function buildEditorialImportedItem(
  raw: EditorialImportedItem,
  extraCitations?: SourceReference[],
  classicalExcerpt?: ClassicalExcerpt,
): CustomItem {
  const wikiPV = raw.wikiPageviews ?? null;
  const measuredAwarenessScore =
    wikiPV && wikiPV.totalViews > 0
      ? computeMeasuredAwarenessScore(wikiPV.totalViews, raw.scope)
      : null;

  const finalPractice = clamp(0, 100, raw.practiceScore);
  const finalAwareness = computeCuratedAwarenessScore(
    raw.awarenessScore,
    finalPractice,
    measuredAwarenessScore,
  );
  const finalGenerational = clamp(0, 100, raw.generationalScore);
  const totalScore = Math.round(
    finalPractice * 0.45 + finalAwareness * 0.35 + finalGenerational * 0.2,
  );
  const endangerment = classifyEndangerment(totalScore, finalPractice);

  const isVerifiedEditorial =
    !raw.scoreRationale.includes('推定') ||
    (wikiPV !== null && wikiPV.totalViews > 0);
  const verificationStatus: VerificationStatus = isVerifiedEditorial
    ? 'verified_editorial'
    : 'unverified_editorial';

  return {
    id: raw.id,
    slug: raw.slug,
    tier: 'editorial',
    verificationStatus,
    practiceStatusUnknown: !isVerifiedEditorial,
    name: raw.name,
    reading: raw.reading,
    summary: raw.summary,
    scope: raw.scope,
    prefectures: raw.prefectures,
    category: raw.category,
    originYear: raw.originYear,
    originEra: raw.originEra,
    originType: raw.originType,
    season: raw.season,
    typicalDate: raw.typicalDate,
    months: raw.months?.length ? raw.months : [10],
    isImportantIntangibleFolk: false,
    ndlFrameUrl: classicalExcerpt?.frameUrl,
    classicalExcerpt,
    wikipediaTitle: raw.wikipediaTitle,
    ndlQuery: raw.name,
    jstageQuery: raw.name,
    metrics: {
      totalScore,
      practiceScore: finalPractice,
      awarenessScore: finalAwareness,
      generationalScore: finalGenerational,
      measuredAwarenessScore,
      awarenessPracticeGap: finalAwareness - finalPractice,
      endangerment,
      trend: raw.trend,
      evidenceLevel: measuredAwarenessScore !== null ? 'hybrid' : 'estimated',
    },
    rootsSummary: raw.summary,
    howItWasDone: raw.howItWasDone,
    declineReasons: raw.declineReasons ?? [],
    scoreRationale: raw.scoreRationale,
    timeline: [
      {
        era: raw.originEra,
        description: `${raw.name}が地域・暮らしの行事として定着し、民俗事典等に記録される。`,
      },
      {
        era: '現代',
        description: raw.scoreRationale,
      },
    ],
    sources: dedupeSources([...raw.sources, ...(extraCitations ?? [])]),
    media: raw.media,
    wikipediaUrl: raw.wikipediaUrl,
    wikiPageviews: wikiPV,
    realtimePulse: {
      updatedAt: '2026-12-12',
      summary: raw.scoreRationale,
      eventStatus: '編集部調査・市販民俗事典等に基づく収録データ',
      searchTrendNote: wikiPV
        ? `2025年 Wikipedia 年間閲覧数：${wikiPV.totalViews.toLocaleString('ja-JP')} PV（ピーク：${wikiPV.peakMonth}月）`
        : '地域・書籍文献記録',
      source: 'curated',
    },
  };
}

export function buildInterpretedPublicItem(raw: InterpretedPublicItem): CustomItem {
  const finalPractice = clamp(0, 100, raw.practiceScore);
  const finalAwareness = Math.max(
    finalPractice,
    clamp(0, 100, raw.awarenessScore),
  );
  const finalGenerational = clamp(0, 100, raw.generationalScore);
  const totalScore = Math.round(
    finalPractice * 0.45 + finalAwareness * 0.35 + finalGenerational * 0.2,
  );
  const endangerment = classifyEndangerment(totalScore, finalPractice);

  return {
    id: raw.id,
    slug: raw.slug,
    tier: 'interpreted_public',
    verificationStatus: 'stub',
    practiceStatusUnknown: true,
    name: raw.name,
    reading: raw.reading,
    summary: raw.summary,
    scope: raw.scope,
    prefectures: raw.prefectures,
    category: raw.category,
    originYear: raw.originYear,
    originEra: raw.originEra,
    originType: raw.originType,
    season: raw.season,
    typicalDate: raw.typicalDate,
    months: raw.months?.length ? raw.months : [10],
    isImportantIntangibleFolk: false,
    isCopyrightedSourceInterpreted: true,
    wikipediaTitle: '',
    ndlQuery: raw.name,
    jstageQuery: raw.name,
    metrics: {
      totalScore,
      practiceScore: finalPractice,
      awarenessScore: finalAwareness,
      generationalScore: finalGenerational,
      measuredAwarenessScore: null,
      awarenessPracticeGap: finalAwareness - finalPractice,
      endangerment,
      trend: raw.trend,
      evidenceLevel: 'estimated',
    },
    rootsSummary: raw.rootsSummary,
    declineReasons: raw.declineReasons ?? [],
    scoreRationale: raw.scoreRationale,
    timeline: [
      {
        era: raw.originEra,
        description: `${raw.name}の伝承・行事形態が地域の暮らしの中で形成され、自治体史や文化財記録に留められる。`,
      },
      {
        era: '現代',
        description: raw.scoreRationale,
      },
    ],
    sources: raw.sources,
    media: null,
    wikiPageviews: null,
    realtimePulse: {
      updatedAt: '2026-12-12',
      summary: raw.scoreRationale,
      eventStatus: '自治体史・地域文化財アーカイブの公開記録に基づく独自解釈データ',
      searchTrendNote: 'ジャパンサーチ公開メタデータ参照（本文・画像転載なし）',
      source: 'curated',
    },
  };
}
