import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import {
  requireAuthenticatedUser,
  checkRateLimit,
  clampText,
  clampArrayText,
} from '@/lib/mia-auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SVG_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-3.1-flash-lite',
];

function sanitizeSvg(raw: string): string {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:svg|xml|html)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = s.search(/<svg[\s>]/i);
  const end = s.toLowerCase().lastIndexOf('</svg>');
  if (start === -1 || end === -1 || end <= start) return '';
  s = s.slice(start, end + 6);
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/javascript:/gi, '');
  if (!/xmlns\s*=/i.test(s)) {
    s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(s)) {
    s = s.replace(/<svg/i, '<svg viewBox="0 0 600 420"');
  }
  return s;
}

function buildSvgPrompt(body: {
  unitName?: string;
  title?: string;
  components?: string[];
  kind?: string;
}) {
  const unit = clampText(body.unitName || 'Komponen Unit', 100);
  const title = clampText(body.title || unit, 100);
  const kind = body.kind === 'wiring' ? 'wiring' : 'exploded';
  const comps = clampArrayText(body.components, 6, 50);
  const numbered = comps.length
    ? comps.map((c, i) => `${i + 1}. ${c}`).join('\n')
    : `1. ${unit}`;

  if (kind === 'wiring') {
    return `Anda adalah ilustrator teknis buku servis profesional.
Buat SATU gambar skema WIRING DIAGRAM teknis dalam format SVG murni (tanpa penjelasan, tanpa markdown).

Judul: ${title}
Unit: ${unit}
Komponen/jalur yang WAJIB digambar:
${numbered}

Aturan WAJIB:
- Ukuran kanvas: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420">
- Latar belakang putih bersih (#FFFFFF) dengan border halus #E2E8F0.
- Judul kecil di kiri atas (font sans-serif, #0F172A, font-weight 700, 14px).
- Blok komponen listrik rapi dihubungkan jalur kabel berwarna (merah #DC2626 +, biru #2563EB sinyal, hijau #16A34A GND, oranye #EA580C ref).
- Lingkaran nomor oranye (#EA580C, angka putih) + label pendek <=18 karakter.
- HANYA keluarkan kode <svg>...</svg> yang valid.`;
  }

  return `Anda adalah ilustrator teknis buku servis otomotif & elektronik profesional.
Buat SATU gambar teknis EXPLODED VIEW bergaya isometrik/potongan (bukan daftar kotak vertikal!) dalam format SVG murni (tanpa penjelasan, tanpa markdown).

Judul: ${title}
Unit: ${unit}
Komponen yang WAJIB digambar bentuk fisiknya secara terpisah dan sejajar sumbu ledakan:
${numbered}

Aturan WAJIB:
- Ukuran kanvas: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420">
- Latar belakang putih bersih (#FFFFFF) dengan bingkai tipis #E2E8F0.
- Garis utama #1E293B, shading abu muda #F1F5F9 / #E2E8F0, sumbu putus-putus #94A3B8, aksen fokus #EA580C.
- Lingkaran nomor oranye (#EA580C, angka putih) + label pendek <=18 karakter yang tidak bertumpuk.
- HANYA keluarkan kode <svg>...</svg> yang valid.`;
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const limited = checkRateLimit(auth.user.id, 'diagram_image', 20, 60 * 60 * 1000);
  if (limited) return limited;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum aktif di Vercel Environment Variables.' },
      { status: 500 }
    );
  }

  let body: { unitName?: string; title?: string; components?: string[]; kind?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const prompt = buildSvgPrompt(body);
  const ai = new GoogleGenAI({ apiKey });
  const errors: string[] = [];

  for (const model of SVG_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { temperature: 0.4, maxOutputTokens: 4096 },
      });
      const svg = sanitizeSvg((response as any)?.text || '');
      if (svg && svg.length > 200) {
        return NextResponse.json({
          imageDataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
          modelUsed: `${model} (SVG)`,
          disclaimer: 'Ilustrasi Konseptual AI — cocokkan dengan unit asli sebelum membongkar.',
        });
      }
      errors.push(`${model}: SVG kosong atau tidak valid`);
    } catch (err: any) {
      errors.push(`${model}: ${err?.message || 'gagal'}`);
    }
  }

  return NextResponse.json(
    {
      error: 'Gagal membuat gambar teknis SVG dari AI.',
      details: errors.slice(0, 3).join(' | '),
    },
    { status: 502 }
  );
}
