'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import type { AssetDomain, AssetItem, AssetStatus } from '@/lib/miaTypes';
import { BottomSheetPicker } from './BottomSheetPicker';

interface AsetViewProps {
  assets: AssetItem[];
  onSaveAsset: (asset: AssetItem, isEdit: boolean) => void;
  onDeleteAsset: (id: string) => void;
  onLogHistoryForAsset: (asset: AssetItem) => void;
  onNotify: (msg: string) => void;
  initialOpenAssetId?: string | null;
}

const STATUS_BADGE: Record<AssetStatus, string> = {
  Terawat: 'badge-green',
  'Perlu Cek': 'badge-yellow',
  'Jatuh Tempo': 'badge-red',
  Diarsipkan: 'badge-slate'
};

export function AsetView({
  assets,
  onSaveAsset,
  onDeleteAsset,
  onLogHistoryForAsset,
  onNotify,
  initialOpenAssetId
}: AsetViewProps) {
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'Semua' | AssetDomain>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | AssetStatus>('Semua');
  const [detailAssetId, setDetailAssetId] = useState<string | null>(initialOpenAssetId || null);

  // Add/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssetItem | null>(null);
  const [name, setName] = useState('');
  const [modelCode, setModelCode] = useState('');
  const [domain, setDomain] = useState<AssetDomain>('Otomotif');
  const [status, setStatus] = useState<AssetStatus>('Terawat');
  const [yearLabel, setYearLabel] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [notes, setNotes] = useState('');

  // Quick KM update inside detail
  const [newKm, setNewKm] = useState('');
  const [newKmNote, setNewKmNote] = useState('');

  const attentionUnits = assets.filter(
    (a) => a.status !== 'Diarsipkan' && (a.status === 'Jatuh Tempo' || a.status === 'Perlu Cek')
  );

  const filtered = assets.filter((a) => {
    if (domainFilter !== 'Semua' && a.domain !== domainFilter) return false;
    if (statusFilter !== 'Semua' && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hit =
        a.name.toLowerCase().includes(q) ||
        a.model_code.toLowerCase().includes(q) ||
        (a.notes || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const detailAsset = detailAssetId ? assets.find((a) => a.id === detailAssetId) || null : null;

  function resetFilters() {
    setSearch('');
    setDomainFilter('Semua');
    setStatusFilter('Semua');
  }

  function openAdd() {
    setEditing(null);
    setName('');
    setModelCode('');
    setDomain('Otomotif');
    setStatus('Terawat');
    setYearLabel('');
    setOdometerKm('');
    setNotes('');
    setFormOpen(true);
  }

  function openEdit(item: AssetItem) {
    setEditing(item);
    setName(item.name);
    setModelCode(item.model_code);
    setDomain(item.domain);
    setStatus(item.status);
    setYearLabel(item.year_label || '');
    setOdometerKm(item.odometer_km > 0 ? String(item.odometer_km) : '');
    setNotes(item.notes || '');
    setFormOpen(true);
  }

  function submitForm() {
    if (!name.trim()) {
      onNotify('Nama unit wajib diisi');
      return;
    }
    const kmNum = Number(odometerKm) || 0;
    const item: AssetItem = {
      id: editing ? editing.id : `asset-${Date.now()}`,
      domain,
      category: domain === 'Otomotif' ? 'Kendaraan' : 'Elektronik',
      name: name.trim(),
      model_code: modelCode.trim() || '-',
      year_label: yearLabel.trim() || undefined,
      status,
      odometer_km: kmNum,
      km_history: editing?.km_history || [],
      specs: editing?.specs || [],
      reminders: editing?.reminders || [],
      notes: notes.trim() || undefined
    };
    onSaveAsset(item, Boolean(editing));
    setFormOpen(false);
    if (editing && detailAssetId === editing.id) {
      setDetailAssetId(item.id);
    }
  }

  function handleAddKm(unit: AssetItem) {
    const kmVal = Number(newKm);
    if (!kmVal || kmVal <= 0) {
      onNotify('Masukkan angka kilometer yang valid');
      return;
    }
    const entry = {
      id: `km-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      km: kmVal,
      note: newKmNote.trim() || undefined
    };
    const updated: AssetItem = {
      ...unit,
      odometer_km: Math.max(unit.odometer_km, kmVal),
      km_history: [entry, ...unit.km_history]
    };
    onSaveAsset(updated, true);
    setNewKm('');
    setNewKmNote('');
    onNotify('Riwayat km ditambahkan');
  }

  function copyUnitSummary(unit: AssetItem) {
    const lines = [
      `Ringkasan Unit MIA`,
      `Nama: ${unit.name}`,
      `Kode Model: ${unit.model_code}${unit.year_label ? ` (${unit.year_label})` : ''}`,
      `Kategori: ${unit.domain} · Status: ${unit.status}`,
      unit.odometer_km > 0 ? `Odometer: ${unit.odometer_km.toLocaleString('id-ID')} km` : null,
      unit.specs.length
        ? `Spesifikasi: ${unit.specs.map((s) => `${s.label}: ${s.value}`).join(' | ')}`
        : null,
      unit.notes ? `Catatan: ${unit.notes}` : null
    ].filter(Boolean);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    onNotify('Ringkasan unit disalin');
  }

  function confirmDelete(unit: AssetItem) {
    if (typeof window !== 'undefined') {
      const msg =
        unit.status === 'Diarsipkan'
          ? `Hapus permanen unit arsip "${unit.name}"?`
          : `Hapus "${unit.name}"? Jika masih ingin menyimpan riwayatnya, ubah status ke Diarsipkan.`;
      if (!window.confirm(msg)) return;
    }
    onDeleteAsset(unit.id);
    if (detailAssetId === unit.id) setDetailAssetId(null);
  }

  return (
    <div className="space-y-3.5 pt-1">
      {attentionUnits.length > 0 && (
        <section className="mia-accent-strip mia-strip-amber p-3.5 space-y-2">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[#92400E]" />
            <p className="text-[12.5px] font-semibold text-[#1E293B]">
              Perlu Perhatian ({attentionUnits.length})
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {attentionUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setDetailAssetId(u.id)}
                className="px-2.5 py-1 rounded-md bg-[#F8FAFC] text-[#1E293B] text-[11.5px] font-medium"
              >
                {u.name}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="mia-card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama unit atau kode model..."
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
          {(['Semua', 'Otomotif', 'Elektronik'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomainFilter(d)}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                domainFilter === d
                  ? 'bg-[#FFF7ED] text-[#C2410C]'
                  : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              {d}
            </button>
          ))}
          <span className="text-[#CBD5E1] px-0.5">|</span>
          {(['Semua', 'Terawat', 'Perlu Cek', 'Jatuh Tempo', 'Diarsipkan'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                statusFilter === s
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mia-card p-6 text-center space-y-2.5">
          <p className="text-[13.5px] font-semibold text-[#1E293B]">
            Tidak ada unit yang cocok
          </p>
          <p className="text-[12px] text-[#64748B]">
            Ubah kata kunci pencarian atau reset filter untuk melihat semua unit.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[38px] px-4 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[12.5px] font-semibold"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((unit) => (
            <article key={unit.id} className="mia-card p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailAssetId(unit.id)}
                  className="text-left min-w-0 flex-1"
                >
                  <h3 className="text-[14px] font-semibold text-[#1E293B] truncate">
                    {unit.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="badge-blue px-2 py-0.5 text-[10.5px] font-semibold">
                      {unit.domain}
                    </span>
                    <span className="badge-slate px-2 py-0.5 text-[10.5px] font-semibold">
                      {unit.model_code}
                    </span>
                    {unit.odometer_km > 0 && (
                      <span className="text-[11.5px] text-[#475569]">
                        {unit.odometer_km.toLocaleString('id-ID')} km
                      </span>
                    )}
                  </div>
                </button>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold shrink-0 ${
                    STATUS_BADGE[unit.status]
                  }`}
                >
                  {unit.status}
                </span>
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setDetailAssetId(unit.id)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#F8FAFC] text-[#334155] text-[11.5px] font-semibold"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => onLogHistoryForAsset(unit)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] text-[11.5px] font-semibold inline-flex items-center gap-1"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Catat Riwayat</span>
                </button>
                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${unit.name}`}
                    onClick={() => openEdit(unit)}
                    className="w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#475569] flex items-center justify-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${unit.name}`}
                    onClick={() => confirmDelete(unit)}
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

      {detailAsset && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailAssetId(null);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[88vh] overflow-y-auto p-4 space-y-3.5"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E293B]">{detailAsset.name}</h3>
                <p className="text-[12px] text-[#64748B]">
                  {detailAsset.domain} · {detailAsset.model_code}
                  {detailAsset.year_label ? ` · ${detailAsset.year_label}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailAssetId(null)}
                className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyUnitSummary(detailAsset)}
                className="min-h-[36px] px-3 rounded-lg bg-[#F1F5F9] text-[#334155] text-[12px] font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Ringkasan Unit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDetailAssetId(null);
                  onLogHistoryForAsset(detailAsset);
                }}
                className="min-h-[36px] px-3 mia-btn-primary text-[12px] inline-flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5" />
                <span>Catat ke Riwayat</span>
              </button>
            </div>

            {detailAsset.specs.length > 0 && (
              <div className="rounded-xl bg-[#F8FAFC] p-3 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Spesifikasi Kunci
                </p>
                {detailAsset.specs.map((sp) => (
                  <div key={sp.label} className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="text-[#475569]">{sp.label}</span>
                    <span className="font-semibold text-[#1E293B] text-right">{sp.value}</span>
                  </div>
                ))}
              </div>
            )}

            {detailAsset.domain === 'Otomotif' && (
              <div className="rounded-xl border border-[#EAEEF4] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-semibold text-[#1E293B]">
                    Riwayat Kilometer (kmHistory)
                  </p>
                  <span className="badge-blue px-2 py-0.5 text-[11px] font-semibold">
                    {detailAsset.odometer_km.toLocaleString('id-ID')} km
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={newKm}
                    onChange={(e) => setNewKm(e.target.value)}
                    placeholder="Km baru"
                    className="w-28 min-h-[38px] rounded-lg border border-[#DDE3EC] px-2.5 text-[12.5px]"
                  />
                  <input
                    type="text"
                    value={newKmNote}
                    onChange={(e) => setNewKmNote(e.target.value)}
                    placeholder="Catatan singkat"
                    className="flex-1 min-h-[38px] rounded-lg border border-[#DDE3EC] px-2.5 text-[12.5px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddKm(detailAsset)}
                    className="min-h-[38px] px-3 mia-btn-primary text-[12px] shrink-0"
                  >
                    Catat
                  </button>
                </div>
                {detailAsset.km_history.length > 0 && (
                  <div className="divide-y divide-[#F1F5F9]">
                    {detailAsset.km_history.map((k) => (
                      <div key={k.id} className="py-1.5 flex items-center justify-between gap-2 text-[12px]">
                        <div>
                          <span className="font-semibold text-[#1E293B]">
                            {k.km.toLocaleString('id-ID')} km
                          </span>
                          {k.note && <span className="text-[#475569]"> · {k.note}</span>}
                        </div>
                        <span className="text-[11px] text-[#64748B] shrink-0">{k.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {detailAsset.notes && (
              <p className="text-[12.5px] text-[#475569] bg-[#F8FAFC] rounded-xl p-3">
                {detailAsset.notes}
              </p>
            )}
          </div>
        </div>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[88vh] overflow-y-auto p-4 space-y-3"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1E293B]">
                {editing ? 'Edit Unit Aset' : 'Tambah Unit Aset'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Nama Unit
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Honda Vario 125"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <BottomSheetPicker
                label="Domain"
                value={domain}
                onChange={(v) => setDomain(v as AssetDomain)}
                options={[
                  { value: 'Otomotif', label: 'Otomotif' },
                  { value: 'Elektronik', label: 'Elektronik' }
                ]}
              />
              <BottomSheetPicker
                label="Status"
                value={status}
                onChange={(v) => setStatus(v as AssetStatus)}
                options={[
                  { value: 'Terawat', label: 'Terawat' },
                  { value: 'Perlu Cek', label: 'Perlu Cek' },
                  { value: 'Jatuh Tempo', label: 'Jatuh Tempo' },
                  { value: 'Diarsipkan', label: 'Diarsipkan' }
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Kode Model
                </label>
                <input
                  type="text"
                  value={modelCode}
                  onChange={(e) => setModelCode(e.target.value)}
                  placeholder="K60R"
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Tahun (Opsional)
                </label>
                <input
                  type="text"
                  value={yearLabel}
                  onChange={(e) => setYearLabel(e.target.value)}
                  placeholder="2021"
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
                />
              </div>
            </div>

            {domain === 'Otomotif' && (
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Odometer Saat Ini (km)
                </label>
                <input
                  type="number"
                  value={odometerKm}
                  onChange={(e) => setOdometerKm(e.target.value)}
                  placeholder="18450"
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
                />
              </div>
            )}

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Catatan (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-[10px] border border-[#DDE3EC] px-3 py-2 text-[13px]"
              />
            </div>

            <button
              type="button"
              onClick={submitForm}
              className="w-full min-h-[44px] mia-btn-primary text-[13.5px]"
            >
              Simpan Unit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
