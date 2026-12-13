import { ImageResponse } from 'next/og';
import { getArchiveStats } from '@/data';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const stats = getArchiveStats();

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
            paddingBottom: '20px',
            fontSize: 22,
            color: '#5A544B',
          }}
        >
          <span style={{ display: 'flex' }}>ARCHIVE OF JAPANESE FOLKWAYS</span>
          <span style={{ display: 'flex' }}>
            {`${stats.totalCustoms} CUSTOMS / 47 PREFECTURES`}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div
              style={{
                width: 64,
                height: 64,
                backgroundColor: '#B53D26',
                color: '#FCFBF7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 34,
                fontWeight: 700,
              }}
            >
              歳
            </div>
            <div style={{ display: 'flex', fontSize: 54, fontWeight: 700 }}>
              歳時と記憶
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 34,
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            <span>日本にはこれだけの風習があり、</span>
            <span>あなたの街にも忘れられた記憶が眠っている。</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '2px solid #1C1A17',
            paddingTop: '18px',
            fontSize: 20,
            color: '#5A544B',
          }}
        >
          <span style={{ display: 'flex' }}>
            Classical Texts / Academic Papers / 47 Prefectures
          </span>
          <span style={{ display: 'flex', color: '#B53D26', fontWeight: 700 }}>
            {`Endangered: ${stats.endangeredCount + stats.decliningCount}`}
          </span>
        </div>
      </div>
    ),
    size,
  );
}
