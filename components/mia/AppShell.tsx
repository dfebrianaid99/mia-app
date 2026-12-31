'use client';

import type { ReactNode } from 'react';
import { Home, FileText, Wrench, History } from 'lucide-react';

export type MainNavKey = 'beranda' | 'aset' | 'katalog' | 'riwayat';

interface AppShellProps {
  activeNav: MainNavKey;
  pageBadge: string;
  onNavigate: (tab: MainNavKey) => void;
  onOpenKamus?: () => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

const NAV_ITEMS: { key: MainNavKey; label: string; Icon: typeof Home }[] = [
  { key: 'beranda', label: 'Beranda', Icon: Home },
  { key: 'aset', label: 'Aset', Icon: FileText },
  { key: 'katalog', label: 'Katalog', Icon: Wrench },
  { key: 'riwayat', label: 'Riwayat', Icon: History }
];

export function AppShell({
  activeNav,
  pageBadge,
  onNavigate,
  onOpenKamus,
  headerAction,
  children
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#1E293B]">
      <div className="max-w-md mx-auto min-h-screen px-4 pb-[calc(88px+env(safe-area-inset-bottom))] space-y-3.5">
        <header className="sticky top-0 z-30 -mx-4 px-4 py-2.5 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/images/logo-mia.png"
              alt="Logo MIA"
              className="w-8 h-8 rounded-lg object-contain shrink-0"
            />
            <img
              src="/images/wordmark-mia.png"
              alt="MIA"
              className="h-5 w-auto object-contain shrink-0"
            />
            <span className="badge-orange text-[10.5px] font-semibold px-2 py-0.5 leading-none shrink-0">
              {pageBadge}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {headerAction}
            {onOpenKamus && (
              <button
                type="button"
                onClick={onOpenKamus}
                aria-label={`Kamus ${pageBadge}`}
                className="w-9 h-9 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[14px] font-semibold flex items-center justify-center shrink-0"
              >
                ?
              </button>
            )}
          </div>
        </header>

        {children}
      </div>

      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E2E8F0]"
        style={{ height: 'calc(64px + env(safe-area-inset-bottom))', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-md mx-auto h-16 grid grid-cols-4 px-2">
          {NAV_ITEMS.map(({ key, label, Icon }) => {
            const active = key === activeNav;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10.5px] ${
                  active ? 'text-[#EA580C] font-semibold' : 'text-[#64748B] font-medium'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-[22%] right-[22%] h-[2px] bg-[#EA580C]" />
                )}
                <Icon className="w-5 h-5" strokeWidth={1.75} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
