import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  if (!url || !key) {
    return {
      client: null,
      error: `Env Supabase belum lengkap di Vercel (URL: ${url ? 'OK' : 'KOSONG'}, KEY: ${key ? 'OK' : 'KOSONG'}).`
    };
  }
  return { client: createClient(url, key), error: null };
}

export async function GET() {
  const { client, error } = getServerSupabase();
  if (!client) {
    return NextResponse.json({
      connected: false,
      error,
      assets: [],
      toolbox: [],
      shopping_list: [],
      service_history: []
    });
  }

  try {
    const [assetsRes, toolboxRes, shopRes, histRes] = await Promise.all([
      client.from('assets').select('*').order('created_at', { ascending: false }),
      client.from('toolbox').select('*').order('category'),
      client.from('shopping_list').select('*').order('created_at', { ascending: false }),
      client
        .from('service_history')
        .select('*, assets(name, category)')
        .order('service_date', { ascending: false })
    ]);

    const firstError =
      assetsRes.error?.message ||
      toolboxRes.error?.message ||
      shopRes.error?.message ||
      histRes.error?.message ||
      null;

    return NextResponse.json({
      connected: !firstError,
      error: firstError,
      assets: assetsRes.data ?? [],
      toolbox: toolboxRes.data ?? [],
      shopping_list: shopRes.data ?? [],
      service_history: histRes.data ?? []
    });
  } catch (err) {
    return NextResponse.json(
      {
        connected: false,
        error: err instanceof Error ? err.message : String(err),
        assets: [],
        toolbox: [],
        shopping_list: [],
        service_history: []
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { client, error } = getServerSupabase();
  if (!client) {
    return NextResponse.json({ error }, { status: 500 });
  }

  try {
    const body = await req.json();
    const { action, payload } = body as { action: string; payload: Record<string, unknown> };

    if (action === 'create_asset') {
      const { data, error: dbErr } = await client
        .from('assets')
        .insert({
          category: payload.category,
          name: payload.name,
          model_code: payload.model_code,
          notes: payload.notes || null,
          nameplate_url: payload.nameplate_url || null
        })
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'delete_asset') {
      const { error: dbErr } = await client
        .from('assets')
        .delete()
        .eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_tool') {
      const baseRow = {
        name: payload.name,
        category: payload.category || 'Umum',
        owned: Boolean(payload.owned)
      };

      // Coba simpan dengan image_url dulu jika ada; jika kolom belum dibuat di DB, fallback tanpa image_url
      if (payload.image_url) {
        const withImg = await client
          .from('toolbox')
          .upsert({ ...baseRow, image_url: payload.image_url }, { onConflict: 'name' })
          .select()
          .single();
        if (!withImg.error) {
          return NextResponse.json({ data: withImg.data, imageColumnMissing: false });
        }
        const withoutImg = await client
          .from('toolbox')
          .upsert(baseRow, { onConflict: 'name' })
          .select()
          .single();
        if (withoutImg.error) throw withoutImg.error;
        return NextResponse.json({
          data: { ...withoutImg.data, image_url: payload.image_url },
          imageColumnMissing: true
        });
      }

      const { data, error: dbErr } = await client
        .from('toolbox')
        .upsert(baseRow, { onConflict: 'name' })
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'toggle_tool') {
      const { data, error: dbErr } = await client
        .from('toolbox')
        .update({ owned: Boolean(payload.owned), updated_at: new Date().toISOString() })
        .eq('id', payload.id)
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'delete_tool') {
      const { error: dbErr } = await client
        .from('toolbox')
        .delete()
        .eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_shopping') {
      const { data, error: dbErr } = await client
        .from('shopping_list')
        .insert({
          name: payload.name,
          estimated_price: Number(payload.estimated_price) || 0,
          tag: payload.tag || null,
          shopee_query: payload.shopee_query || payload.name
        })
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'delete_shopping') {
      const { error: dbErr } = await client
        .from('shopping_list')
        .delete()
        .eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_history') {
      const { data, error: dbErr } = await client
        .from('service_history')
        .insert({
          asset_id: payload.asset_id || null,
          action_taken: payload.action_taken,
          part_used: payload.part_used || null,
          brand_used: payload.brand_used || null,
          total_cost: Number(payload.total_cost) || 0,
          personal_tip: payload.personal_tip || null,
          receipt_photo_url: payload.receipt_photo_url || null
        })
        .select('*, assets(name, category)')
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'save_spec') {
      const { error } = await supabase.from('spec_references').insert({
        category: payload?.category || 'Kendaraan',
        model_code: payload?.model_code || 'UMUM',
        parameter_name: payload?.parameter_name || '',
        unit: payload?.unit || '',
        std_label: payload?.std_label || '',
        min_ok: payload?.min_ok ?? null,
        max_ok: payload?.max_ok ?? null,
        verification_status: payload?.verification_status || 'SUMBER_TEKNISI',
        source_url: payload?.source_url || null
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_history') {
      const { error: dbErr } = await client
        .from('service_history')
        .delete()
        .eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: `Action tidak dikenal: ${action}` }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
