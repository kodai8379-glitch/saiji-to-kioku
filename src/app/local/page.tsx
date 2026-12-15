import {
  ALL_CUSTOMS,
  PREFECTURES,
  getPrefectureCustomCounts,
  toCustomSummary,
} from '@/data';
import { LocalHubClient } from '@/components/LocalHubClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'あなたの街の風習（47都道府県）| 歳時と記憶',
  description:
    '日本全国の47都道府県ごとに残る固有の風習・来訪神・伝統行事と、お雑煮・節分・お盆の地域差を探索できます。',
};

export default function LocalPage() {
  const initialCustoms = ALL_CUSTOMS.filter((c) => c.tier === 'featured').map(
    toCustomSummary,
  );
  return (
    <LocalHubClient
      initialCustoms={initialCustoms}
      prefectureCounts={getPrefectureCustomCounts()}
      prefectures={PREFECTURES}
    />
  );
}
