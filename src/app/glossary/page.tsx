import { Suspense } from 'react';
import type { Metadata } from 'next';
import { REKIHAKU_GLOSSARY_STATS } from '@/data';
import { GlossaryClient } from '@/components/GlossaryClient';

export const metadata: Metadata = {
  title: '民俗語彙辞典（歴博『民俗語彙データベース』）',
  description:
    '国立歴史民俗博物館『民俗語彙データベース』（『綜合日本民俗語彙』全32分類）の収録語彙を、分類・都道府県・50音・フリーワードで横断検索できます。',
};

export default function GlossaryPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <section className="border-b border-[#1C1A17] pb-6 space-y-3">
        <div className="text-xs font-bold tracking-[0.2em] text-[#275E43]">
          FOLK VOCABULARY DICTIONARY ／ 歴博『民俗語彙データベース』
        </div>
        <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
          民俗語彙辞典（綜合日本民俗語彙）
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#5A544B]">
          国立歴史民俗博物館が公開する『民俗語彙データベース』（原典：柳田國男監修・平凡社『綜合日本民俗語彙』）全32分類・計{' '}
          <strong className="text-[#1C1A17]">
            {REKIHAKU_GLOSSARY_STATS.totalCount.toLocaleString()}
          </strong>
          語を収録した別レイヤー辞典です。既存の風習アーカイブと一致した{' '}
          <strong className="text-[#1C1A17]">
            {REKIHAKU_GLOSSARY_STATS.mergedGlossaryCount.toLocaleString()}
          </strong>
          語は、各風習ページの説明・出典にも統合されています。
        </p>
      </section>

      <Suspense
        fallback={
          <div className="paper-panel p-6 text-sm text-[#5A544B]">
            語彙辞典を読み込んでいます…
          </div>
        }
      >
        <GlossaryClient stats={REKIHAKU_GLOSSARY_STATS} />
      </Suspense>
    </div>
  );
}
