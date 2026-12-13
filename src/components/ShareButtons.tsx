'use client';

import { useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';

export function ShareButtons({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleShareX = () => {
    const url = encodeURIComponent(window.location.href);
    const body = encodeURIComponent(`${text}\n#歳時と記憶`);
    window.open(
      `https://twitter.com/intent/tweet?text=${body}&url=${url}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShareX}
        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1C1A17] bg-[#1C1A17] px-3 py-1.5 text-xs font-medium text-[#FCFBF7] transition hover:bg-[#3A352E]"
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>Xで「{title}」を共有</span>
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#D5CCB8] bg-[#FCFBF7] px-3 py-1.5 text-xs font-medium text-[#1C1A17] transition hover:border-[#1C1A17]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#275E43]" />
            <span>URLをコピーしました</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" />
            <span>URLをコピー</span>
          </>
        )}
      </button>
    </div>
  );
}
