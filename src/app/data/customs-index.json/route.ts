import { NextResponse } from 'next/server';
import { ALL_CUSTOMS, toCustomSummary } from '@/data';

export const dynamic = 'force-static';

export function GET() {
  const summaries = ALL_CUSTOMS.map(toCustomSummary);
  return NextResponse.json(summaries);
}
