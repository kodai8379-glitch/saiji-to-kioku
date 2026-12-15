import type {
  CatalogHarvestedItem,
  ClassicalExcerpt,
  CustomItem,
  CustomSeed,
  CustomSummary,
  EditorialImportedItem,
  EnrichedCache,
  FolkGlossaryNote,
  FolkZokushinNote,
  InterpretedPublicItem,
  NdlPdmHarvestedItem,
  PrefectureInfo,
  RekihakuGlossaryStats,
  RekihakuZokushinStats,
  SourceReference,
} from '@/types/custom';
import {
  buildCatalogCustomItem,
  buildCustomItem,
  buildEditorialImportedItem,
  buildInterpretedPublicItem,
  buildNdlPdmCustomItem,
} from '@/lib/scoring';
import { NATIONAL_CUSTOMS } from '@/data/customs-national';
import { LOCAL_CUSTOMS_EAST } from '@/data/customs-local-east';
import { LOCAL_CUSTOMS_WEST } from '@/data/customs-local-west';
import { PREFECTURES, getPrefectureByCode } from '@/data/prefectures';
import enrichedRaw from '@/data/enriched-cache.json';
import catalogRaw from '@/data/catalog-expanded.json';
import ndlPdmRaw from '@/data/ndl-pdm-customs.json';
import ndlLabCitationsRaw from '@/data/ndl-lab-citations.json';
import ndlLabExcerptsRaw from '@/data/ndl-lab-excerpts.json';
import editorialImportedRaw from '@/data/editorial-imported.json';
import generatedImagesRaw from '@/data/generated-images.json';
import { pickMotifId } from '@/lib/motifs';
import interpretedPublicRaw from '@/data/interpreted-public-customs.json';
import folkGlossaryEnrichmentRaw from '@/data/folk-glossary-enrichment.json';
import folkZokushinEnrichmentRaw from '@/data/folk-zokushin-enrichment.json';
import rekihakuGlossaryStatsRaw from '@/data/rekihaku-glossary-stats.json';
import rekihakuZokushinStatsRaw from '@/data/rekihaku-zokushin-stats.json';
import editorialMergeMapRaw from '@/data/editorial-merge-map.json';

/** editorial slug -> featured slug (同一行事の表記ゆれ重複。editorial側を特集側へマージ) */
export const EDITORIAL_MERGE_MAP = editorialMergeMapRaw as Record<string, string>;

const FOLK_GLOSSARY_ENRICHMENT = folkGlossaryEnrichmentRaw as unknown as Record<
  string,
  FolkGlossaryNote[]
>;
const FOLK_ZOKUSHIN_ENRICHMENT = folkZokushinEnrichmentRaw as unknown as Record<
  string,
  FolkZokushinNote[]
>;
export const REKIHAKU_GLOSSARY_STATS =
  rekihakuGlossaryStatsRaw as unknown as RekihakuGlossaryStats;
export const REKIHAKU_ZOKUSHIN_STATS =
  rekihakuZokushinStatsRaw as unknown as RekihakuZokushinStats;

const ENRICHED_CACHE = enrichedRaw as unknown as EnrichedCache;
const CATALOG_HARVESTED = catalogRaw as unknown as CatalogHarvestedItem[];
const NDL_PDM_HARVESTED = ndlPdmRaw as unknown as NdlPdmHarvestedItem[];
const NDL_LAB_CITATIONS = ndlLabCitationsRaw as unknown as Record<string, SourceReference[]>;
const NDL_LAB_EXCERPTS = ndlLabExcerptsRaw as unknown as Record<string, ClassicalExcerpt>;
const EDITORIAL_IMPORTED = editorialImportedRaw as unknown as EditorialImportedItem[];
const INTERPRETED_PUBLIC = interpretedPublicRaw as unknown as InterpretedPublicItem[];

export const ALL_SEEDS: CustomSeed[] = [
  ...NATIONAL_CUSTOMS,
  ...LOCAL_CUSTOMS_EAST,
  ...LOCAL_CUSTOMS_WEST,
];

const FEATURED_BASE: CustomItem[] = ALL_SEEDS.map((seed) =>
  buildCustomItem(
    seed,
    ENRICHED_CACHE[seed.slug],
    NDL_LAB_CITATIONS[seed.slug],
    NDL_LAB_EXCERPTS[seed.slug],
  ),
);

const normCoreName = (s: string): string =>
  s
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/[・\s　の之]/g, '')
    .replace(/祭り$/, '祭')
    .replace(/まつり$/, '祭')
    .trim();

const IMPORTANT_FOLK_NAMES = new Set(
  CATALOG_HARVESTED.filter((c) => c.isImportantIntangibleFolk).map((c) =>
    normCoreName(c.name),
  ),
);

const NDL_PDM_BY_CORE_NAME = new Map(
  NDL_PDM_HARVESTED.map((p) => [normCoreName(p.name), p]),
);

const MERGED_DUPS_BY_FEATURED = new Map<string, EditorialImportedItem[]>();
for (const [eSlug, fSlug] of Object.entries(EDITORIAL_MERGE_MAP)) {
  const raw = EDITORIAL_IMPORTED.find((e) => e.slug === eSlug);
  if (!raw) continue;
  const list = MERGED_DUPS_BY_FEATURED.get(fSlug) ?? [];
  list.push(raw);
  MERGED_DUPS_BY_FEATURED.set(fSlug, list);
}

function mergeEditorialDuplicates(item: CustomItem): CustomItem {
  const dups = MERGED_DUPS_BY_FEATURED.get(item.slug);
  if (!dups || dups.length === 0) return item;
  const sources = [...item.sources];
  const urls = new Set(sources.map((s) => s.url).filter(Boolean));
  const titles = new Set(sources.map((s) => s.title));
  const addSrc = (s: SourceReference) => {
    if ((s.url && urls.has(s.url)) || titles.has(s.title)) return;
    sources.push(s);
    if (s.url) urls.add(s.url);
    titles.add(s.title);
  };
  const prefs = new Set(item.prefectures);
  let howItWasDone = item.howItWasDone;
  let rootsSummary = item.rootsSummary;
  let important = item.isImportantIntangibleFolk;
  for (const d of dups) {
    d.sources.forEach(addSrc);
    (NDL_LAB_CITATIONS[d.slug] ?? []).forEach(addSrc);
    if (item.scope !== 'national') d.prefectures.forEach((p) => prefs.add(p));
    if (!howItWasDone && d.howItWasDone) howItWasDone = d.howItWasDone;
    if (d.summary && !rootsSummary.includes(d.summary)) {
      rootsSummary = `${rootsSummary} ${d.summary}`;
    }
    if (IMPORTANT_FOLK_NAMES.has(normCoreName(d.name))) important = true;
  }
  return {
    ...item,
    sources,
    prefectures: [...prefs],
    howItWasDone,
    rootsSummary,
    isImportantIntangibleFolk: important,
  };
}

const FEATURED_ITEMS: CustomItem[] = FEATURED_BASE.map(mergeEditorialDuplicates);

const SEEN_SLUGS = new Set(FEATURED_ITEMS.map((i) => i.slug));
const SEEN_CORE_NAMES = new Set(FEATURED_ITEMS.map((i) => normCoreName(i.name)));

const EDITORIAL_ITEMS: CustomItem[] = EDITORIAL_IMPORTED.filter((i) => {
  if (EDITORIAL_MERGE_MAP[i.slug]) return false;
  if (SEEN_SLUGS.has(i.slug)) return false;
  SEEN_SLUGS.add(i.slug);
  SEEN_CORE_NAMES.add(normCoreName(i.name));
  return true;
}).map((raw) => {
  const excerpt = NDL_PDM_BY_CORE_NAME.get(normCoreName(raw.name))?.classicalExcerpt;
  const item = buildEditorialImportedItem(
    raw,
    NDL_LAB_CITATIONS[raw.slug],
    excerpt,
  );
  if (IMPORTANT_FOLK_NAMES.has(normCoreName(item.name))) {
    item.isImportantIntangibleFolk = true;
  }
  return item;
});

const CATALOG_ITEMS: CustomItem[] = CATALOG_HARVESTED.filter((i) => {
  if (SEEN_SLUGS.has(i.slug)) return false;
  if (SEEN_CORE_NAMES.has(normCoreName(i.name))) return false;
  SEEN_SLUGS.add(i.slug);
  return true;
}).map(buildCatalogCustomItem);

const NDL_PDM_ITEMS: CustomItem[] = NDL_PDM_HARVESTED.filter((i) => {
  if (SEEN_SLUGS.has(i.slug)) return false;
  if (SEEN_CORE_NAMES.has(normCoreName(i.name))) return false;
  SEEN_SLUGS.add(i.slug);
  return true;
}).map(buildNdlPdmCustomItem);

const INTERPRETED_PUBLIC_ITEMS: CustomItem[] = INTERPRETED_PUBLIC.filter((i) => {
  if (SEEN_SLUGS.has(i.slug)) return false;
  if (SEEN_CORE_NAMES.has(normCoreName(i.name))) return false;
  SEEN_SLUGS.add(i.slug);
  return true;
}).map(buildInterpretedPublicItem);

const GENERATED_IMAGES = generatedImagesRaw as unknown as {
  individual: Record<string, string>;
  motifs: Record<string, string>;
};

const AI_IMAGE_CAPTION = 'AI生成イメージ（実際の写真ではありません）';

function applyGeneratedImage(item: CustomItem): CustomItem {
  if (item.media?.imageUrl) return item;
  const url =
    GENERATED_IMAGES.individual[item.slug] ??
    GENERATED_IMAGES.motifs[pickMotifId(item)];
  if (!url) return item;
  return {
    ...item,
    media: {
      imageUrl: url,
      caption: AI_IMAGE_CAPTION,
      credit: 'AI生成イメージ',
      license: 'AI生成（イメージ図）',
      isAiGenerated: true,
    },
  };
}

function collectNotes<T extends { ti?: number; id?: string }>(
  map: Record<string, T[]>,
  slug: string,
): T[] | undefined {
  const slugs = [
    slug,
    ...(MERGED_DUPS_BY_FEATURED.get(slug) ?? []).map((d) => d.slug),
  ];
  const out: T[] = [];
  const seen = new Set<string>();
  for (const s of slugs) {
    for (const n of map[s] ?? []) {
      const key = String(n.ti ?? n.id);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(n);
    }
  }
  return out.length > 0 ? out.slice(0, 8) : undefined;
}

function applyEnrichmentAndImage(item: CustomItem): CustomItem {
  const extraCitations =
    item.tier !== 'featured' && item.tier !== 'editorial'
      ? NDL_LAB_CITATIONS[item.slug]
      : undefined;
  const folkNotes = collectNotes(FOLK_GLOSSARY_ENRICHMENT, item.slug);
  const zokushinNotes = collectNotes(FOLK_ZOKUSHIN_ENRICHMENT, item.slug);
  let updated = item;

  if (extraCitations && extraCitations.length > 0) {
    const existingUrls = new Set(updated.sources.map((s) => s.url).filter(Boolean));
    const existingTitles = new Set(updated.sources.map((s) => s.title));
    const toAdd = extraCitations.filter(
      (c) => (!c.url || !existingUrls.has(c.url)) && !existingTitles.has(c.title),
    );
    if (toAdd.length > 0) {
      updated = { ...updated, sources: [...updated.sources, ...toAdd] };
    }
  }

  if (folkNotes && folkNotes.length > 0) {
    updated = { ...updated, folkGlossaryNotes: folkNotes };
  }
  
  if (zokushinNotes && zokushinNotes.length > 0) {
    updated = { ...updated, folkZokushinNotes: zokushinNotes };
  }

  return applyGeneratedImage(updated);
}

export const ALL_CUSTOMS: CustomItem[] = [
  ...FEATURED_ITEMS,
  ...EDITORIAL_ITEMS,
  ...CATALOG_ITEMS,
  ...NDL_PDM_ITEMS,
  ...INTERPRETED_PUBLIC_ITEMS,
].map(applyEnrichmentAndImage);

export function isIndexableCustom(item: CustomItem): boolean {
  return (
    item.verificationStatus === 'featured' ||
    item.verificationStatus === 'verified_editorial'
  );
}

export function toCustomSummary(item: CustomItem): CustomSummary {
  const truncatedSummary =
    item.summary.length > 110 ? `${item.summary.slice(0, 108)}…` : item.summary;
  return {
    id: item.id,
    slug: item.slug,
    tier: item.tier,
    verificationStatus: item.verificationStatus,
    practiceStatusUnknown: item.practiceStatusUnknown,
    name: item.name,
    reading: item.reading,
    summary: truncatedSummary,
    scope: item.scope,
    prefectures: item.prefectures,
    category: item.category,
    originYear: item.originYear,
    originEra: item.originEra,
    season: item.season,
    typicalDate: item.typicalDate,
    months: item.months,
    isImportantIntangibleFolk: item.isImportantIntangibleFolk,
    isUndocumentedOnWiki: item.isUndocumentedOnWiki,
    isCopyrightedSourceInterpreted: item.isCopyrightedSourceInterpreted,
    declineReasons: item.declineReasons,
    sourceCount: item.sources.length,
    media: item.media
      ? {
          imageUrl: item.media.imageUrl,
          caption: item.media.caption,
          credit: item.media.credit,
          isAiGenerated: item.media.isAiGenerated,
        }
      : null,
    metrics: {
      totalScore: item.metrics.totalScore,
      practiceScore: item.metrics.practiceScore,
      awarenessScore: item.metrics.awarenessScore,
      awarenessPracticeGap: item.metrics.awarenessPracticeGap,
      endangerment: item.metrics.endangerment,
      wikiViews2025: item.wikiPageviews?.totalViews ?? null,
    },
  };
}

export function getPrefectureCustomCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of PREFECTURES) {
    counts[p.code] = 0;
  }
  for (const item of ALL_CUSTOMS) {
    if (item.scope === 'national') continue;
    for (const code of item.prefectures) {
      if (counts[code] !== undefined) {
        counts[code] += 1;
      }
    }
  }
  return counts;
}

const CUSTOM_BY_SLUG = new Map<string, CustomItem>(
  ALL_CUSTOMS.map((item) => [item.slug, item]),
);

export function getCustomBySlug(slug: string): CustomItem | undefined {
  return CUSTOM_BY_SLUG.get(slug);
}

export function getLocalCustomsForPrefecture(code: string): CustomItem[] {
  return ALL_CUSTOMS.filter(
    (c) => c.scope !== 'national' && c.prefectures.includes(code),
  ).sort((a, b) => {
    const rank = (t: CustomItem['tier']) =>
      t === 'featured'
        ? 0
        : t === 'editorial'
          ? 1
          : t === 'interpreted_public'
            ? 2
            : t === 'catalog'
              ? 3
              : 4;
    if (a.tier !== b.tier) return rank(a.tier) - rank(b.tier);
    return a.metrics.totalScore - b.metrics.totalScore;
  });
}

export function getAllCustomsForPrefecture(code: string): {
  local: CustomItem[];
  national: CustomItem[];
} {
  const local = getLocalCustomsForPrefecture(code);
  const national = ALL_CUSTOMS.filter((c) => c.scope === 'national');
  return { local, national };
}

export function getCustomsByMonth(month: number): CustomItem[] {
  return ALL_CUSTOMS.filter((c) => c.months.includes(month)).sort((a, b) => {
    if (a.tier !== b.tier) return a.tier === 'featured' ? -1 : 1;
    return a.metrics.totalScore - b.metrics.totalScore;
  });
}

export interface ArchiveStats {
  totalCustoms: number;
  featuredCount: number;
  editorialImportedCount: number;
  catalogCount: number;
  ndlPdmCount: number;
  interpretedPublicCount: number;
  undocumentedOnWikiCount: number;
  withClassicalBodyCount: number;
  nationalCount: number;
  localCount: number;
  endangeredCount: number;
  decliningCount: number;
  importantFolkCount: number;
  totalSourcesCount: number;
  measuredPvCount: number;
  withPhotoCount: number;
  jstagePapersCount: number;
  ndlBooksCount: number;
  coveredPrefecturesCount: number;
}

export function getArchiveStats(): ArchiveStats {
  let featuredCount = 0;
  let editorialImportedCount = 0;
  let catalogCount = 0;
  let ndlPdmCount = 0;
  let interpretedPublicCount = 0;
  let undocumentedOnWikiCount = 0;
  let withClassicalBodyCount = 0;
  let nationalCount = 0;
  let localCount = 0;
  let endangeredCount = 0;
  let decliningCount = 0;
  let importantFolkCount = 0;
  let totalSourcesCount = 0;
  let measuredPvCount = 0;
  let withPhotoCount = 0;
  let jstagePapersCount = 0;
  let ndlBooksCount = 0;
  const coveredPrefs = new Set<string>();

  for (const c of ALL_CUSTOMS) {
    if (c.tier === 'featured') featuredCount++;
    else if (c.tier === 'editorial') editorialImportedCount++;
    else if (c.tier === 'ndl_pdm') ndlPdmCount++;
    else if (c.tier === 'interpreted_public') interpretedPublicCount++;
    else catalogCount++;

    if (c.isUndocumentedOnWiki) undocumentedOnWikiCount++;
    if (c.classicalExcerpt) withClassicalBodyCount++;
    if (c.scope === 'national') nationalCount++;
    else localCount++;

    if (c.metrics.endangerment === 'endangered') endangeredCount++;
    if (c.metrics.endangerment === 'declining') decliningCount++;
    if (c.isImportantIntangibleFolk) importantFolkCount++;

    totalSourcesCount += c.sources.length;
    if (c.wikiPageviews && c.wikiPageviews.totalViews > 0) measuredPvCount++;
    if (c.media?.imageUrl) withPhotoCount++;

    for (const s of c.sources) {
      if (s.isAutoCollected && s.type === 'academic_paper') jstagePapersCount++;
      if (
        s.isAutoCollected &&
        (s.type === 'published_book' || s.type === 'classical_book')
      ) {
        ndlBooksCount++;
      }
    }

    if (c.scope !== 'national') {
      for (const p of c.prefectures) coveredPrefs.add(p);
    }
  }

  return {
    totalCustoms: ALL_CUSTOMS.length,
    featuredCount,
    editorialImportedCount,
    catalogCount,
    ndlPdmCount,
    interpretedPublicCount,
    undocumentedOnWikiCount,
    withClassicalBodyCount,
    nationalCount,
    localCount,
    endangeredCount,
    decliningCount,
    importantFolkCount,
    totalSourcesCount,
    measuredPvCount,
    withPhotoCount,
    jstagePapersCount,
    ndlBooksCount,
    coveredPrefecturesCount: coveredPrefs.size,
  };
}

export interface ContrastStory {
  id: string;
  tag: string;
  title: string;
  description: string;
  leftCustom: CustomItem;
  rightCustom: CustomItem;
}

export function getContrastStories(): ContrastStory[] {
  const halloween = getCustomBySlug('halloween-jp') ?? ALL_CUSTOMS[0];
  const inoko = getCustomBySlug('inoko') ?? ALL_CUSTOMS[1];
  const ehomaki = getCustomBySlug('ehomaki') ?? ALL_CUSTOMS[0];
  const choyo = getCustomBySlug('choyo-no-sekku') ?? ALL_CUSTOMS[1];
  const shichigosan = getCustomBySlug('shichigosan') ?? ALL_CUSTOMS[0];
  const kotoyoka = getCustomBySlug('kotoyoka') ?? ALL_CUSTOMS[1];

  return [
    {
      id: 'autumn-contrast',
      tag: '対比 〇一',
      title: '千年の「亥の子」と、現代の「ハロウィン」',
      description:
        '『延喜式』『枕草子』に記された秋の亥の子は暮らしから退き、2010年代定着のハロウィンが秋の主役となりました。',
      leftCustom: halloween,
      rightCustom: inoko,
    },
    {
      id: 'sekku-vs-commercial',
      tag: '対比 〇二',
      title: '定着した「恵方巻」と、薄れる「重陽の節句」',
      description:
        '商業的工夫で全国行事化した恵方巻に対し、五節句の締めくくり・重陽は新暦との季節ズレも重なり実施が減少しています。',
      leftCustom: ehomaki,
      rightCustom: choyo,
    },
    {
      id: 'memory-gap',
      tag: '対比 〇三',
      title: '写真館と残る「七五三」と、消えた「事八日」',
      description:
        '通過儀礼として定着する七五三と対照的に、目籠を軒に掲げて厄を払った事八日は現代の住宅街から姿を消しました。',
      leftCustom: shichigosan,
      rightCustom: kotoyoka,
    },
  ];
}

export function getAllCollectedSourcesByType(): Record<
  SourceReference['type'],
  number
> {
  const counts: Record<SourceReference['type'], number> = {
    classical_book: 0,
    published_book: 0,
    academic_paper: 0,
    official_archive: 0,
    survey_report: 0,
  };
  for (const c of ALL_CUSTOMS) {
    for (const s of c.sources) {
      counts[s.type] = (counts[s.type] ?? 0) + 1;
    }
  }
  return counts;
}

export { PREFECTURES, getPrefectureByCode };
