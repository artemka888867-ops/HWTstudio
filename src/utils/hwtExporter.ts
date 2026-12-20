import JSZip from 'jszip';
import { HUAWEI_APP_ICONS, PRESET_WALLPAPERS } from '../data/presets';
import { HuaweiAppIconDef, HuaweiTheme, WallpaperConfig } from '../types/theme';
import { GLYPH_PATHS, GLYPH_SOLID_PATHS } from '../components/AppGlyph';
import { hexToRgba, mixHex, toHuaweiArgb } from './color';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getWallpaperUrl(wp: WallpaperConfig): string | null {
  if (wp.type === 'upload' && wp.customDataUrl) return wp.customDataUrl;
  if (wp.type === 'preset') {
    const found = PRESET_WALLPAPERS.find((p) => p.id === wp.presetId);
    return found ? found.url : PRESET_WALLPAPERS[0]?.url ?? null;
  }
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Не удалось загрузить изображение: ${src}`));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
) {
  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;
  let dw = targetW;
  let dh = targetH;
  let dx = 0;
  let dy = 0;
  if (imgRatio > targetRatio) {
    dw = targetH * imgRatio;
    dx = (targetW - dw) / 2;
  } else {
    dh = targetW / imgRatio;
    dy = (targetH - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function parseResolution(res: HuaweiTheme['meta']['resolution']): { w: number; h: number } {
  const [wStr, hStr] = res.split('x');
  return { w: Number(wStr) || 1080, h: Number(hStr) || 2400 };
}

export async function renderWallpaperCanvas(
  wp: WallpaperConfig,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const src = getWallpaperUrl(wp);

  ctx.save();
  const filterParts: string[] = [];
  if (wp.blur > 0) filterParts.push(`blur(${Math.round((wp.blur / 360) * width)}px)`);
  if ((wp.grayscale ?? 0) > 0) filterParts.push(`grayscale(${Math.min(100, Math.max(0, wp.grayscale ?? 0))}%)`);
  if (filterParts.length > 0) {
    ctx.filter = filterParts.join(' ');
  }

  let drawn = false;
  if (src) {
    try {
      const img = await loadImage(src);
      // Slight bleed when blurred so edges never turn transparent
      const pad = wp.blur > 0 ? Math.round(wp.blur * 3.5) : 0;
      ctx.save();
      ctx.translate(-pad, -pad);
      drawCoverImage(ctx, img, width + pad * 2, height + pad * 2);
      ctx.restore();
      drawn = true;
    } catch {
      drawn = false;
    }
  }

  if (!drawn) {
    const rad = ((wp.gradientAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const halfLen = Math.hypot(width, height) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * halfLen,
      cy - Math.sin(rad) * halfLen,
      cx + Math.cos(rad) * halfLen,
      cy + Math.sin(rad) * halfLen,
    );
    grad.addColorStop(0, wp.gradientFrom);
    grad.addColorStop(0.5, wp.gradientMid);
    grad.addColorStop(1, wp.gradientTo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  if (wp.dim > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.65, wp.dim / 100)})`;
    ctx.fillRect(0, 0, width, height);
  }

  if (wp.vignette) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Не удалось сформировать изображение'));
      },
      type,
      quality,
    );
  });
}

function traceIconShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  shape: HuaweiTheme['icons']['shape'],
  cornerRadiusPct: number,
) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === 'diamond') {
    const cx = x + s / 2;
    const cy = y + s / 2;
    const r = s * 0.14;
    ctx.moveTo(cx + r * 0.7, y + r * 0.7);
    ctx.lineTo(x + s - r * 0.7, cy - r * 0.7);
    ctx.quadraticCurveTo(x + s, cy, x + s - r * 0.7, cy + r * 0.7);
    ctx.lineTo(cx + r * 0.7, y + s - r * 0.7);
    ctx.quadraticCurveTo(cx, y + s, cx - r * 0.7, y + s - r * 0.7);
    ctx.lineTo(x + r * 0.7, cy + r * 0.7);
    ctx.quadraticCurveTo(x, cy, x + r * 0.7, cy - r * 0.7);
    ctx.lineTo(cx - r * 0.7, y + r * 0.7);
    ctx.quadraticCurveTo(cx, y, cx + r * 0.7, y + r * 0.7);
    ctx.closePath();
    return;
  }
  let radiusRatio = cornerRadiusPct / 100;
  if (shape === 'squircle') radiusRatio = Math.max(0.24, Math.min(0.34, radiusRatio));
  if (shape === 'square') radiusRatio = 0.08;
  const r = s * Math.min(0.5, radiusRatio);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + s - r, y);
  ctx.quadraticCurveTo(x + s, y, x + s, y + r);
  ctx.lineTo(x + s, y + s - r);
  ctx.quadraticCurveTo(x + s, y + s, x + s - r, y + s);
  ctx.lineTo(x + r, y + s);
  ctx.quadraticCurveTo(x, y + s, x, y + s - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderIconCanvas(
  appDef: HuaweiAppIconDef,
  theme: HuaweiTheme,
  size = 192,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { icons } = theme;
  const override = icons.overrides[appDef.id] ?? {};
  const pad = Math.round(size * (icons.showShadow ? 0.08 : 0.04));
  const inner = size - pad * 2;

  const baseColor = override.bgColor || icons.baseColor;
  const glyphColor = override.glyphColor || icons.glyphColor;
  const accentBg = override.bgColor || appDef.defaultBg;

  if (icons.showShadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = size * 0.08;
    ctx.shadowOffsetY = size * 0.03;
    traceIconShape(ctx, pad, pad, inner, icons.shape, icons.cornerRadius);
    ctx.fillStyle = icons.style === 'outline' ? 'rgba(0,0,0,0.2)' : baseColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  traceIconShape(ctx, pad, pad, inner, icons.shape, icons.cornerRadius);
  ctx.clip();

  if (override.customImageUrl) {
    try {
      const customImg = await loadImage(override.customImageUrl);
      drawCoverImage(ctx, customImg, size, size);
      ctx.restore();
      return canvas;
    } catch {
      // fall back to styled icon
    }
  }

  if (icons.style === 'solid') {
    ctx.fillStyle = baseColor;
    ctx.fillRect(pad, pad, inner, inner);
  } else if (icons.style === 'tinted') {
    ctx.fillStyle = accentBg;
    ctx.fillRect(pad, pad, inner, inner);
    const sheen = ctx.createLinearGradient(pad, pad, pad, pad + inner);
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(pad, pad, inner, inner);
  } else if (icons.style === 'glass') {
    ctx.fillStyle = hexToRgba(baseColor, 0.72);
    ctx.fillRect(pad, pad, inner, inner);
    const highlight = ctx.createLinearGradient(pad, pad, pad + inner, pad + inner);
    highlight.addColorStop(0, 'rgba(255,255,255,0.24)');
    highlight.addColorStop(0.5, 'rgba(255,255,255,0.04)');
    highlight.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = highlight;
    ctx.fillRect(pad, pad, inner, inner);
  } else if (icons.style === 'gradient') {
    const grad = ctx.createLinearGradient(pad, pad, pad + inner, pad + inner);
    grad.addColorStop(0, override.bgColor || icons.baseColor);
    grad.addColorStop(1, override.bgColor ? mixHex(override.bgColor, '#000000', 0.3) : icons.secondaryColor);
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, inner, inner);
  } else if (icons.style === 'outline') {
    ctx.fillStyle = hexToRgba(baseColor, 0.42);
    ctx.fillRect(pad, pad, inner, inner);
  } else if (icons.style === 'duotone') {
    ctx.fillStyle = hexToRgba(baseColor, 0.94);
    ctx.fillRect(pad, pad, inner, inner);
  }

  // Draw SVG glyph centered
  const isDuotone = icons.style === 'duotone';
  const glyphSize = inner * ((isDuotone ? Math.min(82, icons.glyphScale + 12) : icons.glyphScale) / 100);
  const strokeW = icons.style === 'outline' ? 1.85 : 1.9;
  const resolvedGlyphColor = icons.style === 'tinted' && !override.glyphColor ? '#FFFFFF' : glyphColor;
  const svgStr = isDuotone
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(glyphSize)}" height="${Math.round(glyphSize)}" viewBox="0 0 24 24" fill="${resolvedGlyphColor}">${GLYPH_SOLID_PATHS[appDef.glyph]}</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(glyphSize)}" height="${Math.round(glyphSize)}" viewBox="0 0 24 24" fill="none" stroke="${resolvedGlyphColor}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round">${GLYPH_PATHS[appDef.glyph]}</svg>`;
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const glyphImg = await loadImage(svgUrl);
    ctx.drawImage(
      glyphImg,
      pad + (inner - glyphSize) / 2,
      pad + (inner - glyphSize) / 2,
      glyphSize,
      glyphSize,
    );
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  ctx.restore();

  if (icons.borderWidth > 0 || icons.style === 'outline' || icons.style === 'glass') {
    const bw = Math.max(icons.borderWidth, icons.style === 'outline' ? 1.5 : icons.style === 'glass' ? 1 : 0) * (size / 60);
    if (bw > 0) {
      ctx.save();
      traceIconShape(ctx, pad + bw / 2, pad + bw / 2, inner - bw, icons.shape, icons.cornerRadius);
      ctx.lineWidth = bw;
      ctx.strokeStyle =
        icons.style === 'outline'
          ? hexToRgba(glyphColor, 0.58)
          : theme.colors.polarity === 'dark'
            ? 'rgba(255,255,255,0.28)'
            : 'rgba(16,24,40,0.14)';
      ctx.stroke();
      ctx.restore();
    }
  }

  return canvas;
}

function buildDescriptionXml(theme: HuaweiTheme): string {
  const { meta } = theme;
  return `<?xml version="1.0" encoding="utf-8"?>
<HwTheme>
    <title>${escapeXml(meta.title)}</title>
    <title-cn>${escapeXml(meta.title)}</title-cn>
    <author>${escapeXml(meta.author)}</author>
    <designer>${escapeXml(meta.author)}</designer>
    <screen>FHD</screen>
    <resolution>${escapeXml(meta.resolution)}</resolution>
    <version>${escapeXml(meta.version)}</version>
    <font>Default</font>
    <font-cn>默认</font-cn>
    <briefinfo>${escapeXml(meta.briefInfo)}</briefinfo>
</HwTheme>
`;
}

function buildLauncherThemeXml(theme: HuaweiTheme): string {
  const { colors } = theme;
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="workspace_text_color">${toHuaweiArgb(colors.labelColor)}</color>
    <color name="folder_background_color">${toHuaweiArgb(colors.folderColor, 'D9')}</color>
    <color name="dock_background_color">${toHuaweiArgb(colors.polarity === 'dark' ? '#121316' : '#FFFFFF', colors.dockStyle === 'solid' ? 'F2' : colors.dockStyle === 'glass' ? '59' : '00')}</color>
    <color name="accent_color">${toHuaweiArgb(colors.accent)}</color>
</resources>
`;
}

function buildSystemUiThemeXml(theme: HuaweiTheme): string {
  const { colors } = theme;
  const bg = colors.polarity === 'dark' ? '#0D0E12' : '#F4F5F7';
  const surface = colors.polarity === 'dark' ? '#1A1C23' : '#FFFFFF';
  const textPrimary = colors.polarity === 'dark' ? '#F9FAFB' : '#101828';
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="system_accent_color">${toHuaweiArgb(colors.accent)}</color>
    <color name="system_accent_secondary_color">${toHuaweiArgb(colors.accentSecondary)}</color>
    <color name="qs_panel_background">${toHuaweiArgb(bg, 'E6')}</color>
    <color name="qs_tile_active_color">${toHuaweiArgb(colors.accent)}</color>
    <color name="qs_tile_inactive_color">${toHuaweiArgb(surface, 'CC')}</color>
    <color name="qs_text_primary">${toHuaweiArgb(textPrimary)}</color>
</resources>
`;
}

function buildUnlockThemeXml(theme: HuaweiTheme): string {
  const { lockScreen } = theme;
  return `<?xml version="1.0" encoding="utf-8"?>
<HwLockScreen>
    <layout>${escapeXml(lockScreen.clockLayout)}</layout>
    <textColor>${toHuaweiArgb(lockScreen.textColor)}</textColor>
    <showDate>${lockScreen.showDate}</showDate>
    <showWeather>${lockScreen.showWeather}</showWeather>
    <showShortcuts>${lockScreen.showShortcuts}</showShortcuts>
    <hint>${escapeXml(lockScreen.hintText)}</hint>
</HwLockScreen>
`;
}

function buildReadmeRu(theme: HuaweiTheme): string {
  return `Тема: ${theme.meta.title}
Автор: ${theme.meta.author}
Версия: ${theme.meta.version}
Совместимость: ${theme.meta.targetOS}
Разрешение: ${theme.meta.resolution}

Как установить файл .hwt на смартфон Huawei / Honor:
1. Подключите телефон к компьютеру или откройте приложение «Файлы» на смартфоне.
2. Переместите скачанный файл "${slugify(theme.meta.title)}.hwt" в папку:
   Внутренняя память → Huawei → Themes
   (на старых моделях Honor: Внутренняя память → HWThemes).
3. Откройте стандартное приложение «Темы» → «Я» → «Мои темы».
4. Выберите тему «${theme.meta.title}» и нажмите «Применить».
5. При желании перезагрузите смартфон для полного обновления значков и шторки.

Создано в HWT Studio.
`;
}

export function slugify(input: string): string {
  const translitMap: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  return (
    input
      .toLowerCase()
      .split('')
      .map((ch) => translitMap[ch] ?? ch)
      .join('')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'huawei_theme'
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function renderPreviewIconsJpeg(theme: HuaweiTheme): Promise<Blob> {
  const w = 540;
  const h = 960;
  const canvas = await renderWallpaperCanvas(theme.homeWallpaper, w, h);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sample = HUAWEI_APP_ICONS.slice(0, 12);
    const cols = 4;
    const iconSize = 86;
    const gapX = 28;
    const gapY = 48;
    const startX = (w - (cols * iconSize + (cols - 1) * gapX)) / 2;
    const startY = 230;
    ctx.font = '600 18px Manrope, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < sample.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (iconSize + gapX);
      const y = startY + row * (iconSize + gapY);
      const iconCanvas = await renderIconCanvas(sample[i], theme, iconSize * 2);
      ctx.drawImage(iconCanvas, x, y, iconSize, iconSize);
      ctx.fillStyle = theme.colors.labelColor;
      ctx.fillText(sample[i].label, x + iconSize / 2, y + iconSize + 24);
    }
  }
  return canvasToBlob(canvas, 'image/jpeg', 0.88);
}

async function renderPreviewUnlockJpeg(theme: HuaweiTheme): Promise<Blob> {
  const w = 540;
  const h = 960;
  const wp = theme.syncLockWallpaper ? theme.homeWallpaper : theme.lockWallpaper;
  const canvas = await renderWallpaperCanvas(wp, w, h);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = theme.lockScreen.textColor;
    ctx.textAlign = 'center';
    ctx.font = '700 108px Manrope, sans-serif';
    ctx.fillText('09:41', w / 2, 260);
    if (theme.lockScreen.showDate) {
      ctx.font = '500 24px Manrope, sans-serif';
      ctx.globalAlpha = 0.86;
      ctx.fillText('Воскресенье, 20 декабря', w / 2, 305);
      ctx.globalAlpha = 1;
    }
    ctx.font = '500 20px Manrope, sans-serif';
    ctx.globalAlpha = 0.78;
    ctx.fillText(theme.lockScreen.hintText, w / 2, h - 68);
    ctx.globalAlpha = 1;
  }
  return canvasToBlob(canvas, 'image/jpeg', 0.88);
}

export async function exportHwtArchive(
  theme: HuaweiTheme,
  onProgress?: (label: string, percent: number) => void,
): Promise<{ filename: string; bytes: number; iconCount: number }> {
  const { w, h } = parseResolution(theme.meta.resolution);
  const rootZip = new JSZip();

  onProgress?.('Генерация description.xml и ресурсов системы', 12);
  rootZip.file('description.xml', buildDescriptionXml(theme));
  rootZip.file('README_ANDROID.txt', buildReadmeRu(theme));

  onProgress?.('Рендеринг обоев рабочего стола', 28);
  const homeCanvas = await renderWallpaperCanvas(theme.homeWallpaper, w, h);
  const homeBlob = await canvasToBlob(homeCanvas, 'image/jpeg', 0.92);
  rootZip.file('wallpaper/home_wallpaper_0.jpg', homeBlob);

  onProgress?.('Рендеринг экрана блокировки', 44);
  const lockWp = theme.syncLockWallpaper ? theme.homeWallpaper : theme.lockWallpaper;
  const lockCanvas = await renderWallpaperCanvas(lockWp, w, h);
  const lockBlob = await canvasToBlob(lockCanvas, 'image/jpeg', 0.92);
  rootZip.file('unlock/wallpaper.jpg', lockBlob);
  rootZip.file('unlock/theme.xml', buildUnlockThemeXml(theme));

  onProgress?.('Сборка пакета иконок (192×192 PNG)', 62);
  const iconsZip = new JSZip();
  for (const appDef of HUAWEI_APP_ICONS) {
    const iconCanvas = await renderIconCanvas(appDef, theme, 192);
    const pngBlob = await canvasToBlob(iconCanvas, 'image/png');
    iconsZip.file(`res/drawable-xxhdpi/${appDef.packageName}.png`, pngBlob);
  }
  const iconsArchiveBlob = await iconsZip.generateAsync({ type: 'blob', compression: 'STORE' });
  rootZip.file('icons', iconsArchiveBlob);

  onProgress?.('Создание модулей лаунчера и шторки', 78);
  const launcherZip = new JSZip();
  launcherZip.file('theme.xml', buildLauncherThemeXml(theme));
  const launcherBlob = await launcherZip.generateAsync({ type: 'blob', compression: 'STORE' });
  rootZip.file('com.huawei.android.launcher', launcherBlob);

  const systemUiZip = new JSZip();
  systemUiZip.file('theme.xml', buildSystemUiThemeXml(theme));
  const systemUiBlob = await systemUiZip.generateAsync({ type: 'blob', compression: 'STORE' });
  rootZip.file('com.android.systemui', systemUiBlob);

  onProgress?.('Формирование миниатюр предпросмотра', 88);
  const previewIcons = await renderPreviewIconsJpeg(theme);
  const previewUnlock = await renderPreviewUnlockJpeg(theme);
  rootZip.file('preview/preview_icons_0.jpg', previewIcons);
  rootZip.file('preview/preview_widget_0.jpg', previewIcons);
  rootZip.file('preview/preview_unlock_0.jpg', previewUnlock);

  onProgress?.('Упаковка архива .hwt', 96);
  const finalBlob = await rootZip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    mimeType: 'application/octet-stream',
  });

  const filename = `${slugify(theme.meta.title)}.hwt`;
  triggerDownload(finalBlob, filename);
  onProgress?.('Готово', 100);

  return {
    filename,
    bytes: finalBlob.size,
    iconCount: HUAWEI_APP_ICONS.length,
  };
}

export async function exportWallpaperPair(theme: HuaweiTheme): Promise<void> {
  const { w, h } = parseResolution(theme.meta.resolution);
  const base = slugify(theme.meta.title);

  const homeCanvas = await renderWallpaperCanvas(theme.homeWallpaper, w, h);
  const homeBlob = await canvasToBlob(homeCanvas, 'image/jpeg', 0.94);
  triggerDownload(homeBlob, `${base}_home_${theme.meta.resolution}.jpg`);

  if (!theme.syncLockWallpaper) {
    const lockCanvas = await renderWallpaperCanvas(theme.lockWallpaper, w, h);
    const lockBlob = await canvasToBlob(lockCanvas, 'image/jpeg', 0.94);
    setTimeout(() => {
      triggerDownload(lockBlob, `${base}_lock_${theme.meta.resolution}.jpg`);
    }, 350);
  }
}

export async function exportIconSheetPng(theme: HuaweiTheme): Promise<void> {
  const cols = 6;
  const rows = Math.ceil(HUAWEI_APP_ICONS.length / cols);
  const cell = 176;
  const pad = 44;
  const w = cols * cell + pad * 2;
  const h = rows * (cell + 26) + pad * 2 + 56;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = theme.colors.polarity === 'dark' ? '#0F1117' : '#F4F5F7';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = theme.colors.polarity === 'dark' ? '#F9FAFB' : '#101828';
  ctx.font = '700 28px Manrope, sans-serif';
  ctx.fillText(`${theme.meta.title} — Иконки (${HUAWEI_APP_ICONS.length})`, pad, pad + 26);

  ctx.textAlign = 'center';
  ctx.font = '500 15px Manrope, sans-serif';
  for (let i = 0; i < HUAWEI_APP_ICONS.length; i++) {
    const app = HUAWEI_APP_ICONS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * cell + (cell - 124) / 2;
    const y = pad + 56 + row * (cell + 26);
    const iconCanvas = await renderIconCanvas(app, theme, 192);
    ctx.drawImage(iconCanvas, x, y, 124, 124);
    ctx.fillStyle = theme.colors.polarity === 'dark' ? '#D1D5DB' : '#475467';
    ctx.fillText(app.label, x + 62, y + 148);
  }

  const blob = await canvasToBlob(canvas, 'image/png');
  triggerDownload(blob, `${slugify(theme.meta.title)}_icons.png`);
}

export function exportProjectJson(theme: HuaweiTheme): void {
  const json = JSON.stringify(theme, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${slugify(theme.meta.title)}.hwt-project.json`);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}
