'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BookOpen, Search } from 'lucide-react';
import type { RekihakuZokushinStats } from '@/types/custom';

interface ZokushinCompactEntry {
  id: string;
  h: string; // headword (呼称)
  p: string; // place (伝承地)
  pr: string[]; // prefecture codes
  m: string; // folk belief text (俗信)
  c: string[]; // categories (動植物 / 身体・病)
  ms?: string; // matched custom slug
}

const GOJUON_ROWS: { label: string; chars: string }[] = [
  { label: '全', chars: '' },
  { label: 'あ', chars: 'あいうえおアイウエオ' },
  { label: 'か', chars: 'かきくけこがぎぐげごカキクケコガギグゲゴ' },
  { label: 'さ', chars: 'さしすせそざじずぜぞサシスセソザジズゼゾ' },
  { label: 'た', chars: 'たちつてとだぢづでどタチツテトダヂヅデド' },
  { label: 'な', chars: 'なにぬねのナニヌネノ' },
  { label: 'は', chars: 'はひふへほばびぶべぼぱぴぷぺぽハヒフヘホバビブベボパピプペポ' },
  { label: 'ま', chars: 'まみむめもマミムメモ' },
  { label: 'や', chars: 'やゆよヤユヨ' },
  { label: 'ら', chars: 'らりるれろラリルレロ' },
  { label: 'わ', chars: 'わをんワヲン' },
];

const PAGE_SIZE = 50;

export function ZokushinClient({ stats }: { stats: RekihakuZokushinStats }) {
  const searchParams = useSearchParams();
  const initialPref = searchParams.get('pref') ?? '';
  const initialCatId = searchParams.get('cat') ?? '';
  const initialQ = searchParams.get('q') ?? '';

  const [mode, setMode] = useState<'category' | 'pref'>(
    initialPref ? 'pref' : 'category',
  );
  const [selectedCatId, setSelectedCatId] = useState<string>(
    initialCatId || stats.categories[0]?.id || 'zoku',
  );
  const [selectedPref, setSelectedPref] = useState<string>(initialPref || '23');
  const [query, setQuery] = useState(initialQ);
  const [kanaRow, setKanaRow] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(false);
  const [page, setPage] = useState(1);

  const [entries, setEntries] = useState<ZokushinCompactEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (stats.totalCount === 0) return;
    const file =
      mode === 'category'
        ? `cat-${selectedCatId}.json`
        : `pref-${selectedPref}.json`;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/data/rekihaku-zokushin/${file}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ZokushinCompactEntry[]>;
      })
      .then((data) => {
        if (!cancelled) {
          setEntries(data);
          setPage(1);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(`データの読み込みに失敗しました (${err.message})`);
          setEntries([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, selectedCatId, selectedPref, stats.totalCount]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const kanaSet = kanaRow
      ? new Set(GOJUON_ROWS.find((r) => r.label === kanaRow)?.chars.split('') ?? [])
      : null;

    return entries.filter((e) => {
      if (onlyMatched && !e.ms) return false;
      if (kanaSet && kanaSet.size > 0) {
        const first = e.h.charAt(0);
        if (!kanaSet.has(first)) return false;
      }
      if (q) {
        const hay = `${e.h} ${e.p} ${e.m}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, query, kanaRow, onlyMatched]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (stats.totalCount === 0) {
    return (
      <div className="paper-panel p-6 text-sm text-[#5A544B]">
        俗信データベースのインデックスはまだ生成されていません。
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="paper-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5CCB8] pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('category')}
              className={`border px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'category'
                  ? 'border-[#1C1A17] bg-[#1C1A17] text-[#FCFBF7]'
                  : 'border-[#D5CCB8] bg-[#FCFBF7] text-[#5A544B] hover:text-[#1C1A17]'
              }`}
            >
              編別（動植物編・身体・病編）から探す
            </button>
            <button
              type="button"
              onClick={() => setMode('pref')}
              className={`border px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'pref'
                  ? 'border-[#1C1A17] bg-[#1C1A17] text-[#FCFBF7]'
                  : 'border-[#D5CCB8] bg-[#FCFBF7] text-[#5A544B] hover:text-[#1C1A17]'
              }`}
            >
              伝承地（都道府県）から探す
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#5A544B] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMatched}
              onChange={(e) => {
                setOnlyMatched(e.target.checked);
                setPage(1);
              }}
              className="accent-[#734A12]"
            />
            既存風習ページと連携済みの俗信のみ表示
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-[260px_1fr]">
          {mode === 'category' ? (
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-2 text-xs text-[#1C1A17]"
            >
              {stats.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}編（{cat.count.toLocaleString()}件）
                </option>
              ))}
            </select>
          ) : (
            <select
              value={selectedPref}
              onChange={(e) => setSelectedPref(e.target.value)}
              className="border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-2 text-xs text-[#1C1A17]"
            >
              {stats.prefectures.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}（{p.count.toLocaleString()}件）
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A544B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="俗信本文・呼称（動物・植物・身体・病）・伝承地を検索…"
              className="w-full border border-[#D5CCB8] bg-[#FCFBF7] py-2 pl-9 pr-3 text-xs text-[#1C1A17] placeholder:text-[#8A8275]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="mr-1 text-[11px] text-[#5A544B]">呼称50音:</span>
          {GOJUON_ROWS.map((row) => {
            const active =
              (row.label === '全' && kanaRow === '') || kanaRow === row.label;
            return (
              <button
                key={row.label}
                type="button"
                onClick={() => {
                  setKanaRow(row.label === '全' ? '' : row.label);
                  setPage(1);
                }}
                className={`border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-[#734A12] bg-[#734A12] text-[#FCFBF7]'
                    : 'border-[#D5CCB8] bg-[#FCFBF7] text-[#5A544B] hover:text-[#1C1A17]'
                }`}
              >
                {row.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A544B]">
        <div>
          該当{' '}
          <strong className="text-[#1C1A17]">
            {filtered.length.toLocaleString()}
          </strong>{' '}
          件 ／ {safePage} / {totalPages} ページ
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-1 disabled:opacity-40"
            >
              前へ
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-1 disabled:opacity-40"
            >
              次へ
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="paper-panel p-8 text-center text-sm text-[#5A544B]">
          俗信データを読み込んでいます…
        </div>
      ) : error ? (
        <div className="paper-panel border-[#B53D26] p-6 text-sm text-[#B53D26]">
          {error}
        </div>
      ) : paged.length === 0 ? (
        <div className="paper-panel p-8 text-center text-sm text-[#5A544B]">
          条件に一致する俗信が見つかりませんでした。
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {paged.map((entry) => {
            const isSb = entry.id.startsWith('zoku_sb-');
            const sourceUrl = isSb
              ? 'https://www.rekihaku.ac.jp/up-cgi/login.pl?p=param/zoku_sb/db_param'
              : 'https://www.rekihaku.ac.jp/up-cgi/login.pl?p=param/zoku/db_param';
            return (
              <article
                key={entry.id}
                className="paper-panel p-4 flex flex-col justify-between space-y-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-base font-bold text-[#1C1A17]">
                      {entry.h || '（呼称なし）'}
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {entry.c.map((cat) => (
                        <span
                          key={cat}
                          className="border border-[#D5CCB8] bg-[#F5F1E6] px-1.5 py-0.5 text-[10px] text-[#5A544B]"
                        >
                          {cat}編
                        </span>
                      ))}
                    </div>
                  </div>
                  {entry.p && (
                    <div className="text-[11px] font-medium text-[#7D5209]">
                      伝承地：{entry.p}
                    </div>
                  )}
                  <p className="text-xs leading-relaxed text-[#3A352E]">
                    {entry.m}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFD1] pt-2 text-[11px]">
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#5A544B] hover:text-[#1C1A17] hover:underline"
                  >
                    <BookOpen className="h-3 w-3" />
                    歴博 俗信DB（{entry.id}）
                  </a>
                  {entry.ms && (
                    <Link
                      href={`/customs/${entry.ms}`}
                      className="font-semibold text-[#734A12] hover:underline"
                    >
                      関連風習ページを見る →
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && !loading && (
        <div className="flex items-center justify-center gap-3 pt-2 text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="border border-[#D5CCB8] bg-[#FCFBF7] px-4 py-1.5 disabled:opacity-40"
          >
            ← 前のページ
          </button>
          <span className="text-[#5A544B]">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="border border-[#D5CCB8] bg-[#FCFBF7] px-4 py-1.5 disabled:opacity-40"
          >
            次のページ →
          </button>
        </div>
      )}
    </div>
  );
}
