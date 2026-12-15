import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_TYPES: Record<string, string> = {
  still_active: '地元では今も盛んに行われている',
  ceased: '近年休止・途絶えてしまった',
  correction: '解説・時期・出典の誤り修正',
  new_custom: '未収録の風習・出典の推薦',
};

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const ipHits = new Map<string, number[]>();

const SUCCESS_MESSAGE =
  '情報をお寄せいただきありがとうございます。運営にて典拠・開催状況を確認のうえ反映いたします。';

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

/**
 * 送信先設定の確認用エンドポイント（秘密情報は返しません）。
 */
export function GET() {
  const webhook = Boolean(process.env.FEEDBACK_WEBHOOK_URL?.trim());
  const resend = Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.FEEDBACK_TO_EMAIL?.trim(),
  );
  return NextResponse.json({
    ok: true,
    configured: {
      webhook,
      resend,
    },
  });
}

/**
 * 承認制「地域の現状・修正情報」受付エンドポイント。
 * 直接データベースや画面へは反映せず、スパム対策・検証後に Webhook / メールへ通知します。
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const website = String(body?.website ?? '').trim();

    // Honeypot triggered: silently accept without forwarding
    if (website.length > 0) {
      return NextResponse.json({ ok: true, message: SUCCESS_MESSAGE });
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip')?.trim() ||
      'unknown';

    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: '短時間に送信が集中しています。しばらく時間を置いてから再度お試しください。' },
        { status: 429 },
      );
    }

    const slug = String(body?.slug ?? '').trim();
    const customName = String(body?.customName ?? '').trim();
    const reportType = String(body?.reportType ?? '').trim();
    const prefectureCode = String(body?.prefectureCode ?? '').trim();
    const note = String(body?.note ?? '').trim();
    const referenceUrl = String(body?.referenceUrl ?? '').trim();

    if (
      !slug ||
      !(reportType in ALLOWED_TYPES) ||
      note.length < 4 ||
      note.length > 300
    ) {
      return NextResponse.json(
        { error: '入力内容を確認してください（4〜300字のメモが必要です）。' },
        { status: 400 },
      );
    }

    if (referenceUrl) {
      if (
        referenceUrl.length > 500 ||
        (!referenceUrl.startsWith('http://') &&
          !referenceUrl.startsWith('https://'))
      ) {
        return NextResponse.json(
          { error: '参照URLは http:// または https:// で始まる500字以内の形式で入力してください。' },
          { status: 400 },
        );
      }
    }

    const reportLabel = ALLOWED_TYPES[reportType];
    const receivedAt = new Date().toISOString();

    console.info('[ModerationFeedback]', {
      receivedAt,
      slug,
      customName,
      reportType,
      prefectureCode,
      noteLength: note.length,
      hasReferenceUrl: Boolean(referenceUrl),
    });

    const summaryText = [
      '【歳時と記憶】地域の現状・修正情報を受け付けました',
      `対象風習: ${customName || slug} (${slug})`,
      `種別: ${reportLabel}`,
      `都道府県コード: ${prefectureCode || '未指定'}`,
      `内容: ${note}`,
      ...(referenceUrl ? [`参照URL: ${referenceUrl}`] : []),
      `受信日時: ${receivedAt}`,
    ].join('\n');

    const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL?.trim();
    let webhookDelivered = false;
    if (webhookUrl) {
      try {
        const isDiscord =
          webhookUrl.includes('discord.com') ||
          webhookUrl.includes('discordapp.com');
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            isDiscord ? { content: summaryText } : { text: summaryText },
          ),
        });
        webhookDelivered = res.ok;
      } catch (err) {
        console.error('[ModerationFeedback] Webhook delivery failed:', err);
      }
    }

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const toEmail = process.env.FEEDBACK_TO_EMAIL?.trim();
    let resendDelivered = false;
    if (resendApiKey && toEmail) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from:
              process.env.FEEDBACK_FROM_EMAIL?.trim() ||
              'onboarding@resend.dev',
            to: [toEmail],
            subject: `[歳時と記憶] 情報提供・修正依頼: ${customName || slug}`,
            text: summaryText,
          }),
        });
        resendDelivered = res.ok;
      } catch (err) {
        console.error('[ModerationFeedback] Resend email delivery failed:', err);
      }
    }

    return NextResponse.json({
      ok: true,
      message: SUCCESS_MESSAGE,
      delivery: {
        webhook: webhookDelivered,
        resend: resendDelivered,
        logged: true,
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'リクエストの解析に失敗しました。' },
      { status: 400 },
    );
  }
}
