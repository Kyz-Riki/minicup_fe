import React from 'react';
import { ClipboardList, ExternalLink } from 'lucide-react';

export default function RegistrationView() {
  return (
    <div className="overflow-hidden rounded-2xl border border-cream-300 bg-cream-50 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-300 bg-olive-900 px-5 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gold-400/20 text-gold-300">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold tracking-wide text-gold-100">
              Form Registrasi Mini Cup PTM DGV
            </h2>
            <p className="text-[11px] text-cream-200/80">
              Daftar peserta dan pilih grade secara langsung
            </p>
          </div>
        </div>

        <a
          href="/registrasi/index.html"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3 py-1.5 text-xs font-bold text-gold-100 transition hover:bg-gold-400/25"
        >
          Buka di Tab Baru
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <iframe
        src="/registrasi/index.html"
        title="Form Registrasi Mini Cup PTM DGV"
        className="h-[82vh] min-h-[760px] w-full border-0 bg-cream-100"
      />
    </div>
  );
}
