'use client';

import { useEffect, useState } from 'react';
import { PREFECTURES } from '@/data/prefectures';

type PollKey = 'know' | 'done' | 'alive';

interface PollCounts {
  know: number;
  done: number;
  alive: number;
}

const POLL_OPTIONS: { key: PollKey; label: string; sub: string }[] = [
  { key: 'know', label: '名前を知っている', sub: '見聞きした記憶がある' },
  { key: 'done', label: '体験したことがある', sub: '子どもの頃や家庭で行った' },
  { key: 'alive', label: '地元で今も続いている', sub: '身近な地域・家庭で現役' },
];

export function FeedbackPanel({
  slug,
  customName,
}: {
  slug: string;
  customName: string;
}) {
  const storageKey = `saiji_poll_${slug}`;
  const [voted, setVoted] = useState<Record<PollKey, boolean>>({
    know: false,
    done: false,
    alive: false,
  });
  const [counts, setCounts] = useState<PollCounts>({ know: 0, done: 0, alive: 0 });

  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState('still_active');
  const [prefCode, setPrefCode] = useState('13');
  const [note, setNote] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [website, setWebsite] = useState('');
  const [submitState, setSubmitState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [submitMsg, setSubmitMsg] = useState('');

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#feedback-panel') {
        setReportOpen(true);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setVoted(parsed);
        setCounts({
          know: parsed.know ? 1 : 0,
          done: parsed.done ? 1 : 0,
          alive: parsed.alive ? 1 : 0,
        });
      }
    } catch {
      // ignore localStorage errors
    }
  }, [storageKey]);

  const handleTogglePoll = (key: PollKey) => {
    if (voted[key]) return;
    const next = { ...voted, [key]: true };
    setVoted(next);
    setCounts((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setSubmitState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          customName,
          reportType,
          prefectureCode: prefCode,
          note: note.trim().slice(0, 300),
          referenceUrl: refUrl.trim() || undefined,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '送信に失敗しました');
      setSubmitState('done');
      setSubmitMsg(data.message);
      setNote('');
      setRefUrl('');
    } catch (err) {
      setSubmitState('error');
      setSubmitMsg(err instanceof Error ? err.message : '送信に失敗しました');
    }
  };

  return (
    <section id="feedback-panel" className="paper-panel scroll-mt-20 p-6 space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between border-b border-[#D5CCB8] pb-3">
        <div>
          <h2 className="font-editorial text-lg font-bold text-[#1C1A17]">
            いまの記憶を寄せる・地域の現状を知らせる
          </h2>
          <p className="text-xs text-[#5A544B]">
            文献や統計だけでは追い切れない「現在の実態」を、安全な選択式と確認制レポートで受け付けています。
          </p>
        </div>
      </div>

      {/* Stage 1: Safe One-Click Poll */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#1C1A17]">
          1. あなたの「{customName}」の記憶（1ブラウザ1回まで）
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {POLL_OPTIONS.map((opt) => {
            const active = voted[opt.key];
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleTogglePoll(opt.key)}
                disabled={active}
                className={`cursor-pointer border p-3 text-left transition ${
                  active
                    ? 'border-[#1B3554] bg-[#1B3554]/8'
                    : 'border-[#D5CCB8] bg-[#F5F1E6]/60 hover:border-[#1B3554]/60 hover:bg-[#FCFBF7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1C1A17]">
                    {opt.label}
                  </span>
                  {active && (
                    <span className="text-[11px] font-bold text-[#1B3554]">
                      記録済 ({counts[opt.key]})
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-[#5A544B]">{opt.sub}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage 2: Moderated Report Form */}
      <div className="border-t border-[#D5CCB8] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#5A544B]">
            2. 「地元ではまだ盛んに行われている」「出典・時期に誤りがある」などの詳細報告
          </div>
          <button
            type="button"
            onClick={() => setReportOpen((v) => !v)}
            className="cursor-pointer border border-[#1B3554] px-3 py-1 text-xs font-semibold text-[#1B3554] transition hover:bg-[#1B3554] hover:text-white"
          >
            {reportOpen ? '報告フォームを閉じる' : '情報提供・修正依頼を送る'}
          </button>
        </div>

        {reportOpen && (
          <form onSubmit={handleReportSubmit} className="mt-4 space-y-3 bg-[#F5F1E6]/60 p-4 border border-[#D5CCB8]">
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="sr-only"
              aria-hidden="true"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold text-[#1C1A17] mb-1">
                  報告の種別
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="still_active">地元では今も盛んに行われている</option>
                  <option value="ceased">近年休止・途絶えてしまった</option>
                  <option value="correction">解説・時期・出典の誤り修正</option>
                  <option value="new_custom">未収録の風習・出典の推薦</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#1C1A17] mb-1">
                  対象の都道府県
                </label>
                <select
                  value={prefCode}
                  onChange={(e) => setPrefCode(e.target.value)}
                  className="w-full border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs"
                >
                  {PREFECTURES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1C1A17] mb-1">
                地域の状況・補足メモ（300字以内・公開ページへ直接は表示されません）
              </label>
              <textarea
                required
                maxLength={300}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例：〇〇市〇〇地区では毎年11月に子どもたちが保存会とともに継続しています。"
                className="w-full border border-[#D5CCB8] bg-white p-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1C1A17] mb-1">
                確認できる自治体・保存会・書籍URL（任意）
              </label>
              <input
                type="url"
                value={refUrl}
                onChange={(e) => setRefUrl(e.target.value)}
                placeholder="https://..."
                className="w-full border border-[#D5CCB8] bg-white px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#5A544B]">
                ※ 荒らし対策のため、送信内容は運営確認後に記事・スコアへ反映します。
              </span>
              <button
                type="submit"
                disabled={submitState === 'sending'}
                className="cursor-pointer bg-[#1C1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#3A352E] disabled:opacity-50"
              >
                {submitState === 'sending' ? '送信中...' : '確認待ちキューへ送信'}
              </button>
            </div>

            {submitMsg && (
              <div
                className={`text-xs font-medium ${
                  submitState === 'error' ? 'text-[#B53D26]' : 'text-[#275E43]'
                }`}
              >
                {submitMsg}
              </div>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
