'use client';

import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import type {
  KatalogItem,
  KatalogMode,
  KatalogStatus,
  KatalogTab
} from '@/lib/miaTypes';
import { buildMarketplaceUrl } from '@/lib/miaSeedData';
import { BottomSheetPicker } from './BottomSheetPicker';

interface KatalogViewProps {
  items: KatalogItem[];
  onSaveItem: (item: KatalogItem, isEdit: boolean) => void;
  onDeleteItem: (id: string) => void;
  onNotify: (msg: string) => void;
}

const TAB_LABEL: Record<KatalogTab, string> = {
  alat: 'Alat Kerja',
  ukur: 'Alat Ukur',
  perlengkapan: 'Perlengkapan'
};

const SUBCAT_BY_TAB: Record<KatalogTab, string[]> = {
  alat: ['Alat Tangan', 'Alat Listrik', 'Aksesoris'],
  ukur: ['Kelistrikan', 'Mekanik', 'Dimensi'],
  perlengkapan: ['Pelindung', 'Kimia & Perawatan', 'Elektronik']
};

const STATUS_BADGE: Record<KatalogStatus, string> = {
  Punya: 'badge-green',
  'Perlu Beli': 'badge-yellow',
  Rusak: 'badge-red'
};

export function KatalogView({
  items,
  onSaveItem,
  onDeleteItem,
  onNotify
}: KatalogViewProps) {
  const [activeTab, setActiveTab] = useState<KatalogTab>('alat');
  const [statusFilter, setStatusFilter] = useState<'Semua' | KatalogStatus>('Semua');
  const [search, setSearch] = useState('');

  // Modal state (2-layer form)
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KatalogItem | null>(null);
  const [showExtra, setShowExtra] = useState(false);
  const [tabGroup, setTabGroup] = useState<KatalogTab>('alat');
  const [name, setName] = useState('');
  const [subCat, setSubCat] = useState('Alat Tangan');
  const [itemStatus, setItemStatus] = useState<KatalogStatus>('Punya');
  const [mode, setMode] = useState<KatalogMode>('satuan');
  const [brand, setBrand] = useState('');
  const [code, setCode] = useState('');
  const [sizeLabel, setSizeLabel] = useState('');
  const [unitLabel, setUnitLabel] = useState('pcs');
  const [notes, setNotes] = useState('');

  const tabItems = items.filter((i) => i.tab_group === activeTab);
  const needBuyCount = items.filter((i) => i.item_status === 'Perlu Beli').length;
  const brokenCount = items.filter((i) => i.item_status === 'Rusak').length;

  const filtered = tabItems.filter((i) => {
    if (statusFilter !== 'Semua' && i.item_status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hit =
        i.name.toLowerCase().includes(q) ||
        i.sub_cat.toLowerCase().includes(q) ||
        (i.brand || '').toLowerCase().includes(q) ||
        (i.code || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  function openAdd() {
    setEditing(null);
    setTabGroup(activeTab);
    setSubCat(SUBCAT_BY_TAB[activeTab][0]);
    setName('');
    setItemStatus('Punya');
    setMode('satuan');
    setBrand('');
    setCode('');
    setSizeLabel('');
    setUnitLabel('pcs');
    setNotes('');
    setShowExtra(false);
    setModalOpen(true);
  }

  function openEdit(item: KatalogItem) {
    setEditing(item);
    setTabGroup(item.tab_group);
    setSubCat(item.sub_cat);
    setName(item.name);
    setItemStatus(item.item_status);
    setMode(item.mode);
    setBrand(item.brand || '');
    setCode(item.code || '');
    setSizeLabel(item.size_label || '');
    setUnitLabel(item.unit_label || 'pcs');
    setNotes(item.notes || '');
    setShowExtra(Boolean(item.brand || item.code || item.size_label || item.notes));
    setModalOpen(true);
  }

  function handleSave() {
    if (!name.trim()) {
      onNotify('Nama alat atau perlengkapan wajib diisi');
      return;
    }
    const item: KatalogItem = {
      id: editing ? editing.id : `kat-${Date.now()}`,
      tab_group: tabGroup,
      name: name.trim(),
      sub_cat: subCat,
      item_status: itemStatus,
      mode,
      brand: brand.trim() || undefined,
      code: code.trim() || undefined,
      size_label: sizeLabel.trim() || undefined,
      unit_label: unitLabel.trim() || 'pcs',
      notes: notes.trim() || undefined,
      set_items: editing?.set_items
    };
    onSaveItem(item, Boolean(editing));
    setModalOpen(false);
    setActiveTab(tabGroup);
  }

  return (
    <div className="space-y-3.5 pt-1">
      <div className="mia-seg-rail grid grid-cols-3 gap-1">
        {(['alat', 'ukur', 'perlengkapan'] as KatalogTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            className={`mia-seg-btn min-h-[38px] text-[12px] ${
              activeTab === t ? 'active' : ''
            }`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {(needBuyCount > 0 || brokenCount > 0) && (
        <div className="mia-accent-strip mia-strip-amber px-3.5 py-2.5 flex items-center justify-between gap-2">
          <p className="text-[12px] text-[#1E293B]">
            <span className="font-semibold">{needBuyCount}</span> Perlu Beli ·{' '}
            <span className="font-semibold">{brokenCount}</span> Rusak
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('Perlu Beli')}
            className="text-[11.5px] font-semibold text-[#92400E]"
          >
            Lihat
          </button>
        </div>
      )}

      <div className="mia-card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Cari di ${TAB_LABEL[activeTab]}...`}
              className="w-full min-h-[40px] rounded-[10px] border border-[#DDE3EC] bg-white pl-9 pr-3 text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[40px] px-3 mia-btn-primary text-[12px] inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Semua', 'Punya', 'Perlu Beli', 'Rusak'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                statusFilter === st
                  ? 'bg-[#FFF7ED] text-[#C2410C]'
                  : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mia-card p-6 text-center space-y-2">
          <p className="text-[13.5px] font-semibold text-[#1E293B]">
            Belum ada item yang cocok
          </p>
          <p className="text-[12px] text-[#64748B]">
            Ubah kata kunci pencarian atau pilih filter status lain.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <article key={item.id} className="mia-card p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-semibold text-[#1E293B] leading-snug">
                    {item.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="badge-blue px-2 py-0.5 text-[10.5px] font-semibold">
                      {item.sub_cat}
                    </span>
                    {item.brand && (
                      <span className="badge-slate px-2 py-0.5 text-[10.5px] font-semibold">
                        {item.brand}
                      </span>
                    )}
                    {item.size_label && (
                      <span className="text-[11.5px] text-[#475569]">{item.size_label}</span>
                    )}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold shrink-0 ${
                    STATUS_BADGE[item.item_status]
                  }`}
                >
                  {item.item_status}
                </span>
              </div>

              {item.mode === 'set' && item.set_items && item.set_items.length > 0 && (
                <p className="text-[11.5px] text-[#475569] bg-[#F8FAFC] rounded-lg px-2.5 py-1.5">
                  Isi set: {item.set_items.join(' · ')}
                </p>
              )}

              {item.notes && (
                <p className="text-[11.5px] text-[#64748B] leading-snug">{item.notes}</p>
              )}

              <div className="flex items-center gap-1.5 pt-1 border-t border-[#F1F5F9]">
                {item.item_status !== 'Punya' && (
                  <>
                    <a
                      href={buildMarketplaceUrl('shopee', item.name, 'terlaris')}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <span>Shopee</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={buildMarketplaceUrl('tokopedia', item.name, 'terlaris')}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#ECFDF5] text-[#047857] text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <span>Tokopedia</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEdit(item)}
                    className="w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#475569] flex items-center justify-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${item.name}`}
                    onClick={() => {
                      if (typeof window === 'undefined' || window.confirm(`Hapus "${item.name}"?`)) {
                        onDeleteItem(item.id);
                      }
                    }}
                    className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[88vh] overflow-y-auto p-4 space-y-3"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1E293B]">
                {editing ? 'Edit Item Katalog' : 'Tambah Item Katalog'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
              Data Dasar
            </p>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Nama Alat / Perlengkapan
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Contact Cleaner Elektronik"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <BottomSheetPicker
                label="Tab Kategori"
                value={tabGroup}
                onChange={(v) => {
                  const next = v as KatalogTab;
                  setTabGroup(next);
                  setSubCat(SUBCAT_BY_TAB[next][0]);
                }}
                options={[
                  { value: 'alat', label: 'Alat Kerja' },
                  { value: 'ukur', label: 'Alat Ukur' },
                  { value: 'perlengkapan', label: 'Perlengkapan' }
                ]}
              />
              <BottomSheetPicker
                label="Status"
                value={itemStatus}
                onChange={(v) => setItemStatus(v as KatalogStatus)}
                options={[
                  { value: 'Punya', label: 'Punya' },
                  { value: 'Perlu Beli', label: 'Perlu Beli' },
                  { value: 'Rusak', label: 'Rusak' }
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <BottomSheetPicker
                label="Sub-Kategori"
                value={subCat}
                onChange={setSubCat}
                options={SUBCAT_BY_TAB[tabGroup].map((s) => ({ value: s, label: s }))}
              />
              <BottomSheetPicker
                label="Bentuk"
                value={mode}
                onChange={(v) => setMode(v as KatalogMode)}
                options={[
                  { value: 'satuan', label: 'Satuan' },
                  { value: 'set', label: 'Set / Paket' }
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowExtra((p) => !p)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F8FAFC] flex items-center justify-between text-[12.5px] font-semibold text-[#334155]"
            >
              <span>Spesifikasi Tambahan (Opsional)</span>
              {showExtra ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showExtra && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Merk
                    </label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Tekiro / Sanwa"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Kode Tipe
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="CD800a"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Ukuran
                    </label>
                    <input
                      type="text"
                      value={sizeLabel}
                      onChange={(e) => setSizeLabel(e.target.value)}
                      placeholder="8 mm / 360 mL"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Satuan
                    </label>
                    <input
                      type="text"
                      value={unitLabel}
                      onChange={(e) => setUnitLabel(e.target.value)}
                      placeholder="pcs / box / roll"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                    Catatan
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-[10px] border border-[#DDE3EC] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[44px] mia-btn-primary text-[13.5px]"
            >
              Simpan Item
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
