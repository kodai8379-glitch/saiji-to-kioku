'use client';

import type { CustomSummary, PrefectureInfo } from '@/types/custom';
import { PREFECTURES } from '@/data/prefectures';
import { EndangermentBadge } from '@/components/StatusBadge';
import Link from 'next/link';

function shortPrefName(name: string): string {
  return name.replace(/[都府県]$/, '');
}

export function JapanMap({
  allCustoms,
  prefectureCounts,
  selectedPrefCode,
  onSelectPref,
}: {
  allCustoms: CustomSummary[];
  prefectureCounts?: Record<string, number>;
  selectedPrefCode: string;
  onSelectPref: (code: string) => void;
}) {
  const localCustomsByPref = new Map<string, CustomSummary[]>();
  for (const pref of PREFECTURES) {
    localCustomsByPref.set(
      pref.code,
      allCustoms
        .filter((c) => c.scope !== 'national' && c.prefectures.includes(pref.code))
        .sort((a, b) => {
          if (a.tier !== b.tier) return a.tier === 'featured' ? -1 : 1;
          return a.metrics.totalScore - b.metrics.totalScore;
        }),
    );
  }

  const selectedPref: PrefectureInfo =
    PREFECTURES.find((p) => p.code === selectedPrefCode) ?? PREFECTURES[4];
  const selectedCustoms = localCustomsByPref.get(selectedPref.code) ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_370px]">
      <div className="paper-panel p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-3">
          <div>
            <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
              47都道府県 郷土風習マップ
            </h3>
            <p className="text-xs text-[#5A544B]">
              数字は収録している地域固有の風習・重要無形民俗文化財の件数です
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5A544B]">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 border border-[#3F536E]/45 bg-[#3F536E]/18" />
              消滅危惧・減少あり
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 border border-[#275E43]/40 bg-[#275E43]/14" />
              地域で安定継承
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div
            className="mx-auto grid min-w-[540px] max-w-[660px] gap-1"
            style={{
              gridTemplateColumns: 'repeat(14, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(13, minmax(30px, auto))',
            }}
          >
            {PREFECTURES.map((pref) => {
              const list = localCustomsByPref.get(pref.code) ?? [];
              const displayCount = prefectureCounts?.[pref.code] ?? list.length;
              const hasRisk = list.some(
                (c) =>
                  c.metrics.endangerment === 'endangered' ||
                  c.metrics.endangerment === 'declining',
              );
              const isSelected = pref.code === selectedPref.code;

              return (
                <button
                  key={pref.code}
                  type="button"
                  onClick={() => onSelectPref(pref.code)}
                  style={{
                    gridRow: pref.gridRow,
                    gridColumn: pref.gridCol,
                  }}
                  title={`${pref.name}（郷土風習 ${displayCount}件）`}
                  className={`flex flex-col items-center justify-center border px-0.5 py-1 text-[10px] leading-tight transition cursor-pointer ${
                    isSelected
                      ? 'border-[#1C1A17] bg-[#1C1A17] font-bold text-[#FCFBF7]'
                      : hasRisk
                        ? 'border-[#3F536E]/40 bg-[#3F536E]/12 text-[#233245] hover:bg-[#3F536E]/22'
                        : 'border-[#275E43]/35 bg-[#275E43]/10 text-[#1D4A34] hover:bg-[#275E43]/20'
                  }`}
                >
                  <span className="truncate max-w-full">{shortPrefName(pref.name)}</span>
                  <span
                    className={`text-[9px] ${
                      isSelected ? 'text-[#FCFBF7]/80' : 'text-[#5A544B]'
                    }`}
                  >
                    {displayCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="paper-panel flex flex-col justify-between p-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-[#D5CCB8] pb-3">
            <div>
              <div className="text-[11px] text-[#5A544B]">
                {selectedPref.regionName}
              </div>
              <h4 className="font-editorial text-xl font-bold text-[#1C1A17]">
                {selectedPref.name}（{prefectureCounts?.[selectedPref.code] ?? selectedCustoms.length}件）
              </h4>
            </div>
            <Link
              href={`/local/${selectedPref.code}`}
              className="border border-[#1C1A17] bg-[#1C1A17] px-3 py-1.5 text-xs font-semibold text-[#FCFBF7] transition hover:bg-[#3A352E]"
            >
              全件を見る →
            </Link>
          </div>

          <div className="space-y-2">
            {selectedCustoms.slice(0, 4).map((c) => (
              <Link
                key={c.id}
                href={`/customs/${c.slug}`}
                className="block border border-[#D5CCB8] bg-[#F5F1E6]/55 p-3 transition hover:border-[#1C1A17] hover:bg-[#FCFBF7]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-editorial text-sm font-bold text-[#1C1A17]">
                    {c.name}
                  </span>
                  <EndangermentBadge level={c.metrics.endangerment} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[#5A544B]">
                  {c.summary}
                </p>
              </Link>
            ))}
            {selectedCustoms.length > 4 && (
              <Link
                href={`/local/${selectedPref.code}`}
                className="block text-right text-xs font-medium text-[#1B3554] hover:underline"
              >
                ほか {selectedCustoms.length - 4} 件を県ページで見る →
              </Link>
            )}
          </div>

          <div className="border-t border-[#D5CCB8] pt-3 text-xs space-y-1.5">
            <div className="font-bold text-[#1B3554]">
              全国行事の{shortPrefName(selectedPref.name)}スタイル
            </div>
            <p className="text-[#5A544B]">
              <span className="font-medium text-[#1C1A17]">お雑煮：</span>
              {selectedPref.regionalDifferences.ozoni}
            </p>
            <p className="text-[#5A544B]">
              <span className="font-medium text-[#1C1A17]">節分の豆：</span>
              {selectedPref.regionalDifferences.setsubunBeans}
            </p>
            <p className="text-[#5A544B]">
              <span className="font-medium text-[#1C1A17]">お盆：</span>
              {selectedPref.regionalDifferences.obonTiming}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
