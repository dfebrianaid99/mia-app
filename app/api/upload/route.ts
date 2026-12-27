import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      '';

    if (!url || !key) {
      return NextResponse.json(
        { error: 'Env Supabase belum lengkap di Vercel untuk upload gambar.' },
        { status: 500 }
      );
    }

    const supabase = createClient(url, key);
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = String(formData.get('folder') || 'tools');

    if (!file) {
      return NextResponse.json({ error: 'File gambar tidak ditemukan.' }, { status: 400 });
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return NextResponse.json(
        { error: `Format "${file.type}" tidak didukung. Gunakan JPG, PNG, atau WEBP.` },
        { status: 400 }
      );
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeFolder = ['nameplates', 'symptoms', 'receipts', 'tools', 'before-after'].includes(folder)
      ? folder
      : 'tools';
    const filePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const bytes = await file.arrayBuffer();
    const { error: uploadErr } = await supabase.storage
      .from('mia-media')
      .upload(filePath, bytes, {
        contentType: file.type,
        upsert: false
      });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data } = supabase.storage.from('mia-media').getPublicUrl(filePath);
    return NextResponse.json({ url: data.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
