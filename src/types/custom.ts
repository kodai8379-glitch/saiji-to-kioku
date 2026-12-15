export type CustomScope = 'national' | 'regional' | 'local';

export type CustomTier =
  | 'featured'
  | 'catalog'
  | 'ndl_pdm'
  | 'editorial'
  | 'interpreted_public';

export type VerificationStatus =
  | 'featured'
  | 'verified_editorial'
  | 'unverified_editorial'
  | 'stub';

export type CustomCategory =
  | 'annual'
  | 'lifecycle'
  | 'modern_import'
  | 'local_folk'
  | 'faith';

export type OriginType =
  | 'native'
  | 'chinese'
  | 'buddhist'
  | 'western'
  | 'commercial';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';

export type EndangermentLevel =
  | 'thriving'
  | 'stable'
  | 'declining'
  | 'endangered';

export type DeclineReason =
  | 'calendar_shift'
  | 'urbanization_fire_rules'
  | 'depopulation_aging'
  | 'westernization'
  | 'commercial_replacement'
  | 'community_decline'
  | 'disaster_isolation'
  | 'simplification';

export type SourceType =
  | 'classical_book'
  | 'published_book'
  | 'academic_paper'
  | 'official_archive'
  | 'survey_report';

export type EvidenceLevel = 'measured' | 'hybrid' | 'estimated';

export type RegionId =
  | 'hokkaido_tohoku'
  | 'kanto'
  | 'chubu'
  | 'kinki'
  | 'chugoku'
  | 'shikoku'
  | 'kyushu_okinawa';

export interface SourceReference {
  type: SourceType;
  title: string;
  author?: string;
  publisherOrJournal?: string;
  yearOrEra: string;
  excerpt?: string;
  url?: string;
  doi?: string;
  isAutoCollected?: boolean;
}

export interface MediaAsset {
  imageUrl: string;
  caption?: string;
  credit?: string;
  license?: string;
  sourcePageUrl?: string;
  isAiGenerated?: boolean;
}

export interface WikiPageviews {
  year: number;
  totalViews: number;
  monthlyViews: number[];
  peakMonth: number;
  fetchedAt: string;
}

export interface TimelineEntry {
  era: string;
  description: string;
}

export interface ClassicalExcerpt {
  text: string;
  bookTitle: string;
  bookMeta: string;
  frameNum: number;
  frameUrl: string;
}

export interface RealtimePulse {
  updatedAt: string;
  summary: string;
  eventStatus: string;
  searchTrendNote: string;
  source: 'curated' | 'gemini_batch';
  citations?: { title: string; url: string }[];
}

export interface CustomSeed {
  id: string;
  slug: string;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  wikipediaTitle: string;
  ndlQuery: string;
  jstageQuery: string;
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  trend: 'up' | 'flat' | 'down';
  rootsSummary: string;
  timeline: TimelineEntry[];
  bookIds?: string[];
  sources: SourceReference[];
  realtimePulse: RealtimePulse;
  tier?: CustomTier;
  declineReasons?: DeclineReason[];
  howItWasDone?: string;
  scoreRationale?: string;
  months?: number[];
  isImportantIntangibleFolk?: boolean;
}

export interface CatalogHarvestedItem {
  id: string;
  slug: string;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  months: number[];
  wikipediaTitle: string;
  wikipediaUrl?: string;
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  trend: 'up' | 'flat' | 'down';
  isImportantIntangibleFolk: boolean;
  media: MediaAsset | null;
  wikiPageviews: WikiPageviews | null;
  scoreRationale: string;
  declineReasons?: DeclineReason[];
  classicalExcerpt?: ClassicalExcerpt;
  sources: SourceReference[];
}

export interface NdlPdmHarvestedItem {
  id: string;
  slug: string;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  months: number[];
  wikipediaTitle: string;
  wikipediaUrl?: string;
  isUndocumentedOnWiki: boolean;
  ndlFrameUrl: string;
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  trend: 'up' | 'flat' | 'down';
  media: MediaAsset | null;
  wikiPageviews: WikiPageviews | null;
  scoreRationale: string;
  declineReasons?: DeclineReason[];
  classicalExcerpt?: ClassicalExcerpt;
  sources: SourceReference[];
}

export interface EditorialImportedItem {
  id: string;
  slug: string;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  months: number[];
  wikipediaTitle: string;
  wikipediaUrl?: string;
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  trend: 'up' | 'flat' | 'down';
  howItWasDone?: string;
  declineReasons?: DeclineReason[];
  scoreRationale: string;
  media: MediaAsset | null;
  wikiPageviews: WikiPageviews | null;
  sources: SourceReference[];
}

export interface InterpretedPublicItem {
  id: string;
  slug: string;
  name: string;
  reading: string;
  summary: string;
  rootsSummary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  months: number[];
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  trend: 'up' | 'flat' | 'down';
  declineReasons?: DeclineReason[];
  scoreRationale: string;
  isCopyrightedSourceInterpreted: true;
  sources: SourceReference[];
}

export interface CustomMetrics {
  totalScore: number;
  practiceScore: number;
  awarenessScore: number;
  generationalScore: number;
  measuredAwarenessScore: number | null;
  awarenessPracticeGap: number;
  endangerment: EndangermentLevel;
  trend: 'up' | 'flat' | 'down';
  evidenceLevel: EvidenceLevel;
}

export interface CustomItem {
  id: string;
  slug: string;
  tier: CustomTier;
  verificationStatus: VerificationStatus;
  practiceStatusUnknown: boolean;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  originType: OriginType;
  season: Season;
  typicalDate: string;
  months: number[];
  isImportantIntangibleFolk: boolean;
  isUndocumentedOnWiki?: boolean;
  isCopyrightedSourceInterpreted?: boolean;
  ndlFrameUrl?: string;
  classicalExcerpt?: ClassicalExcerpt;
  wikipediaTitle: string;
  ndlQuery: string;
  jstageQuery: string;
  metrics: CustomMetrics;
  rootsSummary: string;
  howItWasDone?: string;
  declineReasons: DeclineReason[];
  scoreRationale: string;
  timeline: TimelineEntry[];
  sources: SourceReference[];
  media: MediaAsset | null;
  wikipediaUrl?: string;
  wikiPageviews: WikiPageviews | null;
  realtimePulse: RealtimePulse;
  folkGlossaryNotes?: FolkGlossaryNote[];
  folkZokushinNotes?: FolkZokushinNote[];
}

export interface FolkZokushinNote {
  id: string;
  headword: string;
  place: string;
  meaning: string;
  categories: string[];
  sourceTitle: string;
  sourceUrl: string;
}

export interface FolkGlossaryNote {
  ti: number;
  headword: string;
  place: string;
  meaning: string;
  categories: string[];
  sourceTitle: string;
  sourceUrl: string;
}

export interface CustomSummary {
  id: string;
  slug: string;
  tier: CustomTier;
  verificationStatus: VerificationStatus;
  practiceStatusUnknown: boolean;
  name: string;
  reading: string;
  summary: string;
  scope: CustomScope;
  prefectures: string[];
  category: CustomCategory;
  originYear: number;
  originEra: string;
  season: Season;
  typicalDate: string;
  months: number[];
  isImportantIntangibleFolk: boolean;
  isUndocumentedOnWiki?: boolean;
  isCopyrightedSourceInterpreted?: boolean;
  declineReasons: DeclineReason[];
  sourceCount: number;
  media: {
    imageUrl: string;
    caption?: string;
    credit?: string;
    isAiGenerated?: boolean;
  } | null;
  metrics: {
    totalScore: number;
    practiceScore: number;
    awarenessScore: number;
    awarenessPracticeGap: number;
    endangerment: EndangermentLevel;
    wikiViews2025: number | null;
  };
}

export interface RekihakuGlossaryStats {
  totalCount: number;
  harvestedAt: string;
  mergedGlossaryCount: number;
  enrichedCustomsCount: number;
  categories: { id: string; name: string; count: number }[];
  prefectures: { code: string; name: string; count: number }[];
}

export interface RekihakuZokushinStats {
  totalCount: number;
  harvestedAt: string;
  mergedZokushinCount: number;
  enrichedCustomsCount: number;
  categories: { id: string; name: string; count: number }[];
  prefectures: { code: string; name: string; count: number }[];
}

export interface EnrichedEntry {
  slug: string;
  wikipediaTitle?: string;
  wikipediaUrl?: string;
  media?: MediaAsset | null;
  wikiPageviews?: WikiPageviews | null;
  jstagePapers?: SourceReference[];
  ndlBooks?: SourceReference[];
  pdmSources?: SourceReference[];
  fetchedAt?: string;
}

export type EnrichedCache = Record<string, EnrichedEntry>;

export interface PrefectureInfo {
  code: string;
  name: string;
  region: RegionId;
  regionName: string;
  gridRow: number;
  gridCol: number;
  regionalDifferences: {
    ozoni: string;
    setsubunBeans: string;
    obonTiming: string;
    localNote: string;
  };
}
