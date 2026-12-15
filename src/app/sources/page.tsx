import Link from 'next/link';
import type { Metadata } from 'next';
import { BookOpen, Cpu, Database, Scale } from 'lucide-react';
import {
  REKIHAKU_GLOSSARY_STATS,
  REKIHAKU_ZOKUSHIN_STATS,
  getAllCollectedSourcesByType,
  getArchiveStats,
} from '@/data';
import { RECOMMENDED_COMMERCIAL_BOOKS, VERIFIED_BOOKS } from '@/data/reference-books';
import { SOURCE_TYPE_META } from '@/lib/labels';
import { SourceTypeBadge } from '@/components/StatusBadge';

export const metadata: Metadata = {
  title: '出典カタログ・スコア算出設計',
  description:
    '日本の風習アーカイブにおける収録規模、スコア算出基準、実測データの取り扱い、古典籍・市販書籍・論文・ジャパンサーチPDMの典拠体系を解説します。',
};

export default function SourcesPage() {
  const stats = getArchiveStats();
  const byType = getAllCollectedSourcesByType();
  const classicalBooks = Object.values(VERIFIED_BOOKS).filter(
    (b) => b.type === 'classical_book',
  );

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
      <section className="border-b border-[#D5CCB8] pb-6 space-y-3">
        <div className="text-xs tracking-[0.2em] text-[#5A544B]">
          METHODOLOGY &amp; BIBLIOGRAPHY
        </div>
        <h1 className="font-editorial text-2xl font-bold text-[#1C1A17] sm:text-4xl">
          出典カタログ・スコア設計方針
        </h1>
        <p className="text-sm leading-relaxed text-[#5A544B]">
          「何が知られ、何が忘れ去られようとしているのか」を透明な根拠で示すため、収録データの内訳・算出式・実測データの制約・実在文献のみに基づく出典管理を公開しています。
        </p>

        {/* Moved Archive Metrics cleanly here instead of SaaS KPI cards on / */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <div className="paper-panel p-4">
            <div className="text-[11px] text-[#5A544B]">総収録風習数</div>
            <div className="font-editorial text-2xl font-bold text-[#1C1A17]">
              {stats.totalCustoms}件
            </div>
            <div className="text-[10px] text-[#5A544B]">
              深掘り・解釈 {stats.featuredCount + stats.editorialImportedCount} ／ 目録 {stats.catalogCount} ／ 古書 {stats.ndlPdmCount} ／ 公開資料 {stats.interpretedPublicCount}
            </div>
          </div>
          <div className="paper-panel p-4">
            <div className="text-[11px] text-[#5A544B]">古書本文OCR・文化財</div>
            <div className="font-editorial text-2xl font-bold text-[#1B3554]">
              {stats.withClassicalBodyCount}件
            </div>
            <div className="text-[10px] text-[#5A544B]">
              本文抜粋済 ／ Wiki未立項 {stats.undocumentedOnWikiCount} ／ 国指定 {stats.importantFolkCount}
            </div>
          </div>
          <div className="paper-panel p-4">
            <div className="text-[11px] text-[#5A544B]">Wikipedia 2025年PV</div>
            <div className="font-editorial text-2xl font-bold text-[#275E43]">
              {stats.measuredPvCount}件
            </div>
            <div className="text-[10px] text-[#5A544B]">
              写真・PDM図版 {stats.withPhotoCount}件
            </div>
          </div>
          <div className="paper-panel p-4">
            <div className="text-[11px] text-[#5A544B]">収録出典総数</div>
            <div className="font-editorial text-2xl font-bold text-[#B53D26]">
              {stats.totalSourcesCount}件
            </div>
            <div className="text-[10px] text-[#5A544B]">
              論文 {stats.jstagePapersCount} ／ 国会図書館 {stats.ndlBooksCount}
            </div>
          </div>
        </div>
      </section>

      {/* Scoring Formula */}
      <section className="paper-panel p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#D5CCB8] pb-3">
          <Scale className="h-5 w-5 text-[#1B3554]" />
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            活力スコア（0〜100点）の算出ルール
          </h2>
        </div>

        <div className="border border-[#D5CCB8] bg-[#F5F1E6] p-4 font-mono text-xs sm:text-sm text-[#1C1A17]">
          総合活力スコア ＝ リアル実施・継承度 × 45% ＋ 現代の関心・知名度 × 35% ＋ 世代継承度 × 20%
        </div>

        <div className="grid gap-4 md:grid-cols-3 text-xs leading-relaxed text-[#5A544B]">
          <div className="space-y-1">
            <div className="font-bold text-[#1F4D36]">① リアル実施・継承度 (45%)</div>
            <p>
              話題性だけでなく「実際に暮らしや地域で毎年行われているか」を最も重視。博報堂生活総研「生活定点」などの実施率や、保存会・自治体の開催継続状況を反映します。
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-[#1B3554]">② 現代の関心・知名度 (35%)</div>
            <p>
              Wikimedia Pageviews API で取得した <strong>2025年 Wikipedia 日本語版年間実測PV</strong>（現在 {stats.measuredPvCount}/{stats.totalCustoms} 件で実測反映）を対数正規化し、文献評価と統合しています。なお、「お年玉」「初詣」「雑煮」「花見」のように生活常識として完全に定着している風習ほど、あえて事典で意味を検索されない「常識飽和」が起きるため、検索数の落ち着きを知名度不足と誤認しないよう実施度・生活認知度を下限フロアとして補正統合しています。
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-[#7D5209]">③ 世代継承・浸透度 (20%)</div>
            <p>
              高齢者のみに留まっているか、子ども・若年層・保育や地域行事を通じて次の世代へ引き継がれているかを評価します。
            </p>
          </div>
        </div>

        <div className="border-t border-[#D5CCB8] pt-3 text-xs text-[#5A544B] space-y-1">
          <p>
            <strong>全国版とローカル版の分離評価：</strong>
            沖縄の「清明祭」のように特定地域で極めて現役な行事が全国人口比で過小評価されないよう、全国共通行事と地域固有行事は母集団・PV正規化スケールを分けて算出しています。
          </p>
          <p>
            <strong>統計調査の制約の明記：</strong>
            博報堂生活総研「生活定点」は訪問留置法（約2,200〜3,000名規模）で高い時系列信頼性を持ちますが、調査地域が首都40km圏・阪神30km圏の都市部限定かつ主要全国行事が対象であるため、地方民俗には文献・保存状況・Wikipedia PVを組み合わせています。
          </p>
        </div>
      </section>

      {/* AI Cost-safe policy */}
      <section className="paper-panel p-6 space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D5CCB8] pb-3">
          <Cpu className="h-5 w-5 text-[#B53D26]" />
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            コスト安全な AI 動向更新と公開 API 連携
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#5A544B]">
          一般閲覧者がボタンを押すたびに外部 LLM API を呼び出す構成は、アクセス集中時に利用料が膨らむリスクがあります。本サイトでは、全データを静的にキャッシュ配信し、運営側の定期バッチ（<code className="bg-[#EBE4D4] px-1">npm run enrich:data</code> / <code className="bg-[#EBE4D4] px-1">npm run harvest:catalog</code> および認証付き Cron）でのみ更新する設計を採用しています。
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-5">
          {(Object.keys(byType) as Array<keyof typeof byType>).map((t) => (
            <div key={t} className="border border-[#D5CCB8] bg-[#FCFBF7] p-3 text-center">
              <SourceTypeBadge type={t} />
              <div className="mt-2 font-editorial text-xl font-bold text-[#1C1A17]">
                {byType[t]}
                <span className="ml-0.5 text-xs font-normal">件</span>
              </div>
              <div className="text-[10px] text-[#5A544B]">
                {SOURCE_TYPE_META[t].label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Classical Books */}
      <section className="paper-panel p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#D5CCB8] pb-3">
          <Database className="h-5 w-5 text-[#1B3554]" />
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            主な古典籍・基礎古書（国立国会図書館デジタルコレクション等で閲覧可能）
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {classicalBooks.map((book) => (
            <div
              key={book.title}
              className="border border-[#D5CCB8] bg-[#F5F1E6]/65 p-4 text-xs space-y-1"
            >
              <div className="font-editorial text-base font-bold text-[#1C1A17]">
                {book.title}
              </div>
              <div className="text-[#5A544B]">
                {book.author} ／ {book.yearOrEra}
              </div>
              <p className="text-[#1C1A17]/85 leading-relaxed">{book.excerpt}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Tier Legal & Source Architecture */}
      <section className="paper-panel p-6 space-y-3">
        <h2 className="font-editorial text-xl font-bold text-[#1C1A17] border-b border-[#D5CCB8] pb-2">
          資料種別ごとの法的取り扱いとデータ拡充の3階層
        </h2>
        <div className="grid gap-4 md:grid-cols-3 text-xs leading-relaxed text-[#5A544B]">
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/65 p-4 space-y-1.5">
            <div className="font-bold text-[#1B3554]">
              1. PDM古書（全文OCR読み込み：{stats.withClassicalBodyCount}件）
            </div>
            <p>
              次世代デジタルライブラリー（NDL Lab）で保護期間満了（PDM）として公開されている戦前の民俗書・歳時記（『諸國年中行事』『諸国風俗問状答』等）は、<strong>全文OCRテキストZIPまで直接読み込み</strong>、原文抜粋・開催地域・実施月を抽出しています（発掘 {stats.ndlPdmCount}件のうち <strong>{stats.undocumentedOnWikiCount}件</strong> は Wikipedia 未立項）。
            </p>
          </div>
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/65 p-4 space-y-1.5">
            <div className="font-bold text-[#275E43]">
              2. 一般公開の著作権保護資料（事実抽出＋独自解釈：{stats.editorialImportedCount + stats.interpretedPublicCount}件）
            </div>
            <p>
              インターネット上で公開されている著作権保護下の名著目次（武田久吉『農村の年中行事』・柳田國男『年中行事』等の公開目次から36件を独自執筆、編集部収録計 {stats.editorialImportedCount}件）および自治体史・地域文化財記録（ジャパンサーチ経由 {stats.interpretedPublicCount}件）については、<strong>本文表現や画像を一切転載・直リンクせず</strong>、客観的事実（地域・時代・行事形態・継承状況）のみを抽出して100%独自の解説文と出典リンクで構成しています。
            </p>
          </div>
          <div className="border border-[#D5CCB8] bg-[#F5F1E6]/65 p-4 space-y-1.5">
            <div className="font-bold text-[#B53D26]">
              3. アクセス制限・個人送信資料（自動読取なし）
            </div>
            <p>
              国立国会図書館デジタルコレクションの「個人送信限定」資料（『全国年中行事辞典』等）や、NDL Lab で全文APIが <code className="bg-[#EBE4D4] px-1">HTTP 403</code> 制限されている著作権保護書籍の本文については、アクセス制御を尊重し自動取得は一切行いません。
            </p>
          </div>
        </div>
      </section>

      {/* Rekihaku Folk Glossary DB Layer */}
      <section className="paper-panel p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#275E43]" />
            <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
              別レイヤー：国立歴史民俗博物館「民俗語彙データベース」連携
            </h2>
          </div>
          <Link
            href="/glossary"
            className="text-xs font-semibold text-[#1B3554] hover:underline"
          >
            民俗語彙辞典（/glossary）を開く →
          </Link>
        </div>
        <p className="text-xs leading-relaxed text-[#5A544B]">
          国立歴史民俗博物館『民俗語彙データベース』（平凡社『綜合日本民俗語彙』に基づく全32分類・計{' '}
          <strong>{REKIHAKU_GLOSSARY_STATS.totalCount.toLocaleString()}</strong>
          語）を直接取得し、既存の風習ページと一致した語彙（
          <strong>{REKIHAKU_GLOSSARY_STATS.mergedGlossaryCount.toLocaleString()}</strong>
          語 →{' '}
          <strong>{REKIHAKU_GLOSSARY_STATS.enrichedCustomsCount.toLocaleString()}</strong>
          件の風習）は既存風習の「民俗語彙・伝承地の記録」および出典として統合しました。全語彙は{' '}
          <Link href="/glossary" className="font-semibold text-[#1B3554] hover:underline">
            民俗語彙辞典
          </Link>
          にて分類Ⅰ（32分類）・都道府県・50音・フリーワードで検索できます。
        </p>
      </section>

      {/* Rekihaku Zokushin DB Layer */}
      <section className="paper-panel p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CCB8] pb-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#734A12]" />
            <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
              別レイヤー：国立歴史民俗博物館「俗信データベース」連携
            </h2>
          </div>
          <Link
            href="/zokushin"
            className="text-xs font-semibold text-[#1B3554] hover:underline"
          >
            俗信・言い伝え辞典（/zokushin）を開く →
          </Link>
        </div>
        <p className="text-xs leading-relaxed text-[#5A544B]">
          国立歴史民俗博物館『俗信データベース』（動植物編・身体・病編、計{' '}
          <strong>{REKIHAKU_ZOKUSHIN_STATS.totalCount.toLocaleString()}</strong>
          件）を直接取得し、既存の風習と関連する俗信（
          <strong>{REKIHAKU_ZOKUSHIN_STATS.mergedZokushinCount.toLocaleString()}</strong>
          件 →{' '}
          <strong>{REKIHAKU_ZOKUSHIN_STATS.enrichedCustomsCount.toLocaleString()}</strong>
          件の風習）は各風習ページの「俗信・言い伝えの記録」および出典として統合しました。全件は{' '}
          <Link href="/zokushin" className="font-semibold text-[#1B3554] hover:underline">
            俗信・言い伝え辞典
          </Link>
          にて編別・伝承地（都道府県）・呼称50音・フリーワードで検索できます。
        </p>
      </section>

      {/* Recommended Commercial Books */}
      <section className="paper-panel p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#D5CCB8] pb-3">
          <BookOpen className="h-5 w-5 text-[#6B4C35]" />
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            参考文献・市販の信頼できる民俗学書籍・事典
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {RECOMMENDED_COMMERCIAL_BOOKS.map((book) => (
            <div
              key={book.id}
              className="border border-[#D5CCB8] bg-[#FCFBF7] p-4 text-xs space-y-1.5"
            >
              <div className="font-editorial text-base font-bold text-[#1C1A17]">
                『{book.title}』
              </div>
              <div className="font-medium text-[#6B4C35]">
                {book.author} ／ {book.publisher}
              </div>
              <p className="text-[#5A544B] leading-relaxed">{book.point}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="policy" className="paper-panel scroll-mt-20 p-6 space-y-4">
        <div className="border-b border-[#D5CCB8] pb-3">
          <h2 className="font-editorial text-xl font-bold text-[#1C1A17]">
            免責事項・著作権・訂正依頼・プライバシー方針
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 text-xs leading-relaxed text-[#5A544B]">
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">1. スコアと記述の免責（検証状況つきアーカイブ）</div>
            <p>
              本サイトは検証済みデータベースではなく、各収録項目の検証状況・完成度（特集／精査済み／未精査／スタブ）を明示した編纂中のアーカイブです。活力スコア・存続区分（盛行／継続／減少／希少）は公開統計・Wikipedia 実測 PV・保存会や自治体史等の記録をもとに算出した<strong className="text-[#1C1A17]">推定（非公式）</strong>の参考指標であり、特定の地域文化の価値や優劣を定めるものではありません。未精査・スタブ項目では地域の実施状況を「不明」と表示しています。
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">2. 著作権・引用・画像ライセンス</div>
            <p>
              古書抜粋はパブリックドメイン（PDM）資料から取得し、掲載写真は Wikimedia Commons / ジャパンサーチ PDM 等の再利用可能な図版に限定して出典を明記しています。一般公開の著作権保護資料については本文・画像を転載せず、客観的事実のみを参照した独自解説と著作権法第32条に準拠した典拠明記で運用しています。なお、再利用可能な写真・図版が存在しない項目には象徴的な「AI生成イメージ（実際の写真ではありません）」を表示し、実写図版と明確に区別しています。
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">3. 出典の訂正・削除依頼窓口</div>
            <p>
              記述や開催時期の誤り、地域実態との相違、著作権・図版表記に関するご指摘がある場合は、各風習ページの「情報提供・修正依頼を送る」フォームよりお知らせください。運営にて典拠を確認のうえ、速やかに修正・非公開化等の対応を行います。
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">4. プライバシーとデータ保存</div>
            <p>
              本サイトは広告目的の追跡 Cookie や外部行動トラッキングを使用していません。各風習ページの「1クリック記憶投票」は閲覧者のブラウザ内（<code className="bg-[#EBE4D4] px-1">localStorage</code>）にのみ保存され、情報提供フォームの送信内容は記事・出典の改善確認のみに利用します。
            </p>
          </div>
        </div>
      </section>

      <div className="text-center">
        <Link
          href="/"
          className="inline-block border border-[#1C1A17] bg-[#1C1A17] px-6 py-2.5 text-xs font-semibold text-[#FCFBF7] hover:bg-[#3A352E]"
        >
          風習一覧に戻る
        </Link>
      </div>
    </div>
  );
}
