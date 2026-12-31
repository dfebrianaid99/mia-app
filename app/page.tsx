'use client';

import { useEffect } from 'react';

export default function MiaAppHomePage() {
  useEffect(() => {
    window.location.replace('/prototypes/beranda.html');
  }, []);

  return (
    <main className="min-h-screen bg-[#F4F6F9] flex flex-col items-center justify-center p-6 text-center">
      <img
        src="/images/logo-mia.png"
        alt="MIA"
        className="w-12 h-12 rounded-xl object-contain mb-3"
      />
      <p className="text-[14px] font-semibold text-[#1E293B]">Memuat MIA...</p>
      <a
        href="/prototypes/beranda.html"
        className="mt-3 text-[12.5px] font-semibold text-[#EA580C] underline"
      >
        Ketuk di sini jika tidak terbuka otomatis
      </a>
    </main>
  );
}
