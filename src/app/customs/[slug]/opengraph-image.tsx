import { ImageResponse } from 'next/og';
import { ALL_CUSTOMS, getCustomBySlug } from '@/data';
import { REDLIST_CODE_META } from '@/lib/labels';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return ALL_CUSTOMS.filter((c) => c.tier === 'featured').map((c) => ({
    slug: c.slug,
  }));
}

export default async function CustomOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getCustomBySlug(slug);

  if (!item) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: '#F5F1E6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 44,
          }}
        >
          歳時と記憶
        </div>
      ),
      size,
    );
  }

  const meta = REDLIST_CODE_META[item.metrics.endangerment];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#F5F1E6',
          color: '#1C1A17',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          border: '12px solid #FCFBF7',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #D5CCB8',
            paddingBottom: '18px',
            fontSize: 24,
          }}
        >
          <span style={{ display: 'flex', fontWeight: 700, color: '#B53D26' }}>
            歳時と記憶 — 日本の風習アーカイブ
          </span>
          <span
            style={{
              display: 'flex',
              border: `2px solid ${meta.dotColor}`,
              color: meta.dotColor,
              padding: '4px 16px',
              fontWeight: 700,
            }}
          >
            {`${meta.code} ${meta.label}`}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', fontSize: 24, color: '#5A544B' }}>
            {`${item.originEra} ／ ${item.typicalDate}`}
          </div>
          <div style={{ display: 'flex', fontSize: 58, fontWeight: 700, lineHeight: 1.25 }}>
            {item.name}
          </div>
          <div style={{ display: 'flex', fontSize: 26, color: '#5A544B', lineHeight: 1.45 }}>
            {item.summary.slice(0, 84)}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid #1C1A17',
            paddingTop: '18px',
            fontSize: 26,
          }}
        >
          <span style={{ display: 'flex' }}>
            {item.practiceStatusUnknown
              ? `実施 不明 ／ 認知 ${item.metrics.awarenessScore} ／ 出典 ${item.sources.length}件`
              : `実施 ${item.metrics.practiceScore} ／ 認知 ${item.metrics.awarenessScore} ／ 出典 ${item.sources.length}件`}
          </span>
          <span style={{ display: 'flex', fontSize: 34, fontWeight: 700 }}>
            {`推定 ${item.metrics.totalScore}点（非公式）`}
          </span>
        </div>
      </div>
    ),
    size,
  );
}
