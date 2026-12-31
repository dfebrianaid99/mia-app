'use client';

import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import type {
  AssetItem,
  RiwayatDoneBy,
  RiwayatItem,
  RiwayatLogType,
  RiwayatOutcome
} from '@/lib/miaTypes';
import { BottomSheetPicker } from './BottomSheetPicker';

interface RiwayatViewProps {
  logs: RiwayatItem[];
  assets: AssetItem[];
  onSaveLog: (log: RiwayatItem, isEdit: boolean) => void;
  onDeleteLog: (id: string) => void;
  onNotify: (msg: string) => void;
  prefill?: { assetId: string | null; actionText?: string } | null;
  onClearPrefill?: () => void;
}

const OUTCOME_BADGE: Record<RiwayatOutcome, string> = {
  Selesai: 'badge-green',
  'Perlu Pantau': 'badge-yellow',
  Dirujuk: 'badge-red'
};

const OUTCOME_STRIP: Record<RiwayatOutcome, string> = {
  Selesai: 'mia-strip-green',
  'Perlu Pantau': 'mia-strip-amber',
  Dirujuk: 'mia-strip-red'
};

export function RiwayatView({
  logs,
  assets,
  onSaveLog,
  onDeleteLog,
  onNotify,
  prefill,
  onClearPrefill
}: RiwayatViewProps) {
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'Semua' | RiwayatOutcome>('Semua');

  // 2-layer modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RiwayatItem | null>(null);
  const [showExtra, setShowExtra] = useState(false);

  const [assetId, setAssetId] = useState(assets[0]?.id || '');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [logType, setLogType] = useState<RiwayatLogType>('perawatan');
  const [actionTaken, setActionTaken] = useState('');
  const [outcome, setOutcome] = useState<RiwayatOutcome>('Selesai');

  // Layer 2 optional details
  const [kmAtService, setKmAtService] = useState('');
  const [partUsed, setPartUsed] = useState('');
  const [brandUsed, setBrandUsed] = useState('');
  const [doneBy, setDoneBy] = useState<RiwayatDoneBy>('Sendiri');
  const [symptom, setSymptom] = useState('');
  const [finding, setFinding] = useState('');
  const [followUp, setFollowUp] = useState('');

  useEffect(() => {
    if (prefill) {
      setEditing(null);
      setAssetId(prefill.assetId || assets[0]?.id || '');
      setServiceDate(new Date().toISOString().slice(0, 10));
      setLogType('perbaikan');
      setActionTaken(prefill.actionText || '');
      setOutcome('Selesai');
      setKmAtService('');
      setPartUsed('');
      setBrandUsed('');
      setDoneBy('Sendiri');
      setSymptom('');
      setFinding('');
      setFollowUp('');
      setShowExtra(false);
      setModalOpen(true);
      onClearPrefill?.();
    }
  }, [prefill, assets, onClearPrefill]);

  const filtered = logs.filter((l) => {
    if (outcomeFilter !== 'Semua' && l.outcome !== outcomeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hit =
        l.asset_name.toLowerCase().includes(q) ||
        l.action_taken.toLowerCase().includes(q) ||
        (l.part_used || '').toLowerCase().includes(q) ||
        (l.finding || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  function openAdd() {
    setEditing(null);
    setAssetId(assets[0]?.id || '');
    setServiceDate(new Date().toISOString().slice(0, 10));
    setLogType('perawatan');
    setActionTaken('');
    setOutcome('Selesai');
    setKmAtService('');
    setPartUsed('');
    setBrandUsed('');
    setDoneBy('Sendiri');
    setSymptom('');
    setFinding('');
    setFollowUp('');
    setShowExtra(false);
    setModalOpen(true);
  }

  function openEdit(item: RiwayatItem) {
    setEditing(item);
    setAssetId(item.asset_id || assets[0]?.id || '');
    setServiceDate(item.service_date);
    setLogType(item.log_type);
    setActionTaken(item.action_taken);
    setOutcome(item.outcome);
    setKmAtService(item.km_at_service || '');
    setPartUsed(item.part_used || '');
    setBrandUsed(item.brand_used || '');
    setDoneBy(item.done_by);
    setSymptom(item.symptom || '');
    setFinding(item.finding || '');
    setFollowUp(item.follow_up || '');
    setShowExtra(
      Boolean(
        item.km_at_service ||
          item.part_used ||
          item.brand_used ||
          item.symptom ||
          item.finding ||
          item.follow_up
      )
    );
    setModalOpen(true);
  }

  function handleSave() {
    if (!actionTaken.trim()) {
      onNotify('Tindakan yang dilakukan wajib diisi');
      return;
    }
    const matchedAsset = assets.find((a) => a.id === assetId);
    const log: RiwayatItem = {
      id: editing ? editing.id : `riw-${Date.now()}`,
      asset_id: matchedAsset?.id || null,
      asset_name: matchedAsset?.name || 'Unit Umum',
      service_date: serviceDate,
      log_type: logType,
      action_taken: actionTaken.trim(),
      outcome,
      done_by: doneBy,
      km_at_service: kmAtService.trim() || undefined,
      part_used: partUsed.trim() || undefined,
      brand_used: brandUsed.trim() || undefined,
      symptom: symptom.trim() || undefined,
      finding: finding.trim() || undefined,
      follow_up: followUp.trim() || undefined
    };
    onSaveLog(log, Boolean(editing));
    setModalOpen(false);
  }

  return (
    <div className="space-y-3.5 pt-1">
      <div className="mia-card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari unit, tindakan, atau komponen..."
              className="w-full min-h-[40px] rounded-[10px] border border-[#DDE3EC] bg-white pl-9 pr-3 text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[40px] px-3 mia-btn-primary text-[12px] inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Catat</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Semua', 'Selesai', 'Perlu Pantau', 'Dirujuk'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setOutcomeFilter(st)}
              className={`px-3 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                outcomeFilter === st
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
            Belum ada catatan riwayat
          </p>
          <p className="text-[12px] text-[#64748B]">
            Klik tombol Catat untuk menyimpan log perawatan atau perbaikan pertama Anda.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`mia-accent-strip p-3.5 space-y-2 ${OUTCOME_STRIP[item.outcome]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#1E293B] truncate">
                    {item.asset_name}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {item.service_date} ·{' '}
                    {item.log_type === 'perawatan' ? 'Perawatan' : 'Perbaikan'} · {item.done_by}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold shrink-0 ${
                    OUTCOME_BADGE[item.outcome]
                  }`}
                >
                  {item.outcome}
                </span>
              </div>

              <p className="text-[13px] text-[#1E293B] leading-snug">{item.action_taken}</p>

              {(item.part_used || item.km_at_service || item.follow_up) && (
                <div className="rounded-lg bg-[#F8FAFC] px-2.5 py-2 space-y-1 text-[11.5px] text-[#475569]">
                  {item.part_used && (
                    <p>
                      <span className="font-semibold text-[#1E293B]">Part:</span> {item.part_used}
                      {item.brand_used ? ` (${item.brand_used})` : ''}
                    </p>
                  )}
                  {item.km_at_service && (
                    <p>
                      <span className="font-semibold text-[#1E293B]">Odometer:</span>{' '}
                      {item.km_at_service}
                    </p>
                  )}
                  {item.follow_up && (
                    <p>
                      <span className="font-semibold text-[#1E293B]">Tindak lanjut:</span>{' '}
                      {item.follow_up}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-1 pt-1 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  aria-label={`Edit catatan ${item.action_taken}`}
                  onClick={() => openEdit(item)}
                  className="w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#475569] flex items-center justify-center"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus catatan ${item.action_taken}`}
                  onClick={() => {
                    if (
                      typeof window === 'undefined' ||
                      window.confirm('Hapus catatan riwayat ini?')
                    ) {
                      onDeleteLog(item.id);
                    }
                  }}
                  className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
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
                {editing ? 'Edit Catatan Riwayat' : 'Catat Riwayat Baru'}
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
              Inti Pekerjaan
            </p>

            <BottomSheetPicker
              label="Unit Aset"
              value={assetId}
              onChange={setAssetId}
              options={assets.map((a) => ({
                value: a.id,
                label: a.name,
                description: `${a.domain} · ${a.model_code}`
              }))}
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                />
              </div>
              <BottomSheetPicker
                label="Jenis Log"
                value={logType}
                onChange={(v) => setLogType(v as RiwayatLogType)}
                options={[
                  { value: 'perawatan', label: 'Perawatan' },
                  { value: 'perbaikan', label: 'Perbaikan' }
                ]}
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Tindakan yang Dilakukan
              </label>
              <textarea
                rows={2}
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="Contoh: Ganti oli mesin & cek tekanan ban"
                className="w-full rounded-[10px] border border-[#DDE3EC] px-3 py-2 text-[13px]"
              />
            </div>

            <BottomSheetPicker
              label="Status Hasil"
              value={outcome}
              onChange={(v) => setOutcome(v as RiwayatOutcome)}
              options={[
                { value: 'Selesai', label: 'Selesai', description: 'Fungsi kembali normal' },
                {
                  value: 'Perlu Pantau',
                  label: 'Perlu Pantau',
                  description: 'Amati pada pemakaian berikutnya'
                },
                {
                  value: 'Dirujuk',
                  label: 'Dirujuk',
                  description: 'Diteruskan ke bengkel / teknisi'
                }
              ]}
            />

            <button
              type="button"
              onClick={() => setShowExtra((p) => !p)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F8FAFC] flex items-center justify-between text-[12.5px] font-semibold text-[#334155]"
            >
              <span>Detail &amp; Tindak Lanjut (Opsional)</span>
              {showExtra ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showExtra && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Odometer (Opsional)
                    </label>
                    <input
                      type="text"
                      value={kmAtService}
                      onChange={(e) => setKmAtService(e.target.value)}
                      placeholder="18.450 km"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                  <BottomSheetPicker
                    label="Dikerjakan Oleh"
                    value={doneBy}
                    onChange={(v) => setDoneBy(v as RiwayatDoneBy)}
                    options={[
                      { value: 'Sendiri', label: 'Sendiri' },
                      { value: 'Bengkel', label: 'Bengkel' }
                    ]}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Part yang Diganti
                    </label>
                    <input
                      type="text"
                      value={partUsed}
                      onChange={(e) => setPartUsed(e.target.value)}
                      placeholder="Roller Set"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Merk Part
                    </label>
                    <input
                      type="text"
                      value={brandUsed}
                      onChange={(e) => setBrandUsed(e.target.value)}
                      placeholder="OEM / BRT"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                    Gejala Awal
                  </label>
                  <input
                    type="text"
                    value={symptom}
                    onChange={(e) => setSymptom(e.target.value)}
                    className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                    Temuan Pemeriksaan
                  </label>
                  <input
                    type="text"
                    value={finding}
                    onChange={(e) => setFinding(e.target.value)}
                    className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                    Tindak Lanjut
                  </label>
                  <input
                    type="text"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    placeholder="Cek ulang 2 minggu lagi"
                    className="w-full min-h-[42px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13px]"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[44px] mia-btn-primary text-[13.5px]"
            >
              Simpan Catatan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
