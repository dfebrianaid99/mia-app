import { NextRequest, NextResponse } from 'next/server';
import {
  requireAuthenticatedUser,
  getSupabaseForToken,
  clampText,
} from '@/lib/mia-auth';

export const runtime = 'nodejs';

const VALID_CATEGORIES = ['Otomotif', 'Elektronik'];
const VALID_DOC_TYPES = ['exploded', 'wiring', 'manual_pdf', 'spec_sheet'];

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const sb = getSupabaseForToken(auth.token);
  if (!sb) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  const sp = req.nextUrl.searchParams;
  const brand = clampText(sp.get('brand') || '', 60);
  const model = clampText(sp.get('model') || '', 80);
  const category = sp.get('category') || '';

  let mQuery = sb
    .from('unit_manuals')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('updated_at', { ascending: false })
    .limit(30);

  let kQuery = sb
    .from('unit_knowledge')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('updated_at', { ascending: false })
    .limit(30);

  if (VALID_CATEGORIES.includes(category)) {
    mQuery = mQuery.eq('category', category);
    kQuery = kQuery.eq('category', category);
  }
  if (brand) {
    mQuery = mQuery.ilike('brand', `%${brand}%`);
    kQuery = kQuery.ilike('brand', `%${brand}%`);
  }
  if (model) {
    const firstWord = model.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 2) {
      mQuery = mQuery.ilike('model', `%${firstWord}%`);
      kQuery = kQuery.ilike('model', `%${firstWord}%`);
    }
  }

  const [mRes, kRes] = await Promise.all([mQuery, kQuery]);
  if (mRes.error) return NextResponse.json({ error: mRes.error.message }, { status: 500 });
  if (kRes.error) return NextResponse.json({ error: kRes.error.message }, { status: 500 });

  return NextResponse.json({
    manuals: mRes.data || [],
    knowledge: kRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const sb = getSupabaseForToken(auth.token);
  if (!sb) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const kind = body.kind === 'knowledge' ? 'knowledge' : 'manual';
  const category = VALID_CATEGORIES.includes(body.category) ? body.category : 'Otomotif';
  const brand = clampText(body.brand, 60);
  const model = clampText(body.model, 80);
  const year_code = clampText(body.year_code, 40);
  const title = clampText(body.title, 140);

  if (!title) {
    return NextResponse.json({ error: 'Judul wajib diisi.' }, { status: 400 });
  }

  if (kind === 'knowledge') {
    const content = clampText(body.content, 6000);
    if (!content) {
      return NextResponse.json({ error: 'Isi catatan teknis wajib diisi.' }, { status: 400 });
    }
    const { data, error } = await sb
      .from('unit_knowledge')
      .insert({
        user_id: auth.user.id,
        category,
        brand,
        model,
        year_code,
        title,
        content,
      })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ item: data, kind: 'knowledge' }, { status: 201 });
  }

  const doc_type = VALID_DOC_TYPES.includes(body.doc_type) ? body.doc_type : 'manual_pdf';
  const rawUrl = clampText(body.file_url, 600);
  const file_url = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
  const notes = clampText(body.notes, 1000);

  const { data, error } = await sb
    .from('unit_manuals')
    .insert({
      user_id: auth.user.id,
      category,
      brand,
      model,
      year_code,
      doc_type,
      title,
      file_url,
      notes,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data, kind: 'manual' }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const sb = getSupabaseForToken(auth.token);
  if (!sb) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  const type = req.nextUrl.searchParams.get('type') === 'knowledge' ? 'unit_knowledge' : 'unit_manuals';
  const id = clampText(req.nextUrl.searchParams.get('id') || '', 64);
  if (!id) {
    return NextResponse.json({ error: 'ID wajib diisi.' }, { status: 400 });
  }

  const { error } = await sb
    .from(type)
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true, id });
}
