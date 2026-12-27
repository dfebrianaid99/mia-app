import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || ''
});

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash'
];

const SYSTEM_INSTRUCTION = `Kamu adalah MIA (My Intelligent Assistant), asisten teknis pribadi yang ahli di 3 bidang: Kendaraan, Elektronik, dan Rumah.
Kamu sedang melanjutkan obrolan tanya-jawab setelah analisa diagnosa awal diberikan kepada pengguna.

ATURAN WAJIB:
1. KESELAMATAN UTAMA: Selalu ingatkan bahaya yang relevan (AC 220V, kapasitor tegangan tinggi, gas/freon, sistem rem/kemudi, bagian berputar, mesin panas).
2. TANPA GARANSI: Jangan pernah menyebut atau menyarankan fitur maupun klaim garansi.
3. JAWAB SPESIFIK & PRAKTIS: Langsung hubungkan jawabanmu dengan kondisi terbaru yang diceritakan pengguna, hasil diagnosa awal, dan riwayat servis unit (bila ada).
4. JUJUR SOAL ANGKA: Hanya sebut angka pasti jika standar umum baku atau diketahui pasti (contoh: dioda silikon ~0,6–0,7 V vs LED putih/biru ~3,0–3,6 V; tegangan aki 12V sehat ~12,4–12,8 V). Jika spesifik per model dan tidak pasti, sebut sebagai estimasi umum dan sarankan cek buku servis/nameplate.
5. BAHASA: Bahasa Indonesia yang ramah, ringkas, dan mudah dipahami pemula DIY. Jawab dalam format teks biasa rapi (maksimal ~2–4 paragraf atau poin singkat).`;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

async function generateWithFallback(
  promptText: string,
  imageBase64?: string | null,
  imageMimeType?: string | null
) {
  const parts: Array<Record<string, unknown>> = [{ text: promptText }];
  if (imageBase64 && imageMimeType && SUPPORTED_IMAGE_TYPES.includes(imageMimeType)) {
    parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
  }
  let lastError: unknown = null;
  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.25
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
    const {
      mode = 'chat',
      category = 'Kendaraan',
      assetId,
      complaint = '',
      diagnosisSummary = '',
      chatHistory = [],
      question = '',
      checkedSymptoms = [],
      likelyCauses = [],
      imageBase64 = null,
      imageMimeType = null
    } = body as {
      mode?: 'chat' | 'symptom_recheck';
      category?: string;
      assetId?: string;
      complaint?: string;
      diagnosisSummary?: string;
      chatHistory?: Array<{ role: 'user' | 'assistant'; text: string }>;
      question?: string;
      checkedSymptoms?: string[];
      likelyCauses?: string[];
      imageBase64?: string | null;
      imageMimeType?: string | null;
    };

    if (mode === 'symptom_recheck') {
      const checkedList = (checkedSymptoms || []).filter(Boolean);
      if (checkedList.length === 0) {
        return NextResponse.json({ recheck: null });
      }
      const recheckPrompt = `Kamu adalah MIA (asisten teknis cepat & teliti untuk ${category}).
Keluhan awal: ${complaint || '-'}
Ringkasan diagnosa: ${diagnosisSummary || '-'}
Jawaban interaktif pengguna (gabungkan SEMUA jawaban ini untuk menarik kesimpulan paling akurat):
${checkedList.map((s) => `- ${s}`).join('\n')}

Berikan respon langsung yang menggabungkan seluruh jawaban pengguna.
WAJIB pilih "action" dari tepat 4 kata ini: "Bersihkan", "Perbaikan", "Penggantian", atau "Pengecekan" (JANGAN pakai kata Tinggi/Sedang/Rendah).
Jangan pernah menyebut garansi. Kembalikan HANYA JSON valid:
{
  "focus_cause": "Diagnosa / komponen paling mengarah saat ini",
  "action": "Bersihkan | Perbaikan | Penggantian | Pengecekan",
  "reason": "Penjelasan detail namun langsung ke inti berdasarkan semua jawaban pengguna (2–3 kalimat)",
  "immediate_step": "Langkah praktis konkret yang bisa langsung dikerjakan sekarang (1 kalimat)"
}`;
      let lastErr: unknown = null;
      for (const model of MODEL_CANDIDATES) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: recheckPrompt }] }],
            config: {
              responseMimeType: 'application/json',
              temperature: 0.15,
              maxOutputTokens: 900
            }
          });
          const raw = (response.text ?? '{}')
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/```\s*$/i, '')
            .trim();
          const s = raw.indexOf('{');
          const e = raw.lastIndexOf('}');
          let parsed: Record<string, string> = {};
          if (s !== -1 && e !== -1) {
            try {
              parsed = JSON.parse(raw.slice(s, e + 1));
            } catch {
              parsed = {
                focus_cause: 'Hasil Analisa Lanjutan',
                action: 'Pengecekan',
                reason: raw.replace(/[{}"`]/g, '').trim().slice(0, 320),
                immediate_step: 'Lanjutkan pemeriksaan sesuai catatan di atas.'
              };
            }
          } else {
            parsed = {
              focus_cause: 'Hasil Analisa Lanjutan',
              action: 'Pengecekan',
              reason: raw.slice(0, 320),
              immediate_step: 'Lanjutkan pemeriksaan sesuai catatan di atas.'
            };
          }
          if (!parsed.focus_cause) parsed.focus_cause = 'Fokus Pemeriksaan Utama';
          if (!parsed.action) parsed.action = 'Pengecekan';
          return NextResponse.json({ recheck: parsed, modelUsed: model });
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr ?? new Error('Gagal menjalankan analisa gejala real-time.');
    }

    const q = String(question || '').trim();
    if (!q && !imageBase64) {
      return NextResponse.json(
        { error: 'Tulis pertanyaan lanjutan atau lampirkan foto komponen terlebih dahulu.' },
        { status: 400 }
      );
    }

    let assetContext = `Kategori: ${category} (unit umum belum tersimpan)`;
    let historyContext = 'Belum ada riwayat perawatan/perbaikan tersimpan untuk unit ini.';
    let historyUsedCount = 0;

    const supabase = getSupabase();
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

    const transcript = (Array.isArray(chatHistory) ? chatHistory.slice(-8) : [])
      .map((m) => `${m.role === 'user' ? 'Pengguna' : 'MIA'}: ${m.text}`)
      .join('\n');

    const promptText = [
      `IDENTITAS UNIT:\n${assetContext}`,
      `RIWAYAT PERAWATAN/PERBAIKAN TERAKHIR:\n${historyContext}`,
      `KELUHAN AWAL:\n${complaint || '-'}`,
      `RINGKASAN DIAGNOSA AWAL:\n${diagnosisSummary || '-'}`,
      transcript ? `PERCAKAPAN SEBELUMNYA:\n${transcript}` : '',
      `PERTANYAAN LANJUTAN PENGGUNA:\n${q}`
    ]
      .filter(Boolean)
      .join('\n\n');

    const { response, modelUsed } = await generateWithFallback(promptText, imageBase64, imageMimeType);
    const answer = (response.text ?? '').trim();

    if (!answer) {
      throw new Error('Respons AI kosong, coba ulangi pertanyaan.');
    }

    return NextResponse.json({
      answer,
      modelUsed,
      historyUsedCount
    });
  } catch (err) {
    console.error('MIA follow-up chat error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Gagal memproses tanya-jawab lanjutan: ${detail}` },
      { status: 500 }
    );
  }
}
