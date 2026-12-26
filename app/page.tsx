'use client';

import { useState } from 'react';
import { Camera, Sparkles, ShieldAlert, ShoppingBag, ExternalLink, Loader2 } from 'lucide-react';

interface DiagnosisResult {
  summary?: {
    issue_title?: string;
    severity?: string;
    safety_alert?: string;
    base_confidence?: number;
    decision_label?: string;
    decision_reason?: string;
  };
  likely_causes?: Array<{ name: string; detail: string; probability: string }>;
  spec_parameters?: Array<{
    parameter_name: string;
    unit: string;
    std_label: string;
    verification_status: string;
  }>;
  spare_parts?: Array<{
    name: string;
    local_name: string;
    oem_code: string;
    options?: Array<{ tier: string; brand: string; estimated_price: number; shopee_query: string }>;
  }>;
}

export default function MiaHomePage() {
  const [category, setCategory] = useState<'Kendaraan' | 'Elektronik' | 'Rumah'>('Kendaraan');
  const [complaint, setComplaint] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [sources, setSources] = useState<Array<{ title: string; url: string }>>([]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      setImageBase64(str.split(',')[1] || null);
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaint: `[${category}] ${complaint}`.trim(),
          imageBase64,
          imageMimeType: imageMime
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghubungi API MIA');
      setResult(data.diagnosis);
      setSources(data.verifiedSources || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-[460px] mx-auto min-h-screen bg-[#F8F9FB] shadow-xl flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gray-100 px-4 py-3 flex items-center gap-2.5">
        <img
          src="/images/logo-mia.png"
          alt="Logo MIA"
          className="w-10 h-10 rounded-xl object-cover border border-gray-200/70"
        />
        <img
          src="/images/wordmark-mia.png"
          alt="MIA My Intelligent Assistant"
          className="h-9 w-auto object-contain"
        />
      </header>

      <main className="flex-1 p-4 space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
            Asisten Teknis Pribadi
          </p>
          <h1 className="text-lg font-extrabold text-ink-900">
            Siap bantu cek & perbaiki
          </h1>
        </div>

        <div className="flex gap-2">
          {(['Kendaraan', 'Elektronik', 'Rumah'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                category === cat
                  ? 'mia-btn-primary text-white border-transparent'
                  : 'bg-white text-ink-700 border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="rounded-3xl mia-card p-4 space-y-3">
          <textarea
            rows={3}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Tulis gejala & kode model/seri unit..."
            className="w-full rounded-2xl bg-gray-50 border border-gray-200 p-3 text-sm focus:outline-none focus:border-brand-500"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="cursor-pointer flex items-center justify-center gap-1.5 py-2.5 rounded-2xl border border-gray-200 bg-white text-xs font-bold text-ink-700 hover:border-brand-400">
              <Camera className="w-4 h-4 text-brand-600" />
              <span className="truncate">{fileName || 'Foto Part'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>
            <button
              type="button"
              disabled={loading}
              onClick={handleAnalyze}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl mia-btn-primary text-white text-xs font-bold disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Menganalisa...' : 'Analisa AI'}
            </button>
          </div>
          {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
        </div>

        {result && (
          <div className="space-y-3">
            {result.summary?.safety_alert && (
              <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-3.5 flex gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-red-800 uppercase">Wajib Utamakan Keselamatan</p>
                  <p className="text-xs text-red-700 mt-0.5">{result.summary.safety_alert}</p>
                </div>
              </div>
            )}

            <div className="rounded-2xl mia-card p-3.5 space-y-1.5">
              <p className="text-sm font-extrabold text-ink-900">{result.summary?.issue_title}</p>
              <p className="text-xs text-ink-700">{result.summary?.decision_reason}</p>
            </div>

            {!!result.spec_parameters?.length && (
              <div className="rounded-2xl mia-card p-3.5 space-y-2">
                <p className="text-xs font-extrabold text-ink-900">Parameter & Status Verifikasi</p>
                {result.spec_parameters.map((sp, i) => (
                  <div key={i} className="rounded-xl bg-gray-50 p-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-ink-900">{sp.parameter_name}</span>
                      <span className="text-[10px] font-bold text-brand-700">{sp.verification_status}</span>
                    </div>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                      Standar: {sp.std_label} ({sp.unit})
                    </p>
                  </div>
                ))}
              </div>
            )}

            {!!result.spare_parts?.length && (
              <div className="rounded-2xl mia-card p-3.5 space-y-2">
                <p className="text-xs font-extrabold text-ink-900">Rekomendasi Spare Part & Shopee</p>
                {result.spare_parts.map((part, i) => (
                  <div key={i} className="space-y-1.5 border-t border-gray-100 pt-2 first:border-0 first:pt-0">
                    <p className="text-xs font-bold text-ink-900">{part.name}</p>
                    <p className="text-[10px] font-mono text-ink-500">Kode OEM: {part.oem_code}</p>
                    <div className="space-y-1">
                      {part.options?.map((opt, j) => (
                        <div key={j} className="flex items-center justify-between bg-brand-50 rounded-xl px-2.5 py-2">
                          <div>
                            <p className="text-[10px] font-bold text-brand-700">{opt.tier} · {opt.brand}</p>
                            <p className="text-xs font-extrabold text-ink-900">
                              Rp{Number(opt.estimated_price || 0).toLocaleString('id-ID')}
                            </p>
                          </div>
                          <a
                            href={`https://shopee.co.id/search?keyword=${encodeURIComponent(opt.shopee_query)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EE4D2D] text-white text-[10px] font-bold"
                          >
                            <ShoppingBag className="w-3 h-3" /> Shopee
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!!sources.length && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 space-y-1.5">
                <p className="text-xs font-extrabold text-emerald-800">Referensi Sumber Web Terverifikasi</p>
                {sources.map((s, i) => (
                  <a
                    key={i}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{s.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
