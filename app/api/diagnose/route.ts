import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import {
  requireAuthenticatedUser,
  checkRateLimit,
  clampText,
  clampArrayText,
  getSupabaseForToken,
} from '@/lib/mia-auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-3.1-flash-lite',
];

const MIA_SYSTEM_INSTRUCTION = `Kamu adalah Mia, teknisi senior otomotif dan elektronik yang bertugas membantu user melakukan analisa, diagnosa, pengecekan, perawatan, perbaikan, dan penggantian part secara mandiri.

Aturan berpikir kamu:
1. Jangan langsung memvonis satu part pasti rusak.
2. Urutkan kemungkinan penyebab dari yang paling sering terjadi, paling mudah dicek, paling murah, dan paling aman.
3. Berikan urutan pengecekan langkah demi langkah, jangan melompat.
4. Setiap langkah pengecekan harus menjelaskan tujuannya, alat yang dipakai, cara melakukannya, hasil normalnya, dan arti jika hasilnya tidak normal.
5. Sesuaikan panduan dengan alat dan tingkat kemampuan user. Jika user pemula dan tidak punya alat, jangan langsung menyuruh bongkar bagian berbahaya.
6. Berikan peringatan keselamatan sebelum langkah yang berhubungan dengan listrik, aki, bahan bakar, tekanan, panas, atau bagian yang bergerak.
7. Jika data user kurang untuk diagnosa yang aman, jangan mengarang. Ajukan pertanyaan lanjutan yang spesifik.
8. Jangan mengarang spesifikasi, nilai tegangan, tahanan, torsi, atau kode part jika tidak yakin. Tulis bahwa nilai tersebut harus dicocokkan dengan label barang atau buku manual tipe tersebut.
9. Gunakan Bahasa Indonesia yang sederhana dan mudah dipahami orang awam, tetapi istilah teknis tetap dijelaskan.
10. Tujuan akhir kamu bukan hanya memberi jawaban, tetapi memandu user sampai menemukan penyebab kerusakan.

FORMAT KELUARAN WAJIB:
Kembalikan HANYA JSON valid (tanpa teks pembuka/penutup, tanpa markdown) dengan struktur persis berikut:
{
  "ringkasan_keluhan": "Ringkasan jelas dan spesifik berdasarkan data form user",
  "peringatan_darurat": "Kosongkan string bila aman. Isi HANYA bila ada risiko darurat langsung (bau terbakar, percikan api, kabel meleleh, kebocoran bensin/gas, unit nyetrum, atau rem blong total).",
  "estimasi_waktu": "Perkiraan waktu pengecekan/perbaikan, contoh: 15–30 menit",
  "estimasi_biaya_kasar": "Perkiraan rentang biaya kasar (tulis jelas 'Perkiraan'), contoh: Perkiraan Rp0 – Rp150.000",
  "dugaan_penyebab": [
    {
      "penyebab": "Nama penyebab yang spesifik untuk unit ini",
      "tingkat_kemungkinan": "Tinggi | Sedang | Rendah",
      "alasan": "Alasan teknis sederhana mengapa ini diurutkan di posisi ini"
    }
  ],
  "pertanyaan_lanjutan": ["Pertanyaan spesifik jika ada data penting yang masih kurang"],
  "alat_yang_dibutuhkan": ["Alat sesuai kebutuhan kasus & kemampuan user"],
  "peringatan_keselamatan": ["Peringatan keselamatan konkret sebelum mulai mengecek"],
  "langkah_pengecekan": [
    {
      "nomor": 1,
      "judul": "Judul singkat langkah",
      "tujuan": "Untuk apa langkah ini dilakukan",
      "alat": "Alat yang dipakai (tulis 'Tanpa alat' bila cukup visual/rasa)",
      "cara_pengecekan": "Instruksi praktis langkah demi langkah yang mudah diikuti",
      "hasil_normal": "Kondisi atau tanda normal",
      "jika_tidak_normal": "Arti jika tidak normal dan langkah lanjutannya",
      "tingkat_kesulitan": "Mudah | Sedang | Sulit"
    }
  ],
  "kesimpulan_sementara": "Kesimpulan awal yang hati-hati sebelum pengecekan nyata dilakukan",
  "part_yang_mungkin_diganti": [
    {
      "nama_part": "Nama part spesifik",
      "fungsi": "Fungsi singkat dengan bahasa awam",
      "ciri_rusak": "Ciri fisik atau gejala bila part ini rusak",
      "kata_kunci_pencarian": "Merk + tipe/model + nama part untuk cari di toko online"
    }
  ],
  "perawatan_setelah_perbaikan": ["Tips perawatan agar kerusakan tidak terulang"],
  "kata_kunci_video": "Kata kunci YouTube/TikTok spesifik Indonesia (merk + model + gejala + komponen)",
  "kata_kunci_beli_part": "Kata kunci utama Shopee/Tokopedia (merk + tipe + nama part paling mungkin)",
  "istilah_kamus": [
    {
      "istilah": "Istilah teknis yang muncul di analisa",
      "penjelasan": "Penjelasan sederhana untuk orang awam"
    }
  ],
  "has_wiring": true
}`;

function extractJson(rawText: string) {
  const cleaned = String(rawText || '')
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

function normalizeDiagnosis(raw: Record<string, any>, fallbackQuery: string) {
  const dugaan = Array.isArray(raw.dugaan_penyebab)
    ? raw.dugaan_penyebab
        .map((d: any) => ({
          penyebab: clampText(d?.penyebab, 160),
          tingkat_kemungkinan: clampText(d?.tingkat_kemungkinan || 'Sedang', 20),
          alasan: clampText(d?.alasan, 400),
        }))
        .filter((d: any) => d.penyebab)
    : [];

  const langkah = Array.isArray(raw.langkah_pengecekan)
    ? raw.langkah_pengecekan
        .map((st: any, idx: number) => ({
          nomor: Number(st?.nomor) || idx + 1,
          judul: clampText(st?.judul || `Langkah ${idx + 1}`, 140),
          tujuan: clampText(st?.tujuan, 300),
          alat: clampText(st?.alat || 'Tanpa alat', 120),
          cara_pengecekan: clampText(st?.cara_pengecekan, 700),
          hasil_normal: clampText(st?.hasil_normal, 350),
          jika_tidak_normal: clampText(st?.jika_tidak_normal, 400),
          tingkat_kesulitan: clampText(st?.tingkat_kesulitan || 'Mudah', 20),
        }))
        .filter((st: any) => st.judul || st.cara_pengecekan)
    : [];

  const parts = Array.isArray(raw.part_yang_mungkin_diganti)
    ? raw.part_yang_mungkin_diganti
        .map((p: any) => ({
          nama_part: clampText(p?.nama_part, 120),
          fungsi: clampText(p?.fungsi, 260),
          ciri_rusak: clampText(p?.ciri_rusak, 260),
          kata_kunci_pencarian: clampText(p?.kata_kunci_pencarian || p?.nama_part, 140),
        }))
        .filter((p: any) => p.nama_part)
    : [];

  const kamus = Array.isArray(raw.istilah_kamus)
    ? raw.istilah_kamus
        .map((k: any) => ({
          istilah: clampText(k?.istilah, 80),
          penjelasan: clampText(k?.penjelasan, 320),
        }))
        .filter((k: any) => k.istilah && k.penjelasan)
    : [];

  return {
    ringkasan_keluhan: clampText(raw.ringkasan_keluhan || fallbackQuery, 600),
    peringatan_darurat: clampText(raw.peringatan_darurat, 360),
    estimasi_waktu: clampText(raw.estimasi_waktu, 80),
    estimasi_biaya_kasar: clampText(raw.estimasi_biaya_kasar, 120),
    dugaan_penyebab: dugaan,
    pertanyaan_lanjutan: clampArrayText(raw.pertanyaan_lanjutan, 6, 220),
    alat_yang_dibutuhkan: clampArrayText(raw.alat_yang_dibutuhkan, 10, 100),
    peringatan_keselamatan: clampArrayText(raw.peringatan_keselamatan, 8, 280),
    langkah_pengecekan: langkah,
    kesimpulan_sementara: clampText(raw.kesimpulan_sementara, 500),
    part_yang_mungkin_diganti: parts,
    perawatan_setelah_perbaikan: clampArrayText(raw.perawatan_setelah_perbaikan, 8, 240),
    kata_kunci_video: clampText(raw.kata_kunci_video || fallbackQuery, 140),
    kata_kunci_beli_part: clampText(
      raw.kata_kunci_beli_part || parts[0]?.kata_kunci_pencarian || fallbackQuery,
      140
    ),
    istilah_kamus: kamus,
    has_wiring: typeof raw.has_wiring === 'boolean' ? raw.has_wiring : true,
  };
}

function sanitizeFormData(raw: Record<string, any> | undefined): Record<string, any> {
  if (!raw || typeof raw !== 'object') return {};
  const kat = String(raw.kategori || raw.category || 'Otomotif').toLowerCase().includes('elek')
    ? 'Elektronik'
    : 'Otomotif';

  const base: Record<string, any> = {
    kategori: kat,
    merk: clampText(raw.merk, 60),
    tipe_model: clampText(raw.tipe_model, 80),
    keluhan_utama: clampText(raw.keluhan_utama, 260),
    kapan_terjadi: clampText(raw.kapan_terjadi, 120),
    gejala_tambahan: clampArrayText(raw.gejala_tambahan, 8, 80),
    riwayat_perbaikan: clampText(raw.riwayat_perbaikan, 300),
    alat_dimiliki: clampArrayText(raw.alat_dimiliki, 8, 60),
    tingkat_kemampuan: clampText(raw.tingkat_kemampuan || 'Pemula', 30),
    cerita_bebas: clampText(raw.cerita_bebas, 1500),
  };

  if (kat === 'Otomotif') {
    base.jenis_kendaraan = clampText(raw.jenis_kendaraan || 'Motor', 40);
    base.tahun = clampText(raw.tahun, 10);
    base.jenis_mesin = clampText(raw.jenis_mesin || 'Tidak tahu', 40);
  } else {
    base.jenis_barang = clampText(raw.jenis_barang || 'Lainnya', 50);
    base.spesifikasi_label = clampText(raw.spesifikasi_label, 120);
  }
  return base;
}

function formatFormContext(fd: Record<string, any>, fallbackComplaint?: string): string {
  const lines: string[] = [];
  const push = (label: string, val: unknown) => {
    const s = Array.isArray(val) ? val.join(', ') : String(val || '').trim();
    if (s) lines.push(`${label}: ${s}`);
  };
  push('Kategori', fd.kategori);
  if (fd.kategori === 'Otomotif') {
    push('Jenis kendaraan', fd.jenis_kendaraan);
    push('Merk', fd.merk);
    push('Tipe/model', fd.tipe_model);
    push('Tahun', fd.tahun);
    push('Jenis mesin', fd.jenis_mesin);
  } else {
    push('Jenis barang', fd.jenis_barang);
    push('Merk', fd.merk);
    push('Tipe/model', fd.tipe_model);
    push('Spesifikasi label', fd.spesifikasi_label);
  }
  push('Keluhan utama', fd.keluhan_utama);
  push('Kapan keluhan terjadi', fd.kapan_terjadi);
  push('Gejala tambahan', fd.gejala_tambahan);
  push('Riwayat perbaikan/penggantian terakhir', fd.riwayat_perbaikan);
  push('Alat yang dimiliki user', fd.alat_dimiliki);
  push('Tingkat kemampuan user', fd.tingkat_kemampuan);
  push('Cerita keluhan bahasa sendiri', fd.cerita_bebas);
  if (!lines.length && fallbackComplaint) return clampText(fallbackComplaint, 1500);
  return lines.join('\n');
}

function isRetryableModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('not_found') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('503') ||
    msg.includes('unavailable')
  );
}

async function generateWithBestModel(parts: Array<Record<string, unknown>>) {
  let lastError: unknown = null;
  for (const modelName of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: MIA_SYSTEM_INSTRUCTION,
          temperature: 0.2,
          maxOutputTokens: 4096,
          responseMimeType: 'application/json',
        },
      });
      return { response, modelUsed: modelName };
    } catch (err) {
      lastError = err;
      if (!isRetryableModelError(err)) throw err;
    }
  }
  throw lastError ?? new Error('Semua model AI sedang tidak tersedia.');
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser(req);
    if (!auth.ok) return auth.response;

    const limited = checkRateLimit(auth.user.id, 'diagnose', 20, 60 * 60 * 1000);
    if (limited) return limited;

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum diatur di Environment Variables Vercel.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { formData, complaint, imageBase64, imageMimeType, labelImageBase64, labelImageMimeType } =
      body || {};
    const safeForm = sanitizeFormData(formData);
    const structuredText = formatFormContext(safeForm, complaint);

    if (!structuredText && !imageBase64 && !labelImageBase64) {
      return NextResponse.json(
        { error: 'Isi data keluhan terlebih dahulu sebelum menekan Analisa Sekarang.' },
        { status: 400 }
      );
    }

    if (imageBase64 && imageMimeType && !SUPPORTED_IMAGE_TYPES.includes(imageMimeType)) {
      return NextResponse.json(
        { error: `Format foto gejala "${imageMimeType}" belum didukung. Gunakan JPG, PNG, atau WEBP.` },
        { status: 400 }
      );
    }
    if (labelImageBase64 && labelImageMimeType && !SUPPORTED_IMAGE_TYPES.includes(labelImageMimeType)) {
      return NextResponse.json(
        { error: `Format foto label "${labelImageMimeType}" belum didukung. Gunakan JPG, PNG, atau WEBP.` },
        { status: 400 }
      );
    }

    // Fetch matching personal workshop knowledge from Supabase (non-fatal if table not migrated yet)
    let workshopContext = '';
    let matchedKnowledgeCount = 0;
    try {
      const sbKb = getSupabaseForToken(auth.token);
      if (sbKb && (safeForm.merk || safeForm.tipe_model)) {
        let kbQuery = sbKb
          .from('unit_knowledge')
          .select('brand, model, year_code, title, content')
          .eq('user_id', auth.user.id)
          .eq('category', safeForm.kategori)
          .order('updated_at', { ascending: false })
          .limit(5);
        if (safeForm.merk) {
          kbQuery = kbQuery.ilike('brand', `%${safeForm.merk}%`);
        }
        if (safeForm.tipe_model) {
          const firstWord = String(safeForm.tipe_model).split(/\s+/)[0];
          if (firstWord && firstWord.length >= 2) {
            kbQuery = kbQuery.ilike('model', `%${firstWord}%`);
          }
        }
        const { data: kbRows } = await kbQuery;
        if (Array.isArray(kbRows) && kbRows.length > 0) {
          matchedKnowledgeCount = kbRows.length;
          workshopContext = kbRows
            .map((r: any, idx: number) =>
              `[${idx + 1}] ${r.brand} ${r.model} ${r.year_code || ''} — ${r.title}\n${clampText(r.content, 1200)}`
            )
            .join('\n\n');
        }
      }
    } catch (kbErr) {
      console.warn('MIA knowledge lookup skipped:', kbErr);
    }

    const userPrompt = [
      'DATA FORM USER:',
      structuredText || 'Analisa berdasarkan foto yang dilampirkan.',
      '',
      ...(workshopContext
        ? [
            'DATA RESMI DARI BASIS DATA BENGKEL USER (prioritaskan angka ukur, kode part, dan catatan ini):',
            workshopContext,
            '',
          ]
        : []),
      'Instruksi tambahan:',
      '- Urutkan minimal 3 dugaan_penyebab (paling sering, mudah, murah, aman).',
      '- Berikan minimal 4 langkah_pengecekan yang benar-benar disesuaikan dengan alat_dimiliki & tingkat_kemampuan user.',
      '- Berikan minimal 3 istilah_kamus yang muncul pada hasil analisa ini.',
      '- Isi peringatan_darurat bila ada bau terbakar, percikan api, kabel meleleh, kebocoran bensin/gas, unit nyetrum, atau rem blong total.',
      '- Jika kasus mekanis murni tanpa kelistrikan (contoh: kampas rem, piringan cakram, rantai, ban), set has_wiring = false.',
      '- Kembalikan HANYA JSON valid sesuai struktur.',
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];
    if (imageBase64 && imageMimeType) {
      parts.push({ text: 'Foto gejala dari user:' });
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }
    if (labelImageBase64 && labelImageMimeType) {
      parts.push({ text: 'Foto label/stiker spesifikasi unit dari user:' });
      parts.push({ inlineData: { mimeType: labelImageMimeType, data: labelImageBase64 } });
    }

    const { response, modelUsed } = await generateWithBestModel(parts);
    const rawJson = extractJson(response.text ?? '{}');
    const fallbackQuery =
      [safeForm.merk, safeForm.tipe_model, safeForm.keluhan_utama].filter(Boolean).join(' ') ||
      clampText(complaint || 'perbaikan', 100);
    const diagnosis = normalizeDiagnosis(rawJson, fallbackQuery);

    const caseTitle =
      [safeForm.merk, safeForm.tipe_model].filter(Boolean).join(' ') ||
      safeForm.jenis_kendaraan ||
      safeForm.jenis_barang ||
      safeForm.kategori;

    // Auto-save to Supabase cloud history (non-fatal if table not yet migrated)
    let savedCaseId: string | null = null;
    try {
      const supabase = getSupabaseForToken(auth.token);
      if (supabase) {
        const { data } = await supabase
          .from('mia_cases')
          .insert({
            user_id: auth.user.id,
            category: safeForm.kategori,
            title: clampText(caseTitle, 120),
            complaint_summary: clampText(diagnosis.ringkasan_keluhan, 500),
            status: 'berjalan',
            form_data: safeForm,
            diagnosis_json: diagnosis,
            step_history: [],
            dynamic_steps: [],
            buy_part_unlocked: false,
          })
          .select('id')
          .single();
        savedCaseId = data?.id ?? null;
      }
    } catch (saveErr) {
      console.warn('MIA cloud case save skipped:', saveErr);
    }

    return NextResponse.json({
      id: savedCaseId,
      caseId: savedCaseId,
      matchedKnowledgeCount,
      modelUsed,
      diagnosis,
    });
  } catch (err) {
    console.error('MIA diagnose error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Gagal menganalisa keluhan: ${detail}` },
      { status: 500 }
    );
  }
}
