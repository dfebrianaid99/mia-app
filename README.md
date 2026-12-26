# MIA — My Intelligent Assistant

Aplikasi PWA berbasis AI untuk diagnosa kerusakan, panduan perbaikan, katalog suku cadang, dan riwayat perawatan (**Kendaraan, Elektronik, Rumah**).

## Cara Menjalankan di Komputer Sendiri
1. Ekstrak folder `mia-app`.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env.local`, lalu isi `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY`.
4. Jalankan SQL di `supabase/supabase_schema.sql` pada SQL Editor Supabase dan buat Storage bucket bernama **`mia-media`**.
5. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.
6. Untuk *online* / bisa di-*install* ke HP (PWA), deploy folder ini ke **Vercel**.

## Struktur Penting
- `app/page.tsx` — Halaman utama MIA (logo, wordmark final, input foto/keluhan, hasil diagnosa, tautan Shopee & sumber web).
- `app/api/diagnose/route.ts` — API Gemini + Google Search Grounding + simpan riwayat Supabase.
- `lib/supabaseClient.ts` — Koneksi client Supabase.
- `lib/miaDataService.ts` — Helper CRUD (`assets`, `toolbox`, `shopping_list`, `service_history`).
- `lib/uploadMedia.ts` — Upload foto *nameplate*, gejala, nota, & sebelum–sesudah ke bucket `mia-media`.
- `supabase/supabase_schema.sql` — Skema database lengkap (tanpa kolom garansi, fokus keselamatan).
- `public/images/` — Logo final, wordmark final, dan 3 diagram *exploded view*.
