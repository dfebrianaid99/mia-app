'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function MiaAuthGatePage() {
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldLogout = params.get('logout') === '1';

    async function init() {
      if (!supabase) {
        setErrorMsg('Koneksi Supabase belum dikonfigurasi.');
        setChecking(false);
        return;
      }

      if (shouldLogout) {
        await supabase.auth.signOut().catch(() => {});
        try {
          localStorage.removeItem('mia_auth_token');
          localStorage.removeItem('mia_auth_email');
        } catch {}
        window.history.replaceState({}, '', '/');
        setChecking(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (session?.access_token) {
        try {
          localStorage.setItem('mia_auth_token', session.access_token);
          if (session.user?.email) {
            localStorage.setItem('mia_auth_email', session.user.email);
          }
        } catch {}
        window.location.replace('/prototypes/beranda.html');
        return;
      }

      setChecking(false);
    }

    init();
  }, []);

  async function handleGoogleLogin() {
    if (!supabase) return;
    setSigningIn(true);
    setErrorMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`
      }
    });
    if (error) {
      setErrorMsg(error.message || 'Gagal membuka login Google.');
      setSigningIn(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F6F9] text-[#1E293B] flex items-center justify-center p-5">
      <section className="w-full max-w-sm bg-white rounded-[18px] border border-[#EAEEF4] p-6 space-y-5 shadow-[0_2px_12px_rgba(30,41,59,0.04)]">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <img
            src="/images/logo-mia.png"
            alt="Logo MIA"
            className="w-14 h-14 rounded-2xl object-contain"
          />
          <img
            src="/images/wordmark-mia.png"
            alt="MIA"
            className="h-6 w-auto object-contain"
          />
          <p className="text-[13.5px] text-[#475569] leading-relaxed pt-1">
            Asisten teknis pribadi untuk merawat, mengecek, dan mencatat riwayat unit Anda.
          </p>
        </div>

        {checking ? (
          <div className="py-3 text-center text-[13px] font-medium text-[#64748B]">
            Memeriksa sesi akun...
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="w-full min-h-[46px] rounded-[12px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[14px] font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="bg-white rounded-full p-0.5 shrink-0"
              >
                <path
                  d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.45Z"
                  fill="#4285F4"
                />
                <path
                  d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z"
                  fill="#34A853"
                />
                <path
                  d="M6.28 13.73A6 6 0 0 1 5.96 12c0-.6.11-1.18.32-1.73V7.63H2.87A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.37l3.21-2.64Z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.99 14.76 2 12 2A10 10 0 0 0 2.87 7.63l3.41 2.64c.81-2.41 3.06-4.21 5.72-4.21Z"
                  fill="#EA4335"
                />
              </svg>
              <span>{signingIn ? 'Membuka Google...' : 'Masuk dengan Google'}</span>
            </button>

            {errorMsg && (
              <p className="rounded-xl bg-[#FEF2F2] text-[#B91C1C] text-[12px] font-medium px-3 py-2 text-center">
                {errorMsg}
              </p>
            )}

            <p className="text-[11.5px] text-[#64748B] text-center leading-relaxed">
              Setiap akun Google memiliki data <span className="font-semibold text-[#334155]">Aset, Katalog, dan Riwayat</span> yang terpisah dan pribadi.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
