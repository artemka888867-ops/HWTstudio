import React, { useEffect, useState } from 'react';
import {
  BatteryFull,
  Bell,
  Bluetooth,
  Camera,
  ChevronRight,
  CloudSun,
  Flashlight,
  MapPin,
  Moon,
  Music2,
  Navigation,
  Palette,
  Play,
  RotateCcw,
  Search,
  Signal,
  Smartphone,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import { HUAWEI_APP_ICONS, PRESET_WALLPAPERS } from '../data/presets';
import { HuaweiTheme, PhoneScreen, WallpaperConfig } from '../types/theme';
import { hexToRgba, relativeLuminance } from '../utils/color';
import { IconTile } from './IconTile';

interface PhonePreviewProps {
  theme: HuaweiTheme;
  screen: PhoneScreen;
  selectedIconId: string | null;
  onSelectIcon: (id: string) => void;
  onUnlock?: () => void;
  compact?: boolean;
}

function resolveWallpaperStyle(wp: WallpaperConfig): {
  imageUrl: string | null;
  gradientCss: string;
} {
  const gradientCss = `linear-gradient(${wp.gradientAngle}deg, ${wp.gradientFrom} 0%, ${wp.gradientMid} 50%, ${wp.gradientTo} 100%)`;
  if (wp.type === 'upload' && wp.customDataUrl) {
    return { imageUrl: wp.customDataUrl, gradientCss };
  }
  if (wp.type === 'preset') {
    const preset = PRESET_WALLPAPERS.find((p) => p.id === wp.presetId);
    return { imageUrl: preset?.url ?? null, gradientCss };
  }
  return { imageUrl: null, gradientCss };
}

export const PhonePreview: React.FC<PhonePreviewProps> = ({
  theme,
  screen,
  selectedIconId,
  onSelectIcon,
  onUnlock,
  compact = false,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [imgFailed, setImgFailed] = useState<string | null>(null);
  const [quickToggles, setQuickToggles] = useState({
    wifi: true,
    bluetooth: true,
    flashlight: false,
    location: true,
    dnd: false,
    rotate: false,
  });
  const [brightness, setBrightness] = useState(72);
  const [volume, setVolume] = useState(58);
  const [settingsToggles, setSettingsToggles] = useState({
    autoDark: theme.colors.polarity === 'dark',
    eyeComfort: false,
    nfc: true,
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setImgFailed(null);
  }, [theme.homeWallpaper.presetId, theme.homeWallpaper.customDataUrl, theme.lockWallpaper.presetId, theme.lockWallpaper.customDataUrl]);

  const activeWallpaper =
    screen === 'lock' && !theme.syncLockWallpaper ? theme.lockWallpaper : theme.homeWallpaper;
  const wpResolved = resolveWallpaperStyle(activeWallpaper);
  const showImage = Boolean(wpResolved.imageUrl) && imgFailed !== wpResolved.imageUrl;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const isDarkUi = theme.colors.polarity === 'dark';
  const statusBarLight =
    screen === 'control' || screen === 'settings'
      ? isDarkUi
      : screen === 'lock'
        ? relativeLuminance(theme.lockScreen.textColor) > 0.45
        : relativeLuminance(theme.colors.labelColor) > 0.45;
  const statusColor = statusBarLight ? 'rgba(255,255,255,0.94)' : 'rgba(16,24,40,0.88)';

  const dockIcons = HUAWEI_APP_ICONS.filter((a) => a.inDock);
  const gridIcons = HUAWEI_APP_ICONS.filter((a) => !a.inDock).slice(0, 12);

  const phoneWidth = compact ? 270 : 310;
  const phoneHeight = compact ? 574 : 656;
  const iconSize = compact ? 42 : 48;

  const surfacePanelBg = isDarkUi ? '#181B22' : '#FFFFFF';
  const surfaceBg = isDarkUi ? '#0C0E13' : '#F2F4F7';
  const primaryText = isDarkUi ? '#F9FAFB' : '#101828';
  const secondaryText = isDarkUi ? '#9CA3AF' : '#667085';
  const dividerColor = isDarkUi ? 'rgba(255,255,255,0.08)' : 'rgba(16,24,40,0.08)';

  const dateLabel = 'Воскресенье, 20 декабря';

  return (
    <div
      className="relative mx-auto select-none transition-transform duration-200"
      style={{ width: phoneWidth + 18, height: phoneHeight + 18 }}
    >
      {/* Side hardware buttons (Huawei Mate style) */}
      <span
        aria-hidden="true"
        className="absolute -right-[3px] top-[148px] w-[3px] h-16 rounded-r-sm bg-[#3A3F47]"
      />
      <span
        aria-hidden="true"
        className="absolute -right-[3px] top-[232px] w-[3px] h-11 rounded-r-sm bg-[#C8102E]"
      />

      {/* Titanium frame */}
      <div
        className="w-full h-full rounded-[48px] p-[9px] ring-1 ring-white/15 shadow-[0_32px_72px_-18px_rgba(16,24,40,0.46),0_4px_14px_rgba(16,24,40,0.18)]"
        style={{
          background:
            'linear-gradient(145deg, #343942 0%, #191C22 42%, #0D0F13 100%)',
        }}
      >
        {/* Inner screen glass */}
        <div
          className="relative w-full h-full rounded-[40px] overflow-hidden"
          style={{ background: wpResolved.gradientCss }}
        >
          {/* Subtle glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 26%, rgba(255,255,255,0) 78%, rgba(255,255,255,0.03) 100%)',
            }}
          />

          {/* Wallpaper layer */}
          {(() => {
            const filters: string[] = [];
            if (activeWallpaper.blur > 0) filters.push(`blur(${activeWallpaper.blur}px)`);
            if ((activeWallpaper.grayscale ?? 0) > 0) filters.push(`grayscale(${activeWallpaper.grayscale}%)`);
            const filterCss = filters.length > 0 ? filters.join(' ') : undefined;
            const transformCss = activeWallpaper.blur > 0 ? 'scale(1.08)' : undefined;

            return showImage && wpResolved.imageUrl ? (
              <img
                src={wpResolved.imageUrl}
                alt="Обои темы"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(wpResolved.imageUrl)}
                className="absolute inset-0 w-full h-full object-cover"
                style={{
                  filter: filterCss,
                  transform: transformCss,
                }}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  background: wpResolved.gradientCss,
                  filter: filterCss,
                  transform: transformCss,
                }}
              />
            );
          })()}

          {/* Dim overlay */}
          {activeWallpaper.dim > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: `rgba(0,0,0,${activeWallpaper.dim / 100})` }}
            />
          )}

          {/* Vignette */}
          {activeWallpaper.vignette && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.48) 100%)',
              }}
            />
          )}

          {/* Control center / Settings backdrop scrim */}
          {screen === 'control' && (
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={{
                backgroundColor: isDarkUi ? 'rgba(11,13,18,0.78)' : 'rgba(242,244,247,0.82)',
                backdropFilter: 'blur(26px)',
                WebkitBackdropFilter: 'blur(26px)',
              }}
            />
          )}
          {screen === 'settings' && (
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={{ backgroundColor: surfaceBg }}
            />
          )}

          {/* Status bar & punch-hole camera */}
          <div
            className="relative z-20 flex items-center justify-between px-5 pt-3 pb-1 text-[11px] font-semibold"
            style={{ color: statusColor }}
          >
            <span className="font-mono tabular-nums">
              {hh}:{mm}
            </span>
            <div className="w-[10px] h-[10px] rounded-full bg-[#0B0C0F] ring-1 ring-white/10" />
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" strokeWidth={2.2} />
              <Wifi className="w-3 h-3" strokeWidth={2.2} />
              <BatteryFull className="w-3.5 h-3.5" strokeWidth={2.2} />
            </div>
          </div>

          {/* === LOCK SCREEN === */}
          {screen === 'lock' && (
            <div className="relative z-10 flex flex-col justify-between h-[calc(100%-34px)] px-5 pt-7 pb-6">
              <div style={{ color: theme.lockScreen.textColor }}>
                {theme.lockScreen.clockLayout === 'classic' && (
                  <div className="text-center">
                    <div className="font-bold leading-none tracking-[-0.04em] tabular-nums text-[62px]">
                      {hh}:{mm}
                      {theme.lockScreen.showSeconds && (
                        <span className="text-[22px] font-medium opacity-75 ml-1">:{ss}</span>
                      )}
                    </div>
                    {theme.lockScreen.showDate && (
                      <div className="mt-2 text-[13px] font-medium opacity-85">{dateLabel}</div>
                    )}
                    {theme.lockScreen.showWeather && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium opacity-80">
                        <CloudSun className="w-3.5 h-3.5" />
                        <span>−2° · Облачно с прояснениями</span>
                      </div>
                    )}
                  </div>
                )}

                {theme.lockScreen.clockLayout === 'stacked' && (
                  <div className="text-center pt-1">
                    <div className="font-extrabold leading-[0.88] tracking-[-0.04em] tabular-nums text-[78px]">
                      <div>{hh}</div>
                      <div style={{ color: theme.colors.accentSecondary }}>{mm}</div>
                    </div>
                    {theme.lockScreen.showSeconds && (
                      <div className="mt-1 font-mono text-xs opacity-70 tabular-nums">{ss} сек</div>
                    )}
                    {theme.lockScreen.showDate && (
                      <div className="mt-3 text-[13px] font-medium opacity-85">{dateLabel}</div>
                    )}
                    {theme.lockScreen.showWeather && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[12px] opacity-80">
                        <CloudSun className="w-3.5 h-3.5" />
                        <span>Москва · −2°</span>
                      </div>
                    )}
                  </div>
                )}

                {theme.lockScreen.clockLayout === 'editorial' && (
                  <div className="text-left pl-1">
                    {theme.lockScreen.showDate && (
                      <div className="text-[12px] font-semibold opacity-80">{dateLabel}</div>
                    )}
                    <div className="mt-1 font-extrabold leading-[0.95] tracking-[-0.04em] tabular-nums text-[66px]">
                      {hh}:{mm}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[12px] opacity-85">
                      {theme.lockScreen.showSeconds && (
                        <span className="font-mono tabular-nums">{ss}с</span>
                      )}
                      {theme.lockScreen.showWeather && (
                        <span className="inline-flex items-center gap-1">
                          <CloudSun className="w-3.5 h-3.5" />
                          <span>−2° Облачно</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {theme.lockScreen.clockLayout === 'minimal' && (
                  <div className="text-left pl-1 pt-2">
                    <div className="font-light leading-none tracking-[-0.03em] tabular-nums text-[52px]">
                      {hh}:{mm}
                      {theme.lockScreen.showSeconds && (
                        <span className="text-[18px] opacity-65 ml-1">:{ss}</span>
                      )}
                    </div>
                    <div className="mt-2.5 flex flex-col gap-0.5 text-[12px] opacity-80">
                      {theme.lockScreen.showDate && <span>{dateLabel}</span>}
                      {theme.lockScreen.showWeather && <span>−2° · Ветер 3 м/с</span>}
                    </div>
                  </div>
                )}

                {theme.lockScreen.clockLayout === 'poster' && (
                  <div className="text-center pt-1">
                    {theme.lockScreen.showDate && (
                      <div className="text-[17px] font-bold tracking-[-0.01em] opacity-95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                        вс, 20 дек.
                      </div>
                    )}
                    <div
                      className="font-bold leading-[0.86] tracking-[-0.02em] tabular-nums drop-shadow-[0_8px_24px_rgba(0,0,0,0.42)]"
                      style={{
                        fontFamily: "'Oswald', 'Manrope', sans-serif",
                        fontSize: compact ? 84 : 98,
                      }}
                    >
                      {hh}:{mm}
                    </div>
                    {theme.lockScreen.showWeather && (
                      <div className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium opacity-80">
                        <CloudSun className="w-3.5 h-3.5" />
                        <span>−2° · Снег</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {theme.lockScreen.showNotification && (
                  <div
                    className="rounded-2xl p-3 border backdrop-blur-md"
                    style={{
                      backgroundColor: isDarkUi ? 'rgba(20,22,28,0.62)' : 'rgba(255,255,255,0.78)',
                      borderColor: isDarkUi ? 'rgba(255,255,255,0.14)' : 'rgba(16,24,40,0.08)',
                      color: isDarkUi ? '#F9FAFB' : '#101828',
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] opacity-75">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Bell className="w-3 h-3" style={{ color: theme.colors.accent }} />
                        Темы Huawei
                      </span>
                      <span className="font-mono tabular-nums">сейчас</span>
                    </div>
                    <div className="mt-1 text-[12px] font-semibold">
                      {theme.meta.title} готова к экспорту
                    </div>
                    <div className="text-[11px] opacity-75 truncate">
                      {theme.meta.targetOS} · {HUAWEI_APP_ICONS.length} значков
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between px-1">
                  {theme.lockScreen.showShortcuts ? (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border"
                      style={{
                        backgroundColor: 'rgba(16,24,40,0.34)',
                        borderColor: 'rgba(255,255,255,0.22)',
                        color: '#FFFFFF',
                      }}
                    >
                      <Flashlight className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-10" />
                  )}

                  <button
                    type="button"
                    onClick={() => onUnlock?.()}
                    title="Разблокировать (открыть рабочий стол)"
                    className="flex flex-col items-center gap-1.5 flex-1 px-2 group cursor-pointer"
                  >
                    <span
                      className="text-[10.5px] font-medium text-center leading-tight opacity-85 group-hover:opacity-100 transition-opacity"
                      style={{ color: theme.lockScreen.textColor }}
                    >
                      {theme.lockScreen.hintText || 'Проведите вверх'}
                    </span>
                    <span
                      className="w-24 h-1 rounded-full opacity-75 group-hover:w-28 group-hover:opacity-100 transition-all duration-150"
                      style={{ backgroundColor: theme.lockScreen.textColor }}
                    />
                  </button>

                  {theme.lockScreen.showShortcuts ? (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border"
                      style={{
                        backgroundColor: 'rgba(16,24,40,0.34)',
                        borderColor: 'rgba(255,255,255,0.22)',
                        color: '#FFFFFF',
                      }}
                    >
                      <Camera className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-10" />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* === HOME SCREEN === */}
          {screen === 'home' && (
            <div className="relative z-10 flex flex-col justify-between h-[calc(100%-34px)] px-4 pt-5 pb-4">
              <div>
                {/* Huawei Weather & Clock Widget */}
                {theme.lockScreen.homeClockStyle === 'poster' ? (
                  <div
                    className="mb-4 px-0.5 text-center"
                    style={{ color: theme.lockScreen.textColor || theme.colors.labelColor }}
                  >
                    <div className="text-[14px] font-bold tracking-[-0.01em] opacity-95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                      вс, 20 дек.
                    </div>
                    <div
                      className="font-bold leading-[0.86] tracking-[-0.02em] tabular-nums drop-shadow-[0_6px_22px_rgba(0,0,0,0.48)]"
                      style={{
                        fontFamily: "'Oswald', 'Manrope', sans-serif",
                        fontSize: compact ? 76 : 90,
                      }}
                    >
                      {hh}:{mm}
                    </div>
                  </div>
                ) : theme.lockScreen.homeClockStyle === 'minimal' ? (
                  <div
                    className="mb-4 px-1.5 flex items-baseline justify-between"
                    style={{ color: theme.colors.labelColor }}
                  >
                    <div className="text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums">
                      {hh}:{mm}
                    </div>
                    <div className="text-[11px] opacity-80">вс, 20 дек. · −2°</div>
                  </div>
                ) : (
                  <div
                    className="mb-5 px-1.5 flex items-end justify-between"
                    style={{ color: theme.colors.labelColor }}
                  >
                    <div>
                      <div className="text-[38px] font-light leading-none tracking-[-0.03em] tabular-nums">
                        {hh}:{mm}
                      </div>
                      <div className="mt-1 text-[11px] font-medium opacity-85">{dateLabel}</div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-[16px] font-semibold tabular-nums">
                        <CloudSun className="w-4 h-4" />
                        <span>−2°</span>
                      </div>
                      <div className="text-[10.5px] opacity-80">Москва</div>
                    </div>
                  </div>
                )}

                {/* App Icons Grid */}
                <div className="grid grid-cols-4 gap-x-2 gap-y-3.5">
                  {gridIcons.slice(0, 11).map((app) => (
                    <div key={app.id} className="flex flex-col items-center gap-1.5">
                      <IconTile
                        app={app}
                        config={theme.icons}
                        polarity={theme.colors.polarity}
                        size={iconSize}
                        selected={selectedIconId === app.id}
                        onClick={() => onSelectIcon(app.id)}
                      />
                      <span
                        className="text-[10px] font-medium truncate max-w-[60px] leading-tight"
                        style={{
                          color: theme.colors.labelColor,
                          textShadow:
                            relativeLuminance(theme.colors.labelColor) > 0.5
                              ? '0 1px 2px rgba(0,0,0,0.45)'
                              : '0 1px 2px rgba(255,255,255,0.4)',
                        }}
                      >
                        {app.label}
                      </span>
                    </div>
                  ))}

                  {/* Mini folder preview */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className="grid grid-cols-2 gap-1 p-1.5 rounded-[24%] backdrop-blur-md border"
                      style={{
                        width: iconSize,
                        height: iconSize,
                        backgroundColor: hexToRgba(theme.colors.folderColor, 0.72),
                        borderColor: isDarkUi ? 'rgba(255,255,255,0.16)' : 'rgba(16,24,40,0.12)',
                      }}
                    >
                      {HUAWEI_APP_ICONS.slice(12, 16).map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-[26%]"
                          style={{
                            backgroundColor:
                              theme.icons.style === 'tinted'
                                ? sub.defaultBg
                                : theme.icons.baseColor,
                            opacity: 0.9,
                          }}
                        />
                      ))}
                    </div>
                    <span
                      className="text-[10px] font-medium leading-tight"
                      style={{ color: theme.colors.labelColor }}
                    >
                      Инструменты
                    </span>
                  </div>
                </div>
              </div>

              {/* Pagination dots + Dock */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className="w-3 h-1 rounded-full"
                    style={{ backgroundColor: theme.colors.labelColor, opacity: 0.9 }}
                  />
                  <span
                    className="w-1 h-1 rounded-full"
                    style={{ backgroundColor: theme.colors.labelColor, opacity: 0.35 }}
                  />
                  <span
                    className="w-1 h-1 rounded-full"
                    style={{ backgroundColor: theme.colors.labelColor, opacity: 0.35 }}
                  />
                </div>

                <div
                  className="grid grid-cols-4 gap-2 px-2.5 py-2.5 rounded-[26px]"
                  style={
                    theme.colors.dockStyle === 'hidden'
                      ? undefined
                      : theme.colors.dockStyle === 'solid'
                        ? {
                            backgroundColor: isDarkUi ? '#14161D' : '#FFFFFF',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                          }
                        : {
                            backgroundColor: isDarkUi
                              ? 'rgba(18,20,26,0.44)'
                              : 'rgba(255,255,255,0.48)',
                            backdropFilter: 'blur(18px)',
                            WebkitBackdropFilter: 'blur(18px)',
                            border: isDarkUi
                              ? '1px solid rgba(255,255,255,0.14)'
                              : '1px solid rgba(255,255,255,0.55)',
                          }
                  }
                >
                  {dockIcons.map((app) => (
                    <div key={app.id} className="flex items-center justify-center">
                      <IconTile
                        app={app}
                        config={theme.icons}
                        polarity={theme.colors.polarity}
                        size={iconSize}
                        selected={selectedIconId === app.id}
                        onClick={() => onSelectIcon(app.id)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === CONTROL CENTER === */}
          {screen === 'control' && (
            <div className="relative z-10 flex flex-col gap-3.5 px-4 pt-3 pb-5 h-[calc(100%-34px)] overflow-y-auto studio-scroll">
              <div className="flex items-center justify-between" style={{ color: primaryText }}>
                <div>
                  <div className="text-[15px] font-bold">Панель управления</div>
                  <div className="text-[11px]" style={{ color: secondaryText }}>
                    {theme.meta.targetOS}
                  </div>
                </div>
                <div
                  className="text-[11px] font-mono tabular-nums px-2 py-1 rounded-lg"
                  style={{
                    backgroundColor: isDarkUi ? 'rgba(255,255,255,0.08)' : 'rgba(16,24,40,0.06)',
                    color: primaryText,
                  }}
                >
                  86%
                </div>
              </div>

              {/* Quick toggles 2x3 */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
                    { key: 'bluetooth', label: 'Bluetooth', icon: Bluetooth },
                    { key: 'flashlight', label: 'Фонарик', icon: Flashlight },
                    { key: 'location', label: 'Геолокация', icon: MapPin },
                    { key: 'dnd', label: 'Не беспокоить', icon: Moon },
                    { key: 'rotate', label: 'Поворот', icon: RotateCcw },
                  ] as const
                ).map(({ key, label, icon: Icon }) => {
                  const active = quickToggles[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setQuickToggles((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl transition-colors duration-150"
                      style={{
                        backgroundColor: active
                          ? theme.colors.accent
                          : isDarkUi
                            ? 'rgba(255,255,255,0.09)'
                            : 'rgba(255,255,255,0.88)',
                        color: active ? '#FFFFFF' : primaryText,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Media Card */}
              <div
                className="rounded-2xl p-3 flex items-center gap-3 border"
                style={{
                  backgroundColor: isDarkUi ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.9)',
                  borderColor: dividerColor,
                  color: primaryText,
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${theme.colors.accent}, ${theme.colors.accentSecondary})`,
                  }}
                >
                  <Music2 className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold truncate">Ночной проспект</div>
                  <div className="text-[10.5px] truncate" style={{ color: secondaryText }}>
                    Huawei Music · 01:48
                  </div>
                </div>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.colors.accent, color: '#FFFFFF' }}
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
              </div>

              {/* Brightness & Volume */}
              <div
                className="rounded-2xl p-3.5 space-y-3 border"
                style={{
                  backgroundColor: isDarkUi ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.9)',
                  borderColor: dividerColor,
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]" style={{ color: secondaryText }}>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Sun className="w-3.5 h-3.5" style={{ color: theme.colors.accent }} />
                      Яркость
                    </span>
                    <span className="font-mono tabular-nums">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                    style={{
                      accentColor: theme.colors.accent,
                      background: `linear-gradient(to right, ${theme.colors.accent} ${brightness}%, ${dividerColor} ${brightness}%)`,
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]" style={{ color: secondaryText }}>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Volume2 className="w-3.5 h-3.5" style={{ color: theme.colors.accent }} />
                      Громкость
                    </span>
                    <span className="font-mono tabular-nums">{volume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                    style={{
                      accentColor: theme.colors.accent,
                      background: `linear-gradient(to right, ${theme.colors.accent} ${volume}%, ${dividerColor} ${volume}%)`,
                    }}
                  />
                </div>
              </div>

              {/* Super Device quick card */}
              <div
                className="rounded-2xl p-3 flex items-center justify-between border mt-auto"
                style={{
                  backgroundColor: isDarkUi ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.86)',
                  borderColor: dividerColor,
                  color: primaryText,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4" style={{ color: theme.colors.accent }} />
                  <span className="text-[12px] font-semibold">Устройство+</span>
                </div>
                <Navigation className="w-3.5 h-3.5" style={{ color: secondaryText }} />
              </div>
            </div>
          )}

          {/* === SETTINGS SCREEN === */}
          {screen === 'settings' && (
            <div className="relative z-10 flex flex-col px-4 pt-3 pb-5 h-[calc(100%-34px)] overflow-y-auto studio-scroll">
              <div className="text-[22px] font-bold tracking-[-0.02em]" style={{ color: primaryText }}>
                Настройки
              </div>

              <div
                className="mt-2.5 mb-3 flex items-center gap-2 px-3 py-2 rounded-xl text-[12px]"
                style={{
                  backgroundColor: isDarkUi ? 'rgba(255,255,255,0.07)' : '#E5E7EB',
                  color: secondaryText,
                }}
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>Поиск в настройках</span>
              </div>

              {/* Active Theme Card */}
              <div
                className="rounded-2xl p-3 mb-3 flex items-center gap-3 border"
                style={{
                  backgroundColor: surfacePanelBg,
                  borderColor: dividerColor,
                }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  <Palette className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold truncate" style={{ color: primaryText }}>
                    {theme.meta.title}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: secondaryText }}>
                    Активная тема · {theme.meta.version}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: secondaryText }} />
              </div>

              {/* Settings Group 1 */}
              <div
                className="rounded-2xl overflow-hidden border mb-3"
                style={{ backgroundColor: surfacePanelBg, borderColor: dividerColor }}
              >
                {[
                  { label: 'Wi-Fi', value: 'Studio_5G' },
                  { label: 'Bluetooth', value: 'Включено' },
                  { label: 'Мобильная сеть', value: 'LTE' },
                ].map((item, idx) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
                    style={{
                      borderTop: idx > 0 ? `1px solid ${dividerColor}` : undefined,
                      color: primaryText,
                    }}
                  >
                    <span className="font-medium">{item.label}</span>
                    <span className="inline-flex items-center gap-1 text-[11.5px]" style={{ color: secondaryText }}>
                      {item.value}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                ))}
              </div>

              {/* Settings Toggles */}
              <div
                className="rounded-2xl overflow-hidden border"
                style={{ backgroundColor: surfacePanelBg, borderColor: dividerColor }}
              >
                {(
                  [
                    { key: 'autoDark', label: 'Тёмный режим' },
                    { key: 'eyeComfort', label: 'Защита зрения' },
                    { key: 'nfc', label: 'Бесконтактно (NFC)' },
                  ] as const
                ).map((item, idx) => {
                  const on = item.key === 'autoDark' ? isDarkUi : settingsToggles[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        if (item.key !== 'autoDark') {
                          setSettingsToggles((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }));
                        }
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
                      style={{
                        borderTop: idx > 0 ? `1px solid ${dividerColor}` : undefined,
                        color: primaryText,
                      }}
                    >
                      <span className="font-medium">{item.label}</span>
                      <span
                        className="relative inline-flex h-5 w-9 rounded-full transition-colors duration-150"
                        style={{ backgroundColor: on ? theme.colors.accent : dividerColor }}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs mt-0.5 transition-transform duration-150 ${
                            on ? 'translate-x-[18px]' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className="mt-3 text-center text-[10.5px] font-mono tabular-nums"
                style={{ color: secondaryText }}
              >
                {theme.meta.resolution} · {theme.meta.targetOS}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
