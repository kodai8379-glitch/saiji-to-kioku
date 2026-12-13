import type { WikiPageviews } from '@/types/custom';

export function MonthlyViewsChart({ pageviews }: { pageviews: WikiPageviews }) {
  const maxVal = Math.max(...pageviews.monthlyViews, 1);

  return (
    <div className="paper-panel p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D5CCB8] pb-3">
        <div>
          <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
            Wikipedia 月別検索・閲覧推移（2025年実測）
          </h3>
          <p className="text-xs text-[#5A544B]">
            年間合計 {pageviews.totalViews.toLocaleString('ja-JP')} PV ／ 最も関心が高まる月：
            <strong className="text-[#B53D26]">{pageviews.peakMonth}月</strong>
          </p>
        </div>
        <span className="text-[11px] text-[#5A544B]">
          出典: Wikimedia Pageviews API
        </span>
      </div>

      <div className="grid grid-cols-12 items-end gap-1.5 pt-4 h-36">
        {pageviews.monthlyViews.map((views, idx) => {
          const month = idx + 1;
          const pct = Math.max(4, Math.round((views / maxVal) * 100));
          const isPeak = month === pageviews.peakMonth;
          return (
            <div
              key={month}
              className="flex h-full flex-col items-center justify-end gap-1"
              title={`${month}月: ${views.toLocaleString('ja-JP')} PV`}
            >
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full transition-all ${
                    isPeak ? 'bg-[#B53D26]' : 'bg-[#1B3554]/75'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span
                className={`text-[10px] ${
                  isPeak ? 'font-bold text-[#B53D26]' : 'text-[#5A544B]'
                }`}
              >
                {month}月
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
