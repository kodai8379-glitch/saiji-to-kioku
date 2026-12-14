import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import {
  ALL_CUSTOMS,
  PREFECTURES,
  REKIHAKU_GLOSSARY_STATS,
  getAllCustomsForPrefecture,
  getPrefectureByCode,
} from '@/data';
import { SEASON_LABELS } from '@/lib/labels';
import { EndangermentBadge } from '@/components/StatusBadge';
import { CustomThumbnail } from '@/components/CustomThumbnail';

export function generateStaticParams() {
  return PREFECTURES.map((p) => ({ prefecture: p.code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ prefecture: string }>;
}): Promise<Metadata> {
  const { prefecture } = await params;
  const info = getPrefectureByCode(prefecture);
  if (!info) return { title: '地域が見つかりません' };
  return {
    title: `${info.name}の風習と地域差`,
    description: `${info.name}（${info.regionName}）に受け継がれる郷土風習・重要無形民俗文化財・消えゆく伝承と、お雑煮・節分・お盆の地域差を解説します。`,
  };
}

export default async function PrefectureDetailPage({
  params,
}: {
  params: Promise<{ prefecture: string }>;
}) {
  const { prefecture } = await params;
  const pref = getPrefectureByCode(prefecture);
  if (!pref) notFound();

  const { local, national } = getAllCustomsForPrefecture(pref.code);
  const glossaryPrefCount =
    REKIHAKU_GLOSSARY_STATS.prefectures.find((p) => p.code === pref.code)?.count ?? 0;
  const neighbors = PREFECTURES.filter(
    (p) => p.region === pref.region && p.code !== pref.code,
  );

  const fadingNational = national
    .filter(
      (c) =>
        c.metrics.endangerment === 'endangered' ||
        c.metrics.endangerment === 'declining',
    )
    .slice(0, 5);

  const regionalNeighborsCustoms = ALL_CUSTOMS.filter(
    (c) =>
      c.scope !== 'national' &&
      !c.prefectures.includes(pref.code) &&
      c.prefectures.some((pc) => neighbors.some((n) => n.code === pc)),
  ).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A544B]">
        <Link
          href="/local"
          className="inline-flex items-center gap-1 font-medium text-[#1B3554] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          47都道府県索引へ戻る
        </Link>
        <span>
          {pref.regionName} ／ コード {pref.code}
        </span>
      </div>

      {/* Editorial Prefecture Header */}
      <section className="border-b border-[#1C1A17] pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="text-xs tracking-[0.18em] text-[#B53D26] font-bold">
              あなたの街の記憶 ／ {pref.regionName}
            </div>
            <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
              {pref.name}の風習
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#5A544B]">
              {pref.regionalDifferences.localNote}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="paper-panel px-5 py-3 text-center">
              <div className="text-[11px] text-[#5A544B]">収録風習・文化財</div>
              <div className="font-editorial text-2xl font-bold text-[#1C1A17]">
                {local.length}
                <span className="ml-0.5 text-xs font-normal text-[#5A544B]">件</span>
              </div>
            </div>
            {glossaryPrefCount > 0 && (
              <Link
                href={`/glossary?pref=${pref.code}`}
                className="paper-panel px-5 py-3 text-center transition hover:border-[#1B3554]"
              >
                <div className="text-[11px] text-[#5A544B]">歴博 民俗語彙</div>
                <div className="font-editorial text-2xl font-bold text-[#1B3554]">
                  {glossaryPrefCount.toLocaleString()}
                  <span className="ml-0.5 text-xs font-normal text-[#5A544B]">語 →</span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Local Customs */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
          {pref.name}に伝わる固有・郷土風習
        </h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {local.map((item) => (
            <Link
              key={item.id}
              href={`/customs/${item.slug}`}
              className="paper-panel group flex flex-col overflow-hidden transition hover:border-[#1C1A17]"
            >
              <CustomThumbnail
                media={item.media}
                name={item.name}
                season={item.season}
                className="h-40 w-full"
              />
              <div className="flex flex-1 flex-col justify-between p-4 space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <EndangermentBadge level={item.metrics.endangerment} />
                    <span className="font-editorial text-base font-bold text-[#1C1A17]">
                      {item.metrics.totalScore}点
                    </span>
                  </div>
                  <h3 className="font-editorial text-base font-bold text-[#1C1A17] group-hover:text-[#1B3554]">
                    {item.name}
                  </h3>
                  <div className="text-[11px] text-[#5A544B]">
                    {SEASON_LABELS[item.season]} ／ {item.typicalDate}
                    {item.isImportantIntangibleFolk && ' ／ 国重要無形民俗文化財'}
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-[#5A544B]">
                    {item.summary}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#D5CCB8] pt-2 text-[11px] text-[#5A544B]">
                  <span>出典 {item.sources.length}件</span>
                  <span className="font-medium text-[#1B3554]">詳細を読む →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Regional Differences */}
      <section className="paper-panel p-6 space-y-4">
        <h2 className="font-editorial text-lg font-bold text-[#1C1A17] border-b border-[#D5CCB8] pb-2">
          全国行事の「{pref.name}ならではのローカル差」
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/60 p-4">
            <div className="text-xs font-bold text-[#1B3554]">お正月のお雑煮</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#1C1A17]">
              {pref.regionalDifferences.ozoni}
            </p>
          </div>
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/60 p-4">
            <div className="text-xs font-bold text-[#1B3554]">節分の豆まき</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#1C1A17]">
              {pref.regionalDifferences.setsubunBeans}
            </p>
          </div>
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/60 p-4">
            <div className="text-xs font-bold text-[#1B3554]">お盆の時期</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#1C1A17]">
              {pref.regionalDifferences.obonTiming}
            </p>
          </div>
        </div>
      </section>

      {/* Fading National + Neighbors */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="paper-panel p-5 space-y-3">
          <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
            かつて全国にあり、忘れられつつある風習
          </h3>
          <div className="divide-y divide-[#D5CCB8]">
            {fadingNational.map((c) => (
              <Link
                key={c.id}
                href={`/customs/${c.slug}`}
                className="flex items-center justify-between py-2.5 text-xs hover:text-[#1B3554]"
              >
                <span className="font-semibold">{c.name}</span>
                <EndangermentBadge level={c.metrics.endangerment} />
              </Link>
            ))}
          </div>
        </div>

        <div className="paper-panel p-5 space-y-3">
          <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
            {pref.regionName}の近隣エリアの風習
          </h3>
          <div className="divide-y divide-[#D5CCB8]">
            {regionalNeighborsCustoms.map((c) => (
              <Link
                key={c.id}
                href={`/customs/${c.slug}`}
                className="flex items-center justify-between py-2.5 text-xs hover:text-[#1B3554]"
              >
                <span className="font-semibold">{c.name}</span>
                <EndangermentBadge level={c.metrics.endangerment} />
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-2">
            {neighbors.map((n) => (
              <Link
                key={n.code}
                href={`/local/${n.code}`}
                className="border border-[#D5CCB8] px-2.5 py-0.5 text-[11px] text-[#5A544B] hover:border-[#1C1A17] hover:text-[#1C1A17]"
              >
                {n.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
