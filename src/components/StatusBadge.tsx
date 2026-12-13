import type { EndangermentLevel, EvidenceLevel, SourceType } from '@/types/custom';
import {
  EVIDENCE_META,
  REDLIST_CODE_META,
  SOURCE_TYPE_META,
} from '@/lib/labels';

export function EndangermentBadge({ level }: { level: EndangermentLevel }) {
  const meta = REDLIST_CODE_META[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${meta.badgeClass}`}
      title={meta.shortDesc}
    >
      <span className="font-mono text-[10px] font-bold">{meta.code}</span>
      <span>{meta.label}</span>
    </span>
  );
}

export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  const meta = EVIDENCE_META[level];
  return (
    <span
      className={`inline-flex items-center border px-1.5 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
      title={meta.tooltip}
    >
      {meta.label}
    </span>
  );
}

export function SourceTypeBadge({ type }: { type: SourceType }) {
  const meta = SOURCE_TYPE_META[type];
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
