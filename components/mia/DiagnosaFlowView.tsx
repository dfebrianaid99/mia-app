'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X
} from 'lucide-react';
import type {
  AssetItem,
  FlowTabKey,
  MarketplaceSort,
  SparepartDomain,
  SparepartGroup,
  SparepartItem
} from '@/lib/miaTypes';
import { REFERENCE_DIAGRAMS, buildMarketplaceUrl } from '@/lib/miaSeedData';
import { BottomSheetPicker } from './BottomSheetPicker';

interface DiagnosaFlowViewProps {
  activeTab: FlowTabKey;
  onChangeTab: (tab: FlowTabKey) => void;
  assets: AssetItem[];
  spareparts: SparepartItem[];
  onTogglePartReady: (id: string) => void;
  onSavePart: (item: SparepartItem, isEdit: boolean) => void;
  onDeletePart: (id: string) => void;
  onNotify: (msg: string) => void;
  onOpenRiwayatFromFlow: (assetId: string | null, summary: string) => void;
}

const DOMAIN_BRANDS: Record<SparepartDomain, string[]> = {
  otomotif: ['OEM', 'BRT', 'KTC', 'Moto1'],
  elektronik: ['OEM', 'Delta', 'Chicony', 'LiteOn', 'Sharp', 'LG', 'Panasonic']
};

const PROCEDURE_PHASES = [
  {
    id: 'persiapan',
    title: 'Fase 1: Persiapan & Keselamatan',
    steps: [
      { id: 'p1', text: 'Pastikan mesin dingin / sumber listrik sudah dicabut total.' },
      { id: 'p2', text: 'Pakai sarung tangan kerja dan siapkan wadah baut terpisah.' },
      { id: 'p3', text: 'Dokumentasikan posisi kabel atau urutan komponen dengan foto HP.' }
    ]
  },
  {
    id: 'periksa',
    title: 'Fase 2: Pembongkaran & Pengukuran',
    steps: [
      { id: 'p4', text: 'Buka penutup secara merata tanpa memaksa klip plastik.' },
      { id: 'p5', text: 'Bersihkan debu kering/kerak sebelum menilai kondisi komponen.' },
      { id: 'p6', text: 'Bandingkan nilai ukur dengan batas normal di tab Referensi.' }
    ]
  },
  {
    id: 'uji',
    title: 'Fase 3: Perakitan & Uji Fungsi',
    steps: [
      { id: 'p7', text: 'Pasang kembali komponen sesuai arah dan kekencangan merata.' },
      { id: 'p8', text: 'Lakukan uji jalan / uji nyala singkat 5 menit sambil amati suara & suhu.' },
      { id: 'p9', text: 'Catat hasil pengerjaan dan tindak lanjut ke halaman Riwayat.' }
    ]
  }
];

export function DiagnosaFlowView({
  activeTab,
  onChangeTab,
  assets,
  spareparts,
  onTogglePartReady,
  onSavePart,
  onDeletePart,
  onNotify,
  onOpenRiwayatFromFlow
}: DiagnosaFlowViewProps) {
  // Analisa state
  const [selectedAssetId, setSelectedAssetId] = useState(assets[0]?.id || '');
  const [mode, setMode] = useState<'perbaikan' | 'perawatan'>('perbaikan');
  const [symptom, setSymptom] = useState('Getar ringan saat tarikan awal 20–30 km/jam');
  const [hasBurnSmell, setHasBurnSmell] = useState(false);
  const [hasPowerLeak, setHasPowerLeak] = useState(false);
  const [freeNote, setFreeNote] = useState('');

  // Referensi filter
  const [refFilter, setRefFilter] = useState<'Semua' | 'Otomotif' | 'Elektronik'>('Semua');
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  // Prosedur checks
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  // Sparepart controls
  const [marketSort, setMarketSort] = useState<MarketplaceSort>('terlaris');
  const [spDomainFilter, setSpDomainFilter] = useState<'semua' | SparepartDomain>('semua');
  const [partModalOpen, setPartModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<SparepartItem | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [draftGroup, setDraftGroup] = useState<SparepartGroup>('main');
  const [draftDomain, setDraftDomain] = useState<SparepartDomain>('otomotif');
  const [draftBrand, setDraftBrand] = useState('OEM');
  const [draftQty, setDraftQty] = useState('1 pcs');
  const [draftNote, setDraftNote] = useState('');
  const [draftReason, setDraftReason] = useState('');

  const selectedAsset = assets.find((a) => a.id === selectedAssetId) || assets[0];
  const stopGate = hasBurnSmell || hasPowerLeak;

  const filteredDiagrams =
    refFilter === 'Semua'
      ? REFERENCE_DIAGRAMS
      : REFERENCE_DIAGRAMS.filter((d) => d.category === refFilter);

  const visibleParts =
    spDomainFilter === 'semua'
      ? spareparts
      : spareparts.filter((p) => p.domain === spDomainFilter);

  const mainParts = visibleParts.filter((p) => p.item_group === 'main');
  const onceParts = visibleParts.filter((p) => p.item_group === 'once');

  const doneCount = Object.values(checkedSteps).filter(Boolean).length;
  const totalSteps = PROCEDURE_PHASES.reduce((acc, p) => acc + p.steps.length, 0);

  function copyText(text: string, label: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify(`${label} disalin`);
  }

  function handleResetAnalisa() {
    if (typeof window !== 'undefined') {
      const ok = window.confirm('Reset jawaban analisa saat ini?');
      if (!ok) return;
    }
    setSymptom('');
    setHasBurnSmell(false);
    setHasPowerLeak(false);
    setFreeNote('');
    onNotify('Analisa direset');
  }

  function handleCopySummary() {
    const lines = [
      `Ringkasan Diagnosa MIA`,
      `Unit: ${selectedAsset ? `${selectedAsset.name} (${selectedAsset.model_code})` : '-'}`,
      `Mode: ${mode === 'perbaikan' ? 'Perbaikan' : 'Perawatan Rutin'}`,
      `Gejala: ${symptom || '-'}`,
      `Status Aman: ${stopGate ? 'STOP GATE — Rujuk Teknisi' : 'Aman Lanjut Pemeriksaan'}`,
      freeNote.trim() ? `Catatan Tambahan: ${freeNote.trim()}` : null
    ].filter(Boolean);
    copyText(lines.join('\n'), 'Ringkasan diagnosa');
  }

  function openAddPart(group: SparepartGroup) {
    setEditingPart(null);
    setDraftGroup(group);
    setDraftDomain(selectedAsset?.domain === 'Elektronik' ? 'elektronik' : 'otomotif');
    setDraftName('');
    setDraftCode('');
    setDraftBrand('OEM');
    setDraftQty('1 pcs');
    setDraftNote('');
    setDraftReason(group === 'main' && symptom ? `Dari Analisa: ${symptom}` : '');
    setPartModalOpen(true);
  }

  function openEditPart(item: SparepartItem) {
    setEditingPart(item);
    setDraftGroup(item.item_group);
    setDraftDomain(item.domain);
    setDraftName(item.name);
    setDraftCode(item.part_code || '');
    setDraftBrand(item.brand_choice || 'OEM');
    setDraftQty(item.qty || '1 pcs');
    setDraftNote(item.user_note || '');
    setDraftReason(item.reason || '');
    setPartModalOpen(true);
  }

  function handleSavePartSubmit() {
    if (!draftName.trim()) {
      onNotify('Nama sparepart wajib diisi');
      return;
    }
    const baseOptions =
      editingPart?.brand_options?.length
        ? editingPart.brand_options
        : draftDomain === 'otomotif'
          ? ['OEM', 'BRT', 'KTC', 'Moto1']
          : ['OEM', 'Delta', 'Chicony', 'LiteOn'];

    const item: SparepartItem = {
      id: editingPart ? editingPart.id : `sp-${Date.now()}`,
      asset_id: editingPart?.asset_id ?? selectedAsset?.id ?? null,
      domain: draftDomain,
      item_group: draftGroup,
      name: draftName.trim(),
      part_code: draftCode.trim() || undefined,
      brand_choice: draftBrand || 'OEM',
      brand_options: baseOptions,
      qty: draftQty.trim() || '1 pcs',
      reason: draftReason.trim() || undefined,
      user_note: draftNote.trim() || undefined,
      shopee_query: editingPart?.shopee_query || `${draftName.trim()} ${draftCode.trim()}`.trim(),
      tokopedia_query:
        editingPart?.tokopedia_query || `${draftName.trim()} ${draftCode.trim()}`.trim(),
      ready: editingPart ? editingPart.ready : false
    };
    onSavePart(item, Boolean(editingPart));
    setPartModalOpen(false);
  }

  function renderPartCard(item: SparepartItem) {
    const query = `${item.name}${item.brand_choice && item.brand_choice !== 'OEM' ? ` ${item.brand_choice}` : ''}`;
    return (
      <article key={item.id} className="mia-card p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-semibold text-[#1E293B] leading-snug">
              {item.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              {item.part_code && (
                <span className="badge-slate px-2 py-0.5 text-[10.5px] font-semibold">
                  {item.part_code}
                </span>
              )}
              <span className="badge-blue px-2 py-0.5 text-[10.5px] font-semibold">
                {item.brand_choice || 'OEM'}
              </span>
              <span className="text-[11.5px] text-[#475569]">{item.qty}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTogglePartReady(item.id)}
            className={`shrink-0 min-h-[34px] px-2.5 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 ${
              item.ready
                ? 'bg-[#ECFDF5] text-[#047857]'
                : 'bg-[#F1F5F9] text-[#334155]'
            }`}
          >
            {item.ready ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Siap</span>
              </>
            ) : (
              <span>Tandai Siap</span>
            )}
          </button>
        </div>

        {item.reason && (
          <p className="text-[11.5px] text-[#475569] bg-[#F8FAFC] rounded-lg px-2.5 py-1.5 leading-snug">
            {item.reason}
          </p>
        )}

        {item.user_note && (
          <p className="text-[11.5px] text-[#92400E] bg-[#FFFBEB] rounded-lg px-2.5 py-1.5 leading-snug">
            Catatan: {item.user_note}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {item.brand_options.map((brand) => {
            const active = (item.brand_choice || 'OEM') === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => onSavePart({ ...item, brand_choice: brand }, true)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                  active
                    ? 'bg-[#FFF7ED] text-[#C2410C]'
                    : 'bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F1F5F9]">
          <a
            href={buildMarketplaceUrl('shopee', query, marketSort)}
            target="_blank"
            rel="noreferrer"
            className="min-h-[34px] px-2.5 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[11.5px] font-semibold inline-flex items-center gap-1"
          >
            <span>Shopee</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href={buildMarketplaceUrl('tokopedia', query, marketSort)}
            target="_blank"
            rel="noreferrer"
            className="min-h-[34px] px-2.5 rounded-lg bg-[#ECFDF5] text-[#047857] text-[11.5px] font-semibold inline-flex items-center gap-1"
          >
            <span>Tokopedia</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => copyText(query, 'Kata kunci')}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#F1F5F9] text-[#334155] text-[11.5px] font-semibold inline-flex items-center gap-1"
          >
            <Copy className="w-3 h-3" />
            <span>Salin</span>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              aria-label={`Edit ${item.name}`}
              onClick={() => openEditPart(item)}
              className="w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#475569] flex items-center justify-center"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Hapus ${item.name}`}
              onClick={() => {
                if (typeof window === 'undefined' || window.confirm(`Hapus "${item.name}"?`)) {
                  onDeletePart(item.id);
                }
              }}
              className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-3.5 pt-1">
      <div className="mia-seg-rail grid grid-cols-4 gap-1">
        {(
          [
            { key: 'analisa', label: 'Analisa' },
            { key: 'referensi', label: 'Referensi' },
            { key: 'prosedur', label: 'Prosedur' },
            { key: 'sparepart', label: 'Sparepart' }
          ] as { key: FlowTabKey; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChangeTab(tab.key)}
            className={`mia-seg-btn min-h-[38px] text-[12px] ${
              activeTab === tab.key ? 'active' : ''
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'analisa' && (
        <div className="space-y-3">
          <section className="mia-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#1E293B]">Input Gejala &amp; Unit</h2>
              <button
                type="button"
                onClick={handleResetAnalisa}
                className="text-[11.5px] font-semibold text-[#64748B] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <BottomSheetPicker
              label="Pilih Unit Aset"
              title="Pilih Unit yang Dicek"
              value={selectedAssetId}
              onChange={setSelectedAssetId}
              options={assets
                .filter((a) => a.status !== 'Diarsipkan')
                .map((a) => ({
                  value: a.id,
                  label: a.name,
                  description: `${a.domain} · ${a.model_code}`
                }))}
            />

            <div className="mia-seg-rail grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setMode('perbaikan')}
                className={`mia-seg-btn min-h-[38px] text-[12.5px] ${
                  mode === 'perbaikan' ? 'active' : ''
                }`}
              >
                Perbaikan
              </button>
              <button
                type="button"
                onClick={() => setMode('perawatan')}
                className={`mia-seg-btn min-h-[38px] text-[12.5px] ${
                  mode === 'perawatan' ? 'active' : ''
                }`}
              >
                Perawatan Rutin
              </button>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Gejala Utama
              </label>
              <input
                type="text"
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="Contoh: Getar awal, adaptor tidak mengisi, kulkas kurang dingin"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] bg-white px-3 text-[13.5px] text-[#1E293B]"
              />
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-[11.5px] font-semibold text-[#475569]">Cek Keamanan (Stop Gate)</p>
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasBurnSmell}
                  onChange={(e) => setHasBurnSmell(e.target.checked)}
                  className="w-4 h-4 accent-[#EA580C]"
                />
                <span className="text-[12.5px] text-[#1E293B]">
                  Ada bau terbakar, asap, atau kabel meleleh
                </span>
              </label>
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasPowerLeak}
                  onChange={(e) => setHasPowerLeak(e.target.checked)}
                  className="w-4 h-4 accent-[#EA580C]"
                />
                <span className="text-[12.5px] text-[#1E293B]">
                  Ada risiko setrum tegangan tinggi atau kebocoran bahan bakar
                </span>
              </label>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Catatan Bebas Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={freeNote}
                onChange={(e) => setFreeNote(e.target.value)}
                placeholder="Tulis kapan gejala muncul, bunyi khusus, atau hasil cek awal..."
                className="w-full rounded-[10px] border border-[#DDE3EC] bg-white px-3 py-2 text-[13px] text-[#1E293B]"
              />
            </div>
          </section>

          <section
            className={`mia-accent-strip p-4 space-y-2 ${
              stopGate ? 'mia-strip-red' : 'mia-strip-green'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {stopGate ? (
                <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
              ) : (
                <Check className="w-4 h-4 text-[#047857]" />
              )}
              <span
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                  stopGate ? 'badge-red' : 'badge-green'
                }`}
              >
                {stopGate ? 'Stop Gate Aktif' : 'Aman Lanjut'}
              </span>
            </div>
            <p className="text-[12.5px] text-[#1E293B] leading-relaxed">
              {stopGate
                ? 'Hentikan pembongkaran mandiri. Amankan unit dan rujuk ke bengkel atau teknisi spesialis.'
                : 'Lanjutkan pengecekan visual & batas ukur di tab Referensi, lalu ikuti langkah di tab Prosedur.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[38px] px-3 rounded-lg bg-[#F1F5F9] text-[#334155] text-[12px] font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Ringkasan Diagnosa</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('referensi')}
                className="min-h-[38px] px-3.5 mia-btn-primary text-[12px] inline-flex items-center gap-1.5"
              >
                <span>Ke Referensi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'referensi' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5">
            {(['Semua', 'Otomotif', 'Elektronik'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRefFilter(f)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold ${
                  refFilter === f
                    ? 'bg-[#FFF7ED] text-[#C2410C]'
                    : 'bg-white text-[#475569] border border-[#EAEEF4]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3">
            {filteredDiagrams.map((d) => (
              <article key={d.id} className="mia-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setZoomImg(d.src)}
                  className="w-full block bg-[#F8FAFC]"
                >
                  <img
                    src={d.src}
                    alt={d.title}
                    className="w-full h-44 object-cover"
                    loading="lazy"
                  />
                </button>
                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-[#1E293B]">{d.title}</h3>
                    <span className="badge-blue px-2 py-0.5 text-[10.5px] font-semibold shrink-0">
                      {d.category}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#475569] leading-relaxed">{d.caption}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onChangeTab('analisa')}
              className="min-h-[40px] px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-[#334155] text-[12.5px] font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Analisa</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('prosedur')}
              className="min-h-[40px] px-4 mia-btn-primary text-[12.5px] inline-flex items-center gap-1"
            >
              <span>Prosedur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'prosedur' && (
        <div className="space-y-3">
          <div className="mia-card p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-[#1E293B]">Progres Langkah Kerja</p>
              <p className="text-[11.5px] text-[#64748B]">
                {doneCount} dari {totalSteps} langkah dicentang
              </p>
            </div>
            <span className="badge-orange px-2.5 py-1 text-[11.5px] font-semibold">
              {Math.round((doneCount / totalSteps) * 100)}%
            </span>
          </div>

          {PROCEDURE_PHASES.map((phase) => (
            <section key={phase.id} className="mia-card p-4 space-y-2.5">
              <h3 className="text-[13px] font-bold text-[#1E293B]">{phase.title}</h3>
              <div className="space-y-2">
                {phase.steps.map((st) => {
                  const checked = Boolean(checkedSteps[st.id]);
                  return (
                    <label
                      key={st.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer ${
                        checked ? 'bg-[#ECFDF5]' : 'bg-[#F8FAFC]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedSteps((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                        }
                        className="mt-0.5 w-4 h-4 accent-[#047857] shrink-0"
                      />
                      <span
                        className={`text-[12.5px] leading-snug ${
                          checked ? 'text-[#047857] line-through' : 'text-[#1E293B]'
                        }`}
                      >
                        {st.text}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onChangeTab('referensi')}
              className="min-h-[40px] px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-[#334155] text-[12.5px] font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Referensi</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenRiwayatFromFlow(
                  selectedAsset?.id || null,
                  symptom || 'Pemeriksaan mandiri'
                )
              }
              className="min-h-[40px] px-3 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] text-[12px] font-semibold"
            >
              Catat ke Riwayat
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('sparepart')}
              className="min-h-[40px] px-4 mia-btn-primary text-[12.5px] inline-flex items-center gap-1"
            >
              <span>Sparepart</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'sparepart' && (
        <div className="space-y-3">
          <div className="mia-card p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-[#475569]">
                Harga asli sesuai Shopee &amp; Tokopedia
              </p>
              <button
                type="button"
                onClick={() => openAddPart('main')}
                className="min-h-[34px] px-2.5 mia-btn-primary text-[11.5px] inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {(['semua', 'otomotif', 'elektronik'] as const).map((dom) => (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => setSpDomainFilter(dom)}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                      spDomainFilter === dom
                        ? 'bg-[#FFF7ED] text-[#C2410C]'
                        : 'bg-[#F1F5F9] text-[#475569]'
                    }`}
                  >
                    {dom === 'semua' ? 'Semua' : dom === 'otomotif' ? 'Otomotif' : 'Elektronik'}
                  </button>
                ))}
              </div>

              <div className="mia-seg-rail grid grid-cols-2 p-0.5">
                <button
                  type="button"
                  onClick={() => setMarketSort('terlaris')}
                  className={`mia-seg-btn px-2.5 py-1 text-[11px] ${
                    marketSort === 'terlaris' ? 'active' : ''
                  }`}
                >
                  Terlaris
                </button>
                <button
                  type="button"
                  onClick={() => setMarketSort('termurah')}
                  className={`mia-seg-btn px-2.5 py-1 text-[11px] ${
                    marketSort === 'termurah' ? 'active' : ''
                  }`}
                >
                  Termurah
                </button>
              </div>
            </div>
          </div>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#1E293B]">
                Part Utama ({mainParts.length})
              </h2>
            </div>
            {mainParts.map(renderPartCard)}
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#1E293B]">
                Sekalian Diganti ({onceParts.length})
              </h2>
              <button
                type="button"
                onClick={() => openAddPart('once')}
                className="text-[11.5px] font-semibold text-[#EA580C]"
              >
                + Tambah
              </button>
            </div>
            {onceParts.map(renderPartCard)}
          </section>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onChangeTab('prosedur')}
              className="min-h-[40px] px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-[#334155] text-[12.5px] font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Prosedur</span>
            </button>
          </div>
        </div>
      )}

      {zoomImg && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setZoomImg(null)}
        >
          <img src={zoomImg} alt="Diagram referensi" className="max-w-full max-h-[85vh] rounded-xl bg-white" />
        </div>
      )}

      {partModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPartModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[88vh] overflow-y-auto p-4 space-y-3"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1E293B]">
                {editingPart ? 'Edit Sparepart' : 'Tambah Sparepart'}
              </h3>
              <button
                type="button"
                onClick={() => setPartModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <BottomSheetPicker
                label="Kelompok"
                value={draftGroup}
                onChange={(v) => setDraftGroup(v as SparepartGroup)}
                options={[
                  { value: 'main', label: 'Part Utama' },
                  { value: 'once', label: 'Sekalian Diganti' }
                ]}
              />
              <BottomSheetPicker
                label="Kategori"
                value={draftDomain}
                onChange={(v) => {
                  const next = v as SparepartDomain;
                  setDraftDomain(next);
                  setDraftBrand('OEM');
                }}
                options={[
                  { value: 'otomotif', label: 'Otomotif' },
                  { value: 'elektronik', label: 'Elektronik' }
                ]}
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Nama Komponen
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Contoh: Roller Set CVT"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Kode Part (Opsional)
                </label>
                <input
                  type="text"
                  value={draftCode}
                  onChange={(e) => setDraftCode(e.target.value)}
                  placeholder="KWN-900"
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Jumlah
                </label>
                <input
                  type="text"
                  value={draftQty}
                  onChange={(e) => setDraftQty(e.target.value)}
                  placeholder="1 pcs / 1 set"
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
                />
              </div>
            </div>

            <BottomSheetPicker
              label="Pilihan Merk"
              value={draftBrand}
              onChange={setDraftBrand}
              options={(editingPart?.brand_options || DOMAIN_BRANDS[draftDomain]).map((b) => ({
                value: b,
                label: b
              }))}
            />

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Alasan / Asal Analisa (Opsional)
              </label>
              <input
                type="text"
                value={draftReason}
                onChange={(e) => setDraftReason(e.target.value)}
                placeholder="Dari Analisa: ..."
                className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] px-3 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                className="w-full rounded-[10px] border border-[#DDE3EC] px-3 py-2 text-[13px]"
              />
            </div>

            <button
              type="button"
              onClick={handleSavePartSubmit}
              className="w-full min-h-[44px] mia-btn-primary text-[13.5px]"
            >
              Simpan Sparepart
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
