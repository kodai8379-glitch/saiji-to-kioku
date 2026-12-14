'use client';

import { useState } from 'react';
import type { MediaAsset, Season } from '@/types/custom';
import { SEASON_LABELS } from '@/lib/labels';

const SEASON_STYLE: Record<Season, { bg: string; accent: string; kanji: string }> = {
  spring: { bg: 'from-[#FBF4F0] to-[#F2E3DB]', accent: '#B53D26', kanji: '春' },
  summer: { bg: 'from-[#EFF4F0] to-[#DFEAE2]', accent: '#275E43', kanji: '夏' },
  autumn: { bg: 'from-[#FAF3E6] to-[#EFE1C6]', accent: '#9E6A12', kanji: '秋' },
  winter: { bg: 'from-[#EDF1F5] to-[#DCE3EC]', accent: '#1B3554', kanji: '冬' },
  all: { bg: 'from-[#F3EFE4] to-[#E6DEC9]', accent: '#5A544B', kanji: '歳' },
};

export function CustomThumbnail({
  media,
  name,
  season,
  className = 'h-36 w-full',
  showCredit = false,
}: {
  media: MediaAsset | null;
  name: string;
  season: Season;
  className?: string;
  showCredit?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const style = SEASON_STYLE[season];

  if (media?.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#E6DEC9] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.imageUrl}
          alt={media.caption || name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-103"
        />
        {media.isAiGenerated && (
          <div className="absolute bottom-0 left-0 bg-[#1C1A17]/80 px-2 py-0.5 text-[10px] tracking-wider text-[#FCFBF7]">
            AI生成イメージ
          </div>
        )}
        {showCredit && media.isAiGenerated && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pb-2 pt-6 text-right text-[10px] text-white/95">
            AI生成イメージ（実際の写真ではありません）
          </div>
        )}
        {showCredit && !media.isAiGenerated && (media.credit || media.license) && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 py-2 text-[10px] text-white/95">
            出典図版: {media.credit || 'Wikimedia Commons'}
            {media.license ? `（${media.license}）` : ''}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${style.bg} ${className}`}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 120 80"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="20" x2="120" y2="20" stroke={style.accent} strokeWidth="0.4" />
        <line x1="0" y1="60" x2="120" y2="60" stroke={style.accent} strokeWidth="0.4" />
        <circle cx="60" cy="40" r="26" fill="none" stroke={style.accent} strokeWidth="0.6" />
      </svg>
      <div className="relative flex flex-col items-center gap-1 text-center px-3">
        <span
          className="font-editorial text-2xl font-bold"
          style={{ color: style.accent }}
        >
          {style.kanji}
        </span>
        <span className="text-[10px] tracking-widest text-[#5A544B]">
          {SEASON_LABELS[season]}の記録
        </span>
      </div>
    </div>
  );
}
