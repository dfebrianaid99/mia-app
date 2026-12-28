'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Wrench,
  Sparkles,
  Camera,
  ShieldAlert,
  ExternalLink,
  Loader2,
  Home,
  Layers,
  BookOpen,
  History,
  CheckCircle2,
  Plus,
  Play,
  X,
  MessageSquare,
  CalendarClock,
  Clock,
  Mic,
  MicOff,
  MapPin,
  Copy,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Search
} from 'lucide-react';

// =========================================================================
// TYPES & KONFIGURASI MIA v2
// =========================================================================
type Category = 'Kendaraan' | 'Elektronik';
type MainTab = 'beranda' | 'aset' | 'katalog' | 'riwayat';
type DiagTab = 'analisa' | 'panduan' | 'part';
type ShoppingLevel = 'original' | 'aftermarket' | 'ekonomis';
type CatalogStatus = 'Punya' | 'Lengkap' | 'Kurang' | 'Menipis' | 'Habis' | 'Belum Punya';

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'number';
  options?: string[];
}

interface SubTypeDef {
  fields: FieldDef[];
  statuses: string[];
  examples: string[];
}

const SUBTYPE_CONFIG: Record<Category, Record<string, SubTypeDef>> = {
  Kendaraan: {
    'Motor Matic': {
      fields: [
        { key: 'brandModel', label: 'Merek & Model', placeholder: 'Contoh: Honda Beat eSP' },
        { key: 'year', label: 'Tahun', placeholder: '2019', type: 'number' },
        { key: 'system', label: 'Sistem Bahan Bakar', options: ['Injeksi', 'Karburator'] },
        { key: 'km', label: 'KM Saat Ini (opsional)', placeholder: '24500', type: 'number' }
      ],
      statuses: [
        'Susah hidup / mati',
        'Brebet / kurang tenaga',
        'Gredek / getar',
        'Bunyi aneh',
        'Rem / stang bermasalah',
        'Lampu / kelistrikan mati',
        'Asap / bau hangus',
        'Indikator check engine nyala',
        'Bocor oli / radiator'
      ],
      examples: [
        'Honda Beat eSP 2019 tarikan awal gredek di CVT',
        'Rem depan bunyi decit dan kurang pakem',
        'Motor susah distarter pagi hari'
      ]
    },
    'Motor Bebek / Sport': {
      fields: [
        { key: 'brandModel', label: 'Merek & Model', placeholder: 'Contoh: Yamaha Vixion' },
        { key: 'year', label: 'Tahun', placeholder: '2018', type: 'number' },
        { key: 'system', label: 'Sistem', options: ['Injeksi', 'Karburator'] },
        { key: 'clutch', label: 'Kopling', options: ['Manual', 'Otomatis'] },
        { key: 'km', label: 'KM Saat Ini (opsional)', placeholder: '32000', type: 'number' }
      ],
      statuses: [
        'Susah hidup / mati',
        'Kopling selip / keras',
        'Rantai berisik / kendor',
        'Brebet / kurang tenaga',
        'Rem bermasalah',
        'Indikator check engine nyala',
        'Bocor oli'
      ],
      examples: ['Kopling selip saat oper gigi tinggi', 'Rantai bunyi kasar saat lepas gas']
    },
    Mobil: {
      fields: [
        { key: 'brandModel', label: 'Merek & Tipe', placeholder: 'Contoh: Toyota Avanza G' },
        { key: 'year', label: 'Tahun', placeholder: '2020', type: 'number' },
        { key: 'fuel', label: 'Bahan Bakar', options: ['Bensin', 'Diesel', 'Hybrid / Listrik'] },
        { key: 'trans', label: 'Transmisi', options: ['MT', 'AT', 'CVT'] },
        { key: 'km', label: 'KM Saat Ini (opsional)', placeholder: '58000', type: 'number' }
      ],
      statuses: [
        'Susah hidup / aki lemah',
        'AC mobil tidak dingin',
        'Getar saat ngerem',
        'Overheat / radiator',
        'Indikator check engine nyala',
        'Bunyi kaki-kaki',
        'Bocor oli / cairan'
      ],
      examples: [
        'Setir bergetar saat ngerem di kecepatan tinggi',
        'AC mobil cuma keluar angin hangat'
      ]
    },
    'Sepeda Listrik': {
      fields: [
        { key: 'brandModel', label: 'Merek & Model', placeholder: 'Contoh: Uwinfly D8S' },
        { key: 'battery', label: 'Jenis Baterai', options: ['SLA (Aki)', 'Lithium'] },
        { key: 'volt', label: 'Tegangan', options: ['36V', '48V', '60V', '72V'] }
      ],
      statuses: [
        'Mati total',
        'Tidak bisa dicas',
        'Jarak tempuh drop',
        'Gas / throttle macet',
        'Ban / rem bunyi',
        'Lampu / panel mati'
      ],
      examples: ['Lampu charger hijau tapi baterai cepat habis']
    }
  },
  Elektronik: {
    Pendingin: {
      fields: [
        { key: 'device', label: 'Jenis Alat', placeholder: 'AC / Kulkas / Freezer' },
        { key: 'brandModel', label: 'Merek & Tipe', placeholder: 'Contoh: LG T06EV4' },
        { key: 'capacity', label: 'Kapasitas', options: ['½ PK', '1 PK', '1 Pintu', '2 Pintu'] },
        { key: 'system', label: 'Sistem', options: ['Inverter', 'Non-Inverter'] }
      ],
      statuses: [
        'Mati total',
        'Nyala tapi tidak dingin',
        'Beku / bunga es tebal',
        'Bocor air',
        'Kompresor bunyi cetak-cetek',
        'Muncul kode error',
        'Bau hangus / listrik jeglek'
      ],
      examples: [
        'AC LG Inverter nyala tapi cuma keluar angin',
        'Kulkas 2 pintu atas beku tapi bawah tidak dingin'
      ]
    },
    'Motor & Pompa': {
      fields: [
        { key: 'device', label: 'Jenis Alat', placeholder: 'Kipas / Mesin Cuci / Pompa' },
        { key: 'brandModel', label: 'Merek & Tipe', placeholder: 'Contoh: Sharp ES-T65MW' },
        { key: 'motorType', label: 'Tipe', options: ['2 Tabung', '1 Tabung', 'Otomatis', 'Manual'] }
      ],
      statuses: [
        'Mati total',
        'Berdengung tidak mutar',
        'Putaran lemah',
        'Air tidak naik / buang',
        'Bergetar / bunyi kasar',
        'Bau hangus / panas',
        'Muncul kode error'
      ],
      examples: [
        'Kipas angin berdengung tapi baling-baling tidak mutar',
        'Mesin cuci pengering tidak mau berputar'
      ]
    },
    'HP & Komputer': {
      fields: [
        { key: 'device', label: 'Jenis Perangkat', placeholder: 'HP / Laptop / PC / Printer' },
        { key: 'brandModel', label: 'Merek & Seri', placeholder: 'Contoh: ThinkPad X280' },
        { key: 'os', label: 'Sistem Operasi', options: ['Android', 'iOS', 'Windows', 'Mac'] },
        { key: 'backup', label: 'Status Data', options: ['Sudah backup', 'Belum backup'] },
        { key: 'trigger', label: 'Pemicu Awal', options: ['Tiba-tiba', 'Jatuh', 'Kena air', 'Habis update'] }
      ],
      statuses: [
        'Mati total',
        'Bootloop / hang / lemot',
        'Layar blank / bergaris',
        'Tidak bisa cas / baterai boros',
        'Cepat panas',
        'Kena air / jatuh',
        'Wi-Fi / suara / kamera error'
      ],
      examples: [
        'Laptop cepat panas dan kipas berisik lalu mati',
        'HP tidak mau ngecas meski indikator nyala'
      ]
    },
    'TV & Audio': {
      fields: [
        { key: 'device', label: 'Jenis Alat', placeholder: 'TV / Monitor / Speaker / STB' },
        { key: 'brandModel', label: 'Merek & Model', placeholder: 'Contoh: Polytron PLD 32' },
        { key: 'panel', label: 'Jenis Panel / Daya', options: ['LED / LCD', 'OLED', 'Tabung / Ampli'] }
      ],
      statuses: [
        'Mati total',
        'Ada suara tanpa gambar',
        'Ada gambar tanpa suara',
        'Standby / lampu kedip',
        'Layar bergaris / berkedip',
        'Suara kresek / kecil',
        'Bau hangus'
      ],
      examples: ['TV LED ada suara tapi layar gelap total']
    },
    'Pemanas & Dapur': {
      fields: [
        { key: 'device', label: 'Jenis Alat', placeholder: 'Rice Cooker / Setrika / Dispenser' },
        { key: 'brandModel', label: 'Merek & Tipe', placeholder: 'Contoh: Miyako MCM-508' },
        { key: 'power', label: 'Sumber Daya', options: ['Listrik AC 220V', 'Baterai / Cas'] }
      ],
      statuses: [
        'Mati total',
        'Lampu nyala tapi tidak panas',
        'Panas berlebihan',
        'Listrik jeglek / nyetrum',
        'Bau hangus',
        'Bocor air'
      ],
      examples: ['Rice cooker lampu warm nyala tapi tidak bisa cook']
    },
    Lainnya: {
      fields: [
        { key: 'device', label: 'Nama Alat', placeholder: 'Contoh: Bor baterai / Charger' },
        { key: 'brandModel', label: 'Merek / Model', placeholder: 'Opsional' },
        { key: 'volt', label: 'Tegangan', options: ['AC 220V', 'DC / Baterai'] }
      ],
      statuses: ['Mati total', 'Nyala sebentar mati', 'Panas / bau hangus', 'Listrik jeglek', 'Muncul kode error'],
      examples: ['Charger aki otomatis tidak mau mengisi']
    }
  }
};

type CatalogItemKind = 'alat' | 'cairan' | 'part';

const CATALOG_TAXONOMY: Record<string, string[]> = {
  'Alat Kerja': ['Alat Tangan', 'Alat Mesin / Listrik', 'Alat Khusus Servis'],
  'Alat Ukur': ['Kelistrikan', 'Mekanik & Dimensi', 'Tekanan & Suhu'],
  'Bahan & Cairan': ['Oli & Pelumas', 'Cairan Pembersih', 'Lem & Sealant', 'Timah & Kelistrikan'],
  'Stok Part & Bahan Habis': [
    'Seal, O-Ring & Gasket',
    'Baut, Mur & Klip',
    'Komponen Listrik Kecil',
    'Amplas, Batu Gerinda & Poles',
    'Cadangan Rutin'
  ],
  'APD & Pendukung': ['Keselamatan (APD)', 'Pendukung & Bersih']
};

const CATALOG_KIND_MAP: Record<string, CatalogItemKind> = {
  'Alat Kerja': 'alat',
  'Alat Ukur': 'alat',
  'Bahan & Cairan': 'cairan',
  'Stok Part & Bahan Habis': 'part',
  'APD & Pendukung': 'alat'
};

const CATALOG_UNITS_MAP: Record<string, string[]> = {
  'Alat Kerja': ['pcs', 'set'],
  'Alat Ukur': ['pcs', 'set'],
  'Bahan & Cairan': ['botol', 'kaleng', 'tube', 'roll'],
  'Stok Part & Bahan Habis': ['pcs', 'lembar', 'keping', 'pak'],
  'APD & Pendukung': ['pcs', 'pasang', 'set']
};

const LIQUID_LEVELS = ['Penuh', 'Setengah', 'Sedikit', 'Habis'] as const;

function getCatalogKind(mainCat: string): CatalogItemKind {
  return CATALOG_KIND_MAP[mainCat] || 'alat';
}

function getCatalogStatusOptions(mainCat: string, isSet?: boolean): CatalogStatus[] {
  const kind = getCatalogKind(mainCat);
  if (kind === 'alat') return isSet ? ['Lengkap', 'Kurang', 'Belum Punya'] : ['Punya', 'Belum Punya'];
  return ['Punya', 'Menipis', 'Habis', 'Belum Punya'];
}

function isCatalogGood(st: string): boolean {
  return st === 'Punya' || st === 'Lengkap';
}

function isCatalogWarn(st: string): boolean {
  return st === 'Menipis' || st === 'Habis' || st === 'Kurang';
}

const SHOPPING_LEVELS: Array<{ id: ShoppingLevel; label: string; suffix: string }> = [
  { id: 'original', label: 'Original / OEM', suffix: 'original' },
  { id: 'aftermarket', label: 'Aftermarket Bagus', suffix: 'berkualitas' },
  { id: 'ekonomis', label: 'Ekonomis', suffix: 'ekonomis' }
];

const LOADING_STEPS = [
  'Membaca keluhan & riwayat unit...',
  'Menyusun analisa awal & 5 pertanyaan...',
  'Menghitung standar toleransi ±...'
];

// =========================================================================
// METADATA HELPERS (TANPA PERLU UBAH SKEMA SQL SUPABASE!)
// =========================================================================
interface AssetMeta {
  subType?: string;
  year?: string;
  system?: string;
  km?: number;
  status?: 'Normal' | 'Perlu Dicek' | 'Sedang Diperbaiki';
  specsNote?: string;
  plainNotes?: string;
}

interface AssetRow {
  id: string;
  category: string;
  name: string;
  model_code: string;
  notes?: string | null;
  nameplate_url?: string | null;
}

interface ToolMeta {
  mainCat: string;
  subCat: string;
  spec?: string;
  location?: string;
  qtyText?: string;
  qty?: number;
  unit?: string;
  level?: string;
  isSet?: boolean;
  setContents?: string;
  missingNote?: string;
  status: CatalogStatus;
}

interface ToolboxRow {
  id: string;
  name: string;
  category: string;
  owned: boolean;
  image_url?: string | null;
}

interface ShoppingRow {
  id: string;
  name: string;
  estimated_price: number;
  tag?: string | null;
  shopee_query?: string | null;
}

interface HistoryMeta {
  workerType?: string;
  statusResult?: string;
  costPart?: number;
  costLabor?: number;
  costOther?: number;
  followUpNote?: string;
  km?: number | null;
  tip?: string;
}

interface HistoryRow {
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

interface QuickCheck {
  question: string;
  options?: string[];
  weight?: number;
}

interface SpecParam {
  name: string;
  unit?: string;
  nominal?: number;
  tolerance?: number;
  min_ok?: number;
  max_ok?: number;
  std_label?: string;
  verification_status?: string;
  if_low?: string;
  if_high?: string;
}

interface DiagramNode {
  label: string;
  sublabel?: string;
  action_type?: string;
  check_point?: string;
  fragile?: boolean;
}

interface WorkStep {
  title: string;
  detail: string;
  tools?: string;
  time_estimate?: string;
  safety_warning?: string;
  common_mistake?: string;
  success_indicator?: string;
  tip?: string;
}

interface PartRec {
  name: string;
  spec?: string;
  estimated_price?: number;
  shopee_query?: string;
  priority?: string;
  verification_status?: string;
  qty?: number;
  unit?: string;
  anti_fake?: string;
}

interface DiagnosisResult {
  summary?: {
    issue_title?: string;
    base_confidence?: number;
    detailed_answer?: string;
    decision_reason?: string;
    verification_status?: string;
    estimated_time?: string;
    difficulty?: string;
  };
  safety_warnings?: string[];
  quick_checks?: QuickCheck[];
  spec_parameters?: SpecParam[];
  references?: { summary?: string };
  tools_needed?: { disassembly?: string[]; measuring?: string[] };
  diagram_search_query?: string;
  video_search_query?: string;
  wiring_diagram?: {
    title?: string;
    subtitle?: string;
    nodes?: Array<{ label?: string; sub?: string }>;
    wires?: Array<{ color_hex?: string; name?: string; path?: string; fn?: string; probe?: string }>;
  };
  diagram?: { title?: string; nodes?: DiagramNode[] };
  work_steps?: WorkStep[];
  post_repair_checks?: string[];
  recommended_parts?: PartRec[];
  shopping_parts?: PartRec[];
  likely_causes?: Array<{ cause?: string; action_type?: string; reason?: string }>;
}

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
  hasImage?: boolean;
}

interface MaintSchedule {
  summary?: string;
  safety_note?: string;
  items?: Array<{ task: string; interval?: string; urgency?: string; notes?: string }>;
  historyUsedCount?: number;
}

const META_PREFIX = '__MIA_META__:';

function parseAssetMeta(row: AssetRow): AssetMeta {
  const raw = row.notes || '';
  if (raw.startsWith(META_PREFIX)) {
    try {
      return JSON.parse(raw.slice(META_PREFIX.length)) as AssetMeta;
    } catch {
      return { plainNotes: raw, status: 'Normal' };
    }
  }
  return {
    subType: row.category === 'Kendaraan' ? 'Motor Matic' : 'Pendingin',
    status: 'Normal',
    plainNotes: raw,
    specsNote: raw
  };
}

function encodeAssetMeta(meta: AssetMeta): string {
  return META_PREFIX + JSON.stringify(meta);
}

function normalizeLegacyMainCat(rawMain: string): string {
  if (rawMain === 'Stok Suku Cadang & Part Kecil') return 'Stok Part & Bahan Habis';
  if (CATALOG_TAXONOMY[rawMain]) return rawMain;
  return 'Alat Kerja';
}

function parseToolMeta(row: ToolboxRow): ToolMeta {
  const raw = row.category || '';
  if (raw.startsWith(META_PREFIX)) {
    try {
      const m = JSON.parse(raw.slice(META_PREFIX.length)) as Partial<ToolMeta>;
      const mainCat = normalizeLegacyMainCat(m.mainCat || 'Alat Kerja');
      const allowedSubs = CATALOG_TAXONOMY[mainCat] || ['Alat Tangan'];
      const subCatRaw = m.subCat === 'Solder & Kelistrikan'
        ? 'Timah & Kelistrikan'
        : m.subCat === 'Pendukung Kerja'
          ? 'Pendukung & Bersih'
          : (m.subCat || allowedSubs[0]);
      const subCat = allowedSubs.includes(subCatRaw) ? subCatRaw : allowedSubs[0];
      const spec = m.spec && m.spec !== '-' ? m.spec : '';
      const location = m.location && m.location !== '-' ? m.location : '';
      const isSet = Boolean(m.isSet);
      const qty = typeof m.qty === 'number' && !Number.isNaN(m.qty) ? m.qty : (row.owned ? 1 : 0);
      const unit = m.unit || (isSet ? 'set' : (CATALOG_UNITS_MAP[mainCat]?.[0] || 'pcs'));
      return {
        mainCat,
        subCat,
        spec,
        location,
        qtyText: m.qtyText || (qty > 0 ? `${qty} ${unit}` : ''),
        qty,
        unit,
        level: m.level || '',
        isSet,
        setContents: m.setContents || '',
        missingNote: m.missingNote || '',
        status: m.status || (row.owned ? (isSet ? 'Lengkap' : 'Punya') : 'Belum Punya')
      };
    } catch {
      // fall through
    }
  }
  const parts = raw.split('>');
  const mainCat = normalizeLegacyMainCat(parts[0]?.trim() || 'Alat Kerja');
  const subRaw = parts[1]?.trim() || '';
  const subCat = (CATALOG_TAXONOMY[mainCat] || []).includes(subRaw)
    ? subRaw
    : (CATALOG_TAXONOMY[mainCat]?.[0] || 'Alat Tangan');
  const qty = row.owned ? 1 : 0;
  const unit = CATALOG_UNITS_MAP[mainCat]?.[0] || 'pcs';
  return {
    mainCat,
    subCat,
    spec: '',
    location: '',
    qtyText: qty > 0 ? `${qty} ${unit}` : '',
    qty,
    unit,
    level: '',
    isSet: false,
    setContents: '',
    missingNote: '',
    status: row.owned ? 'Punya' : 'Belum Punya'
  };
}

function encodeToolMeta(meta: ToolMeta): string {
  return META_PREFIX + JSON.stringify(meta);
}

function parseHistoryMeta(row: HistoryRow): HistoryMeta {
  const raw = row.personal_tip || '';
  if (raw.startsWith(META_PREFIX)) {
    try {
      return JSON.parse(raw.slice(META_PREFIX.length)) as HistoryMeta;
    } catch {
      return { tip: raw };
    }
  }
  return {
    workerType: 'Dikerjakan Sendiri',
    statusResult: 'Tuntas',
    costPart: Number(row.total_cost || 0),
    costLabor: 0,
    costOther: 0,
    tip: raw
  };
}

function encodeHistoryMeta(meta: HistoryMeta): string {
  return META_PREFIX + JSON.stringify(meta);
}

function fmtRp(n: number) {
  return 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID');
}

function statusBadgeCls(label: string) {
  const l = label.toLowerCase();
  if (['belum punya', 'sedang diperbaiki', 'habis', 'masih bermasalah', 'terlalu rendah', 'wajib', 'penggantian'].some((k) => l.includes(k))) {
    return 'bg-[#DC2626]/14 text-[#B91C1C] border border-[#DC2626]/35';
  }
  if (['perlu dicek', 'menipis', 'kurang', 'perlu pantau', 'terlalu tinggi', 'disarankan', 'perbaikan'].some((k) => l.includes(k))) {
    return 'bg-[#EAB308]/20 text-[#92400E] border border-[#CA8A04]/40';
  }
  if (['punya', 'lengkap', 'normal', 'tuntas', 'layak pakai', 'resmi_manual', 'manual resmi', 'datasheet'].some((k) => l.includes(k))) {
    return 'bg-[#16A34A]/15 text-[#15803D] border border-[#16A34A]/35';
  }
  return 'bg-[#64748B]/12 text-[#334155] border border-[#64748B]/30';
}

function verifLabel(code?: string) {
  switch (code) {
    case 'RESMI_MANUAL':
      return 'Manual Resmi';
    case 'DATASHEET':
      return 'Datasheet';
    case 'SUMBER_TEKNISI':
      return 'Sumber Teknisi';
    case 'BELUM_TERVERIFIKASI':
      return 'Belum Terverifikasi';
    default:
      return 'Estimasi Umum';
  }
}

function marketplaceUrl(platform: 'shopee' | 'tokopedia', query: string) {
  const q = encodeURIComponent(query);
  return platform === 'shopee'
    ? `https://shopee.co.id/search?keyword=${q}`
    : `https://www.tokopedia.com/search?q=${q}`;
}

function copyToClipboard(text: string, cb: (msg: string) => void, okMsg = 'Tersalin!') {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => cb(okMsg))
      .catch(() => {
        fallbackCopy(text);
        cb(okMsg);
      });
    return;
  }
  fallbackCopy(text);
  cb(okMsg);
}

function fallbackCopy(text: string) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  } catch {
    // ignore
  }
}

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      const idx = s.indexOf(',');
      resolve({ base64: idx >= 0 ? s.slice(idx + 1) : s, mime: file.type || 'image/jpeg' });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// MAIN COMPONENT
// =========================================================================
export default function MiaHomePage() {
  const [mainTab, setMainTab] = useState<MainTab>('beranda');
  const [diagTab, setDiagTab] = useState<DiagTab>('analisa');

  // Form Beranda
  const [category, setCategory] = useState<Category>('Kendaraan');
  const [subType, setSubType] = useState<string>('Motor Matic');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [formFields, setFormFields] = useState<Record<string, string>>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [errorCode, setErrorCode] = useState('');
  const [complaint, setComplaint] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Loading & Diagnosis state
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [modelUsed, setModelUsed] = useState('');
  const [historyUsedCount, setHistoryUsedCount] = useState(0);

  // Analisa interactive
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [recheckLoading, setRecheckLoading] = useState(false);
  const [recheckError, setRecheckError] = useState('');
  const [liveRecheck, setLiveRecheck] = useState<{
    focus_cause?: string;
    action?: string;
    reason?: string;
    immediate_step?: string;
  } | null>(null);
  const [measurements, setMeasurements] = useState<Record<number, string>>({});
  const [savedSpecIdx, setSavedSpecIdx] = useState<Record<number, boolean>>({});

  // Panduan interactive
  const [activeNodeIdx, setActiveNodeIdx] = useState(0);
  const [diagramZoom, setDiagramZoom] = useState(false);
  const [openVideoAcc, setOpenVideoAcc] = useState(true);
  const [openToolsAcc, setOpenToolsAcc] = useState(true);
  const [baselinePhotoDone, setBaselinePhotoDone] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [finishingChecks, setFinishingChecks] = useState<Record<string, boolean>>({});
  const [workModeIdx, setWorkModeIdx] = useState<number | null>(null);

  // Part & Belanja interactive
  const [qualityLevel, setQualityLevel] = useState<ShoppingLevel>('aftermarket');
  const [partQtys, setPartQtys] = useState<Record<string, number>>({});

  // Follow-up AI Chats
  const [guideChat, setGuideChat] = useState<ChatMsg[]>([]);
  const [guideChatInput, setGuideChatInput] = useState('');
  const [guideChatLoading, setGuideChatLoading] = useState(false);
  const [partChat, setPartChat] = useState<ChatMsg[]>([]);
  const [partChatInput, setPartChatInput] = useState('');
  const [partChatLoading, setPartChatLoading] = useState(false);

  // MIA v3: AI di semua menu & tab + Wiring Diagram terpisah
  const [wiringZoom, setWiringZoom] = useState(false);
  const [wiringPhotoUrl, setWiringPhotoUrl] = useState('');
  const [wiringAiNote, setWiringAiNote] = useState('');
  const [wiringAiLoading, setWiringAiLoading] = useState(false);
  const [analisaAiNote, setAnalisaAiNote] = useState('');
  const [analisaAiLoading, setAnalisaAiLoading] = useState(false);
  const [measAiNotes, setMeasAiNotes] = useState<Record<number, string>>({});
  const [measAiLoadingIdx, setMeasAiLoadingIdx] = useState<number | null>(null);
  const [partAiCheck, setPartAiCheck] = useState('');
  const [partAiLoading, setPartAiLoading] = useState(false);
  const [assetAiNotes, setAssetAiNotes] = useState<Record<string, string>>({});
  const [assetAiLoadingId, setAssetAiLoadingId] = useState<string | null>(null);
  const [catalogAiNote, setCatalogAiNote] = useState('');
  const [catalogAiLoading, setCatalogAiLoading] = useState(false);
  const [historyAiNote, setHistoryAiNote] = useState('');
  const [historyAiLoading, setHistoryAiLoading] = useState(false);

  // Supabase data
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [toolbox, setToolbox] = useState<ToolboxRow[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingRow[]>([]);
  const [historyList, setHistoryList] = useState<HistoryRow[]>([]);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);

  // Menu 2: Aset
  const [assetFilter, setAssetFilter] = useState<'Semua' | Category>('Semua');
  const [assetModal, setAssetModal] = useState<AssetRow | 'new' | null>(null);
  const [kmModalAsset, setKmModalAsset] = useState<AssetRow | null>(null);
  const [kmInput, setKmInput] = useState('');
  const [maintModalAsset, setMaintModalAsset] = useState<AssetRow | null>(null);
  const [maintData, setMaintData] = useState<Record<string, MaintSchedule>>({});
  const [maintLoading, setMaintLoading] = useState(false);

  // Menu 3: Katalog
  const [catMainFilter, setCatMainFilter] = useState('Semua');
  const [catSubFilter, setCatSubFilter] = useState('Semua');
  const [catStatusFilter, setCatStatusFilter] = useState<'Semua' | 'Punya' | 'PerluBeli' | 'Belum Punya'>('Semua');
  const [catSearch, setCatSearch] = useState('');
  const [toolModalState, setToolModalState] = useState<ToolboxRow | 'new' | null>(null);
  const [catConfirmClearAll, setCatConfirmClearAll] = useState(false);
  const [catLastDefaults, setCatLastDefaults] = useState<{ mainCat: string; subCat: string; location: string; isSet: boolean }>({
    mainCat: 'Alat Kerja',
    subCat: 'Alat Tangan',
    location: '',
    isSet: false
  });

  // Menu 4: Riwayat
  const [hisCatFilter, setHisCatFilter] = useState<'Semua' | Category>('Semua');
  const [hisAssetFilter, setHisAssetFilter] = useState('Semua');
  const [hisSearch, setHisSearch] = useState('');
  const [hisModalPreset, setHisModalPreset] = useState<Partial<HistoryRow> & { meta?: HistoryMeta } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'history' | 'asset'; id: string; label: string } | null>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2500);
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const res = await fetch('/api/data', { cache: 'no-store' });
      const json = await res.json();
      setDbConnected(Boolean(json.connected));
      setAssets(Array.isArray(json.assets) ? json.assets : []);
      setToolbox(Array.isArray(json.toolbox) ? json.toolbox : []);
      setShoppingList(Array.isArray(json.shopping_list) ? json.shopping_list : []);
      setHistoryList(Array.isArray(json.service_history) ? json.service_history : []);
    } catch {
      setDbConnected(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    if (!loading) {
      setLoadingStage(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStage((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [loading]);

  const postDataAction = useCallback(async (action: string, payload: Record<string, unknown>) => {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Gagal menyimpan data.');
    return json;
  }, []);

  const uploadMediaFile = useCallback(async (file: File, folder: string) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Upload gagal.');
    return json.url as string;
  }, []);

  // Pastikan subType valid
  useEffect(() => {
    const list = Object.keys(SUBTYPE_CONFIG[category]);
    if (!SUBTYPE_CONFIG[category][subType]) {
      setSubType(list[0]);
    }
  }, [category, subType]);

  const activeSubtypeCfg = SUBTYPE_CONFIG[category][subType] || Object.values(SUBTYPE_CONFIG[category])[0];
  const activeAsset = assets.find((a) => a.id === selectedAssetId) || null;
  const showErrorInput = selectedStatuses.some(
    (s) => s.toLowerCase().includes('kode error') || s.toLowerCase().includes('check engine')
  );

  // Voice input (id-ID)
  function handleVoiceInput() {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      showToast('Browser tidak mendukung dikte suara.');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'id-ID';
      rec.interimResults = false;
      setIsListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setComplaint((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onend = () => setIsListening(false);
      rec.onerror = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
    }
  }

  async function handleComplaintPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const { base64, mime } = await fileToBase64(f);
      setImageBase64(base64);
      setImageMime(mime);
      setFileName(f.name);
      showToast('Foto siap dianalisa AI');
    } catch {
      showToast('Gagal membaca foto.');
    }
  }

  // Jalankan Analisa AI (pindah halaman instan!)
  async function handleAnalyze() {
    if (!complaint.trim() && !imageBase64 && selectedStatuses.length === 0) {
      showToast('Isi keluhan atau pilih status singkat dulu.');
      return;
    }
    setError('');
    setLoading(true);
    setLoadingStage(0);
    setResult(null);
    setSelectedAnswers({});
    setLiveRecheck(null);
    setRecheckError('');
    setCompletedSteps({});
    setFinishingChecks({});
    window.scrollTo(0, 0);

    const detailParts = [
      `Sub-jenis: ${subType}`,
      formFields.brandModel ? `Unit: ${formFields.brandModel}` : '',
      formFields.device ? `Alat: ${formFields.device}` : '',
      formFields.year ? `Tahun: ${formFields.year}` : '',
      formFields.system ? `Sistem: ${formFields.system}` : '',
      formFields.km ? `KM: ${formFields.km}` : '',
      selectedStatuses.length ? `Status singkat: ${selectedStatuses.join(', ')}` : '',
      errorCode.trim() ? `Kode error: ${errorCode.trim()}` : '',
      complaint.trim() ? `Keluhan: ${complaint.trim()}` : ''
    ].filter(Boolean);

    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          complaint: detailParts.join(' | '),
          assetId: selectedAssetId || undefined,
          imageBase64,
          imageMimeType: imageMime
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan analisa AI.');
      const parsedDiag = data.diagnosis || data.result || null;
      if (!parsedDiag) throw new Error('Respons AI kosong atau tidak lengkap. Silakan coba lagi.');
      setResult(parsedDiag);
      setModelUsed(data.modelUsed || '');
      setHistoryUsedCount(Number(data.historyUsedCount || 0));
      setDiagTab('analisa');
      setActiveNodeIdx(0);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kendala koneksi AI.');
    } finally {
      setLoading(false);
    }
  }

  // Real-time symptom recheck saat menjawab 5 pertanyaan
  const runSymptomRecheck = useCallback(
    async (answersMap: Record<number, string>) => {
      if (!result || Object.keys(answersMap).length === 0) return;
      setRecheckLoading(true);
      setRecheckError('');
      try {
        const qaList = (result.quick_checks || [])
          .map((qc, i) => (answersMap[i] ? `${qc.question}: ${answersMap[i]}` : null))
          .filter((x): x is string => Boolean(x));
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'symptom_recheck',
            category,
            complaint,
            assetId: selectedAssetId || undefined,
            checkedSymptoms: qaList,
            diagnosisSummary: result.summary?.issue_title || ''
          })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memperbarui analisa.');
        if (json.recheck) {
          setLiveRecheck(json.recheck);
        } else if (json.reply) {
          setLiveRecheck({
            action: 'Pengecekan',
            focus_cause: result.summary?.issue_title || 'Analisa Terkini',
            reason: String(json.reply),
            immediate_step: 'Lanjutkan pemeriksaan komponen sesuai hasil jawabanmu.'
          });
        }
      } catch (err) {
        setRecheckError(err instanceof Error ? err.message : 'AI belum merespon, coba ketuk Analisa Semua Jawaban.');
      } finally {
        setRecheckLoading(false);
      }
    },
    [result, category, complaint, selectedAssetId]
  );

  const askMiaQuickAI = useCallback(
    async (opts: {
      cat?: string;
      comp?: string;
      summary?: string;
      assetId?: string;
      question: string;
      imageBase64?: string | null;
      imageMimeType?: string | null;
    }) => {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: opts.cat || category,
          complaint: opts.comp || complaint,
          diagnosisSummary: opts.summary || result?.summary?.issue_title || '',
          assetId: opts.assetId || selectedAssetId || undefined,
          question: opts.question,
          imageBase64: opts.imageBase64 || null,
          imageMimeType: opts.imageMimeType || null
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal meminta respon AI.');
      return String(json.answer || json.reply || 'Silakan coba ulangi pertanyaan.');
    },
    [category, complaint, result, selectedAssetId]
  );

  async function sendFollowUpChat(scope: 'guide' | 'part', text: string) {
    if (!text.trim()) return;
    const isGuide = scope === 'guide';
    const setMsgs = isGuide ? setGuideChat : setPartChat;
    const setBusy = isGuide ? setGuideChatLoading : setPartChatLoading;
    const setInp = isGuide ? setGuideChatInput : setPartChatInput;
    const currentMsgs = isGuide ? guideChat : partChat;

    setMsgs([...currentMsgs, { role: 'user', text }]);
    setInp('');
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          complaint: `${complaint} (${scope === 'part' ? 'Fokus Part, Oli & Bahan Belanja' : 'Fokus Panduan Bongkar & Kendala'})`,
          diagnosisSummary: result?.summary?.issue_title || '',
          assetId: selectedAssetId || undefined,
          question: text,
          chatHistory: currentMsgs.slice(-6).map((m) => ({
            role: m.role === 'ai' ? 'assistant' : 'user',
            text: m.text
          }))
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal membalas.');
      setMsgs((prev) => [...prev, { role: 'ai', text: String(json.answer || json.reply || 'Coba ulangi pertanyaan.') }]);
    } catch (err) {
      setMsgs((prev) => [
        ...prev,
        { role: 'ai', text: err instanceof Error ? err.message : 'Koneksi AI sedang sibuk.' }
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function quickSaveUnitToAssets() {
    const name = formFields.brandModel || formFields.device || '';
    if (!name.trim()) return;
    const meta: AssetMeta = {
      subType,
      year: formFields.year || '',
      system: formFields.system || '',
      km: formFields.km ? Number(formFields.km) : undefined,
      status: 'Perlu Dicek',
      specsNote: ''
    };
    try {
      const res = await postDataAction('create_asset', {
        category,
        name: name.trim(),
        model_code: formFields.year || subType,
        notes: encodeAssetMeta(meta)
      });
      if (res.data) {
        setAssets((prev) => [res.data, ...prev]);
        setSelectedAssetId(res.data.id);
        showToast(`"${name}" disimpan ke menu Aset!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan unit.');
    }
  }

  async function addShoppingItem(name: string, price: number, tag: string, query?: string) {
    try {
      const res = await postDataAction('add_shopping', {
        name,
        estimated_price: price,
        tag,
        shopee_query: query || name
      });
      if (res.data) {
        setShoppingList((prev) => [res.data, ...prev]);
        showToast(`"${name}" masuk Daftar Belanja!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambahkan.');
    }
  }

  function findToolInCatalog(itemName: string): ToolboxRow | undefined {
    const q = itemName.toLowerCase();
    const first = q.split(' ')[0] || '';
    return toolbox.find((t) => {
      const m = parseToolMeta(t);
      const hay = `${t.name} ${m.spec || ''} ${m.setContents || ''}`.toLowerCase();
      return hay.includes(q) || (first.length >= 3 && hay.includes(first));
    });
  }

  // Hitung daftar part dari result AI
  const normalizedParts: PartRec[] = useMemo(() => {
    const raw = result?.recommended_parts || result?.shopping_parts || [];
    return raw.map((p) => ({
      ...p,
      qty: p.qty || 1,
      unit: p.unit || 'pcs',
      priority: p.priority || 'Disarankan'
    }));
  }, [result]);

  const levelObj = SHOPPING_LEVELS.find((l) => l.id === qualityLevel) || SHOPPING_LEVELS[1];

  function adjustedPrice(basePrice: number | undefined, lv: ShoppingLevel) {
    const b = Number(basePrice || 0);
    if (!b) return 0;
    if (lv === 'original') return Math.round(b * 1.35);
    if (lv === 'ekonomis') return Math.round(b * 0.72);
    return b;
  }

  // =========================================================================
  // RENDER HEADER + MAIN VIEWS
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F3F5F9]">
      <div className="mx-auto w-full max-w-[460px] min-h-screen bg-[#F8F9FB] shadow-xl flex flex-col relative pb-28">
        {/* TOP HEADER (Logo #1 & Wordmark #2 Resmi) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-100 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/images/logo-mia.png"
              alt="Logo MIA"
              className="w-10 h-10 rounded-2xl object-contain bg-white border border-gray-100 shadow-sm shrink-0 p-1"
            />
            <img
              src="/images/wordmark-mia.png"
              alt="MIA My Intelligent Assistant"
              className="h-8 w-auto object-contain shrink-0"
            />
          </div>
          <span
            className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
              dbConnected
                ? 'bg-[#16A34A]/15 text-[#15803D] border-[#16A34A]/35'
                : dbConnected === false
                  ? 'bg-[#DC2626]/14 text-[#B91C1C] border-[#DC2626]/35'
                  : 'bg-[#EAB308]/20 text-[#92400E] border-[#CA8A04]/40'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                dbConnected ? 'bg-[#16A34A]' : dbConnected === false ? 'bg-[#DC2626]' : 'bg-[#CA8A04]'
              }`}
            />
            {dbConnected ? 'Online' : dbConnected === false ? 'Offline' : 'Memuat...'}
          </span>
        </header>

        {/* TOAST */}
        {toast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-full bg-[#0F172A] text-white text-[12px] font-bold shadow-xl text-center">
            {toast}
          </div>
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 px-4 pt-4 space-y-4">
          {/* ==================== MENU 1: BERANDA ==================== */}
          {mainTab === 'beranda' && (
            <>
              {/* HALAMAN PROSES LOADING */}
              {loading && (
                <div className="rounded-3xl mia-card p-6 text-center space-y-4 mt-2">
                  <div className="w-14 h-14 mx-auto rounded-full bg-orange-50 border-2 border-brand-200 flex items-center justify-center text-brand-600">
                    <Loader2 className="w-7 h-7 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                      Sedang Menganalisa
                    </p>
                    <h2 className="text-[16px] font-extrabold text-ink-900">
                      {LOADING_STEPS[loadingStage]}
                    </h2>
                    <p className="text-[12px] text-ink-500">
                      {category} · {subType}
                    </p>
                  </div>
                  <div className="w-full h-2 rounded-full bg-orange-100 overflow-hidden">
                    <div
                      className="h-full rounded-full mia-btn-primary transition-all duration-300"
                      style={{ width: `${(loadingStage + 1) * 33}%` }}
                    />
                  </div>
                </div>
              )}

              {/* HALAMAN FORM INPUT AWAL */}
              {!loading && !result && (
                <>
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                      Asisten Teknis Pribadi
                    </p>
                    <h1 className="text-[20px] font-extrabold tracking-tight text-ink-900">
                      Siap bantu cek & perbaiki
                    </h1>
                  </div>

                  {/* 2 Kategori Utama */}
                  <div className="grid grid-cols-2 gap-2">
                    {(['Kendaraan', 'Elektronik'] as Category[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          setSubType(Object.keys(SUBTYPE_CONFIG[cat])[0]);
                          setSelectedAssetId('');
                          setFormFields({});
                          setSelectedStatuses([]);
                        }}
                        className={`min-h-[42px] rounded-2xl text-[13px] font-extrabold border transition ${
                          category === cat
                            ? 'mia-btn-primary text-white border-transparent'
                            : 'bg-white text-ink-700 border-gray-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {error && (
                    <div className="rounded-2xl bg-[#DC2626]/14 border border-[#DC2626]/35 px-3.5 py-2.5 text-[12px] font-semibold text-[#B91C1C]">
                      {error}
                    </div>
                  )}

                  {/* Kartu Identifikasi Dinamis */}
                  <div className="rounded-3xl mia-card p-4 space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-ink-600 block">
                        Unit Tersimpan (opsional)
                      </label>
                      <select
                        value={selectedAssetId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedAssetId(id);
                          const a = assets.find((x) => x.id === id);
                          if (a) {
                            const m = parseAssetMeta(a);
                            if (m.subType && SUBTYPE_CONFIG[category][m.subType]) {
                              setSubType(m.subType);
                            }
                            setFormFields({
                              brandModel: a.name,
                              device: a.name,
                              year: m.year || '',
                              system: m.system || '',
                              km: m.km ? String(m.km) : ''
                            });
                            showToast(`Unit aktif: ${a.name}`);
                          }
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 text-[12px] font-semibold text-ink-900 outline-none focus:border-brand-400"
                      >
                        <option value="">Isi manual unit baru</option>
                        {assets
                          .filter((a) => a.category === category)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.model_code})
                            </option>
                          ))}
                      </select>

                      {activeAsset && (() => {
                        const meta = parseAssetMeta(activeAsset);
                        const uh = historyList.filter((h) => h.asset_id === activeAsset.id);
                        return (
                          <div className="rounded-2xl bg-orange-50/70 border border-brand-200 px-3 py-2 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
                                Unit Aktif · {meta.subType || activeAsset.category}
                              </p>
                              <p className="text-[12px] font-extrabold text-ink-900 truncate">
                                {activeAsset.name}{' '}
                                <span className="font-semibold text-ink-500">({activeAsset.model_code})</span>
                              </p>
                              <p className="text-[11px] text-ink-600">
                                {uh.length > 0
                                  ? `${uh.length} riwayat tersimpan · terakhir ${uh[0].service_date}`
                                  : 'Belum ada riwayat servis'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedAssetId('')}
                              className="w-7 h-7 rounded-full bg-white text-ink-600 flex items-center justify-center shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Sub-jenis */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-ink-600 block">
                        {category === 'Kendaraan' ? 'Jenis Kendaraan' : 'Kelompok Elektronik'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.keys(SUBTYPE_CONFIG[category]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setSubType(st);
                              setSelectedStatuses([]);
                              setFormFields({});
                            }}
                            className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                              subType === st
                                ? 'bg-brand-50 border-brand-400 text-brand-700'
                                : 'bg-[#FAFAFC] border-gray-200 text-ink-700'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Isian Teknis Dinamis */}
                    <div className="grid grid-cols-2 gap-2.5">
                      {activeSubtypeCfg.fields.map((f) =>
                        f.options ? (
                          <div key={f.key} className="space-y-1 col-span-2">
                            <label className="text-[11px] font-bold text-ink-600 block">{f.label}</label>
                            <div className="flex flex-wrap gap-1.5">
                              {f.options.map((op) => (
                                <button
                                  key={op}
                                  type="button"
                                  onClick={() => setFormFields((prev) => ({ ...prev, [f.key]: op }))}
                                  className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                                    formFields[f.key] === op
                                      ? 'mia-btn-primary text-white border-transparent'
                                      : 'bg-white border-gray-200 text-ink-700'
                                  }`}
                                >
                                  {op}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div
                            key={f.key}
                            className={`space-y-1 ${
                              f.key === 'brandModel' || f.key === 'device' ? 'col-span-2' : 'col-span-1'
                            }`}
                          >
                            <label className="text-[11px] font-bold text-ink-600 block">{f.label}</label>
                            <input
                              type={f.type || 'text'}
                              value={formFields[f.key] || ''}
                              onChange={(e) => setFormFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                              placeholder={f.placeholder || ''}
                              className="w-full min-h-[38px] rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 text-[12px] text-ink-900 outline-none focus:border-brand-400"
                            />
                          </div>
                        )
                      )}
                    </div>

                    {/* Status Singkat */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-ink-600 block">
                        Status Singkat (pilih yang terasa)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSubtypeCfg.statuses.map((st) => {
                          const on = selectedStatuses.includes(st);
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setSelectedStatuses((prev) =>
                                  prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                                )
                              }
                              className={`min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                                on
                                  ? 'mia-btn-primary text-white border-transparent'
                                  : 'bg-white text-ink-700 border-gray-200'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                      {showErrorInput && (
                        <input
                          type="text"
                          value={errorCode}
                          onChange={(e) => setErrorCode(e.target.value)}
                          placeholder="Tulis kode error yang muncul (opsional)"
                          className="w-full min-h-[38px] rounded-xl border border-brand-300 bg-orange-50/50 px-3 text-[12px] text-ink-900 outline-none"
                        />
                      )}
                    </div>

                    {/* Detail Keluhan */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-ink-600 block">Detail Keluhan</label>
                      <textarea
                        value={complaint}
                        onChange={(e) => setComplaint(e.target.value)}
                        rows={2}
                        placeholder="Ceritakan gejala yang muncul..."
                        className="w-full rounded-2xl border border-gray-200 bg-[#FAFAFC] p-3 text-[13px] text-ink-900 outline-none focus:border-brand-400"
                      />
                    </div>

                    {imageBase64 && (
                      <div className="flex items-center gap-2.5 rounded-2xl bg-orange-50 border border-brand-200 p-2">
                        <img
                          src={`data:${imageMime || 'image/jpeg'};base64,${imageBase64}`}
                          alt="Preview foto"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-bold text-ink-900 truncate">{fileName}</p>
                          <p className="text-[10px] font-semibold text-brand-700">Foto siap dianalisa AI</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setImageBase64(null);
                            setImageMime(null);
                            setFileName('');
                          }}
                          className="w-7 h-7 rounded-full bg-white text-ink-600 flex items-center justify-center shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Baris Aksi (pas di dalam kartu HP, tanpa terpotong) */}
                    <div className="flex items-center gap-2">
                      <label className="min-w-0 flex-1 min-h-[42px] cursor-pointer rounded-2xl border border-gray-200 bg-white px-2 text-[12px] font-bold text-ink-700 flex items-center justify-center gap-1.5">
                        <Camera className="w-4 h-4 text-brand-600 shrink-0" />
                        <span className="truncate">Foto</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleComplaintPhotoChange}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleVoiceInput}
                        title="Dikte suara"
                        className={`w-[42px] min-h-[42px] shrink-0 rounded-2xl border flex items-center justify-center ${
                          isListening
                            ? 'bg-[#DC2626]/14 border-[#DC2626]/35 text-[#B91C1C]'
                            : 'bg-white border-gray-200 text-brand-600'
                        }`}
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={handleAnalyze}
                        className="min-w-0 flex-[1.2] min-h-[42px] rounded-2xl mia-btn-primary text-white px-3 text-[12px] font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span className="truncate">Analisa AI</span>
                      </button>
                    </div>

                    {!activeAsset && (formFields.brandModel || formFields.device) && (
                      <button
                        type="button"
                        onClick={quickSaveUnitToAssets}
                        className="w-full min-h-[36px] rounded-xl bg-orange-50 border border-brand-200 text-brand-700 text-[11px] font-extrabold"
                      >
                        + Simpan unit &ldquo;{formFields.brandModel || formFields.device}&rdquo; ke menu Aset
                      </button>
                    )}

                    <div className="space-y-1.5 pt-0.5">
                      <p className="text-[10px] font-bold text-ink-500">Contoh cepat {subType}:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSubtypeCfg.examples.map((ex) => (
                          <button
                            key={ex}
                            type="button"
                            onClick={() => setComplaint(ex)}
                            className="text-[10px] font-semibold px-2.5 py-1.5 rounded-full bg-[#FAFAFC] border border-gray-200 text-ink-700 text-left"
                          >
                            {ex}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* HALAMAN HASIL BARU (FORM DISEMBUNYIKAN!) */}
              {!loading && result && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResult(null);
                        window.scrollTo(0, 0);
                      }}
                      className="min-h-[36px] px-3 rounded-full bg-white border border-gray-200 text-[12px] font-extrabold text-ink-700 inline-flex items-center gap-1 shadow-sm"
                    >
                      <span>←</span>
                      <span>Ubah Data</span>
                    </button>
                    <span className="text-[11px] font-bold text-ink-500 truncate">
                      {category} · {subType}
                    </span>
                  </div>

                  {/* 3 Sub-tab 1 baris rapi */}
                  <div className="grid grid-cols-3 gap-1 bg-white border border-gray-200 rounded-2xl p-1">
                    {[
                      { id: 'analisa' as DiagTab, label: '1. Analisa' },
                      { id: 'panduan' as DiagTab, label: '2. Panduan' },
                      { id: 'part' as DiagTab, label: '3. Belanja' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setDiagTab(t.id);
                          window.scrollTo(0, 0);
                        }}
                        className={`min-h-[38px] rounded-xl text-[11px] font-extrabold transition px-1 whitespace-nowrap ${
                          diagTab === t.id ? 'mia-btn-primary text-white' : 'text-ink-600'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* ---------- SUB-TAB 1: ANALISA ---------- */}
                  {diagTab === 'analisa' && (() => {
                    const checks = (result.quick_checks || []).slice(0, 5);
                    const answeredCount = Object.keys(selectedAnswers).length;
                    const baseConf = Number(result.summary?.base_confidence ?? 30);
                    const conf = Math.min(92, baseConf + answeredCount * 11);
                    const conclAction = liveRecheck?.action || result.likely_causes?.[0]?.action_type || 'Pengecekan';
                    const conclFocus = liveRecheck?.focus_cause || result.summary?.issue_title || 'Hasil Analisa';
                    const conclReason = liveRecheck?.reason || result.summary?.decision_reason || result.summary?.detailed_answer || '';
                    const conclStep = liveRecheck?.immediate_step || 'Lakukan pemeriksaan fisik sesuai panduan.';

                    return (
                      <div className="space-y-4">
                        {(result.safety_warnings?.length ?? 0) > 0 && (
                          <div className="rounded-3xl bg-[#DC2626]/10 border border-[#DC2626]/30 p-4 space-y-2">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#B91C1C] inline-flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Peringatan Keselamatan
                            </p>
                            <ul className="space-y-1 text-[12px] text-[#7F1D1D] leading-[1.55] list-disc pl-4">
                              {result.safety_warnings!.map((w, i) => (
                                <li key={i}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="rounded-3xl mia-card p-5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Ringkasan Diagnosis
                              </p>
                              <h2 className="text-[15px] font-extrabold text-ink-900 leading-snug mt-0.5">
                                {result.summary?.issue_title || 'Analisa Awal MIA'}
                              </h2>
                            </div>
                            <span
                              className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full ${statusBadgeCls(
                                verifLabel(result.summary?.verification_status)
                              )}`}
                            >
                              {verifLabel(result.summary?.verification_status)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 bg-[#FAFAFC] border border-gray-100 rounded-2xl px-3 py-2">
                            <p className="text-[11px] font-semibold text-ink-600 truncate">
                              {subType}
                              {formFields.system ? ` · ${formFields.system}` : ''}
                              {selectedStatuses[0] ? ` · ${selectedStatuses[0]}` : ''}
                              {historyUsedCount > 0 ? ` · +${historyUsedCount} riwayat` : ''}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setResult(null);
                                window.scrollTo(0, 0);
                              }}
                              className="text-[10px] font-extrabold text-brand-700 shrink-0"
                            >
                              Ubah
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-ink-600">Keyakinan Awal AI</span>
                              <span className="text-brand-700">{conf}%</span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden">
                              <div
                                className="h-full rounded-full mia-btn-primary transition-all"
                                style={{ width: `${conf}%` }}
                              />
                            </div>
                          </div>

                          <p className="text-[13px] text-ink-700 leading-[1.6]">
                            {result.summary?.detailed_answer || result.summary?.decision_reason}
                          </p>
                        </div>

                        {/* 5 Pertanyaan Interaktif */}
                        {checks.length > 0 && (
                          <div className="rounded-3xl mia-card p-5 space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                  Pemeriksaan Interaktif
                                </p>
                                <h3 className="text-[14px] font-extrabold text-ink-900">
                                  Jawab {checks.length} Pertanyaan Spesifik
                                </h3>
                              </div>
                              <span className="shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 border border-brand-200">
                                {answeredCount}/{checks.length} dijawab
                              </span>
                            </div>

                            <div className="space-y-3">
                              {checks.map((qc, idx) => (
                                <div key={idx} className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-[12px] font-extrabold text-ink-900 leading-snug">
                                      {idx + 1}. {qc.question}
                                    </p>
                                    <span className="text-[10px] font-bold text-brand-600 shrink-0">+11%</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(qc.options && qc.options.length > 0
                                      ? qc.options
                                      : ['Ya', 'Tidak', 'Belum tahu']
                                    ).map((opt) => {
                                      const picked = selectedAnswers[idx] === opt;
                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() => {
                                            const next = { ...selectedAnswers, [idx]: opt };
                                            setSelectedAnswers(next);
                                            runSymptomRecheck(next);
                                          }}
                                          className={`min-h-[36px] px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                                            picked
                                              ? 'mia-btn-primary text-white border-transparent'
                                              : 'bg-white text-ink-700 border-gray-200'
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {recheckError && (
                              <p className="text-[11px] font-semibold text-[#B91C1C] bg-[#DC2626]/14 border border-[#DC2626]/35 rounded-xl px-3 py-2">
                                {recheckError}
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() => runSymptomRecheck(selectedAnswers)}
                              disabled={recheckLoading || answeredCount === 0}
                              className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold disabled:opacity-60"
                            >
                              {recheckLoading ? 'Memperbarui Analisa...' : `Analisa Semua Jawaban (${answeredCount}/${checks.length})`}
                            </button>
                          </div>
                        )}

                        {/* Kesimpulan Terkini AI (4 label pasti) */}
                        <div className="rounded-3xl mia-card p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Kesimpulan Terkini AI
                              </p>
                              <h3 className="text-[14px] font-extrabold text-ink-900">{conclFocus}</h3>
                            </div>
                            <span
                              className={`shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-full ${statusBadgeCls(
                                conclAction
                              )}`}
                            >
                              {conclAction}
                            </span>
                          </div>
                          <p className="text-[13px] text-ink-700 leading-[1.6]">{conclReason}</p>
                          <div className="rounded-2xl bg-orange-50/70 border border-brand-200 px-3 py-2.5 text-[12px] text-ink-800">
                            <span className="font-extrabold text-brand-700">Langkah segera:</span> {conclStep}
                          </div>
                        </div>

                        <div className="rounded-3xl bg-orange-50/60 border border-brand-200 p-4 space-y-2.5">
                          <button
                            type="button"
                            disabled={analisaAiLoading}
                            onClick={async () => {
                              setAnalisaAiLoading(true);
                              try {
                                const ans = await askMiaQuickAI({
                                  question: `Jelaskan secara ringkas dan praktis alasan kesimpulan "${conclAction}" untuk keluhan ini serta hal paling penting yang wajib dicek pertama kali.`
                                });
                                setAnalisaAiNote(ans);
                              } catch (err) {
                                setAnalisaAiNote(err instanceof Error ? err.message : 'Gagal meminta respon AI.');
                              } finally {
                                setAnalisaAiLoading(false);
                              }
                            }}
                            className="w-full min-h-[38px] rounded-xl mia-btn-primary text-white text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {analisaAiLoading ? 'AI sedang menganalisa...' : 'Tanya AI tentang hasil analisa ini'}
                          </button>
                          {analisaAiNote && (
                            <p className="text-[12px] text-ink-800 bg-white rounded-2xl border border-brand-100 p-3 leading-[1.55]">
                              {analisaAiNote}
                            </p>
                          )}
                          <p className="text-[11px] text-ink-500 font-semibold">
                            Bagian <span className="text-brand-700 font-bold">Standar vs Pengukuran</span> kini ada di <span className="font-bold">2. Panduan</span> tepat di bawah diagram & jalur kabel.
                          </p>
                        </div>

                        <div className="rounded-3xl mia-card p-5 space-y-3">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                            Referensi Teknis
                          </p>
                          <p className="text-[12px] text-ink-700 leading-[1.6]">
                            {result.references?.summary ||
                              'Cocokkan kembali nilai pengukuran dengan buku panduan resmi unit sebelum memutuskan penggantian.'}
                          </p>
                          {modelUsed && (
                            <p className="text-[10px] font-semibold text-ink-500">Model aktif: {modelUsed}</p>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setHisModalPreset({
                                  asset_id: selectedAssetId || assets[0]?.id || '',
                                  action_taken: result.summary?.issue_title || complaint,
                                  total_cost: 0,
                                  meta: { workerType: 'Dikerjakan Sendiri', statusResult: 'Tuntas' }
                                })
                              }
                              className="min-h-[40px] rounded-xl border border-brand-200 bg-orange-50 text-brand-700 text-[12px] font-extrabold"
                            >
                              Simpan Riwayat
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResult(null);
                                setComplaint('');
                                setSelectedAnswers({});
                                window.scrollTo(0, 0);
                              }}
                              className="min-h-[40px] rounded-xl border border-gray-200 bg-white text-ink-700 text-[12px] font-bold"
                            >
                              Kasus Baru
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDiagTab('panduan');
                            window.scrollTo(0, 0);
                          }}
                          className="w-full min-h-[46px] rounded-2xl mia-btn-primary text-white text-[13px] font-extrabold"
                        >
                          Lanjut ke 2. Panduan Perbaikan →
                        </button>
                      </div>
                    );
                  })()}

                  {/* ---------- SUB-TAB 2: PANDUAN ---------- */}
                  {diagTab === 'panduan' && (() => {
                    const nodes = result.diagram?.nodes || [];
                    const activeNode = nodes[activeNodeIdx] || nodes[0];
                    const steps = result.work_steps || [];
                    const doneSteps = Object.values(completedSteps).filter(Boolean).length;
                    const toolGroups = [
                      { group: 'Alat Bongkar / Kerja', items: result.tools_needed?.disassembly || [] },
                      { group: 'Alat Ukur', items: result.tools_needed?.measuring || [] }
                    ].filter((g) => g.items.length > 0);
                    const allTools = toolGroups.flatMap((g) => g.items);
                    const ownedCount = allTools.filter((t) => findToolInCatalog(t)?.owned).length;
                    const videoQuery =
                      result.video_search_query ||
                      `cara perbaiki ${result.summary?.issue_title || complaint}`;
                    const finishGroups = [
                      {
                        stage: '1. Pra-Uji (Sebelum Dinyalakan)',
                        items: [
                          'Semua baut, mur, & soket sudah kencang sesuai posisi',
                          'Tidak ada alat atau baut tersisa di area kerja'
                        ]
                      },
                      {
                        stage: '2. Uji Coba Bertahap',
                        items:
                          result.post_repair_checks && result.post_repair_checks.length > 0
                            ? result.post_repair_checks
                            : ['Jalankan tes fungsi normal & pantau bunyi, getaran, serta suhu']
                      },
                      {
                        stage: '3. Finishing & Dokumentasi',
                        items: ['Bersihkan area kerja & simpan hasil ke menu Riwayat']
                      }
                    ];
                    const allFinishKeys = finishGroups.flatMap((g, gi) => g.items.map((_, ii) => `${gi}-${ii}`));
                    const doneFinish = allFinishKeys.filter((k) => finishingChecks[k]).length;

                    return (
                      <div className="space-y-4">
                        <div className="rounded-3xl bg-orange-50 border border-brand-200 p-4 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-brand-700 border border-brand-200">
                              <Clock className="w-3.5 h-3.5" />
                              {result.summary?.estimated_time || '±30–45 menit'}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-white text-ink-800 border border-gray-200">
                              Tingkat: {result.summary?.difficulty || 'Menengah'}
                            </span>
                          </div>
                          <p className="text-[12px] text-ink-700 leading-[1.55]">
                            <span className="font-extrabold text-[#B91C1C]">Kapan harus stop:</span>{' '}
                            Hentikan & serahkan ke teknisi ahli jika muncul kerusakan parah, baut slek, bau gosong gulungan, atau risiko keselamatan.
                          </p>
                        </div>

                        {/* Diagram Exploded View Berpanah & Interaktif */}
                        <div className="rounded-3xl mia-card p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Diagram Exploded View Berpanah
                              </p>
                              <h3 className="text-[14px] font-extrabold text-ink-900">
                                {result.diagram?.title || result.summary?.issue_title || 'Skema Komponen'}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDiagramZoom((z) => !z)}
                              className="shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-gray-100 text-ink-700"
                            >
                              {diagramZoom ? 'Normal' : 'Perbesar'}
                            </button>
                          </div>

                          {nodes.length > 0 ? (
                            <>
                              <div className="overflow-x-auto no-scrollbar rounded-2xl bg-[#F8FAFC] border border-gray-200 p-2">
                                <svg
                                  viewBox={`0 0 ${Math.max(360, nodes.length * 76)} 185`}
                                  className={`${diagramZoom ? 'w-[540px]' : 'w-full'} h-auto block`}
                                >
                                  <defs>
                                    <marker
                                      id="arrowMia"
                                      viewBox="0 0 10 10"
                                      refX="7"
                                      refY="5"
                                      markerWidth="6"
                                      markerHeight="6"
                                      orient="auto-start-reverse"
                                    >
                                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C" />
                                    </marker>
                                  </defs>
                                  <line
                                    x1="36"
                                    y1="96"
                                    x2={Math.max(324, nodes.length * 76 - 36)}
                                    y2="96"
                                    stroke="#CBD5E1"
                                    strokeWidth="2"
                                    strokeDasharray="5 5"
                                  />
                                  {nodes.map((n, idx) => {
                                    const x = 52 + idx * Math.min(72, Math.floor((Math.max(360, nodes.length * 76) - 104) / Math.max(1, nodes.length - 1)));
                                    const top = idx % 2 === 0;
                                    const y = top ? 78 : 114;
                                    const isAct = idx === activeNodeIdx;
                                    return (
                                      <g
                                        key={idx}
                                        onClick={() => setActiveNodeIdx(idx)}
                                        className="cursor-pointer"
                                      >
                                        <line
                                          x1={x}
                                          y1={top ? 42 : 150}
                                          x2={x}
                                          y2={top ? 64 : 128}
                                          stroke={isAct ? '#EA580C' : '#64748B'}
                                          strokeWidth={isAct ? '2.2' : '1.4'}
                                          markerEnd="url(#arrowMia)"
                                        />
                                        <circle
                                          cx={x}
                                          cy={y}
                                          r={isAct ? 13 : 11}
                                          fill={n.fragile ? '#DC2626' : isAct ? '#EA580C' : '#0F172A'}
                                          stroke="#FFFFFF"
                                          strokeWidth="2"
                                        />
                                        <text
                                          x={x}
                                          y={y + 4}
                                          textAnchor="middle"
                                          fill="#FFFFFF"
                                          fontSize="10"
                                          fontWeight="800"
                                        >
                                          {idx + 1}
                                        </text>
                                        <text
                                          x={x}
                                          y={top ? 26 : 169}
                                          textAnchor="middle"
                                          fill={isAct ? '#C2410C' : '#334155'}
                                          fontSize="8.5"
                                          fontWeight="800"
                                        >
                                          {(n.label || '').split(' ').slice(0, 2).join(' ')}
                                        </text>
                                      </g>
                                    );
                                  })}
                                </svg>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-ink-500">
                                <span>
                                  ● Normal · <span className="text-[#B91C1C]">● Merah: Titik Rawan</span>
                                </span>
                                <a
                                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                                    result.diagram_search_query ||
                                      `exploded view diagram ${result.summary?.issue_title || complaint}`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-brand-700 inline-flex items-center gap-0.5 underline"
                                >
                                  Skema Asli <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              {activeNode && (
                                <div className="rounded-2xl bg-orange-50/70 border border-brand-200 p-3 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-[12px] font-extrabold text-ink-900">
                                      #{activeNodeIdx + 1} {activeNode.label}
                                    </p>
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${statusBadgeCls(
                                        activeNode.action_type || 'Pengecekan'
                                      )}`}
                                    >
                                      {activeNode.action_type || 'Pengecekan'}
                                    </span>
                                  </div>
                                  {activeNode.sublabel && (
                                    <p className="text-[11px] font-semibold text-ink-500">
                                      Posisi: {activeNode.sublabel}
                                    </p>
                                  )}
                                  {activeNode.check_point && (
                                    <p className="text-[12px] text-ink-800 leading-[1.5]">
                                      {activeNode.check_point}
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="text-[12px] text-ink-500">
                              Skema komponen akan terisi otomatis sesuai kasus.
                            </p>
                          )}
                        </div>

                        {/* KARTU B (TERPISAH): WIRING DIAGRAM & PETA WARNA KABEL */}
                        {(() => {
                          const defaultWiring =
                            category === 'Elektronik'
                              ? {
                                  title: 'Skema Jalur Kelistrikan (Acuan Umum)',
                                  subtitle: `${subType} • Cocokkan dengan stiker diagram bodi`,
                                  nodes: [
                                    { label: 'AC 220V', sub: 'Timer' },
                                    { label: 'Kapasitor', sub: 'Start/Run' },
                                    { label: 'Fuse', sub: 'Thermal' },
                                    { label: 'Motor', sub: 'Utama' }
                                  ],
                                  wires: [
                                    { color_hex: '#DC2626', name: 'Merah / Cokelat', path: 'Steker → Timer → Motor', fn: 'Arus utama (Fasa / L)', probe: 'Probe (+) ke kaki Timer, (−) ke Netral' },
                                    { color_hex: '#2563EB', name: 'Biru', path: 'Steker → Fuse → Motor (Common)', fn: 'Arus balik (Netral / N)', probe: 'Cek kontinuitas Ohm (harus nyambung)' },
                                    { color_hex: '#F97316', name: 'Oranye / Kuning', path: 'Timer → Kapasitor → Kumparan Bantu', fn: 'Penggerak awal putaran', probe: 'Ukur kapasitansi (µF) setelah dilepas' },
                                    { color_hex: '#16A34A', name: 'Kuning-Hijau', path: 'Steker → Rangka Logam', fn: 'Pembumian (Grounding)', probe: 'Pastikan terhubung ke bodi, bukan fasa' }
                                  ]
                                }
                              : {
                                  title: 'Skema Jalur Kelistrikan & Pengapian (Acuan Umum)',
                                  subtitle: `${subType} • Cocokkan warna kabel dengan buku servis`,
                                  nodes: [
                                    { label: 'Aki 12V', sub: 'DC' },
                                    { label: 'Sekring', sub: 'Kontak' },
                                    { label: 'Relay', sub: 'ECU / Kiprok' },
                                    { label: 'Beban', sub: 'Starter/Koil' }
                                  ],
                                  wires: [
                                    { color_hex: '#DC2626', name: 'Merah / Merah-Putih', path: 'Aki (+) → Sekring Utama → Kontak', fn: 'Arus utama 12V DC', probe: 'Probe (+) ke terminal, (−) ke massa aki' },
                                    { color_hex: '#16A34A', name: 'Hijau / Hitam-Garis', path: 'Aki (−) → Rangka & Mesin', fn: 'Massa / Ground (−)', probe: 'Cek hambatan ke rangka (~0 Ω)' },
                                    { color_hex: '#2563EB', name: 'Biru-Kuning / Kuning', path: 'Spul/Sensor → ECU → Koil/Starter', fn: 'Sinyal pulsa & pemicu', probe: 'Ukur tegangan saat starter ditekan' },
                                    { color_hex: '#F97316', name: 'Oranye / Hitam', path: 'Kunci Kontak (ON) → Relay → Beban', fn: 'Arus 12V setelah kontak ON', probe: 'Harus terbaca ~12,4–12,8 V saat ON' }
                                  ]
                                };
                          const wd = {
                            title: result.wiring_diagram?.title || defaultWiring.title,
                            subtitle: result.wiring_diagram?.subtitle || defaultWiring.subtitle,
                            nodes: (result.wiring_diagram?.nodes?.length || 0) >= 3 ? result.wiring_diagram!.nodes!.slice(0, 4) : defaultWiring.nodes,
                            wires: (result.wiring_diagram?.wires?.length || 0) > 0 ? result.wiring_diagram!.wires! : defaultWiring.wires
                          };
                          const nodePos = [
                            { x: 56, y: 88, fill: '#FEF3C7', stroke: '#D97706' },
                            { x: 180, y: 48, fill: '#FFEDD5', stroke: '#EA580C' },
                            { x: 180, y: 132, fill: '#FEE2E2', stroke: '#DC2626' },
                            { x: 304, y: 88, fill: '#DBEAFE', stroke: '#2563EB' }
                          ];
                          return (
                            <div className="rounded-3xl mia-card p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                    Wiring Diagram (Rangkaian Kelistrikan)
                                  </p>
                                  <h3 className="text-[14px] font-extrabold text-ink-900">{wd.title}</h3>
                                  <p className="text-[11px] font-semibold text-ink-500">{wd.subtitle}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setWiringZoom((z) => !z)}
                                  className="shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-gray-100 text-ink-700"
                                >
                                  {wiringZoom ? 'Normal' : 'Perbesar'}
                                </button>
                              </div>

                              <div className="overflow-x-auto no-scrollbar rounded-2xl bg-[#F8FAFC] border border-gray-200 p-2">
                                <svg
                                  viewBox="0 0 360 180"
                                  className={`${wiringZoom ? 'w-[540px]' : 'w-full'} h-auto block`}
                                  role="img"
                                  aria-label="Wiring Diagram"
                                >
                                  <defs>
                                    <marker id="arrowWireV3" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                                    </marker>
                                  </defs>
                                  <path d="M 92 84 L 144 52" fill="none" stroke="#DC2626" strokeWidth="3" markerEnd="url(#arrowWireV3)" />
                                  <path d="M 216 52 L 268 82" fill="none" stroke="#F97316" strokeWidth="3" markerEnd="url(#arrowWireV3)" />
                                  <path d="M 92 94 L 144 128" fill="none" stroke="#2563EB" strokeWidth="3" markerEnd="url(#arrowWireV3)" />
                                  <path d="M 216 128 L 268 96" fill="none" stroke="#16A34A" strokeWidth="2.5" strokeDasharray="5 4" />
                                  {wd.nodes.map((n, i) => {
                                    const pos = nodePos[i] || nodePos[0];
                                    return (
                                      <g key={i}>
                                        <rect x={pos.x - 38} y={pos.y - 24} width="76" height="48" rx="12" fill={pos.fill} stroke={pos.stroke} strokeWidth="2" />
                                        <text x={pos.x} y={pos.y - 2} textAnchor="middle" fill="#16181D" fontSize="9.5" fontWeight="800">{n.label || '-'}</text>
                                        <text x={pos.x} y={pos.y + 12} textAnchor="middle" fill="#475569" fontSize="8" fontWeight="700">{n.sub || ''}</text>
                                      </g>
                                    );
                                  })}
                                </svg>
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-extrabold text-ink-900">Peta Warna & Jalur Kabel</p>
                                  <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#EAB308]/18 text-[#92400E] border border-[#CA8A04]/35">
                                    Acuan Umum
                                  </span>
                                </div>
                                {wd.wires.map((w, wi) => (
                                  <div key={wi} className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-2.5 flex items-start gap-2.5">
                                    <span
                                      className="mt-1 w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-sm"
                                      style={{ backgroundColor: w.color_hex || '#64748B' }}
                                    />
                                    <div className="min-w-0 flex-1 text-[11px] leading-[1.45]">
                                      <p className="font-extrabold text-ink-900">
                                        {w.name} <span className="font-semibold text-ink-500">• {w.fn}</span>
                                      </p>
                                      <p className="text-ink-700">
                                        <span className="font-bold">Jalur:</span> {w.path}
                                      </p>
                                      <p className="text-brand-700 font-semibold">Titik ukur: {w.probe}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <label className="cursor-pointer min-h-[40px] rounded-xl mia-btn-primary text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5">
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>{wiringAiLoading ? 'Membaca...' : 'Foto Stiker Wiring'}</span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (!f) return;
                                      const reader = new FileReader();
                                      reader.onload = async () => {
                                        const dataUrl = String(reader.result || '');
                                        setWiringPhotoUrl(dataUrl);
                                        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
                                        setWiringAiLoading(true);
                                        try {
                                          const ans = await askMiaQuickAI({
                                            question: 'Baca foto stiker wiring diagram ini. Jelaskan jalur kabel utamanya, warna kabel, fungsi masing-masing jalur, dan di titik mana saya harus melakukan pengukuran multimeter dengan aman.',
                                            imageBase64: b64,
                                            imageMimeType: f.type || 'image/jpeg'
                                          });
                                          setWiringAiNote(ans);
                                        } catch (err) {
                                          setWiringAiNote(err instanceof Error ? err.message : 'Gagal membaca foto wiring.');
                                        } finally {
                                          setWiringAiLoading(false);
                                        }
                                      };
                                      reader.readAsDataURL(f);
                                    }}
                                  />
                                </label>
                                <a
                                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`wiring diagram ${formFields.brandModel || subType}`)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="min-h-[40px] rounded-xl border border-brand-200 bg-orange-50 text-brand-700 text-[11px] font-extrabold flex items-center justify-center gap-1"
                                >
                                  Cari Wiring Asli <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>

                              {(wiringPhotoUrl || wiringAiNote) && (
                                <div className="rounded-2xl bg-orange-50/70 border border-brand-200 p-3 flex items-start gap-2.5">
                                  {wiringPhotoUrl && (
                                    <img src={wiringPhotoUrl} alt="Foto stiker wiring" className="w-12 h-12 rounded-xl object-cover border border-white shrink-0" />
                                  )}
                                  <div className="min-w-0 flex-1 text-[11.5px] text-ink-800 leading-[1.5]">
                                    <p className="font-extrabold text-brand-700">
                                      {wiringAiLoading ? 'AI sedang membaca stiker wiring...' : 'Hasil Baca AI:'}
                                    </p>
                                    {wiringAiNote && <p>{wiringAiNote}</p>}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Nilai Standar vs Hasil Ukur */}
                        {(result.spec_parameters?.length ?? 0) > 0 && (
                          <div className="rounded-3xl mia-card p-5 space-y-3">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Hasil Pemeriksaan
                              </p>
                              <h3 className="text-[14px] font-extrabold text-ink-900">
                                Nilai Standar vs Hasil Ukur
                              </h3>
                            </div>
                            {result.spec_parameters!.map((sp, idx) => {
                              const hasNom = typeof sp.nominal === 'number' && typeof sp.tolerance === 'number';
                              const min = hasNom ? sp.nominal! - sp.tolerance! : sp.min_ok;
                              const max = hasNom ? sp.nominal! + sp.tolerance! : sp.max_ok;
                              const raw = measurements[idx] ?? '';
                              const num = raw !== '' ? Number(raw) : NaN;
                              let stLabel = 'Belum diukur';
                              let note = '';
                              if (!Number.isNaN(num) && typeof min === 'number' && typeof max === 'number') {
                                if (num < min) {
                                  stLabel = 'Terlalu Rendah';
                                  note = sp.if_low || 'Di bawah rentang standar.';
                                } else if (num > max) {
                                  stLabel = 'Terlalu Tinggi';
                                  note = sp.if_high || 'Di atas rentang standar.';
                                } else {
                                  stLabel = 'Layak Pakai';
                                  note = 'Hasil ukur berada di rentang standar.';
                                }
                              }
                              return (
                                <div key={idx} className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-3 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-[12px] font-extrabold text-ink-900">{sp.name}</p>
                                    <span
                                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${statusBadgeCls(
                                        verifLabel(sp.verification_status)
                                      )}`}
                                    >
                                      {verifLabel(sp.verification_status)}
                                    </span>
                                  </div>
                                  <p className="text-[12px] font-extrabold text-[#15803D]">
                                    Standar:{' '}
                                    {hasNom
                                      ? `${sp.nominal} ± ${sp.tolerance} ${sp.unit || ''}`
                                      : sp.std_label || `${min ?? '-'} – ${max ?? '-'} ${sp.unit || ''}`}
                                    {typeof min === 'number' && typeof max === 'number' && (
                                      <span className="font-semibold text-ink-500">
                                        {' '}
                                        ({min.toFixed(2)} – {max.toFixed(2)})
                                      </span>
                                    )}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={raw}
                                      onChange={(e) => setMeasurements((prev) => ({ ...prev, [idx]: e.target.value }))}
                                      placeholder={`Hasil ukur (${sp.unit || ''})`}
                                      className="min-w-0 flex-1 min-h-[38px] rounded-xl border border-gray-200 bg-white px-3 text-[12px]"
                                    />
                                    <span className={`shrink-0 text-[10px] font-extrabold px-2.5 py-2 rounded-xl ${statusBadgeCls(stLabel)}`}>
                                      {stLabel}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          await postDataAction('save_spec', {
                                            category,
                                            model_code: activeAsset?.model_code || formFields.brandModel || 'UMUM',
                                            parameter_name: sp.name,
                                            unit: sp.unit || '',
                                            std_label: hasNom ? `${sp.nominal} ± ${sp.tolerance}` : sp.std_label || '',
                                            min_ok: min ?? null,
                                            max_ok: max ?? null,
                                            verification_status: sp.verification_status || 'ESTIMASI_UMUM'
                                          });
                                          setSavedSpecIdx((prev) => ({ ...prev, [idx]: true }));
                                          showToast('Standar disimpan!');
                                        } catch (err) {
                                          showToast(err instanceof Error ? err.message : 'Gagal simpan.');
                                        }
                                      }}
                                      className="shrink-0 min-h-[38px] px-2.5 rounded-xl mia-btn-primary text-white text-[10px] font-bold"
                                    >
                                      {savedSpecIdx[idx] ? '✓' : 'Simpan'}
                                    </button>
                                  </div>
                                  {note && <p className="text-[11px] font-semibold text-ink-700">{note}</p>}
                                  <button
                                    type="button"
                                    disabled={measAiLoadingIdx === idx}
                                    onClick={async () => {
                                      setMeasAiLoadingIdx(idx);
                                      try {
                                        const label = sp.name || 'Parameter';
                                        const ans = await askMiaQuickAI({
                                          question: raw
                                            ? `Jelaskan arti hasil ukur "${label}" sebesar ${raw} ${sp.unit || ''} (standar ${hasNom ? `${sp.nominal} ± ${sp.tolerance}` : `${min ?? '-'}–${max ?? '-'}`} ${sp.unit || ''}) dan langkah perbaikan berikutnya.`
                                            : `Di mana titik ukur probe multimeter untuk "${label}" dan bagaimana cara mengukurnya dengan aman?`
                                        });
                                        setMeasAiNotes((p) => ({ ...p, [idx]: ans }));
                                      } catch (err) {
                                        setMeasAiNotes((p) => ({ ...p, [idx]: err instanceof Error ? err.message : 'Gagal memuat penjelasan AI.' }));
                                      } finally {
                                        setMeasAiLoadingIdx(null);
                                      }
                                    }}
                                    className="w-full min-h-[34px] rounded-xl bg-[#F97316]/10 border border-[#F97316]/30 text-[#C2410C] text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 disabled:opacity-60"
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    {measAiLoadingIdx === idx ? 'AI sedang membaca...' : 'Tanya Hasil Ukur AI'}
                                  </button>
                                  {measAiNotes[idx] && (
                                    <p className="text-[11px] text-ink-700 bg-white rounded-xl border border-brand-100 p-2 leading-[1.5]">
                                      {measAiNotes[idx]}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}


                        {/* 2 Tombol Video Tutorial (YouTube & TikTok SAJA, transparan lembut) */}
                        <div className="rounded-3xl mia-card overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenVideoAcc((v) => !v)}
                            className="w-full p-4 flex items-center justify-between text-left"
                          >
                            <span className="text-[13px] font-extrabold text-ink-900 inline-flex items-center gap-1.5">
                              <Play className="w-3.5 h-3.5 text-brand-600" />
                              Video Tutorial (YouTube & TikTok)
                            </span>
                            {openVideoAcc ? (
                              <ChevronUp className="w-4 h-4 text-ink-500" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-ink-500" />
                            )}
                          </button>
                          {openVideoAcc && (
                            <div className="px-4 pb-4 grid grid-cols-2 gap-2.5">
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="min-h-[44px] rounded-2xl bg-[#FF0000]/10 border border-[#FF0000]/30 text-[#C8102E] text-[13px] font-extrabold flex items-center justify-center gap-1"
                              >
                                YouTube ↗
                              </a>
                              <a
                                href={`https://www.tiktok.com/search?q=${encodeURIComponent(videoQuery)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="min-h-[44px] rounded-2xl bg-[#0F172A]/8 border border-[#0F172A]/28 text-[#0F172A] text-[13px] font-extrabold flex items-center justify-center gap-1"
                              >
                                TikTok ↗
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Alat & Bahan (Accordion) */}
                        <div className="rounded-3xl mia-card overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenToolsAcc((v) => !v)}
                            className="w-full p-4 flex items-center justify-between text-left gap-2"
                          >
                            <div>
                              <p className="text-[13px] font-extrabold text-ink-900">
                                Alat, Bahan & Cairan Pendukung
                              </p>
                              <p className="text-[11px] font-semibold text-brand-700">
                                {ownedCount} dari {allTools.length} sudah punya di Katalog
                              </p>
                            </div>
                            {openToolsAcc ? (
                              <ChevronUp className="w-4 h-4 text-ink-500 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-ink-500 shrink-0" />
                            )}
                          </button>
                          {openToolsAcc && (
                            <div className="px-4 pb-4 space-y-3">
                              {toolGroups.length === 0 ? (
                                <p className="text-[12px] text-ink-500">Daftar alat belum tercantum.</p>
                              ) : (
                                toolGroups.map((g) => (
                                  <div key={g.group} className="space-y-1.5">
                                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
                                      {g.group}
                                    </p>
                                    {g.items.map((it) => {
                                      const owned = Boolean(findToolInCatalog(it)?.owned);
                                      return (
                                        <div
                                          key={it}
                                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAFC] border border-gray-100 px-3 py-2"
                                        >
                                          <span className="text-[12px] font-semibold text-ink-800 truncate">
                                            {it}
                                          </span>
                                          {owned ? (
                                            <span className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${statusBadgeCls('Punya')}`}>
                                              Punya
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => addShoppingItem(it, 0, 'Alat / Bahan', it)}
                                              className="shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 border border-brand-200"
                                            >
                                              + Belanja
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>

                        {/* Foto Patokan Sebelum Bongkar */}
                        <button
                          type="button"
                          onClick={() => setBaselinePhotoDone((v) => !v)}
                          className={`w-full rounded-2xl border p-3.5 text-left flex items-center justify-between gap-2 ${
                            baselinePhotoDone
                              ? 'bg-[#16A34A]/12 border-[#16A34A]/35'
                              : 'bg-white border-dashed border-brand-300'
                          }`}
                        >
                          <div>
                            <p className="text-[12px] font-extrabold text-ink-900 inline-flex items-center gap-1.5">
                              <Camera className="w-4 h-4 text-brand-600" />
                              Foto Patokan Sebelum Bongkar
                            </p>
                            <p className="text-[11px] text-ink-600">
                              Biar tidak lupa urutan kabel, baut, & per saat merakit balik.
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                              baselinePhotoDone
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-orange-50 text-brand-700'
                            }`}
                          >
                            {baselinePhotoDone ? '✓ Sudah' : 'Tandai'}
                          </span>
                        </button>

                        {/* Langkah Perbaikan Berprogres */}
                        <div className="rounded-3xl mia-card p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Progres: {doneSteps}/{steps.length} selesai
                              </p>
                              <h3 className="text-[14px] font-extrabold text-ink-900">Langkah Perbaikan</h3>
                            </div>
                            {steps.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setWorkModeIdx(0)}
                                className="min-h-[36px] px-3 rounded-full mia-btn-primary text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                              >
                                <Play className="w-3.5 h-3.5" />
                                Mode Kerja
                              </button>
                            )}
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#16A34A] transition-all"
                              style={{ width: `${steps.length ? Math.round((doneSteps / steps.length) * 100) : 0}%` }}
                            />
                          </div>
                          <div className="space-y-2.5">
                            {steps.map((st, idx) => {
                              const done = Boolean(completedSteps[idx]);
                              return (
                                <div
                                  key={idx}
                                  className={`rounded-2xl border p-3.5 space-y-1.5 ${
                                    done
                                      ? 'bg-[#16A34A]/10 border-[#16A34A]/30'
                                      : 'bg-[#FAFAFC] border-gray-100'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                                      }
                                      className="flex items-start gap-2 text-left min-w-0"
                                    >
                                      <span
                                        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-[11px] font-black ${
                                          done
                                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                            : 'bg-white border-gray-300 text-transparent'
                                        }`}
                                      >
                                        ✓
                                      </span>
                                      <span
                                        className={`text-[13px] font-extrabold ${
                                          done ? 'line-through text-[#15803D]' : 'text-ink-900'
                                        }`}
                                      >
                                        {idx + 1}. {st.title}
                                      </span>
                                    </button>
                                    {st.time_estimate && (
                                      <span className="shrink-0 text-[10px] font-bold text-ink-500">
                                        {st.time_estimate}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[12px] text-ink-700 leading-[1.55] pl-7">{st.detail}</p>
                                  {st.safety_warning && (
                                    <p className="text-[11px] text-[#B91C1C] bg-[#DC2626]/12 border border-[#DC2626]/30 rounded-lg px-2.5 py-1 ml-7">
                                      Hati-hati: {st.safety_warning}
                                    </p>
                                  )}
                                  {st.tip && (
                                    <p className="text-[11px] font-semibold text-brand-700 pl-7">
                                      Tip: {st.tip}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Checklist Uji Coba & Finishing (3 Tahap) */}
                        <div className="rounded-3xl mia-card p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[14px] font-extrabold text-ink-900">
                              Checklist Uji Coba & Finishing
                            </h3>
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                                doneFinish === allFinishKeys.length
                                  ? statusBadgeCls('Tuntas')
                                  : 'bg-[#64748B]/12 text-[#334155] border border-[#64748B]/30'
                              }`}
                            >
                              {doneFinish}/{allFinishKeys.length} lulus
                            </span>
                          </div>
                          {finishGroups.map((grp, gi) => (
                            <div key={grp.stage} className="space-y-1.5">
                              <p className="text-[11px] font-extrabold text-brand-700">{grp.stage}</p>
                              {grp.items.map((txt, ii) => {
                                const k = `${gi}-${ii}`;
                                const ch = Boolean(finishingChecks[k]);
                                return (
                                  <button
                                    key={k}
                                    type="button"
                                    onClick={() =>
                                      setFinishingChecks((prev) => ({ ...prev, [k]: !prev[k] }))
                                    }
                                    className={`w-full text-left flex items-start gap-2 rounded-xl border p-2.5 text-[12px] ${
                                      ch
                                        ? 'bg-[#16A34A]/12 border-[#16A34A]/35 text-[#15803D] line-through'
                                        : 'bg-white border-gray-200 text-ink-700'
                                    }`}
                                  >
                                    <CheckCircle2
                                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                                        ch ? 'text-[#16A34A]' : 'text-gray-300'
                                      }`}
                                    />
                                    <span>{txt}</span>
                                  </button>
                                );
                              })}
                            </div>
                          ))}
                        </div>

                        {/* Chat Lanjutan AI Panduan */}
                        <div className="rounded-3xl mia-card p-4 space-y-2.5">
                          <p className="text-[13px] font-extrabold text-ink-900 inline-flex items-center gap-1.5">
                            <MessageSquare className="w-4 h-4 text-brand-600" />
                            Tanya Teknisi AI (Langkah & Kendala)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'Baut/part ini macet',
                              'Apakah bunyi ini normal?',
                              'Ada alternatif alat?'
                            ].map((qp) => (
                              <button
                                key={qp}
                                type="button"
                                onClick={() => sendFollowUpChat('guide', qp)}
                                className="text-[10px] font-bold px-2.5 py-1.5 rounded-full bg-orange-50 text-brand-700 border border-brand-200"
                              >
                                {qp}
                              </button>
                            ))}
                          </div>
                          {guideChat.length > 0 && (
                            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                              {guideChat.map((m, i) => (
                                <div
                                  key={i}
                                  className={`rounded-2xl px-3 py-2 text-[12px] leading-relaxed ${
                                    m.role === 'user'
                                      ? 'mia-btn-primary text-white ml-6'
                                      : 'bg-[#FAFAFC] border border-gray-100 text-ink-800 mr-4'
                                  }`}
                                >
                                  {m.text}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={guideChatInput}
                              onChange={(e) => setGuideChatInput(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && sendFollowUpChat('guide', guideChatInput)}
                              placeholder="Tulis pertanyaan lanjutan..."
                              className="min-w-0 flex-1 min-h-[40px] rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 text-[12px] outline-none"
                            />
                            <button
                              type="button"
                              disabled={guideChatLoading}
                              onClick={() => sendFollowUpChat('guide', guideChatInput)}
                              className="min-h-[40px] px-3.5 rounded-xl mia-btn-primary text-white text-[12px] font-extrabold shrink-0 disabled:opacity-60"
                            >
                              {guideChatLoading ? '...' : 'Kirim'}
                            </button>
                          </div>
                        </div>

                        {normalizedParts.length > 0 && (
                          <div className="rounded-3xl mia-card p-5 space-y-3 border border-brand-200 bg-orange-50/40">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">Rekomendasi Part</p>
                                <h3 className="text-[14px] font-extrabold text-ink-900">Part yang Perlu Diganti / Disiapkan</h3>
                              </div>
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#DC2626]/12 text-[#B91C1C] border border-[#DC2626]/30">Sebelum Belanja</span>
                            </div>
                            <div className="space-y-2">
                              {normalizedParts.slice(0, 4).map((p, pi) => (
                                <div key={pi} className="rounded-2xl bg-white border border-gray-100 p-2.5 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[12px] font-extrabold text-ink-900 truncate">{p.name}</p>
                                    <p className="text-[10.5px] text-ink-500">Prioritas: <span className="font-bold text-ink-700">{p.priority || 'Disarankan'}</span></p>
                                  </div>
                                  <span className="shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-50 text-brand-700 border border-brand-200">Rekomendasi</span>
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setDiagTab('part');
                                window.scrollTo(0, 0);
                              }}
                              className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold"
                            >
                              Lihat Pilihan Harga & Beli di 3. Belanja →
                            </button>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDiagTab('analisa');
                              window.scrollTo(0, 0);
                            }}
                            className="min-h-[44px] rounded-2xl bg-white border border-gray-200 text-ink-700 text-[12px] font-extrabold"
                          >
                            ← Analisa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDiagTab('part');
                              window.scrollTo(0, 0);
                            }}
                            className="min-h-[44px] rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold"
                          >
                            3. Belanja →
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ---------- SUB-TAB 3: PART & BELANJA ---------- */}
                  {diagTab === 'part' && (() => {
                    const pkgTotal = normalizedParts.reduce((s, p) => {
                      const q = partQtys[p.name] || p.qty || 1;
                      return s + adjustedPrice(p.estimated_price, qualityLevel) * q;
                    }, 0);
                    const shopTotal = shoppingList.reduce((s, it) => s + Number(it.estimated_price || 0), 0);

                    return (
                      <div className="space-y-4">
                        <div className="rounded-3xl bg-orange-50/70 border border-brand-200 p-3.5 space-y-2">
                          <button
                            type="button"
                            disabled={partAiLoading}
                            onClick={async () => {
                              setPartAiLoading(true);
                              try {
                                const names = normalizedParts.slice(0, 4).map((p) => p.name).join(', ');
                                const ans = await askMiaQuickAI({
                                  question: `Cek kecocokan & tips anti-KW untuk pembelian suku cadang berikut pada unit ${formFields.brandModel || subType}: ${names || 'part utama'}. Berikan tips singkat memilih Original vs Aftermarket Bagus vs Ekonomis.`
                                });
                                setPartAiCheck(ans);
                              } catch (err) {
                                setPartAiCheck(err instanceof Error ? err.message : 'Gagal memeriksa kecocokan part.');
                              } finally {
                                setPartAiLoading(false);
                              }
                            }}
                            className="w-full min-h-[38px] rounded-xl mia-btn-primary text-white text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {partAiLoading ? 'AI sedang mengecek...' : 'Cek Kecocokan Part dengan AI'}
                          </button>
                          {partAiCheck && (
                            <p className="text-[11.5px] text-ink-800 bg-white rounded-xl border border-brand-100 p-2.5 leading-[1.5]">
                              {partAiCheck}
                            </p>
                          )}
                        </div>
                        <div className="rounded-3xl mia-card p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                                Paket Belanja & Kualitas
                              </p>
                              <p className="text-[16px] font-extrabold text-ink-900 mt-0.5">
                                {fmtRp(pkgTotal)}
                              </p>
                              <p className="text-[10px] font-semibold text-ink-500">
                                Estimasi Umum · {levelObj.label}
                              </p>
                            </div>
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusBadgeCls('Estimasi Umum')}`}>
                              Estimasi Umum
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {SHOPPING_LEVELS.map((lv) => (
                              <button
                                key={lv.id}
                                type="button"
                                onClick={() => setQualityLevel(lv.id)}
                                className={`min-h-[36px] rounded-xl text-[10px] font-extrabold border px-1.5 ${
                                  qualityLevel === lv.id
                                    ? 'mia-btn-primary text-white border-transparent'
                                    : 'bg-[#FAFAFC] border-gray-200 text-ink-700'
                                }`}
                              >
                                {lv.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {normalizedParts.length === 0 ? (
                          <div className="rounded-3xl mia-card p-5 text-[12px] text-ink-500 text-center">
                            Belum ada rekomendasi suku cadang spesifik untuk kasus ini.
                          </div>
                        ) : (
                          normalizedParts.map((p) => {
                            const qty = partQtys[p.name] || p.qty || 1;
                            const uPrice = adjustedPrice(p.estimated_price, qualityLevel);
                            const qText = `${p.shopee_query || p.name} ${formFields.brandModel || subType} ${levelObj.suffix}`;
                            return (
                              <div key={p.name} className="rounded-3xl mia-card p-4 space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span
                                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${statusBadgeCls(
                                          p.priority || 'Disarankan'
                                        )}`}
                                      >
                                        {p.priority || 'Disarankan'}
                                      </span>
                                      {p.spec && (
                                        <span className="text-[10px] font-semibold text-ink-500">
                                          {p.spec}
                                        </span>
                                      )}
                                    </div>
                                    <h4 className="text-[13px] font-extrabold text-ink-900 mt-1">{p.name}</h4>
                                  </div>
                                  <p className="text-[13px] font-extrabold text-brand-700 shrink-0">
                                    {uPrice ? fmtRp(uPrice * qty) : 'Cek harga'}
                                  </p>
                                </div>

                                {p.anti_fake && (
                                  <p className="text-[11px] text-ink-700 bg-[#FAFAFC] border border-gray-100 rounded-2xl p-2.5">
                                    <span className="font-bold text-ink-900">Anti salah beli:</span> {p.anti_fake}
                                  </p>
                                )}

                                <div className="flex items-center justify-between gap-2">
                                  <div className="inline-flex items-center gap-1.5 bg-[#FAFAFC] border border-gray-200 rounded-xl p-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPartQtys((prev) => ({
                                          ...prev,
                                          [p.name]: Math.max(1, qty - 1)
                                        }))
                                      }
                                      className="w-7 h-7 rounded-lg bg-white font-black text-ink-700"
                                    >
                                      −
                                    </button>
                                    <span className="text-[11px] font-extrabold px-1">
                                      {qty} {p.unit}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPartQtys((prev) => ({
                                          ...prev,
                                          [p.name]: qty + 1
                                        }))
                                      }
                                      className="w-7 h-7 rounded-lg bg-white font-black text-ink-700"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      addShoppingItem(
                                        `${p.name} (${qty} ${p.unit} · ${levelObj.label})`,
                                        uPrice * qty,
                                        'Part',
                                        qText
                                      )
                                    }
                                    className="min-h-[36px] px-3 rounded-xl bg-orange-50 border border-brand-200 text-brand-700 text-[11px] font-extrabold"
                                  >
                                    + Daftar Belanja
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <a
                                    href={marketplaceUrl('shopee', qText)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-h-[38px] rounded-xl bg-[#EE4D2D]/12 border border-[#EE4D2D]/35 text-[#D63F20] text-[12px] font-extrabold flex items-center justify-center"
                                  >
                                    Shopee ↗
                                  </a>
                                  <a
                                    href={marketplaceUrl('tokopedia', qText)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-h-[38px] rounded-xl bg-[#03AC0E]/12 border border-[#03AC0E]/35 text-[#028A0B] text-[12px] font-extrabold flex items-center justify-center"
                                  >
                                    Tokopedia ↗
                                  </a>
                                </div>
                              </div>
                            );
                          })
                        )}

                        {/* Daftar Belanja Aktif */}
                        <div className="rounded-3xl mia-card p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="text-[14px] font-extrabold text-ink-900">
                                Daftar Belanja ({shoppingList.length})
                              </h3>
                              <p className="text-[12px] font-bold text-brand-700">
                                Total: {fmtRp(shopTotal)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (!shoppingList.length) return showToast('Daftar belanja masih kosong.');
                                const txt =
                                  'Daftar Belanja MIA:\n' +
                                  shoppingList
                                    .map((s, i) => `${i + 1}. ${s.name} (${fmtRp(s.estimated_price)})`)
                                    .join('\n');
                                copyToClipboard(txt, showToast, 'Daftar belanja disalin!');
                              }}
                              className="min-h-[36px] px-3 rounded-xl mia-btn-primary text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Salin
                            </button>
                          </div>
                          {shoppingList.length === 0 ? (
                            <p className="text-[12px] text-ink-500">Belum ada item di daftar belanja.</p>
                          ) : (
                            <div className="space-y-2">
                              {shoppingList.map((it) => (
                                <div
                                  key={it.id}
                                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAFC] border border-gray-100 p-2.5"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[12px] font-bold text-ink-900 truncate">{it.name}</p>
                                    <p className="text-[10px] text-ink-500">
                                      {fmtRp(it.estimated_price)}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await postDataAction('delete_shopping', { id: it.id });
                                        setShoppingList((prev) => prev.filter((x) => x.id !== it.id));
                                      } catch {
                                        showToast('Gagal menghapus.');
                                      }
                                    }}
                                    className="w-7 h-7 rounded-full text-ink-500 hover:text-[#B91C1C] flex items-center justify-center shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Chat Lanjutan AI Khusus Part & Bahan */}
                        <div className="rounded-3xl mia-card p-4 space-y-2.5">
                          <p className="text-[13px] font-extrabold text-ink-900 inline-flex items-center gap-1.5">
                            <MessageSquare className="w-4 h-4 text-brand-600" />
                            Tanya AI Khusus Part & Bahan
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'Oli/merek paling cocok?',
                              'Beda Original vs Aftermarket?',
                              'Ada persamaan part?'
                            ].map((qp) => (
                              <button
                                key={qp}
                                type="button"
                                onClick={() => sendFollowUpChat('part', qp)}
                                className="text-[10px] font-bold px-2.5 py-1.5 rounded-full bg-orange-50 text-brand-700 border border-brand-200"
                              >
                                {qp}
                              </button>
                            ))}
                          </div>
                          {partChat.length > 0 && (
                            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                              {partChat.map((m, i) => (
                                <div
                                  key={i}
                                  className={`rounded-2xl px-3 py-2 text-[12px] leading-relaxed ${
                                    m.role === 'user'
                                      ? 'mia-btn-primary text-white ml-6'
                                      : 'bg-[#FAFAFC] border border-gray-100 text-ink-800 mr-4'
                                  }`}
                                >
                                  {m.text}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={partChatInput}
                              onChange={(e) => setPartChatInput(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && sendFollowUpChat('part', partChatInput)}
                              placeholder="Tanya kecocokan part/oli..."
                              className="min-w-0 flex-1 min-h-[40px] rounded-xl border border-gray-200 bg-[#FAFAFC] px-3 text-[12px] outline-none"
                            />
                            <button
                              type="button"
                              disabled={partChatLoading}
                              onClick={() => sendFollowUpChat('part', partChatInput)}
                              className="min-h-[40px] px-3.5 rounded-xl mia-btn-primary text-white text-[12px] font-extrabold shrink-0 disabled:opacity-60"
                            >
                              {partChatLoading ? '...' : 'Kirim'}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDiagTab('panduan');
                              window.scrollTo(0, 0);
                            }}
                            className="min-h-[44px] rounded-2xl bg-white border border-gray-200 text-ink-700 text-[12px] font-extrabold"
                          >
                            ← Panduan
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHisModalPreset({
                                asset_id: selectedAssetId || assets[0]?.id || '',
                                action_taken: result.summary?.issue_title || complaint,
                                total_cost: pkgTotal,
                                meta: {
                                  workerType: 'Dikerjakan Sendiri',
                                  statusResult: 'Tuntas',
                                  costPart: pkgTotal,
                                  costLabor: 0,
                                  costOther: 0
                                }
                              })
                            }
                            className="min-h-[44px] rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold"
                          >
                            Simpan Riwayat
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {/* ==================== MENU 2: ASET ==================== */}
          {mainTab === 'aset' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                    Daftar Unit Tersimpan
                  </p>
                  <h1 className="text-[20px] font-extrabold text-ink-900">Aset Kamu ({assets.length})</h1>
                </div>
                <button
                  type="button"
                  onClick={() => setAssetModal('new')}
                  className="min-h-[40px] px-3.5 rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Unit
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Semua', 'Kendaraan', 'Elektronik'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAssetFilter(f)}
                    className={`min-h-[38px] rounded-xl text-[12px] font-extrabold border ${
                      assetFilter === f
                        ? 'mia-btn-primary text-white border-transparent'
                        : 'bg-white border-gray-200 text-ink-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {assets
                  .filter((a) => assetFilter === 'Semua' || a.category === assetFilter)
                  .map((a) => {
                    const meta = parseAssetMeta(a);
                    const uh = historyList.filter((h) => h.asset_id === a.id);
                    const spent = uh.reduce((s, h) => s + Number(h.total_cost || 0), 0);
                    return (
                      <div key={a.id} className="rounded-3xl mia-card p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-extrabold text-brand-700">
                                {a.category} · {meta.subType || a.category}
                              </span>
                              <span
                                className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${statusBadgeCls(
                                  meta.status || 'Normal'
                                )}`}
                              >
                                {meta.status || 'Normal'}
                              </span>
                            </div>
                            <h3 className="text-[15px] font-extrabold text-ink-900 mt-0.5">{a.name}</h3>
                            <p className="text-[12px] text-ink-500 font-semibold">
                              {a.model_code}
                              {meta.year ? ` · ${meta.year}` : ''}
                              {meta.system ? ` · ${meta.system}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAssetModal(a)}
                            className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-xl bg-gray-100 text-ink-700"
                          >
                            Edit
                          </button>
                        </div>

                        {a.category === 'Kendaraan' && (
                          <div className="flex items-center justify-between gap-2 bg-orange-50/60 border border-brand-200 rounded-2xl px-3 py-2">
                            <span className="text-[12px] font-extrabold text-ink-900">
                              KM: {Number(meta.km || 0).toLocaleString('id-ID')} km
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setKmModalAsset(a);
                                setKmInput(String(meta.km || 0));
                              }}
                              className="text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-white border border-brand-300 text-brand-700"
                            >
                              Update KM
                            </button>
                          </div>
                        )}

                        {meta.specsNote && (
                          <div className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-2.5 text-[11px] text-ink-700 leading-[1.5]">
                            <span className="font-extrabold text-ink-900">Contekan Unit:</span>{' '}
                            {meta.specsNote}
                          </div>
                        )}

                        <p className="text-[11px] font-semibold text-ink-500">
                          {uh.length} servis tercatat
                          {uh[0] ? ` · terakhir ${uh[0].service_date}` : ''} · Total biaya {fmtRp(spent)}
                        </p>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const cat: Category = a.category === 'Elektronik' ? 'Elektronik' : 'Kendaraan';
                              setCategory(cat);
                              if (meta.subType && SUBTYPE_CONFIG[cat][meta.subType]) {
                                setSubType(meta.subType);
                              }
                              setSelectedAssetId(a.id);
                              setFormFields({
                                brandModel: a.name,
                                device: a.name,
                                year: meta.year || '',
                                system: meta.system || '',
                                km: meta.km ? String(meta.km) : ''
                              });
                              setResult(null);
                              setMainTab('beranda');
                              window.scrollTo(0, 0);
                            }}
                            className="min-h-[38px] rounded-xl mia-btn-primary text-white text-[11px] font-extrabold"
                          >
                            Diagnosa Unit Ini
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHisAssetFilter(a.id);
                              setMainTab('riwayat');
                              window.scrollTo(0, 0);
                            }}
                            className="min-h-[38px] rounded-xl bg-white border border-gray-200 text-ink-700 text-[11px] font-extrabold"
                          >
                            Lihat Riwayat
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={assetAiLoadingId === a.id}
                          onClick={async () => {
                            setAssetAiLoadingId(a.id);
                            try {
                              const ans = await askMiaQuickAI({
                                cat: a.category,
                                comp: `${a.name} (${a.model_code || '-'})`,
                                summary: a.name,
                                assetId: a.id,
                                question: a.category === 'Kendaraan'
                                  ? `Berikan ringkasan saran perawatan & hal penting yang perlu dicek untuk kendaraan ${a.name} (${a.model_code || '-'}, KM ${meta.km || 0}).`
                                  : `Berikan tips perawatan berkala yang aman & praktis untuk elektronik ${a.name} (${a.model_code || '-'}) tanpa membahas KM.`
                              });
                              setAssetAiNotes((p) => ({ ...p, [a.id]: ans }));
                            } catch (err) {
                              setAssetAiNotes((p) => ({ ...p, [a.id]: err instanceof Error ? err.message : 'Gagal memuat saran AI.' }));
                            } finally {
                              setAssetAiLoadingId(null);
                            }
                          }}
                          className="w-full min-h-[38px] rounded-xl bg-[#F97316]/12 border border-[#F97316]/35 text-[#C2410C] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {assetAiLoadingId === a.id ? 'AI sedang menyiapkan...' : a.category === 'Kendaraan' ? 'Tanya AI Unit Ini' : 'Tips Perawatan AI'}
                        </button>
                        {assetAiNotes[a.id] && (
                          <div className="rounded-2xl bg-orange-50/70 border border-brand-200 p-2.5 text-[11.5px] text-ink-800 leading-[1.5]">
                            <span className="font-extrabold text-brand-700">Saran AI: </span>
                            {assetAiNotes[a.id]}
                          </div>
                        )}

                        {/* Jadwal Perawatan AI — EKSKLUSIF HANYA KENDARAAN */}
                        {a.category === 'Kendaraan' && (
                          <button
                            type="button"
                            onClick={async () => {
                              setMaintModalAsset(a);
                              if (maintData[a.id]) return;
                              setMaintLoading(true);
                              try {
                                const res = await fetch('/api/maintenance', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    assetId: a.id,
                                    name: a.name,
                                    modelCode: a.model_code,
                                    category: a.category,
                                    km: meta.km || 0
                                  })
                                });
                                const json = await res.json();
                                if (res.ok && json.schedule) {
                                  setMaintData((prev) => ({ ...prev, [a.id]: json.schedule }));
                                }
                              } catch {
                                showToast('Gagal memuat jadwal perawatan.');
                              } finally {
                                setMaintLoading(false);
                              }
                            }}
                            className="w-full min-h-[38px] rounded-xl bg-orange-50 border border-brand-200 text-brand-700 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            Jadwal Perawatan AI (Khusus Kendaraan)
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ==================== MENU 3: KATALOG v3.1 (SET, CAIRAN, BAHAN HABIS) ==================== */}
          {mainTab === 'katalog' && (() => {
            const mainKeys = Object.keys(CATALOG_TAXONOMY);
            const subCats =
              catMainFilter === 'Semua' ? [] : ['Semua', ...(CATALOG_TAXONOMY[catMainFilter] || [])];
            const cntPunya = toolbox.filter((t) => isCatalogGood(parseToolMeta(t).status)).length;
            const cntWarn = toolbox.filter((t) => isCatalogWarn(parseToolMeta(t).status)).length;
            const cntMiss = toolbox.filter((t) => parseToolMeta(t).status === 'Belum Punya').length;

            const filteredTools = toolbox.filter((t) => {
              const m = parseToolMeta(t);
              if (catMainFilter !== 'Semua' && m.mainCat !== catMainFilter) return false;
              if (catMainFilter !== 'Semua' && catSubFilter !== 'Semua' && m.subCat !== catSubFilter) return false;
              if (catStatusFilter === 'Punya' && !isCatalogGood(m.status)) return false;
              if (catStatusFilter === 'PerluBeli' && !isCatalogWarn(m.status)) return false;
              if (catStatusFilter === 'Belum Punya' && m.status !== 'Belum Punya') return false;
              if (catSearch.trim()) {
                const q = catSearch.trim().toLowerCase();
                const hay = `${t.name} ${m.mainCat} ${m.subCat} ${m.spec || ''} ${m.location || ''} ${m.setContents || ''} ${m.missingNote || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            const persistToolMeta = async (t: ToolboxRow, nextMeta: ToolMeta, nextOwned: boolean, toastText?: string) => {
              try {
                await postDataAction('toggle_tool', {
                  id: t.id,
                  owned: nextOwned,
                  category: encodeToolMeta(nextMeta)
                });
                setToolbox((prev) =>
                  prev.map((x) =>
                    x.id === t.id ? { ...x, owned: nextOwned, category: encodeToolMeta(nextMeta) } : x
                  )
                );
                if (toastText) showToast(toastText);
              } catch {
                showToast('Gagal menyimpan perubahan.');
              }
            };

            return (
              <div className="space-y-3.5">
                <div className="rounded-3xl mia-card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h1 className="text-[17px] font-extrabold text-ink-900">
                        Katalog Alat & Bahan
                      </h1>
                      <p className="text-[11px] text-ink-500">
                        Satuan, 1 Set, Cairan & Bahan Habis terpisah rapi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setToolModalState('new')}
                      className="min-h-[38px] px-3.5 rounded-xl mia-btn-primary text-white text-[12px] font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Tambah
                    </button>
                  </div>

                  {/* Bar Ringkasan Interaktif */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCatStatusFilter((prev) => (prev === 'Punya' ? 'Semua' : 'Punya'))}
                      className={`rounded-2xl py-2 px-2 border text-center ${
                        catStatusFilter === 'Punya'
                          ? 'mia-btn-primary text-white border-transparent'
                          : 'bg-[#16A34A]/12 text-[#15803D] border-[#16A34A]/30'
                      }`}
                    >
                      <p className="text-[14px] font-black leading-none">{cntPunya}</p>
                      <p className="text-[10px] font-extrabold mt-1">Punya / Lengkap</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatStatusFilter((prev) => (prev === 'PerluBeli' ? 'Semua' : 'PerluBeli'))}
                      className={`rounded-2xl py-2 px-2 border text-center ${
                        catStatusFilter === 'PerluBeli'
                          ? 'mia-btn-primary text-white border-transparent'
                          : 'bg-[#EAB308]/18 text-[#92400E] border-[#CA8A04]/35'
                      }`}
                    >
                      <p className="text-[14px] font-black leading-none">{cntWarn}</p>
                      <p className="text-[10px] font-extrabold mt-1">Kurang / Habis</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatStatusFilter((prev) => (prev === 'Belum Punya' ? 'Semua' : 'Belum Punya'))}
                      className={`rounded-2xl py-2 px-2 border text-center ${
                        catStatusFilter === 'Belum Punya'
                          ? 'mia-btn-primary text-white border-transparent'
                          : 'bg-[#DC2626]/12 text-[#B91C1C] border-[#DC2626]/30'
                      }`}
                    >
                      <p className="text-[14px] font-black leading-none">{cntMiss}</p>
                      <p className="text-[10px] font-extrabold mt-1">Belum Punya</p>
                    </button>
                  </div>

                  {/* Pencarian Pintar sampai Isi Set */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Cari alat, amplas, isi set (mis. 8 mm), lokasi..."
                      className="w-full min-h-[40px] rounded-2xl border border-gray-200 bg-[#FAFAFC] pl-9 pr-9 text-[12px] outline-none"
                    />
                    {catSearch && (
                      <button
                        type="button"
                        onClick={() => setCatSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200/80 text-ink-700 flex items-center justify-center"
                        aria-label="Hapus pencarian"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Lapis 1: 5 Kategori Utama + angka */}
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCatMainFilter('Semua');
                        setCatSubFilter('Semua');
                      }}
                      className={`shrink-0 min-h-[32px] px-3 rounded-full text-[11px] font-extrabold border ${
                        catMainFilter === 'Semua'
                          ? 'mia-btn-primary text-white border-transparent'
                          : 'bg-white border-gray-200 text-ink-700'
                      }`}
                    >
                      Semua ({toolbox.length})
                    </button>
                    {mainKeys.map((mc) => {
                      const cnt = toolbox.filter((t) => parseToolMeta(t).mainCat === mc).length;
                      return (
                        <button
                          key={mc}
                          type="button"
                          onClick={() => {
                            setCatMainFilter(mc);
                            setCatSubFilter('Semua');
                          }}
                          className={`shrink-0 min-h-[32px] px-3 rounded-full text-[11px] font-extrabold border ${
                            catMainFilter === mc
                              ? 'mia-btn-primary text-white border-transparent'
                              : 'bg-white border-gray-200 text-ink-700'
                          }`}
                        >
                          {mc} ({cnt})
                        </button>
                      );
                    })}
                  </div>

                  {/* Lapis 2: Sub-Kategori otomatis */}
                  {subCats.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {subCats.map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setCatSubFilter(sc)}
                          className={`shrink-0 min-h-[28px] px-2.5 rounded-full text-[10.5px] font-bold border ${
                            catSubFilter === sc
                              ? 'bg-orange-50 border-brand-400 text-brand-700'
                              : 'bg-[#FAFAFC] border-gray-200 text-ink-600'
                          }`}
                        >
                          {sc === 'Semua' ? 'Semua Sub' : sc}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Aksi Cepat: Saran Alat AI & Bersihkan Semua */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={catalogAiLoading}
                      onClick={async () => {
                        setCatalogAiLoading(true);
                        try {
                          const owned = toolbox
                            .filter((t) => isCatalogGood(parseToolMeta(t).status))
                            .map((t) => {
                              const tm = parseToolMeta(t);
                              return tm.isSet && tm.setContents ? `${t.name} (isi: ${tm.setContents})` : t.name;
                            })
                            .slice(0, 18)
                            .join(', ');
                          const unitNames = assets.slice(0, 8).map((a) => `${a.name} (${a.category})`).join(', ');
                          const ans = await askMiaQuickAI({
                            cat: 'Kendaraan',
                            comp: 'Audit alat kerja di Katalog',
                            question: `Berdasarkan daftar aset saya (${unitNames || 'umum'}) dan alat yang sudah saya punya (${owned || 'belum ada'}), rekomendasikan maksimal 5 alat/bahan prioritas yang masih kurang pakai istilah bahasa Indonesia umum (Alat Tangan / Alat Mesin / Alat Khusus Servis / Bahan & Cairan / Amplas, Batu Gerinda & Poles).`
                          });
                          setCatalogAiNote(ans);
                        } catch (err) {
                          setCatalogAiNote(err instanceof Error ? err.message : 'Gagal memuat saran alat AI.');
                        } finally {
                          setCatalogAiLoading(false);
                        }
                      }}
                      className="flex-1 min-h-[36px] rounded-xl bg-[#F97316]/12 border border-[#F97316]/35 text-[#C2410C] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {catalogAiLoading ? 'AI menganalisa...' : 'Saran Alat AI'}
                    </button>
                    {toolbox.length > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!catConfirmClearAll) {
                            setCatConfirmClearAll(true);
                            window.setTimeout(() => setCatConfirmClearAll(false), 4000);
                            return;
                          }
                          try {
                            await postDataAction('clear_toolbox', {});
                            setToolbox([]);
                            setCatConfirmClearAll(false);
                            showToast('Semua data katalog dibersihkan!');
                          } catch {
                            showToast('Gagal membersihkan katalog.');
                          }
                        }}
                        className={`min-h-[36px] px-3 rounded-xl border text-[11px] font-extrabold shrink-0 ${
                          catConfirmClearAll
                            ? 'bg-[#DC2626] text-white border-[#DC2626]'
                            : 'bg-white border-gray-200 text-[#B91C1C]'
                        }`}
                      >
                        {catConfirmClearAll ? 'Yakin Hapus Semua?' : 'Bersihkan Semua'}
                      </button>
                    )}
                  </div>
                  {catalogAiNote && (
                    <p className="text-[11.5px] text-ink-800 bg-orange-50/70 rounded-2xl border border-brand-200 p-2.5 leading-[1.5]">
                      {catalogAiNote}
                    </p>
                  )}
                </div>

                {/* Daftar Kartu Barang */}
                <div className="space-y-2.5">
                  {filteredTools.length === 0 ? (
                    <div className="rounded-3xl mia-card p-6 text-center space-y-2">
                      <p className="text-[13px] font-extrabold text-ink-900">
                        {toolbox.length === 0 ? 'Katalog masih kosong' : 'Belum ada barang yang cocok'}
                      </p>
                      <p className="text-[11px] text-ink-500">
                        {toolbox.length === 0
                          ? 'Ketuk + Tambah untuk mulai mengisi alat & bahan milikmu sendiri.'
                          : 'Coba ubah kata pencarian atau reset filter.'}
                      </p>
                      {toolbox.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCatMainFilter('Semua');
                            setCatSubFilter('Semua');
                            setCatStatusFilter('Semua');
                            setCatSearch('');
                          }}
                          className="mt-1 min-h-[34px] px-3 rounded-xl border border-brand-200 bg-orange-50 text-brand-700 text-[11px] font-extrabold"
                        >
                          Reset Filter
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredTools.map((t) => {
                      const m = parseToolMeta(t);
                      const kind = getCatalogKind(m.mainCat);
                      const qtyVal = typeof m.qty === 'number' ? m.qty : (t.owned ? 1 : 0);
                      const unitVal = m.unit || (m.isSet ? 'set' : 'pcs');
                      const metaParts: string[] = [];
                      if (!m.isSet && m.spec) metaParts.push(m.spec);
                      if (kind === 'alat' && isCatalogGood(m.status) && qtyVal > 0) metaParts.push(`${qtyVal} ${unitVal}`);
                      if (kind === 'alat' && m.isSet && m.status === 'Kurang' && qtyVal > 0) metaParts.push(`${qtyVal} ${unitVal}`);
                      if (kind === 'part') metaParts.push(`${qtyVal} ${unitVal}`);
                      if (kind === 'cairan' && m.level) metaParts.push(`Sisa: ${m.level}`);
                      const needBuy = !isCatalogGood(m.status);

                      return (
                        <div key={t.id} className="rounded-3xl mia-card p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              {t.image_url && (
                                <img
                                  src={t.image_url}
                                  alt={t.name}
                                  className="w-11 h-11 rounded-xl object-cover border border-gray-100 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-[10.5px] font-extrabold text-brand-700">
                                    {m.mainCat} › {m.subCat}
                                  </p>
                                  {m.isSet && (
                                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-md bg-orange-50 text-brand-700 border border-brand-200">
                                      Set
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-[14px] font-extrabold text-ink-900 mt-0.5 leading-snug">
                                  {t.name}
                                </h3>
                                {(metaParts.length > 0 || m.location) && (
                                  <p className="text-[11px] text-ink-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    {metaParts.length > 0 && <span>{metaParts.join(' · ')}</span>}
                                    {m.location && (
                                      <span className="inline-flex items-center gap-0.5">
                                        <MapPin className="w-3 h-3 shrink-0" /> {m.location}
                                      </span>
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const order = getCatalogStatusOptions(m.mainCat, m.isSet);
                                  const nextStatus = order[(order.indexOf(m.status) + 1) % order.length];
                                  let nextQty = qtyVal;
                                  let nextLevel = m.level || '';
                                  if (kind === 'alat') {
                                    nextQty = nextStatus === 'Belum Punya' ? 0 : Math.max(1, qtyVal || 1);
                                  } else if (kind === 'cairan') {
                                    nextLevel = nextStatus === 'Punya' ? 'Penuh' : nextStatus === 'Menipis' ? 'Sedikit' : 'Habis';
                                  } else if (kind === 'part') {
                                    if (nextStatus === 'Habis' || nextStatus === 'Belum Punya') nextQty = 0;
                                    if (nextStatus === 'Punya' && nextQty === 0) nextQty = 1;
                                  }
                                  const nextMeta: ToolMeta = {
                                    ...m,
                                    status: nextStatus,
                                    qty: nextQty,
                                    qtyText: nextQty > 0 ? `${nextQty} ${unitVal}` : '',
                                    level: nextLevel
                                  };
                                  const nextOwned = isCatalogGood(nextStatus) || nextStatus === 'Menipis' || nextStatus === 'Kurang';
                                  await persistToolMeta(t, nextMeta, nextOwned, `Status: ${nextStatus}`);
                                }}
                                className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${statusBadgeCls(m.status)}`}
                              >
                                {m.status}
                              </button>
                              <button
                                type="button"
                                onClick={() => setToolModalState(t)}
                                className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-ink-700"
                              >
                                Edit
                              </button>
                            </div>
                          </div>

                          {m.isSet && m.setContents && (
                            <div className="rounded-2xl bg-[#FAFAFC] border border-gray-100 px-3 py-2 text-[11px] text-ink-700">
                              <span className="font-extrabold text-ink-500">Isi Set:</span> {m.setContents}
                            </div>
                          )}

                          {m.isSet && m.missingNote && (
                            <div className="rounded-2xl bg-[#EAB308]/16 border border-[#CA8A04]/35 px-3 py-1.5 text-[11px] font-bold text-[#92400E]">
                              Kurang / Hilang: {m.missingNote}
                            </div>
                          )}

                          {kind === 'cairan' && (
                            <div className="grid grid-cols-4 gap-1">
                              {LIQUID_LEVELS.map((lv) => (
                                <button
                                  key={lv}
                                  type="button"
                                  onClick={async () => {
                                    const nextStatus: CatalogStatus =
                                      lv === 'Habis' ? 'Habis' : lv === 'Sedikit' ? 'Menipis' : 'Punya';
                                    const nextMeta: ToolMeta = { ...m, level: lv, status: nextStatus };
                                    await persistToolMeta(t, nextMeta, lv !== 'Habis');
                                  }}
                                  className={`min-h-[30px] rounded-xl text-[10px] font-extrabold border ${
                                    m.level === lv
                                      ? 'mia-btn-primary text-white border-transparent'
                                      : 'bg-[#FAFAFC] border-gray-200 text-ink-700'
                                  }`}
                                >
                                  {lv}
                                </button>
                              ))}
                            </div>
                          )}

                          {kind === 'part' && (
                            <div className="flex items-center justify-between rounded-2xl bg-[#FAFAFC] border border-gray-100 px-3 py-1.5">
                              <span className="text-[11px] font-bold text-ink-500">Jumlah stok</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const nextQty = Math.max(0, qtyVal - 1);
                                    const nextStatus: CatalogStatus =
                                      nextQty === 0 ? 'Habis' : nextQty <= 2 ? 'Menipis' : 'Punya';
                                    const nextMeta: ToolMeta = {
                                      ...m,
                                      qty: nextQty,
                                      qtyText: `${nextQty} ${unitVal}`,
                                      status: nextStatus
                                    };
                                    await persistToolMeta(t, nextMeta, nextQty > 0);
                                  }}
                                  className="w-7 h-7 rounded-lg bg-white border border-gray-200 font-extrabold text-ink-900"
                                >
                                  −
                                </button>
                                <span className="text-[12px] font-extrabold text-ink-900 min-w-[54px] text-center">
                                  {qtyVal} {unitVal}
                                </span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const nextQty = qtyVal + 1;
                                    const nextStatus: CatalogStatus = nextQty <= 2 ? 'Menipis' : 'Punya';
                                    const nextMeta: ToolMeta = {
                                      ...m,
                                      qty: nextQty,
                                      qtyText: `${nextQty} ${unitVal}`,
                                      status: nextStatus
                                    };
                                    await persistToolMeta(t, nextMeta, true);
                                  }}
                                  className="w-7 h-7 rounded-lg mia-btn-primary text-white font-extrabold"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}

                          {needBuy && (
                            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                              <a
                                href={marketplaceUrl('shopee', `${t.name} ${m.spec || ''}`)}
                                target="_blank"
                                rel="noreferrer"
                                className="min-h-[34px] rounded-xl bg-[#EE4D2D]/12 border border-[#EE4D2D]/35 text-[#D63F20] text-[10.5px] font-extrabold flex items-center justify-center"
                              >
                                Shopee ↗
                              </a>
                              <a
                                href={marketplaceUrl('tokopedia', `${t.name} ${m.spec || ''}`)}
                                target="_blank"
                                rel="noreferrer"
                                className="min-h-[34px] rounded-xl bg-[#03AC0E]/12 border border-[#03AC0E]/35 text-[#028A0B] text-[10.5px] font-extrabold flex items-center justify-center"
                              >
                                Tokopedia ↗
                              </a>
                              <button
                                type="button"
                                onClick={() => addShoppingItem(t.name, 0, 'Katalog', t.name)}
                                className="min-h-[34px] rounded-xl bg-orange-50 border border-brand-200 text-brand-700 text-[10.5px] font-extrabold"
                              >
                                + Belanja
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

          {/* ==================== MENU 4: RIWAYAT ==================== */}
          {mainTab === 'riwayat' && (() => {
            const filteredHis = historyList.filter((h) => {
              const astCat = h.assets?.category || assets.find((a) => a.id === h.asset_id)?.category || '';
              if (hisCatFilter !== 'Semua' && astCat !== hisCatFilter) return false;
              if (hisAssetFilter !== 'Semua' && h.asset_id !== hisAssetFilter) return false;
              if (
                hisSearch.trim() &&
                !`${h.action_taken} ${h.part_used || ''} ${h.brand_used || ''} ${h.personal_tip || ''}`
                  .toLowerCase()
                  .includes(hisSearch.trim().toLowerCase())
              ) {
                return false;
              }
              return true;
            });
            const totalSpent = filteredHis.reduce((s, h) => s + Number(h.total_cost || 0), 0);

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                      Buku Servis & Nota
                    </p>
                    <h1 className="text-[20px] font-extrabold text-ink-900">
                      Riwayat ({filteredHis.length})
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setHisModalPreset({
                        asset_id: assets[0]?.id || '',
                        action_taken: '',
                        total_cost: 0,
                        meta: { workerType: 'Dikerjakan Sendiri', statusResult: 'Tuntas' }
                      })
                    }
                    className="min-h-[40px] px-3.5 rounded-2xl mia-btn-primary text-white text-[12px] font-extrabold inline-flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Catat
                  </button>
                </div>

                <div className="rounded-3xl mia-card p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
                      Total Pengeluaran (Filter Aktif)
                    </p>
                    <p className="text-[18px] font-extrabold text-brand-700">{fmtRp(totalSpent)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const txt =
                        'Ringkasan Riwayat Servis MIA:\n' +
                        filteredHis
                          .map((h) => `- ${h.service_date}: ${h.action_taken} (${fmtRp(h.total_cost)})`)
                          .join('\n');
                      copyToClipboard(txt, showToast, 'Ringkasan riwayat disalin!');
                    }}
                    className="min-h-[36px] px-3 rounded-xl mia-btn-primary text-white text-[11px] font-extrabold"
                  >
                    Salin Ringkasan
                  </button>
                </div>

                <div className="rounded-2xl bg-orange-50/60 border border-brand-200 p-3 space-y-2">
                  <button
                    type="button"
                    disabled={historyAiLoading}
                    onClick={async () => {
                      setHistoryAiLoading(true);
                      try {
                        const summary = filteredHis.slice(0, 12).map((h) => `- ${h.service_date}: ${h.action_taken} (${fmtRp(h.total_cost)})`).join('\n');
                        const ans = await askMiaQuickAI({
                          cat: hisCatFilter === 'Elektronik' ? 'Elektronik' : 'Kendaraan',
                          comp: 'Analisa Riwayat Servis',
                          question: `Analisa catatan riwayat servis berikut (total ${filteredHis.length} catatan):
${summary || 'Belum ada catatan.'}
Berikan ringkasan pola perawatan/kerusakan berulang dan 2–3 saran pencegahan agar lebih hemat.`
                        });
                        setHistoryAiNote(ans);
                      } catch (err) {
                        setHistoryAiNote(err instanceof Error ? err.message : 'Gagal menganalisa riwayat.');
                      } finally {
                        setHistoryAiLoading(false);
                      }
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-[#F97316]/12 border border-[#F97316]/35 text-[#C2410C] text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {historyAiLoading ? 'AI sedang menganalisa riwayat...' : 'Analisa Riwayat AI'}
                  </button>
                  {historyAiNote && (
                    <p className="text-[11.5px] text-ink-800 bg-white rounded-xl border border-brand-100 p-2.5 leading-[1.5]">
                      {historyAiNote}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Semua', 'Kendaraan', 'Elektronik'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setHisCatFilter(c)}
                        className={`min-h-[34px] rounded-xl text-[11px] font-extrabold border ${
                          hisCatFilter === c
                            ? 'mia-btn-primary text-white border-transparent'
                            : 'bg-white border-gray-200 text-ink-700'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={hisAssetFilter}
                      onChange={(e) => setHisAssetFilter(e.target.value)}
                      className="min-h-[38px] rounded-xl border border-gray-200 bg-white px-2.5 text-[11px] font-semibold"
                    >
                      <option value="Semua">Semua unit</option>
                      {assets.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={hisSearch}
                      onChange={(e) => setHisSearch(e.target.value)}
                      placeholder="Cari kampas, oli, merek..."
                      className="min-h-[38px] rounded-xl border border-gray-200 bg-white px-3 text-[11px]"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredHis.length === 0 ? (
                    <div className="rounded-3xl mia-card p-6 text-center text-[12px] text-ink-500">
                      Belum ada riwayat servis untuk filter ini.
                    </div>
                  ) : (
                    filteredHis.map((h) => {
                      const m = parseHistoryMeta(h);
                      const astName = h.assets?.name || assets.find((a) => a.id === h.asset_id)?.name || 'Umum';
                      return (
                        <div key={h.id} className="rounded-3xl mia-card p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold text-ink-500">
                                  {h.service_date}
                                  {m.km ? ` · ${Number(m.km).toLocaleString('id-ID')} km` : ''}
                                </span>
                                <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-orange-50 text-brand-700 border border-brand-200">
                                  {m.workerType || 'Dikerjakan Sendiri'}
                                </span>
                                <span
                                  className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${statusBadgeCls(
                                    m.statusResult || 'Tuntas'
                                  )}`}
                                >
                                  {m.statusResult || 'Tuntas'}
                                </span>
                              </div>
                              <h3 className="text-[14px] font-extrabold text-ink-900 mt-1">
                                {h.action_taken}
                              </h3>
                              <p className="text-[11px] font-semibold text-ink-600">{astName}</p>
                            </div>
                            {h.receipt_photo_url ? (
                              <button
                                type="button"
                                onClick={() => setPreviewPhotoUrl(h.receipt_photo_url || null)}
                                className="shrink-0"
                              >
                                <img
                                  src={h.receipt_photo_url}
                                  alt="Nota"
                                  className="w-11 h-11 rounded-xl object-cover border border-gray-200"
                                />
                              </button>
                            ) : (
                              <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-[9px] font-extrabold text-ink-500 shrink-0">
                                NOTA
                              </div>
                            )}
                          </div>

                          <div className="rounded-2xl bg-[#FAFAFC] border border-gray-100 p-2.5 text-[11px] text-ink-700 space-y-1">
                            <p>
                              <span className="font-bold text-ink-900">Part / Bahan:</span>{' '}
                              {h.part_used || '-'} ({h.brand_used || '-'})
                            </p>
                            <p>
                              <span className="font-bold text-ink-900">Rincian Biaya:</span> Part{' '}
                              {fmtRp(m.costPart ?? h.total_cost)} · Jasa {fmtRp(m.costLabor ?? 0)} · Lain{' '}
                              {fmtRp(m.costOther ?? 0)} ={' '}
                              <span className="font-extrabold text-brand-700">{fmtRp(h.total_cost)}</span>
                            </p>
                            {m.followUpNote && (
                              <p>
                                <span className="font-bold text-[#92400E]">Pantauan:</span> {m.followUpNote}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setHisModalPreset({ ...h, meta: m })}
                              className="text-[11px] font-extrabold px-3 py-1.5 rounded-xl bg-orange-50 border border-brand-200 text-brand-700 inline-flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Ulangi / Catat Lagi
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({ type: 'history', id: h.id, label: h.action_taken })
                              }
                              className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-gray-100 text-ink-600"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
        </main>

        {/* BOTTOM NAVIGATION */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-30 px-3 pb-2 pointer-events-none">
          <div className="pointer-events-auto bg-white/95 backdrop-blur border border-gray-200/80 rounded-full p-1.5 shadow-lg grid grid-cols-4 gap-1">
            {[
              { id: 'beranda' as MainTab, label: 'Beranda', Icon: Home },
              { id: 'aset' as MainTab, label: 'Aset', Icon: Layers },
              { id: 'katalog' as MainTab, label: 'Katalog', Icon: BookOpen },
              { id: 'riwayat' as MainTab, label: 'Riwayat', Icon: History }
            ].map(({ id, label, Icon }) => {
              const active = mainTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMainTab(id);
                    window.scrollTo(0, 0);
                  }}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-full transition ${
                    active ? 'mia-btn-primary text-white' : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-bold mt-0.5 leading-none">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ==================== MODALS ==================== */}
        {workModeIdx !== null && result?.work_steps?.[workModeIdx] && (
          <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
            <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] overflow-y-auto shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                  Mode Kerja · Langkah {workModeIdx + 1}/{result.work_steps.length}
                </span>
                <button
                  type="button"
                  onClick={() => setWorkModeIdx(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-[18px] font-extrabold text-ink-900">
                {result.work_steps[workModeIdx].title}
              </h3>
              <p className="text-[14px] text-ink-700 leading-[1.65]">
                {result.work_steps[workModeIdx].detail}
              </p>
              {result.work_steps[workModeIdx].safety_warning && (
                <div className="rounded-2xl bg-[#DC2626]/12 border border-[#DC2626]/30 p-3 text-[12px] text-[#B91C1C] font-semibold">
                  Hati-hati: {result.work_steps[workModeIdx].safety_warning}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={workModeIdx === 0}
                  onClick={() => setWorkModeIdx((i) => Math.max(0, (i ?? 0) - 1))}
                  className="min-h-[44px] rounded-2xl border border-gray-200 font-extrabold text-[13px] disabled:opacity-40"
                >
                  ← Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedSteps((prev) => ({ ...prev, [workModeIdx]: true }));
                    if (workModeIdx === (result.work_steps?.length ?? 1) - 1) {
                      setWorkModeIdx(null);
                      showToast('Semua langkah ditandai selesai!');
                    } else {
                      setWorkModeIdx(workModeIdx + 1);
                    }
                  }}
                  className="min-h-[44px] rounded-2xl mia-btn-primary text-white font-extrabold text-[13px]"
                >
                  {workModeIdx === (result.work_steps?.length ?? 1) - 1 ? 'Selesai ✓' : 'Lanjut →'}
                </button>
              </div>
            </div>
          </div>
        )}

        {kmModalAsset && (
          <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
            <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-extrabold text-ink-900">
                  Update KM — {kmModalAsset.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setKmModalAsset(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="number"
                value={kmInput}
                onChange={(e) => setKmInput(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-gray-200 px-3 text-[14px] font-bold"
              />
              <button
                type="button"
                onClick={async () => {
                  const meta = parseAssetMeta(kmModalAsset);
                  const nextMeta: AssetMeta = { ...meta, km: Number(kmInput || 0) };
                  try {
                    const res = await postDataAction('update_asset', {
                      id: kmModalAsset.id,
                      notes: encodeAssetMeta(nextMeta)
                    });
                    if (res.data) {
                      setAssets((prev) => prev.map((x) => (x.id === kmModalAsset.id ? res.data : x)));
                      setKmModalAsset(null);
                      showToast('KM terbaru disimpan!');
                    }
                  } catch {
                    showToast('Gagal memperbarui KM.');
                  }
                }}
                className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white font-extrabold"
              >
                Simpan KM Terbaru
              </button>
            </div>
          </div>
        )}

        {maintModalAsset && (
          <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
            <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 max-h-[85vh] overflow-y-auto shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                    Jadwal Perawatan AI · Khusus Kendaraan
                  </p>
                  <h3 className="text-[16px] font-extrabold text-ink-900">{maintModalAsset.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMaintModalAsset(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {maintLoading ? (
                <div className="py-6 text-center text-[12px] text-ink-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-brand-600 mb-2" />
                  Menyusun jadwal perawatan dari riwayat unit...
                </div>
              ) : (
                <div className="space-y-2 text-[12px]">
                  {maintData[maintModalAsset.id]?.summary && (
                    <p className="text-ink-700 leading-relaxed">{maintData[maintModalAsset.id].summary}</p>
                  )}
                  {(maintData[maintModalAsset.id]?.items || []).map((it, i) => (
                    <div key={i} className="rounded-2xl bg-orange-50/60 border border-brand-200 p-3">
                      <p className="font-extrabold text-ink-900">{it.task}</p>
                      <p className="text-[11px] text-ink-600">
                        {it.interval || ''} {it.notes ? `· ${it.notes}` : ''}
                      </p>
                    </div>
                  ))}
                  {!maintData[maintModalAsset.id]?.items?.length && (
                    <p className="text-ink-500">Belum ada jadwal khusus. Catat servis pertama agar AI lebih akurat.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {assetModal && (
          <AssetFormModal
            asset={assetModal === 'new' ? null : assetModal}
            onClose={() => setAssetModal(null)}
            onSaved={(saved, isEdit) => {
              setAssets((prev) =>
                isEdit ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev]
              );
              setAssetModal(null);
              showToast('Unit tersimpan!');
            }}
            onDeleted={(id) => {
              setAssets((prev) => prev.filter((x) => x.id !== id));
              if (selectedAssetId === id) setSelectedAssetId('');
              setAssetModal(null);
              showToast('Unit dihapus.');
            }}
            postDataAction={postDataAction}
            uploadMediaFile={uploadMediaFile}
            showToast={showToast}
          />
        )}

        {toolModalState && (
          <CatalogFormModal
            existing={toolModalState === 'new' ? null : toolModalState}
            defaultMain={catMainFilter !== 'Semua' ? catMainFilter : catLastDefaults.mainCat}
            defaultSub={catMainFilter !== 'Semua' && catSubFilter !== 'Semua' ? catSubFilter : catLastDefaults.subCat}
            defaultLocation={catLastDefaults.location}
            defaultIsSet={catLastDefaults.isSet}
            onClose={() => setToolModalState(null)}
            onSaved={(saved, keepOpen, nextDefaults) => {
              setToolbox((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
              setCatLastDefaults(nextDefaults);
              if (keepOpen) {
                showToast('Tersimpan! Lanjut isi berikutnya');
              } else {
                setToolModalState(null);
                showToast(toolModalState === 'new' ? 'Barang ditambahkan ke Katalog!' : 'Perubahan disimpan!');
              }
            }}
            onDeleted={(deletedId) => {
              setToolbox((prev) => prev.filter((x) => x.id !== deletedId));
              setToolModalState(null);
              showToast('Barang berhasil dihapus!');
            }}
            postDataAction={postDataAction}
            uploadMediaFile={uploadMediaFile}
            showToast={showToast}
          />
        )}

        {hisModalPreset && (
          <HistoryFormModal
            assets={assets}
            preset={hisModalPreset}
            onClose={() => setHisModalPreset(null)}
            onSaved={(saved) => {
              setHistoryList((prev) => [saved, ...prev]);
              setHisModalPreset(null);
              setMainTab('riwayat');
              showToast('Riwayat servis tersimpan!');
            }}
            postDataAction={postDataAction}
            uploadMediaFile={uploadMediaFile}
            showToast={showToast}
          />
        )}

        {deleteConfirm && (
          <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
            <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-3">
              <h3 className="text-[16px] font-extrabold text-ink-900">Hapus {deleteConfirm.label}?</h3>
              <p className="text-[12px] text-ink-600">Tindakan ini tidak dapat dibatalkan.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="min-h-[40px] rounded-xl border border-gray-200 font-bold text-[12px]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await postDataAction('delete_history', { id: deleteConfirm.id });
                      setHistoryList((prev) => prev.filter((x) => x.id !== deleteConfirm.id));
                      showToast('Riwayat dihapus.');
                    } catch {
                      showToast('Gagal menghapus.');
                    } finally {
                      setDeleteConfirm(null);
                    }
                  }}
                  className="min-h-[40px] rounded-xl bg-[#DC2626] text-white font-extrabold text-[12px]"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        )}

        {previewPhotoUrl && (
          <div
            onClick={() => setPreviewPhotoUrl(null)}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          >
            <img
              src={previewPhotoUrl}
              alt="Preview nota"
              className="max-w-full max-h-[85vh] rounded-2xl object-contain"
            />
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// SUB-COMPONENTS: MODALS
// =========================================================================
function AssetFormModal({
  asset,
  onClose,
  onSaved,
  onDeleted,
  postDataAction,
  uploadMediaFile,
  showToast
}: {
  asset: AssetRow | null;
  onClose: () => void;
  onSaved: (a: AssetRow, isEdit: boolean) => void;
  onDeleted: (id: string) => void;
  postDataAction: (a: string, p: Record<string, unknown>) => Promise<{ data?: AssetRow }>;
  uploadMediaFile: (f: File, folder: string) => Promise<string>;
  showToast: (m: string) => void;
}) {
  const isEdit = Boolean(asset);
  const initMeta = asset ? parseAssetMeta(asset) : {};
  const [cat, setCat] = useState<Category>(asset?.category === 'Elektronik' ? 'Elektronik' : 'Kendaraan');
  const [subType, setSubType] = useState(initMeta.subType || Object.keys(SUBTYPE_CONFIG[cat])[0]);
  const [name, setName] = useState(asset?.name || '');
  const [modelCode, setModelCode] = useState(asset?.model_code || '');
  const [year, setYear] = useState(initMeta.year || '');
  const [status, setStatus] = useState<'Normal' | 'Perlu Dicek' | 'Sedang Diperbaiki'>(
    initMeta.status || 'Normal'
  );
  const [specsNote, setSpecsNote] = useState(initMeta.specsNote || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDel, setPendingDel] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] overflow-y-auto shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-extrabold text-ink-900">
            {isEdit ? 'Edit Unit' : 'Tambah Unit Baru'}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-[12px]">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={cat}
              onChange={(e) => {
                const c = e.target.value as Category;
                setCat(c);
                setSubType(Object.keys(SUBTYPE_CONFIG[c])[0]);
              }}
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
            >
              <option value="Kendaraan">Kendaraan</option>
              <option value="Elektronik">Elektronik</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Normal' | 'Perlu Dicek' | 'Sedang Diperbaiki')}
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
            >
              <option value="Normal">Normal</option>
              <option value="Perlu Dicek">Perlu Dicek</option>
              <option value="Sedang Diperbaiki">Sedang Diperbaiki</option>
            </select>
          </div>
          <select
            value={subType}
            onChange={(e) => setSubType(e.target.value)}
            className="w-full min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
          >
            {Object.keys(SUBTYPE_CONFIG[cat]).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama unit (contoh: Honda Beat eSP)"
            className="w-full min-h-[38px] rounded-xl border border-gray-200 px-3"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={modelCode}
              onChange={(e) => setModelCode(e.target.value)}
              placeholder="Model / Kode"
              className="min-h-[38px] rounded-xl border border-gray-200 px-3"
            />
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Tahun"
              className="min-h-[38px] rounded-xl border border-gray-200 px-3"
            />
          </div>
          <textarea
            value={specsNote}
            onChange={(e) => setSpecsNote(e.target.value)}
            rows={2}
            placeholder="Contekan spesifikasi (oli, busi, freon, kapasitor...)"
            className="w-full rounded-xl border border-gray-200 p-2.5"
          />
          <label className="w-full min-h-[38px] cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-ink-600">
            <Camera className="w-4 h-4 text-brand-600" />
            <span>{photoFile ? photoFile.name : 'Foto Nameplate / Unit (opsional)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            if (!name.trim()) return showToast('Isi nama unit terlebih dahulu.');
            setSaving(true);
            try {
              let nameplate_url = asset?.nameplate_url || null;
              if (photoFile) {
                nameplate_url = await uploadMediaFile(photoFile, 'assets');
              }
              const meta: AssetMeta = {
                ...initMeta,
                subType,
                year,
                status,
                specsNote
              };
              const res = await postDataAction(isEdit ? 'update_asset' : 'create_asset', {
                ...(isEdit ? { id: asset!.id } : {}),
                category: cat,
                name: name.trim(),
                model_code: modelCode.trim() || '-',
                notes: encodeAssetMeta(meta),
                nameplate_url
              });
              if (res.data) onSaved(res.data, isEdit);
            } catch (err) {
              showToast(err instanceof Error ? err.message : 'Gagal menyimpan.');
            } finally {
              setSaving(false);
            }
          }}
          className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white font-extrabold text-[13px] disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan Unit'}
        </button>

        {isEdit && (
          <button
            type="button"
            onClick={async () => {
              if (!pendingDel) {
                setPendingDel(true);
                return;
              }
              try {
                await postDataAction('delete_asset', { id: asset!.id });
                onDeleted(asset!.id);
              } catch {
                showToast('Gagal menghapus unit.');
              }
            }}
            className={`w-full min-h-[38px] rounded-xl text-[12px] font-extrabold ${
              pendingDel
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#DC2626]/14 text-[#B91C1C] border border-[#DC2626]/35'
            }`}
          >
            {pendingDel ? 'Yakin Hapus Permanen? Ketuk Lagi' : 'Hapus Unit'}
          </button>
        )}
      </div>
    </div>
  );
}

function CatalogFormModal({
  existing,
  defaultMain,
  defaultSub,
  defaultLocation,
  defaultIsSet,
  onClose,
  onSaved,
  onDeleted,
  postDataAction,
  uploadMediaFile,
  showToast
}: {
  existing: ToolboxRow | null;
  defaultMain: string;
  defaultSub: string;
  defaultLocation: string;
  defaultIsSet: boolean;
  onClose: () => void;
  onSaved: (
    t: ToolboxRow,
    keepOpen: boolean,
    nextDefaults: { mainCat: string; subCat: string; location: string; isSet: boolean }
  ) => void;
  onDeleted: (id: string) => void;
  postDataAction: (a: string, p: Record<string, unknown>) => Promise<{ data?: ToolboxRow }>;
  uploadMediaFile: (f: File, folder: string) => Promise<string>;
  showToast: (m: string) => void;
}) {
  const initMeta = existing ? parseToolMeta(existing) : null;
  const initMain = initMeta?.mainCat || (CATALOG_TAXONOMY[defaultMain] ? defaultMain : 'Alat Kerja');
  const initSubList = CATALOG_TAXONOMY[initMain] || ['Alat Tangan'];
  const initSub = initMeta?.subCat || (initSubList.includes(defaultSub) ? defaultSub : initSubList[0]);
  const initKind = getCatalogKind(initMain);
  const initIsSet = initMeta ? Boolean(initMeta.isSet) : (initKind === 'alat' && defaultIsSet);
  const initUnitList = CATALOG_UNITS_MAP[initMain] || ['pcs', 'set'];

  const [mainCat, setMainCat] = useState(initMain);
  const [subCat, setSubCat] = useState(initSub);
  const [isSet, setIsSet] = useState(initIsSet);
  const [name, setName] = useState(existing?.name || '');
  const [spec, setSpec] = useState(initMeta?.spec || '');
  const [setContents, setSetContents] = useState(initMeta?.setContents || '');
  const [missingNote, setMissingNote] = useState(initMeta?.missingNote || '');
  const [location, setLocation] = useState(initMeta?.location || defaultLocation || '');
  const [status, setStatus] = useState<CatalogStatus>(
    initMeta?.status || getCatalogStatusOptions(initMain, initIsSet)[0]
  );
  const [qty, setQty] = useState<number>(initMeta?.qty ?? 1);
  const [unit, setUnit] = useState<string>(initMeta?.unit || (initIsSet ? 'set' : initUnitList[0]));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const nameRef = useRef<HTMLInputElement | null>(null);

  const curKind = getCatalogKind(mainCat);
  const statusOptions = getCatalogStatusOptions(mainCat, isSet);
  const unitSuggestions = CATALOG_UNITS_MAP[mainCat] || ['pcs', 'set'];

  const handleSave = async (keepOpen: boolean) => {
    if (!name.trim()) return showToast('Nama barang wajib diisi.');
    setSaving(true);
    try {
      let image_url: string | null | undefined = existing?.image_url ?? null;
      if (photoFile) image_url = await uploadMediaFile(photoFile, 'tools');
      const finalIsSet = curKind === 'alat' && isSet;
      let finalStatus: CatalogStatus = statusOptions.includes(status) ? status : statusOptions[0];
      if (finalIsSet && missingNote.trim() && finalStatus === 'Lengkap') {
        finalStatus = 'Kurang';
      }
      const cleanQty = Math.max(0, Number(qty) || 0);
      const cleanUnit = unit.trim() || (finalIsSet ? 'set' : unitSuggestions[0]);
      const level =
        curKind === 'cairan'
          ? finalStatus === 'Punya'
            ? 'Penuh'
            : finalStatus === 'Menipis'
              ? 'Sedikit'
              : 'Habis'
          : '';
      const meta: ToolMeta = {
        mainCat,
        subCat,
        spec: finalIsSet ? '' : spec.trim(),
        location: location.trim(),
        qty: cleanQty,
        unit: cleanUnit,
        qtyText: cleanQty > 0 ? `${cleanQty} ${cleanUnit}` : '',
        level,
        isSet: finalIsSet,
        setContents: finalIsSet ? setContents.trim() : '',
        missingNote: finalIsSet ? missingNote.trim() : '',
        status: finalStatus
      };
      const owned = isCatalogGood(finalStatus) || finalStatus === 'Menipis' || finalStatus === 'Kurang';
      const payload: Record<string, unknown> = {
        name: name.trim(),
        category: encodeToolMeta(meta),
        owned
      };
      if (photoFile || !existing) payload.image_url = image_url;

      const res = existing
        ? await postDataAction('update_tool', { id: existing.id, ...payload })
        : await postDataAction('add_tool', payload);

      if (res.data) {
        onSaved(res.data, keepOpen && !existing, {
          mainCat,
          subCat,
          location: location.trim(),
          isSet: finalIsSet
        });
        if (keepOpen && !existing) {
          setName('');
          setSpec('');
          setSetContents('');
          setMissingNote('');
          setPhotoFile(null);
          setQty(1);
          setStatus(getCatalogStatusOptions(mainCat, finalIsSet)[0]);
          window.setTimeout(() => nameRef.current?.focus(), 60);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] overflow-y-auto shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-extrabold text-ink-900">
            {existing ? 'Edit Barang Katalog' : 'Tambah Barang Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-[12px]">
          <div>
            <label className="block text-[11px] font-bold text-ink-500 mb-1">Nama Barang</label>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kunci Sok Tekiro 32 pcs / Amplas 1000"
              className="w-full min-h-[40px] rounded-xl border border-gray-200 px-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Kategori Utama</label>
              <select
                value={mainCat}
                onChange={(e) => {
                  const nextMain = e.target.value;
                  const nextKind = getCatalogKind(nextMain);
                  const nextIsSet = nextKind === 'alat' ? isSet : false;
                  setMainCat(nextMain);
                  setSubCat(CATALOG_TAXONOMY[nextMain][0]);
                  setIsSet(nextIsSet);
                  const opts = getCatalogStatusOptions(nextMain, nextIsSet);
                  if (!opts.includes(status)) setStatus(opts[0]);
                  const nextUnits = CATALOG_UNITS_MAP[nextMain] || ['pcs'];
                  if (nextIsSet) setUnit('set');
                  else if (!nextUnits.includes(unit)) setUnit(nextUnits[0]);
                }}
                className="w-full min-h-[40px] rounded-xl border border-gray-200 px-2 font-semibold bg-white"
              >
                {Object.keys(CATALOG_TAXONOMY).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Sub-Kategori</label>
              <select
                value={subCat}
                onChange={(e) => setSubCat(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-gray-200 px-2 font-semibold bg-white"
              >
                {(CATALOG_TAXONOMY[mainCat] || []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {curKind === 'alat' && (
            <div>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Bentuk Alat</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsSet(false);
                    const opts = getCatalogStatusOptions(mainCat, false);
                    if (!opts.includes(status)) setStatus(opts[0]);
                    if (unit === 'set') setUnit('pcs');
                  }}
                  className={`min-h-[36px] rounded-xl text-[12px] font-extrabold border ${
                    !isSet ? 'mia-btn-primary text-white border-transparent' : 'bg-[#FAFAFC] border-gray-200 text-ink-700'
                  }`}
                >
                  Satuan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSet(true);
                    const opts = getCatalogStatusOptions(mainCat, true);
                    if (!opts.includes(status)) setStatus(opts[0]);
                    if (unit === 'pcs') setUnit('set');
                  }}
                  className={`min-h-[36px] rounded-xl text-[12px] font-extrabold border ${
                    isSet ? 'mia-btn-primary text-white border-transparent' : 'bg-[#FAFAFC] border-gray-200 text-ink-700'
                  }`}
                >
                  1 Set (Paket)
                </button>
              </div>
            </div>
          )}

          {curKind === 'alat' && isSet && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-bold text-ink-500 mb-1">
                  Isi Set (ikut terbaca saat cari & analisa AI)
                </label>
                <input
                  value={setContents}
                  onChange={(e) => setSetContents(e.target.value)}
                  placeholder="Mis. 1–10 mm, ratchet, gagang T, extension"
                  className="w-full min-h-[40px] rounded-xl border border-gray-200 px-3"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-500 mb-1">
                  Catatan Kurang / Hilang (opsional)
                </label>
                <input
                  value={missingNote}
                  onChange={(e) => setMissingNote(e.target.value)}
                  placeholder="Kosongkan jika lengkap, mis. hilang 8 mm"
                  className="w-full min-h-[40px] rounded-xl border border-gray-200 px-3"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {!(curKind === 'alat' && isSet) && (
              <div>
                <label className="block text-[11px] font-bold text-ink-500 mb-1">Ukuran / Spesifikasi</label>
                <input
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="Mis. 4&quot; / grit 1000 / 300ml"
                  className="w-full min-h-[40px] rounded-xl border border-gray-200 px-3"
                />
              </div>
            )}
            <div className={curKind === 'alat' && isSet ? 'col-span-2' : ''}>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Lokasi Simpan (opsional)</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Mis. Rak Dinding / Kotak Gerinda"
                className="w-full min-h-[40px] rounded-xl border border-gray-200 px-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Status</label>
              <select
                value={statusOptions.includes(status) ? status : statusOptions[0]}
                onChange={(e) => setStatus(e.target.value as CatalogStatus)}
                className="w-full min-h-[40px] rounded-xl border border-gray-200 px-2 font-semibold bg-white"
              >
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-500 mb-1">Jumlah / Satuan</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={qty}
                  onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))}
                  className="w-16 min-h-[40px] rounded-xl border border-gray-200 px-2 text-center"
                />
                <input
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="min-w-0 flex-1 min-h-[40px] rounded-xl border border-gray-200 px-2"
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {unitSuggestions.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className="px-2 py-0.5 rounded-lg bg-orange-50 border border-brand-200 text-[10px] font-bold text-brand-700"
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="w-full min-h-[38px] cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-ink-600">
            <Camera className="w-4 h-4 text-brand-600" />
            <span>{photoFile ? photoFile.name : 'Foto Alat / Cairan (opsional)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <div className={existing ? '' : 'grid grid-cols-2 gap-2'}>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white font-extrabold text-[12.5px] disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : existing ? 'Simpan Perubahan' : 'Simpan'}
          </button>
          {!existing && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="w-full min-h-[42px] rounded-2xl bg-[#F97316]/12 border border-[#F97316]/35 text-[#C2410C] font-extrabold text-[12px] disabled:opacity-60"
            >
              Simpan & Tambah Lagi
            </button>
          )}
        </div>

        {existing && (
          <div className="pt-1">
            {!confirmDel ? (
              <button
                type="button"
                onClick={() => setConfirmDel(true)}
                className="w-full min-h-[40px] rounded-xl bg-[#DC2626]/12 border border-[#DC2626]/30 text-[#B91C1C] text-[12px] font-extrabold"
              >
                Hapus Barang Ini
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDel(false)}
                  className="min-h-[40px] rounded-xl bg-gray-100 text-ink-700 text-[12px] font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await postDataAction('delete_tool', { id: existing.id });
                      onDeleted(existing.id);
                    } catch {
                      showToast('Gagal menghapus barang.');
                    }
                  }}
                  className="min-h-[40px] rounded-xl bg-[#DC2626] text-white text-[12px] font-extrabold"
                >
                  Yakin Hapus?
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryFormModal({
  assets,
  preset,
  onClose,
  onSaved,
  postDataAction,
  uploadMediaFile,
  showToast
}: {
  assets: AssetRow[];
  preset: Partial<HistoryRow> & { meta?: HistoryMeta };
  onClose: () => void;
  onSaved: (h: HistoryRow) => void;
  postDataAction: (a: string, p: Record<string, unknown>) => Promise<{ data?: HistoryRow }>;
  uploadMediaFile: (f: File, folder: string) => Promise<string>;
  showToast: (m: string) => void;
}) {
  const [assetId, setAssetId] = useState(preset.asset_id || assets[0]?.id || '');
  const [title, setTitle] = useState(preset.action_taken || '');
  const [workerType, setWorkerType] = useState(preset.meta?.workerType || 'Dikerjakan Sendiri');
  const [statusResult, setStatusResult] = useState(preset.meta?.statusResult || 'Tuntas');
  const [partUsed, setPartUsed] = useState(preset.part_used || '');
  const [brandUsed, setBrandUsed] = useState(preset.brand_used || '');
  const [costPart, setCostPart] = useState(String(preset.meta?.costPart || ''));
  const [costLabor, setCostLabor] = useState(String(preset.meta?.costLabor || ''));
  const [costOther, setCostOther] = useState(String(preset.meta?.costOther || ''));
  const [followUpNote, setFollowUpNote] = useState(preset.meta?.followUpNote || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] overflow-y-auto shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-extrabold text-ink-900">Catat Riwayat Servis</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-[12px]">
          <select
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            className="w-full min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
          >
            <option value="">Tanpa unit spesifik</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.category})
              </option>
            ))}
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tindakan servis (contoh: Bersihkan CVT)"
            className="w-full min-h-[38px] rounded-xl border border-gray-200 px-3"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={workerType}
              onChange={(e) => setWorkerType(e.target.value)}
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
            >
              <option value="Dikerjakan Sendiri">Dikerjakan Sendiri</option>
              <option value="Bengkel / Teknisi">Bengkel / Teknisi</option>
            </select>
            <select
              value={statusResult}
              onChange={(e) => setStatusResult(e.target.value)}
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5 font-semibold"
            >
              <option value="Tuntas">Tuntas</option>
              <option value="Perlu Pantau">Perlu Pantau</option>
              <option value="Masih Bermasalah">Masih Bermasalah</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={partUsed}
              onChange={(e) => setPartUsed(e.target.value)}
              placeholder="Part / bahan"
              className="min-h-[38px] rounded-xl border border-gray-200 px-3"
            />
            <input
              value={brandUsed}
              onChange={(e) => setBrandUsed(e.target.value)}
              placeholder="Merek"
              className="min-h-[38px] rounded-xl border border-gray-200 px-3"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              value={costPart}
              onChange={(e) => setCostPart(e.target.value)}
              placeholder="Harga Part"
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5"
            />
            <input
              type="number"
              value={costLabor}
              onChange={(e) => setCostLabor(e.target.value)}
              placeholder="Jasa"
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5"
            />
            <input
              type="number"
              value={costOther}
              onChange={(e) => setCostOther(e.target.value)}
              placeholder="Lainnya"
              className="min-h-[38px] rounded-xl border border-gray-200 px-2.5"
            />
          </div>
          <input
            value={followUpNote}
            onChange={(e) => setFollowUpNote(e.target.value)}
            placeholder="Catatan pantauan berikutnya (opsional)"
            className="w-full min-h-[38px] rounded-xl border border-gray-200 px-3"
          />
          <label className="w-full min-h-[38px] cursor-pointer rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-ink-600">
            <Camera className="w-4 h-4 text-brand-600" />
            <span>{photoFile ? photoFile.name : 'Foto Nota / Sebelum-Sesudah (opsional)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            if (!title.trim()) return showToast('Isi tindakan servis terlebih dahulu.');
            setSaving(true);
            try {
              let receipt_photo_url: string | null = null;
              if (photoFile) receipt_photo_url = await uploadMediaFile(photoFile, 'receipts');
              const cp = Number(costPart || 0);
              const cl = Number(costLabor || 0);
              const co = Number(costOther || 0);
              const ast = assets.find((a) => a.id === assetId);
              const km = ast && ast.category === 'Kendaraan' ? parseAssetMeta(ast).km ?? null : null;
              const meta: HistoryMeta = {
                workerType,
                statusResult,
                costPart: cp,
                costLabor: cl,
                costOther: co,
                followUpNote: followUpNote.trim(),
                km
              };
              const res = await postDataAction('create_history', {
                asset_id: assetId || null,
                action_taken: title.trim(),
                part_used: partUsed.trim() || null,
                brand_used: brandUsed.trim() || null,
                total_cost: cp + cl + co,
                personal_tip: encodeHistoryMeta(meta),
                receipt_photo_url
              });
              if (res.data) onSaved(res.data);
            } catch (err) {
              showToast(err instanceof Error ? err.message : 'Gagal menyimpan.');
            } finally {
              setSaving(false);
            }
          }}
          className="w-full min-h-[42px] rounded-2xl mia-btn-primary text-white font-extrabold text-[13px] disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan Riwayat'}
        </button>
      </div>
    </div>
  );
}
