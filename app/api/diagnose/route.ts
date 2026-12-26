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

const MIA_SYSTEM_PROMPT = `
Kamu adalah MIA (My Intelligent Assistant), asisten teknis pribadi untuk Kendaraan, Elektronik, dan Rumah.
ATURAN WAJIB:
1. Utamakan KESELAMATAN pertama kali (risiko listrik AC 220V, kapasitor tegangan tinggi, freon/gas, rem, kemudi).
2. Jangan pernah membahas atau mengasumsikan fitur garansi.
3. Cari referensi teknis pemecahan masalah yang spesifik (service manual, kode error, datasheet, katalog e-parts), bukan hanya beranda umum pabrikan.
4. DILARANG mengarang angka teknis atau kode part OEM. Jika tidak ditemukan dari sumber tepercaya, isi verification_status = "BELUM_TERVERIFIKASI" dan std_label = "Belum terverifikasi — cek buku servis / nameplate".
5. Bedakan komponen dengan benar (mis. dioda silikon ~0,6–0,7 V vs LED putih/biru ~3,0–3,6 V).
6. Jawab HANYA dalam format JSON valid:
{
  "summary": { "issue_title": "", "severity": "Rendah | Sedang | Tinggi", "safety_alert": "", "base_confidence": 55, "decision_label": "DIY | Teknisi | Ganti Baru", "decision_reason": "" },
  "quick_checks": [{ "question": "", "weight": 15 }],
  "likely_causes": [{ "name": "", "detail": "", "probability": "Tinggi | Sedang | Rendah" }],
  "references": { "tier": "RESMI_MANUAL | DATASHEET | SUMBER_TEKNISI | BELUM_TERVERIFIKASI", "title": "", "summary": "", "url": "" },
  "spec_parameters": [{ "group_name": "", "parameter_name": "", "unit": "", "std_label": "", "min_ok": null, "max_ok": null, "warn_low": null, "direction": "range", "verification_status": "BELUM_TERVERIFIKASI", "source_url": "" }],
  "tools_needed": { "disassembly": [], "measuring": [] },
  "work_steps": [{ "title": "", "detail": "", "tip": "" }],
  "post_repair_checks": [],
  "spare_parts": [{ "name": "", "local_name": "", "oem_code": "", "anti_kw_tip": "", "supporting_parts": [], "options": [{ "tier": "Orisinil Pabrikan", "brand": "", "estimated_price": 0, "shopee_query": "" }, { "tier": "Aftermarket Grade A", "brand": "", "estimated_price": 0, "shopee_query": "" }, { "tier": "Ekonomis", "brand": "", "estimated_price": 0, "shopee_query": "" }] }]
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
    throw new Error('Respons AI tidak berbentuk JSON.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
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

    if (imageBase64 && imageMimeType && !SUPPORTED_IMAGE_TYPES.includes(imageMimeType)) {
      return NextResponse.json(
        { error: `Format file "${imageMimeType}" belum didukung. Gunakan foto JPG, PNG, atau WEBP.` },
        { status: 400 }
      );
    }

    let assetContext = 'Aset umum';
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
        text: `Identitas Aset:\n${assetContext}\n\nKeluhan Pengguna:\n${complaint || 'Analisis kerusakan dari foto yang dilampirkan.'}\n\nKembalikan hasil diagnosa dalam JSON valid tanpa teks tambahan di luar JSON.`
      }
    ];

    if (imageBase64 && imageMimeType) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }

    const response = await ai.models.generateContent({
      model:'gemini-3.5-flash-lite',
 ,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: MIA_SYSTEM_PROMPT,
        tools: [{ googleSearch: {} }],
        temperature: 0.2
      }
    });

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
          confidence_score: aiJson?.summary?.base_confidence ?? 55
        })
        .select('id')
        .single();
      savedId = data?.id ?? null;
    }

    return NextResponse.json({ id: savedId, diagnosis: aiJson, verifiedSources });
  } catch (err) {
    console.error('MIA diagnose error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Gagal memproses diagnosa AI: ${detail}` },
      { status: 500 }
    );
  }
}
