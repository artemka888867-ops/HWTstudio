import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Ключ Gemini API недействителен или не настроен. Проверьте Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Превышен лимит запросов к Gemini API. Подождите немного и попробуйте снова.',
    };
  }
  return {
    status: 500,
    message: 'Не удалось получить ответ от ИИ. Попробуйте повторить запрос.',
  };
}

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function clamp(num: unknown, min: number, max: number, fallback: number): number {
  const n = typeof num === 'number' && Number.isFinite(num) ? num : fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function pickOne<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function extractBase64Image(dataUrl: unknown): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  // Guard against overly huge payloads (> ~5MB base64)
  if (match[2].length > 7_000_000) return null;
  return { mimeType, data: match[2] };
}

const KNOWN_APP_IDS = [
  'phone',
  'messages',
  'browser',
  'camera',
  'gallery',
  'settings',
  'themes',
  'music',
  'video',
  'weather',
  'clock',
  'calendar',
  'notes',
  'files',
  'calculator',
  'optimizer',
  'contacts',
  'recorder',
] as const;

const KNOWN_APP_ID_SET = new Set<string>(KNOWN_APP_IDS);

const WALLPAPER_ART_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short art recipe name.' },
    skyTop: { type: 'string', description: 'Top sky hex #RRGGBB' },
    skyMid: { type: 'string', description: 'Middle sky hex #RRGGBB' },
    skyBottom: { type: 'string', description: 'Bottom sky hex #RRGGBB' },
    accentGlow: { type: 'string', description: 'Primary ambient light glow hex #RRGGBB' },
    accentGlow2: { type: 'string', description: 'Secondary ambient light glow hex #RRGGBB' },
    auroraEnabled: { type: 'boolean' },
    auroraColor: { type: 'string', description: 'Aurora ribbon hex #RRGGBB' },
    celestial: { type: 'string', enum: ['none', 'moon', 'crescent', 'sun'] },
    celestialX: { type: 'integer', description: '15 to 85' },
    celestialY: { type: 'integer', description: '12 to 48' },
    celestialColor: { type: 'string', description: 'Moon/sun hex #RRGGBB' },
    landscape: {
      type: 'string',
      enum: ['none', 'mountains', 'pines', 'city', 'waves', 'dunes', 'crystals', 'street'],
    },
    horizonColor: { type: 'string', description: 'Foreground silhouette hex #RRGGBB' },
    horizonMidColor: { type: 'string', description: 'Midground ridge hex #RRGGBB' },
    bokehCount: { type: 'integer', description: '0 to 28' },
    bokehColor: { type: 'string', description: 'Warm or matching bokeh hex #RRGGBB' },
    particles: { type: 'string', enum: ['none', 'snow', 'stars', 'sparkles', 'rain'] },
    particleDensity: { type: 'integer', description: '0 to 100' },
    vignette: { type: 'boolean' },
    branches: { type: 'boolean', description: 'Bare winter tree branches framing top corners' },
    grain: { type: 'integer', description: 'Subtle film grain 0 to 40' },
    desaturate: { type: 'integer', description: 'Monochrome desaturation 0 to 100' },
    fireworks: { type: 'boolean', description: 'Glowing festive starburst fireworks in the upper sky' },
    stringLights: { type: 'boolean', description: 'Warm fairy light garlands draped at top corners' },
    christmasTree: { type: 'boolean', description: 'Glowing festive Christmas spruce tree with ornaments and star topper' },
  },
  required: [
    'title',
    'skyTop',
    'skyMid',
    'skyBottom',
    'accentGlow',
    'accentGlow2',
    'auroraEnabled',
    'auroraColor',
    'celestial',
    'celestialX',
    'celestialY',
    'celestialColor',
    'landscape',
    'horizonColor',
    'horizonMidColor',
    'bokehCount',
    'bokehColor',
    'particles',
    'particleDensity',
    'vignette',
    'branches',
    'grain',
    'desaturate',
    'fireworks',
    'stringLights',
    'christmasTree',
  ],
};

const PER_APP_COLOR_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string', enum: [...KNOWN_APP_IDS] },
    bgColor: { type: 'string', description: 'Tailored tile hex #RRGGBB' },
    glyphColor: { type: 'string', description: 'High-contrast glyph hex #RRGGBB' },
  },
  required: ['id', 'bgColor', 'glyphColor'],
};

const THEME_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Short 1-2 sentence explanation in Russian of the created aesthetic direction.',
    },
    meta: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short refined theme name (2-3 words).' },
        briefInfo: { type: 'string', description: 'Concise Russian store description (1 sentence).' },
        targetOS: { type: 'string', enum: ['EMUI 12–14', 'EMUI 10–11', 'HarmonyOS 3–4'] },
      },
      required: ['title', 'briefInfo', 'targetOS'],
    },
    wallpaper: {
      type: 'object',
      properties: {
        gradientFrom: { type: 'string', description: 'Hex color #RRGGBB' },
        gradientMid: { type: 'string', description: 'Hex color #RRGGBB' },
        gradientTo: { type: 'string', description: 'Hex color #RRGGBB' },
        gradientAngle: { type: 'integer', description: 'Angle 0 to 360' },
        dim: { type: 'integer', description: 'Dimming 0 to 45' },
        blur: { type: 'integer', description: 'Blur 0 to 12' },
        vignette: { type: 'boolean' },
      },
      required: ['gradientFrom', 'gradientMid', 'gradientTo', 'gradientAngle', 'dim', 'blur', 'vignette'],
    },
    artRecipe: WALLPAPER_ART_SCHEMA,
    colors: {
      type: 'object',
      properties: {
        polarity: { type: 'string', enum: ['dark', 'light'] },
        accent: { type: 'string', description: 'Primary accent hex color #RRGGBB' },
        accentSecondary: { type: 'string', description: 'Secondary accent hex color #RRGGBB' },
        dockStyle: { type: 'string', enum: ['glass', 'solid', 'hidden'] },
        labelColor: { type: 'string', description: 'High-contrast icon label hex #RRGGBB' },
        folderColor: { type: 'string', description: 'Folder surface hex #RRGGBB' },
      },
      required: ['polarity', 'accent', 'accentSecondary', 'dockStyle', 'labelColor', 'folderColor'],
    },
    lockScreen: {
      type: 'object',
      properties: {
        clockLayout: { type: 'string', enum: ['classic', 'stacked', 'editorial', 'minimal', 'poster'] },
        homeClockStyle: { type: 'string', enum: ['widget', 'poster', 'minimal'] },
        textColor: { type: 'string', description: 'High-contrast clock text hex #RRGGBB' },
        showDate: { type: 'boolean' },
        showWeather: { type: 'boolean' },
        showShortcuts: { type: 'boolean' },
        showNotification: { type: 'boolean' },
        hintText: { type: 'string', description: 'Short Russian unlock hint (max 4 words).' },
      },
      required: ['clockLayout', 'homeClockStyle', 'textColor', 'showDate', 'showWeather', 'showShortcuts', 'showNotification', 'hintText'],
    },
    icons: {
      type: 'object',
      properties: {
        shape: { type: 'string', enum: ['squircle', 'rounded', 'circle', 'square', 'diamond'] },
        style: { type: 'string', enum: ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] },
        baseColor: { type: 'string', description: 'Icon base hex #RRGGBB' },
        secondaryColor: { type: 'string', description: 'Icon secondary hex #RRGGBB' },
        glyphColor: { type: 'string', description: 'High-contrast glyph hex #RRGGBB' },
        cornerRadius: { type: 'integer', description: '12 to 50' },
        glyphScale: { type: 'integer', description: '44 to 68' },
        borderWidth: { type: 'integer', description: '0 to 3' },
        showShadow: { type: 'boolean' },
      },
      required: ['shape', 'style', 'baseColor', 'secondaryColor', 'glyphColor', 'cornerRadius', 'glyphScale', 'borderWidth', 'showShadow'],
    },
    perAppColors: {
      type: 'array',
      description: 'Tailored cohesive tile & glyph accents for 10 to 18 Huawei apps so the entire home screen looks hand-crafted.',
      items: PER_APP_COLOR_ITEM_SCHEMA,
    },
  },
  required: ['summary', 'meta', 'wallpaper', 'artRecipe', 'colors', 'lockScreen', 'icons', 'perAppColors'],
};

const WALLPAPER_ONLY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Short 1 sentence explanation in Russian describing the generated artwork.',
    },
    artRecipe: WALLPAPER_ART_SCHEMA,
    suggestedDim: { type: 'integer', description: '0 to 35' },
    suggestedAccent: { type: 'string', description: 'Harmonizing accent hex #RRGGBB' },
    suggestedClockColor: { type: 'string', description: 'High-contrast clock hex #RRGGBB' },
  },
  required: ['summary', 'artRecipe', 'suggestedDim', 'suggestedAccent', 'suggestedClockColor'],
};

const ICON_PACK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Short 1 sentence Russian description of the cohesive icon pack.',
    },
    icons: {
      type: 'object',
      properties: {
        shape: { type: 'string', enum: ['squircle', 'rounded', 'circle', 'square', 'diamond'] },
        style: { type: 'string', enum: ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] },
        baseColor: { type: 'string', description: 'Primary icon surface hex #RRGGBB' },
        secondaryColor: { type: 'string', description: 'Secondary icon tone hex #RRGGBB' },
        glyphColor: { type: 'string', description: 'High-contrast glyph hex #RRGGBB' },
        cornerRadius: { type: 'integer', description: '12 to 50' },
        glyphScale: { type: 'integer', description: '44 to 68' },
        borderWidth: { type: 'integer', description: '0 to 3' },
        showShadow: { type: 'boolean' },
      },
      required: ['shape', 'style', 'baseColor', 'secondaryColor', 'glyphColor', 'cornerRadius', 'glyphScale', 'borderWidth', 'showShadow'],
    },
    perAppColors: {
      type: 'array',
      description: 'Harmonious custom tile & glyph colors for 8 to 14 key Huawei apps so the home screen feels hand-crafted.',
      items: PER_APP_COLOR_ITEM_SCHEMA,
    },
  },
  required: ['summary', 'icons', 'perAppColors'],
};

const REFINE_THEME_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Short 1-2 sentence Russian confirmation explaining exactly what changed.',
    },
    meta: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        briefInfo: { type: 'string' },
      },
    },
    wallpaperPatch: {
      type: 'object',
      properties: {
        dim: { type: 'integer' },
        blur: { type: 'integer' },
        vignette: { type: 'boolean' },
        gradientFrom: { type: 'string' },
        gradientMid: { type: 'string' },
        gradientTo: { type: 'string' },
      },
    },
    updateArtRecipe: {
      type: 'boolean',
      description: 'Set true ONLY if the user asked to change or redraw the wallpaper itself.',
    },
    artRecipe: WALLPAPER_ART_SCHEMA,
    colorsPatch: {
      type: 'object',
      properties: {
        polarity: { type: 'string', enum: ['dark', 'light'] },
        accent: { type: 'string' },
        accentSecondary: { type: 'string' },
        dockStyle: { type: 'string', enum: ['glass', 'solid', 'hidden'] },
        labelColor: { type: 'string' },
        folderColor: { type: 'string' },
      },
    },
    lockScreenPatch: {
      type: 'object',
      properties: {
        clockLayout: { type: 'string', enum: ['classic', 'stacked', 'editorial', 'minimal', 'poster'] },
        homeClockStyle: { type: 'string', enum: ['widget', 'poster', 'minimal'] },
        textColor: { type: 'string' },
        showDate: { type: 'boolean' },
        showWeather: { type: 'boolean' },
        showShortcuts: { type: 'boolean' },
        showNotification: { type: 'boolean' },
        hintText: { type: 'string' },
      },
    },
    iconsPatch: {
      type: 'object',
      properties: {
        shape: { type: 'string', enum: ['squircle', 'rounded', 'circle', 'square', 'diamond'] },
        style: { type: 'string', enum: ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] },
        baseColor: { type: 'string' },
        secondaryColor: { type: 'string' },
        glyphColor: { type: 'string' },
        cornerRadius: { type: 'integer' },
        glyphScale: { type: 'integer' },
        borderWidth: { type: 'integer' },
        showShadow: { type: 'boolean' },
      },
    },
    perAppColors: {
      type: 'array',
      description: 'Optional updated per-app color overrides.',
      items: PER_APP_COLOR_ITEM_SCHEMA,
    },
  },
  required: ['summary', 'updateArtRecipe'],
};

function sanitizeArtRecipe(raw: Record<string, unknown> | undefined | null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    title: typeof src.title === 'string' && src.title.trim() ? src.title.trim().slice(0, 48) : 'Зимний арт',
    skyTop: safeHex(src.skyTop, '#070C16'),
    skyMid: safeHex(src.skyMid, '#102033'),
    skyBottom: safeHex(src.skyBottom, '#09111C'),
    accentGlow: safeHex(src.accentGlow, '#D62839'),
    accentGlow2: safeHex(src.accentGlow2, '#E5B567'),
    auroraEnabled: Boolean(src.auroraEnabled),
    auroraColor: safeHex(src.auroraColor, '#1D9A8A'),
    celestial: pickOne(src.celestial, ['none', 'moon', 'crescent', 'sun'] as const, 'crescent'),
    celestialX: clamp(src.celestialX, 15, 85, 72),
    celestialY: clamp(src.celestialY, 12, 48, 22),
    celestialColor: safeHex(src.celestialColor, '#F8F1DD'),
    landscape: pickOne(
      src.landscape,
      ['none', 'mountains', 'pines', 'city', 'waves', 'dunes', 'crystals', 'street'] as const,
      'pines',
    ),
    horizonColor: safeHex(src.horizonColor, '#05080F'),
    horizonMidColor: safeHex(src.horizonMidColor, '#121E2D'),
    bokehCount: clamp(src.bokehCount, 0, 28, 12),
    bokehColor: safeHex(src.bokehColor, '#F5C469'),
    particles: pickOne(src.particles, ['none', 'snow', 'stars', 'sparkles', 'rain'] as const, 'snow'),
    particleDensity: clamp(src.particleDensity, 0, 100, 58),
    vignette: src.vignette !== false,
    branches: Boolean(src.branches),
    grain: clamp(src.grain, 0, 40, 0),
    desaturate: clamp(src.desaturate, 0, 100, 0),
    fireworks: Boolean(src.fireworks),
    stringLights: Boolean(src.stringLights),
    christmasTree: Boolean(src.christmasTree),
  };
}

function relativeLuminance(hex: string): number {
  const c = hex.replace('#', '');
  if (c.length !== 6) return 0.5;
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(c.slice(0, 2), 16));
  const g = toLinear(parseInt(c.slice(2, 4), 16));
  const b = toLinear(parseInt(c.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function ensureReadableContrast(fgHex: string, bgHex: string, minRatio = 3.2): string {
  if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const whiteRatio = contrastRatio('#F8FAFC', bgHex);
  const darkRatio = contrastRatio('#14171D', bgHex);
  return whiteRatio >= darkRatio ? '#F8FAFC' : '#14171D';
}

interface WebSourceLink {
  title: string;
  url: string;
}

function safeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function extractWebSourcesFromInteraction(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): WebSourceLink[] {
  const seen = new Set<string>();
  const out: WebSourceLink[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const block of step.content ?? []) {
      if (block.type !== 'text') continue;
      for (const ann of block.annotations ?? []) {
        if (ann.type === 'url_citation' && ann.url) {
          const valid = safeHttpsUrl(ann.url);
          if (!valid || seen.has(valid)) continue;
          seen.add(valid);
          let label = typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : '';
          if (!label) {
            try {
              label = new URL(valid).hostname.replace(/^www\./, '');
            } catch {
              label = 'Источник';
            }
          }
          out.push({ title: label.slice(0, 72), url: valid });
          if (out.length >= 8) return out;
        }
      }
    }
  }
  return out;
}

function sanitizeIconOverrides(
  rawList: unknown,
): Record<string, { bgColor?: string; glyphColor?: string }> {
  const out: Record<string, { bgColor?: string; glyphColor?: string }> = {};
  if (!Array.isArray(rawList)) return out;
  for (const item of rawList.slice(0, 18)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    if (!KNOWN_APP_ID_SET.has(id)) continue;
    const bgColor = typeof obj.bgColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(obj.bgColor.trim())
      ? obj.bgColor.trim().toUpperCase()
      : undefined;
    const glyphColorRaw = typeof obj.glyphColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(obj.glyphColor.trim())
      ? obj.glyphColor.trim().toUpperCase()
      : undefined;
    const glyphColor = bgColor && glyphColorRaw
      ? ensureReadableContrast(glyphColorRaw, bgColor, 3.0)
      : glyphColorRaw;
    if (bgColor || glyphColor) {
      out[id] = { ...(bgColor ? { bgColor } : {}), ...(glyphColor ? { glyphColor } : {}) };
    }
  }
  return out;
}

const CRITIQUE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    overview: {
      type: 'string',
      description: 'Concise 1-2 sentence honest Russian design review of the Huawei theme.',
    },
    tips: {
      type: 'array',
      description: '3 to 4 concrete actionable improvements in Russian.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short 3-5 word title in Russian.' },
          reason: { type: 'string', description: '1 short sentence explaining why this helps legibility or cohesion.' },
          actionLabel: { type: 'string', description: 'Short button label in Russian (e.g. Усилить контраст).' },
          patch: {
            type: 'object',
            properties: {
              dim: { type: 'integer' },
              grayscale: { type: 'integer' },
              vignette: { type: 'boolean' },
              labelColor: { type: 'string' },
              clockTextColor: { type: 'string' },
              accent: { type: 'string' },
              dockStyle: { type: 'string', enum: ['glass', 'solid', 'hidden'] },
              iconStyle: { type: 'string', enum: ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] },
              iconBaseColor: { type: 'string' },
              iconGlyphColor: { type: 'string' },
              iconBorderWidth: { type: 'integer' },
              iconShowShadow: { type: 'boolean' },
              clockLayout: { type: 'string', enum: ['classic', 'stacked', 'editorial', 'minimal', 'poster'] },
              homeClockStyle: { type: 'string', enum: ['widget', 'poster', 'minimal'] },
            },
          },
        },
        required: ['title', 'reason', 'actionLabel', 'patch'],
      },
    },
  },
  required: ['overview', 'tips'],
};

const META_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Refined theme title (2-3 words).' },
    briefInfo: { type: 'string', description: 'Polished Russian store description (1-2 sentences, max 140 chars).' },
  },
  required: ['title', 'briefInfo'],
};

const ALLOWED_IMAGE_HOSTS = new Set([
  'w.wallhaven.cc',
  'th.wallhaven.cc',
  'upload.wikimedia.org',
  'images-assets.nasa.gov',
  'www.artic.edu',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const RU_PHRASE_WALLPAPER_MAP: Array<[string, string[]]> = [
  ['новый год', ['christmas', 'christmas tree night']],
  ['с новым годом', ['christmas', 'fireworks night']],
  ['новогодняя ёлка', ['christmas tree', 'christmas']],
  ['новогодняя елка', ['christmas tree', 'christmas']],
  ['новогодние обои', ['christmas', 'winter snow']],
  ['новогодняя ночь', ['christmas night', 'fireworks']],
  ['северное сияние', ['aurora', 'northern lights']],
  ['ночной город', ['tokyo night', 'city night']],
  ['чёрно-белый', ['monochrome', 'black white']],
  ['черно-белый', ['monochrome', 'black white']],
  ['дед мороз', ['santa', 'christmas']],
  ['тёмная зима', ['winter night', 'snow forest']],
  ['темная зима', ['winter night', 'snow forest']],
];

const RU_TO_EN_WALLPAPER_TERMS: Record<string, string> = {
  новогодний: 'christmas night lights',
  новогодняя: 'christmas night lights',
  новогодние: 'christmas winter lights',
  рождество: 'christmas aesthetic night',
  рождественский: 'christmas tree lights',
  ёлка: 'christmas tree night',
  елка: 'christmas tree night',
  ель: 'pine forest snow',
  гирлянда: 'fairy lights bokeh',
  гирлянды: 'christmas lights night',
  фейерверк: 'fireworks night',
  салют: 'fireworks night',
  санта: 'santa christmas',
  снеговик: 'snowman winter',
  праздник: 'christmas lights night',
  подарки: 'christmas gift night',
  свечи: 'candle dark aesthetic',
  снежинки: 'snowflake winter dark',
  снежинка: 'snowflake macro winter',
  зима: 'winter snow aesthetic',
  зимний: 'winter snow forest',
  зимняя: 'winter night snow',
  зимние: 'winter snow aesthetic',
  снег: 'snow winter night',
  мороз: 'winter frost snow',
  монохром: 'monochrome black white',
  чб: 'black and white dark',
  пепел: 'gray monochrome dark',
  горы: 'mountains landscape',
  гора: 'mountain night',
  космос: 'space nebula galaxy',
  галактика: 'galaxy nebula',
  туманность: 'nebula space',
  звезды: 'night sky stars',
  звёзды: 'night sky stars',
  луна: 'moon night sky',
  земля: 'earth space',
  неон: 'neon cyberpunk night',
  киберпанк: 'cyberpunk neon city',
  город: 'city night skyline',
  токио: 'tokyo night',
  ночь: 'night dark moody',
  ночной: 'night dark city',
  закат: 'sunset sky aesthetic',
  рассвет: 'sunrise mountains',
  море: 'ocean waves dark',
  океан: 'ocean dark waves',
  лес: 'forest fog night',
  природа: 'nature landscape',
  минимализм: 'minimalist dark aesthetic',
  минимал: 'minimal abstract',
  абстракция: 'abstract dark',
  стекло: 'glass abstract',
  архитектура: 'minimal architecture',
  машина: 'sports car night',
  машины: 'supercar night',
  авто: 'car dark night',
  цветы: 'flowers aesthetic dark',
  цветок: 'flower minimal',
  аниме: 'anime scenery night',
  темные: 'dark minimalist',
  тёмные: 'dark minimalist',
  черные: 'black dark aesthetic',
  чёрные: 'black dark aesthetic',
  светлые: 'white minimal clean',
  белые: 'white minimal',
  пустыня: 'desert dunes night',
  осень: 'autumn forest aesthetic',
  дождь: 'rain night neon',
  вода: 'water dark aesthetic',
  искусство: 'digital art illustration',
  картина: 'painting landscape',
  титан: 'dark metal minimal',
  мрамор: 'marble texture dark',
  золото: 'gold black abstract',
  крипер: 'minecraft night',
  майнкрафт: 'minecraft landscape',
  кот: 'cat aesthetic dark',
  котик: 'cat cute aesthetic',
  кошка: 'cat night aesthetic',
  эстетика: 'dark aesthetic mood',
  готика: 'gothic dark aesthetic',
  огонь: 'fire dark aesthetic',
  туман: 'fog forest aesthetic',
  весна: 'cherry blossom aesthetic',
  сакура: 'sakura cherry blossom',
};

function isAllowedImageUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function expandWallpaperQueries(rawQuery: string): Promise<{ primary: string; secondary?: string }> {
  const cleaned = rawQuery.trim().slice(0, 80);
  if (!cleaned) return { primary: 'christmas winter lights', secondary: 'minimal dark aesthetic' };

  const lower = cleaned.toLowerCase().replace(/[!?.]+$/g, '').trim();

  // 1. Exact multi-word Russian phrase matches first (best holiday quality!)
  for (const [phrase, mapped] of RU_PHRASE_WALLPAPER_MAP) {
    if (lower.includes(phrase)) {
      return { primary: mapped[0], secondary: mapped[1] };
    }
  }

  // 2. Pure English/Latin query
  if (!/[а-яё]/i.test(lower)) {
    return { primary: cleaned };
  }

  // 3. Direct Russian word mapping
  const words = lower.split(/[\s,]+/).filter(Boolean);
  const directHits = words.map((w) => RU_TO_EN_WALLPAPER_TERMS[w]).filter(Boolean);
  if (directHits.length === words.length && directHits.length > 0) {
    const primary = directHits[0];
    const secondary = directHits.length > 1 ? directHits.join(' ') : undefined;
    return { primary, secondary };
  }

  // 4. Smart Gemini query expansion -> visual English Wallhaven tags (not literal translations!)
  const ai = getGeminiClient();
  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Convert the Russian smartphone wallpaper search query into 1 short visual English search phrase (2-3 tags) optimized for Wallhaven aesthetic wallpapers. Avoid literal holiday words like "new year" that return calendars; prefer visual motifs like "christmas tree lights", "winter snow night", "fireworks night". Return plain text tags only, no quotes or punctuation.',
        input: cleaned,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });
      const en = interaction.output_text?.trim().replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, ' ').slice(0, 48);
      if (en) {
        return {
          primary: en,
          secondary: directHits[0],
        };
      }
    } catch {
      // Fall back to dictionary hits
    }
  }
  return { primary: directHits.length > 0 ? directHits.join(' ') : cleaned };
}

function isSpaceQuery(q: string): boolean {
  return /\b(space|nebula|galaxy|moon|planet|earth|cosmos|astronaut|mars|star|stars|jupiter|saturn|milky way)\b/i.test(q);
}

function isArtQuery(q: string): boolean {
  return /\b(painting|artwork|van gogh|monet|renaissance|sculpture|impressionism|museum|oil on canvas)\b/i.test(q);
}

interface CatalogResultItem {
  id: string;
  source: 'wallhaven' | 'wikimedia' | 'nasa' | 'artic';
  sourceLabel: string;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  favorites?: number;
  author?: string;
}

function wrapProxy(url: string): string {
  return `/api/wallpapers/proxy?url=${encodeURIComponent(url)}`;
}

async function searchWallhaven(
  query: string,
  portraitOnly: boolean,
  page: number,
  sorting: 'favorites' | 'relevance' | 'toplist',
  signal: AbortSignal,
): Promise<CatalogResultItem[]> {
  const params = new URLSearchParams({
    q: query || 'minimal dark',
    purity: '100',
    categories: '111',
    sorting,
    order: 'desc',
    page: String(page),
  });
  if (portraitOnly) {
    params.set('ratios', 'portrait');
  }
  const resp = await fetch(`https://wallhaven.cc/api/v1/search?${params.toString()}`, {
    headers: { 'User-Agent': 'HWTStudio/1.0' },
    signal,
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    data?: Array<{
      id: string;
      url: string;
      dimension_x: number;
      dimension_y: number;
      favorites?: number;
      file_size?: number;
      path: string;
      thumbs?: { small?: string; original?: string; large?: string };
      category?: string;
    }>;
  };
  return (data.data ?? [])
    .filter((item) => {
      if (!item.path || !isAllowedImageUrl(item.path)) return false;
      if ((item.dimension_x || 0) < 600 || (item.dimension_y || 0) < 800) return false;
      // Avoid files larger than our proxy safety cap
      if (item.file_size && item.file_size > 17 * 1024 * 1024) return false;
      return true;
    })
    .slice(0, 18)
    .map((item) => {
      const thumb = item.thumbs?.large || item.thumbs?.original || item.thumbs?.small || item.path;
      const safeFull = item.path;
      return {
        id: `wh-${item.id}`,
        source: 'wallhaven',
        sourceLabel: 'Wallhaven',
        title: item.category === 'anime'
          ? `Аниме · ${item.dimension_x}×${item.dimension_y}`
          : `Обои ${item.dimension_x}×${item.dimension_y}`,
        thumbUrl: isAllowedImageUrl(thumb) ? wrapProxy(thumb) : wrapProxy(safeFull),
        fullUrl: wrapProxy(safeFull),
        pageUrl: typeof item.url === 'string' && item.url.startsWith('https://') ? item.url : 'https://wallhaven.cc',
        width: item.dimension_x || 1080,
        height: item.dimension_y || 1920,
        favorites: item.favorites || 0,
      };
    });
}

async function searchWikimedia(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<CatalogResultItem[]> {
  const offset = (page - 1) * 10;
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${query || 'mountain landscape'} filetype:bitmap`,
    gsrlimit: '12',
    gsroffset: String(offset),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: '800',
    format: 'json',
  });
  const resp = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    headers: { 'User-Agent': 'HWTStudio/1.0 (Huawei theme designer)' },
    signal,
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            width?: number;
            height?: number;
            mime?: string;
          }>;
        }
      >;
    };
  };
  const pages = Object.values(data.query?.pages ?? {});
  const results: CatalogResultItem[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info?.url || !info.mime || !ALLOWED_IMAGE_MIMES.has(info.mime)) continue;
    if ((info.width ?? 0) < 600 || (info.height ?? 0) < 600) continue;
    const targetFull = info.thumburl && (info.width ?? 0) > 2400 ? info.thumburl.replace(/\/\d+px-/, '/1440px-') : info.url;
    const chosenFull = isAllowedImageUrl(targetFull) ? targetFull : isAllowedImageUrl(info.url) ? info.url : null;
    if (!chosenFull) continue;
    const thumb = info.thumburl && isAllowedImageUrl(info.thumburl) ? info.thumburl : chosenFull;
    results.push({
      id: `wm-${p.pageid}`,
      source: 'wikimedia',
      sourceLabel: 'Wikimedia',
      title: p.title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').slice(0, 60),
      thumbUrl: wrapProxy(thumb),
      fullUrl: wrapProxy(chosenFull),
      pageUrl:
        typeof info.descriptionurl === 'string' && info.descriptionurl.startsWith('https://')
          ? info.descriptionurl
          : 'https://commons.wikimedia.org',
      width: info.width || 1200,
      height: info.height || 1600,
    });
    if (results.length >= 10) break;
  }
  return results;
}

async function searchNasa(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<CatalogResultItem[]> {
  const params = new URLSearchParams({
    q: query || 'nebula',
    media_type: 'image',
    page_size: '10',
    page: String(page),
  });
  const resp = await fetch(`https://images-api.nasa.gov/search?${params.toString()}`, {
    headers: { 'User-Agent': 'HWTStudio/1.0' },
    signal,
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    collection?: {
      items?: Array<{
        data?: Array<{ nasa_id?: string; title?: string; center?: string }>;
        links?: Array<{ href?: string; rel?: string; render?: string; width?: number; height?: number }>;
      }>;
    };
  };
  const items: CatalogResultItem[] = [];
  for (const entry of data.collection?.items ?? []) {
    const meta = entry.data?.[0];
    const links = (entry.links ?? []).filter((l) => l.render === 'image' && l.href && isAllowedImageUrl(l.href));
    if (!meta?.nasa_id || links.length === 0) continue;
    const previewLink = links.find((l) => l.rel === 'preview') ?? links[0];
    const largeLink = links.find((l) => l.rel === 'large') ?? links.find((l) => l.rel === 'canonical') ?? previewLink;
    if (!previewLink.href || !largeLink.href) continue;
    items.push({
      id: `nasa-${meta.nasa_id}`,
      source: 'nasa',
      sourceLabel: 'NASA',
      title: (meta.title || 'NASA Image').slice(0, 60),
      thumbUrl: wrapProxy(previewLink.href),
      fullUrl: wrapProxy(largeLink.href),
      pageUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`,
      width: largeLink.width || 1200,
      height: largeLink.height || 1600,
      author: meta.center || 'NASA',
    });
  }
  return items;
}

async function searchArtic(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<CatalogResultItem[]> {
  const params = new URLSearchParams({
    q: query || 'landscape',
    limit: '10',
    page: String(page),
    fields: 'id,title,artist_title,image_id',
  });
  const resp = await fetch(`https://api.artic.edu/api/v1/artworks/search?${params.toString()}`, {
    headers: { 'User-Agent': 'HWTStudio/1.0' },
    signal,
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    config?: { iiif_url?: string };
    data?: Array<{ id: number; title?: string; artist_title?: string; image_id?: string | null }>;
  };
  const iiif = 'https://www.artic.edu/iiif/2';
  return (data.data ?? [])
    .filter((item) => typeof item.image_id === 'string' && /^[a-z0-9-]+$/i.test(item.image_id))
    .slice(0, 10)
    .map((item) => {
      const thumb = `${iiif}/${item.image_id}/full/600,/0/default.jpg`;
      const full = `${iiif}/${item.image_id}/full/1200,/0/default.jpg`;
      return {
        id: `artic-${item.id}`,
        source: 'artic',
        sourceLabel: 'Art Institute',
        title: (item.title || 'Artwork').slice(0, 60),
        thumbUrl: wrapProxy(thumb),
        fullUrl: wrapProxy(full),
        pageUrl: `https://www.artic.edu/artworks/${item.id}`,
        width: 1200,
        height: 1600,
        author: item.artist_title || undefined,
      };
    });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: !!getGeminiClient() });
  });

  app.get('/api/wallpapers/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const sourceRaw = typeof req.query.source === 'string' ? req.query.source : 'all';
    const source = pickOne(sourceRaw, ['all', 'wallhaven', 'wikimedia', 'nasa', 'artic'] as const, 'all');
    const portraitOnly = req.query.orientation !== 'any';
    const page = clamp(Number(req.query.page) || 1, 1, 20, 1);

    const expanded = await expandWallpaperQueries(rawQuery);
    const primaryQuery = expanded.primary;
    const secondaryQuery = expanded.secondary;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 11000);

    try {
      let items: CatalogResultItem[] = [];

      if (source === 'all') {
        // Wallhaven-first smart portrait search (no irrelevant NASA rockets or archival paintings!)
        const whTasks: Promise<CatalogResultItem[]>[] = [
          searchWallhaven(primaryQuery, portraitOnly, page, 'favorites', controller.signal).catch(() => []),
          searchWallhaven(primaryQuery, portraitOnly, page, 'relevance', controller.signal).catch(() => []),
        ];
        if (secondaryQuery && secondaryQuery !== primaryQuery) {
          whTasks.push(
            searchWallhaven(secondaryQuery, portraitOnly, page, 'favorites', controller.signal).catch(() => []),
          );
        }
        if (isSpaceQuery(primaryQuery)) {
          whTasks.push(searchNasa(primaryQuery, page, controller.signal).catch(() => []));
        } else if (isArtQuery(primaryQuery)) {
          whTasks.push(searchArtic(primaryQuery, page, controller.signal).catch(() => []));
        }

        const settled = await Promise.all(whTasks);
        const dedup = new Map<string, CatalogResultItem>();
        for (const list of settled) {
          for (const item of list) {
            if (!dedup.has(item.id)) dedup.set(item.id, item);
          }
        }
        items = Array.from(dedup.values());

        // Broaden to first single keyword if multi-word portrait results are sparse
        if (items.length < 10 && primaryQuery.includes(' ')) {
          const singleWord = primaryQuery.split(/\s+/)[0];
          const broader = await searchWallhaven(singleWord, portraitOnly, page, 'favorites', controller.signal).catch(() => []);
          for (const item of broader) {
            if (!dedup.has(item.id)) {
              dedup.set(item.id, item);
              items.push(item);
            }
          }
        }

        // Fallback to any aspect ratio only if very few portrait results came back
        if (items.length < 6 && portraitOnly) {
          const fallback = await searchWallhaven(primaryQuery, false, page, 'favorites', controller.signal).catch(() => []);
          for (const item of fallback) {
            if (!dedup.has(item.id)) {
              dedup.set(item.id, item);
              items.push(item);
            }
          }
        }

        // Prioritize true vertical phone ratios & popular picks
        items.sort((a, b) => {
          const aPort = a.height >= a.width * 1.15 ? 1 : 0;
          const bPort = b.height >= b.width * 1.15 ? 1 : 0;
          if (aPort !== bPort) return bPort - aPort;
          return (b.favorites ?? 0) - (a.favorites ?? 0);
        });
      } else if (source === 'wallhaven') {
        const list = await searchWallhaven(primaryQuery, portraitOnly, page, 'favorites', controller.signal).catch(() => []);
        items = list.length >= 4
          ? list
          : await searchWallhaven(primaryQuery, false, page, 'relevance', controller.signal).catch(() => []);
      } else if (source === 'nasa') {
        items = await searchNasa(primaryQuery || 'nebula', page, controller.signal).catch(() => []);
      } else if (source === 'wikimedia') {
        items = await searchWikimedia(primaryQuery || 'winter forest', page, controller.signal).catch(() => []);
      } else if (source === 'artic') {
        items = await searchArtic(primaryQuery || 'winter landscape', page, controller.signal).catch(() => []);
      }

      res.json({
        query: rawQuery,
        translatedQuery: primaryQuery,
        secondaryQuery: secondaryQuery || null,
        source,
        page,
        items: items.slice(0, 32),
      });
    } catch {
      res.status(502).json({ error: 'Не удалось загрузить каталог обоев. Попробуйте позже.' });
    } finally {
      clearTimeout(timeout);
    }
  });

  async function fetchLiveWebLinks(q: string): Promise<WebSourceLink[]> {
    const out: WebSourceLink[] = [];
    const seen = new Set<string>();
    const addLink = (title: string, url: string) => {
      const safe = safeHttpsUrl(url);
      if (!safe || seen.has(safe)) return;
      seen.add(safe);
      out.push({ title: title.slice(0, 72), url: safe });
    };

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5500);
      const wikiResp = await fetch(
        `https://ru.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=4&namespace=0&format=json`,
        { headers: { 'User-Agent': 'HWTStudio/1.0' }, signal: ctrl.signal },
      );
      clearTimeout(t);
      if (wikiResp.ok) {
        const tuple = (await wikiResp.json()) as [string, string[], string[], string[]];
        const titles = tuple?.[1] ?? [];
        const urls = tuple?.[3] ?? [];
        for (let i = 0; i < Math.min(titles.length, urls.length); i++) {
          if (titles[i] && urls[i]) addLink(`${titles[i]} (Википедия)`, urls[i]);
        }
      }
    } catch {
      // ignore fallback network error
    }

    // Add direct live search links to curated wallpaper/design hubs
    const expanded = await expandWallpaperQueries(q);
    const enc = encodeURIComponent(expanded.primary);
    addLink(`Wallhaven — вертикальные обои «${expanded.primary}»`, `https://wallhaven.cc/search?q=${enc}&ratios=portrait&sorting=favorites`);
    addLink(`Pinterest — идеи и палитры «${q.slice(0, 32)}»`, `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`);
    addLink(`Unsplash — фото «${expanded.primary}»`, `https://unsplash.com/s/photos/${encodeURIComponent(expanded.primary.replace(/\s+/g, '-'))}`);
    return out.slice(0, 6);
  }

  // Track if Google Search grounding quota is unavailable so we avoid slow failing retries
  let searchGroundingBlockedUntil = 0;

  app.post('/api/search/web', async (req, res) => {
    const ai = getGeminiClient();
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 300) : '';
    if (!query) {
      res.status(400).json({ error: 'Введите запрос для поиска в интернете.' });
      return;
    }

    const extractTagsAndAnswer = (fullText: string) => {
      let answer = fullText;
      let suggestedTags: string[] = [];
      const tagsMatch = fullText.match(/(?:^|\n)\s*TAGS\s*:\s*(.+)$/i);
      if (tagsMatch) {
        answer = fullText.slice(0, tagsMatch.index).trim();
        suggestedTags = tagsMatch[1]
          .split(',')
          .map((t) => t.trim().replace(/[^a-zA-Z0-9\s-]/g, '').slice(0, 36))
          .filter(Boolean)
          .slice(0, 4);
      }
      return { answer, suggestedTags };
    };

    // Attempt live Gemini Google Search Grounding first when available
    if (ai && Date.now() >= searchGroundingBlockedUntil) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: [
            'Ты умный помощник по поиску в интернете внутри редактора тем Huawei HWT Studio.',
            'Отвечай кратко, понятно и по делу на русском языке (3–6 строк, без воды).',
            'Давай практичные идеи, палитры HEX и советы по обоям и иконкам для Huawei EMUI / HarmonyOS.',
            'В самом конце добавь отдельную строку ровно в формате: TAGS: tag1, tag2, tag3 (3 коротких английских запроса для поиска вертикальных обоев на Wallhaven).',
          ].join(' '),
          input: query,
          tools: [{ type: 'google_search' as const }],
          generation_config: { thinking_level: 'low' },
          store: false,
        });

        const fullText = interaction.output_text?.trim() || '';
        const sources = extractWebSourcesFromInteraction(interaction as never);
        const { answer, suggestedTags } = extractTagsAndAnswer(fullText);

        res.json({
          query,
          answer: answer || 'Поиск завершён. Проверьте найденные ссылки ниже.',
          sources: sources.length > 0 ? sources : await fetchLiveWebLinks(query),
          suggestedTags,
        });
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('403')) {
          // Pause grounded tool calls for 10 minutes and fall back cleanly
          searchGroundingBlockedUntil = Date.now() + 10 * 60 * 1000;
        }
        console.warn('Google Search grounding unavailable, using smart fallback:', msg.slice(0, 120));
      }
    }

    // Seamless fallback: real clickable links + smart Gemini synthesis (or pure web links if no AI key)
    try {
      const [links, expanded] = await Promise.all([
        fetchLiveWebLinks(query),
        expandWallpaperQueries(query),
      ]);

      let answer = `Нашли подборку источников и тегов по запросу «${query}». Нажмите на тег ниже, чтобы сразу открыть вертикальные HD-обои в каталоге.`;
      let suggestedTags = [expanded.primary, expanded.secondary].filter(Boolean) as string[];

      if (ai) {
        try {
          const fallbackAi = await ai.interactions.create({
            model: 'gemini-helium',
            system_instruction: [
              'Ты умный арт-директор тем Huawei HWT Studio.',
              'Ответь кратко (3–5 предложений на русском, без воды): предложи конкретные цветовые палитры HEX, стиль иконок, часов и композицию обоев под запрос пользователя.',
              'В самом конце добавь отдельную строку ровно в формате: TAGS: tag1, tag2, tag3 (3 коротких 1–2 словных английских запроса для вертикальных обоев Wallhaven, например: christmas, winter snow, fireworks).',
            ].join(' '),
            input: query,
            generation_config: { thinking_level: 'low' },
            store: false,
          });
          const parsed = extractTagsAndAnswer(fallbackAi.output_text?.trim() || '');
          if (parsed.answer) answer = parsed.answer;
          if (parsed.suggestedTags.length > 0) suggestedTags = parsed.suggestedTags;
        } catch {
          // Keep clean link-only answer
        }
      }

      res.json({
        query,
        answer,
        sources: links,
        suggestedTags: suggestedTags.slice(0, 4),
      });
    } catch {
      res.status(502).json({ error: 'Не удалось выполнить поиск. Попробуйте позже.' });
    }
  });

  app.get('/api/wallpapers/proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const initialUrl = isAllowedImageUrl(rawUrl);
    if (!initialUrl) {
      res.status(400).json({ error: 'Недопустимый источник изображения.' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      let currentUrl = initialUrl;
      let upstream: Response | null = null;

      // Follow at most 2 redirects, strictly re-checking hostname allowlist on every hop
      for (let hop = 0; hop < 3; hop++) {
        const resp = await fetch(currentUrl.toString(), {
          redirect: 'manual',
          headers: { 'User-Agent': 'HWTStudio/1.0' },
          signal: controller.signal,
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) break;
          const next = isAllowedImageUrl(new URL(loc, currentUrl).toString());
          if (!next) {
            res.status(403).json({ error: 'Перенаправление на неразрешённый домен заблокировано.' });
            return;
          }
          currentUrl = next;
          continue;
        }
        upstream = resp;
        break;
      }

      if (!upstream || !upstream.ok) {
        res.status(502).json({ error: 'Изображение недоступно.' });
        return;
      }

      const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_MIMES.has(contentType)) {
        res.status(415).json({ error: 'Неподдерживаемый формат файла.' });
        return;
      }

      const contentLength = Number(upstream.headers.get('content-length') || '0');
      const MAX_BYTES = 18 * 1024 * 1024;
      if (contentLength > MAX_BYTES) {
        res.status(413).json({ error: 'Изображение превышает допустимый размер.' });
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > MAX_BYTES) {
        res.status(413).json({ error: 'Изображение превышает допустимый размер.' });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).json({ error: 'Ошибка загрузки изображения.' });
    } finally {
      clearTimeout(timeout);
    }
  });

  app.post('/api/ai/generate-theme', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const promptText = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 700) : '';
    const image = extractBase64Image(req.body?.imageDataUrl);
    const keepCurrentWallpaper = Boolean(req.body?.keepCurrentWallpaper);
    const useWebSearch = Boolean(req.body?.useWebSearch);

    if (!promptText && !image) {
      res.status(400).json({ error: 'Опишите стиль темы или загрузите изображение для анализа.' });
      return;
    }

    // Optional live internet inspiration step (skipped smoothly if Google Search grounding quota is paused)
    let webContext = '';
    let webSources: WebSourceLink[] = [];
    if (useWebSearch && promptText && Date.now() >= searchGroundingBlockedUntil) {
      try {
        const searchInteraction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            'Search the web briefly for visual aesthetic trends, harmonious hex color palettes, typography vibes, and wallpaper motifs matching the user theme idea. Reply in 3-5 concise Russian bullet notes.',
          input: `Идеи оформления, палитры HEX и тренды для темы смартфона: ${promptText}`,
          tools: [{ type: 'google_search' as const }],
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        webContext = searchInteraction.output_text?.trim().slice(0, 900) || '';
        webSources = extractWebSourcesFromInteraction(searchInteraction as never);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('403')) {
          searchGroundingBlockedUntil = Date.now() + 10 * 60 * 1000;
        }
        console.warn('Web inspiration step skipped:', msg.slice(0, 100));
      }
    }

    const systemInstruction = [
      'You are an elite art director and Huawei EMUI/HarmonyOS theme designer (.hwt).',
      'Think deeply about visual balance, atmospheric depth, typography scale, and WCAG readability before choosing colors.',
      'Design cohesive, museum-grade themes complete with:',
      '1) A bespoke procedural wallpaper artRecipe (landscapes: street/pines/mountains/city/waves/dunes/crystals/none, optional branches:true bare winter trees framing top corners, fireworks:true glowing starbursts in upper sky for festive/New Year themes, stringLights:true warm draped fairy lights along top corners, christmasTree:true glowing spruce tree with ornaments and star topper when user asks for New Year / ёлка / Christmas, soft bokeh, particles snow/stars/sparkles/rain, subtle film grain 0..40, desaturate 0..100 for moody monochrome themes).',
      '2) Exact harmonious colors, lock screen clockLayout (classic|stacked|editorial|minimal|poster) AND homeClockStyle (widget|poster|minimal), and unified icon pack styling.',
      '3) Tailored perAppColors for 10 to 18 Huawei apps (phone, messages, browser, camera, gallery, settings, themes, music, video, weather, clock, calendar, notes, files, calculator, optimizer, contacts, recorder) so the whole screen looks genuinely hand-crafted.',
      '4) CONTRAST RULES: On dark themes, ensure clock textColor and labelColor are bright (#F8FAFC or soft cream). On light themes, ensure dark ink (#111827). Every icon glyphColor must have crisp contrast against baseColor (and each perAppColors glyphColor against its bgColor).',
      'SIGNATURE STYLES:',
      '- Monochrome / ash / matte / gray / gothic / aesthetic / dark winter street / chunky icons / big bold clock: icons.style="duotone", borderWidth=0, showShadow=true, cornerRadius=26..28, glyphScale=56..62, dockStyle="hidden", clockLayout="poster", homeClockStyle="poster", landscape="street" or "pines", branches=true, particles="snow", desaturate=70..100, grain=12..24.',
      '- New Year / Christmas / festive / ёлка / гирлянда / салют: rich midnight sky, christmasTree=true (when tree mentioned or festive centerpiece fits), stringLights=true, fireworks=true (when celebration/салют fits), bokehCount=16..24, particles="snow" or "sparkles", warm gold #E5B567 / cranberry #D62839 / evergreen #10B981 accents.',
      'All hex colors must be valid #RRGGBB. Respond ONLY in JSON, with crisp Russian copy for summary, briefInfo, and hintText.',
    ].join(' ');

    const contextBlock = webContext ? `\n\nLive web research inspiration:\n${webContext}` : '';
    const userText = image
      ? `Analyze this wallpaper image carefully and create a cohesive Huawei smartphone theme (including tailored perAppColors for 10-18 apps) that harmonizes with its colors, lighting, and mood. Also provide a matching fallback artRecipe.${promptText ? ` Additional user preference: "${promptText}".` : ''}${contextBlock}`
      : `Create a breathtaking, cohesive Huawei smartphone theme with bespoke wallpaper artRecipe and tailored perAppColors (10-18 apps) for this description: "${promptText}".${keepCurrentWallpaper ? ' Keep wallpaper tone compatible with the prompt.' : ''}${contextBlock}`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: image
          ? [
              { type: 'image', mime_type: image.mimeType, data: image.data },
              { type: 'text', text: userText },
            ]
          : userText,
        generation_config: { thinking_level: 'high' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: THEME_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ. Попробуйте переформулировать запрос.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const artRecipe = sanitizeArtRecipe(parsed.artRecipe);
      const polarity = pickOne(parsed.colors?.polarity, ['dark', 'light'] as const, 'dark');
      const wpFrom = safeHex(parsed.wallpaper?.gradientFrom, '#090C12');
      const wpMid = safeHex(parsed.wallpaper?.gradientMid, '#132033');
      const wpTo = safeHex(parsed.wallpaper?.gradientTo, '#1E141B');
      const iconBase = safeHex(parsed.icons?.baseColor, '#121926');
      const rawGlyph = safeHex(parsed.icons?.glyphColor, '#F4E4C1');
      const safeGlyph = ensureReadableContrast(rawGlyph, iconBase, 3.2);
      const safeClockText = ensureReadableContrast(
        safeHex(parsed.lockScreen?.textColor, polarity === 'dark' ? '#F8FAFC' : '#111827'),
        artRecipe.skyTop,
        3.2,
      );
      const safeLabelText = ensureReadableContrast(
        safeHex(parsed.colors?.labelColor, polarity === 'dark' ? '#F8FAFC' : '#111827'),
        artRecipe.skyBottom,
        3.2,
      );

      const sanitized = {
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 320) : 'Тема успешно создана.',
        meta: {
          title: typeof parsed.meta?.title === 'string' ? parsed.meta.title.trim().slice(0, 40) : 'Зимняя тема',
          briefInfo:
            typeof parsed.meta?.briefInfo === 'string'
              ? parsed.meta.briefInfo.trim().slice(0, 180)
              : 'Авторская тема для Huawei, созданная с помощью ИИ.',
          targetOS: pickOne(parsed.meta?.targetOS, ['EMUI 12–14', 'EMUI 10–11', 'HarmonyOS 3–4'] as const, 'HarmonyOS 3–4'),
        },
        wallpaper: {
          gradientFrom: wpFrom,
          gradientMid: wpMid,
          gradientTo: wpTo,
          gradientAngle: clamp(parsed.wallpaper?.gradientAngle, 0, 360, 160),
          dim: clamp(parsed.wallpaper?.dim, 0, 50, 10),
          blur: clamp(parsed.wallpaper?.blur, 0, 12, 0),
          vignette: Boolean(parsed.wallpaper?.vignette),
        },
        artRecipe,
        colors: {
          polarity,
          accent: safeHex(parsed.colors?.accent, '#D62839'),
          accentSecondary: safeHex(parsed.colors?.accentSecondary, '#E5B567'),
          dockStyle: pickOne(parsed.colors?.dockStyle, ['glass', 'solid', 'hidden'] as const, 'glass'),
          labelColor: safeLabelText,
          folderColor: safeHex(parsed.colors?.folderColor, polarity === 'dark' ? '#111827' : '#F3F4F6'),
        },
        lockScreen: {
          clockLayout: pickOne(parsed.lockScreen?.clockLayout, ['classic', 'stacked', 'editorial', 'minimal', 'poster'] as const, 'poster'),
          homeClockStyle: pickOne(parsed.lockScreen?.homeClockStyle, ['widget', 'poster', 'minimal'] as const, 'poster'),
          textColor: safeClockText,
          showDate: parsed.lockScreen?.showDate !== false,
          showWeather: parsed.lockScreen?.showWeather !== false,
          showShortcuts: parsed.lockScreen?.showShortcuts !== false,
          showNotification: parsed.lockScreen?.showNotification !== false,
          hintText:
            typeof parsed.lockScreen?.hintText === 'string' && parsed.lockScreen.hintText.trim()
              ? parsed.lockScreen.hintText.trim().slice(0, 48)
              : 'Проведите вверх',
        },
        icons: {
          shape: pickOne(parsed.icons?.shape, ['squircle', 'rounded', 'circle', 'square', 'diamond'] as const, 'squircle'),
          style: pickOne(parsed.icons?.style, ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] as const, 'duotone'),
          baseColor: iconBase,
          secondaryColor: safeHex(parsed.icons?.secondaryColor, '#2A1A21'),
          glyphColor: safeGlyph,
          cornerRadius: clamp(parsed.icons?.cornerRadius, 12, 50, 27),
          glyphScale: clamp(parsed.icons?.glyphScale, 44, 68, 56),
          borderWidth: clamp(parsed.icons?.borderWidth, 0, 3, 0),
          showShadow: Boolean(parsed.icons?.showShadow),
        },
        iconOverrides: sanitizeIconOverrides(parsed.perAppColors),
        webSources,
      };

      res.json(sanitized);
    } catch (err) {
      console.error('AI generate-theme error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/generate-wallpaper', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const promptText = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 500) : '';
    if (!promptText) {
      res.status(400).json({ error: 'Опишите желаемые обои (например: ночной лес со снегом и северным сиянием).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: [
          'You are a master digital wallpaper artist designing layered 1080x2400 smartphone wallpapers via a procedural art recipe.',
          'Create rich, atmospheric, uncluttered vertical compositions with strong depth (sky gradient, ambient glow orbs, optional aurora, moon/crescent/sun, landscape silhouette including "street" for snowy foggy winter alleys, optional "branches":true bare winter trees framing top corners, "fireworks":true starburst fireworks in upper sky, "stringLights":true warm fairy light garlands, "christmasTree":true glowing spruce tree with ornaments and star topper, warm bokeh, particles snow/stars/sparkles/rain, subtle film "grain":0..40, and "desaturate":0..100 for moody monochrome aesthetics).',
          'Keep the upper third clean so big white poster clocks remain effortlessly readable.',
          'Use only valid #RRGGBB hex colors. Respond ONLY in JSON, with a 1-sentence Russian summary.',
        ].join(' '),
        input: `Design a vertical smartphone wallpaper artRecipe for: "${promptText}"`,
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WALLPAPER_ONLY_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ. Попробуйте другой запрос.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 220) : 'Обои созданы.',
        artRecipe: sanitizeArtRecipe(parsed.artRecipe),
        suggestedDim: clamp(parsed.suggestedDim, 0, 35, 8),
        suggestedAccent: safeHex(parsed.suggestedAccent, '#D62839'),
        suggestedClockColor: safeHex(parsed.suggestedClockColor, '#F8FAFC'),
      });
    } catch (err) {
      console.error('AI generate-wallpaper error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/generate-icons', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const promptText = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 400) : '';
    const polarity = pickOne(req.body?.polarity, ['dark', 'light'] as const, 'dark');
    const accent = safeHex(req.body?.accent, '#D62839');

    if (!promptText) {
      res.status(400).json({ error: 'Опишите стиль иконок (например: тёмное стекло с золотыми символами).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: [
          'You are a master icon designer creating cohesive Huawei EMUI/HarmonyOS icon packs.',
          'For chunky matte monochrome / minimalist two-tone launcher icons (like stone-ash #949390 tiles with bold dark #1B1B1B solid silhouettes, or muted sage/silver/taupe/rose/ice variants), ALWAYS set style = "duotone", borderWidth = 0, cornerRadius = 26..28, glyphScale = 56..62.',
          'Also craft harmonious perAppColors (kept very close to baseColor when user asks for monochrome/uniform look, or subtly varied tones for richer packs) for 8 to 14 key Huawei apps.',
          'All hex values must be #RRGGBB. Respond ONLY in JSON, with a 1-sentence Russian summary.',
        ].join(' '),
        input: `Design a complete Huawei icon pack for style: "${promptText}". Current theme polarity: ${polarity}, accent: ${accent}.`,
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ICON_PACK_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ. Попробуйте снова.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const baseColor = safeHex(parsed.icons?.baseColor, '#949390');
      const glyphColor = ensureReadableContrast(safeHex(parsed.icons?.glyphColor, '#1B1B1B'), baseColor, 3.2);
      res.json({
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 220) : 'Набор иконок создан.',
        icons: {
          shape: pickOne(parsed.icons?.shape, ['squircle', 'rounded', 'circle', 'square', 'diamond'] as const, 'squircle'),
          style: pickOne(parsed.icons?.style, ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'] as const, 'duotone'),
          baseColor,
          secondaryColor: safeHex(parsed.icons?.secondaryColor, '#767572'),
          glyphColor,
          cornerRadius: clamp(parsed.icons?.cornerRadius, 12, 50, 27),
          glyphScale: clamp(parsed.icons?.glyphScale, 44, 68, 58),
          borderWidth: clamp(parsed.icons?.borderWidth, 0, 3, 0),
          showShadow: Boolean(parsed.icons?.showShadow),
        },
        iconOverrides: sanitizeIconOverrides(parsed.perAppColors),
      });
    } catch (err) {
      console.error('AI generate-icons error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/refine-theme', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const instruction = typeof req.body?.instruction === 'string' ? req.body.instruction.trim().slice(0, 500) : '';
    const theme = req.body?.theme;
    const currentRecipe = req.body?.artRecipe;

    if (!instruction) {
      res.status(400).json({ error: 'Напишите, что нужно изменить в теме.' });
      return;
    }
    if (!theme || typeof theme !== 'object') {
      res.status(400).json({ error: 'Не переданы параметры текущей темы.' });
      return;
    }

    const compactState = {
      title: theme.meta?.title,
      dim: theme.homeWallpaper?.dim,
      blur: theme.homeWallpaper?.blur,
      vignette: theme.homeWallpaper?.vignette,
      colors: theme.colors,
      lockScreen: theme.lockScreen,
      icons: {
        shape: theme.icons?.shape,
        style: theme.icons?.style,
        baseColor: theme.icons?.baseColor,
        secondaryColor: theme.icons?.secondaryColor,
        glyphColor: theme.icons?.glyphColor,
        cornerRadius: theme.icons?.cornerRadius,
        glyphScale: theme.icons?.glyphScale,
        borderWidth: theme.icons?.borderWidth,
        showShadow: theme.icons?.showShadow,
      },
      currentArtRecipe: currentRecipe && typeof currentRecipe === 'object' ? currentRecipe : null,
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: [
          'You are an intelligent conversational Huawei theme editor.',
          'Apply ONLY the specific changes requested by the user while keeping the rest of the theme cohesive.',
          'If the user asks to change/redraw the wallpaper (e.g., add snow, aurora, moon, city, mountains, make sky darker/redder), set updateArtRecipe=true and provide the full modified artRecipe.',
          'Otherwise set updateArtRecipe=false and omit unneeded patches.',
          'Ensure high contrast and valid #RRGGBB hex codes. Respond ONLY in JSON with a concise Russian summary.',
        ].join(' '),
        input: `Current theme state:\n${JSON.stringify(compactState)}\n\nUser request: "${instruction}"`,
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: REFINE_THEME_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ. Попробуйте переформулировать.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const wp = parsed.wallpaperPatch && typeof parsed.wallpaperPatch === 'object' ? parsed.wallpaperPatch : null;
      const cp = parsed.colorsPatch && typeof parsed.colorsPatch === 'object' ? parsed.colorsPatch : null;
      const lp = parsed.lockScreenPatch && typeof parsed.lockScreenPatch === 'object' ? parsed.lockScreenPatch : null;
      const ip = parsed.iconsPatch && typeof parsed.iconsPatch === 'object' ? parsed.iconsPatch : null;

      const responsePayload: Record<string, unknown> = {
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 260) : 'Правка применена.',
        updateArtRecipe: Boolean(parsed.updateArtRecipe && parsed.artRecipe),
      };

      if (parsed.meta && typeof parsed.meta === 'object') {
        const m: Record<string, string> = {};
        if (typeof parsed.meta.title === 'string' && parsed.meta.title.trim()) m.title = parsed.meta.title.trim().slice(0, 40);
        if (typeof parsed.meta.briefInfo === 'string' && parsed.meta.briefInfo.trim()) m.briefInfo = parsed.meta.briefInfo.trim().slice(0, 180);
        if (Object.keys(m).length > 0) responsePayload.meta = m;
      }

      if (wp) {
        const cleanWp: Record<string, unknown> = {};
        if (typeof wp.dim === 'number') cleanWp.dim = clamp(wp.dim, 0, 55, 10);
        if (typeof wp.blur === 'number') cleanWp.blur = clamp(wp.blur, 0, 14, 0);
        if (typeof wp.vignette === 'boolean') cleanWp.vignette = wp.vignette;
        if (/^#[0-9A-Fa-f]{6}$/.test(wp.gradientFrom || '')) cleanWp.gradientFrom = wp.gradientFrom.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(wp.gradientMid || '')) cleanWp.gradientMid = wp.gradientMid.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(wp.gradientTo || '')) cleanWp.gradientTo = wp.gradientTo.toUpperCase();
        if (Object.keys(cleanWp).length > 0) responsePayload.wallpaperPatch = cleanWp;
      }

      if (parsed.updateArtRecipe && parsed.artRecipe) {
        responsePayload.artRecipe = sanitizeArtRecipe(parsed.artRecipe);
      }

      if (cp) {
        const cleanCp: Record<string, unknown> = {};
        if (cp.polarity === 'dark' || cp.polarity === 'light') cleanCp.polarity = cp.polarity;
        if (/^#[0-9A-Fa-f]{6}$/.test(cp.accent || '')) cleanCp.accent = cp.accent.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(cp.accentSecondary || '')) cleanCp.accentSecondary = cp.accentSecondary.toUpperCase();
        if (cp.dockStyle === 'glass' || cp.dockStyle === 'solid' || cp.dockStyle === 'hidden') cleanCp.dockStyle = cp.dockStyle;
        if (/^#[0-9A-Fa-f]{6}$/.test(cp.labelColor || '')) cleanCp.labelColor = cp.labelColor.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(cp.folderColor || '')) cleanCp.folderColor = cp.folderColor.toUpperCase();
        if (Object.keys(cleanCp).length > 0) responsePayload.colorsPatch = cleanCp;
      }

      if (lp) {
        const cleanLp: Record<string, unknown> = {};
        if (['classic', 'stacked', 'editorial', 'minimal', 'poster'].includes(lp.clockLayout)) cleanLp.clockLayout = lp.clockLayout;
        if (['widget', 'poster', 'minimal'].includes(lp.homeClockStyle)) cleanLp.homeClockStyle = lp.homeClockStyle;
        if (/^#[0-9A-Fa-f]{6}$/.test(lp.textColor || '')) cleanLp.textColor = lp.textColor.toUpperCase();
        if (typeof lp.showDate === 'boolean') cleanLp.showDate = lp.showDate;
        if (typeof lp.showWeather === 'boolean') cleanLp.showWeather = lp.showWeather;
        if (typeof lp.showShortcuts === 'boolean') cleanLp.showShortcuts = lp.showShortcuts;
        if (typeof lp.showNotification === 'boolean') cleanLp.showNotification = lp.showNotification;
        if (typeof lp.hintText === 'string' && lp.hintText.trim()) cleanLp.hintText = lp.hintText.trim().slice(0, 48);
        if (Object.keys(cleanLp).length > 0) responsePayload.lockScreenPatch = cleanLp;
      }

      if (ip) {
        const cleanIp: Record<string, unknown> = {};
        if (['squircle', 'rounded', 'circle', 'square', 'diamond'].includes(ip.shape)) cleanIp.shape = ip.shape;
        if (['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'].includes(ip.style)) cleanIp.style = ip.style;
        if (/^#[0-9A-Fa-f]{6}$/.test(ip.baseColor || '')) cleanIp.baseColor = ip.baseColor.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(ip.secondaryColor || '')) cleanIp.secondaryColor = ip.secondaryColor.toUpperCase();
        if (/^#[0-9A-Fa-f]{6}$/.test(ip.glyphColor || '')) cleanIp.glyphColor = ip.glyphColor.toUpperCase();
        if (typeof ip.cornerRadius === 'number') cleanIp.cornerRadius = clamp(ip.cornerRadius, 12, 50, 28);
        if (typeof ip.glyphScale === 'number') cleanIp.glyphScale = clamp(ip.glyphScale, 44, 68, 52);
        if (typeof ip.borderWidth === 'number') cleanIp.borderWidth = clamp(ip.borderWidth, 0, 3, 0);
        if (typeof ip.showShadow === 'boolean') cleanIp.showShadow = ip.showShadow;
        if (Object.keys(cleanIp).length > 0) responsePayload.iconsPatch = cleanIp;
      }

      const overrides = sanitizeIconOverrides(parsed.perAppColors);
      if (Object.keys(overrides).length > 0) {
        responsePayload.iconOverrides = overrides;
      }

      res.json(responsePayload);
    } catch (err) {
      console.error('AI refine-theme error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/critique-theme', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const theme = req.body?.theme;
    if (!theme || typeof theme !== 'object') {
      res.status(400).json({ error: 'Не переданы параметры темы для анализа.' });
      return;
    }

    const compactTheme = {
      title: theme.meta?.title,
      targetOS: theme.meta?.targetOS,
      wallpaperType: theme.homeWallpaper?.type,
      dim: theme.homeWallpaper?.dim,
      blur: theme.homeWallpaper?.blur,
      vignette: theme.homeWallpaper?.vignette,
      gradient: [theme.homeWallpaper?.gradientFrom, theme.homeWallpaper?.gradientMid, theme.homeWallpaper?.gradientTo],
      colors: theme.colors,
      lockScreen: theme.lockScreen,
      icons: {
        shape: theme.icons?.shape,
        style: theme.icons?.style,
        baseColor: theme.icons?.baseColor,
        secondaryColor: theme.icons?.secondaryColor,
        glyphColor: theme.icons?.glyphColor,
        cornerRadius: theme.icons?.cornerRadius,
        borderWidth: theme.icons?.borderWidth,
        showShadow: theme.icons?.showShadow,
      },
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a critical yet constructive mobile theme reviewer for Huawei EMUI/HarmonyOS. Identify real legibility, contrast, lock screen balance, and icon cohesion issues. Every tip must include a concrete patch with valid #RRGGBB colors or enum values that immediately improves the theme. Respond ONLY in JSON, in Russian.',
        input: `Audit this Huawei theme configuration and propose 3 concrete one-click improvements:\n${JSON.stringify(compactTheme)}`,
        generation_config: { thinking_level: 'high' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CRITIQUE_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ. Попробуйте снова.' });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        overview: typeof parsed.overview === 'string' ? parsed.overview.slice(0, 320) : 'Анализ темы завершён.',
        tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 4) : [],
      });
    } catch (err) {
      console.error('AI critique-theme error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/describe-theme', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API ключ не настроен. Добавьте GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const theme = req.body?.theme;
    if (!theme || typeof theme !== 'object') {
      res.status(400).json({ error: 'Не переданы параметры темы.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Write a refined, concise Huawei Theme Store title (2-3 words, Russian or clean Latin) and a 1-sentence Russian description (max 140 chars) suitable for description.xml. Respond ONLY in JSON.',
        input: `Generate title and briefInfo for this Huawei theme: polarity=${theme.colors?.polarity}, accent=${theme.colors?.accent}, iconStyle=${theme.icons?.style}, iconShape=${theme.icons?.shape}, clockLayout=${theme.lockScreen?.clockLayout}, targetOS=${theme.meta?.targetOS}, currentTitle=${theme.meta?.title}.`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: META_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'ИИ вернул пустой ответ.' });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        title: typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 40) : 'Custom Theme',
        briefInfo: typeof parsed.briefInfo === 'string' ? parsed.briefInfo.trim().slice(0, 160) : '',
      });
    } catch (err) {
      console.error('AI describe-theme error:', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HWT Studio running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
