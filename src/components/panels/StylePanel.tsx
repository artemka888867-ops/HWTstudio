import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { HUAWEI_APP_ICONS } from '../../data/presets';
import {
  ClockLayout,
  HomeClockStyle,
  HuaweiTheme,
  IconShape,
  IconStyle,
  PhoneScreen,
} from '../../types/theme';
import { IconTile } from '../IconTile';
import { ColorRow, SectionHeader, SegmentedControl, SliderRow, ToggleRow } from '../StudioControls';

interface StylePanelProps {
  theme: HuaweiTheme;
  selectedIconId: string | null;
  onSelectIcon: (id: string | null) => void;
  onChange: (updater: (prev: HuaweiTheme) => HuaweiTheme) => void;
  onSwitchScreen: (screen: PhoneScreen) => void;
}

type StyleSubTab = 'colors' | 'lock' | 'icons';

const HOLIDAY_SWATCHES = [
  { name: 'Пепел', hex: '#949390' },
  { name: 'Клюква', hex: '#D62839' },
  { name: 'Золото', hex: '#E5B567' },
  { name: 'Ель', hex: '#10B981' },
  { name: 'Лёд', hex: '#38BDF8' },
  { name: 'Сталь', hex: '#64748B' },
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
  { value: 'duotone', label: 'Дуотон' },
  { value: 'glass', label: 'Стекло' },
  { value: 'solid', label: 'Плотный' },
  { value: 'tinted', label: 'Цвет' },
  { value: 'outline', label: 'Контур' },
  { value: 'gradient', label: 'Градиент' },
];

export const StylePanel: React.FC<StylePanelProps> = ({
  theme,
  selectedIconId,
  onSelectIcon,
  onChange,
  onSwitchScreen,
}) => {
  const [subTab, setSubTab] = useState<StyleSubTab>('colors');

  const selectedApp = selectedIconId
    ? HUAWEI_APP_ICONS.find((a) => a.id === selectedIconId) ?? null
    : null;
  const selectedOverride = selectedApp ? theme.icons.overrides[selectedApp.id] : undefined;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Дизайн"
        subtitle="Цвета системы, большие часы и стиль значков"
      />

      <SegmentedControl<StyleSubTab>
        options={[
          { value: 'colors', label: 'Цвета' },
          { value: 'lock', label: 'Часы' },
          { value: 'icons', label: 'Иконки' },
        ]}
        value={subTab}
        onChange={(next) => {
          setSubTab(next);
          if (next === 'lock') onSwitchScreen('lock');
          else if (next === 'icons') onSwitchScreen('home');
        }}
      />

      {/* === COLORS === */}
      {subTab === 'colors' && (
        <div className="space-y-5">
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
                    folderColor: polarity === 'dark' ? '#1A1A1D' : '#F4F5F7',
                    labelColor: polarity === 'dark' ? '#F8FAFC' : '#101828',
                  },
                }))
              }
            />
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#CBD5E1]">Быстрый акцент</div>
            <div className="grid grid-cols-6 gap-2">
              {HOLIDAY_SWATCHES.map((sw) => {
                const active = theme.colors.accent.toUpperCase() === sw.hex;
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        colors: { ...prev.colors, accent: sw.hex },
                      }))
                    }
                    className={`h-9 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'border-white ring-2 ring-white/30 scale-105'
                        : 'border-white/10 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <ColorRow
              label="Главный акцент"
              value={theme.colors.accent}
              onChange={(hex) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, accent: hex } }))
              }
            />
            <ColorRow
              label="Второй акцент"
              value={theme.colors.accentSecondary}
              onChange={(hex) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, accentSecondary: hex } }))
              }
            />
            <ColorRow
              label="Подписи иконок"
              value={theme.colors.labelColor}
              onChange={(hex) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, labelColor: hex } }))
              }
            />
            <ColorRow
              label="Цвет папок"
              value={theme.colors.folderColor}
              onChange={(hex) =>
                onChange((p) => ({ ...p, colors: { ...p.colors, folderColor: hex } }))
              }
            />
          </div>

          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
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

      {/* === CLOCKS & LOCK SCREEN === */}
      {subTab === 'lock' && (
        <div className="space-y-5">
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
              value={theme.lockScreen.homeClockStyle || 'widget'}
              onChange={(homeClockStyle) => {
                onSwitchScreen('home');
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, homeClockStyle } }));
              }}
            />
          </div>

          <ColorRow
            label="Цвет текста часов"
            value={theme.lockScreen.textColor}
            onChange={(hex) =>
              onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, textColor: hex } }))
            }
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Подпись внизу экрана
            </label>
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
              placeholder="Проведите вверх"
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-sm text-white placeholder:text-[#64748B] focus:border-[#E5B567]/60 focus:outline-none"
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
              label="Ярлыки камеры и фонарика"
              checked={theme.lockScreen.showShortcuts}
              onChange={(showShortcuts) =>
                onChange((p) => ({ ...p, lockScreen: { ...p.lockScreen, showShortcuts } }))
              }
            />
          </div>
        </div>
      )}

      {/* === ICONS === */}
      {subTab === 'icons' && (
        <div className="space-y-5">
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
            <div className="text-xs font-semibold text-[#CBD5E1]">Материал и стиль</div>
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
                    className={`min-h-[34px] rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#1D2536] border-[#E5B567]/60 text-white font-semibold'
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
              onChange={(hex) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, baseColor: hex } }))
              }
            />
            <ColorRow
              label="Второй оттенок"
              value={theme.icons.secondaryColor}
              onChange={(hex) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, secondaryColor: hex } }))
              }
            />
            <ColorRow
              label="Цвет символа"
              value={theme.icons.glyphColor}
              onChange={(hex) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, glyphColor: hex } }))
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
              min={44}
              max={68}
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
              label="Тень под значками"
              checked={theme.icons.showShadow}
              onChange={(showShadow) =>
                onChange((p) => ({ ...p, icons: { ...p.icons, showShadow } }))
              }
            />
          </div>

          {/* 18 Icons Picker */}
          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Отдельные иконки ({Object.keys(theme.icons.overrides).length})
              </div>
              {Object.keys(theme.icons.overrides).length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({ ...p, icons: { ...p.icons, overrides: {} } }))
                  }
                  className="text-[11px] font-medium text-[#94A3B8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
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

            {selectedApp && (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5">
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
                    className="text-[11px] text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    Сбросить
                  </button>
                </div>
                <ColorRow
                  label="Фон"
                  value={selectedOverride?.bgColor || theme.icons.baseColor}
                  onChange={(hex) =>
                    onChange((p) => ({
                      ...p,
                      icons: {
                        ...p.icons,
                        overrides: {
                          ...p.icons.overrides,
                          [selectedApp.id]: {
                            ...p.icons.overrides[selectedApp.id],
                            bgColor: hex,
                          },
                        },
                      },
                    }))
                  }
                />
                <ColorRow
                  label="Символ"
                  value={selectedOverride?.glyphColor || theme.icons.glyphColor}
                  onChange={(hex) =>
                    onChange((p) => ({
                      ...p,
                      icons: {
                        ...p.icons,
                        overrides: {
                          ...p.icons.overrides,
                          [selectedApp.id]: {
                            ...p.icons.overrides[selectedApp.id],
                            glyphColor: hex,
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
    </div>
  );
};
