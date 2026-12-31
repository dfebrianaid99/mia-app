'use client';

import { ChevronLeft } from 'lucide-react';

export interface KamusItem {
  label: string;
  badgeClass?: string;
  desc: string;
  example?: string;
}

export interface KamusSection {
  title: string;
  items: KamusItem[];
}

interface KamusModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  sections: KamusSection[];
  onClose: () => void;
}

export function KamusModal({ open, title, subtitle, sections, onClose }: KamusModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[58] bg-[#F4F6F9] flex flex-col"
      style={{ height: '100dvh' }}
    >
      <div className="bg-white border-b border-[#E2E8F0] shrink-0">
        <div className="w-full max-w-md mx-auto px-4 py-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Kamus"
            className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-[#1E293B] leading-tight">{title}</p>
            {subtitle && (
              <p className="text-[11px] text-[#64748B] leading-tight mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-md mx-auto px-4 py-3.5 pb-6 space-y-3">
          {sections.map((sec) => (
            <section key={sec.title} className="mia-card p-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
                {sec.title}
              </p>
              <div className="divide-y divide-[#F1F5F9]">
                {sec.items.map((it) => (
                  <div key={it.label} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                        it.badgeClass || 'bg-[#F1F5F9] text-[#1E293B]'
                      }`}
                    >
                      {it.label}
                    </span>
                    <p className="text-[12.5px] text-[#1E293B] leading-relaxed">{it.desc}</p>
                    {it.example && (
                      <p className="text-[11.5px] text-[#475569] bg-[#F8FAFC] rounded-lg px-2.5 py-1.5 leading-snug">
                        <span className="font-semibold text-[#1E293B]">Contoh:</span> {it.example}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div
        className="bg-white border-t border-[#E2E8F0] shrink-0"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="w-full max-w-md mx-auto px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] mia-btn-primary text-[13px]"
          >
            Mengerti &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
