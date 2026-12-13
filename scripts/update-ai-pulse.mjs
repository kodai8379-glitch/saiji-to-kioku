/**
 * 運営者専用の AI 定期動向更新バッチスクリプト
 * - 一般ユーザーの閲覧時には一切実行されません（APIコストを完全に固定・制御）
 * - GEMINI_API_KEY が設定されている場合のみ Gemini API (Google Search Grounding) で最新動向を取得
 *
 * 使い方:
 *   GEMINI_API_KEY=xxx npm run update:pulse -- --limit=10 --season=winter
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PULSE_CACHE_PATH = path.join(ROOT, 'src', 'data', 'pulse-overrides.json');

function parseArgs() {
  const args = process.argv.slice(2);
  let limit = 10;
  let season = null;
  for (const a of args) {
    if (a.startsWith('--limit=')) limit = Math.max(1, Number(a.slice(8)) || 10);
    if (a.startsWith('--season=')) season = a.slice(9);
  }
  return { limit, season };
}

async function queryGeminiPulse(apiKey, custom) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = `日本の風習「${custom.name}（${custom.reading}）」について、近年の開催状況・保存の取り組み・検索やSNSでの話題性を調査し、JSON形式で返してください。
必ず以下のキーのみを持つ有効なJSONで返してください:
{
  "summary": "100字以内の現代における動向要約",
  "eventStatus": "現在の自治体・社寺・保存会等での開催・実施状況（60字以内）",
  "searchTrendNote": "検索関心やメディア言及の特徴（50字以内）"
}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text);
  const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const citations = chunks
    .map((c) => c?.web)
    .filter((w) => w?.uri && w?.title)
    .slice(0, 3)
    .map((w) => ({ title: w.title, url: w.uri }));

  return {
    updatedAt: new Date().toISOString().slice(0, 10),
    summary: String(parsed.summary || custom.realtimePulse.summary),
    eventStatus: String(parsed.eventStatus || custom.realtimePulse.eventStatus),
    searchTrendNote: String(parsed.searchTrendNote || custom.realtimePulse.searchTrendNote),
    source: 'gemini_batch',
    citations,
  };
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('GEMINI_API_KEY が未設定のため、バッチ更新をスキップしました。');
    console.log('定期バッチを有効化するには .env.local に GEMINI_API_KEY を設定してください。');
    return;
  }

  const { limit, season } = parseArgs();
  const nat = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-national.ts')).href);
  const east = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-east.ts')).href);
  const west = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'customs-local-west.ts')).href);
  const all = [...nat.NATIONAL_CUSTOMS, ...east.LOCAL_CUSTOMS_EAST, ...west.LOCAL_CUSTOMS_WEST];

  const filtered = season ? all.filter((c) => c.season === season) : all;
  const targets = filtered.slice(0, limit);

  let overrides = {};
  try {
    overrides = JSON.parse(await fs.readFile(PULSE_CACHE_PATH, 'utf-8'));
  } catch {
    overrides = {};
  }

  for (const custom of targets) {
    try {
      const pulse = await queryGeminiPulse(apiKey, custom);
      if (pulse) {
        overrides[custom.slug] = pulse;
        console.log(`Updated: ${custom.slug}`);
      }
    } catch (err) {
      console.warn(`Failed ${custom.slug}:`, err.message);
    }
  }

  await fs.writeFile(PULSE_CACHE_PATH, JSON.stringify(overrides, null, 2), 'utf-8');
  console.log(`Done. Saved ${Object.keys(overrides).length} overrides.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
