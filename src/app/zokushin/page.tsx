import { Suspense } from 'react';
import type { Metadata } from 'next';
import { REKIHAKU_ZOKUSHIN_STATS } from '@/data';
import { ZokushinClient } from '@/components/ZokushinClient';

export const metadata: Metadata = {
  title: '俗信・言い伝えデータベース（歴博『俗信データベース』）',
  description:
    '国立歴史民俗博物館『俗信データベース』（動植物編・身体・病編）の全収録言い伝えを、編別・伝承地（都道府県）・呼称50音・フリーワードで横断検索できます。',
};

export default function ZokushinPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <section className="border-b border-[#1C1A17] pb-6 space-y-3">
        <div className="text-xs font-bold tracking-[0.2em] text-[#734A12]">
          FOLK BELIEFS &amp; LORE ／ 歴博『俗信データベース』
        </div>
        <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
          俗信・言い伝え辞典（動植物編・身体・病編）
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#5A544B]">
          国立歴史民俗博物館が公開する『俗信データベース』（動植物編・身体・病編）計{' '}
          <strong className="text-[#1C1A17]">
            {REKIHAKU_ZOKUSHIN_STATS.totalCount.toLocaleString()}
          </strong>
          件の言い伝え（予兆・禁忌・呪術・民間療法）を収録した別レイヤーアーカイブです。既存の風習アーカイブと関連する{' '}
          <strong className="text-[#1C1A17]">
            {REKIHAKU_ZOKUSHIN_STATS.mergedZokushinCount.toLocaleString()}
          </strong>
          件は、{' '}
          <strong className="text-[#1C1A17]">
            {REKIHAKU_ZOKUSHIN_STATS.enrichedCustomsCount.toLocaleString()}
          </strong>
          件の風習ページの説明・出典にも統合されています。
        </p>
      </section>

      <Suspense
        fallback={
          <div className="paper-panel p-6 text-sm text-[#5A544B]">
            俗信データベースを読み込んでいます…
          </div>
        }
      >
        <ZokushinClient stats={REKIHAKU_ZOKUSHIN_STATS} />
      </Suspense>
    </div>
  );
}
