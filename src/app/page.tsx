import {
  ALL_CUSTOMS,
  REKIHAKU_GLOSSARY_STATS,
  getArchiveStats,
  getContrastStories,
  getCustomBySlug,
  getPrefectureCustomCounts,
  toCustomSummary,
} from '@/data';
import { DashboardClient } from '@/components/DashboardClient';

export default function HomePage() {
  const stats = getArchiveStats();
  const contrastStories = getContrastStories();
  const prefectureCounts = getPrefectureCustomCounts();
  const featuredPlateItem =
    getCustomBySlug('inoko') ??
    ALL_CUSTOMS.find((c) => Boolean(c.media?.imageUrl)) ??
    ALL_CUSTOMS[0];

  const featuredSummaries = ALL_CUSTOMS.filter((c) => c.tier === 'featured').map(
    toCustomSummary,
  );
  const topEditorialSummaries = ALL_CUSTOMS.filter((c) => c.tier === 'editorial')
    .sort((a, b) => b.metrics.totalScore - a.metrics.totalScore)
    .slice(0, 120)
    .map(toCustomSummary);

  const initialCustoms = [...featuredSummaries, ...topEditorialSummaries];

  return (
    <DashboardClient
      initialCustoms={initialCustoms}
      prefectureCounts={prefectureCounts}
      glossaryStats={REKIHAKU_GLOSSARY_STATS}
      stats={stats}
      contrastStories={contrastStories}
      featuredPlate={toCustomSummary(featuredPlateItem)}
    />
  );
}
