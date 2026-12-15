import { NextResponse } from 'next/server';
import { ALL_CUSTOMS, toCustomSummary } from '@/data';
import { encodeCustomsIndex } from '@/lib/customs-index-codec';

export const dynamic = 'force-static';

export function GET() {
  const summaries = ALL_CUSTOMS.map(toCustomSummary);
  return NextResponse.json(encodeCustomsIndex(summaries));
}
