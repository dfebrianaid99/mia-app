'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell, type MainNavKey } from '@/components/mia/AppShell';
import { KamusModal } from '@/components/mia/KamusModal';
import { BerandaView } from '@/components/mia/BerandaView';
import { DiagnosaFlowView } from '@/components/mia/DiagnosaFlowView';
import { AsetView } from '@/components/mia/AsetView';
import { KatalogView } from '@/components/mia/KatalogView';
import { RiwayatView } from '@/components/mia/RiwayatView';
import {
  INITIAL_ASSETS,
  INITIAL_KATALOG,
  INITIAL_RIWAYAT,
  INITIAL_SPAREPARTS,
  KAMUS_BY_PAGE
} from '@/lib/miaSeedData';
import type {
  AssetItem,
  FlowTabKey,
  KatalogItem,
  RiwayatItem,
  SparepartItem
} from '@/lib/miaTypes';

type ViewMode = MainNavKey | 'flow';

const PAGE_BADGE_MAP: Record<string, string> = {
  beranda: 'Beranda',
  analisa: 'Analisa',
  referensi: 'Referensi',
  prosedur: 'Prosedur',
  sparepart: 'Sparepart',
  aset: 'Aset',
  katalog: 'Katalog',
  riwayat: 'Riwayat'
};

export default function MiaAppPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('beranda');
  const [flowTab, setFlowTab] = useState<FlowTabKey>('analisa');
  const [kamusOpen, setKamusOpen] = useState(false);

  const [assets, setAssets] = useState<AssetItem[]>(INITIAL_ASSETS);
  const [katalog, setKatalog] = useState<KatalogItem[]>(INITIAL_KATALOG);
  const [spareparts, setSpareparts] = useState<SparepartItem[]>(INITIAL_SPAREPARTS);
  const [riwayat, setRiwayat] = useState<RiwayatItem[]>(INITIAL_RIWAYAT);

  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [openAssetId, setOpenAssetId] = useState<string | null>(null);
  const [riwayatPrefill, setRiwayatPrefill] = useState<{
    assetId: string | null;
    actionText?: string;
  } | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/data')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setDbConnected(Boolean(data?.connected));
        // Jika Supabase live memiliki data aset, kita hanya sinkronisasi bila tersedia
        if (data?.connected && Array.isArray(data.assets) && data.assets.length > 0) {
          setAssets(
            data.assets.map((row: Record<string, unknown>) => ({
              id: String(row.id),
              domain:
                row.domain === 'Elektronik' || row.category === 'Elektronik' || row.category === 'Rumah'
                  ? 'Elektronik'
                  : 'Otomotif',
              category: (row.category as AssetItem['category']) || 'Kendaraan',
              name: String(row.name || 'Unit'),
              model_code: String(row.model_code || '-'),
              year_label: row.year_label ? String(row.year_label) : undefined,
              status: (row.status as AssetItem['status']) || 'Terawat',
              odometer_km: Number(row.odometer_km) || 0,
              km_history: Array.isArray(row.km_history) ? row.km_history : [],
              specs: Array.isArray(row.specs_json) ? row.specs_json : [],
              notes: row.notes ? String(row.notes) : undefined,
              reminders: Array.isArray(row.reminders_json) ? row.reminders_json : [],
              nameplate_url: row.nameplate_url ? String(row.nameplate_url) : null
            }))
          );
        }
      })
      .catch(() => {
        if (!cancelled) setDbConnected(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentKey = viewMode === 'flow' ? flowTab : viewMode;
  const activeNav: MainNavKey = viewMode === 'flow' ? 'beranda' : viewMode;
  const kamusData = KAMUS_BY_PAGE[currentKey] || KAMUS_BY_PAGE.beranda;

  function handleNavigate(tab: MainNavKey) {
    setViewMode(tab);
    setOpenAssetId(null);
  }

  function handleOpenFlow(tab: FlowTabKey) {
    setFlowTab(tab);
    setViewMode('flow');
  }

  function handleSaveAsset(item: AssetItem, isEdit: boolean) {
    setAssets((prev) =>
      isEdit ? prev.map((a) => (a.id === item.id ? item : a)) : [item, ...prev]
    );
    notify(isEdit ? 'Unit diperbarui' : 'Unit ditambahkan');
  }

  function handleDeleteAsset(id: string) {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    notify('Unit dihapus');
  }

  function handleSaveKatalog(item: KatalogItem, isEdit: boolean) {
    setKatalog((prev) =>
      isEdit ? prev.map((k) => (k.id === item.id ? item : k)) : [item, ...prev]
    );
    notify(isEdit ? 'Item katalog diperbarui' : 'Item katalog ditambahkan');
  }

  function handleDeleteKatalog(id: string) {
    setKatalog((prev) => prev.filter((k) => k.id !== id));
    notify('Item katalog dihapus');
  }

  function handleTogglePartReady(id: string) {
    setSpareparts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ready: !p.ready } : p))
    );
  }

  function handleSavePart(item: SparepartItem, isEdit: boolean) {
    setSpareparts((prev) =>
      isEdit ? prev.map((p) => (p.id === item.id ? item : p)) : [item, ...prev]
    );
    notify(isEdit ? 'Sparepart diperbarui' : 'Sparepart ditambahkan');
  }

  function handleDeletePart(id: string) {
    setSpareparts((prev) => prev.filter((p) => p.id !== id));
    notify('Sparepart dihapus');
  }

  function handleSaveRiwayat(log: RiwayatItem, isEdit: boolean) {
    setRiwayat((prev) =>
      isEdit ? prev.map((r) => (r.id === log.id ? log : r)) : [log, ...prev]
    );
    notify(isEdit ? 'Catatan riwayat diperbarui' : 'Catatan riwayat disimpan');
  }

  function handleDeleteRiwayat(id: string) {
    setRiwayat((prev) => prev.filter((r) => r.id !== id));
    notify('Catatan riwayat dihapus');
  }

  return (
    <AppShell
      activeNav={activeNav}
      pageBadge={PAGE_BADGE_MAP[currentKey] || 'Beranda'}
      onNavigate={handleNavigate}
      onOpenKamus={() => setKamusOpen(true)}
    >
      {dbConnected === false && (
        <div className="rounded-xl bg-[#EFF6FF] px-3 py-2 text-[11.5px] font-medium text-[#1D4ED8]">
          Mode pratinjau lokal aktif — perubahan tersimpan di sesi ini (Supabase live belum tersambung).
        </div>
      )}

      {viewMode === 'beranda' && (
        <BerandaView
          assets={assets}
          katalog={katalog}
          spareparts={spareparts}
          riwayat={riwayat}
          onNavigate={handleNavigate}
          onOpenFlow={handleOpenFlow}
          onQuickSelectAsset={(id) => {
            setOpenAssetId(id);
            setViewMode('aset');
          }}
        />
      )}

      {viewMode === 'flow' && (
        <DiagnosaFlowView
          activeTab={flowTab}
          onChangeTab={setFlowTab}
          assets={assets}
          spareparts={spareparts}
          onTogglePartReady={handleTogglePartReady}
          onSavePart={handleSavePart}
          onDeletePart={handleDeletePart}
          onNotify={notify}
          onOpenRiwayatFromFlow={(assetId, summary) => {
            setRiwayatPrefill({ assetId, actionText: summary });
            setViewMode('riwayat');
          }}
        />
      )}

      {viewMode === 'aset' && (
        <AsetView
          assets={assets}
          initialOpenAssetId={openAssetId}
          onSaveAsset={handleSaveAsset}
          onDeleteAsset={handleDeleteAsset}
          onNotify={notify}
          onLogHistoryForAsset={(unit) => {
            setRiwayatPrefill({
              assetId: unit.id,
              actionText: ''
            });
            setViewMode('riwayat');
          }}
        />
      )}

      {viewMode === 'katalog' && (
        <KatalogView
          items={katalog}
          onSaveItem={handleSaveKatalog}
          onDeleteItem={handleDeleteKatalog}
          onNotify={notify}
        />
      )}

      {viewMode === 'riwayat' && (
        <RiwayatView
          logs={riwayat}
          assets={assets}
          onSaveLog={handleSaveRiwayat}
          onDeleteLog={handleDeleteRiwayat}
          onNotify={notify}
          prefill={riwayatPrefill}
          onClearPrefill={() => setRiwayatPrefill(null)}
        />
      )}

      <KamusModal
        open={kamusOpen}
        title={kamusData.title}
        subtitle={kamusData.subtitle}
        sections={kamusData.sections}
        onClose={() => setKamusOpen(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[85] max-w-[90vw] rounded-full bg-white border border-[#E2E8F0] shadow-md px-4 py-2 text-[12.5px] font-semibold text-[#1E293B]"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
