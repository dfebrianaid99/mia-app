import { supabase } from './supabaseClient';

export type MediaFolder = 'nameplates' | 'symptoms' | 'receipts' | 'before-after';

export async function uploadMiaMedia(
  file: File,
  folder: MediaFolder
): Promise<string | null> {
  if (!supabase) return null;

  const ext = file.name.split('.').pop() || 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from('mia-media')
    .upload(path, file, { upsert: false });

  if (error) {
    console.error('Upload gagal:', error.message);
    return null;
  }

  const { data } = supabase.storage.from('mia-media').getPublicUrl(path);
  return data.publicUrl;
}
