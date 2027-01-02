import { NextRequest, NextResponse } from 'next/server';
import {
  requireAuthenticatedUser,
  getSupabaseForToken,
  clampText,
} from '@/lib/mia-auth';

export const runtime = 'nodejs';

const VALID_STATUSES = ['berjalan', 'selesai', 'dibawa_ke_bengkel', 'ganti_unit_baru'];
const VALID_CATEGORIES = ['Otomotif', 'Elektronik'];

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseForToken(auth.token);
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  const sp = req.nextUrl.searchParams;
  const category = sp.get('category') || '';
  const status = sp.get('status') || '';
  const q = clampText(sp.get('q') || '', 80);

  let query = supabase
    .from('mia_cases')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('updated_at', { ascending: false })
    .limit(50);

  if (VALID_CATEGORIES.includes(category)) {
    query = query.eq('category', category);
  }
  if (VALID_STATUSES.includes(status)) {
    query = query.eq('status', status);
  }
  if (q) {
    const safe = q.replace(/[%_]/g, '');
    query = query.or(`title.ilike.%${safe}%,complaint_summary.ilike.%${safe}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ cases: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseForToken(auth.token);
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const category = VALID_CATEGORIES.includes(body.category) ? body.category : 'Otomotif';
  const title = clampText(body.title, 120) || `Kasus ${category}`;
  const complaint_summary = clampText(body.complaint_summary, 500);
  const status = VALID_STATUSES.includes(body.status) ? body.status : 'berjalan';

  const { data, error } = await supabase
    .from('mia_cases')
    .insert({
      user_id: auth.user.id,
      category,
      title,
      complaint_summary,
      status,
      form_data: body.form_data || {},
      diagnosis_json: body.diagnosis_json || {},
      step_history: Array.isArray(body.step_history) ? body.step_history.slice(-30) : [],
      dynamic_steps: Array.isArray(body.dynamic_steps) ? body.dynamic_steps.slice(-20) : [],
      last_continuation: body.last_continuation || null,
      buy_part_unlocked: Boolean(body.buy_part_unlocked),
      final_cost: typeof body.final_cost === 'number' ? body.final_cost : null,
      closing_notes: clampText(body.closing_notes, 500),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseForToken(auth.token);
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const id = clampText(body.id, 64);
  if (!id) {
    return NextResponse.json({ error: 'ID kasus wajib diisi.' }, { status: 400 });
  }

  const patch: Record<string, any> = {};
  if (body.title !== undefined) patch.title = clampText(body.title, 120);
  if (body.status !== undefined && VALID_STATUSES.includes(body.status)) patch.status = body.status;
  if (body.diagnosis_json !== undefined) patch.diagnosis_json = body.diagnosis_json;
  if (Array.isArray(body.step_history)) patch.step_history = body.step_history.slice(-30);
  if (Array.isArray(body.dynamic_steps)) patch.dynamic_steps = body.dynamic_steps.slice(-20);
  if (body.last_continuation !== undefined) patch.last_continuation = body.last_continuation;
  if (body.buy_part_unlocked !== undefined) patch.buy_part_unlocked = Boolean(body.buy_part_unlocked);
  if (typeof body.final_cost === 'number') patch.final_cost = body.final_cost;
  if (body.closing_notes !== undefined) patch.closing_notes = clampText(body.closing_notes, 500);

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'Tidak ada data yang diperbarui.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('mia_cases')
    .update(patch)
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ item: data });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseForToken(auth.token);
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 500 });
  }

  const id = clampText(req.nextUrl.searchParams.get('id') || '', 64);
  if (!id) {
    return NextResponse.json({ error: 'ID kasus wajib diisi.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('mia_cases')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true, id });
}
