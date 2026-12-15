'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: '風習一覧' },
  { href: '/calendar', label: '歳時記暦' },
  { href: '/local', label: 'あなたの街' },
  { href: '/glossary', label: '民俗語彙' },
  { href: '/zokushin', label: '俗信' },
  { href: '/sources', label: '出典と設計' },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#D5CCB8] bg-[#FCFBF7]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center border border-[#B53D26] bg-[#B53D26] font-editorial text-base font-bold text-[#FCFBF7] transition group-hover:bg-[#962E1B]">
            歳
          </span>
          <div>
            <div className="font-editorial text-base font-bold tracking-[0.12em] text-[#1C1A17] sm:text-lg">
              歳時と記憶
            </div>
            <div className="text-[10px] tracking-[0.16em] text-[#5A544B] uppercase">
              Archive of Japanese Folkways
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-7">
          {NAV_ITEMS.map(({ href, label }) => {
            const active =
              href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`border-b-2 py-1 text-xs font-medium tracking-wider transition sm:text-sm ${
                  active
                    ? 'border-[#B53D26] font-bold text-[#1C1A17]'
                    : 'border-transparent text-[#5A544B] hover:border-[#D5CCB8] hover:text-[#1C1A17]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
