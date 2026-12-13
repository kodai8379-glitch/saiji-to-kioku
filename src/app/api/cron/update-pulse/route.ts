import { NextRequest, NextResponse } from 'next/server';

/**
 * 運営側 Cron ジョブ専用のリアルタイム状況更新エンドポイント。
 * 一般ユーザーから任意に AI API が呼び出されることによる課金爆発を防ぐため、
 * CRON_SECRET による Bearer 認証を必須としています。
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json(
      { error: 'Unauthorized. CRON_SECRET bearer token is required.' },
      { status: 401 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      status: 'skipped',
      reason: 'GEMINI_API_KEY is not configured. Serving curated static cache.',
    });
  }

  return NextResponse.json({
    status: 'ready',
    message:
      'Use `npm run update:pulse` in CI/scheduled job or connect persistent storage (KV/DB) to store batch overrides.',
    checkedAt: new Date().toISOString(),
  });
}
