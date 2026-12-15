'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CustomSummary } from '@/types/custom';
import { REDLIST_CODE_META, SCOPE_LABELS } from '@/lib/labels';
import { EndangermentBadge } from '@/components/StatusBadge';

function eraToPercentX(year: number): number {
  const y = Math.max(550, Math.min(2025, year));
  if (y <= 1200) return 6 + ((y - 550) / (1200 - 550)) * 26;
  if (y <= 1868) return 32 + ((y - 1200) / (1868 - 1200)) * 34;
  if (y <= 1989) return 66 + ((y - 1868) / (1989 - 1868)) * 22;
  return 88 + ((y - 1989) / (2025 - 1989)) * 8;
}

export function MatrixChart({ items }: { items: CustomSummary[] }) {
  const [hovered, setHovered] = useState<CustomSummary | null>(
    () => items.find((i) => i.slug === 'inoko') ?? items[0] ?? null,
  );

  const width = 820;
  const height = 460;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toSvgX = (year: number) => padLeft + (eraToPercentX(year) / 100) * plotW;
  const toSvgY = (score: number) =>
    padTop + ((100 - Math.max(0, Math.min(100, score))) / 100) * plotH;

  const midX = toSvgX(1868);
  const midY = toSvgY(55);

  const eraGuides = [
    { year: 700, label: '飛鳥・奈良' },
    { year: 1200, label: '鎌倉・中世' },
    { year: 1650, label: '江戸' },
    { year: 1868, label: '明治' },
    { year: 1955, label: '昭和後期' },
    { year: 2000, label: '平成〜' },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="paper-panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-3">
          <div>
            <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
              歴史の深さ × 現在の活力マトリクス
            </h3>
            <p className="text-xs text-[#5A544B]">
              現在 {items.length} 件を配置（点を選択すると右に詳細が表示されます／各指標は推定・非公式）
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5A544B]">
            {(['thriving', 'stable', 'declining', 'endangered'] as const).map(
              (lvl) => (
                <span key={lvl} className="inline-flex items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: REDLIST_CODE_META[lvl].dotColor }}
                  />
                  {REDLIST_CODE_META[lvl].code} {REDLIST_CODE_META[lvl].label}
                </span>
              ),
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full min-w-[600px] select-none"
            role="img"
            aria-label="日本の風習の歴史と活力スコアの4象限マトリクス"
          >
            <rect x={padLeft} y={padTop} width={midX - padLeft} height={midY - padTop} fill="#275E43" opacity={0.035} />
            <rect x={midX} y={padTop} width={padLeft + plotW - midX} height={midY - padTop} fill="#B53D26" opacity={0.04} />
            <rect x={padLeft} y={midY} width={midX - padLeft} height={padTop + plotH - midY} fill="#3F536E" opacity={0.055} />

            {[20, 40, 60, 80].map((score) => {
              const y = toSvgY(score);
              return (
                <g key={score}>
                  <line x1={padLeft} y1={y} x2={padLeft + plotW} y2={y} stroke="#E4DCC8" strokeDasharray="3 3" />
                  <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#5A544B">
                    {score}
                  </text>
                </g>
              );
            })}

            {eraGuides.map((g) => {
              const x = toSvgX(g.year);
              return (
                <g key={g.label}>
                  <line x1={x} y1={padTop} x2={x} y2={padTop + plotH} stroke="#E4DCC8" strokeDasharray="3 3" />
                  <text x={x} y={padTop + plotH + 18} textAnchor="middle" fontSize="10" fill="#5A544B">
                    {g.label}
                  </text>
                </g>
              );
            })}

            <line x1={padLeft} y1={midY} x2={padLeft + plotW} y2={midY} stroke="#9E6A12" strokeWidth="1" strokeDasharray="5 4" opacity={0.6} />
            <line x1={midX} y1={padTop} x2={midX} y2={padTop + plotH} stroke="#1B3554" strokeWidth="1" strokeDasharray="5 4" opacity={0.4} />
            <rect x={padLeft} y={padTop} width={plotW} height={plotH} fill="none" stroke="#D5CCB8" />

            <text x={16} y={padTop + plotH / 2} transform={`rotate(-90 16 ${padTop + plotH / 2})`} textAnchor="middle" fontSize="11" fill="#5A544B">
              現在の活力スコア (0〜100)
            </text>
            <text x={padLeft + plotW / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="#5A544B">
              起源の時代（左ほど古い ／ 右ほど近代定着）
            </text>

            <text x={padLeft + 10} y={padTop + 18} fontSize="11" fontWeight="600" fill="#1F4D36">
              千年続く現役の定番
            </text>
            <text x={midX + 10} y={padTop + 18} fontSize="11" fontWeight="600" fill="#9B2F1B">
              歴史は浅いが大人気・急定着
            </text>
            <text x={padLeft + 10} y={padTop + plotH - 12} fontSize="11" fontWeight="600" fill="#2E3E54">
              深い歴史を持つが消滅危惧
            </text>
            <text x={midX + 10} y={padTop + plotH - 12} fontSize="11" fontWeight="600" fill="#5A544B">
              縮小・変化中の近代風習
            </text>

            {items.map((item) => {
              const cx = toSvgX(item.originYear);
              const cy = toSvgY(item.metrics.totalScore);
              const color = REDLIST_CODE_META[item.metrics.endangerment].dotColor;
              const isSelected = hovered?.id === item.id;
              return (
                <g
                  key={item.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(item)}
                  onClick={() => setHovered(item)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 7.5 : item.tier === 'featured' ? 5 : 3.6}
                    fill={color}
                    fillOpacity={isSelected ? 1 : item.tier === 'featured' ? 0.85 : 0.52}
                    stroke={isSelected ? '#1C1A17' : '#FCFBF7'}
                    strokeWidth={isSelected ? 2 : 0.9}
                  />
                  {(isSelected ||
                    item.slug === 'halloween-jp' ||
                    item.slug === 'inoko' ||
                    item.slug === 'shichigosan' ||
                    item.slug === 'choyo-no-sekku' ||
                    item.slug === 'kotoyoka') && (
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isSelected ? '700' : '500'}
                      fill="#1C1A17"
                    >
                      {item.name.replace(/（.*?）/g, '')}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="paper-panel flex flex-col justify-between p-5">
        {hovered ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#D5CCB8] pb-3">
              <div>
                <span className="text-[11px] text-[#5A544B]">
                  {SCOPE_LABELS[hovered.scope]} ／ {hovered.originEra}
                </span>
                <h4 className="font-editorial text-lg font-bold text-[#1C1A17]">
                  {hovered.name}
                </h4>
              </div>
              <EndangermentBadge
                level={hovered.metrics.endangerment}
                unknown={hovered.practiceStatusUnknown}
              />
            </div>

            <p className="text-xs leading-relaxed text-[#5A544B]">
              {hovered.summary}
            </p>

            <div className="grid grid-cols-3 border border-[#D5CCB8] bg-[#F5F1E6] text-center divide-x divide-[#D5CCB8]">
              <div className="p-2.5">
                <div className="text-[10px] text-[#5A544B]">活力（推定）</div>
                <div className="font-editorial text-xl font-bold text-[#1C1A17]">
                  {hovered.metrics.totalScore}
                </div>
              </div>
              <div className="p-2.5">
                <div className="text-[10px] text-[#5A544B]">実施状況</div>
                <div className="font-editorial text-xl font-bold text-[#275E43]">
                  {hovered.practiceStatusUnknown ? '不明' : hovered.metrics.practiceScore}
                </div>
              </div>
              <div className="p-2.5">
                <div className="text-[10px] text-[#5A544B]">認知</div>
                <div className="font-editorial text-xl font-bold text-[#1B3554]">
                  {hovered.metrics.awarenessScore}
                </div>
              </div>
            </div>

            <div className="text-xs text-[#5A544B]">
              {hovered.summary}
            </div>

            <Link
              href={`/customs/${hovered.slug}`}
              className="block w-full bg-[#1C1A17] py-2.5 text-center text-xs font-semibold text-[#FCFBF7] transition hover:bg-[#3A352E]"
            >
              解説・古書出典を読む →
            </Link>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-[#5A544B]">
            図の点を選択してください
          </div>
        )}
      </div>
    </div>
  );
}
