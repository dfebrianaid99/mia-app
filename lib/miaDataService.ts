import { supabase } from './supabaseClient';

export async function fetchAssets() {
  if (!supabase) return [];
  const { data } = await supabase
    .from('assets')
    .select('*')
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function createAsset(payload: {
  category: 'Kendaraan' | 'Elektronik' | 'Rumah';
  name: string;
  model_code: string;
  notes?: string;
  nameplate_url?: string | null;
}) {
  if (!supabase) return null;
  const { data } = await supabase.from('assets').insert(payload).select().single();
  return data;
}

export async function fetchToolbox() {
  if (!supabase) return [];
  const { data } = await supabase.from('toolbox').select('*').order('category');
  return data ?? [];
}

export async function toggleToolboxItem(id: string, owned: boolean) {
  if (!supabase) return;
  await supabase
    .from('toolbox')
    .update({ owned, updated_at: new Date().toISOString() })
    .eq('id', id);
}

export async function fetchShoppingList() {
  if (!supabase) return [];
  const { data } = await supabase
    .from('shopping_list')
    .select('*')
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function addShoppingItem(payload: {
  name: string;
  estimated_price: number;
  tag: string;
  shopee_query: string;
}) {
  if (!supabase) return null;
  const { data } = await supabase.from('shopping_list').insert(payload).select().single();
  return data;
}

export async function deleteShoppingItem(id: string) {
  if (!supabase) return;
  await supabase.from('shopping_list').delete().eq('id', id);
}

export async function fetchHistory() {
  if (!supabase) return [];
  const { data } = await supabase
    .from('service_history')
    .select('*, assets(name, category)')
    .order('service_date', { ascending: false });
  return data ?? [];
}

export async function createHistoryLog(payload: {
  asset_id: string | null;
  action_taken: string;
  part_used?: string;
  brand_used?: string;
  total_cost: number;
  estimated_diy_saving?: number;
  personal_tip?: string;
  receipt_photo_url?: string | null;
}) {
  if (!supabase) return null;
  const { data } = await supabase.from('service_history').insert(payload).select().single();
  return data;
}
