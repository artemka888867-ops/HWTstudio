import React from 'react';

export const SectionHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mb-3">
    <h3 className="text-sm font-bold text-[#F4F6FA] tracking-[-0.01em]">{title}</h3>
    {subtitle && <p className="mt-0.5 text-xs text-[#94A3B8] leading-relaxed">{subtitle}</p>}
  </div>
);

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-[#CBD5E1]">{label}</span>
      <span className="font-mono text-[#94A3B8] tabular-nums">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider w-full"
    />
  </div>
);

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full min-h-[42px] flex items-center justify-between gap-3 py-1.5 text-left group"
  >
    <div className="min-w-0">
      <div className="text-sm font-medium text-[#E2E8F0] group-hover:text-white transition-colors">
        {label}
      </div>
      {description && <div className="text-xs text-[#94A3B8] truncate">{description}</div>}
    </div>
    <span
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
        checked ? 'bg-[#D62839]' : 'bg-white/15'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 mt-0.5 ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
);

interface ColorRowProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

export const ColorRow: React.FC<ColorRowProps> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-3 min-h-[40px]">
    <span className="text-xs font-medium text-[#CBD5E1]">{label}</span>
    <div className="flex items-center gap-2.5">
      <span className="font-mono text-xs text-[#94A3B8] uppercase tabular-nums">{value}</span>
      <label className="relative h-8 w-8 rounded-lg border border-white/15 overflow-hidden cursor-pointer shrink-0">
        <span className="absolute inset-0" style={{ backgroundColor: value }} />
        <input
          type="color"
          value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#101520'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={label}
          className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
        />
      </label>
    </div>
  </div>
);

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'sm',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'xs' | 'sm';
}) {
  return (
    <div className="flex items-center gap-1 p-1 bg-white/[0.06] border border-white/[0.06] rounded-xl w-full">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex-1 min-w-0 rounded-lg font-medium transition-all duration-150 whitespace-nowrap truncate ${
              size === 'xs'
                ? 'px-2 py-1.5 text-[11px] min-h-[34px]'
                : 'px-2.5 py-1.5 text-xs min-h-[36px]'
            } ${
              active
                ? 'bg-[#1D2536] text-white shadow-xs font-semibold ring-1 ring-white/12'
                : 'text-[#94A3B8] hover:text-[#F4F6FA]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
