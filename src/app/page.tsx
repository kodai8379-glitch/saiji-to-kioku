import {
  ALL_CUSTOMS,
  getArchiveStats,
  getContrastStories,
  getCustomBySlug,
} from '@/data';
import { DashboardClient } from '@/components/DashboardClient';

export default function HomePage() {
  const stats = getArchiveStats();
  const contrastStories = getContrastStories();
  const featuredPlate =
    getCustomBySlug('inoko') ??
    ALL_CUSTOMS.find((c) => Boolean(c.media?.imageUrl)) ??
    ALL_CUSTOMS[0];

  return (
    <DashboardClient
      allCustoms={ALL_CUSTOMS}
      stats={stats}
      contrastStories={contrastStories}
      featuredPlate={featuredPlate}
    />
  );
}
