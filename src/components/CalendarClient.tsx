'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { CustomSummary } from '@/types/custom';
import { LUNAR_MONTH_NAMES, SCOPE_LABELS } from '@/lib/labels';
import { PREFECTURES, getPrefectureByCode } from '@/data/prefectures';
import { EndangermentBadge } from '@/components/StatusBadge';
import { CustomThumbnail } from '@/components/CustomThumbnail';
import {
  decodeCustomsIndex,
  type CompactCustomsIndexPayload,
} from '@/lib/customs-index-codec';

export function CalendarClient({
  initialCustoms,
  initialMonth = 12,
}: {
  initialCustoms: CustomSummary[];
  initialMonth?: number;
}) {
  const [allCustoms, setAllCustoms] = useState<CustomSummary[]>(initialCustoms);
  const [month, setMonth] = useState(initialMonth);
  const [prefFilter, setPrefFilter] = useState<'ALL' | 'NATIONAL' | string>('ALL');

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

  const monthCustoms = useMemo(() => {
    return allCustoms
      .filter((c) => {
        if (!c.months.includes(month)) return false;
        if (prefFilter === 'NATIONAL') return c.scope === 'national';
        if (prefFilter !== 'ALL') {
          return c.scope === 'national' || c.prefectures.includes(prefFilter);
        }
        return true;
      })
      .sort((a, b) => {
        if (a.tier !== b.tier) return a.tier === 'featured' ? -1 : 1;
        return a.metrics.totalScore - b.metrics.totalScore;
      });
  }, [allCustoms, month, prefFilter]);

  const endangeredOrDeclining = monthCustoms.filter(
    (c) =>
      c.metrics.endangerment === 'endangered' ||
      c.metrics.endangerment === 'declining',
  );
  const activeOrStable = monthCustoms.filter(
    (c) =>
      c.metrics.endangerment === 'thriving' ||
      c.metrics.endangerment === 'stable',
  );

  const monthInfo = LUNAR_MONTH_NAMES[month];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <section className="border-b border-[#D5CCB8] pb-6 space-y-3">
        <div className="text-xs tracking-[0.2em] text-[#5A544B]">
          日本の歳時記暦 ／ 月別アーカイブ
        </div>
        <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
          {monthInfo.kanji}（{monthInfo.wareki}）の風習
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#5A544B]">
          その月にいまも盛んに行われている行事と、かつて日本の暮らしにありながら忘れ去られかけている風習を並べてたどります。
        </p>
      </section>

      {/* 12 Month Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5CCB8] pb-4">
        <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-12 w-full lg:w-auto">
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => {
            const info = LUNAR_MONTH_NAMES[m];
            const active = m === month;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMonth(m)}
                className={`cursor-pointer border px-2.5 py-2 text-center transition ${
                  active
                    ? 'border-[#1C1A17] bg-[#1C1A17] text-[#FCFBF7]'
                    : 'border-[#D5CCB8] bg-[#FCFBF7] text-[#5A544B] hover:border-[#1C1A17] hover:text-[#1C1A17]'
                }`}
              >
                <div className="font-editorial text-xs font-bold">{info.kanji}</div>
                <div className="text-[10px] opacity-80">{info.wareki}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#5A544B]">地域：</span>
          <select
            value={prefFilter}
            onChange={(e) => setPrefFilter(e.target.value)}
            aria-label="地域フィルター"
            className="border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-1.5 text-xs text-[#1C1A17]"
          >
            <option value="ALL">全国＋47都道府県すべて</option>
            <option value="NATIONAL">全国共通のみ</option>
            {PREFECTURES.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}（全国共通＋地元）
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 1: Fading in this month */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#3F536E]/35 pb-2">
          <h2 className="font-editorial text-xl font-bold text-[#2E3E54]">
            {monthInfo.kanji}に忘れられかけている風習（{endangeredOrDeclining.length}件）
          </h2>
          <span className="text-xs text-[#5A544B]">希少 消滅危惧 ／ 減少 減少傾向（推定・非公式）</span>
        </div>

        {endangeredOrDeclining.length === 0 ? (
          <div className="paper-panel p-6 text-xs text-[#5A544B]">
            選択条件に該当する消滅危惧・減少傾向の風習はありません。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {endangeredOrDeclining.slice(0, 18).map((item) => (
              <Link
                key={item.id}
                href={`/customs/${item.slug}`}
                className="paper-panel group flex flex-col overflow-hidden transition hover:border-[#1C1A17]"
              >
                <CustomThumbnail
                  media={item.media}
                  name={item.name}
                  season={item.season}
                  className="h-32 w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <EndangermentBadge
                        level={item.metrics.endangerment}
                        unknown={item.practiceStatusUnknown}
                      />
                      <span className="font-editorial text-sm font-bold text-[#1C1A17]">
                        {item.metrics.totalScore}点
                      </span>
                    </div>
                    <h3 className="font-editorial text-base font-bold text-[#1C1A17] group-hover:text-[#1B3554]">
                      {item.name}
                    </h3>
                    <div className="text-[11px] text-[#5A544B]">
                      {item.scope === 'national'
                        ? SCOPE_LABELS[item.scope]
                        : item.prefectures
                            .map((c) => getPrefectureByCode(c)?.name ?? c)
                            .slice(0, 2)
                            .join('・')}{' '}
                      ／ {item.typicalDate}
                    </div>
                    <p className="line-clamp-2 text-xs text-[#5A544B]">
                      {item.summary}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Active / Stable in this month */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#D5CCB8] pb-2">
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            {monthInfo.kanji}にいまも息づく風習・祭り（{activeOrStable.length}件）
          </h2>
          <span className="text-xs text-[#5A544B]">盛行 隆盛定着 ／ 継続 安定継承（推定・非公式）</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeOrStable.slice(0, 18).map((item) => (
            <Link
              key={item.id}
              href={`/customs/${item.slug}`}
              className="paper-panel group flex flex-col overflow-hidden transition hover:border-[#1C1A17]"
            >
              <CustomThumbnail
                media={item.media}
                name={item.name}
                season={item.season}
                className="h-32 w-full"
              />
              <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <EndangermentBadge
                      level={item.metrics.endangerment}
                      unknown={item.practiceStatusUnknown}
                    />
                    <span className="font-editorial text-sm font-bold text-[#1C1A17]">
                      {item.metrics.totalScore}点
                    </span>
                  </div>
                  <h3 className="font-editorial text-base font-bold text-[#1C1A17] group-hover:text-[#1B3554]">
                    {item.name}
                  </h3>
                  <div className="text-[11px] text-[#5A544B]">
                    {item.scope === 'national'
                      ? SCOPE_LABELS[item.scope]
                      : item.prefectures
                          .map((c) => getPrefectureByCode(c)?.name ?? c)
                          .slice(0, 2)
                          .join('・')}{' '}
                    ／ {item.typicalDate}
                  </div>
                  <p className="line-clamp-2 text-xs text-[#5A544B]">
                    {item.summary}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
