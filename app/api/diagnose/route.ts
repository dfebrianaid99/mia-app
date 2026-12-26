import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    : null;

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Urutan engine AI dari paling cerdas ke paling ringan (auto-fallback)
const MODEL_CANDIDATES = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite'
];

// Aktifkan Search Grounding hanya jika ENABLE_GOOGLE_SEARCH="true" di env Vercel
const USE_GOOGLE_SEARCH = process.env.ENABLE_GOOGLE_SEARCH === 'true';

const MIA_SYSTEM_PROMPT = `
Kamu adalah MIA (My Intelligent Assistant), asisten teknis pribadi ahli untuk perbaikan, perawatan, dan penggantian spare part di 3 kategori: Kendaraan, Elektronik, dan Rumah.

ATURAN WAJIB (TIDAK BOLEH DILANGGAR):
1. KESELAMATAN UTAMA: Selalu beri safety_alert yang konkret dan tegas (risiko sengatan AC 220V, pengosongan kapasitor tegangan tinggi, kebocoran gas/freon, sistem rem/kemudi, atau mesin panas).
2. TANPA GARANSI: Jangan pernah menyebut, menyarankan, atau mengasumsikan fitur atau klaim garansi.
3. DIAGNOSA SPESIFIK: Jangan beri jawaban generik. Sebutkan kemungkinan penyebab berurutan dari yang paling sering terjadi sampai lanjutan, lengkap dengan gejala pembeda dan langkah uji terukur.
4. ANTI-HALUSINASI: DILARANG mengarang angka torsi, resistansi, tegangan, atau kode part OEM. Jika tidak benar-benar yakin sesuai standar pabrikan/datasheet, wajib isi verification_status = "BELUM_TERVERIFIKASI" dan std_label = "Belum terverifikasi — cek buku servis / nameplate".
5. AKURASI KOMPONEN: Pisahkan karakteristik komponen dengan tepat (contoh: dioda silikon ~0,6–0,7 V vs LED putih/biru ~3,0–3,6 V; jangan dicampur).
6. SPARE PART 3 KELAS: Berikan opsi "Orisinil Pabrikan", "Aftermarket Grade A", dan "Ekonomis", lengkap dengan istilah lokal bengkel/toko, tips anti-KW, dan kata kunci pencarian Shopee yang akurat.
7. BAHASA: Gunakan Bahasa Indonesia yang jelas, praktis, dan ramah untuk pengguna DIY.

Kembalikan HANYA JSON valid dengan struktur persis berikut:
{
  "summary": {
    "issue_title": "",
    "severity": "Rendah | Sedang | Tinggi",
    "safety_alert": "",
    "base_confidence": 60,
    "decision_label": "DIY | Teknisi | Ganti Baru",
    "decision_reason": ""
  },
  "quick_checks": [{ "question": "", "weight": 15 }],
  "likely_causes": [{ "name": "", "detail": "", "probability": "Tinggi | Sedang | Rendah" }],
  "references": {
    "tier": "RESMI_MANUAL | DATASHEET | SUMBER_TEKNISI | BELUM_TERVERIFIKASI",
    "title": "",
    "summary": "",
    "url": ""
  },
  "spec_parameters": [{
    "group_name": "",
    "parameter_name": "",
    "unit": "",
    "std_label": "",
    "min_ok": null,
    "max_ok": null,
    "warn_low": null,
    "direction": "range",
    "verification_status": "BELUM_TERVERIFIKASI",
    "source_url": ""
  }],
  "tools_needed": { "disassembly": [], "measuring": [] },
  "work_steps": [{ "title": "", "detail": "", "tip": "" }],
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
        temperature: 0.2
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
    if (assetId && supabase) {
      const { data: asset } = await supabase
        .from('assets')
        .select('category, name, model_code, notes')
        .eq('id', assetId)
        .single();
      if (asset) {
        assetContext = `Kategori: ${asset.category} | Unit: ${asset.name} | Model/Seri: ${asset.model_code} | Catatan: ${asset.notes ?? '-'}`;
      }
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `Identitas Aset:\n${assetContext}\n\nKeluhan Pengguna:\n${
          complaint || 'Analisis kerusakan dari foto yang dilampirkan.'
        }\n\nBerikan analisa teknis lengkap dan kembalikan HANYA JSON valid.`
      }
    ];

    if (imageBase64 && imageMimeType) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }

    const { response, modelUsed } = await generateWithBestModel(parts);

    const aiJson = extractJson(response.text ?? '{}');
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
          confidence_score: aiJson?.summary?.base_confidence ?? 60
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
