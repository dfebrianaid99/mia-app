'use client';

import {
  ArrowRight,
  AlertTriangle,
  Wrench,
  History,
  FileText,
  Sparkles,
  BookOpen,
  ClipboardList,
  ShoppingBag
} from 'lucide-react';
import type {
  AssetItem,
  KatalogItem,
  RiwayatItem,
  SparepartItem,
  MainNavKey,
  FlowTabKey
} from '@/lib/miaTypes';

interface BerandaViewProps {
  assets: AssetItem[];
  katalog: KatalogItem[];
  spareparts: SparepartItem[];
  riwayat: RiwayatItem[];
  onNavigate: (tab: MainNavKey) => void;
  onOpenFlow: (tab: FlowTabKey) => void;
  onQuickSelectAsset: (assetId: string) => void;
}

export function BerandaView({
  assets,
  katalog,
  spareparts,
  riwayat,
  onNavigate,
  onOpenFlow,
  onQuickSelectAsset
}: BerandaViewProps) {
  const activeAssets = assets.filter((a) => a.status !== 'Diarsipkan');
  const attentionAssets = activeAssets.filter(
    (a) => a.status === 'Jatuh Tempo' || a.status === 'Perlu Cek'
  );
  const needBuyTools = katalog.filter((k) => k.item_status === 'Perlu Beli').length;
  const brokenTools = katalog.filter((k) => k.item_status === 'Rusak').length;
  const pendingParts = spareparts.filter((s) => !s.ready).length;

  return (
    <div className="space-y-3.5 pt-1">
      <section className="mia-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
              Asisten Teknis Pribadi
            </p>
            <h1 className="text-[18px] font-bold text-[#1E293B] leading-snug mt-0.5">
              Mulai Cek &amp; Perawatan
            </h1>
            <p className="text-[12.5px] text-[#475569] mt-1 leading-relaxed">
              Ikuti 4 langkah terstruktur dari gejala awal sampai daftar suku cadang siap beli.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenFlow('analisa')}
          className="w-full min-h-[44px] mia-btn-primary text-[13.5px] flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Mulai Analisa Baru</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {[
            { key: 'analisa' as FlowTabKey, label: 'Analisa', desc: 'Cek gejala & penyebab', Icon: Sparkles },
            { key: 'referensi' as FlowTabKey, label: 'Referensi', desc: 'Diagram & batas ukur', Icon: BookOpen },
            { key: 'prosedur' as FlowTabKey, label: 'Prosedur', desc: 'Langkah kerja aman', Icon: ClipboardList },
            { key: 'sparepart' as FlowTabKey, label: 'Sparepart', desc: `${pendingParts} belum siap`, Icon: ShoppingBag }
          ].map(({ key, label, desc, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onOpenFlow(key)}
              className="rounded-xl bg-[#F8FAFC] border border-[#EAEEF4] p-3 text-left active:bg-[#FFF7ED] transition-colors"
            >
              <div className="flex items-center gap-1.5 text-[#1E293B]">
                <Icon className="w-4 h-4 text-[#EA580C] shrink-0" strokeWidth={2} />
                <span className="text-[13px] font-semibold">{label}</span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1 leading-snug">{desc}</p>
            </button>
          ))}
        </div>
      </section>

      {attentionAssets.length > 0 && (
        <section className="mia-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309]" />
              <h2 className="text-[13.5px] font-semibold text-[#1E293B]">
                Perlu Perhatian ({attentionAssets.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('aset')}
              className="text-[11.5px] font-semibold text-[#EA580C]"
            >
              Lihat Aset
            </button>
          </div>
          <div className="space-y-2">
            {attentionAssets.slice(0, 3).map((unit) => (
              <button
                key={unit.id}
                type="button"
                onClick={() => onQuickSelectAsset(unit.id)}
                className={`w-full text-left mia-accent-strip p-3 flex items-center justify-between gap-2 ${
                  unit.status === 'Jatuh Tempo' ? 'mia-strip-red' : 'mia-strip-amber'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#1E293B] truncate">{unit.name}</p>
                  <p className="text-[11.5px] text-[#475569] truncate mt-0.5">
                    {unit.model_code}
                    {unit.odometer_km > 0 ? ` · ${unit.odometer_km.toLocaleString('id-ID')} km` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                    unit.status === 'Jatuh Tempo' ? 'badge-red' : 'badge-yellow'
                  }`}
                >
                  {unit.status}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onNavigate('aset')}
          className="mia-card p-3 text-left space-y-1"
        >
          <FileText className="w-4 h-4 text-[#1D4ED8]" />
          <p className="text-[18px] font-bold text-[#1E293B] leading-none pt-1">
            {activeAssets.length}
          </p>
          <p className="text-[11px] font-medium text-[#64748B]">Aset Aktif</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('katalog')}
          className="mia-card p-3 text-left space-y-1"
        >
          <Wrench className="w-4 h-4 text-[#047857]" />
          <p className="text-[18px] font-bold text-[#1E293B] leading-none pt-1">
            {katalog.length}
          </p>
          <p className="text-[11px] font-medium text-[#64748B]">
            {needBuyTools + brokenTools > 0
              ? `${needBuyTools + brokenTools} perlu aksi`
              : 'Alat Siap'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('riwayat')}
          className="mia-card p-3 text-left space-y-1"
        >
          <History className="w-4 h-4 text-[#EA580C]" />
          <p className="text-[18px] font-bold text-[#1E293B] leading-none pt-1">
            {riwayat.length}
          </p>
          <p className="text-[11px] font-medium text-[#64748B]">Catatan Log</p>
        </button>
      </section>

      {riwayat[0] && (
        <section className="mia-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-[#1E293B]">Riwayat Terakhir</h2>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="text-[11.5px] font-semibold text-[#EA580C]"
            >
              Semua
            </button>
          </div>
          <div
            className={`mia-accent-strip p-3 ${
              riwayat[0].outcome === 'Selesai'
                ? 'mia-strip-green'
                : riwayat[0].outcome === 'Perlu Pantau'
                  ? 'mia-strip-amber'
                  : 'mia-strip-red'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-[#1E293B] truncate">
                {riwayat[0].asset_name}
              </p>
              <span className="text-[11px] text-[#64748B] shrink-0">{riwayat[0].service_date}</span>
            </div>
            <p className="text-[12px] text-[#475569] mt-0.5 leading-snug">
              {riwayat[0].action_taken}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
