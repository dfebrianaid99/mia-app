'use client';

import { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface PickerOption {
  value: string;
  label: string;
  description?: string;
}

interface BottomSheetPickerProps {
  label?: string;
  title?: string;
  value: string;
  options: PickerOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function BottomSheetPicker({
  label,
  title,
  value,
  options,
  onChange,
  placeholder = 'Pilih opsi',
  disabled = false
}: BottomSheetPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <div className="w-full">
      {label && (
        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
          {label}
        </label>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="w-full min-h-[44px] rounded-[10px] border border-[#DDE3EC] bg-white px-3 text-[13.5px] font-medium text-[#1E293B] flex items-center justify-between gap-2 active:bg-[#F8FAFC] disabled:opacity-60"
      >
        <span className={`truncate ${selected ? 'text-[#1E293B]' : 'text-[#94A3B8]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" strokeWidth={2} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[75] bg-slate-900/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[75vh] flex flex-col overflow-hidden"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="px-4 py-3 border-b border-[#EAEEF4] flex items-center justify-between">
              <p className="text-[14px] font-semibold text-[#1E293B]">
                {title || label || 'Pilih Opsi'}
              </p>
              <button
                type="button"
                aria-label="Tutup pilihan"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 overflow-y-auto divide-y divide-[#F1F5F9]">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full py-3.5 px-3 flex items-center justify-between gap-2 text-left rounded-lg ${
                      active ? 'bg-[#FFF7ED] text-[#C2410C]' : 'text-[#1E293B] active:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`text-[13.5px] ${active ? 'font-semibold' : 'font-medium'}`}>
                        {opt.label}
                      </p>
                      {opt.description && (
                        <p className="text-[11.5px] text-[#64748B] mt-0.5">{opt.description}</p>
                      )}
                    </div>
                    {active && <Check className="w-4 h-4 text-[#EA580C] shrink-0" strokeWidth={2.4} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
