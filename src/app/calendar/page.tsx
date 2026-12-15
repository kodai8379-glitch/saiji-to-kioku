import type { Metadata } from 'next';
import { ALL_CUSTOMS, toCustomSummary } from '@/data';
import { CalendarClient } from '@/components/CalendarClient';

export const metadata: Metadata = {
  title: '歳時記暦（月別アーカイブ）',
  description:
    '一月（睦月）から十二月（師走）まで、その月に息づく風習と忘れられつつある日本の風習を月別にたどる歳時記カレンダー。',
};

export default function CalendarPage() {
  const initialCustoms = ALL_CUSTOMS.filter((c) => c.tier === 'featured').map(
    toCustomSummary,
  );
  return <CalendarClient initialCustoms={initialCustoms} initialMonth={12} />;
}
