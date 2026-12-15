'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import type {
  CustomCategory,
  CustomSummary,
  CustomTier,
  EndangermentLevel,
  RekihakuGlossaryStats,
  Season,
} from '@/types/custom';
import type { ArchiveStats, ContrastStory } from '@/data';
import { PREFECTURES, getPrefectureByCode } from '@/data/prefectures';
import {
  CATEGORY_LABELS,
  DECLINE_REASON_LABELS,
  REDLIST_CODE_META,
  SCOPE_LABELS,
  SEASON_LABELS,
} from '@/lib/labels';
import { EndangermentBadge } from '@/components/StatusBadge';
import { CustomThumbnail } from '@/components/CustomThumbnail';
import { MatrixChart } from '@/components/MatrixChart';
import { JapanMap } from '@/components/JapanMap';
import { getJapaneseSeasonHeader } from '@/lib/season-calendar';
import {
  decodeCustomsIndex,
  type CompactCustomsIndexPayload,
} from '@/lib/customs-index-codec';

type ScopeTab = 'national' | 'local' | 'all';
type TierFilter = 'all' | 'featured_group' | 'ndl_pdm' | 'interpreted_public';
type ViewMode = 'ranking' | 'matrix' | 'map';
type SortKey =
  | 'score_desc'
  | 'score_asc'
  | 'gap_desc'
  | 'oldest'
  | 'pv_desc';

export function DashboardClient({
  initialCustoms,
  prefectureCounts,
  glossaryStats,
  stats,
  contrastStories,
  featuredPlate,
}: {
  initialCustoms: CustomSummary[];
  prefectureCounts: Record<string, number>;
  glossaryStats: RekihakuGlossaryStats;
  stats: ArchiveStats;
  contrastStories: ContrastStory[];
  featuredPlate: CustomSummary;
}) {
  const router = useRouter();
  const [allCustoms, setAllCustoms] = useState<CustomSummary[]>(initialCustoms);
  const [indexLoaded, setIndexLoaded] = useState(false);
  const [quickPref, setQuickPref] = useState('05');
  const [scopeTab, setScopeTab] = useState<ScopeTab>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('featured_group');
  const [viewMode, setViewMode] = useState<ViewMode>('ranking');
  const [seasonMeta, setSeasonMeta] = useState(() =>
    getJapaneseSeasonHeader(new Date(2026, 11, 12)),
  );

  useEffect(() => {
    setSeasonMeta(getJapaneseSeasonHeader(new Date()));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/customs-index.json')
      .then((res) =>
        res.ok
          ? (res.json() as Promise<CompactCustomsIndexPayload | CustomSummary[]>)
          : null,
      )
      .then((data) => {
        if (!cancelled && data) {
          const decoded = decodeCustomsIndex(data);
          if (decoded.length > 0) {
            setAllCustoms(decoded);
            setIndexLoaded(true);
          }
        }
      })
      .catch(() => {
        // Keep initialCustoms fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [query, setQuery] = useState('');
  const [prefFilter, setPrefFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CustomCategory>('ALL');
  const [seasonFilter, setSeasonFilter] = useState<'ALL' | Season>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EndangermentLevel>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('score_desc');
  const [visibleCount, setVisibleCount] = useState(24);
  const [mapPrefCode, setMapPrefCode] = useState('05');

  const isAutoExpanded =
    tierFilter === 'featured_group' &&
    (query.trim().length > 0 || prefFilter !== 'ALL');
  const effectiveTier = isAutoExpanded ? 'all' : tierFilter;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allCustoms.filter((item) => {
      if (
        effectiveTier === 'featured_group' &&
        item.tier !== 'featured' &&
        item.tier !== 'editorial'
      ) {
        return false;
      }
      if (effectiveTier === 'ndl_pdm' && item.tier !== 'ndl_pdm') return false;
      if (
        effectiveTier === 'interpreted_public' &&
        item.tier !== 'interpreted_public'
      ) {
        return false;
      }
      if (scopeTab === 'national' && item.scope !== 'national') return false;
      if (scopeTab === 'local' && item.scope === 'national') return false;
      if (prefFilter !== 'ALL') {
        if (item.scope !== 'national' && !item.prefectures.includes(prefFilter)) {
          return false;
        }
      }
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (seasonFilter !== 'ALL' && item.season !== seasonFilter) return false;
      if (statusFilter !== 'ALL' && item.metrics.endangerment !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.reading} ${item.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score_desc') {
        if (b.metrics.totalScore !== a.metrics.totalScore) {
          return b.metrics.totalScore - a.metrics.totalScore;
        }
        return a.tier === 'featured' ? -1 : 1;
      }
      if (sortBy === 'score_asc') {
        if (a.metrics.totalScore !== b.metrics.totalScore) {
          return a.metrics.totalScore - b.metrics.totalScore;
        }
        return a.tier === 'featured' ? -1 : 1;
      }
      if (sortBy === 'gap_desc') {
        return b.metrics.awarenessPracticeGap - a.metrics.awarenessPracticeGap;
      }
      if (sortBy === 'oldest') {
        return a.originYear - b.originYear;
      }
      if (sortBy === 'pv_desc') {
        return (b.metrics.wikiViews2025 ?? 0) - (a.metrics.wikiViews2025 ?? 0);
      }
      return 0;
    });
  }, [
    allCustoms,
    effectiveTier,
    scopeTab,
    prefFilter,
    categoryFilter,
    seasonFilter,
    statusFilter,
    query,
    sortBy,
  ]);

  const visibleList = filtered.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:px-6 sm:py-10">
      {/* === Editorial Masthead Spread (脱・AIテンプレート) === */}
      <section className="border-b border-[#1C1A17] pb-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-y border-[#D5CCB8] py-2 text-[11px] tracking-[0.12em] text-[#5A544B]">
          <span>
            {seasonMeta.wafuMonth}・{seasonMeta.monthKanji} ／ 二十四節気・{seasonMeta.sekki}
          </span>
          <span>
            収録 {stats.totalCustoms} 件（四十七都道府県・重要無形民俗文化財 {stats.importantFolkCount} 件含む）
            {glossaryStats.totalCount > 0 && (
              <>
                {' '}
                ／{' '}
                <Link href="/glossary" className="font-semibold text-[#275E43] hover:underline">
                  民俗語彙辞典 {glossaryStats.totalCount.toLocaleString()}語 →
                </Link>
              </>
            )}
          </span>
          <Link href="/calendar" className="font-bold text-[#B53D26] hover:underline">
            {seasonMeta.monthKanji}の歳時記暦を見る →
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-stretch">
          <div className="flex gap-6">
            <div className="hidden lg:block lg-vertical-rl border-l border-[#D5CCB8] pl-3 font-editorial text-xs tracking-[0.35em] text-[#5A544B]">
              日本風習消滅危惧目録
            </div>

            <div className="flex flex-1 flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h1 className="font-editorial text-2xl font-bold leading-[1.45] tracking-tight text-[#1C1A17] sm:text-4xl">
                  日本にはこれだけの風習があり、
                  <br />
                  あなたの街にも忘れられた記憶が眠っている。
                </h1>
                <p className="max-w-xl text-sm leading-[1.85] text-[#5A544B]">
                  七五三や端午の節句、近年定着したハロウィンから、千年以上の歴史を持ちながら暮らしから退きつつある「亥の子」「事八日」「各地の来訪神」まで。古典籍・論文・実測データから、日本の風習の現在地を編纂した文化誌アーカイブです。
                </p>
              </div>

              {/* Minimal Editorial Prefecture Opener */}
              <div className="border-t border-[#D5CCB8] pt-5 space-y-2">
                <div className="text-xs font-bold tracking-wider text-[#1C1A17]">
                  あなたの街の風習をひらく
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    aria-label="都道府県を選ぶ"
                    value={quickPref}
                    onChange={(e) => setQuickPref(e.target.value)}
                    className="border border-[#1C1A17] bg-[#FCFBF7] px-3 py-2 text-sm text-[#1C1A17] focus:outline-none"
                  >
                    {PREFECTURES.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}（{p.regionName}）
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => router.push(`/local/${quickPref}`)}
                    className="cursor-pointer border border-[#1C1A17] bg-[#1C1A17] px-5 py-2 text-sm font-medium text-[#FCFBF7] transition hover:bg-[#3A352E]"
                  >
                    この地域の記憶を見る →
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Museum Plate Feature */}
          <Link
            href={`/customs/${featuredPlate.slug}`}
            className="paper-panel group flex flex-col justify-between overflow-hidden transition hover:border-[#1C1A17]"
          >
            <CustomThumbnail
              media={featuredPlate.media}
              name={featuredPlate.name}
              season={featuredPlate.season}
              className="h-56 w-full sm:h-64"
              showCredit
            />
            <div className="flex items-start justify-between gap-4 p-4 border-t border-[#D5CCB8]">
              <div className="space-y-1">
                <div className="text-[10px] tracking-widest text-[#B53D26] font-bold">
                  巻頭図版 ／ {featuredPlate.originEra}
                </div>
                <div className="font-editorial text-lg font-bold text-[#1C1A17] group-hover:underline">
                  {featuredPlate.name}
                </div>
                <p className="line-clamp-2 text-xs text-[#5A544B]">
                  {featuredPlate.summary}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <EndangermentBadge level={featuredPlate.metrics.endangerment} />
                <div className="mt-1 font-editorial text-2xl font-bold text-[#1C1A17]">
                  {featuredPlate.metrics.totalScore}
                  <span className="text-[11px] font-normal text-[#5A544B]">点</span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* === Editorial Contrast Triptych === */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#D5CCB8] pb-2">
          <h2 className="font-editorial text-lg font-bold text-[#1C1A17] sm:text-xl">
            残る風習、消えゆく風習
          </h2>
          <Link
            href="/sources"
            className="text-xs text-[#5A544B] hover:text-[#1C1A17] hover:underline"
          >
            算出基準・出典体系 →
          </Link>
        </div>

        <div className="grid divide-y divide-[#D5CCB8] border border-[#D5CCB8] bg-[#FCFBF7] md:grid-cols-3 md:divide-x md:divide-y-0">
          {contrastStories.map((story) => (
            <div key={story.id} className="flex flex-col justify-between p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="font-editorial text-[11px] tracking-widest text-[#B53D26]">
                  {story.tag}
                </div>
                <h3 className="font-editorial text-base font-bold leading-snug text-[#1C1A17]">
                  {story.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#5A544B]">
                  {story.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#D5CCB8] pt-3">
                <Link
                  href={`/customs/${story.leftCustom.slug}`}
                  className="group block"
                >
                  <div className="truncate text-xs font-bold text-[#9B2F1B] group-hover:underline">
                    {story.leftCustom.name.replace(/（.*?）/g, '')}
                  </div>
                  <div className="font-editorial text-lg font-bold text-[#1C1A17]">
                    {story.leftCustom.metrics.totalScore}
                    <span className="ml-0.5 text-[10px] font-normal text-[#5A544B]">点</span>
                  </div>
                </Link>
                <Link
                  href={`/customs/${story.rightCustom.slug}`}
                  className="group block border-l border-[#D5CCB8] pl-3"
                >
                  <div className="truncate text-xs font-bold text-[#2E3E54] group-hover:underline">
                    {story.rightCustom.name.replace(/（.*?）/g, '')}
                  </div>
                  <div className="font-editorial text-lg font-bold text-[#1C1A17]">
                    {story.rightCustom.metrics.totalScore}
                    <span className="ml-0.5 text-[10px] font-normal text-[#5A544B]">点</span>
                  </div>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* === Explorer & Database === */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 border-b border-[#1C1A17] pb-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Scope + Tier Controls */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 text-xs sm:text-sm">
              {(
                [
                  { id: 'all', label: `すべて (${stats.totalCustoms})` },
                  { id: 'national', label: `全国共通 (${stats.nationalCount})` },
                  { id: 'local', label: `地域固有 (${stats.localCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setScopeTab(tab.id);
                    setVisibleCount(24);
                  }}
                  className={`cursor-pointer border-b-2 pb-1 transition ${
                    scopeTab === tab.id
                      ? 'border-[#B53D26] font-bold text-[#1C1A17]'
                      : 'border-transparent text-[#5A544B] hover:text-[#1C1A17]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-[#D5CCB8] hidden sm:block" />

            <div className="flex flex-wrap items-center border border-[#D5CCB8] bg-[#FCFBF7] text-xs">
              <button
                type="button"
                onClick={() => {
                  setTierFilter('all');
                  setVisibleCount(24);
                }}
                className={`cursor-pointer px-2.5 py-1 ${
                  tierFilter === 'all'
                    ? 'bg-[#1C1A17] text-[#FCFBF7] font-semibold'
                    : 'text-[#5A544B]'
                }`}
              >
                全収録 ({stats.totalCustoms})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTierFilter('featured_group');
                  setVisibleCount(24);
                }}
                className={`cursor-pointer border-l border-[#D5CCB8] px-2.5 py-1 ${
                  tierFilter === 'featured_group'
                    ? 'bg-[#1C1A17] text-[#FCFBF7] font-semibold'
                    : 'text-[#5A544B]'
                }`}
              >
                深掘り・文献解釈 ({stats.featuredCount + stats.editorialImportedCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTierFilter('ndl_pdm');
                  setVisibleCount(24);
                }}
                className={`cursor-pointer border-l border-[#D5CCB8] px-2.5 py-1 ${
                  tierFilter === 'ndl_pdm'
                    ? 'bg-[#1C1A17] text-[#FCFBF7] font-semibold'
                    : 'text-[#5A544B]'
                }`}
              >
                古書発掘・NDL PDM ({stats.ndlPdmCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTierFilter('interpreted_public');
                  setVisibleCount(24);
                }}
                className={`cursor-pointer border-l border-[#D5CCB8] px-2.5 py-1 ${
                  tierFilter === 'interpreted_public'
                    ? 'bg-[#1C1A17] text-[#FCFBF7] font-semibold'
                    : 'text-[#5A544B]'
                }`}
              >
                自治体史・公開資料解釈 ({stats.interpretedPublicCount})
              </button>
            </div>
          </div>

          {/* View Mode */}
          <div className="flex items-center border border-[#D5CCB8] bg-[#FCFBF7] text-xs self-start lg:self-auto">
            {(
              [
                { id: 'ranking', label: '目録・順位' },
                { id: 'matrix', label: '歴史×活力図' },
                { id: 'map', label: '日本地図' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`cursor-pointer px-3.5 py-1.5 transition ${
                  viewMode === m.id
                    ? 'bg-[#1B3554] font-semibold text-[#FCFBF7]'
                    : 'text-[#5A544B] hover:text-[#1C1A17]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Strip (No Gender Filter) */}
        {viewMode !== 'map' && (
          <div className="paper-panel grid gap-2.5 p-3.5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#5A544B]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="名称・地域・古書・キーワードで検索..."
                className="w-full border border-[#D5CCB8] bg-white py-1.5 pl-8 pr-3 text-xs text-[#1C1A17] placeholder:text-[#5A544B]/70 focus:border-[#1C1A17] focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'ALL' | CustomCategory)
              }
              aria-label="分類フィルター"
              className="border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs text-[#1C1A17]"
            >
              <option value="ALL">分類：すべて</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>

            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value as 'ALL' | Season)}
              aria-label="季節フィルター"
              className="border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs text-[#1C1A17]"
            >
              <option value="ALL">季節：すべて</option>
              {Object.entries(SEASON_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | EndangermentLevel)
              }
              aria-label="消滅危惧ランクフィルター"
              className="border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs text-[#1C1A17]"
            >
              <option value="ALL">状態：すべて</option>
              {Object.entries(REDLIST_CODE_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.code} {v.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="並び替え"
              className="border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1B3554]"
            >
              <option value="score_desc">並び：活力スコア高い順</option>
              <option value="score_asc">並び：忘れられつつある順</option>
              <option value="gap_desc">並び：名前先行ギャップ順</option>
              <option value="oldest">並び：歴史が古い順</option>
              <option value="pv_desc">並び：Wikipedia閲覧数順</option>
            </select>

            {scopeTab !== 'national' && (
              <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-2 border-t border-[#D5CCB8] pt-2 text-xs">
                <span className="text-[#5A544B]">都道府県で絞る：</span>
                <select
                  value={prefFilter}
                  onChange={(e) => setPrefFilter(e.target.value)}
                  aria-label="都道府県フィルター"
                  className="border border-[#D5CCB8] bg-white px-2.5 py-1 text-xs text-[#1C1A17]"
                >
                  <option value="ALL">47都道府県すべて</option>
                  {PREFECTURES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {prefFilter !== 'ALL' && (
                  <Link
                    href={`/local/${prefFilter}`}
                    className="font-semibold text-[#1B3554] hover:underline"
                  >
                    {getPrefectureByCode(prefFilter)?.name}の特集ページを開く →
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {/* Active View */}
        {viewMode === 'matrix' ? (
          <MatrixChart items={filtered} />
        ) : viewMode === 'map' ? (
          <JapanMap
            allCustoms={allCustoms}
            prefectureCounts={indexLoaded ? undefined : prefectureCounts}
            selectedPrefCode={mapPrefCode}
            onSelectPref={setMapPrefCode}
          />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A544B]">
              <span>
                該当 <strong className="text-[#1C1A17]">{filtered.length}</strong> 件
                {scopeTab === 'all' && '（全国共通・地域固有を横断表示）'}
                {isAutoExpanded && (
                  <span className="ml-1.5 text-[#1B3554]">
                    （検索・都道府県指定のため全 {stats.totalCustoms} 件から横断表示中）
                  </span>
                )}
              </span>
              <span>
                配点：実施度 45% ／ 認知・PV 35% ／ 世代継承 20%
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="paper-panel p-12 text-center text-sm text-[#5A544B]">
                該当する風習がありません。絞り込み条件を変更してください。
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {visibleList.map((item, idx) => {
                  const prefNames =
                    item.scope === 'national'
                      ? '全国'
                      : item.prefectures
                          .map((c) => getPrefectureByCode(c)?.name ?? c)
                          .slice(0, 3)
                          .join('・');
                  return (
                    <Link
                      key={item.id}
                      href={`/customs/${item.slug}`}
                      className="paper-panel group flex flex-col overflow-hidden transition hover:border-[#1C1A17]"
                    >
                      <div className="relative">
                        <CustomThumbnail
                          media={item.media}
                          name={item.name}
                          season={item.season}
                          className="h-40 w-full"
                        />
                        <div className="absolute left-0 top-0 bg-[#1C1A17]/85 px-2.5 py-1 font-mono text-[11px] text-[#FCFBF7]">
                          No.{String(idx + 1).padStart(3, '0')}
                        </div>
                        {(item.tier === 'featured' || item.tier === 'editorial') && (
                          <div className="absolute right-0 top-0 bg-[#B53D26] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#FCFBF7]">
                            {item.tier === 'editorial' ? '編集部収録' : '特集解説'}
                          </div>
                        )}
                        {item.isUndocumentedOnWiki && (
                          <div className="absolute right-0 top-0 bg-[#1B3554] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#FCFBF7]">
                            Wikipedia未立項・古書
                          </div>
                        )}
                        {item.tier === 'interpreted_public' && (
                          <div className="absolute right-0 top-0 bg-[#275E43] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#FCFBF7]">
                            公開資料・独自解釈
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <EndangermentBadge
                              level={item.metrics.endangerment}
                              unknown={item.practiceStatusUnknown}
                            />
                            <div className="font-editorial text-xl font-bold text-[#1C1A17]">
                              {item.metrics.totalScore}
                              <span className="ml-0.5 text-[10px] font-normal text-[#5A544B]">
                                点（推定）
                              </span>
                            </div>
                          </div>

                          <div>
                            <h3 className="font-editorial text-base font-bold text-[#1C1A17] group-hover:text-[#1B3554]">
                              {item.name}
                            </h3>
                            <div className="mt-0.5 text-[11px] text-[#5A544B]">
                              {prefNames} ／ {item.typicalDate} ／ {item.originEra}
                            </div>
                          </div>

                          <p className="line-clamp-2 text-xs leading-relaxed text-[#5A544B]">
                            {item.summary}
                          </p>

                          {item.declineReasons.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {item.declineReasons.slice(0, 2).map((r) => (
                                <span
                                  key={r}
                                  className="border border-[#D5CCB8] bg-[#F5F1E6] px-1.5 py-0.5 text-[10px] text-[#5A544B]"
                                >
                                  {DECLINE_REASON_LABELS[r]}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Minimal Hairline Index + Metadata */}
                        <div className="space-y-1.5 border-t border-[#D5CCB8] pt-2.5 text-[11px] text-[#5A544B]">
                          <div className="flex items-center justify-between">
                            <span>実施度 {item.metrics.practiceScore}</span>
                            <span>知名度 {item.metrics.awarenessScore}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="h-[3px] w-full bg-[#EBE4D4]">
                              <div
                                className="h-full bg-[#275E43]"
                                style={{ width: `${item.metrics.practiceScore}%` }}
                              />
                            </div>
                            <div className="h-[3px] w-full bg-[#EBE4D4]">
                              <div
                                className="h-full bg-[#1B3554]"
                                style={{ width: `${item.metrics.awarenessScore}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[10px]">
                            <span>出典 {item.sourceCount}件</span>
                            <span>
                              {item.metrics.wikiViews2025
                                ? `${item.metrics.wikiViews2025.toLocaleString('ja-JP')} PV/年`
                                : SCOPE_LABELS[item.scope]}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {visibleCount < filtered.length && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 30)}
                  className="cursor-pointer border border-[#1C1A17] bg-[#FCFBF7] px-6 py-2.5 text-xs font-semibold text-[#1C1A17] transition hover:bg-[#1C1A17] hover:text-[#FCFBF7]"
                >
                  さらに表示する（残り {filtered.length - visibleCount} 件）
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
