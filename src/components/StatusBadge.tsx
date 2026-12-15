import type {
  EndangermentLevel,
  EvidenceLevel,
  SourceType,
  VerificationStatus,
} from '@/types/custom';
import {
  EVIDENCE_META,
  REDLIST_CODE_META,
  SOURCE_TYPE_META,
  VERIFICATION_STATUS_META,
} from '@/lib/labels';

export function EndangermentBadge({
  level,
  unknown,
}: {
  level: EndangermentLevel;
  unknown?: boolean;
}) {
  if (unknown) {
    return (
      <span
        className="inline-flex items-center gap-1.5 border border-[#5A544B]/40 bg-[#EBE4D4]/65 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#5A544B]"
        title="地域の実施状況は未調査のため不明です（推定・非公式）"
      >
        <span className="font-mono text-[10px] font-bold">不明</span>
        <span>実施状況不明（推定・非公式）</span>
      </span>
    );
  }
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

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const meta = VERIFICATION_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-[10px] font-bold tracking-wide ${meta.badgeClass}`}
      title={meta.shortDesc}
    >
      完成度：{meta.label}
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
