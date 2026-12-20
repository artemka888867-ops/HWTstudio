import React, { useEffect, useState } from 'react';
import { Check, Download, Loader2, Moon, Sun, X } from 'lucide-react';
import { HUAWEI_APP_ICONS } from '../data/presets';
import { HuaweiTheme, PhoneScreen } from '../types/theme';
import { hexToRgba } from '../utils/color';
import { IconTile } from './IconTile';
import { PhonePreview } from './PhonePreview';

interface ThemeShowcaseModalProps {
  theme: HuaweiTheme;
  open: boolean;
  onClose: () => void;
  onExportHwt: () => Promise<void>;
  exporting: boolean;
  onNotify: (msg: string) => void;
}

const SHOWCASE_SCREENS: { id: PhoneScreen; title: string; note: string }[] = [
  { id: 'lock', title: 'Экран блокировки', note: 'Часы, дата, погода и подсказка' },
  { id: 'home', title: 'Рабочий стол', note: 'Иконки, папка и нижний док' },
  { id: 'control', title: 'Панель управления', note: 'Быстрые переключатели и плеер' },
  { id: 'settings', title: 'Настройки', note: 'Системный тон и акценты' },
];

export const ThemeShowcaseModal: React.FC<ThemeShowcaseModalProps> = ({
  theme,
  open,
  onClose,
  onExportHwt,
  exporting,
  onNotify,
}) => {
  const [darkHall, setDarkHall] = useState(true);
  const [focusedScreen, setFocusedScreen] = useState<PhoneScreen | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (focusedScreen) setFocusedScreen(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, focusedScreen, onClose]);

  if (!open) return null;

  const swatches = [
    { label: 'Акцент', hex: theme.colors.accent },
    { label: 'Второй', hex: theme.colors.accentSecondary },
    { label: 'Фон иконки', hex: theme.icons.baseColor },
    { label: 'Символ', hex: theme.icons.glyphColor },
    { label: 'Папка', hex: theme.colors.folderColor },
    { label: 'Подпись', hex: theme.colors.labelColor },
  ];

  const handleCopy = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      onNotify(`Цвет ${hex} скопирован`);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      onNotify(hex);
    }
  };

  const bgColor = darkHall ? '#0C0E12' : '#F4F5F7';
  const textColor = darkHall ? '#F9FAFB' : '#101828';
  const mutedColor = darkHall ? '#9CA3AF' : '#475467';
  const borderColor = darkHall ? 'rgba(255,255,255,0.1)' : '#E4E7EC';
  const surfaceBg = darkHall ? 'rgba(255,255,255,0.04)' : '#FFFFFF';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto studio-scroll"
      style={{
        backgroundColor: bgColor,
        backgroundImage: `radial-gradient(ellipse 80% 50% at 50% 0%, ${hexToRgba(theme.colors.accent, darkHall ? 0.18 : 0.08)} 0%, transparent 65%)`,
        color: textColor,
      }}
    >
      {/* Top Showcase Bar */}
      <header
        className="sticky top-0 z-20 h-14 px-4 sm:px-8 flex items-center justify-between gap-4 backdrop-blur-md border-b"
        style={{
          backgroundColor: darkHall ? 'rgba(12,14,18,0.82)' : 'rgba(244,245,247,0.86)',
          borderColor,
        }}
      >
        <div className="min-w-0 flex items-center gap-3">
          <span className="font-bold text-sm sm:text-base truncate tracking-[-0.02em]">
            {theme.meta.title}
          </span>
          <span className="hidden sm:inline text-xs truncate" style={{ color: mutedColor }}>
            {theme.meta.targetOS} · {theme.meta.resolution}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkHall((v) => !v)}
            title={darkHall ? 'Светлый зал' : 'Тёмный зал'}
            className="min-h-[36px] min-w-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors"
            style={{ borderColor, backgroundColor: surfaceBg, color: textColor }}
          >
            {darkHall ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{darkHall ? 'Светлый фон' : 'Тёмный фон'}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={onExportHwt}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 text-xs font-semibold text-white hover:bg-[#A50D26] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Скачать .hwt</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть просмотр темы"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border transition-colors"
            style={{ borderColor, backgroundColor: surfaceBg, color: textColor }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12 pb-safe">
        {/* Editorial Title Hero */}
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-medium" style={{ color: mutedColor }}>
            {theme.meta.author}
            <span className="mx-2" aria-hidden="true">·</span>
            Версия {theme.meta.version}
            <span className="mx-2" aria-hidden="true">·</span>
            {theme.colors.polarity === 'dark' ? 'Тёмная система' : 'Светлая система'}
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.05] text-balance">
            {theme.meta.title}
          </h2>
          {theme.meta.briefInfo && (
            <p className="text-sm sm:text-base leading-relaxed max-w-2xl" style={{ color: mutedColor }}>
              {theme.meta.briefInfo}
            </p>
          )}
        </div>

        {/* All 4 Screens Horizontal Gallery */}
        <div className="flex lg:grid lg:grid-cols-4 gap-6 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-4 lg:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0">
          {SHOWCASE_SCREENS.map((item) => (
            <div
              key={item.id}
              className="snap-center shrink-0 flex flex-col items-center gap-4 group"
            >
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFocusedScreen(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFocusedScreen(item.id);
                  }
                }}
                aria-label={`Открыть ${item.title}`}
                className="transition-transform duration-200 hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-[#E5B567] rounded-[50px] cursor-pointer"
              >
                <PhonePreview
                  theme={theme}
                  screen={item.id}
                  selectedIconId={null}
                  onSelectIcon={() => setFocusedScreen(item.id)}
                  compact
                />
              </div>
              <div className="text-center">
                <div className="text-sm font-bold">{item.title}</div>
                <div className="text-xs mt-0.5" style={{ color: mutedColor }}>
                  {item.note}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Palette & Icons Presentation */}
        <div
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-8 border-t"
          style={{ borderColor }}
        >
          {/* Palette */}
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold tracking-[-0.01em]">Цветовая палитра</h3>
              <p className="text-xs mt-0.5" style={{ color: mutedColor }}>
                Нажмите на любой цвет, чтобы скопировать код HEX
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {swatches.map((sw) => {
                const copied = copiedHex === sw.hex;
                return (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() => handleCopy(sw.hex)}
                    className="rounded-xl border overflow-hidden text-left transition-transform hover:-translate-y-0.5"
                    style={{ borderColor, backgroundColor: surfaceBg }}
                  >
                    <div className="h-14 w-full" style={{ backgroundColor: sw.hex }} />
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold truncate">{sw.label}</div>
                        <div className="font-mono text-[10.5px] uppercase tabular-nums" style={{ color: mutedColor }}>
                          {sw.hex}
                        </div>
                      </div>
                      {copied && <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon pack preview */}
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold tracking-[-0.01em]">
                Пакет иконок ({HUAWEI_APP_ICONS.length})
              </h3>
              <p className="text-xs mt-0.5" style={{ color: mutedColor }}>
                Скругление {theme.icons.cornerRadius}% · Масштаб символа {theme.icons.glyphScale}%
              </p>
            </div>
            <div
              className="rounded-2xl border p-5 grid grid-cols-6 gap-3.5 place-items-center"
              style={{ borderColor, backgroundColor: surfaceBg }}
            >
              {HUAWEI_APP_ICONS.map((app) => (
                <div key={app.id} className="flex flex-col items-center gap-1.5">
                  <IconTile
                    app={app}
                    config={theme.icons}
                    polarity={theme.colors.polarity}
                    size={44}
                  />
                  <span
                    className="text-[9.5px] font-medium truncate max-w-[54px]"
                    style={{ color: mutedColor }}
                  >
                    {app.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Focused Single-Phone Lightbox */}
      {focusedScreen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setFocusedScreen(null)}
        >
          <div className="relative flex flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <PhonePreview
              theme={theme}
              screen={focusedScreen}
              selectedIconId={null}
              onSelectIcon={() => {}}
            />
            <button
              type="button"
              onClick={() => setFocusedScreen(null)}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 px-4 text-xs font-semibold text-white backdrop-blur-sm transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Вернуться ко всем экранам</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
