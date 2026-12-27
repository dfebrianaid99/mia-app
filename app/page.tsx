'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  ShoppingCart,
  Database,
  RefreshCw,
  Info,
  MessageSquare,
  Send,
  CalendarClock,
  Youtube,
  BookmarkPlus,
  Clock,
  Video,
  Mic,
  MicOff,
  RotateCcw
} from 'lucide-react';

type Category = 'Kendaraan' | 'Elektronik' | 'Rumah';
type ToolCategory = 'Umum' | 'Kendaraan' | 'Elektronik' | 'Rumah' | 'Alat Ukur';
type MainTab = 'beranda' | 'aset' | 'katalog' | 'riwayat';
type DiagTab = 'analisa' | 'panduan' | 'part';

interface SpecParam {
  group_name?: string;
  parameter_name: string;
  unit: string;
  std_label: string;
  nominal?: number | null;
  tolerance?: number | null;
  min_ok?: number | null;
  max_ok?: number | null;
  warn_low?: number | null;
  direction?: 'range' | 'min';
  low_meaning?: string;
  high_meaning?: string;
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
    detailed_answer?: string;
  };
  quick_checks?: Array<{ question: string; options?: string[]; weight: number }>;
  likely_causes?: Array<{ name: string; detail: string; action_type?: string; probability?: string }>;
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
  video_search_query?: string;
  diagram_search_query?: string;
  diagram?: {
    title?: string;
    nodes?: Array<{
      label: string;
      sublabel?: string;
      action_type?: string;
      check_point?: string;
    }>;
  };
  work_steps?: Array<{
    title: string;
    detail: string;
    time_estimate?: string;
    tools?: string;
    safety_warning?: string;
    common_mistake?: string;
    success_indicator?: string;
    tip?: string;
  }>;
  post_repair_checks?: string[];
  spare_parts?: SparePart[];
}

interface AssetItem {
  id: string;
  category: Category;
  name: string;
  model_code: string;
  notes?: string | null;
  nameplate_url?: string | null;
}

interface ToolboxItem {
  id: string;
  name: string;
  category: string;
  owned: boolean;
  image_url?: string | null;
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
  receipt_photo_url?: string | null;
  assets?: { name?: string; category?: string } | null;
}

const EXAMPLE_COMPLAINTS: Record<Category, string[]> = {
  Kendaraan: [
    'Honda Beat eSP 2019 tarikan awal gredek',
    'Stang motor terasa berat saat belok',
    'Rem depan bunyi decit dan kurang pakem'
  ],
  Elektronik: [
    'TV LED ada suara tapi layar gelap',
    'Mesin cuci tidak mau buang air',
    'Kipas angin berputar pelan dan panas'
  ],
  Rumah: [
    'Pompa air hidup tapi air tidak naik',
    'Keran air menetes terus saat ditutup',
    'Stopkontak longgar dan agak hangat'
  ]
};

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
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'ESTIMASI_UMUM':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200';
  }
}

function statusLabel(status?: string) {
  switch ((status || '').toUpperCase()) {
    case 'RESMI_MANUAL':
      return 'Manual Resmi';
    case 'DATASHEET':
      return 'Datasheet';
    case 'SUMBER_TEKNISI':
      return 'Sumber Teknisi';
    case 'ESTIMASI_UMUM':
      return 'Estimasi Umum';
    default:
      return 'Belum Terverifikasi';
  }
}

function actionMeta(action?: string) {
  const a = (action || '').toLowerCase();
  if (a.includes('ganti')) {
    return { label: 'Penggantian', cls: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (a.includes('perbaik')) {
    return { label: 'Perbaikan', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  if (a.includes('bersih')) {
    return { label: 'Bersihkan', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
  }
  return { label: 'Pengecekan', cls: 'bg-gray-100 text-gray-700 border-gray-200' };
}

function probabilityMeta(prob?: string) {
  const p = (prob || '').toLowerCase();
  if (p.includes('tinggi')) {
    return {
      label: 'Peluang Tinggi',
      hint: 'Cek pertama',
      cls: 'bg-orange-50 text-brand-700 border-brand-200'
    };
  }
  if (p.includes('sedang')) {
    return {
      label: 'Peluang Sedang',
      hint: 'Cek kedua',
      cls: 'bg-amber-50 text-amber-700 border-amber-200'
    };
  }
  return {
    label: 'Peluang Rendah',
    hint: 'Cek terakhir',
    cls: 'bg-gray-100 text-gray-600 border-gray-200'
  };
}

function evaluateSpec(
  spec: SpecParam,
  rawInput: string
): { label: string; cls: string; detail: string; action: string } {
  const unitTxt = spec.unit ? ` ${spec.unit}` : '';
  if (!rawInput.trim()) {
    return {
      label: 'Belum diukur',
      cls: 'text-gray-500 bg-gray-50 border-gray-200',
      detail: 'Masukkan angka hasil pengukuran terlebih dahulu, lalu tekan "Cocokkan Nilai Standar".',
      action: 'Gunakan alat ukur yang sesuai (mis. multimeter digital atau jangka sorong).'
    };
  }

  const val = parseFloat(rawInput.replace(',', '.'));
  if (!Number.isFinite(val)) {
    return {
      label: 'Angka tidak valid',
      cls: 'text-orange-700 bg-orange-50 border-orange-200',
      detail: `Input "${rawInput}" bukan angka yang valid.`,
      action: 'Tulis angka saja (contoh: 12.6 atau 18,5).'
    };
  }

  const effMin =
    spec.min_ok != null
      ? spec.min_ok
      : spec.nominal != null && spec.tolerance != null
      ? Number((spec.nominal - spec.tolerance).toFixed(2))
      : null;
  const effMax =
    spec.max_ok != null
      ? spec.max_ok
      : spec.nominal != null && spec.tolerance != null
      ? Number((spec.nominal + spec.tolerance).toFixed(2))
      : null;

  if (spec.nominal != null && spec.tolerance != null && effMin != null && effMax != null) {
    if (val >= effMin && val <= effMax) {
      return {
        label: 'OK / Normal',
        cls: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        detail: `Hasil ukur ${val}${unitTxt} masih di dalam batas toleransi ${spec.nominal} ± ${spec.tolerance}${unitTxt} (rentang layak: ${effMin} – ${effMax}${unitTxt}).`,
        action: 'Masih aman dan layak digunakan sesuai standar toleransi.'
      };
    }
    const isLow = val < effMin;
    const meaning = isLow ? spec.low_meaning : spec.high_meaning;
    return {
      label: isLow ? 'Terlalu Rendah' : 'Terlalu Tinggi',
      cls: 'text-red-700 bg-red-50 border-red-200',
      detail:
        `Hasil ukur ${val}${unitTxt} di luar toleransi ${spec.nominal} ± ${spec.tolerance}${unitTxt} (rentang layak: ${effMin} – ${effMax}${unitTxt}).` +
        (meaning ? ` Artinya: ${meaning}` : ''),
      action: isLow
        ? 'Nilai di bawah batas bawah toleransi — lakukan pengecekan, penyetelan ulang, atau penggantian.'
        : 'Nilai melewati batas atas toleransi — kendurkan/kurangi atau periksa komponen yang menyebabkan nilai berlebih.'
    };
  }

  if (spec.min_ok == null && spec.max_ok == null) {
    return {
      label: 'Cocokkan Nilai Standar',
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
      detail: `Hasil ukur kamu tercatat ${val}${unitTxt}. Parameter "${spec.parameter_name}" saat ini berstatus ${spec.verification_status} sehingga batas angka pastinya belum tersimpan di referensi terverifikasi.`,
      action:
        'Buka buku servis resmi, stiker nameplate unit, atau datasheet pabrikan untuk mencocokkan angka ' +
        `${val}${unitTxt} sebelum memutuskan mengganti komponen.`
    };
  }

  if (spec.direction === 'min' && spec.min_ok != null) {
    if (val >= spec.min_ok) {
      return {
        label: 'OK / Normal',
        cls: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        detail: `Hasil ukur ${val}${unitTxt} memenuhi batas minimum (${spec.min_ok}${unitTxt}).`,
        action: 'Kondisi masih normal dan aman digunakan. Lanjutkan pengecekan komponen lain.'
      };
    }
    if (spec.warn_low != null && val >= spec.warn_low) {
      return {
        label: 'Mendekati Batas',
        cls: 'text-amber-700 bg-amber-50 border-amber-200',
        detail: `Hasil ukur ${val}${unitTxt} sudah di bawah standar normal (${spec.min_ok}${unitTxt}), mendekati batas peringatan (${spec.warn_low}${unitTxt}).`,
        action: 'Mulai jadwalkan servis atau siapkan spare part pengganti sebelum rusak total.'
      };
    }
    return {
      label: 'Di Bawah Standar',
      cls: 'text-red-700 bg-red-50 border-red-200',
      detail:
        `Hasil ukur ${val}${unitTxt} berada di bawah batas minimum aman (${spec.min_ok}${unitTxt}).` +
        (spec.low_meaning ? ` Artinya: ${spec.low_meaning}` : ''),
      action: 'Disarankan melakukan servis atau mengganti komponen ini.'
    };
  }

  if (spec.min_ok != null && spec.max_ok != null) {
    if (val >= spec.min_ok && val <= spec.max_ok) {
      return {
        label: 'OK / Normal',
        cls: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        detail: `Hasil ukur ${val}${unitTxt} berada di dalam rentang standar (${spec.min_ok}–${spec.max_ok}${unitTxt}).`,
        action: 'Komponen bekerja sesuai standar pabrikan.'
      };
    }
    const isLow = val < spec.min_ok;
    const meaning = isLow ? spec.low_meaning : spec.high_meaning;
    return {
      label: isLow ? 'Terlalu Rendah' : 'Terlalu Tinggi',
      cls: 'text-red-700 bg-red-50 border-red-200',
      detail:
        `Hasil ukur ${val}${unitTxt} berada ${isLow ? 'di bawah' : 'di atas'} rentang standar (${spec.min_ok}–${spec.max_ok}${unitTxt}).` +
        (meaning ? ` Artinya: ${meaning}` : ''),
      action: isLow
        ? 'Cek kondisi/setelan yang menyebabkan nilai terlalu rendah (mis. kurang tekanan, aus, atau melemah).'
        : 'Cek kondisi/setelan yang menyebabkan nilai terlalu tinggi (mis. terlalu kencang, tekanan berlebih, atau macet).'
    };
  }

  if (spec.min_ok != null && val < spec.min_ok) {
    return {
      label: 'Di Bawah Batas',
      cls: 'text-red-700 bg-red-50 border-red-200',
      detail: `Hasil ukur ${val}${unitTxt} lebih rendah dari batas minimum (${spec.min_ok}${unitTxt}).`,
      action: 'Periksa kemungkinan aus, korsleting, atau penurunan performa komponen.'
    };
  }
  if (spec.max_ok != null && val > spec.max_ok) {
    return {
      label: 'Di Atas Batas',
      cls: 'text-red-700 bg-red-50 border-red-200',
      detail: `Hasil ukur ${val}${unitTxt} melebihi batas maksimum (${spec.max_ok}${unitTxt}).`,
      action: 'Matikan daya/mesin jika berhubungan dengan tegangan/tekanan berlebih dan cek penyebabnya.'
    };
  }

  return {
    label: 'OK / Normal',
    cls: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    detail: `Hasil ukur ${val}${unitTxt} tercatat dalam kondisi wajar.`,
    action: 'Tetap pantau secara berkala.'
  };
}

async function uploadImageToServer(file: File, folder: string): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('folder', folder);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Gagal mengunggah gambar');
  return json.url as string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  hasImage?: boolean;
}

interface MaintenanceItem {
  task: string;
  interval: string;
  last_done?: string;
  next_action: string;
  priority: string;
  notes?: string;
}

interface MaintenanceSchedule {
  summary?: string;
  safety_note?: string;
  items?: MaintenanceItem[];
  historyUsedCount?: number;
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
  const [historyUsedCount, setHistoryUsedCount] = useState(0);

  // Follow-up AI chat state (Kendaraan, Elektronik, Rumah)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [chatImgBase64, setChatImgBase64] = useState<string | null>(null);
  const [chatImgMime, setChatImgMime] = useState<string | null>(null);
  const [chatImgName, setChatImgName] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [savingQuickHist, setSavingQuickHist] = useState(false);

  // AI Maintenance Schedule state (ONLY for Kendaraan)
  const [maintSchedules, setMaintSchedules] = useState<Record<string, MaintenanceSchedule>>({});
  const [maintLoadingId, setMaintLoadingId] = useState<string | null>(null);
  const [maintError, setMaintError] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [modelUsed, setModelUsed] = useState('');
  const [sources, setSources] = useState<Array<{ title: string; url: string }>>([]);

  // Interactive diagnosis state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [measurements, setMeasurements] = useState<Record<number, string>>({});
  const [openVerdictIdx, setOpenVerdictIdx] = useState<Record<number, boolean>>({});
  const [liveRecheck, setLiveRecheck] = useState<{
    focus_cause?: string;
    action?: string;
    reason?: string;
    immediate_step?: string;
  } | null>(null);
  const [recheckLoading, setRecheckLoading] = useState(false);
  const [recheckError, setRecheckError] = useState('');
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(0);
  const [savedSpecIdx, setSavedSpecIdx] = useState<Record<number, boolean>>({});
  const [postChecks, setPostChecks] = useState<Record<number, boolean>>({});

  // Work mode
  const [workModeOpen, setWorkModeOpen] = useState(false);
  const [workStepIndex, setWorkStepIndex] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [stuckNoteOpen, setStuckNoteOpen] = useState(false);

  // Supabase data & status
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [dbError, setDbError] = useState<string>('');
  const [dbLoading, setDbLoading] = useState(false);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [toolbox, setToolbox] = useState<ToolboxItem[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [toast, setToast] = useState('');

  // Asset form
  const [newAssetCat, setNewAssetCat] = useState<Category>('Kendaraan');
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetModel, setNewAssetModel] = useState('');
  const [newAssetNotes, setNewAssetNotes] = useState('');
  const [newAssetPhoto, setNewAssetPhoto] = useState<File | null>(null);
  const [savingAsset, setSavingAsset] = useState(false);

  // Tool form (Katalog / My Toolbox)
  const [newToolName, setNewToolName] = useState('');
  const [newToolCat, setNewToolCat] = useState<ToolCategory>('Umum');
  const [newToolOwned, setNewToolOwned] = useState(true);
  const [newToolPhoto, setNewToolPhoto] = useState<File | null>(null);
  const [savingTool, setSavingTool] = useState(false);

  // History form
  const [histAssetId, setHistAssetId] = useState('');
  const [histAction, setHistAction] = useState('');
  const [histPart, setHistPart] = useState('');
  const [histBrand, setHistBrand] = useState('');
  const [histCost, setHistCost] = useState('');
  const [histTip, setHistTip] = useState('');
  const [histPhoto, setHistPhoto] = useState<File | null>(null);
  const [savingHistory, setSavingHistory] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const loadAllData = useCallback(async () => {
    setDbLoading(true);
    try {
      const res = await fetch('/api/data', { cache: 'no-store' });
      const json = await res.json();
      setDbConnected(Boolean(json.connected));
      setDbError(json.error || '');
      if (json.connected) {
        setAssets(json.assets ?? []);
        setToolbox(json.toolbox ?? []);
        setShoppingList(json.shopping_list ?? []);
        setHistoryList(json.service_history ?? []);
      }
    } catch (err) {
      setDbConnected(false);
      setDbError(err instanceof Error ? err.message : 'Gagal menghubungi server database.');
    } finally {
      setDbLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Conservative base confidence (20–40%), rising smoothly as symptoms are confirmed
  // Real-time AI re-analysis whenever user ticks quick_checks (Kendaraan, Elektronik, Rumah)
  useEffect(() => {
    if (!result?.quick_checks?.length) return;
    const picked = result.quick_checks
      .map((q, idx) => (selectedAnswers[idx] ? `${q.question} → Jawaban: ${selectedAnswers[idx]}` : ''))
      .filter(Boolean);

    if (picked.length === 0) {
      setLiveRecheck(null);
      setRecheckError('');
      setActiveNodeIdx(0);
      setSavedSpecIdx({});
      setRecheckLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setRecheckLoading(true);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'symptom_recheck',
            category,
            assetId: selectedAssetId || undefined,
            complaint: `[${category}] ${complaint}`.trim(),
            diagnosisSummary: result.summary?.issue_title || '',
            selectedAnswers: picked,
            likelyCauses: (result.likely_causes || []).map((c) => c.name)
          })
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Gagal menganalisa jawaban interaktif.');
        }
        if (json.recheck) {
          setLiveRecheck(json.recheck);
          setRecheckError('');
        }
      } catch (err) {
        setRecheckError(
          err instanceof Error ? err.message : 'Gagal menghubungi AI untuk analisa jawaban.'
        );
      } finally {
        setRecheckLoading(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [selectedAnswers, result, category, complaint, selectedAssetId]);

  const baseConfidence = useMemo(() => {
    const raw = Number(result?.summary?.base_confidence);
    if (!Number.isFinite(raw)) return 30;
    return Math.min(40, Math.max(20, Math.round(raw)));
  }, [result]);

  const confidenceScore = useMemo(() => {
    const checks = result?.quick_checks ?? [];
    const bonus = checks.reduce(
      (acc, q, idx) => (selectedAnswers[idx] ? acc + (Number(q.weight) || 12) : acc),
      0
    );
    return Math.min(96, baseConfidence + bonus);
  }, [result, selectedAnswers, baseConfidence]);

  const checkedCount = useMemo(
    () => Object.values(selectedAnswers).filter(Boolean).length,
    [selectedAnswers]
  );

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

  async function postDataAction(action: string, payload: Record<string, unknown>) {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Gagal menyimpan ke Supabase');
    return json;
  }

  async function handleSendChat(customQuestion?: string) {
    const q = (customQuestion ?? chatInput).trim();
    if ((!q && !chatImgBase64) || !result || chatLoading) return;
    setChatError('');
    const msgText = q || 'Tolong analisa foto komponen ini.';
    const nextHistory: ChatMessage[] = [...chatMessages, { role: 'user', text: msgText, hasImage: Boolean(chatImgBase64) }];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const diagSummary = [
        result.summary?.issue_title ? `Judul: ${result.summary.issue_title}` : '',
        result.summary?.decision_label ? `Keputusan awal: ${result.summary.decision_label}` : '',
        result.summary?.decision_reason ? `Ringkasan: ${result.summary.decision_reason}` : ''
      ]
        .filter(Boolean)
        .join(' | ');

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          assetId: selectedAssetId || undefined,
          complaint: `[${category}] ${complaint}`.trim(),
          diagnosisSummary: diagSummary,
          chatHistory: chatMessages,
          question: msgText,
          imageBase64: chatImgBase64,
          imageMimeType: chatImgMime
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghubungi AI');
      setChatMessages((prev) => [...prev, { role: 'assistant', text: json.answer }]);
      setChatImgBase64(null);
      setChatImgMime(null);
      setChatImgName('');
      if (json.historyUsedCount && json.historyUsedCount > historyUsedCount) {
        setHistoryUsedCount(Number(json.historyUsedCount));
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Gagal memproses chat lanjutan');
    } finally {
      setChatLoading(false);
    }
  }

  async function handleGenerateMaintenance(assetId: string) {
    setMaintLoadingId(assetId);
    setMaintError((prev) => ({ ...prev, [assetId]: '' }));
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal membuat jadwal perawatan AI');
      setMaintSchedules((prev) => ({
        ...prev,
        [assetId]: {
          ...(json.schedule || {}),
          historyUsedCount: Number(json.historyUsedCount || 0)
        }
      }));
    } catch (err) {
      setMaintError((prev) => ({
        ...prev,
        [assetId]: err instanceof Error ? err.message : 'Gagal membuat jadwal perawatan AI'
      }));
    } finally {
      setMaintLoadingId(null);
    }
  }

  async function handleSaveSpec(spec: SpecParam, idx: number) {
    try {
      await postDataAction('save_spec', {
        category,
        model_code:
          assets.find((a) => a.id === selectedAssetId)?.model_code || 'UMUM',
        parameter_name: spec.parameter_name,
        unit: spec.unit,
        std_label: spec.std_label,
        min_ok: spec.min_ok ?? null,
        max_ok: spec.max_ok ?? null,
        verification_status: spec.verification_status || 'SUMBER_TEKNISI',
        source_url: spec.source_url || null
      });
      setSavedSpecIdx((prev) => ({ ...prev, [idx]: true }));
      showToast('Standar berhasil disimpan ke database Supabase!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan standar');
    }
  }

  function handleNewCase() {
    setComplaint('');
    setImageBase64(null);
    setImageMime(null);
    setFileName('');
    setResult(null);
    setError('');
    setSelectedAnswers({});
    setMeasurements({});
    setOpenVerdictIdx({});
    setLiveRecheck(null);
    setChatMessages([]);
    setChatInput('');
    setChatError('');
    setChatImgBase64(null);
    setChatImgMime(null);
    setChatImgName('');
    setHistoryUsedCount(0);
    setDiagTab('analisa');
  }

  function handleVoiceInput() {
    if (typeof window === 'undefined') return;
    type RecType = {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      start: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: new () => RecType;
      webkitSpeechRecognition?: new () => RecType;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SR) {
      showToast('Browser ini belum mendukung dikte suara. Gunakan Chrome Android.');
      return;
    }

    try {
      const rec = new SR();
      rec.lang = 'id-ID';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      rec.onerror = () => {
        setIsListening(false);
        showToast('Tidak dapat menangkap suara. Pastikan izin mikrofon aktif.');
      };
      rec.onresult = (e) => {
        const spoken = e.results?.[0]?.[0]?.transcript || '';
        if (spoken) {
          setComplaint((prev) => (prev ? `${prev} ${spoken}` : spoken));
        }
      };
      rec.start();
    } catch {
      setIsListening(false);
      showToast('Gagal memulai mikrofon.');
    }
  }

  function handleChatImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Gunakan foto JPG, PNG, atau WEBP.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const base64 = raw.includes(',') ? raw.split(',')[1] : raw;
      setChatImgBase64(base64);
      setChatImgMime(file.type);
      setChatImgName(file.name);
    };
    reader.readAsDataURL(file);
  }

  async function handleQuickSaveHistory() {
    if (!result || savingQuickHist) return;
    setSavingQuickHist(true);
    try {
      const summaryText =
        result.summary?.issue_title ||
        complaint.slice(0, 80) ||
        `Analisa ${category}`;
      const notesParts = [
        result.summary?.detailed_answer || result.summary?.decision_reason || '',
        liveRecheck?.focus_cause
          ? `Fokus akhir: ${liveRecheck.focus_cause} (${actionMeta(liveRecheck.action).label})`
          : ''
      ].filter(Boolean);

      await postDataAction('create_history', {
        asset_id: selectedAssetId || null,
        service_date: new Date().toISOString().slice(0, 10),
        summary: summaryText,
        cost_total: 0,
        notes: notesParts.join(' · ')
      });
      await loadAllData();
      showToast('Analisa berhasil disimpan ke Riwayat!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan ke Riwayat');
    } finally {
      setSavingQuickHist(false);
    }
  }

  async function runManualRecheck() {
    if (!result?.quick_checks?.length) return;
    const picked = result.quick_checks
      .map((q, idx) => (selectedAnswers[idx] ? `${q.question} → Jawaban: ${selectedAnswers[idx]}` : ''))
      .filter(Boolean);
    if (picked.length === 0) {
      showToast('Pilih minimal 1 jawaban terlebih dahulu.');
      return;
    }
    setRecheckLoading(true);
    setRecheckError('');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'symptom_recheck',
          category,
          assetId: selectedAssetId || undefined,
          complaint: `[${category}] ${complaint}`.trim(),
          diagnosisSummary: result.summary?.issue_title || '',
          checkedSymptoms: picked,
          likelyCauses: (result.likely_causes || []).map((c) => c.name)
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menganalisa jawaban.');
      if (json.recheck) setLiveRecheck(json.recheck);
    } catch (err) {
      setRecheckError(
        err instanceof Error ? err.message : 'Gagal menghubungi AI untuk analisa jawaban.'
      );
    } finally {
      setRecheckLoading(false);
    }
  }

  async function handleAnalyze() {
    setError('');
    setChatMessages([]);
    setChatInput('');
    setChatError('');
    setHistoryUsedCount(0);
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
      setHistoryUsedCount(Number(data.historyUsedCount || 0));
      setModelUsed(data.modelUsed || '');
      setSources(data.verifiedSources || []);
      setSelectedAnswers({});
      setMeasurements({});
      setOpenVerdictIdx({});
      setLiveRecheck(null);
      setPostChecks({});
      setDiagTab('analisa');
      showToast('Analisa awal siap! Centang gejala tambahan.');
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
      const json = await postDataAction('add_shopping', item);
      setShoppingList((prev) => [json.data as ShoppingItem, ...prev]);
      showToast(`"${item.name}" disimpan ke Daftar Belanja`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah belanja');
    }
  }

  async function handleDeleteShopping(id: string) {
    setShoppingList((prev) => prev.filter((item) => item.id !== id));
    try {
      await postDataAction('delete_shopping', { id });
    } catch {
      loadAllData();
    }
  }

  async function handleToggleTool(tool: ToolboxItem) {
    const next = !tool.owned;
    setToolbox((prev) => prev.map((t) => (t.id === tool.id ? { ...t, owned: next } : t)));
    try {
      await postDataAction('toggle_tool', { id: tool.id, owned: next });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui alat');
      loadAllData();
    }
  }

  async function handleAddTool(e: React.FormEvent) {
    e.preventDefault();
    if (!newToolName.trim()) return;
    setSavingTool(true);
    try {
      let imageUrl: string | null = null;
      if (newToolPhoto) {
        imageUrl = await uploadImageToServer(newToolPhoto, 'tools');
      }
      const json = await postDataAction('add_tool', {
        name: newToolName.trim(),
        category: newToolCat,
        owned: newToolOwned,
        image_url: imageUrl
      });
      const saved = json.data as ToolboxItem;
      setToolbox((prev) => {
        const exists = prev.some((t) => t.id === saved.id);
        return exists ? prev.map((t) => (t.id === saved.id ? saved : t)) : [saved, ...prev];
      });
      setNewToolName('');
      setNewToolPhoto(null);
      if (json.imageColumnMissing) {
        showToast('Alat tersimpan! Jalankan SQL tambah kolom image_url agar foto permanen.');
      } else {
        showToast('Alat & foto berhasil disimpan!');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan alat');
    } finally {
      setSavingTool(false);
    }
  }

  async function handleDeleteTool(id: string) {
    setToolbox((prev) => prev.filter((t) => t.id !== id));
    try {
      await postDataAction('delete_tool', { id });
      showToast('Alat dihapus');
    } catch {
      loadAllData();
    }
  }

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!newAssetName.trim() || !newAssetModel.trim()) return;
    setSavingAsset(true);
    try {
      let nameplateUrl: string | null = null;
      if (newAssetPhoto) {
        nameplateUrl = await uploadImageToServer(newAssetPhoto, 'nameplates');
      }
      const json = await postDataAction('create_asset', {
        category: newAssetCat,
        name: newAssetName.trim(),
        model_code: newAssetModel.trim(),
        notes: newAssetNotes.trim() || null,
        nameplate_url: nameplateUrl
      });
      setAssets((prev) => [json.data as AssetItem, ...prev]);
      setNewAssetName('');
      setNewAssetModel('');
      setNewAssetNotes('');
      setNewAssetPhoto(null);
      setDbConnected(true);
      setDbError('');
      showToast('Aset berhasil disimpan ke Supabase!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan aset');
    } finally {
      setSavingAsset(false);
    }
  }

  async function handleDeleteAsset(id: string) {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    try {
      await postDataAction('delete_asset', { id });
      showToast('Aset dihapus');
    } catch {
      loadAllData();
    }
  }

  async function handleCreateHistory(e: React.FormEvent) {
    e.preventDefault();
    if (!histAction.trim()) return;
    setSavingHistory(true);
    try {
      let receiptUrl: string | null = null;
      if (histPhoto) {
        receiptUrl = await uploadImageToServer(histPhoto, 'receipts');
      }
      const json = await postDataAction('create_history', {
        asset_id: histAssetId || null,
        action_taken: histAction.trim(),
        part_used: histPart.trim() || null,
        brand_used: histBrand.trim() || null,
        total_cost: Number(histCost) || 0,
        personal_tip: histTip.trim() || null,
        receipt_photo_url: receiptUrl
      });
      setHistoryList((prev) => [json.data as HistoryItem, ...prev]);
      setHistAction('');
      setHistPart('');
      setHistBrand('');
      setHistCost('');
      setHistTip('');
      setHistPhoto(null);
      setDbConnected(true);
      setDbError('');
      showToast('Riwayat servis tersimpan ke Supabase!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan riwayat');
    } finally {
      setSavingHistory(false);
    }
  }

  async function handleDeleteHistory(id: string) {
    setHistoryList((prev) => prev.filter((h) => h.id !== id));
    try {
      await postDataAction('delete_history', { id });
      showToast('Riwayat dihapus');
    } catch {
      loadAllData();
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
        <div className="flex items-center gap-1.5">
          {dbConnected !== null && (
            <button
              type="button"
              onClick={loadAllData}
              title={dbConnected ? 'Supabase terhubung' : dbError}
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border ${
                dbConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              <Database className="w-3 h-3" />
              {dbLoading ? '...' : dbConnected ? 'Online' : 'Offline'}
            </button>
          )}
          {shoppingList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMainTab('beranda');
                setDiagTab('part');
              }}
              className="flex items-center gap-1 bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-1 rounded-full text-[10px] font-bold"
            >
              <ShoppingCart className="w-3 h-3" />
              {shoppingList.length}
            </button>
          )}
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-ink-900 text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-lg max-w-[90vw] text-center">
          {toast}
        </div>
      )}

      <main className="flex-1 p-4 space-y-4">
        {/* Global Supabase error banner if disconnected */}
        {dbConnected === false && dbError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3 flex items-start justify-between gap-2">
            <div className="text-[11px] text-red-800 space-y-0.5">
              <p className="font-extrabold">Koneksi Database Supabase Bermasalah</p>
              <p className="break-words">{dbError}</p>
            </div>
            <button
              type="button"
              onClick={loadAllData}
              className="shrink-0 p-1.5 rounded-lg bg-white border border-red-200 text-red-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        )}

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
                  onClick={handleVoiceInput}
                  title="Dikte suara keluhan"
                  className={`rounded-2xl border px-3 py-2.5 flex items-center justify-center transition ${
                    isListening
                      ? 'bg-red-50 border-red-300 text-red-600 animate-pulse'
                      : 'bg-white border-gray-200 text-ink-700 hover:border-brand-300'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4 text-brand-500" />
                  )}
                </button>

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

              {!result && (
                <div className="space-y-1.5 pt-0.5">
                  <p className="text-[10px] font-bold text-ink-500">
                    Contoh cepat {category}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EXAMPLE_COMPLAINTS[category].map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => setComplaint(ex)}
                        className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#FAFAFC] border border-gray-200 text-ink-700 hover:border-brand-300"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold break-words">
                  {error}
                </div>
              )}
            </div>

            {result && (
              <div className="space-y-4">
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

                {/* -------- Sub-tab 1: Analisa (Tahap 1 UI/UX Refined) -------- */}
                {diagTab === 'analisa' && (
                  <div className="space-y-4">
                    {/* Peringatan Keselamatan */}
                    {result.summary?.safety_alert && (
                      <div className="rounded-2xl bg-red-50/90 border border-red-200 border-l-4 border-l-red-500 p-4 flex gap-3">
                        <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-1">
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-700">
                            Peringatan Keselamatan
                          </p>
                          <p className="text-[13px] text-red-900 font-medium leading-relaxed">
                            {result.summary.safety_alert}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 1. Ringkasan Diagnosis */}
                    <div className="rounded-3xl mia-card border-t-4 border-t-brand-500 p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                            Ringkasan Diagnosis
                          </p>
                          <h2 className="text-lg font-extrabold text-ink-900 leading-snug">
                            {result.summary?.issue_title || 'Hasil Analisa AI'}
                          </h2>
                          {modelUsed && (
                            <p className="text-[11px] font-medium text-ink-500">
                              Engine: {modelUsed}
                            </p>
                          )}
                        </div>
                        {result.summary?.decision_label && (
                          <span className="shrink-0 px-3 py-1 rounded-full text-[11px] font-extrabold bg-brand-50 text-brand-700 border border-brand-200">
                            {result.summary.decision_label}
                          </span>
                        )}
                      </div>

                      {result.summary?.detailed_answer && (
                        <div className="rounded-2xl bg-[#FAFAFC] border border-gray-200/80 p-4 space-y-1.5">
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                            Analisis Awal AI
                          </p>
                          <p className="text-[13px] text-ink-800 leading-[1.6]">
                            {result.summary.detailed_answer}
                          </p>
                        </div>
                      )}

                      {result.summary?.decision_reason && (
                        <p className="text-[13px] text-ink-700 leading-[1.6]">
                          {result.summary.decision_reason}
                        </p>
                      )}

                      <div className="bg-[#FAFAFC] rounded-2xl p-3.5 border border-gray-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[12px] font-bold">
                          <span className="text-ink-800">
                            Tingkat Keyakinan ({checkedCount}/{result.quick_checks?.length ?? 0} dijawab)
                          </span>
                          <span className="text-brand-600 font-extrabold">{confidenceScore}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full transition-all duration-300"
                            style={{ width: `${confidenceScore}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-ink-500 leading-relaxed">
                          Keyakinan awal sengaja konservatif ({baseConfidence}%). Jawab 5 pertanyaan di bawah agar AI mengerucutkan kesimpulan.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleQuickSaveHistory}
                          disabled={savingQuickHist}
                          className="min-h-[42px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-3 py-2 text-[12px] font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                          {savingQuickHist ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <BookmarkPlus className="w-4 h-4" />
                          )}
                          Simpan Riwayat
                        </button>
                        <button
                          type="button"
                          onClick={handleNewCase}
                          className="min-h-[42px] rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-ink-800 px-3 py-2 text-[12px] font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Kasus Baru
                        </button>
                      </div>
                    </div>

                    {/* 2. Pemeriksaan Interaktif (Tanya-Jawab Cepat) */}
                    {(result.quick_checks?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-5 space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                              Pemeriksaan Interaktif
                            </p>
                            <h3 className="text-[15px] font-extrabold text-ink-900">
                              Tanya-Jawab Cepat
                            </h3>
                            <p className="text-[12px] text-ink-500 leading-relaxed">
                              Pilih kondisi yang paling sesuai agar AI langsung memperbarui kesimpulan.
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 border border-brand-200">
                            {checkedCount}/{result.quick_checks?.length ?? 0}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {result.quick_checks!.map((q, idx) => {
                            const opts =
                              q.options && q.options.length > 0
                                ? q.options
                                : ['Ya, terjadi', 'Kadang-kadang', 'Tidak terjadi'];
                            const chosen = selectedAnswers[idx] || '';
                            return (
                              <div
                                key={idx}
                                className="rounded-2xl bg-[#FAFAFC] border border-gray-200/80 p-3.5 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-[13px] font-bold text-ink-900 leading-snug">
                                    {idx + 1}. {q.question}
                                  </p>
                                  <span className="shrink-0 text-[11px] font-bold text-brand-600 bg-orange-50 px-2 py-0.5 rounded-full">
                                    +{q.weight || 12}%
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {opts.map((opt) => {
                                    const active = chosen === opt;
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        onClick={() =>
                                          setSelectedAnswers((prev) => ({
                                            ...prev,
                                            [idx]: prev[idx] === opt ? '' : opt
                                          }))
                                        }
                                        className={`text-[12px] font-semibold px-3 py-2 rounded-xl border transition leading-snug ${
                                          active
                                            ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                                            : 'bg-white text-ink-800 border-gray-200 hover:border-brand-300'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={runManualRecheck}
                          disabled={recheckLoading || Object.values(selectedAnswers).filter(Boolean).length === 0}
                          className="w-full min-h-[44px] rounded-2xl mia-btn-primary text-white px-4 py-2.5 text-[13px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {recheckLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          {recheckLoading ? 'AI sedang menganalisa...' : 'Analisa Semua Jawaban'}
                        </button>

                        {recheckError && (
                          <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 leading-relaxed">
                            {recheckError}
                          </p>
                        )}

                        {/* Kesimpulan Terkini AI */}
                        {(recheckLoading || liveRecheck) && (
                          <div className="rounded-2xl bg-orange-50/90 border border-brand-200 border-l-4 border-l-brand-500 p-4 space-y-2">
                            {recheckLoading ? (
                              <div className="flex items-center gap-2.5 text-[13px] font-semibold text-brand-700">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                AI sedang menggabungkan semua jawabanmu...
                              </div>
                            ) : liveRecheck ? (
                              <>
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                                      Kesimpulan Terkini AI
                                    </p>
                                    <p className="text-[14px] font-extrabold text-ink-900 leading-snug">
                                      {liveRecheck.focus_cause}
                                    </p>
                                  </div>
                                  <span
                                    className={`shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${actionMeta(liveRecheck.action).cls}`}
                                  >
                                    {actionMeta(liveRecheck.action).label}
                                  </span>
                                </div>
                                {liveRecheck.reason && (
                                  <p className="text-[13px] text-ink-800 leading-[1.6]">
                                    {liveRecheck.reason}
                                  </p>
                                )}
                                {liveRecheck.immediate_step && (
                                  <p className="text-[12px] font-bold text-brand-700 bg-white/70 rounded-xl px-3 py-2 border border-brand-100 leading-relaxed">
                                    Langkah cepat: {liveRecheck.immediate_step}
                                  </p>
                                )}
                              </>
                            ) : null}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. Hasil Pemeriksaan & Nilai Standar */}
                    {(result.spec_parameters?.length ?? 0) > 0 && (
                      <div className="rounded-3xl mia-card p-5 space-y-3.5">
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                            Hasil Pemeriksaan
                          </p>
                          <h3 className="text-[15px] font-extrabold text-ink-900">
                            Nilai Standar vs Hasil Ukur
                          </h3>
                          <p className="text-[12px] text-ink-500 leading-relaxed">
                            Isi angka hasil ukur, lalu ketuk tombol status untuk melihat penjelasan dan saran.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {result.spec_parameters!.map((spec, idx) => {
                            const raw = measurements[idx] ?? '';
                            const verdict = evaluateSpec(spec, raw);
                            const isOpen = Boolean(openVerdictIdx[idx]);
                            return (
                              <div
                                key={idx}
                                className="rounded-2xl bg-[#FAFAFC] border border-gray-200/80 p-3.5 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-[13px] font-extrabold text-ink-900 leading-snug">
                                    {spec.parameter_name}
                                  </span>
                                  <span
                                    className={`shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadgeStyle(
                                      spec.verification_status
                                    )}`}
                                  >
                                    {statusLabel(spec.verification_status)}
                                  </span>
                                </div>

                                <div className="space-y-0.5">
                                  <p className="text-[12px] text-emerald-700 font-bold">
                                    Standar:{' '}
                                    {spec.nominal != null && spec.tolerance != null
                                      ? `${spec.nominal} ± ${spec.tolerance}${spec.unit ? ` ${spec.unit}` : ''}`
                                      : `${spec.std_label}${spec.unit ? ` (${spec.unit})` : ''}`}
                                  </p>
                                  {spec.nominal != null && spec.tolerance != null && (
                                    <p className="text-[11px] text-ink-500">
                                      Rentang layak: {(spec.nominal - spec.tolerance).toFixed(2).replace(/\.00$/, '')} –{' '}
                                      {(spec.nominal + spec.tolerance).toFixed(2).replace(/\.00$/, '')}
                                      {spec.unit ? ` ${spec.unit}` : ''}
                                    </p>
                                  )}
                                </div>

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
                                    className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13px] text-ink-900 outline-none focus:border-brand-400"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenVerdictIdx((prev) => ({
                                        ...prev,
                                        [idx]: !prev[idx]
                                      }))
                                    }
                                    className={`shrink-0 min-h-[40px] flex items-center gap-1 text-[11px] font-bold px-3 py-2 rounded-xl border whitespace-nowrap ${verdict.cls}`}
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                    {verdict.label}
                                  </button>
                                </div>

                                {isOpen && (
                                  <div className="rounded-xl bg-white border border-gray-200 p-3 text-[12px] space-y-2">
                                    <p className="font-extrabold text-ink-900">
                                      Penjelasan Hasil Ukur
                                    </p>
                                    <p className="text-ink-700 leading-relaxed">{verdict.detail}</p>
                                    {(spec.low_meaning || spec.high_meaning) && (
                                      <div className="rounded-lg bg-[#FAFAFC] border border-gray-100 p-2.5 space-y-1 text-[11px] text-ink-700 leading-relaxed">
                                        {spec.low_meaning && (
                                          <p>
                                            <span className="font-bold text-blue-700">Jika terlalu rendah:</span>{' '}
                                            {spec.low_meaning}
                                          </p>
                                        )}
                                        {spec.high_meaning && (
                                          <p>
                                            <span className="font-bold text-red-700">Jika terlalu tinggi:</span>{' '}
                                            {spec.high_meaning}
                                          </p>
                                        )}
                                      </div>
                                    )}
                                    <div className="flex items-start justify-between gap-2 pt-0.5">
                                      <p className="text-brand-700 font-semibold leading-relaxed">
                                        Saran: {verdict.action}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveSpec(spec, idx)}
                                        disabled={Boolean(savedSpecIdx[idx])}
                                        className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 disabled:opacity-60"
                                      >
                                        <BookmarkPlus className="w-3.5 h-3.5" />
                                        {savedSpecIdx[idx] ? 'Tersimpan' : 'Simpan'}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 4. Referensi Teknis */}
                    {result.references?.title && (
                      <div className="rounded-3xl mia-card p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                              Acuan Teknis
                            </p>
                            <span className="text-[14px] font-extrabold text-ink-900">
                              Referensi Teknis
                            </span>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${statusBadgeStyle(
                              result.references.tier
                            )}`}
                          >
                            {statusLabel(result.references.tier)}
                          </span>
                        </div>
                        <p className="text-[13px] font-bold text-ink-800 leading-snug">
                          {result.references.title}
                        </p>
                        {result.references.summary && (
                          <p className="text-[13px] text-ink-600 leading-[1.6]">
                            {result.references.summary}
                          </p>
                        )}
                      </div>
                    )}

                    {sources.length > 0 && (
                      <div className="rounded-3xl mia-card p-5 space-y-2.5">
                        <h3 className="text-[13px] font-extrabold text-ink-900">
                          Sumber Web
                        </h3>
                        <div className="space-y-2">
                          {sources.map((s, idx) => (
                            <a
                              key={idx}
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between gap-2 text-[12px] text-brand-700 font-semibold py-1"
                            >
                              <span className="truncate">{s.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* -------- Sub-tab 2: Panduan -------- */}
                {diagTab === 'panduan' && (
                  <div className="space-y-3">
                    {/* Diagram Interaktif Dinamis AI (menggantikan gambar statis) */}
                    <div className="rounded-3xl mia-card p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                            Diagram Interaktif · Real-Time
                          </p>
                          <h3 className="text-sm font-extrabold text-ink-900">
                            {result.diagram?.title || result.summary?.issue_title || diagram.title}
                          </h3>
                        </div>
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                            result.diagram_search_query ||
                              `exploded view diagram ${result.summary?.issue_title || complaint}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 border border-brand-200"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Skema Asli
                        </a>
                      </div>

                      {result.diagram?.nodes && result.diagram.nodes.length > 0 ? (
                        <div className="space-y-2">
                          <div className="relative pl-5 space-y-2 before:content-[''] before:absolute before:left-[9px] before:top-3 before:bottom-3 before:w-[2px] before:bg-gradient-to-b before:from-brand-300 before:to-gray-200">
                            {result.diagram.nodes.map((node, nIdx) => {
                              const am = actionMeta(node.action_type);
                              const active = activeNodeIdx === nIdx;
                              return (
                                <button
                                  key={nIdx}
                                  type="button"
                                  onClick={() => setActiveNodeIdx(nIdx)}
                                  className={`relative w-full text-left rounded-2xl border p-2.5 transition ${
                                    active
                                      ? 'bg-orange-50 border-brand-300 shadow-sm'
                                      : 'bg-[#FAFAFC] border-gray-100 hover:border-gray-200'
                                  }`}
                                >
                                  <span
                                    className={`absolute -left-[18px] top-3.5 w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-black text-white ${
                                      active ? 'bg-brand-500 scale-110' : 'bg-gray-300'
                                    }`}
                                  >
                                    {nIdx + 1}
                                  </span>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-xs font-extrabold text-ink-900">
                                        {node.label}
                                      </p>
                                      {node.sublabel && (
                                        <p className="text-[10px] text-ink-500">
                                          {node.sublabel}
                                        </p>
                                      )}
                                    </div>
                                    <span className={`shrink-0 text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${am.cls}`}>
                                      {am.label}
                                    </span>
                                  </div>
                                  {active && node.check_point && (
                                    <p className="mt-1.5 pt-1.5 border-t border-brand-200/60 text-[11px] text-ink-700 leading-relaxed">
                                      <span className="font-bold text-brand-700">Titik cek:</span>{' '}
                                      {node.check_point}
                                    </p>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[10px] text-ink-500">
                            Ketuk setiap kotak komponen di atas untuk melihat titik cek & tindakannya.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 text-xs text-ink-500">
                          Diagram otomatis akan muncul saat kamu menjalankan analisa ulang. Untuk sementara, ketuk tombol <span className="font-bold text-brand-700">Skema Asli</span> di atas.
                        </div>
                      )}
                    </div>

                    {/* 4 Tombol Video Tutorial Pintar (YouTube, TikTok, Instagram, Facebook) */}
                    <div className="rounded-3xl mia-card p-4 space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        <Video className="w-4 h-4 text-brand-500" />
                        <h3 className="text-sm font-extrabold text-ink-900">
                          Video Tutorial Sesuai Kasus
                        </h3>
                      </div>
                      <p className="text-[11px] text-ink-500">
                        Cari video terbaru dari teknisi asli untuk{' '}
                        <span className="font-semibold text-ink-700">
                          {result.video_search_query ||
                            `cara perbaiki ${result.summary?.issue_title || complaint}`}
                        </span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          {
                            name: 'YouTube',
                            cls: 'bg-[#FF0000]/10 text-[#CC0000] border-[#FF0000]/25',
                            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(
                              result.video_search_query ||
                                `cara perbaiki ${result.summary?.issue_title || complaint}`
                            )}`
                          },
                          {
                            name: 'TikTok',
                            cls: 'bg-gray-900/5 text-gray-900 border-gray-300',
                            url: `https://www.tiktok.com/search?q=${encodeURIComponent(
                              result.video_search_query ||
                                `cara perbaiki ${result.summary?.issue_title || complaint}`
                            )}`
                          },
                          {
                            name: 'Instagram',
                            cls: 'bg-pink-50 text-pink-700 border-pink-200',
                            url: `https://www.google.com/search?q=${encodeURIComponent(
                              `site:instagram.com/reel ${
                                result.video_search_query ||
                                result.summary?.issue_title ||
                                complaint
                              }`
                            )}`
                          },
                          {
                            name: 'Facebook',
                            cls: 'bg-blue-50 text-blue-700 border-blue-200',
                            url: `https://www.facebook.com/search/videos/?q=${encodeURIComponent(
                              result.video_search_query ||
                                `cara perbaiki ${result.summary?.issue_title || complaint}`
                            )}`
                          }
                        ].map((vid) => (
                          <a
                            key={vid.name}
                            href={vid.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`rounded-2xl border px-3 py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 ${vid.cls}`}
                          >
                            <Youtube className="w-3.5 h-3.5" />
                            {vid.name}
                          </a>
                        ))}
                      </div>
                    </div>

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
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-extrabold text-ink-900">
                                  {idx + 1}. {step.title}
                                </p>
                                {step.time_estimate && (
                                  <span className="shrink-0 inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-ink-500">
                                    <Clock className="w-2.5 h-2.5" />
                                    {step.time_estimate}
                                  </span>
                                )}
                              </div>
                              {step.tools && (
                                <p className="text-[10px] font-semibold text-ink-500">
                                  Alat: {step.tools}
                                </p>
                              )}
                              <p className="text-xs text-ink-700 leading-relaxed">
                                {step.detail}
                              </p>
                              {step.safety_warning && (
                                <p className="text-[10px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-2 py-1">
                                  Hati-hati: {step.safety_warning}
                                </p>
                              )}
                              {step.common_mistake && (
                                <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1">
                                  Hindari kesalahan: {step.common_mistake}
                                </p>
                              )}
                              {step.success_indicator && (
                                <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-2 py-1">
                                  Tanda berhasil: {step.success_indicator}
                                </p>
                              )}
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

                {/* Chat Tanya-Jawab Lanjutan AI (Kendaraan, Elektronik, Rumah) */}
                <div className="rounded-3xl mia-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-ink-900 flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-brand-500" />
                        Tanya-Jawab Lanjutan AI
                      </h3>
                      <p className="text-[11px] text-ink-500 mt-0.5">
                        Ceritakan hasil pengecekan atau tanyakan kendala lanjutan untuk {category.toLowerCase()}.
                      </p>
                    </div>
                    {historyUsedCount > 0 && (
                      <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        +{historyUsedCount} riwayat
                      </span>
                    )}
                  </div>

                  {chatMessages.length === 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Sudah saya cek, hasilnya tetap sama',
                        'Bisa dikerjakan sendiri atau ke teknisi?',
                        'Apa alat yang paling wajib disiapkan?'
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleSendChat(chip)}
                          disabled={chatLoading}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 border border-brand-200 hover:bg-orange-100 disabled:opacity-50"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}

                  {chatMessages.length > 0 && (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {chatMessages.map((msg, i) => (
                        <div
                          key={i}
                          className={`rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                            msg.role === 'user'
                              ? 'bg-brand-500 text-white ml-6 font-medium'
                              : 'bg-[#FAFAFC] text-ink-800 border border-gray-100 mr-4'
                          }`}
                        >
                          {msg.text}
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="rounded-2xl px-3 py-2 text-xs bg-[#FAFAFC] border border-gray-100 mr-4 flex items-center gap-2 text-ink-500">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />
                          MIA sedang memikirkan jawaban lanjutan...
                        </div>
                      )}
                    </div>
                  )}

                  {chatError && (
                    <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                      {chatError}
                    </p>
                  )}

                  {chatImgName && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-orange-50 border border-brand-200 px-2.5 py-1.5 text-[10px] font-semibold text-brand-700">
                      <span className="truncate">Foto terlampir: {chatImgName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setChatImgBase64(null);
                          setChatImgMime(null);
                          setChatImgName('');
                        }}
                        className="text-red-600 font-bold"
                      >
                        Hapus
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <label
                      title="Lampirkan foto komponen/hasil ukur"
                      className="rounded-xl border border-gray-200 bg-white px-2.5 py-2 flex items-center justify-center cursor-pointer hover:border-brand-300"
                    >
                      <Camera className="w-4 h-4 text-brand-500" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleChatImageSelect}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSendChat();
                        }
                      }}
                      placeholder="Ketik hasil cek atau pertanyaan lanjutan..."
                      className="flex-1 rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs outline-none focus:border-brand-400"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendChat()}
                      disabled={chatLoading || (!chatInput.trim() && !chatImgBase64)}
                      className="rounded-xl mia-btn-primary text-white px-3 py-2 flex items-center justify-center disabled:opacity-50"
                      aria-label="Kirim pertanyaan lanjutan"
                    >
                      {chatLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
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
              <label className="cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold text-ink-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-500" />
                <span className="truncate">
                  {newAssetPhoto ? newAssetPhoto.name : 'Upload foto nameplate (opsional)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setNewAssetPhoto(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={savingAsset || !newAssetName.trim() || !newAssetModel.trim()}
                className="w-full rounded-xl mia-btn-primary text-white py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {savingAsset ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {savingAsset ? 'Menyimpan...' : 'Simpan Aset'}
              </button>
            </form>

            <div className="space-y-2.5">
              {assets.length === 0 ? (
                <div className="rounded-3xl mia-card p-4 text-xs text-ink-500">
                  Belum ada aset tersimpan. Tambahkan unit kamu di atas agar AI lebih akurat.
                </div>
              ) : (
                assets.map((a) => (
                  <div key={a.id} className="rounded-2xl mia-card p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-sm font-extrabold text-ink-900">{a.name}</span>
                        <p className="text-xs text-ink-500">Model/Seri: {a.model_code}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                          {a.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAsset(a.id)}
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {a.nameplate_url && (
                      <img
                        src={a.nameplate_url}
                        alt={`Nameplate ${a.name}`}
                        className="w-full h-36 object-cover rounded-xl border border-gray-100"
                      />
                    )}
                    {a.notes && <p className="text-[11px] text-ink-500">{a.notes}</p>}

                    {/* Jadwal Perawatan AI — KHUSUS KENDARAAN */}
                    {a.category === 'Kendaraan' && (
                      <div className="pt-1 space-y-2">
                        <button
                          type="button"
                          onClick={() => handleGenerateMaintenance(a.id)}
                          disabled={maintLoadingId === a.id}
                          className="w-full rounded-xl bg-orange-50 hover:bg-orange-100 border border-brand-200 text-brand-700 px-3 py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                          {maintLoadingId === a.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CalendarClock className="w-3.5 h-3.5" />
                          )}
                          {maintSchedules[a.id]
                            ? 'Perbarui Jadwal Perawatan AI'
                            : 'Buat Jadwal Perawatan AI'}
                        </button>

                        {maintError[a.id] && (
                          <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                            {maintError[a.id]}
                          </p>
                        )}

                        {maintSchedules[a.id] && (
                          <div className="rounded-2xl bg-[#FAFAFC] border border-brand-100 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-extrabold text-ink-900">
                                Jadwal Perawatan AI · Kendaraan
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {(maintSchedules[a.id].historyUsedCount || 0) > 0
                                  ? `${maintSchedules[a.id].historyUsedCount} riwayat dibaca`
                                  : 'Jadwal standar awal'}
                              </span>
                            </div>
                            {maintSchedules[a.id].summary && (
                              <p className="text-[11px] text-ink-700 leading-relaxed">
                                {maintSchedules[a.id].summary}
                              </p>
                            )}
                            {maintSchedules[a.id].safety_note && (
                              <p className="text-[10px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-2 py-1.5">
                                Keselamatan: {maintSchedules[a.id].safety_note}
                              </p>
                            )}
                            <div className="space-y-1.5">
                              {(maintSchedules[a.id].items || []).map((item, idx) => {
                                const pCls =
                                  item.priority === 'Wajib'
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : item.priority === 'Disarankan'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-sky-50 text-sky-700 border-sky-200';
                                return (
                                  <div
                                    key={idx}
                                    className="rounded-xl bg-white border border-gray-100 p-2.5 space-y-1"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <span className="text-xs font-extrabold text-ink-900">
                                        {item.task}
                                      </span>
                                      <span className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full border ${pCls}`}>
                                        {item.priority}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-brand-700 font-semibold">
                                      Interval: {item.interval}
                                    </p>
                                    {item.last_done && (
                                      <p className="text-[10px] text-ink-500">
                                        Terakhir: {item.last_done}
                                      </p>
                                    )}
                                    <p className="text-[11px] text-ink-700">
                                      Tindakan: {item.next_action}
                                    </p>
                                    {item.notes && (
                                      <p className="text-[10px] text-ink-500">{item.notes}</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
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

            {/* Form Tambah Alat + Foto */}
            <form onSubmit={handleAddTool} className="rounded-3xl mia-card p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-ink-900">
                Tambah Alat & Gambarnya
              </p>
              <input
                type="text"
                value={newToolName}
                onChange={(e) => setNewToolName(e.target.value)}
                placeholder="Nama alat (contoh: Kunci T 8mm / Obeng Tespen)"
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newToolCat}
                  onChange={(e) => setNewToolCat(e.target.value as ToolCategory)}
                  className="rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
                >
                  <option value="Umum">Umum</option>
                  <option value="Kendaraan">Kendaraan</option>
                  <option value="Elektronik">Elektronik</option>
                  <option value="Rumah">Rumah</option>
                  <option value="Alat Ukur">Alat Ukur</option>
                </select>
                <button
                  type="button"
                  onClick={() => setNewToolOwned((v) => !v)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    newToolOwned
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-gray-50 text-ink-500 border-gray-200'
                  }`}
                >
                  {newToolOwned ? 'Sudah Punya' : 'Belum Punya'}
                </button>
              </div>
              <label className="cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold text-ink-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-500" />
                <span className="truncate">
                  {newToolPhoto ? newToolPhoto.name : 'Upload foto alat (JPG/PNG)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setNewToolPhoto(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={savingTool || !newToolName.trim()}
                className="w-full rounded-xl mia-btn-primary text-white py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {savingTool ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {savingTool ? 'Menyimpan...' : 'Simpan Alat'}
              </button>
            </form>

            {/* Daftar My Toolbox */}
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
                    <div
                      key={tool.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition ${
                        tool.owned
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-[#FAFAFC] border-gray-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTool(tool)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                      >
                        {tool.image_url ? (
                          <img
                            src={tool.image_url}
                            alt={tool.name}
                            className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                            <Wrench className="w-4 h-4 text-brand-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink-900 truncate">
                            {tool.name}
                          </p>
                          <p className="text-[10px] text-ink-500">{tool.category}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => handleToggleTool(tool)}>
                          {tool.owned ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTool(tool.id)}
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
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
              {assets.length > 0 && (
                <select
                  value={histAssetId}
                  onChange={(e) => setHistAssetId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 py-2 text-xs"
                >
                  <option value="">Pilih aset (opsional)</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.category}] {a.name}
                    </option>
                  ))}
                </select>
              )}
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
              <label className="cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold text-ink-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-500" />
                <span className="truncate">
                  {histPhoto ? histPhoto.name : 'Upload foto nota / before-after (opsional)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setHistPhoto(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={savingHistory || !histAction.trim()}
                className="w-full rounded-xl mia-btn-primary text-white py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {savingHistory ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {savingHistory ? 'Menyimpan...' : 'Simpan Riwayat'}
              </button>
            </form>

            <div className="space-y-2.5">
              {historyList.length === 0 ? (
                <div className="rounded-3xl mia-card p-4 text-xs text-ink-500">
                  Belum ada catatan riwayat servis.
                </div>
              ) : (
                historyList.map((h) => (
                  <div key={h.id} className="rounded-2xl mia-card p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-extrabold text-ink-900">
                          {h.action_taken}
                        </span>
                        <p className="text-[11px] text-ink-500">
                          {h.service_date}
                          {h.assets?.name ? ` · ${h.assets.name}` : ''}
                          {h.part_used ? ` · ${h.part_used}` : ''}
                          {h.brand_used ? ` (${h.brand_used})` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-extrabold text-brand-600">
                          {formatRupiah(h.total_cost)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(h.id)}
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {h.receipt_photo_url && (
                      <img
                        src={h.receipt_photo_url}
                        alt="Foto nota / perbaikan"
                        className="w-full h-36 object-cover rounded-xl border border-gray-100"
                      />
                    )}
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
