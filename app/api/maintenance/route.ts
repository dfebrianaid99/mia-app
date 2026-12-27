import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || ''
});

const MODEL_CANDIDATES = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite'
];

const SYSTEM_INSTRUCTION = `Kamu adalah MIA (My Intelligent Assistant), perencana jadwal perawatan khusus KENDARAAN (motor/mobil).
Berdasarkan identitas kendaraan dan riwayat servis sebelumnya dari Supabase, buat jadwal perawatan rutin yang praktis, aman, dan realistis untuk kondisi pemakaian harian di Indonesia.

ATURAN WAJIB:
1. KHUSUS KENDARAAN: Fokus pada pengecekan, perawatan, dan penggantian berkala kendaraan (oli mesin, oli gardan/transmisi, servis CVT/rantai, kampas rem, minyak rem, filter udara, busi, tekanan ban, aki, komstir/kaki-kaki, coolant jika ada).
2. TANPA GARANSI: Jangan pernah menyebut, menyarankan, atau mengasumsikan fitur/klaim garansi.
3. KESELAMATAN UTAMA: Cantumkan 1 safety_note penting (rem, kemudi, bagian berputar/finger trap, mesin panas).
4. BACA RIWAYAT: Jika ada riwayat servis terakhir untuk suatu komponen, cantumkan tanggal & ringkasannya pada "last_done". Jika belum ada riwayatnya, tulis "Belum tercatat di Riwayat".
5. BAHASA & FORMAT: Bahasa Indonesia yang jelas. Kembalikan HANYA JSON valid dengan struktur persis:
{
  "summary": "Ringkasan kondisi perawatan kendaraan saat ini (1-2 kalimat).",
  "safety_note": "Peringatan keselamatan utama saat perawatan.",
  "items": [
    {
      "task": "Nama item perawatan (contoh: Ganti Oli Mesin)",
      "interval": "Mis. Tiap 2.000–3.000 km / 2–3 bulan",
      "last_done": "Tanggal & catatan dari riwayat, atau 'Belum tercatat di Riwayat'",
      "next_action": "Tindakan praktis selanjutnya",
      "priority": "Wajib | Disarankan | Cek Rutin",
      "notes": "Catatan singkat / gejala yang perlu diwaspadai"
    }
  ]
}`;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function extractJson(text: string) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Respons AI tidak mengandung format JSON yang valid.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function generateWithFallback(promptText: string) {
  let lastError: unknown = null;
  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      });
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Semua model Gemini tidak tersedia saat ini.');
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum diatur di Environment Variables Vercel.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { assetId } = body as { assetId?: string };

    if (!assetId) {
      return NextResponse.json(
        { error: 'Pilih aset kendaraan terlebih dahulu.' },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Supabase belum terkonfigurasi di server.' },
        { status: 500 }
      );
    }

    const { data: asset, error: assetErr } = await supabase
      .from('assets')
      .select('id, category, name, model_code, notes')
      .eq('id', assetId)
      .single();

    if (assetErr || !asset) {
      return NextResponse.json(
        { error: 'Data kendaraan tidak ditemukan di Supabase.' },
        { status: 404 }
      );
    }

    if (asset.category !== 'Kendaraan') {
      return NextResponse.json(
        {
          error:
            'Fitur Jadwal Perawatan AI hanya tersedia untuk kategori Kendaraan.'
        },
        { status: 400 }
      );
    }

    const { data: histRows } = await supabase
      .from('service_history')
      .select('service_date, summary, cost_total, notes')
      .eq('asset_id', assetId)
      .order('service_date', { ascending: false })
      .limit(20);

    const historyText =
      histRows && histRows.length > 0
        ? histRows
            .map(
              (h) =>
                `- [${h.service_date ?? 'Tanggal ?'}] ${h.summary ?? '-'}` +
                (h.notes ? ` (Catatan: ${h.notes})` : '') +
                (h.cost_total != null ? ` · Biaya Rp${h.cost_total}` : '')
            )
            .join('\n')
        : 'Belum ada riwayat servis tercatat untuk kendaraan ini.';

    const promptText = `Tanggal hari ini: ${new Date().toISOString().slice(0, 10)}\n\nIDENTITAS KENDARAAN:\nUnit: ${asset.name}\nModel/Seri: ${asset.model_code}\nCatatan: ${asset.notes ?? '-'}\n\nRIWAYAT SERVIS DARI SUPABASE (${histRows?.length ?? 0} catatan):\n${historyText}\n\nBuatkan 6 sampai 8 item jadwal perawatan berkala kendaraan yang paling relevan. Kembalikan HANYA JSON valid.`;

    const { response, modelUsed } = await generateWithFallback(promptText);
    const schedule = extractJson(response.text ?? '{}');

    return NextResponse.json({
      schedule,
      historyUsedCount: histRows?.length ?? 0,
      modelUsed
    });
  } catch (err) {
    console.error('MIA maintenance schedule error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Gagal membuat jadwal perawatan AI: ${detail}` },
      { status: 500 }
    );
  }
}
