import type {
  AssetItem,
  KatalogItem,
  SparepartItem,
  RiwayatItem,
  MarketplaceSort
} from './miaTypes';
import type { KamusSection } from '@/components/mia/KamusModal';

export function buildMarketplaceUrl(
  platform: 'shopee' | 'tokopedia',
  keyword: string,
  sort: MarketplaceSort
): string {
  const q = encodeURIComponent(keyword.trim());
  if (platform === 'shopee') {
    const sortParam = sort === 'terlaris' ? 'sortBy=sales' : 'sortBy=price&order=asc';
    return `https://shopee.co.id/search?keyword=${q}&${sortParam}&minRating=4`;
  }
  const obParam = sort === 'terlaris' ? 'ob=5' : 'ob=3';
  return `https://www.tokopedia.com/search?st=product&q=${q}&${obParam}&rt=4,5`;
}

export const INITIAL_ASSETS: AssetItem[] = [
  {
    id: 'asset-vario-125',
    domain: 'Otomotif',
    category: 'Kendaraan',
    name: 'Honda Vario 125 eSP',
    model_code: 'K60R',
    year_label: '2021',
    status: 'Perlu Cek',
    odometer_km: 18450,
    km_history: [
      { id: 'km-1', date: '2026-10-12', km: 16200, note: 'Ganti oli mesin' },
      { id: 'km-2', date: '2026-11-28', km: 17650, note: 'Cek tekanan ban' },
      { id: 'km-3', date: '2026-12-26', km: 18450, note: 'Getar ringan di CVT awal' }
    ],
    specs: [
      { label: 'Oli Mesin', value: '0.8L · 10W-30 JASO MB' },
      { label: 'Oli Gardan', value: '120 mL · 10W-30' },
      { label: 'Aki', value: 'YTZ5S / 12V 3.5Ah' },
      { label: 'Busi', value: 'NGK CPR9EA-9' }
    ],
    notes: 'Pakai harian dalam kota, rute Bekasi Selatan.',
    reminders: ['Cek roller & v-belt di 20.000 km', 'Ganti oli mesin rutin setiap 2.000 km']
  },
  {
    id: 'asset-adaptor-19v',
    domain: 'Elektronik',
    category: 'Elektronik',
    name: 'Adaptor Laptop 19V',
    model_code: 'PA-1650-78',
    year_label: '2022',
    status: 'Terawat',
    odometer_km: 0,
    km_history: [],
    specs: [
      { label: 'Output', value: '19V · 3.42A (65W)' },
      { label: 'Polaritas', value: 'Center Positive (+)' },
      { label: 'Konektor', value: '5.5 × 2.5 mm' }
    ],
    notes: 'Dipakai untuk kerja harian, suhu normal hangat.',
    reminders: ['Cek kabel pangkal konektor tiap 3 bulan']
  },
  {
    id: 'asset-kulkas-sharp',
    domain: 'Elektronik',
    category: 'Elektronik',
    name: 'Kulkas 2 Pintu Sharp',
    model_code: 'SJ-236ND',
    year_label: '2020',
    status: 'Jatuh Tempo',
    odometer_km: 0,
    km_history: [],
    specs: [
      { label: 'Tegangan', value: '220V · 50Hz' },
      { label: 'Refrigeran', value: 'R134a' },
      { label: 'Karet Pintu', value: 'Magnetik atas & bawah' }
    ],
    notes: 'Bagian bawah agak kurang dingin saat siang.',
    reminders: ['Bersihkan kisi kondensor belakang']
  },
  {
    id: 'asset-kipas-lama',
    domain: 'Elektronik',
    category: 'Rumah',
    name: 'Kipas Angin Berdiri (Lama)',
    model_code: 'KDS-160',
    year_label: '2018',
    status: 'Diarsipkan',
    odometer_km: 0,
    km_history: [],
    specs: [
      { label: 'Ukuran', value: '16 inci' },
      { label: 'Status', value: 'Sudah disimpan / tidak aktif' }
    ],
    notes: 'Disimpan di gudang, dikecualikan dari daftar perhatian.',
    reminders: []
  }
];

export const INITIAL_KATALOG: KatalogItem[] = [
  {
    id: 'kat-kunci-t8',
    tab_group: 'alat',
    name: 'Kunci T 8 mm',
    sub_cat: 'Alat Tangan',
    jenis: 'Kunci T',
    brand: 'Tekiro',
    code: 'WR-ST08',
    size_label: '8 mm',
    unit_label: 'pcs',
    item_status: 'Punya',
    mode: 'satuan',
    notes: 'Untuk baut cover CVT dan body motor.'
  },
  {
    id: 'kat-impact',
    tab_group: 'alat',
    name: 'Impact Wrench Cordless 1/2"',
    sub_cat: 'Alat Listrik',
    jenis: 'Impact Wrench',
    brand: 'Ingco',
    size_label: '1/2 inci',
    unit_label: 'set',
    item_status: 'Perlu Beli',
    mode: 'set',
    set_items: ['Unit impact wrench', 'Baterai 20V', 'Charger', 'Mata sok 17/19/22 mm']
  },
  {
    id: 'kat-multimeter',
    tab_group: 'ukur',
    name: 'Multimeter Digital',
    sub_cat: 'Kelistrikan',
    jenis: 'Multimeter',
    brand: 'Sanwa',
    code: 'CD800a',
    unit_label: 'pcs',
    item_status: 'Punya',
    mode: 'satuan',
    notes: 'Untuk ukur tegangan DC/AC, aki, dan kontinuitas kabel.'
  },
  {
    id: 'kat-pengukur-ban',
    tab_group: 'ukur',
    name: 'Pengukur Tekanan Ban Digital',
    sub_cat: 'Mekanik',
    jenis: 'Tire Gauge',
    brand: 'Tekiro',
    unit_label: 'pcs',
    item_status: 'Rusak',
    mode: 'satuan',
    notes: 'Layar mulai redup, perlu cek baterai atau ganti unit.'
  },
  {
    id: 'kat-sarung-nitril',
    tab_group: 'perlengkapan',
    name: 'Sarung Tangan Kerja Nitril',
    sub_cat: 'Pelindung',
    jenis: 'Sarung Tangan',
    size_label: 'L',
    unit_label: 'box',
    item_status: 'Punya',
    mode: 'satuan'
  },
  {
    id: 'kat-contact-cleaner',
    tab_group: 'perlengkapan',
    name: 'Contact Cleaner Elektronik',
    sub_cat: 'Kimia & Perawatan',
    jenis: 'Cairan Pembersih',
    brand: 'WD-40 Specialist',
    size_label: '360 mL',
    unit_label: 'kaleng',
    item_status: 'Perlu Beli',
    mode: 'satuan',
    notes: 'Aman untuk soket kelistrikan dan PCB.'
  },
  {
    id: 'kat-timah-solder',
    tab_group: 'perlengkapan',
    name: 'Timah Solder Rosin Core',
    sub_cat: 'Elektronik',
    jenis: 'Timah Solder',
    size_label: '0.8 mm',
    unit_label: 'roll',
    item_status: 'Punya',
    mode: 'satuan'
  },
  {
    id: 'kat-lem-silikon',
    tab_group: 'perlengkapan',
    name: 'Lem Sealant Silikon Netral',
    sub_cat: 'Kimia & Perawatan',
    jenis: 'Sealant',
    unit_label: 'tube',
    item_status: 'Punya',
    mode: 'satuan'
  }
];

export const INITIAL_SPAREPARTS: SparepartItem[] = [
  {
    id: 'sp-roller',
    asset_id: 'asset-vario-125',
    domain: 'otomotif',
    item_group: 'main',
    name: 'Roller Set CVT Vario 125',
    part_code: '2212A-KWN-900',
    brand_choice: 'OEM',
    brand_options: ['OEM', 'BRT', 'KTC', 'Moto1'],
    qty: '1 set (6 pcs)',
    reason: 'Dari Analisa: Getar ringan saat tarikan awal 20–30 km/jam',
    shopee_query: 'roller set cvt vario 125 original kwn 900',
    tokopedia_query: 'roller set vario 125 kwn 900',
    ready: false
  },
  {
    id: 'sp-vbelt',
    asset_id: 'asset-vario-125',
    domain: 'otomotif',
    item_group: 'main',
    name: 'V-Belt Drive Belt Vario 125',
    part_code: '23100-K35-V01',
    brand_choice: 'OEM',
    brand_options: ['OEM', 'BRT', 'KTC', 'Moto1'],
    qty: '1 pcs',
    reason: 'Dari Analisa: Jarak tempuh mendekati 20.000 km',
    shopee_query: 'v belt vario 125 led k35 v01 original',
    tokopedia_query: 'v belt vario 125 k35 v01',
    ready: true
  },
  {
    id: 'sp-grease',
    asset_id: 'asset-vario-125',
    domain: 'otomotif',
    item_group: 'once',
    name: 'Gemuk CVT High Temp',
    part_code: 'GR-CVT',
    brand_choice: 'OEM',
    brand_options: ['OEM', 'BRT', 'KTC', 'Moto1'],
    qty: '1 tube',
    reason: 'Pelumasan pin pulley sekunder sekalian bongkar',
    shopee_query: 'gemuk cvt high temp original',
    tokopedia_query: 'grease cvt high temp',
    ready: false
  },
  {
    id: 'sp-adaptor-ic',
    asset_id: 'asset-adaptor-19v',
    domain: 'elektronik',
    item_group: 'main',
    name: 'Adaptor Laptop 19V 3.42A',
    part_code: 'PA-1650-78',
    brand_choice: 'OEM',
    brand_options: ['OEM', 'Delta', 'Chicony', 'LiteOn'],
    qty: '1 unit',
    reason: 'Dari Analisa: Tegangan drop saat beban puncak',
    shopee_query: 'adaptor laptop 19v 3.42a original 5.5 2.5',
    tokopedia_query: 'adaptor laptop 19v 3.42a',
    ready: false
  },
  {
    id: 'sp-karet-kulkas',
    asset_id: 'asset-kulkas-sharp',
    domain: 'elektronik',
    item_group: 'main',
    name: 'Karet Pintu Kulkas 2 Pintu',
    part_code: 'SJ-236ND',
    brand_choice: 'OEM',
    brand_options: ['OEM', 'Sharp', 'LG', 'Panasonic'],
    qty: '1 set',
    reason: 'Dari Analisa: Pintu bawah kurang rapat sehingga dingin keluar',
    shopee_query: 'karet pintu kulkas sharp sj 236nd',
    tokopedia_query: 'karet pintu kulkas sharp 2 pintu',
    ready: false
  }
];

export const INITIAL_RIWAYAT: RiwayatItem[] = [
  {
    id: 'riw-1',
    asset_id: 'asset-vario-125',
    asset_name: 'Honda Vario 125 eSP',
    service_date: '2026-12-26',
    log_type: 'perbaikan',
    sub_kind: 'Transmisi CVT',
    action_taken: 'Pembersihan rumah CVT & inspeksi roller',
    km_at_service: '18.450 km',
    duration_label: '45 menit',
    next_due_label: '20.000 km',
    symptom: 'Getar ringan saat akselerasi awal',
    finding: 'Debu kampas menumpuk, permukaan roller mulai rata di 2 titik',
    part_used: 'Greasing pin pulley',
    brand_used: 'OEM',
    follow_up: 'Siapkan roller set & v-belt sebelum 20.000 km',
    outcome: 'Perlu Pantau',
    done_by: 'Sendiri',
    personal_tip: 'Semprot kering pakai contact cleaner sebelum rakit.'
  },
  {
    id: 'riw-2',
    asset_id: 'asset-vario-125',
    asset_name: 'Honda Vario 125 eSP',
    service_date: '2026-10-12',
    log_type: 'perawatan',
    sub_kind: 'Servis Rutin',
    action_taken: 'Ganti oli mesin 0.8L & cek tekanan ban',
    km_at_service: '16.200 km',
    duration_label: '20 menit',
    next_due_label: '18.200 km',
    part_used: 'Oli Mesin 10W-30',
    brand_used: 'OEM',
    outcome: 'Selesai',
    done_by: 'Sendiri'
  },
  {
    id: 'riw-3',
    asset_id: 'asset-kulkas-sharp',
    asset_name: 'Kulkas 2 Pintu Sharp',
    service_date: '2026-11-05',
    log_type: 'perbaikan',
    sub_kind: 'Pendinginan',
    action_taken: 'Pembersihan debu kondensor belakang & cek defroster',
    duration_label: '35 menit',
    symptom: 'Bagian chiller kurang dingin di siang hari',
    finding: 'Kisi kondensor penuh debu & karet pintu bawah mulai mengeras',
    follow_up: 'Jika tetap kurang dingin, rujuk teknisi untuk cek freon & kompresor',
    outcome: 'Dirujuk',
    done_by: 'Bengkel'
  }
];

export const REFERENCE_DIAGRAMS = [
  {
    id: 'diag-1',
    title: 'Alur Transmisi CVT Skutik',
    category: 'Otomotif',
    src: '/images/ref-diagram-1.jpg',
    caption: 'Pulley depan (roller) → V-Belt → Pulley belakang (kampas & mangkuk kopling).'
  },
  {
    id: 'diag-2',
    title: 'Titik Ukur Tegangan Aki 12V',
    category: 'Otomotif',
    src: '/images/ref-diagram-2.jpg',
    caption: 'Normal istirahat 12,4–12,7V DC. Saat mesin hidup 13,5–14,5V DC.'
  },
  {
    id: 'diag-3',
    title: 'Diagram Polaritas Adaptor DC',
    category: 'Elektronik',
    src: '/images/ref-diagram-3.jpg',
    caption: 'Pastikan simbol center positive (+) dan batas arus (A) minimal sama.'
  },
  {
    id: 'diag-4',
    title: 'Jalur Aliran Udara Kulkas 2 Pintu',
    category: 'Elektronik',
    src: '/images/ref-diagram-4.jpg',
    caption: 'Periksa kipas evaporator, saluran drainase, dan kerapatan karet pintu.'
  },
  {
    id: 'diag-5',
    title: 'Pembacaan Warna Ujung Busi',
    category: 'Otomotif',
    src: '/images/ref-diagram-5.jpg',
    caption: 'Cokelat bata = pembakaran normal; hitam jelaga = campuran terlalu kaya.'
  },
  {
    id: 'diag-6',
    title: 'Cek Kontinuitas & Sekring',
    category: 'Elektronik',
    src: '/images/ref-diagram-6.jpg',
    caption: 'Gunakan mode buzzer/ohm pada multimeter dalam kondisi daya terputus.'
  }
];

export const KAMUS_BY_PAGE: Record<string, { title: string; subtitle: string; sections: KamusSection[] }> = {
  beranda: {
    title: 'Kamus Beranda',
    subtitle: 'Ringkasan navigasi utama MIA',
    sections: [
      {
        title: 'Menu Utama',
        items: [
          {
            label: 'Alur Diagnosa',
            badgeClass: 'bg-[#FFF7ED] text-[#C2410C]',
            desc: '4 tab berurutan: Analisa → Referensi → Prosedur → Sparepart.'
          },
          {
            label: 'Aset',
            badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8]',
            desc: 'Daftar unit aktif beserta odometer, riwayat km, spesifikasi, dan pengingat servis.'
          },
          {
            label: 'Katalog',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Inventaris 3 tab: Alat Kerja, Alat Ukur, dan Perlengkapan.'
          },
          {
            label: 'Riwayat',
            badgeClass: 'bg-[#F1F5F9] text-[#475569]',
            desc: 'Log teknis perawatan dan perbaikan lengkap dengan status hasil.'
          }
        ]
      }
    ]
  },
  analisa: {
    title: 'Kamus Analisa',
    subtitle: 'Panduan cepat membaca diagnosa awal',
    sections: [
      {
        title: 'Tingkat Pemeriksaan',
        items: [
          {
            label: 'Aman Lanjut',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Gejala ringan, aman diperiksa mandiri dengan alat dasar.'
          },
          {
            label: 'Stop Gate',
            badgeClass: 'bg-[#FEF2F2] text-[#B91C1C]',
            desc: 'Ada risiko listrik tinggi, bau terbakar, atau kerusakan berat — hentikan pembongkaran dan rujuk teknisi.'
          }
        ]
      }
    ]
  },
  referensi: {
    title: 'Kamus Referensi',
    subtitle: 'Arti diagram & batas nilai ukur',
    sections: [
      {
        title: 'Sumber Gambar & Nilai',
        items: [
          {
            label: 'Diagram Teknis',
            badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8]',
            desc: 'Panduan visual untuk mengenali komponen dan titik ukur sebelum membongkar.'
          },
          {
            label: 'Toleransi Ukur',
            badgeClass: 'bg-[#FFFBEB] text-[#92400E]',
            desc: 'Bandingkan angka multimeter dengan rentang normal sebelum menyimpulkan komponen rusak.'
          }
        ]
      }
    ]
  },
  prosedur: {
    title: 'Kamus Prosedur',
    subtitle: 'Urutan kerja aman langkah demi langkah',
    sections: [
      {
        title: 'Fase Pengerjaan',
        items: [
          {
            label: 'Persiapan → Cek → Uji',
            badgeClass: 'bg-[#FFF7ED] text-[#C2410C]',
            desc: 'Selalu putus sumber daya/kunci kontak sebelum melepas komponen dan lakukan uji akhir sebelum ditutup.'
          }
        ]
      }
    ]
  },
  sparepart: {
    title: 'Kamus Sparepart',
    subtitle: 'Cara membaca daftar belanja & merk',
    sections: [
      {
        title: 'Harga & Status',
        items: [
          {
            label: 'Harga Real-Time',
            badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8]',
            desc: 'Harga asli dibuka langsung di Shopee & Tokopedia dengan filter rating bintang 4+.'
          },
          {
            label: '2 Status Sederhana',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Tandai Siap saat komponen sudah di tangan sebelum mulai bongkar.'
          }
        ]
      }
    ]
  },
  aset: {
    title: 'Kamus Aset',
    subtitle: 'Arti status & pengelolaan unit',
    sections: [
      {
        title: 'Status Unit',
        items: [
          {
            label: 'Terawat',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Kondisi normal dan jadwal perawatan masih aman.'
          },
          {
            label: 'Perlu Cek',
            badgeClass: 'bg-[#FFFBEB] text-[#92400E]',
            desc: 'Ada gejala ringan atau pemeriksaan berkala yang perlu segera dilakukan.'
          },
          {
            label: 'Jatuh Tempo',
            badgeClass: 'bg-[#FEF2F2] text-[#B91C1C]',
            desc: 'Melewati target jarak tempuh atau jadwal perawatan rutin.'
          },
          {
            label: 'Diarsipkan',
            badgeClass: 'bg-[#F1F5F9] text-[#475569]',
            desc: 'Unit non-aktif — otomatis dikecualikan dari kartu Perlu Perhatian.'
          }
        ]
      }
    ]
  },
  katalog: {
    title: 'Kamus Katalog',
    subtitle: 'Pengelompokan 3 tab & 3 status alat',
    sections: [
      {
        title: 'Kategori Tab',
        items: [
          {
            label: 'Alat Kerja',
            badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8]',
            desc: 'Alat tangan, perkakas buka-pasang, dan alat listrik.'
          },
          {
            label: 'Alat Ukur',
            badgeClass: 'bg-[#FFF7ED] text-[#C2410C]',
            desc: 'Multimeter, pengukur tekanan ban, sigmat, dan indikator.'
          },
          {
            label: 'Perlengkapan',
            badgeClass: 'bg-[#F1F5F9] text-[#475569]',
            desc: 'Sarung tangan, contact cleaner, timah solder, sealant, dan bahan habis pakai.'
          }
        ]
      },
      {
        title: 'Status Inventaris',
        items: [
          {
            label: 'Punya',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Siap dipakai di kotak alat.'
          },
          {
            label: 'Perlu Beli',
            badgeClass: 'bg-[#FFFBEB] text-[#92400E]',
            desc: 'Belum tersedia — tampil juga di ringkasan belanja alat.'
          },
          {
            label: 'Rusak',
            badgeClass: 'bg-[#FEF2F2] text-[#B91C1C]',
            desc: 'Perlu diperbaiki atau diganti sebelum dipakai.'
          }
        ]
      }
    ]
  },
  riwayat: {
    title: 'Kamus Riwayat',
    subtitle: 'Catatan teknis perawatan & perbaikan',
    sections: [
      {
        title: 'Status Hasil',
        items: [
          {
            label: 'Selesai',
            badgeClass: 'bg-[#ECFDF5] text-[#047857]',
            desc: 'Masalah tuntas dan fungsi unit kembali normal.'
          },
          {
            label: 'Perlu Pantau',
            badgeClass: 'bg-[#FFFBEB] text-[#92400E]',
            desc: 'Sudah ditangani, tetapi perlu diamati dalam pemakaian berikutnya.'
          },
          {
            label: 'Dirujuk',
            badgeClass: 'bg-[#FEF2F2] text-[#B91C1C]',
            desc: 'Diteruskan ke bengkel atau teknisi spesialis untuk penanganan lanjutan.'
          }
        ]
      },
      {
        title: 'Catatan Input',
        items: [
          {
            label: 'Fokus Teknis',
            badgeClass: 'bg-[#F1F5F9] text-[#475569]',
            desc: 'Riwayat fokus pada gejala, temuan, komponen, dan tindak lanjut tanpa input biaya wajib.'
          }
        ]
      }
    ]
  }
};
