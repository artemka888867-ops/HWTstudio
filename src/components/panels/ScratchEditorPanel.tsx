import React, { useRef, useState } from 'react';
import {
  Download,
  FileImage,
  FileJson,
  ImagePlus,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { HUAWEI_APP_ICONS, PRESET_WALLPAPERS } from '../../data/presets';
import {
  ClockLayout,
  HomeClockStyle,
  HuaweiTheme,
  IconShape,
  IconStyle,
  PhoneScreen,
  TargetOS,
} from '../../types/theme';
import {
  exportIconSheetPng,
  exportProjectJson,
  exportWallpaperPair,
} from '../../utils/hwtExporter';
import { IconTile } from '../IconTile';
import { ColorRow, SectionHeader, SegmentedControl, SliderRow, ToggleRow } from '../StudioControls';

type ScratchStep = 'bg' | 'clock' | 'icons' | 'colors' | 'export';

interface ScratchEditorPanelProps {
  theme: HuaweiTheme;
  selectedIconId: string | null;
  onSelectIcon: (id: string | null) => void;
  onChange: (updater: (prev: HuaweiTheme) => HuaweiTheme) => void;
  onSwitchScreen: (screen: PhoneScreen) => void;
  onExportHwt: () => Promise<void>;
  exporting: boolean;
  exportProgress: { label: string; percent: number } | null;
  onResetBlank: () => void;
  onNotify: (msg: string) => void;
}

const STEP_OPTIONS: { value: ScratchStep; label: string }[] = [
  { value: 'bg', label: '1. Фон' },
  { value: 'clock', label: '2. Часы' },
  { value: 'icons', label: '3. Иконки' },
  { value: 'colors', label: '4. Цвета' },
  { value: 'export', label: '5. .hwt' },
];

const CLOCK_LAYOUTS: { value: ClockLayout; label: string }[] = [
  { value: 'poster', label: 'Постер' },
  { value: 'editorial', label: 'Журнал' },
  { value: 'classic', label: 'Классика' },
  { value: 'stacked', label: 'Столб' },
  { value: 'minimal', label: 'Мини' },
];

const HOME_CLOCK_STYLES: { value: HomeClockStyle; label: string }[] = [
  { value: 'poster', label: 'Постер' },
  { value: 'widget', label: 'Виджет' },
  { value: 'minimal', label: 'Мини' },
];

const ICON_SHAPES: { value: IconShape; label: string }[] = [
  { value: 'squircle', label: 'Сквиркл' },
  { value: 'rounded', label: 'Мягкий' },
  { value: 'circle', label: 'Круг' },
  { value: 'square', label: 'Квадрат' },
  { value: 'diamond', label: 'Ромб' },
];

const ICON_STYLES: { value: IconStyle; label: string }[] = [
  { value: 'solid', label: 'Плотный' },
  { value: 'duotone', label: 'Дуотон' },
  { value: 'glass', label: 'Стекло' },
  { value: 'tinted', label: 'Цвет' },
  { value: 'outline', label: 'Контур' },
  { value: 'gradient', label: 'Градиент' },
];

function compressImageToDataUrl(file: File, maxSide: number, mime: 'image/jpeg' | 'image/png', quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(mime, quality));
      };
      img.onerror = () => reject(new Error('Ошибка чтения изображения'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

export const ScratchEditorPanel: React.FC<ScratchEditorPanelProps> = ({
  theme,
  selectedIconId,
  onSelectIcon,
  onChange,
  onSwitchScreen,
  onExportHwt,
  exporting,
  exportProgress,
  onResetBlank,
  onNotify,
}) => {
  const [step, setStep] = useState<ScratchStep>('bg');
  const [auxExport, setAuxExport] = useState<'wp' | 'icons' | null>(null);
  const homeFileRef = useRef<HTMLInputElement>(null);
  const lockFileRef = useRef<HTMLInputElement>(null);
  const iconFileRef = useRef<HTMLInputElement>(null);

  const selectedApp = selectedIconId
    ? HUAWEI_APP_ICONS.find((a) => a.id === selectedIconId) ?? null
    : null;
  const selectedOverride = selectedApp ? theme.icons.overrides[selectedApp.id] : undefined;

  const isSolidColor =
    theme.homeWallpaper.type === 'gradient' &&
    theme.homeWallpaper.gradientFrom.toUpperCase() === theme.homeWallpaper.gradientMid.toUpperCase() &&
    theme.homeWallpaper.gradientMid.toUpperCase() === theme.homeWallpaper.gradientTo.toUpperCase();

  const handleUploadWp = async (e: React.ChangeEvent<HTMLInputElement>, target: 'home' | 'lock') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1440, 'image/jpeg', 0.88);
      if (target === 'home') {
        onChange((prev) => ({
          ...prev,
          homeWallpaper: { ...prev.homeWallpaper, type: 'upload', customDataUrl: dataUrl },
        }));
        onNotify('Фон рабочего стола загружен');
      } else {
        onChange((prev) => ({
          ...prev,
          syncLockWallpaper: false,
          lockWallpaper: { ...prev.lockWallpaper, type: 'upload', customDataUrl: dataUrl },
        }));
        onSwitchScreen('lock');
        onNotify('Фон блокировки загружен');
      }
    } catch {
      onNotify('Не удалось загрузить картинку');
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadCustomIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedApp) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 192, 'image/png', 0.92);
      onChange((prev) => ({
        ...prev,
        icons: {
          ...prev.icons,
          overrides: {
            ...prev.icons.overrides,
            [selectedApp.id]: {
              ...prev.icons.overrides[selectedApp.id],
              customImageUrl: dataUrl,
            },
          },
        },
      }));
      onNotify(`Загружена своя иконка для «${selectedApp.label}»`);
    } catch {
      onNotify('Не удалось загрузить картинку иконки');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <SectionHeader
          title="Редактор с нуля"
          subtitle="Ручная сборка темы без ИИ — каждый слой под твоим контролем"
        />
        <button
          type="button"
          onClick={onResetBlank}
          title="Очистить и начать заново с пустого листа"
          className="shrink-0 mt-0.5 h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[11px] font-medium text-[#94A3B8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Сброс</span>
        </button>
      </div>

      {/* 5 numbered manual step tabs */}
      <div className="flex gap-1 overflow-x-auto studio-scroll p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]">
        {STEP_OPTIONS.map((opt) => {
          const active = step === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setStep(opt.value);
                if (opt.value === 'clock') onSwitchScreen('lock');
                else if (opt.value === 'icons' || opt.value === 'bg') onSwitchScreen('home');
                else if (opt.value === 'colors') onSwitchScreen('control');
              }}
              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#E5B567] text-[#090C12]'
                  : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* === STEP 1: BACKGROUND === */}
      {step === 'bg' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Тип фона</div>
            <SegmentedControl<'solid' | 'gradient' | 'upload'>
              size="xs"
              options={[
                { value: 'solid', label: 'Цвет' },
                { value: 'gradient', label: 'Градиент' },
                { value: 'upload', label: 'Своё фото' },
              ]}
              value={
                theme.homeWallpaper.type === 'upload'
                  ? 'upload'
                  : isSolidColor
                    ? 'solid'
                    : 'gradient'
              }
              onChange={(mode) => {
                if (mode === 'solid') {
                  const col = theme.homeWallpaper.gradientFrom || '#10141D';
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: {
                      ...p.homeWallpaper,
                      type: 'gradient',
                      gradientFrom: col,
                      gradientMid: col,
                      gradientTo: col,
                    },
                  }));
                } else if (mode === 'gradient') {
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: {
                      ...p.homeWallpaper,
                      type: 'gradient',
                      gradientFrom: p.homeWallpaper.gradientFrom || '#10141D',
                      gradientMid: '#243047',
                      gradientTo: '#090C12',
                    },
                  }));
                } else {
                  homeFileRef.current?.click();
                }
              }}
            />
          </div>

          <input
            ref={homeFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleUploadWp(e, 'home')}
            className="hidden"
          />
          <input
            ref={lockFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleUploadWp(e, 'lock')}
            className="hidden"
          />

          {isSolidColor && theme.homeWallpaper.type === 'gradient' && (
            <ColorRow
              label="Заливка фона"
              value={theme.homeWallpaper.gradientFrom}
              onChange={(hex) =>
                onChange((p) => ({
                  ...p,
                  homeWallpaper: {
                    ...p.homeWallpaper,
                    type: 'gradient',
                    gradientFrom: hex,
                    gradientMid: hex,
                    gradientTo: hex,
                  },
                }))
              }
            />
          )}

          {!isSolidColor && theme.homeWallpaper.type === 'gradient' && (
            <div className="space-y-2">
              <ColorRow
                label="Цвет 1 (верх)"
                value={theme.homeWallpaper.gradientFrom}
                onChange={(hex) =>
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: { ...p.homeWallpaper, gradientFrom: hex },
                  }))
                }
              />
              <ColorRow
                label="Цвет 2 (центр)"
                value={theme.homeWallpaper.gradientMid}
                onChange={(hex) =>
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: { ...p.homeWallpaper, gradientMid: hex },
                  }))
                }
              />
              <ColorRow
                label="Цвет 3 (низ)"
                value={theme.homeWallpaper.gradientTo}
                onChange={(hex) =>
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: { ...p.homeWallpaper, gradientTo: hex },
                  }))
                }
              />
              <SliderRow
                label="Угол градиента"
                value={theme.homeWallpaper.gradientAngle}
                min={0}
                max={360}
                unit="°"
                onChange={(gradientAngle) =>
                  onChange((p) => ({
                    ...p,
                    homeWallpaper: { ...p.homeWallpaper, gradientAngle },
                  }))
                }
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => homeFileRef.current?.click()}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-[#E2E8F0] transition-colors cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#E5B567]" />
            <span>Загрузить своё фото для фона</span>
          </button>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-[#94A3B8]">Или выбрать готовую основу</div>
            <div className="grid grid-cols-6 gap-1.5">
              {PRESET_WALLPAPERS.map((wp) => {
                const active =
                  theme.homeWallpaper.type === 'preset' && theme.homeWallpaper.presetId === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    title={wp.name}
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        homeWallpaper: { ...p.homeWallpaper, type: 'preset', presetId: wp.id },
                      }))
                    }
                    className={`aspect-[9/14] rounded-lg overflow-hidden border cursor-pointer ${
                      active ? 'border-[#E5B567] ring-1 ring-[#E5B567]/50' : 'border-white/10'
                    }`}
                  >
                    <img src={wp.url} alt={wp.name} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <SliderRow
              label="Затемнение"
              value={theme.homeWallpaper.dim}
              min={0}
              max={60}
              unit="%"
              onChange={(dim) =>
                onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, dim } }))
              }
            />
            <SliderRow
              label="Размытие"
              value={theme.homeWallpaper.blur}
              min={0}
              max={14}
              unit="px"
              onChange={(blur) =>
                onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, blur } }))
              }
            />
            <SliderRow
              label="Ч/Б (монохром)"
              value={theme.homeWallpaper.grayscale ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={(grayscale) =>
                onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, grayscale } }))
              }
            />
            <ToggleRow
              label="Виньетка"
              checked={theme.homeWallpaper.vignette}
              onChange={(vignette) =>
                onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, vignette } }))
              }
            />
            <ToggleRow
              label="Отдельные обои на блокировку"
              checked={!theme.syncLockWallpaper}
              onChange={(separate) =>
                onChange((p) => ({ ...p, syncLockWallpaper: !separate }))
              }
            />
            {!theme.syncLockWallpaper && (
              <button
                type="button"
                onClick={() => lockFileRef.current?.click()}
                className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-[#CBD5E1] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#E5B567]" />
                <span>Загрузить фото для блокировки</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* === STEP 2: CLOCK & LOCK SCREEN === */}
      {step === 'clock' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Часы на блокировке</div>
            <SegmentedControl<ClockLayout>
              size="xs"
              options={CLOCK_LAYOUTS}
              value={theme.lockScreen.clockLayout}
              onChange={(clockLayout) => {
                onSwitchScreen('lock');
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, clockLayout } }));
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Часы на рабочем столе</div>
            <SegmentedControl<HomeClockStyle>
              size="xs"
              options={HOME_CLOCK_STYLES}
              value={theme.lockScreen.homeClockStyle || 'poster'}
              onChange={(homeClockStyle) => {
                onSwitchScreen('home');
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, homeClockStyle } }));
              }}
            />
          </div>

          <ColorRow
            label="Цвет текста часов"
            value={theme.lockScreen.textColor}
            onChange={(textColor) =>
              onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, textColor } }))
            }
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#CBD5E1]">Подпись внизу экрана</label>
            <input
              type="text"
              maxLength={48}
              value={theme.lockScreen.hintText}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  lockScreen: { ...p.lockScreen, hintText: e.target.value },
                }))
              }
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-sm text-white focus:border-[#E5B567]/60 focus:outline-none"
            />
          </div>

          <div className="pt-2 border-t border-white/[0.08] space-y-1">
            <ToggleRow
              label="Показывать дату"
              checked={theme.lockScreen.showDate}
              onChange={(showDate) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showDate } }))
              }
            />
            <ToggleRow
              label="Показывать погоду"
              checked={theme.lockScreen.showWeather}
              onChange={(showWeather) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showWeather } }))
              }
            />
            <ToggleRow
              label="Секунды"
              checked={theme.lockScreen.showSeconds}
              onChange={(showSeconds) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showSeconds } }))
              }
            />
            <ToggleRow
              label="Уведомление"
              checked={theme.lockScreen.showNotification}
              onChange={(showNotification) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showNotification } }))
              }
            />
            <ToggleRow
              label="Камера и фонарик"
              checked={theme.lockScreen.showShortcuts}
              onChange={(showShortcuts) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showShortcuts } }))
              }
            />
          </div>
        </div>
      )}

      {/* === STEP 3: ICONS (INCL. CUSTOM PNG PER ICON!) === */}
      {step === 'icons' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Форма</div>
            <SegmentedControl<IconShape>
              size="xs"
              options={ICON_SHAPES}
              value={theme.icons.shape}
              onChange={(shape) => onChange((p) => ({ ...p, icons: { ...p.icons, shape } }))}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Стиль и материал</div>
            <div className="grid grid-cols-3 gap-1.5">
              {ICON_STYLES.map((st) => {
                const active = theme.icons.style === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({ ...p, icons: { ...p.icons, style: st.value } }))
                    }
                    className={`min-h-[34px] rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[#1D2536] border-[#E5B567]/70 text-white font-semibold'
                        : 'bg-white/[0.04] border-white/[0.06] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <ColorRow
              label="Фон иконок"
              value={theme.icons.baseColor}
              onChange={(baseColor) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, baseColor } }))
              }
            />
            <ColorRow
              label="Второй цвет"
              value={theme.icons.secondaryColor}
              onChange={(secondaryColor) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, secondaryColor } }))
              }
            />
            <ColorRow
              label="Цвет символа"
              value={theme.icons.glyphColor}
              onChange={(glyphColor) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, glyphColor } }))
              }
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.08]">
            <SliderRow
              label="Скругление"
              value={theme.icons.cornerRadius}
              min={12}
              max={50}
              unit="%"
              onChange={(cornerRadius) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, cornerRadius } }))
              }
            />
            <SliderRow
              label="Размер символа"
              value={theme.icons.glyphScale}
              min={42}
              max={70}
              unit="%"
              onChange={(glyphScale) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, glyphScale } }))
              }
            />
            <SliderRow
              label="Рамка"
              value={theme.icons.borderWidth}
              min={0}
              max={3}
              unit="px"
              onChange={(borderWidth) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, borderWidth } }))
              }
            />
            <ToggleRow
              label="Тень"
              checked={theme.icons.showShadow}
              onChange={(showShadow) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, showShadow } }))
              }
            />
          </div>

          {/* 18-icon manual editor with custom PNG upload */}
          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Свой вид каждой иконки (нажми)
              </div>
              {Object.keys(theme.icons.overrides).length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({ ...p, icons: { ...p.icons, overrides: {} } }))
                  }
                  className="text-[11px] text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  Сбросить все
                </button>
              )}
            </div>

            <div className="grid grid-cols-6 gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] place-items-center">
              {HUAWEI_APP_ICONS.map((app) => (
                <IconTile
                  key={app.id}
                  app={app}
                  config={theme.icons}
                  polarity={theme.colors.polarity}
                  size={36}
                  selected={selectedIconId === app.id}
                  onClick={() => onSelectIcon(selectedIconId === app.id ? null : app.id)}
                />
              ))}
            </div>

            <input
              ref={iconFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleUploadCustomIcon(e)}
              className="hidden"
            />

            {selectedApp && (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{selectedApp.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((p) => {
                        const next = { ...p.icons.overrides };
                        delete next[selectedApp.id];
                        return { ...p, icons: { ...p.icons, overrides: next } };
                      })
                    }
                    className="text-[11px] text-[#94A3B8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Сбросить
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => iconFileRef.current?.click()}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#E5B567]/40 bg-[#E5B567]/[0.06] hover:bg-[#E5B567]/[0.12] text-xs font-semibold text-[#F4E4C1] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#E5B567]" />
                  <span>
                    {selectedOverride?.customImageUrl
                      ? 'Заменить картинку иконки'
                      : 'Загрузить свою картинку PNG/JPG'}
                  </span>
                </button>

                <ColorRow
                  label="Фон"
                  value={selectedOverride?.bgColor || theme.icons.baseColor}
                  onChange={(bgColor) =>
                    onChange((p) => ({
                      ...p,
                      icons: {
                        ...p.icons,
                        overrides: {
                          ...p.icons.overrides,
                          [selectedApp.id]: {
                            ...p.icons.overrides[selectedApp.id],
                            bgColor,
                          },
                        },
                      },
                    }))
                  }
                />
                <ColorRow
                  label="Символ"
                  value={selectedOverride?.glyphColor || theme.icons.glyphColor}
                  onChange={(glyphColor) =>
                    onChange((p) => ({
                      ...p,
                      icons: {
                        ...p.icons,
                        overrides: {
                          ...p.icons.overrides,
                          [selectedApp.id]: {
                            ...p.icons.overrides[selectedApp.id],
                            glyphColor,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* === STEP 4: COLORS === */}
      {step === 'colors' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">Системный режим</div>
            <SegmentedControl<'dark' | 'light'>
              options={[
                { value: 'dark', label: 'Тёмная тема' },
                { value: 'light', label: 'Светлая тема' },
              ]}
              value={theme.colors.polarity}
              onChange={(polarity) =>
                onChange((prev) => ({
                  ...prev,
                  colors: {
                    ...prev.colors,
                    polarity,
                    folderColor: polarity === 'dark' ? '#171C26' : '#F4F5F7',
                    labelColor: polarity === 'dark' ? '#F8FAFC' : '#101828',
                  },
                }))
              }
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <ColorRow
              label="Главный акцент"
              value={theme.colors.accent}
              onChange={(accent) => onChange((p) => ({ ...p, colors: { ...p.colors, accent } }))}
            />
            <ColorRow
              label="Второй акцент"
              value={theme.colors.accentSecondary}
              onChange={(accentSecondary) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, accentSecondary } }))
              }
            />
            <ColorRow
              label="Цвет подписей"
              value={theme.colors.labelColor}
              onChange={(labelColor) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, labelColor } }))
              }
            />
            <ColorRow
              label="Цвет папок"
              value={theme.colors.folderColor}
              onChange={(folderColor) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, folderColor } }))
              }
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <div className="text-xs font-semibold text-[#CBD5E1]">Нижний док</div>
            <SegmentedControl<'glass' | 'solid' | 'hidden'>
              size="xs"
              options={[
                { value: 'glass', label: 'Стекло' },
                { value: 'solid', label: 'Плотный' },
                { value: 'hidden', label: 'Скрыть' },
              ]}
              value={theme.colors.dockStyle}
              onChange={(dockStyle) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, dockStyle } }))
              }
            />
          </div>
        </div>
      )}

      {/* === STEP 5: MANUAL PASSPORT & EXPORT === */}
      {step === 'export' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Название</label>
              <input
                type="text"
                maxLength={40}
                value={theme.meta.title}
                onChange={(e) =>
                  onChange((p) => ({ ...p, meta: { ...p.meta, title: e.target.value } }))
                }
                className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-sm text-white focus:border-[#E5B567]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Автор</label>
              <input
                type="text"
                maxLength={32}
                value={theme.meta.author}
                onChange={(e) =>
                  onChange((p) => ({ ...p, meta: { ...p.meta, author: e.target.value } }))
                }
                className="w-full min-h-[38px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs text-white focus:border-[#E5B567]/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">Версия</label>
                <input
                  type="text"
                  maxLength={16}
                  value={theme.meta.version}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, meta: { ...p.meta, version: e.target.value } }))
                  }
                  className="w-full min-h-[38px] rounded-lg bg-white/[0.04] border border-white/10 px-2.5 text-xs font-mono text-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">Система</label>
                <select
                  value={theme.meta.targetOS}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      meta: { ...p.meta, targetOS: e.target.value as TargetOS },
                    }))
                  }
                  className="w-full min-h-[38px] rounded-lg bg-[#161D2B] border border-white/10 px-2.5 text-xs text-white focus:outline-none"
                >
                  <option value="HarmonyOS 3–4">HarmonyOS 3–4</option>
                  <option value="EMUI 12–14">EMUI 12–14</option>
                  <option value="EMUI 10–11">EMUI 10–11</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Описание</label>
              <textarea
                rows={2}
                maxLength={180}
                value={theme.meta.briefInfo}
                onChange={(e) =>
                  onChange((p) => ({ ...p, meta: { ...p.meta, briefInfo: e.target.value } }))
                }
                className="w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 text-xs text-[#E2E8F0] resize-none focus:border-[#E5B567]/60 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void onExportHwt()}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] disabled:opacity-60 px-4 text-sm font-bold text-white shadow-[0_10px_28px_-8px_rgba(214,40,57,0.75)] transition-all cursor-pointer"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting ? 'Собираем .hwt...' : 'Скачать готовый файл .hwt'}</span>
          </button>

          {exportProgress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span className="truncate">{exportProgress.label}</span>
                <span className="font-mono tabular-nums">{exportProgress.percent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#E5B567] transition-all duration-200"
                  style={{ width: `${exportProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={auxExport !== null}
              onClick={async () => {
                setAuxExport('wp');
                try {
                  await exportWallpaperPair(theme);
                  onNotify('Обои JPG сохранены');
                } finally {
                  setAuxExport(null);
                }
              }}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] font-medium text-[#CBD5E1] cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5 text-[#E5B567]" />
              <span>Обои</span>
            </button>
            <button
              type="button"
              disabled={auxExport !== null}
              onClick={async () => {
                setAuxExport('icons');
                try {
                  await exportIconSheetPng(theme);
                  onNotify('Лист иконок PNG сохранён');
                } finally {
                  setAuxExport(null);
                }
              }}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] font-medium text-[#CBD5E1] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#E5B567]" />
              <span>Иконки</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportProjectJson(theme);
                onNotify('Проект JSON сохранён');
              }}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] font-medium text-[#CBD5E1] cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-[#E5B567]" />
              <span>JSON</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
