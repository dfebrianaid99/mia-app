import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export type AuthUserResult =
  | { ok: true; user: { id: string; email?: string }; token: string }
  | { ok: false; response: NextResponse };

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getSupabaseForToken(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export async function requireAuthenticatedUser(req: NextRequest): Promise<AuthUserResult> {
  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : '';

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Silakan login Google terlebih dahulu untuk memakai fitur AI MIA.' },
        { status: 401 }
      ),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Konfigurasi Supabase server belum lengkap.' },
        { status: 500 }
      ),
    };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Sesi login sudah berakhir. Silakan login ulang dengan Google.' },
          { status: 401 }
        ),
      };
    }
    return {
      ok: true,
      user: { id: data.user.id, email: data.user.email },
      token,
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Gagal memverifikasi sesi login.' },
        { status: 401 }
      ),
    };
  }
}

// Lightweight per-instance serverless rate limiter (protects Gemini quota from accidental spam)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  userId: string,
  bucket: string,
  maxRequests: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const key = `${bucket}:${userId}`;
  const current = rateBuckets.get(key);

  if (!current || now >= current.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (current.count >= maxRequests) {
    const waitMin = Math.max(1, Math.ceil((current.resetAt - now) / 60000));
    return NextResponse.json(
      {
        error: `Batas pemakaian sementara tercapai (${maxRequests} permintaan). Coba lagi sekitar ${waitMin} menit lagi.`,
      },
      { status: 429 }
    );
  }

  current.count += 1;
  rateBuckets.set(key, current);
  return null;
}

export function clampText(val: unknown, maxLen: number): string {
  const s = String(val ?? '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

export function clampArrayText(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) {
    const single = clampText(val, maxItemLen);
    return single ? [single] : [];
  }
  return val
    .map((x) => clampText(x, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}
