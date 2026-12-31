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

async function getAuthedUser(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  if (!token) return { user: null, error: 'Belum login.' };

  const { client, error } = getServerSupabase();
  if (!client) return { user: null, error: error || 'Supabase belum siap.' };

  const { data, error: authErr } = await client.auth.getUser(token);
  if (authErr || !data?.user) {
    return { user: null, error: 'Sesi login berakhir. Silakan masuk ulang.' };
  }
  return { user: data.user, client, error: null };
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

export async function GET(req: NextRequest) {
  const auth = await getAuthedUser(req);
  if (!auth.user || !auth.client) {
    return NextResponse.json(
      {
        connected: false,
        unauthorized: true,
        error: auth.error,
        assets: [],
        toolbox: [],
        shopping_list: [],
        service_history: []
      },
      { status: 401 }
    );
  }

  const client = auth.client;
  const userId = auth.user.id;

  try {
    const [assetsRes, toolboxRes, shopRes, histRes] = await Promise.all([
      client
        .from('assets')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client.from('toolbox').select('*').eq('user_id', userId).order('category'),
      client
        .from('shopping_list')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from('service_history')
        .select('*, assets(name, category)')
        .eq('user_id', userId)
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
      user: { id: userId, email: auth.user.email },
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
  const auth = await getAuthedUser(req);
  if (!auth.user || !auth.client) {
    return NextResponse.json(
      { unauthorized: true, error: auth.error || 'Belum login.' },
      { status: 401 }
    );
  }

  const client = auth.client;
  const userId = auth.user.id;

  try {
    const body = await req.json();
    const { action, payload } = body as { action: string; payload: Record<string, unknown> };

    if (action === 'sync_assets') {
      const items = Array.isArray(payload?.items)
        ? (payload.items as Record<string, unknown>[])
        : [];
      const rows = items.map((u) => {
        const domain = u.domain === 'Elektronik' ? 'Elektronik' : 'Otomotif';
        return {
          user_id: userId,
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

      const delRes = await client.from('assets').delete().eq('user_id', userId);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('assets').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    if (action === 'sync_tools') {
      const items = Array.isArray(payload?.items)
        ? (payload.items as Record<string, unknown>[])
        : [];
      const seen = new Set<string>();
      const rows = items
        .filter((t) => {
          const nm = String(t.name || '').trim();
          if (!nm || seen.has(nm.toLowerCase())) return false;
          seen.add(nm.toLowerCase());
          return true;
        })
        .map((t) => {
          const grp =
            t.group === 'ukur' ? 'ukur' : t.group === 'perlengkapan' ? 'perlengkapan' : 'alat';
          const st =
            t.status === 'Perlu Beli' ? 'Perlu Beli' : t.status === 'Rusak' ? 'Rusak' : 'Punya';
          return {
            user_id: userId,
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

      const delRes = await client.from('toolbox').delete().eq('user_id', userId);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('toolbox').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    if (action === 'sync_history') {
      const items = Array.isArray(payload?.items)
        ? (payload.items as Record<string, unknown>[])
        : [];
      const rows = items.map((l) => {
        const dateStr =
          typeof l.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.date)
            ? l.date
            : new Date().toISOString().slice(0, 10);
        return {
          user_id: userId,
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

      const delRes = await client.from('service_history').delete().eq('user_id', userId);
      if (delRes.error) throw delRes.error;
      if (rows.length > 0) {
        const insRes = await client.from('service_history').insert(rows).select();
        if (insRes.error) throw insRes.error;
        return NextResponse.json({ ok: true, count: rows.length, data: insRes.data });
      }
      return NextResponse.json({ ok: true, count: 0, data: [] });
    }

    return NextResponse.json({ error: `Action tidak dikenal: ${action}` }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
