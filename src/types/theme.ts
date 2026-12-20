export type ThemePolarity = 'dark' | 'light';
export type TargetOS = 'EMUI 12–14' | 'EMUI 10–11' | 'HarmonyOS 3–4';
export type PhoneScreen = 'lock' | 'home' | 'control' | 'settings';
export type StudioTab = 'ai' | 'wallpaper' | 'design' | 'export';

export type WallpaperSourceType = 'preset' | 'gradient' | 'upload';
export type ClockLayout = 'classic' | 'stacked' | 'editorial' | 'minimal' | 'poster';
export type HomeClockStyle = 'widget' | 'poster' | 'minimal';
export type IconShape = 'squircle' | 'rounded' | 'circle' | 'square' | 'diamond';
export type IconStyle = 'solid' | 'tinted' | 'outline' | 'glass' | 'gradient' | 'duotone';

export interface WallpaperConfig {
  type: WallpaperSourceType;
  presetId: string;
  customDataUrl: string | null;
  gradientFrom: string;
  gradientMid: string;
  gradientTo: string;
  gradientAngle: number;
  dim: number; // 0..65
  blur: number; // 0..16 px
  grayscale?: number; // 0..100 %
  vignette: boolean;
}

export interface LockScreenConfig {
  clockLayout: ClockLayout;
  homeClockStyle?: HomeClockStyle;
  textColor: string;
  showSeconds: boolean;
  showDate: boolean;
  showWeather: boolean;
  showShortcuts: boolean;
  showNotification: boolean;
  hintText: string;
}

export interface ColorSystemConfig {
  polarity: ThemePolarity;
  accent: string;
  accentSecondary: string;
  dockStyle: 'glass' | 'solid' | 'hidden';
  labelColor: string;
  folderColor: string;
}

export interface CustomAppIconOverride {
  bgColor?: string;
  glyphColor?: string;
  customImageUrl?: string;
}

export interface IconPackConfig {
  shape: IconShape;
  style: IconStyle;
  baseColor: string;
  secondaryColor: string;
  glyphColor: string;
  cornerRadius: number; // 12..50 %
  glyphScale: number; // 42..72 %
  borderWidth: number; // 0..3 px
  showShadow: boolean;
  overrides: Record<string, CustomAppIconOverride>;
}

export interface ThemeMeta {
  title: string;
  author: string;
  version: string;
  targetOS: TargetOS;
  briefInfo: string;
  resolution: '1080x2400' | '1224x2700' | '1080x2340';
}

export interface HuaweiTheme {
  id: string;
  updatedAt: number;
  meta: ThemeMeta;
  homeWallpaper: WallpaperConfig;
  syncLockWallpaper: boolean;
  lockWallpaper: WallpaperConfig;
  colors: ColorSystemConfig;
  lockScreen: LockScreenConfig;
  icons: IconPackConfig;
}

export interface HuaweiAppIconDef {
  id: string;
  label: string;
  packageName: string;
  category: 'system' | 'media' | 'utility';
  defaultBg: string;
  inDock?: boolean;
  glyph:
    | 'phone'
    | 'messages'
    | 'camera'
    | 'gallery'
    | 'settings'
    | 'browser'
    | 'music'
    | 'video'
    | 'weather'
    | 'clock'
    | 'calendar'
    | 'calculator'
    | 'notes'
    | 'themes'
    | 'files'
    | 'optimizer'
    | 'contacts'
    | 'recorder';
}

export interface PresetWallpaper {
  id: string;
  name: string;
  url: string;
  dominantColor: string;
  recommendedPolarity: ThemePolarity;
}

export type WallpaperCatalogSource = 'all' | 'wallhaven' | 'wikimedia' | 'nasa' | 'artic';

export interface WallpaperCatalogItem {
  id: string;
  source: Exclude<WallpaperCatalogSource, 'all'>;
  sourceLabel: string;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  author?: string;
}

