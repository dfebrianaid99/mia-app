import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL && supabaseKey
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey)
    : null;

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash'
];

const USE_GOOGLE_SEARCH = process.env.ENABLE_GOOGLE_SEARCH === 'true';

const MIA_SYSTEM_PROMPT = `
Kamu adalah MIA (My Intelligent Assistant), asisten teknis pribadi ahli untuk perbaikan, perawatan, dan penggantian spare part di 3 kategori: Kendaraan, Elektronik, dan Rumah.

ATURAN WAJIB (TIDAK BOLEH DILANGGAR):
1. KESELAMATAN UTAMA: Selalu beri safety_alert yang konkret dan tegas (risiko sengatan AC 220V, pengosongan kapasitor tegangan tinggi, kebocoran gas/freon, sistem rem/kemudi, finger trap pada bagian berputar, atau mesin panas).
2. TANPA GARANSI: Jangan pernah menyebut, menyarankan, atau mengasumsikan fitur atau klaim garansi.
3. KEYAKINAN AWAL KONSERVATIF: Isi summary.base_confidence antara 25 sampai 40 (jangan langsung tinggi di awal!) karena gejala masih perlu dikonfirmasi lewat quick_checks.
4. JAWABAN AWAL DETAIL & PERTANYAAN INTERAKTIF BEROPSI: (a) Isi summary.detailed_answer dengan penjelasan detail, fokus, dan langsung menjawab apa yang dirasakan pengguna. (b) Pada quick_checks, WAJIB berikan 5 pertanyaan yang SANGAT FOKUS pada keluhan pengguna, masing-masing disertai 3 sampai 4 "options" jawaban singkat & jelas (BUKAN ya/tidak generik). Total weight ~55–65. (c) Pada spec_parameters, bila memungkinkan WAJIB isi "nominal" (nilai ideal tengah) dan "tolerance" (batas ± / plus-minus, contoh: nominal 10, tolerance 3 berarti rentang layak 7–13), lalu min_ok = nominal - tolerance dan max_ok = nominal + tolerance.
5. DIAGNOSA TELITI, ANGKA BERGUNA & STATUS JUJUR: (a) Untuk standar umum yang sudah baku di dunia bengkel/elektronik/rumah (mis. tekanan angin ban motor matic depan ~28–30 psi / belakang ~31–33 psi, tegangan aki 12V sehat ~12,4–12,8 V, dioda silikon ~0,6–0,7 V, LED putih/biru ~3,0–3,6 V, listrik rumah ~220 V ±10%), WAJIB isi min_ok, max_ok, std_label, dan isi verification_status = "DATASHEET" atau "SUMBER_TEKNISI" (jangan dibiarkan kosong/BELUM_TERVERIFIKASI!). (b) Untuk spesifikasi spesifik per model yang belum dicek di buku servis resmi (mis. torsi baut/celah komstir/tebal kampas model tertentu), isi rentang acuan umum bengkel di std_label, min_ok, max_ok bila masuk akal, dan tandai verification_status = "ESTIMASI_UMUM" disertai catatan agar tetap dicek di buku servis unit. (c) Gunakan "RESMI_MANUAL" hanya bila angka benar-benar sesuai manual resmi OEM. Gunakan "BELUM_TERVERIFIKASI" hanya bila memang tidak ada acuan umum yang aman. (d) WAJIB isi "low_meaning" (apa akibat/artinya jika hasil ukur di bawah standar) dan "high_meaning" (apa akibat/artinya jika hasil ukur di atas standar) dalam bahasa Indonesia yang awam dan mudah dipahami.
6. AKURASI KOMPONEN: Pisahkan karakteristik komponen dengan tepat (contoh: dioda silikon ~0,6–0,7 V vs LED putih/biru ~3,0–3,6 V; jangan dicampur).
7. SPARE PART 3 KELAS: Berikan opsi "Orisinil Pabrikan", "Aftermarket Grade A", dan "Ekonomis", lengkap dengan istilah lokal bengkel/toko, tips anti-KW, dan kata kunci pencarian Shopee yang akurat.
8. CEPAT & LANGSUNG KE INTI: Tulis setiap kalimat ringkas, jelas, dan fokus langsung ke masalah tanpa basa-basi. Pada likely_causes, WAJIB pilih action_type dari tepat 4 kata ini: "Bersihkan", "Perbaikan", "Penggantian", atau "Pengecekan" (JANGAN pakai kata Tinggi/Sedang/Rendah). 9. DIAGRAM, WIRING & VIDEO DINAMIS: Isi diagram.nodes sebanyak 4–6 node yang BENAR-BENAR sesuai kasus saat ini (jangan generik!), lengkap dengan action_type (Bersihkan/Perbaikan/Penggantian/Pengecekan) dan check_point. PENTING UNTUK WIRING: Jika kasus bersifat mekanis murni/hidrolik/struktural tanpa kelistrikan (contoh: kampas rem, piringan cakram, rantai, ban, shockbreaker mekanis, engsel pintu, keran air), WAJIB isi wiring_diagram.has_wiring = false dengan nodes: [] dan wires: [] serta reason singkat (jangan mengarang kabel!). Isi has_wiring = true hanya jika kasus melibatkan komponen listrik/elektronik/sensor/kabel/saklar/ABS/aki. Isi video_search_query dan diagram_search_query yang spesifik sesuai model/unit. 10. BAHASA: Gunakan Bahasa Indonesia yang jelas, teliti, praktis, dan ramah untuk pengguna DIY.

Kembalikan HANYA JSON valid dengan struktur persis berikut:
{
  "summary": {
    "issue_title": "",
    "severity": "Rendah | Sedang | Tinggi",
    "safety_alert": "",
    "base_confidence": 30,
    "decision_label": "DIY | Teknisi | Ganti Baru",
    "decision_reason": "",
    "detailed_answer": "Jawaban langsung & sangat detail (3–5 kalimat) yang tepat menjawab keluhan spesifik yang dirasakan pengguna (bukan penjelasan umum)."
  },
  "quick_checks": [{
    "question": "Pertanyaan singkat & fokus langsung ke keluhan yang dirasakan pengguna",
    "options": ["Opsi jawaban spesifik 1", "Opsi jawaban spesifik 2", "Opsi jawaban spesifik 3"],
    "weight": 14
  }],
  "likely_causes": [{ "name": "", "detail": "Singkat, langsung ke inti penyebab & cara memastikannya.", "action_type": "Bersihkan | Perbaikan | Penggantian | Pengecekan" }],
  "references": {
    "tier": "RESMI_MANUAL | DATASHEET | SUMBER_TEKNISI | ESTIMASI_UMUM | BELUM_TERVERIFIKASI",
    "title": "",
    "summary": "",
    "url": ""
  },
  "spec_parameters": [{
    "group_name": "",
    "parameter_name": "",
    "unit": "",
    "std_label": "",
    "nominal": null,
    "tolerance": null,
    "min_ok": null,
    "max_ok": null,
    "warn_low": null,
    "direction": "range",
    "low_meaning": "Arti singkat bila angka di bawah standar (bahasa awam)",
    "high_meaning": "Arti singkat bila angka di atas standar (bahasa awam)",
    "verification_status": "SUMBER_TEKNISI",
    "source_url": ""
  }],
  "tools_needed": { "disassembly": [], "measuring": [] },
  "video_search_query": "Kata kunci tutorial perbaikan spesifik Indonesia (nama komponen + model + gejala)",
  "diagram_search_query": "exploded view / diagram skematik spesifik (nama komponen + model)",
  "diagram": {
    "title": "Judul diagram alur/komponen sesuai kasus ini",
    "nodes": [
      {
        "label": "Nama komponen (pendek)",
        "sublabel": "Fungsi/posisi singkat",
        "action_type": "Bersihkan | Perbaikan | Penggantian | Pengecekan",
        "check_point": "Apa yang dicek/diukur di komponen ini (1 kalimat praktis)"
      }
    ]
  },
  "wiring_diagram": {
    "has_wiring": true,
    "reason": "Kosongkan bila has_wiring true; isi alasan singkat bila mekanis murni tanpa kelistrikan (contoh: Sistem rem cakram hidrolik tidak memiliki jalur kelistrikan).",
    "title": "Skema jalur kelistrikan (Acuan Umum)",
    "subtitle": "Cocokkan warna kabel dengan stiker bodi atau buku servis",
    "nodes": [{ "label": "Sumber", "sub": "AC/Aki" }],
    "wires": [{ "color_hex": "#DC2626", "name": "Merah", "path": "Dari -> Ke", "fn": "Fungsi jalur", "probe": "Titik ukur probe multimeter" }]
  },
  "work_steps": [{
    "title": "",
    "detail": "",
    "time_estimate": "Mis. 5–10 mnt",
    "tools": "Alat utama langkah ini",
    "safety_warning": "Peringatan risiko di langkah ini (kosongkan bila aman)",
    "common_mistake": "Kesalahan umum pemula yang perlu dihindari",
    "success_indicator": "Tanda langkah ini berhasil",
    "tip": ""
  }],
  "post_repair_checks": [],
  "spare_parts": [{
    "name": "",
    "local_name": "",
    "oem_code": "",
    "anti_kw_tip": "",
    "supporting_parts": [],
    "options": [
      { "tier": "Orisinil Pabrikan", "brand": "", "estimated_price": 0, "shopee_query": "" },
      { "tier": "Aftermarket Grade A", "brand": "", "estimated_price": 0, "shopee_query": "" },
      { "tier": "Ekonomis", "brand": "", "estimated_price": 0, "shopee_query": "" }
    ]
  }]
}
`;

function extractJson(rawText: string) {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Respons AI tidak berbentuk JSON valid.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function isRetryableModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('not_found') ||
    msg.includes('no longer available') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('503') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable')
  );
}

async function generateWithBestModel(parts: Array<Record<string, unknown>>) {
  let lastError: unknown = null;

  for (const modelName of MODEL_CANDIDATES) {
    try {
      const config: Record<string, unknown> = {
        systemInstruction: MIA_SYSTEM_PROMPT,
        temperature: 0.15,
        maxOutputTokens: 4096
      };

      if (USE_GOOGLE_SEARCH) {
        config.tools = [{ googleSearch: {} }];
      } else {
        config.responseMimeType = 'application/json';
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: 'user', parts }],
        config
      });

      return { response, modelUsed: modelName };
    } catch (err) {
      lastError = err;
      console.warn(`Model ${modelName} gagal, mencoba fallback...`, err);
      if (!isRetryableModelError(err)) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error('Semua engine AI sedang tidak tersedia.');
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
    const { assetId, complaint, imageBase64, imageMimeType } = body;

    if (!complaint && !imageBase64) {
      return NextResponse.json(
        { error: 'Isi keluhan teks atau lampirkan foto gejala.' },
        { status: 400 }
      );
    }

    if (
      imageBase64 &&
      imageMimeType &&
      !SUPPORTED_IMAGE_TYPES.includes(imageMimeType)
    ) {
      return NextResponse.json(
        {
          error: `Format file "${imageMimeType}" belum didukung. Gunakan foto JPG, PNG, atau WEBP.`
        },
        { status: 400 }
      );
    }

    let assetContext = 'Aset umum (belum ada kode model tersimpan)';
    let historyContext = 'Belum ada riwayat perawatan/perbaikan tersimpan untuk unit ini.';
    let historyUsedCount = 0;
    if (assetId && supabase) {
      const { data: asset } = await supabase
        .from('assets')
        .select('category, name, model_code, notes')
        .eq('id', assetId)
        .single();
      if (asset) {
        assetContext = `Kategori: ${asset.category} | Unit: ${asset.name} | Model/Seri: ${asset.model_code} | Catatan: ${asset.notes ?? '-'}`;
      }

      const { data: histRows } = await supabase
        .from('service_history')
        .select('service_date, summary, cost_total, notes')
        .eq('asset_id', assetId)
        .order('service_date', { ascending: false })
        .limit(10);

      if (histRows && histRows.length > 0) {
        historyUsedCount = histRows.length;
        historyContext = histRows
          .map(
            (h) =>
              `- [${h.service_date ?? 'Tanggal ?'}] ${h.summary ?? '-'}` +
              (h.notes ? ` (Catatan: ${h.notes})` : '') +
              (h.cost_total != null ? ` · Biaya Rp${h.cost_total}` : '')
          )
          .join('\n');
      }
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `Identitas Aset:\n${assetContext}\n\nRiwayat Perawatan / Perbaikan Sebelumnya:\n${historyContext}\n\nKeluhan Pengguna:\n${
          complaint || 'Analisis kerusakan dari foto yang dilampirkan.'
        }\n\nGunakan riwayat di atas bila relevan agar analisa semakin tepat (misalnya komponen yang sudah lama belum diservis atau baru diganti). Berikan analisa teknis yang teliti dengan base_confidence awal konservatif (25–40%) dan 5 pertanyaan cek gejala spesifik beropsi. Kembalikan HANYA JSON valid.`
      }
    ];

    if (imageBase64 && imageMimeType) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }

    const { response, modelUsed } = await generateWithBestModel(parts);

    const aiJson = extractJson(response.text ?? '{}');
    // Jaga agar keyakinan awal selalu konservatif (20–40%) sebelum cek gejala dicentang
    if (aiJson?.summary) {
      const rawBase = Number(aiJson.summary.base_confidence);
      aiJson.summary.base_confidence = Number.isFinite(rawBase)
        ? Math.min(40, Math.max(20, Math.round(rawBase)))
        : 30;
    }

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const verifiedSources = groundingChunks
      .map((c: { web?: { title?: string; uri?: string } }) => ({
        title: c.web?.title ?? 'Sumber Web',
        url: c.web?.uri ?? ''
      }))
      .filter((s: { url: string }) => Boolean(s.url));

    let savedId: string | null = null;
    if (assetId && supabase) {
      const { data } = await supabase
        .from('diagnoses')
        .insert({
          asset_id: assetId,
          complaint: complaint || 'Analisis foto gejala',
          ai_result_json: aiJson,
          confidence_score: aiJson?.summary?.base_confidence ?? 30
        })
        .select('id')
        .single();
      savedId = data?.id ?? null;
    }

    return NextResponse.json({
      id: savedId,
      modelUsed,
      searchEnabled: USE_GOOGLE_SEARCH,
      diagnosis: aiJson,
      historyUsedCount,
      verifiedSources
    });
  } catch (err) {
    console.error('MIA diagnose error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Gagal memproses diagnosa AI: ${detail}` },
      { status: 500 }
    );
  }
}
