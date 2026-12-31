export type MainNavKey = 'beranda' | 'aset' | 'katalog' | 'riwayat';
export type FlowTabKey = 'analisa' | 'referensi' | 'prosedur' | 'sparepart';

export type AssetDomain = 'Otomotif' | 'Elektronik';
export type AssetStatus = 'Terawat' | 'Perlu Cek' | 'Jatuh Tempo' | 'Diarsipkan';

export interface KmEntry {
  id: string;
  date: string;
  km: number;
  note?: string;
}

export interface AssetSpec {
  label: string;
  value: string;
}

export interface AssetItem {
  id: string;
  domain: AssetDomain;
  category: 'Kendaraan' | 'Elektronik' | 'Rumah';
  name: string;
  model_code: string;
  year_label?: string;
  status: AssetStatus;
  odometer_km: number;
  km_history: KmEntry[];
  specs: AssetSpec[];
  notes?: string;
  reminders: string[];
  nameplate_url?: string | null;
}

export type KatalogTab = 'alat' | 'ukur' | 'perlengkapan';
export type KatalogStatus = 'Punya' | 'Perlu Beli' | 'Rusak';
export type KatalogMode = 'satuan' | 'set';

export interface KatalogItem {
  id: string;
  tab_group: KatalogTab;
  name: string;
  sub_cat: string;
  jenis?: string;
  brand?: string;
  code?: string;
  size_label?: string;
  unit_label?: string;
  item_status: KatalogStatus;
  mode: KatalogMode;
  set_items?: string[];
  notes?: string;
  image_url?: string | null;
}

export type SparepartDomain = 'otomotif' | 'elektronik';
export type SparepartGroup = 'main' | 'once';
export type MarketplaceSort = 'terlaris' | 'termurah';

export interface SparepartItem {
  id: string;
  asset_id?: string | null;
  domain: SparepartDomain;
  item_group: SparepartGroup;
  name: string;
  part_code?: string;
  brand_choice?: string;
  brand_options: string[];
  qty: string;
  reason?: string;
  user_note?: string;
  shopee_query: string;
  tokopedia_query?: string;
  ready: boolean;
}

export type RiwayatLogType = 'perawatan' | 'perbaikan';
export type RiwayatOutcome = 'Selesai' | 'Perlu Pantau' | 'Dirujuk';
export type RiwayatDoneBy = 'Sendiri' | 'Bengkel';

export interface RiwayatItem {
  id: string;
  asset_id: string | null;
  asset_name: string;
  service_date: string;
  log_type: RiwayatLogType;
  sub_kind?: string;
  action_taken: string;
  km_at_service?: string;
  duration_label?: string;
  next_due_label?: string;
  symptom?: string;
  finding?: string;
  part_used?: string;
  brand_used?: string;
  follow_up?: string;
  outcome: RiwayatOutcome;
  done_by: RiwayatDoneBy;
  personal_tip?: string;
  receipt_photo_url?: string | null;
}

export interface DiagnoseSummary {
  domain: SparepartDomain;
  mode: 'perbaikan' | 'perawatan';
  assetName: string;
  symptom: string;
  severity: 'ringan' | 'sedang' | 'stop';
  stopGateTriggered: boolean;
  suspectedCause: string;
  freeNote: string;
}

export interface MiaToast {
  id: number;
  message: string;
}
