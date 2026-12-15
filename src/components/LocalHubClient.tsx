'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { CustomSummary, PrefectureInfo } from '@/types/custom';
import { REGIONS } from '@/data/prefectures';
import { JapanMap } from '@/components/JapanMap';
import {
  decodeCustomsIndex,
  type CompactCustomsIndexPayload,
} from '@/lib/customs-index-codec';

export function LocalHubClient({
  initialCustoms,
  prefectureCounts,
  prefectures,
}: {
  initialCustoms: CustomSummary[];
  prefectureCounts: Record<string, number>;
  prefectures: PrefectureInfo[];
}) {
  const [allCustoms, setAllCustoms] = useState<CustomSummary[]>(initialCustoms);
  const [selectedPrefCode, setSelectedPrefCode] = useState('05');
  const [search, setSearch] = useState('');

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
          if (decoded.length > 0) setAllCustoms(decoded);
        }
      })
      .catch(() => {
        // Keep initialCustoms fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = search.trim();
  const filteredPrefs = prefectures.filter(
    (p) => !q || p.name.includes(q) || p.regionName.includes(q),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <section className="border-b border-[#D5CCB8] pb-6 space-y-3">
        <div className="text-xs tracking-[0.2em] text-[#5A544B]">
          四十七都道府県・地域アーカイブ
        </div>
        <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
          あなたの街の風習を探す
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#5A544B]">
          全国の重要無形民俗文化財や、地域にひっそりと残る季節のしきたり、そしてお雑煮・節分・お盆のローカル差まで、都道府県ごとに一覧できます。
        </p>
      </section>

      <JapanMap
        allCustoms={allCustoms}
        prefectureCounts={prefectureCounts}
        selectedPrefCode={selectedPrefCode}
        onSelectPref={setSelectedPrefCode}
      />

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            地方・都道府県別索引
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#5A544B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="都道府県名で絞り込む..."
              className="w-full border border-[#D5CCB8] bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="space-y-6">
          {REGIONS.map((region) => {
            const prefsInRegion = filteredPrefs.filter(
              (p) => p.region === region.id,
            );
            if (prefsInRegion.length === 0) return null;
            return (
              <div key={region.id} className="space-y-2.5">
                <h3 className="font-editorial text-base font-bold text-[#1B3554] border-b border-[#D5CCB8] pb-1">
                  {region.name}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {prefsInRegion.map((pref) => {
                    const locals = allCustoms.filter(
                      (c) =>
                        c.scope !== 'national' &&
                        c.prefectures.includes(pref.code),
                    );
                    const hasRisk = locals.some(
                      (c) =>
                        c.metrics.endangerment === 'endangered' ||
                        c.metrics.endangerment === 'declining',
                    );
                    return (
                      <Link
                        key={pref.code}
                        href={`/local/${pref.code}`}
                        className="paper-panel group p-4 transition hover:border-[#1C1A17]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-editorial text-base font-bold text-[#1C1A17] group-hover:text-[#1B3554]">
                            {pref.name}
                          </span>
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-semibold ${
                              hasRisk
                                ? 'border-[#3F536E]/40 bg-[#3F536E]/10 text-[#2E3E54]'
                                : 'border-[#275E43]/35 bg-[#275E43]/10 text-[#1F4D36]'
                            }`}
                          >
                            {prefectureCounts[pref.code] ?? locals.length}件
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs text-[#5A544B]">
                          {pref.regionalDifferences.localNote}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
