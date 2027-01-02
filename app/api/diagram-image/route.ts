import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';
export const maxDuration = 60;

const GEMINI_IMAGE_MODELS = [
  'gemini-2.5-flash-image',
  'gemini-2.0-flash-exp-image-generation',
];

const IMAGEN_MODELS = [
  'imagen-3.0-generate-002',
];

function buildPrompt(body: {
  unitName?: string;
  title?: string;
  components?: string[];
  kind?: string;
  category?: string;
}) {
  const unit = String(body.unitName || 'mechanical assembly').trim();
  const title = String(body.title || unit).trim();
  const kind = body.kind === 'wiring' ? 'wiring' : 'exploded';
  const comps = Array.isArray(body.components)
    ? body.components.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 6)
    : [];

  if (kind === 'wiring') {
    const listText = comps.length ? comps.join(', ') : unit;
    return [
      `Clean flat technical schematic wiring diagram illustration for: ${title} (${unit}).`,
      `Show simplified blocks and color-coded connecting wires for: ${listText}.`,
      'Pure solid white #FFFFFF background, sharp vector-like engineering drafting style, crisp dark slate lines, subtle orange #EA580C highlights on key nodes.',
      'No photos, no 3D shadows, no watermarks, no cluttered or garbled text labels, minimal clean layout suitable for a mobile repair app.'
    ].join(' ');
  }

  const partsText = comps.length
    ? `Separately exploded isometric parts in assembly order: ${comps.map((p, i) => `${i + 1}) ${p}`).join(', ')}.`
    : `Separately exploded isometric internal components of ${unit}.`;

  return [
    `Professional technical exploded view line-art illustration of: ${title} (${unit}).`,
    partsText,
    'Clean isometric drafting style similar to an official automotive/appliance service manual parts diagram.',
    'Pure solid white #FFFFFF background, crisp dark slate #1E293B outlines, soft light-gray shading, thin dashed alignment lines connecting separated parts, and subtle orange #EA580C accent highlights on the primary repair components.',
    'Do NOT include random paragraphs, messy text, watermarks, or photorealistic backgrounds. Keep parts clearly separated and easy to read on a mobile screen.'
  ].join(' ');
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum aktif di Vercel Environment Variables.' },
      { status: 500 }
    );
  }

  let body: {
    unitName?: string;
    title?: string;
    components?: string[];
    kind?: string;
    category?: string;
  } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const prompt = buildPrompt(body);
  const ai = new GoogleGenAI({ apiKey });
  const errors: string[] = [];

  // 1. Try Gemini native image generation models
  for (const model of GEMINI_IMAGE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
        },
      });
      const candidates = (response as any)?.candidates || [];
      for (const cand of candidates) {
        const parts = cand?.content?.parts || [];
        for (const part of parts) {
          if (part?.inlineData?.data) {
            const mime = part.inlineData.mimeType || 'image/png';
            return NextResponse.json({
              imageDataUrl: `data:${mime};base64,${part.inlineData.data}`,
              modelUsed: model,
            });
          }
        }
      }
      errors.push(`${model}: tidak mengembalikan data gambar`);
    } catch (err: any) {
      errors.push(`${model}: ${err?.message || 'gagal'}`);
    }
  }

  // 2. Fallback to Imagen model
  for (const model of IMAGEN_MODELS) {
    try {
      const response = await (ai.models as any).generateImages({
        model,
        prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '4:3',
        },
      });
      const imgBytes = response?.generatedImages?.[0]?.image?.imageBytes;
      if (imgBytes) {
        return NextResponse.json({
          imageDataUrl: `data:image/jpeg;base64,${imgBytes}`,
          modelUsed: model,
        });
      }
      errors.push(`${model}: tidak mengembalikan imageBytes`);
    } catch (err: any) {
      errors.push(`${model}: ${err?.message || 'gagal'}`);
    }
  }

  return NextResponse.json(
    {
      error: 'Model gambar AI belum aktif atau kuota habis pada GEMINI_API_KEY Anda.',
      details: errors.slice(0, 3).join(' | '),
    },
    { status: 502 }
  );
}
