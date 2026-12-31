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

function mapOutcome(raw: unknown): 'Selesai' | 'Perlu Pantau' | 'Dirujuk' {
  const s = String(raw || '').toLowerCase();
  if (s.includes('rujuk') || s.includes('bengkel') || s.includes('teknisi')) return 'Dirujuk';
  if (s.includes('pantau')) return 'Perlu Pantau';
  return 'Selesai';
}

function mapDoneBy(raw: unknown): 'Sendiri' | 'Bengkel' {
  const s = String(raw || '').toLowerCase();
  return s.includes('bengkel') || s.includes('teknisi') ? 'Bengkel' : 'Sendiri';
}

function mapAssetStatus(raw: unknown): 'Terawat' | 'Perlu Cek' | 'Jatuh Tempo' | 'Diarsipkan' {
  const s = String(raw || '').toLowerCase();
  if (s.includes('arsip')) return 'Diarsipkan';
  if (s.includes('jatuh') || s.includes('tempo') || s.includes('telat')) return 'Jatuh Tempo';
  if (s.includes('cek') || s.includes('perlu')) return 'Perlu Cek';
  return 'Terawat';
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

    // === AUTO-SYNC PROTOTYPE v5.1 (AMAN: tanpa ubah tabel lama) ===
    if (action === 'sync_assets') {
      const items = Array.isArray(payload?.items) ? (payload.items as Record<string, unknown>[]) : [];
      const rows = items.map((u) => {
        const domain = u.domain === 'Elektronik' ? 'Elektronik' : 'Otomotif';
        return {
          category: domain === 'Otomotif' ? 'Kendaraan' : 'Elektronik',
          name: String(u.name || 'Unit'),
          model_code: String(u.code || u.model_code || '-'),
          notes: u.notes ? String(u.notes) : null,
          domain,
          year_label: u.year ? String(u.year) : null,
          status: mapAssetStatus(u.status),
          odometer_km: Number(u.km) || 0,
          km_history: Array.isArray(u.kmHistory) ? u.kmHistory : [],
          specs_json: { _mia_v5: true, raw: u },
          reminders_json: Array.isArray(u.reminders) ? u.reminders : []
        };
      });

      const delRes = await client.from('assets').delete().not('id', 'is', null);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('assets').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    if (action === 'sync_tools') {
      const items = Array.isArray(payload?.items) ? (payload.items as Record<string, unknown>[]) : [];
      const seen = new Set<string>();
      const rows = items
        .filter((t) => {
          const nm = String(t.name || '').trim();
          if (!nm || seen.has(nm.toLowerCase())) return false;
          seen.add(nm.toLowerCase());
          return true;
        })
        .map((t) => {
          const grp = t.group === 'ukur' ? 'ukur' : t.group === 'perlengkapan' ? 'perlengkapan' : 'alat';
          const st =
            t.status === 'Perlu Beli' ? 'Perlu Beli' : t.status === 'Rusak' ? 'Rusak' : 'Punya';
          return {
            name: String(t.name).trim(),
            category: grp === 'ukur' ? 'Alat Ukur' : 'Umum',
            owned: st === 'Punya',
            tab_group: grp,
            sub_cat: t.subCat ? String(t.subCat) : null,
            jenis: t.jenis ? String(t.jenis) : null,
            brand: t.brand ? String(t.brand) : null,
            code: t.code ? String(t.code) : null,
            size_label: t.size ? String(t.size) : null,
            unit_label: t.unit ? String(t.unit) : null,
            item_status: st,
            mode: t.mode === 'set' ? 'set' : 'satuan',
            set_items: { _mia_v5: true, raw: t },
            notes: t.notes ? String(t.notes) : null,
            updated_at: new Date().toISOString()
          };
        });

      const delRes = await client.from('toolbox').delete().not('id', 'is', null);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('toolbox').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    if (action === 'sync_history') {
      const items = Array.isArray(payload?.items) ? (payload.items as Record<string, unknown>[]) : [];
      const rows = items.map((l) => {
        const dateStr =
          typeof l.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.date)
            ? l.date
            : new Date().toISOString().slice(0, 10);
        return {
          asset_id: null,
          service_date: dateStr,
          action_taken: String(l.title || l.action_taken || 'Catatan'),
          part_used: l.parts ? String(l.parts) : l.part_used ? String(l.part_used) : null,
          brand_used: l.partBrand ? String(l.partBrand) : l.brand_used ? String(l.brand_used) : null,
          total_cost: 0,
          personal_tip: JSON.stringify({ _mia_v5: true, raw: l }),
          log_type: l.type === 'perbaikan' ? 'perbaikan' : 'perawatan',
          sub_kind: l.kind ? String(l.kind) : null,
          km_at_service: l.km ? String(l.km) : null,
          duration_label: l.duration ? String(l.duration) : null,
          next_due_label: l.nextDue ? String(l.nextDue) : null,
          symptom: l.symptom ? String(l.symptom) : null,
          finding: l.finding ? String(l.finding) : null,
          follow_up: l.followUp ? String(l.followUp) : null,
          outcome: mapOutcome(l.resultStatus || l.outcome),
          done_by: mapDoneBy(l.actor || l.done_by)
        };
      });

      const delRes = await client.from('service_history').delete().not('id', 'is', null);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('service_history').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    // === EXISTING ACTIONS (TETAP UTUH) ===
    if (action === 'create_asset') {
      const { data, error: dbErr } = await client
        .from('assets')
        .insert({
          category: payload.category,
          name: payload.name,
          model_code: payload.model_code || '-',
          notes: payload.notes || null,
          nameplate_url: payload.nameplate_url || null
        })
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'update_asset') {
      const updates: Record<string, unknown> = {};
      if (payload.category !== undefined) updates.category = payload.category;
      if (payload.name !== undefined) updates.name = payload.name;
      if (payload.model_code !== undefined) updates.model_code = payload.model_code;
      if (payload.notes !== undefined) updates.notes = payload.notes;
      if (payload.nameplate_url !== undefined) updates.nameplate_url = payload.nameplate_url;

      const { data, error: dbErr } = await client
        .from('assets')
        .update(updates)
        .eq('id', payload.id)
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'delete_asset') {
      const { error: dbErr } = await client.from('assets').delete().eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_tool') {
      const baseRow = {
        name: payload.name,
        category: payload.category || 'Umum',
        owned: Boolean(payload.owned)
      };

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
      const updates: Record<string, unknown> = {
        owned: Boolean(payload.owned),
        updated_at: new Date().toISOString()
      };
      if (payload.category !== undefined) updates.category = payload.category;
      const { data, error: dbErr } = await client
        .from('toolbox')
        .update(updates)
        .eq('id', payload.id)
        .select()
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'update_tool') {
      const updates: Record<string, unknown> = {
        name: payload.name,
        category: payload.category,
        owned: Boolean(payload.owned),
        updated_at: new Date().toISOString()
      };
      if (payload.image_url !== undefined) updates.image_url = payload.image_url;
      const withImg = await client
        .from('toolbox')
        .update(updates)
        .eq('id', payload.id)
        .select()
        .single();
      if (!withImg.error) {
        return NextResponse.json({ data: withImg.data });
      }
      if ('image_url' in updates) {
        delete updates.image_url;
        const retry = await client
          .from('toolbox')
          .update(updates)
          .eq('id', payload.id)
          .select()
          .single();
        if (retry.error) throw retry.error;
        return NextResponse.json({ data: { ...retry.data, image_url: payload.image_url } });
      }
      throw withImg.error;
    }

    if (action === 'delete_tool') {
      const { error: dbErr } = await client.from('toolbox').delete().eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    if (action === 'clear_toolbox') {
      const { error: dbErr } = await client.from('toolbox').delete().not('id', 'is', null);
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
      const { error: dbErr } = await client.from('shopping_list').delete().eq('id', payload.id);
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

    if (action === 'update_history') {
      const { data, error: dbErr } = await client
        .from('service_history')
        .update({
          asset_id: payload.asset_id || null,
          action_taken: payload.action_taken,
          part_used: payload.part_used || null,
          brand_used: payload.brand_used || null,
          total_cost: Number(payload.total_cost) || 0,
          personal_tip: payload.personal_tip || null,
          receipt_photo_url: payload.receipt_photo_url || null
        })
        .eq('id', payload.id)
        .select('*, assets(name, category)')
        .single();
      if (dbErr) throw dbErr;
      return NextResponse.json({ data });
    }

    if (action === 'save_spec') {
      const { error: dbErr } = await client.from('spec_references').insert({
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
      if (dbErr) {
        return NextResponse.json({ error: dbErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_history') {
      const { error: dbErr } = await client.from('service_history').delete().eq('id', payload.id);
      if (dbErr) throw dbErr;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: `Action tidak dikenal: ${action}` }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
