'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Wrench,
  Sparkles,
  Camera,
  ShieldAlert,
  ShoppingBag,
  ExternalLink,
  Loader2,
  Home,
  Layers,
  BookOpen,
  History,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Play,
  Volume2,
  VolumeX,
  X,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  CheckSquare,
  Square,
  ShoppingCart
} from 'lucide-react';
import {
  fetchAssets,
  createAsset,
  fetchToolbox,
  toggleToolboxItem,
  fetchShoppingList,
  addShoppingItem,
  deleteShoppingItem,
  fetchHistory,
  createHistoryLog
} from '@/lib/miaDataService';

type Category = 'Kendaraan' | 'Elektronik' | 'Rumah';
type MainTab = 'beranda' | 'aset' | 'katalog' | 'riwayat';
type DiagTab = 'analisa' | 'panduan' | 'part';

interface SpecParam {
  group_name?: string;
  parameter_name: string;
  unit: string;
  std_label: string;
  min_ok?: number | null;
  max_ok?: number | null;
  warn_low?: number | null;
  direction?: 'range' | 'min';
  verification_status: string;
  source_url?: string;
}

interface SpareOption {
  tier: string;
  brand: string;
  estimated_price: number;
  shopee_query: string;
}

interface SparePart {
  name: string;
  local_name?: string;
  oem_code?: string;
  anti_kw_tip?: string;
  supporting_parts?: string[];
  options?: SpareOption[];
}

interface DiagnosisResult {
  summary?: {
    issue_title?: string;
    severity?: string;
    safety_alert?: string;
    base_confidence?: number;
    decision_label?: string;
    decision_reason?: string;
  };
  quick_checks?: Array<{ question: string; weight: number }>;
  likely_causes?: Array<{ name: string; detail: string; probability: string }>;
  references?: {
    tier?: string;
    title?: string;
    summary?: string;
    url?: string;
  };
  spec_parameters?: SpecParam[];
  tools_needed?: {
    disassembly?: string[];
    measuring?: string[];
  };
  work_steps?: Array<{ title: string; detail: string; tip?: string }>;
  post_repair_checks?: string[];
  spare_parts?: SparePart[];
}

interface AssetItem {
  id: string;
  category: Category;
  name: string;
  model_code: string;
  notes?: string | null;
}

interface ToolboxItem {
  id: string;
  name: string;
  category: string;
  owned: boolean;
}

interface ShoppingItem {
  id: string;
  name: string;
  estimated_price: number;
  tag?: string | null;
  shopee_query: string;
}

interface HistoryItem {
  id: string;
  asset_id?: string | null;
  service_date: string;
  action_taken: string;
  part_used?: string | null;
  brand_used?: string | null;
  total_cost: number;
  personal_tip?: string | null;
  assets?: { name?: string; category?: string } | null;
}

const DIAGRAM_BY_CATEGORY: Record<Category, { src: string; title: string; desc: string }> = {
  Kendaraan: {
    src: '/images/exploded-cvt.jpg',
    title: 'Diagram Exploded-View CVT / Pulley',
    desc: 'Ilustrasi susunan pulley depan, roller, V-belt, dan kampas ganda.'
  },
  Elektronik: {
    src: '/images/exploded-valve.jpg',
    title: 'Diagram Exploded-View Modul / Katup Elektronik',
    desc: 'Ilustrasi susunan komponen katup solenoid ganda & konektor listrik.'
  },
  Rumah: {
    src: '/images/exploded-pump.jpg',
    title: 'Diagram Exploded-View Pompa Air Rumah',
    desc: 'Ilustrasi susunan impeller, mechanical seal, dan rumah pompa.'
  }
};

function formatRupiah(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return 'Rp' + Math.round(num).toLocaleString('id-ID');
}

function shopeeUrl(query: string): string {
  return `https://shopee.co.id/search?keyword=${encodeURIComponent(query || 'spare part')}`;
}

function statusBadgeStyle(status?: string): string {
  switch (status) {
    case 'RESMI_MANUAL':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'DATASHEET':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'SUMBER_TEKNISI':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-orange-50 text-orange-700 border-orange-200';
  }
}

function evaluateSpec(spec: SpecParam, rawInput: string): { label: string; cls: string } {
  if (!rawInput.trim()) {
    return { label: 'Belum diukur', cls: 'text-gray-400 bg-gray-50 border-gray-200' };
  }
  const val = parseFloat(rawInput.replace(',', '.'));
  if (!Number.isFinite(val)) {
    return { label: 'Angka tidak valid', cls: 'text-orange-700 bg-orange-50 border-orange-200' };
  }
  if (spec.min_ok == null && spec.max_ok == null) {
    return { label: 'Cocokkan buku servis', cls: 'text-amber-700 bg-amber-50 border-amber-200' };
  }
  if (spec.direction === 'min' && spec.min_ok != null) {
    if (val >= spec.min_ok) return { label: 'OK / Normal', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (spec.warn_low != null && val >= spec.warn_low) return { label: 'Mendekati Batas', cls: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'Perlu Ganti / Servis', cls: 'text-red-700 bg-red-50 border-red-200' };
  }
  if (spec.min_ok != null && spec.max_ok != null) {
    if (val >= spec.min_ok && val <= spec.max_ok) return { label: 'OK / Normal', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    return { label: 'Di Luar Standar', cls: 'text-red-700 bg-red-50 border-red-200' };
  }
  if (spec.min_ok != null && val < spec.min_ok) return { label: 'Di Bawah Batas', cls: 'text-red-700 bg-red-50 border-red-200' };
  if (spec.max_ok != null && val > spec.max_ok) return { label: 'Di Atas Batas', cls: 'text-red-700 bg-red-50 border-red-200' };
  return { label: 'OK / Normal', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
}

export default function MiaHomePage() {
  const [mainTab, setMainTab] = useState<MainTab>('beranda');
  const [diagTab, setDiagTab] = useState<DiagTab>('analisa');

  const [category, setCategory] = useState<Category>('Kendaraan');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [complaint, setComplaint] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [modelUsed, setModelUsed] = useState('');
  const [sources, setSources] = useState<Array<{ title: string; url: string }>>([]);

  // Interactive diagnosis state
  const [checkedSymptoms, setCheckedSymptoms] = useState<Record<number, boolean>>({});
  const [measurements, setMeasurements] = useState<Record<number, string>>({});
  const [postChecks, setPostChecks] = useState<Record<number, boolean>>({});

  // Work mode ("Mode Kerja / Tangan Kotor")
  const [workModeOpen, setWorkModeOpen] = useState(false);
  const [workStepIndex, setWorkStepIndex] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [stuckNoteOpen, setStuckNoteOpen] = useState(false);

  // Supabase-backed data
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [toolbox, setToolbox] = useState<ToolboxItem[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [toast, setToast] = useState('');

  // Quick add asset form
  const [newAssetCat, setNewAssetCat] = useState<Category>('Kendaraan');
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetModel, setNewAssetModel] = useState('');
  const [newAssetNotes, setNewAssetNotes] = useState('');

  // Quick add history form
  const [histAction, setHistAction] = useState('');
  const [histPart, setHistPart] = useState('');
  const [histBrand, setHistBrand] = useState('');
  const [histCost, setHistCost] = useState('');
  const [histTip, setHistTip] = useState('');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }

  useEffect(() => {
    (async () => {
      try {
        const [a, t, s, h] = await Promise.all([
          fetchAssets(),
          fetchToolbox(),
          fetchShoppingList(),
          fetchHistory()
        ]);
        setAssets(a as AssetItem[]);
        setToolbox(t as ToolboxItem[]);
        setShoppingList(s as ShoppingItem[]);
        setHistoryList(h as HistoryItem[]);
      } catch {
        // Ignore offline/initial load error
      }
    })();
  }, []);

  const confidenceScore = useMemo(() => {
    const base = result?.summary?.base_confidence ?? 55;
    const bonus = (result?.quick_checks ?? []).reduce(
      (acc, q, idx) => (checkedSymptoms[idx] ? acc + (q.weight || 10) : acc),
      0
    );
    return Math.min(98, Math.max(15, base + bonus));
  }, [result, checkedSymptoms]);

  const totalShopping = useMemo(
    () => shoppingList.reduce((acc, item) => acc + (item.estimated_price || 0), 0),
    [shoppingList]
  );

  const totalExpense = useMemo(
    () => historyList.reduce((acc, item) => acc + (item.total_cost || 0), 0),
    [historyList]
  );

  function speakStep(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      setImageBase64(str.split(',')[1] || null);
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: selectedAssetId || undefined,
          complaint: `[${category}] ${complaint}`.trim(),
          imageBase64,
          imageMimeType: imageMime
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghubungi API MIA');
      setResult(data.diagnosis || {});
      setModelUsed(data.modelUsed || '');
      setSources(data.verifiedSources || []);
      setCheckedSymptoms({});
      setMeasurements({});
      setPostChecks({});
      setDiagTab('analisa');
      showToast('Analisa AI selesai!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddShopping(item: {
    name: string;
    estimated_price: number;
    tag: string;
    shopee_query: string;
  }) {
    try {
      const created = await addShoppingItem(item);
      if (created) {
        setShoppingList((prev) => [created as ShoppingItem, ...prev]);
      } else {
        setShoppingList((prev) => [{ id: `local-${Date.now()}`, ...item }, ...prev]);
      }
      showToast(`"${item.name}" ditambah ke Daftar Belanja`);
    } catch {
      setShoppingList((prev) => [{ id: `local-${Date.now()}`, ...item }, ...prev]);
      showToast('Ditambahkan secara lokal');
    }
  }

  async function handleDeleteShopping(id: string) {
    setShoppingList((prev) => prev.filter((item) => item.id !== id));
    if (!id.startsWith('local-')) {
      try {
        await deleteShoppingItem(id);
      } catch {
        // Ignore
      }
    }
  }

  async function handleToggleTool(tool: ToolboxItem) {
    const next = !tool.owned;
    setToolbox((prev) => prev.map((t) => (t.id === tool.id ? { ...t, owned: next } : t)));
    try {
      await toggleToolboxItem(tool.id, next);
    } catch {
      // Ignore
    }
  }

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!newAssetName.trim() || !newAssetModel.trim()) return;
    try {
      const created = await createAsset({
        category: newAssetCat,
        name: newAssetName.trim(),
        model_code: newAssetModel.trim(),
        notes: newAssetNotes.trim() || undefined
      });
      if (created) {
        setAssets((prev) => [created as AssetItem, ...prev]);
        setNewAssetName('');
        setNewAssetModel('');
        setNewAssetNotes('');
        showToast('Aset berhasil disimpan!');
      } else {
        showToast('Supabase belum terhubung.');
      }
    } catch {
      showToast('Gagal menyimpan aset.');
    }
  }

  async function handleCreateHistory(e: React.FormEvent) {
    e.preventDefault();
    if (!histAction.trim()) return;
    try {
      const created = await createHistoryLog({
        asset_id: selectedAssetId || null,
        action_taken: histAction.trim(),
        part_used: histPart.trim() || undefined,
        brand_used: histBrand.trim() || undefined,
        total_cost: Number(histCost) || 0,
        personal_tip: histTip.trim() || undefined
      });
      if (created) {
        setHistoryList((prev) => [created as HistoryItem, ...prev]);
        setHistAction('');
        setHistPart('');
        setHistBrand('');
        setHistCost('');
        setHistTip('');
        showToast('Riwayat servis tersimpan!');
      } else {
        showToast('Supabase belum terhubung.');
      }
    } catch {
      showToast('Gagal menyimpan riwayat.');
    }
  }

  function isToolOwned(toolName: string): boolean {
    const key = toolName.toLowerCase();
    return toolbox.some(
      (t) =>
        t.owned &&
        (key.includes(t.name.toLowerCase().split(' ')[0]) ||
          t.name.toLowerCase().includes(key.split(' ')[0]))
    );
  }

  const workSteps = result?.work_steps ?? [];
  const activeStep = workSteps[workStepIndex];
  const diagram = DIAGRAM_BY_CATEGORY[category];

  return (
    <div className="max-w-[480px] mx-auto min-h-screen bg-[#F8F9FB] shadow-xl flex flex-col relative pb-28">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/logo-mia.png"
            alt="Logo MIA"
            className="w-10 h-10 rounded-xl object-cover border border-gray-200/70"
          />
          <img
            src="/images/wordmark-mia.png"
            alt="MIA My Intelligent Assistant"
            className="h-9 w-auto object-contain"
          />
        </div>
        {shoppingList.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMainTab('beranda');
              setDiagTab('part');
            }}
            className="flex items-center gap-1.5 bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-1.5 rounded-full text-[11px] font-bold"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {shoppingList.length}
          </button>
        )}
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-ink-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      <main className="flex-1 p-4 space-y-4">
        {/* ==================== TAB: BERANDA ==================== */}
        {mainTab === 'beranda' && (
          <>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                Asisten Teknis Pribadi
              </p>
              <h1 className="text-lg font-extrabold text-ink-900">
                Siap bantu cek & perbaiki
              </h1>
            </div>

            {/* Category selector */}
            <div className="flex gap-2">
              {(['Kendaraan', 'Elektronik', 'Rumah'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                    category === cat
                      ? 'mia-btn-primary text-white border-transparent'
                      : 'bg-white text-ink-700 border-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Input card */}
            <div className="rounded-3xl mia-card p-4 space-y-3">
              {assets.length > 0 && (
                <select
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs text-ink-900 outline-none focus:border-brand-400"
                >
                  <option value="">Aset umum (opsional — pilih unit tersimpan)</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.category}] {a.name} ({a.model_code})
                    </option>
                  ))}
                </select>
              )}

              <textarea
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                rows={3}
                placeholder="Tulis gejala & kode model/seri unit (contoh: Honda Beat eSP 2019 tarikan awal gredek di CVT)..."
                className="w-full rounded-2xl border border-gray-200 bg-[#FAFAFC] p-3 text-sm text-ink-900 outline-none focus:border-brand-400"
              />

              <div className="flex items-center gap-2">
                <label className="flex-1 cursor-pointer rounded-2xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-bold text-ink-700 flex items-center justify-center gap-1.5">
                  <Camera className="w-4 h-4 text-brand-500" />
                  <span className="truncate">{fileName || 'Foto Part (JPG/PNG)'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={loading || (!complaint.trim() && !imageBase64)}
                  className="flex-1 rounded-2xl mia-btn-primary text-white px-4 py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {loading ? 'Menganalisa...' : 'Analisa AI'}
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold break-words">
                  {error}
                </div>
              )}
            </div>

            {/* Results Section */}
            {result && (
              <div className="space-y-4">
                {/* 3 Sub-tabs */}
                <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm">
                  {(
                    [
                      ['analisa', '1. Analisa'],
                      ['panduan', '2. Panduan'],
                      ['part', '3. Part & Shopee']
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDiagTab(key)}
                      className={`py-2 rounded-xl text-[11px] font-extrabold transition ${
                        diagTab === key
                          ? 'bg-brand-500 text-white shadow'
                          : 'text-ink-500 hover:bg-gray-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* -------- Sub-tab 1: Analisa -------- */}
                {diagTab === 'analisa' && (
                  <div className="space-y-3">
                    {result.summary?.safety_alert && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex gap-2.5">
                        <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wide text-red-700">
                            Peringatan Keselamatan
                          </p>
                          <p className="text-xs text-red-800 font-medium mt-0.5 leading-relaxed">
                            {result.summary.safety_alert}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Summary & Confidence */}
                    <div className="rounded-3xl mia-card p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-extrabold text-ink-900">
                            {result.summary?.issue_title || 'Hasil Analisa AI'}
                          </h2>
                          {modelUsed && (
                            <p className="text-[10px] font-semibold text-ink-400 mt-0.5">
                              Engine: {modelUsed}
                            </p>
                          )}
                        </div>
                        {result.summary?.decision_label && (
                          <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-brand-50 text-brand-700 border border-brand-200">
                            {result.summary.decision_label}
                          </span>
                        )}
                      </div>

                      {result.summary?.decision_reason && (
                        <p className="text-xs text-ink-700 leading-relaxed">
                          {result.summary.decision_reason}
                        </p>
                      )}

                      <div className="bg-[#FAFAFC] rounded-2xl p-3 border border-gray-100 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-ink-700">Tingkat Keyakinan Diagnosa</span>
                          <span className="text-brand-600">{confidenceScore}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full transition-all duration-300"
                            style={{ width: `${confidenceScore}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Interactive Quick Checks */}
                    {(result.quick_checks?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-2.5">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Cek Gejala Tambahan (Interaktif)
                        </h3>
                        <p className="text-[11px] text-ink-500">
                          Centang kondisi yang sesuai untuk menaikkan akurasi diagnosa:
                        </p>
                        <div className="space-y-2">
                          {result.quick_checks!.map((q, idx) => {
                            const active = Boolean(checkedSymptoms[idx]);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setCheckedSymptoms((prev) => ({
                                    ...prev,
                                    [idx]: !prev[idx]
                                  }))
                                }
                                className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition ${
                                  active
                                    ? 'bg-brand-50 border-brand-200 text-ink-900 font-semibold'
                                    : 'bg-white border-gray-200 text-ink-700'
                                }`}
                              >
                                {active ? (
                                  <CheckSquare className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                                )}
                                <span>{q.question}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Likely Causes */}
                    {(result.likely_causes?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-2.5">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Kemungkinan Penyebab
                        </h3>
                        {result.likely_causes!.map((cause, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-ink-900">
                                {cause.name}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-brand-700 border border-brand-200">
                                {cause.probability}
                              </span>
                            </div>
                            <p className="text-xs text-ink-700 leading-relaxed">
                              {cause.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Live Measurement Table */}
                    {(result.spec_parameters?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-2.5">
                        <div>
                          <h3 className="text-sm font-extrabold text-ink-900">
                            Nilai Standar vs Hasil Ukur
                          </h3>
                          <p className="text-[11px] text-ink-500">
                            Masukkan angka hasil ukur kamu untuk verdict otomatis.
                          </p>
                        </div>
                        {result.spec_parameters!.map((spec, idx) => {
                          const raw = measurements[idx] ?? '';
                          const verdict = evaluateSpec(spec, raw);
                          return (
                            <div
                              key={idx}
                              className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-extrabold text-ink-900">
                                  {spec.parameter_name}
                                </span>
                                <span
                                  className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                                    spec.verification_status
                                  )}`}
                                >
                                  {spec.verification_status}
                                </span>
                              </div>
                              <p className="text-[11px] text-emerald-700 font-semibold">
                                Standar: {spec.std_label} {spec.unit ? `(${spec.unit})` : ''}
                              </p>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={raw}
                                  onChange={(e) =>
                                    setMeasurements((prev) => ({
                                      ...prev,
                                      [idx]: e.target.value
                                    }))
                                  }
                                  placeholder={`Hasil ukur (${spec.unit || 'nilai'})`}
                                  className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-400"
                                />
                                <span
                                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-xl border whitespace-nowrap ${verdict.cls}`}
                                >
                                  {verdict.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        <p className="text-[10px] text-ink-500 pt-1">
                          Catatan komponen elektronik: bedakan Dioda Silikon (~0,6–0,7 V) dengan LED Putih/Biru (~3,0–3,6 V).
                        </p>
                      </div>
                    )}

                    {/* Reference Tier */}
                    {result.references?.title && (
                      <div className="rounded-3xl mia-card p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-ink-900">
                            Referensi Teknis
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                              result.references.tier
                            )}`}
                          >
                            {result.references.tier || 'BELUM_TERVERIFIKASI'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-ink-700">
                          {result.references.title}
                        </p>
                        {result.references.summary && (
                          <p className="text-xs text-ink-500 leading-relaxed">
                            {result.references.summary}
                          </p>
                        )}
                      </div>
                    )}

                    {sources.length > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-2">
                        <h3 className="text-xs font-extrabold text-ink-900">Sumber Web</h3>
                        {sources.map((s, idx) => (
                          <a
                            key={idx}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 text-xs text-brand-700 font-semibold"
                          >
                            <span className="truncate">{s.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* -------- Sub-tab 2: Panduan -------- */}
                {diagTab === 'panduan' && (
                  <div className="space-y-3">
                    {/* Exploded-view diagram */}
                    <div className="rounded-3xl mia-card p-4 space-y-2.5">
                      <h3 className="text-sm font-extrabold text-ink-900">
                        {diagram.title}
                      </h3>
                      <div className="rounded-2xl overflow-hidden border border-gray-100 bg-white">
                        <img
                          src={diagram.src}
                          alt={diagram.title}
                          className="w-full h-auto object-contain"
                        />
                      </div>
                      <p className="text-[11px] text-ink-500">{diagram.desc}</p>
                    </div>

                    {/* Tools needed cross-checked with My Toolbox */}
                    <div className="rounded-3xl mia-card p-4 space-y-2.5">
                      <h3 className="text-sm font-extrabold text-ink-900">
                        Alat yang Dibutuhkan
                      </h3>
                      {[
                        ...(result.tools_needed?.disassembly ?? []).map((t) => ({
                          name: t,
                          type: 'Bongkar'
                        })),
                        ...(result.tools_needed?.measuring ?? []).map((t) => ({
                          name: t,
                          type: 'Ukur'
                        }))
                      ].length === 0 ? (
                        <p className="text-xs text-ink-500">
                          Daftar alat belum tercantum di hasil analisa ini.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {[
                            ...(result.tools_needed?.disassembly ?? []).map((t) => ({
                              name: t,
                              type: 'Bongkar'
                            })),
                            ...(result.tools_needed?.measuring ?? []).map((t) => ({
                              name: t,
                              type: 'Ukur'
                            }))
                          ].map((tool, idx) => {
                            const owned = isToolOwned(tool.name);
                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAFAFC] border border-gray-100"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-ink-900 truncate">
                                    {tool.name}
                                  </p>
                                  <p className="text-[10px] text-ink-500">{tool.type}</p>
                                </div>
                                {owned ? (
                                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Punya
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddShopping({
                                        name: tool.name,
                                        estimated_price: 0,
                                        tag: 'Alat',
                                        shopee_query: tool.name
                                      })
                                    }
                                    className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200"
                                  >
                                    + Belanja
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Work Steps + Mode Kerja */}
                    <div className="rounded-3xl mia-card p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Langkah Perbaikan
                        </h3>
                        {workSteps.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setWorkStepIndex(0);
                              setStuckNoteOpen(false);
                              setWorkModeOpen(true);
                            }}
                            className="flex items-center gap-1.5 mia-btn-primary text-white text-[11px] font-extrabold px-3 py-1.5 rounded-full"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Mode Kerja
                          </button>
                        )}
                      </div>
                      {workSteps.length === 0 ? (
                        <p className="text-xs text-ink-500">
                          Langkah perbaikan belum tersedia.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {workSteps.map((step, idx) => (
                            <div
                              key={idx}
                              className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 space-y-1"
                            >
                              <p className="text-xs font-extrabold text-ink-900">
                                {idx + 1}. {step.title}
                              </p>
                              <p className="text-xs text-ink-700 leading-relaxed">
                                {step.detail}
                              </p>
                              {step.tip && (
                                <p className="text-[11px] text-brand-700 font-semibold pt-0.5">
                                  Tip: {step.tip}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Post-repair checklist */}
                    {(result.post_repair_checks?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-2.5">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Checklist Uji Coba Akhir
                        </h3>
                        {result.post_repair_checks!.map((check, idx) => {
                          const done = Boolean(postChecks[idx]);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setPostChecks((prev) => ({
                                  ...prev,
                                  [idx]: !prev[idx]
                                }))
                              }
                              className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition ${
                                done
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 line-through'
                                  : 'bg-white border-gray-200 text-ink-700'
                              }`}
                            >
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 mt-0.5 ${
                                  done ? 'text-emerald-600' : 'text-gray-300'
                                }`}
                              />
                              <span>{check}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* -------- Sub-tab 3: Part & Shopee -------- */}
                {diagTab === 'part' && (
                  <div className="space-y-3">
                    {(result.spare_parts?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-4 space-y-4">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Rekomendasi Spare Part & Shopee
                        </h3>
                        {result.spare_parts!.map((part, idx) => (
                          <div key={idx} className="space-y-2.5">
                            <div>
                              <p className="text-sm font-extrabold text-ink-900">
                                {part.name}
                              </p>
                              <p className="text-[11px] text-ink-500">
                                {part.local_name ? `Istilah toko: ${part.local_name}` : ''}
                                {part.oem_code ? ` · OEM: ${part.oem_code}` : ''}
                              </p>
                            </div>

                            {part.anti_kw_tip && (
                              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-[11px] text-amber-800 font-medium">
                                  Anti-KW: {part.anti_kw_tip}
                                </p>
                              </div>
                            )}

                            {(part.options ?? []).map((opt, oIdx) => (
                              <div
                                key={oIdx}
                                className="rounded-2xl bg-brand-50/70 border border-brand-100 p-3 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold text-brand-700">
                                    {opt.tier} · {opt.brand}
                                  </p>
                                  <p className="text-sm font-extrabold text-ink-900">
                                    {opt.estimated_price > 0
                                      ? formatRupiah(opt.estimated_price)
                                      : 'Cek harga Shopee'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddShopping({
                                        name: `${part.name} (${opt.brand})`,
                                        estimated_price: opt.estimated_price || 0,
                                        tag: opt.tier,
                                        shopee_query: opt.shopee_query || `${part.name} ${opt.brand}`
                                      })
                                    }
                                    className="px-2.5 py-2 rounded-xl bg-white border border-brand-200 text-brand-700 text-[11px] font-bold"
                                  >
                                    +
                                  </button>
                                  <a
                                    href={shopeeUrl(opt.shopee_query || `${part.name} ${opt.brand}`)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3 py-2 rounded-xl bg-[#EE4D2D] text-white text-[11px] font-bold flex items-center gap-1"
                                  >
                                    <ShoppingBag className="w-3.5 h-3.5" />
                                    Shopee
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Combined Shopping List */}
                    <div className="rounded-3xl mia-card p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Daftar Belanja Gabungan
                        </h3>
                        <span className="text-xs font-extrabold text-brand-600">
                          {formatRupiah(totalShopping)}
                        </span>
                      </div>
                      {shoppingList.length === 0 ? (
                        <p className="text-xs text-ink-500">
                          Belum ada item. Ketuk tombol <b>+</b> pada part atau <b>+ Belanja</b> pada alat yang kurang.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {shoppingList.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAFAFC] border border-gray-100"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-ink-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-ink-500">
                                  {item.tag || 'Item'} ·{' '}
                                  {item.estimated_price > 0
                                    ? formatRupiah(item.estimated_price)
                                    : 'Cek Shopee'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={shopeeUrl(item.shopee_query)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-[#EE4D2D] text-white text-[10px] font-bold"
                                >
                                  Shopee
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteShopping(item.id)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ==================== TAB: ASET ==================== */}
        {mainTab === 'aset' && (
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                Inventaris Pribadi
              </p>
              <h1 className="text-lg font-extrabold text-ink-900">Aset Saya</h1>
            </div>

            <form onSubmit={handleCreateAsset} className="rounded-3xl mia-card p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-ink-900">Tambah Aset Baru</p>
              <select
                value={newAssetCat}
                onChange={(e) => setNewAssetCat(e.target.value as Category)}
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              >
                <option value="Kendaraan">Kendaraan</option>
                <option value="Elektronik">Elektronik</option>
                <option value="Rumah">Rumah</option>
              </select>
              <input
                type="text"
                value={newAssetName}
                onChange={(e) => setNewAssetName(e.target.value)}
                placeholder="Nama unit (contoh: Honda Beat eSP)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newAssetModel}
                onChange={(e) => setNewAssetModel(e.target.value)}
                placeholder="Kode model/seri (contoh: K81 / PS-128 BIT)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newAssetNotes}
                onChange={(e) => setNewAssetNotes(e.target.value)}
                placeholder="Catatan tambahan (opsional)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl mia-btn-primary text-white py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Simpan Aset
              </button>
            </form>

            <div className="space-y-2.5">
              {assets.length === 0 ? (
                <div className="rounded-3xl mia-card p-4 text-xs text-ink-500">
                  Belum ada aset tersimpan. Tambahkan unit kamu di atas agar AI lebih akurat.
                </div>
              ) : (
                assets.map((a) => (
                  <div key={a.id} className="rounded-2xl mia-card p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-ink-900">{a.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                        {a.category}
                      </span>
                    </div>
                    <p className="text-xs text-ink-500">Model/Seri: {a.model_code}</p>
                    {a.notes && <p className="text-[11px] text-ink-500">{a.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: KATALOG & TOOLBOX ==================== */}
        {mainTab === 'katalog' && (
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                Peralatan & Referensi
              </p>
              <h1 className="text-lg font-extrabold text-ink-900">
                My Toolbox & Katalog
              </h1>
            </div>

            <div className="rounded-3xl mia-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-ink-900 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-brand-500" />
                  My Toolbox
                </h2>
                <span className="text-[11px] font-bold text-ink-500">
                  {toolbox.filter((t) => t.owned).length}/{toolbox.length} dimiliki
                </span>
              </div>
              {toolbox.length === 0 ? (
                <p className="text-xs text-ink-500">
                  Daftar perkakas belum termuat dari Supabase.
                </p>
              ) : (
                <div className="space-y-2">
                  {toolbox.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleToggleTool(tool)}
                      className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition ${
                        tool.owned
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-[#FAFAFC] border-gray-200'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-ink-900">{tool.name}</p>
                        <p className="text-[10px] text-ink-500">{tool.category}</p>
                      </div>
                      {tool.owned ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl mia-card p-4 space-y-2">
              <h2 className="text-sm font-extrabold text-ink-900">
                Diagram Referensi Cepat
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {(['Kendaraan', 'Elektronik', 'Rumah'] as const).map((cat) => (
                  <div
                    key={cat}
                    className="rounded-2xl border border-gray-100 bg-[#FAFAFC] p-2.5 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-ink-900">
                      {cat} — {DIAGRAM_BY_CATEGORY[cat].title}
                    </p>
                    <img
                      src={DIAGRAM_BY_CATEGORY[cat].src}
                      alt={DIAGRAM_BY_CATEGORY[cat].title}
                      className="w-full h-auto rounded-xl bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: RIWAYAT ==================== */}
        {mainTab === 'riwayat' && (
          <div className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                  Buku Catatan & Biaya
                </p>
                <h1 className="text-lg font-extrabold text-ink-900">
                  Riwayat Perbaikan
                </h1>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-ink-500">Total Biaya</p>
                <p className="text-sm font-extrabold text-brand-600">
                  {formatRupiah(totalExpense)}
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateHistory} className="rounded-3xl mia-card p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-ink-900">Catat Servis Baru</p>
              <input
                type="text"
                value={histAction}
                onChange={(e) => setHistAction(e.target.value)}
                placeholder="Tindakan (contoh: Ganti V-belt & bersihkan CVT)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={histPart}
                  onChange={(e) => setHistPart(e.target.value)}
                  placeholder="Part dipakai"
                  className="rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={histBrand}
                  onChange={(e) => setHistBrand(e.target.value)}
                  placeholder="Merek"
                  className="rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
                />
              </div>
              <input
                type="number"
                value={histCost}
                onChange={(e) => setHistCost(e.target.value)}
                placeholder="Total biaya (Rp)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={histTip}
                onChange={(e) => setHistTip(e.target.value)}
                placeholder="Catatan/tips pribadi (opsional)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl mia-btn-primary text-white py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Simpan Riwayat
              </button>
            </form>

            <div className="space-y-2.5">
              {historyList.length === 0 ? (
                <div className="rounded-3xl mia-card p-4 text-xs text-ink-500">
                  Belum ada catatan riwayat servis.
                </div>
              ) : (
                historyList.map((h) => (
                  <div key={h.id} className="rounded-2xl mia-card p-3.5 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-extrabold text-ink-900">
                        {h.action_taken}
                      </span>
                      <span className="text-xs font-extrabold text-brand-600 shrink-0">
                        {formatRupiah(h.total_cost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-500">
                      {h.service_date}
                      {h.part_used ? ` · ${h.part_used}` : ''}
                      {h.brand_used ? ` (${h.brand_used})` : ''}
                    </p>
                    {h.personal_tip && (
                      <p className="text-[11px] text-ink-700">Tip: {h.personal_tip}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* ==================== FLOATING BOTTOM NAV ==================== */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[448px] z-30 floating-nav rounded-full p-1.5 grid grid-cols-4 gap-1">
        {(
          [
            ['beranda', 'Beranda', Home],
            ['aset', 'Aset', Layers],
            ['katalog', 'Katalog', BookOpen],
            ['riwayat', 'Riwayat', History]
          ] as const
        ).map(([key, label, Icon]) => {
          const active = mainTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMainTab(key)}
              className={`flex flex-col items-center justify-center py-2 rounded-full transition ${
                active
                  ? 'bg-brand-500 text-white shadow'
                  : 'text-ink-500 hover:bg-gray-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold mt-0.5">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== MODE KERJA FULLSCREEN ==================== */}
      {workModeOpen && activeStep && (
        <div className="fixed inset-0 z-50 bg-ink-900 text-white flex flex-col p-5 max-w-[480px] mx-auto">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-400">
              Mode Kerja · Langkah {workStepIndex + 1}/{workSteps.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOn;
                  setVoiceOn(next);
                  if (next) speakStep(`${activeStep.title}. ${activeStep.detail}`);
                  else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className="p-2 rounded-full bg-white/10"
              >
                {voiceOn ? (
                  <Volume2 className="w-4 h-4 text-brand-400" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkModeOpen(false);
                  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className="p-2 rounded-full bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center space-y-4">
            <h2 className="text-2xl font-extrabold leading-snug">
              {activeStep.title}
            </h2>
            <p className="text-base text-gray-200 leading-relaxed">
              {activeStep.detail}
            </p>
            {activeStep.tip && (
              <div className="rounded-2xl bg-brand-500/20 border border-brand-400/30 p-3 text-sm text-brand-200">
                Tip: {activeStep.tip}
              </div>
            )}

            <button
              type="button"
              onClick={() => setStuckNoteOpen((v) => !v)}
              className="self-start flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-3 py-2 rounded-full"
            >
              <HelpCircle className="w-4 h-4" />
              Mentok di Langkah Ini?
            </button>
            {stuckNoteOpen && (
              <div className="rounded-2xl bg-white/10 p-3 text-xs text-gray-200 space-y-1">
                <p>
                  • Pastikan sumber listrik / mesin sudah mati dan posisi aman sebelum mengulang langkah.
                </p>
                <p>
                  • Jika baut/komponen keras atau macet, jangan dipaksa — foto bagian tersebut dan tanyakan kembali ke MIA.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3">
            <button
              type="button"
              disabled={workStepIndex === 0}
              onClick={() => {
                const nextIdx = Math.max(0, workStepIndex - 1);
                setWorkStepIndex(nextIdx);
                setStuckNoteOpen(false);
                if (voiceOn) {
                  speakStep(`${workSteps[nextIdx].title}. ${workSteps[nextIdx].detail}`);
                }
              }}
              className="py-3.5 rounded-2xl bg-white/10 font-extrabold text-sm flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => {
                if (workStepIndex < workSteps.length - 1) {
                  const nextIdx = workStepIndex + 1;
                  setWorkStepIndex(nextIdx);
                  setStuckNoteOpen(false);
                  if (voiceOn) {
                    speakStep(`${workSteps[nextIdx].title}. ${workSteps[nextIdx].detail}`);
                  }
                } else {
                  setWorkModeOpen(false);
                  showToast('Semua langkah selesai! Lanjut cek uji coba akhir.');
                }
              }}
              className="py-3.5 rounded-2xl mia-btn-primary font-extrabold text-sm flex items-center justify-center gap-1"
            >
              {workStepIndex < workSteps.length - 1 ? 'Berikutnya' : 'Selesai'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}