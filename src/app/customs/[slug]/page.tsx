import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ExternalLink,
  History,
  MapPin,
} from 'lucide-react';
import {
  ALL_CUSTOMS,
  getCustomBySlug,
  getPrefectureByCode,
  isIndexableCustom,
} from '@/data';
import {
  CATEGORY_LABELS,
  DECLINE_REASON_LABELS,
  ORIGIN_LABELS,
  SCOPE_LABELS,
  SEASON_LABELS,
  SOURCE_TYPE_META,
} from '@/lib/labels';
import type { SourceType } from '@/types/custom';
import {
  EndangermentBadge,
  EvidenceBadge,
  SourceTypeBadge,
  VerificationBadge,
} from '@/components/StatusBadge';
import { CustomThumbnail } from '@/components/CustomThumbnail';
import { MonthlyViewsChart } from '@/components/MonthlyViewsChart';
import { ShareButtons } from '@/components/ShareButtons';
import { FeedbackPanel } from '@/components/FeedbackPanel';

export const dynamicParams = true;
export const revalidate = 86400;

export function generateStaticParams() {
  return ALL_CUSTOMS.filter(isIndexableCustom).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getCustomBySlug(slug);
  if (!item) return { title: '風習が見つかりません' };
  return {
    title: `${item.name} — ルーツ・古書出典・現代の活力`,
    description: item.summary,
    robots: isIndexableCustom(item)
      ? undefined
      : { index: false, follow: true },
    openGraph: {
      title: `${item.name}｜歳時と記憶`,
      description: item.summary,
    },
  };
}

const SOURCE_ORDER: SourceType[] = [
  'classical_book',
  'published_book',
  'academic_paper',
  'official_archive',
  'survey_report',
];

export default async function CustomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getCustomBySlug(slug);
  if (!item) notFound();

  const prefInfos =
    item.scope === 'national'
      ? []
      : item.prefectures
          .map((code) => getPrefectureByCode(code))
          .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const related = ALL_CUSTOMS.filter(
    (c) =>
      c.slug !== item.slug &&
      (c.season === item.season || c.category === item.category),
  ).slice(0, 4);

  const gap = item.metrics.awarenessPracticeGap;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A544B]">
        <Link
          href="/"
          className="inline-flex items-center gap-1 font-medium text-[#1B3554] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          風習一覧へ戻る
        </Link>
        <span>
          {SCOPE_LABELS[item.scope]} ／ {CATEGORY_LABELS[item.category]}
          {item.isImportantIntangibleFolk && ' ／ 国重要無形民俗文化財'}
        </span>
      </div>

      {/* Archive Verification Status Notice */}
      <div className="border border-[#D5CCB8] bg-[#F5F1E6]/80 px-4 py-2.5 text-[11px] leading-relaxed text-[#5A544B]">
        <strong className="text-[#1C1A17]">検証状況つきアーカイブについて：</strong>
        本サイトは検証済みデータベースではなく、各収録項目の検証状況・完成度（特集／精査済み／未精査／スタブ）を明示した編纂中のアーカイブです。活力スコアおよび存続区分は運営による<strong className="text-[#1C1A17]">推定（非公式）</strong>であり、未精査・スタブ項目では地域の実施状況を「不明」としています。
      </div>

      {/* Monograph Hero */}
      {item.isUndocumentedOnWiki && (
        <div className="border-l-4 border-l-[#1B3554] border border-[#D5CCB8] bg-[#FCFBF7] px-4 py-3 text-xs leading-relaxed text-[#1C1A17]">
          <strong className="text-[#1B3554]">古書発掘アーカイブ（Wikipedia未立項）：</strong>
          この風習は現代の Wikipedia 日本語版に単独記事が存在せず、国立国会図書館のパブリックドメイン古典籍目録（NDL Lab）から発掘された記録です。
        </div>
      )}

      {item.isCopyrightedSourceInterpreted && (
        <div className="border-l-4 border-l-[#275E43] border border-[#D5CCB8] bg-[#FCFBF7] px-4 py-3 text-xs leading-relaxed text-[#1C1A17]">
          <strong className="text-[#275E43]">公開資料の独自解釈アーカイブ：</strong>
          本項目はインターネット上に一般公開されている自治体史・文化財記録（著作権保護資料）から客観的事実（地域・時代・行事形態・継承状況）のみを抽出し、本文や画像を一切転載せず独自の文章で解説した記録です。
        </div>
      )}

      <section className="paper-panel overflow-hidden">
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <CustomThumbnail
            media={item.media}
            name={item.name}
            season={item.season}
            className="h-64 w-full md:h-full md:min-h-[320px]"
            showCredit
          />

          <div className="flex flex-col justify-between p-6 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge status={item.verificationStatus} />
                <EndangermentBadge
                  level={item.metrics.endangerment}
                  unknown={item.practiceStatusUnknown}
                />
                <EvidenceBadge level={item.metrics.evidenceLevel} />
              </div>

              <div>
                {item.reading !== item.name && (
                  <div className="text-xs text-[#5A544B]">{item.reading}</div>
                )}
                <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-3xl">
                  {item.name}
                </h1>
              </div>

              <p className="text-sm leading-relaxed text-[#5A544B]">
                {item.summary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#D5CCB8] pt-3 text-xs">
              <div className="flex items-start gap-1.5">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B53D26]" />
                <div>
                  <div className="text-[10px] text-[#5A544B]">時期・季節</div>
                  <div className="font-medium text-[#1C1A17]">
                    {SEASON_LABELS[item.season]}（{item.typicalDate}）
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B3554]" />
                <div>
                  <div className="text-[10px] text-[#5A544B]">起源・時代</div>
                  <div className="font-medium text-[#1C1A17]">
                    {item.originEra}
                  </div>
                </div>
              </div>
            </div>

            {prefInfos.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <MapPin className="h-3.5 w-3.5 text-[#275E43]" />
                {prefInfos.map((p) => (
                  <Link
                    key={p.code}
                    href={`/local/${p.code}`}
                    className="border border-[#275E43]/35 bg-[#275E43]/8 px-2 py-0.5 text-xs font-medium text-[#1F4D36] hover:bg-[#275E43]/16"
                  >
                    {p.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="border-t border-[#D5CCB8] pt-3">
              <ShareButtons
                title={item.name.replace(/（.*?）/g, '')}
                text={`${item.name}（推定スコア（非公式） ${item.metrics.totalScore}点）｜日本の風習アーカイブ「歳時と記憶」`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Score Breakdown + Rationale */}
      <section className="grid gap-6 md:grid-cols-3">
        <div className="paper-panel p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="text-xs text-[#5A544B]">
              総合活力スコア（{SCOPE_LABELS[item.scope]}基準・推定（非公式））
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-editorial text-5xl font-bold text-[#1C1A17]">
                {item.metrics.totalScore}
              </span>
              <span className="text-sm text-[#5A544B]">/ 100点</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-block border border-[#9E6A12]/40 bg-[#9E6A12]/10 px-2 py-0.5 text-[10px] font-semibold text-[#7D5209]">
                推定（非公式）
              </span>
              {item.practiceStatusUnknown && (
                <span className="inline-block border border-[#5A544B]/40 bg-[#EBE4D4] px-2 py-0.5 text-[10px] font-semibold text-[#5A544B]">
                  実施状況：不明
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-[#D5CCB8] pt-3 text-xs leading-relaxed text-[#5A544B]">
            <div className="font-bold text-[#1C1A17] mb-1">スコアの算出根拠</div>
            <p>{item.scoreRationale}</p>
            <a
              href="#feedback-panel"
              className="mt-2 inline-block text-[11px] font-semibold text-[#1B3554] hover:underline"
            >
              地元の実態・訂正を知らせる（情報提供） →
            </a>
          </div>
        </div>

        <div className="paper-panel p-5 md:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-[#D5CCB8] pb-2">
            <h2 className="font-editorial text-base font-bold text-[#1C1A17]">
              スコア内訳と「認知 × 実施」のギャップ
            </h2>
            <Link href="/sources" className="text-xs text-[#1B3554] hover:underline">
              算出式の根拠 →
            </Link>
          </div>

          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-[#1F4D36]">
                  1. リアル実施・継承度（45%）
                </span>
                <span className="font-bold text-[#1C1A17]">
                  {item.practiceStatusUnknown
                    ? `不明（暫定推定 ${item.metrics.practiceScore} / 100）`
                    : `${item.metrics.practiceScore} / 100`}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#EBE4D4]">
                <div
                  className="h-full bg-[#275E43]"
                  style={{ width: `${item.metrics.practiceScore}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-[#1B3554]">
                  2. 現代の関心・知名度（35%）
                  {item.metrics.measuredAwarenessScore !== null && (
                    <span className="ml-1.5 text-[11px] font-normal text-[#5A544B]">
                      {item.metrics.awarenessScore - item.metrics.measuredAwarenessScore >= 12
                        ? '（Wikipedia実測PV＋生活常識定着補正）'
                        : '（Wikipedia 2025年実測PV反映）'}
                    </span>
                  )}
                </span>
                <span className="font-bold text-[#1C1A17]">
                  {item.metrics.awarenessScore} / 100
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#EBE4D4]">
                <div
                  className="h-full bg-[#1B3554]"
                  style={{ width: `${item.metrics.awarenessScore}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-[#7D5209]">
                  3. 世代継承・暮らしへの浸透（20%）
                </span>
                <span className="font-bold text-[#1C1A17]">
                  {item.metrics.generationalScore} / 100
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#EBE4D4]">
                <div
                  className="h-full bg-[#9E6A12]"
                  style={{ width: `${item.metrics.generationalScore}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-[#F5F1E6] border border-[#D5CCB8] p-3 text-xs text-[#5A544B]">
            {gap >= 18 ? (
              <span>
                <strong className="text-[#7D5209]">名前先行型：</strong>
                知名度（{item.metrics.awarenessScore}）に対して実際の実施度（
                {item.metrics.practiceScore}）が低く、暮らしから離れつつあります。
              </span>
            ) : gap <= -12 ? (
              <span>
                <strong className="text-[#1F4D36]">地域密着現役型：</strong>
                全国的な知名度以上に、地域での実施（{item.metrics.practiceScore}）が強く守られています。
              </span>
            ) : (
              <span>
                知名度（{item.metrics.awarenessScore}）と実施度（
                {item.metrics.practiceScore}）が均衡して推移しています。
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Deepening Block: How it was done + Decline reasons */}
      {(item.howItWasDone || item.declineReasons.length > 0) && (
        <section className="paper-panel border-l-4 border-l-[#B53D26] p-6 space-y-4">
          {item.howItWasDone && (
            <div className="space-y-1.5">
              <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
                昔のやり方・唱え言・情景
              </h2>
              <p className="text-sm leading-[1.85] text-[#1C1A17]">
                {item.howItWasDone}
              </p>
            </div>
          )}

          {item.declineReasons.length > 0 && (
            <div className="border-t border-[#D5CCB8] pt-3 space-y-2">
              <div className="text-xs font-bold text-[#5A544B]">
                衰退・変化の主な背景
              </div>
              <div className="flex flex-wrap gap-2">
                {item.declineReasons.map((r) => (
                  <span
                    key={r}
                    className="border border-[#D5CCB8] bg-[#F5F1E6] px-2.5 py-1 text-xs font-medium text-[#1C1A17]"
                  >
                    {DECLINE_REASON_LABELS[r]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Real Classical Book OCR Body Excerpt (NDL Lab PDM) */}
      {item.classicalExcerpt && (
        <section className="paper-panel border-l-4 border-l-[#1B3554] p-6 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D5CCB8] pb-2">
            <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
              古書本文より抜粋（国立国会図書館デジタルコレクション 全文OCR・PDM）
            </h2>
            <span className="text-xs text-[#5A544B]">
              『{item.classicalExcerpt.bookTitle}』第{item.classicalExcerpt.frameNum}コマ
            </span>
          </div>
          <blockquote className="bg-[#F5F1E6]/80 border border-[#D5CCB8] p-4 font-editorial text-sm leading-[1.9] text-[#1C1A17]">
            {item.classicalExcerpt.text}
          </blockquote>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A544B]">
            <span>
              {item.classicalExcerpt.bookMeta} ／ ※著作権保護期間満了（PDM）資料の全文OCRテキスト（旧字体含む）を直接読み込んで収録しています。
            </span>
            <a
              href={item.classicalExcerpt.frameUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#1B3554] hover:underline"
            >
              この本文の原本画像を国会図書館デジタルコレクションで見る
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>
      )}

      {/* Rekihaku Folk Zokushin Enrichment */}
      {item.folkZokushinNotes && item.folkZokushinNotes.length > 0 && (
        <section className="paper-panel border-l-4 border-l-[#734A12] p-6 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D5CCB8] pb-2">
            <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
              俗信・言い伝えの記録（歴博『俗信データベース』）
            </h2>
            <Link
              href="/zokushin"
              className="text-xs font-semibold text-[#1B3554] hover:underline"
            >
              俗信・言い伝え辞典で全件検索 →
            </Link>
          </div>
          <div className="space-y-3">
            {item.folkZokushinNotes.map((note) => (
              <div
                key={note.id}
                className="border border-[#D5CCB8] bg-[#F5F1E6]/70 p-4 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-editorial text-base font-bold text-[#1C1A17]">
                    {note.headword}
                    {note.place && (
                      <span className="ml-2 text-xs font-normal text-[#5A544B]">
                        （伝承地: {note.place}）
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {note.categories.map((cat) => (
                      <span
                        key={cat}
                        className="border border-[#D5CCB8] bg-[#FCFBF7] px-2 py-0.5 text-[10px] text-[#5A544B]"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="leading-relaxed text-[#1C1A17]">{note.meaning}</p>
                <div className="text-[11px] text-[#5A544B]">
                  出典：
                  <a
                    href={note.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1B3554] hover:underline"
                  >
                    {note.sourceTitle}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rekihaku Folk Glossary Enrichment */}
      {item.folkGlossaryNotes && item.folkGlossaryNotes.length > 0 && (
        <section className="paper-panel border-l-4 border-l-[#275E43] p-6 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D5CCB8] pb-2">
            <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
              民俗語彙・伝承地の記録（歴博『民俗語彙データベース』）
            </h2>
            <Link
              href="/glossary"
              className="text-xs font-semibold text-[#1B3554] hover:underline"
            >
              民俗語彙辞典で全件検索 →
            </Link>
          </div>
          <div className="space-y-3">
            {item.folkGlossaryNotes.map((note) => (
              <div
                key={note.ti}
                className="border border-[#D5CCB8] bg-[#F5F1E6]/70 p-4 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-editorial text-base font-bold text-[#1C1A17]">
                    {note.headword}
                    {note.place && (
                      <span className="ml-2 text-xs font-normal text-[#5A544B]">
                        （伝承地: {note.place}）
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {note.categories.map((cat) => (
                      <span
                        key={cat}
                        className="border border-[#D5CCB8] bg-[#FCFBF7] px-2 py-0.5 text-[10px] text-[#5A544B]"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="leading-relaxed text-[#1C1A17]">{note.meaning}</p>
                <div className="text-[11px] text-[#5A544B]">
                  出典：
                  <a
                    href={note.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1B3554] hover:underline"
                  >
                    {note.sourceTitle}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Real Wikipedia Monthly Pageviews */}
      {item.wikiPageviews && (
        <MonthlyViewsChart pageviews={item.wikiPageviews} />
      )}

      {/* Batch-Cached Status Report */}
      <section className="paper-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-2">
          <h2 className="font-editorial text-base font-bold text-[#1C1A17]">
            現代の実施動向レポート（定期キャッシュ配信）
          </h2>
          <span className="text-[11px] text-[#5A544B]">
            更新日: {item.realtimePulse.updatedAt}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#1C1A17]">
          {item.realtimePulse.summary}
        </p>
        <div className="grid gap-3 pt-1 text-xs sm:grid-cols-2">
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/70 p-3">
            <div className="font-semibold text-[#5A544B]">現在の実施状況</div>
            <div className="mt-1 text-[#1C1A17]">
              {item.realtimePulse.eventStatus}
            </div>
          </div>
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/70 p-3">
            <div className="font-semibold text-[#5A544B]">検索・関心の動き</div>
            <div className="mt-1 text-[#1C1A17]">
              {item.realtimePulse.searchTrendNote}
            </div>
          </div>
        </div>
      </section>

      {/* Roots & Historical Timeline */}
      <section className="paper-panel p-6 space-y-5">
        <div className="space-y-1 border-b border-[#D5CCB8] pb-3">
          <div className="text-xs font-semibold text-[#1B3554]">
            系統：{ORIGIN_LABELS[item.originType]}
          </div>
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            ルーツと歴史的変遷
          </h2>
        </div>

        <p className="text-sm leading-[1.85] text-[#1C1A17]">
          {item.rootsSummary}
        </p>

        <div className="space-y-3 border-l border-[#1C1A17]/30 pl-4">
          {item.timeline.map((entry, idx) => (
            <div key={idx} className="relative">
              <span className="absolute -left-[20px] top-1.5 h-2 w-2 rounded-full bg-[#1B3554]" />
              <div className="text-xs font-bold text-[#1B3554]">
                {entry.era}
              </div>
              <div className="mt-0.5 text-sm text-[#5A544B]">
                {entry.description}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Citations & External Archive Links */}
      <section className="paper-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#1B3554]" />
            <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
              出典・参考文献アーカイブ（{item.sources.length}件）
            </h2>
          </div>
          <span className="text-xs text-[#5A544B]">
            古典籍・市販事典・J-STAGE論文・国会図書館・ジャパンサーチ統合
          </span>
        </div>

        <div className="space-y-4">
          {SOURCE_ORDER.map((srcType) => {
            const group = item.sources.filter((s) => s.type === srcType);
            if (group.length === 0) return null;
            return (
              <div key={srcType} className="space-y-2">
                <div className="flex items-center gap-2">
                  <SourceTypeBadge type={srcType} />
                  <span className="text-xs text-[#5A544B]">
                    {SOURCE_TYPE_META[srcType].label}（{group.length}件）
                  </span>
                </div>

                <div className="grid gap-2.5">
                  {group.map((src, i) => (
                    <div
                      key={`${src.title}-${i}`}
                      className="border border-[#D5CCB8] bg-[#F5F1E6]/65 p-3.5 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="font-bold text-[#1C1A17] text-sm">
                          {src.title}
                        </div>
                        {src.isAutoCollected && (
                          <span className="border border-[#275E43]/30 bg-[#275E43]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#1F4D36]">
                            公開API実在確認済
                          </span>
                        )}
                      </div>
                      <div className="text-[#5A544B]">
                        {[src.author, src.publisherOrJournal, src.yearOrEra]
                          .filter(Boolean)
                          .join(' ／ ')}
                      </div>
                      {src.excerpt && (
                        <p className="text-[#1C1A17]/85 leading-relaxed pt-0.5">
                          {src.excerpt}
                        </p>
                      )}
                      {src.url && (
                        <div className="pt-1">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#1B3554] hover:underline"
                          >
                            <span>典拠ページを開く</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border border-[#D5CCB8] bg-[#FCFBF7] p-4 space-y-2">
          <div className="text-xs font-bold text-[#1C1A17]">
            外部アーカイブでさらに原典・図版を調べる
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {item.ndlFrameUrl && (
              <a
                href={item.ndlFrameUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-[#B53D26]/45 bg-[#B53D26]/8 px-3 py-1.5 font-semibold text-[#9B2F1B] hover:bg-[#B53D26]/15"
              >
                国立国会図書館デジタルコレクションの該当コマを開く
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <a
              href={`https://dl.ndl.go.jp/search/searchResult?keyword=${encodeURIComponent(item.ndlQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#1B3554]/35 px-3 py-1.5 text-[#1B3554] hover:bg-[#1B3554]/8"
            >
              国立国会図書館デジタルコレクション
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://www.jstage.jst.go.jp/result/global/-char/ja?globalSearchKey=${encodeURIComponent(item.jstageQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#275E43]/35 px-3 py-1.5 text-[#1F4D36] hover:bg-[#275E43]/8"
            >
              J-STAGE 学術論文検索
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://jpsearch.go.jp/csearch/jps-cross?csid=jps-cross&keyword=${encodeURIComponent(item.name.replace(/（.*?）/g, ''))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#9E6A12]/40 px-3 py-1.5 text-[#7D5209] hover:bg-[#9E6A12]/8"
            >
              ジャパンサーチ（図版・文化財）
              <ExternalLink className="h-3 w-3" />
            </a>
            {item.wikipediaUrl && (
              <a
                href={item.wikipediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-[#D5CCB8] px-3 py-1.5 text-[#5A544B] hover:bg-[#EBE4D4]"
              >
                Wikipedia 日本語版
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Safe 2-Stage Feedback */}
      <FeedbackPanel slug={item.slug} customName={item.name} />

      {/* Related */}
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
            同じ季節・分類の風習
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/customs/${r.slug}`}
                className="paper-panel p-4 transition hover:border-[#1C1A17]"
              >
                <div className="flex items-center justify-between gap-1">
                  <EndangermentBadge level={r.metrics.endangerment} />
                  <span className="font-editorial text-xs font-bold text-[#1C1A17]">
                    {r.metrics.totalScore}点
                  </span>
                </div>
                <div className="mt-2 font-editorial text-sm font-bold text-[#1C1A17]">
                  {r.name}
                </div>
                <div className="mt-1 text-[11px] text-[#5A544B]">
                  {r.typicalDate}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
