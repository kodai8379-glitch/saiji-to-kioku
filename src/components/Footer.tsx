import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#D5CCB8] bg-[#EBE4D4]/55 py-10 text-xs text-[#5A544B]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-xl space-y-2.5">
          <div className="font-editorial text-base font-bold tracking-wider text-[#1C1A17]">
            歳時と記憶 — 日本の風習アーカイブ
          </div>
          <p className="leading-relaxed">
            日本各地でいま息づく風習と、忘れ去られようとしている民俗の記録を、
            古典籍・市販民俗事典・J-STAGE 学術論文・国立国会図書館・ジャパンサーチ PDM 資料・Wikipedia 閲覧実測値から編纂した文化誌アーカイブです。
          </p>
          <p className="text-[11px] text-[#5A544B]/85">
            本サイトは検証済みデータベースではなく、各収録項目の検証状況・完成度（特集／精査済み／未精査／スタブ）を明示した編纂中のアーカイブです。スコア・存続区分は運営による推定（非公式）であり、未精査・スタブ項目では実施状況を「不明」としています。AIによる動向調査は運営側バッチで事前更新・キャッシュ配信されており、閲覧者操作による外部 LLM 課金は発生しません。
          </p>
        </div>

        <div className="flex flex-wrap gap-8 text-xs">
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">目次</div>
            <ul className="space-y-1">
              <li>
                <Link href="/" className="hover:text-[#1B3554] hover:underline">
                  風習一覧・マトリクス
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-[#1B3554] hover:underline">
                  月別・歳時記暦
                </Link>
              </li>
              <li>
                <Link href="/local" className="hover:text-[#1B3554] hover:underline">
                  あなたの街の風習（47都道府県）
                </Link>
              </li>
              <li>
                <Link href="/glossary" className="hover:text-[#1B3554] hover:underline">
                  民俗語彙辞典（歴博DB）
                </Link>
              </li>
              <li>
                <Link href="/zokushin" className="hover:text-[#1B3554] hover:underline">
                  俗信・言い伝え辞典（歴博DB）
                </Link>
              </li>
              <li>
                <Link href="/sources" className="hover:text-[#1B3554] hover:underline">
                  出典カタログ・スコア算出設計
                </Link>
              </li>
              <li>
                <Link href="/sources#policy" className="hover:text-[#1B3554] hover:underline">
                  免責・著作権・訂正方針
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#1C1A17]">参照アーカイブ</div>
            <ul className="space-y-1">
              <li>国立国会図書館サーチ / デジタルコレクション</li>
              <li>ジャパンサーチ (PDM パブリックドメイン資料)</li>
              <li>J-STAGE 学術論文検索 API</li>
              <li>Wikimedia Commons / Pageviews API</li>
              <li>博報堂生活総研「生活定点」参照</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
