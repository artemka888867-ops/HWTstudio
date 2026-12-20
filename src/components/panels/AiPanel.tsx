import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { HuaweiTheme, PhoneScreen } from '../../types/theme';
import { renderArtRecipeToDataUrl, WallpaperArtRecipe } from '../../utils/aiArtEngine';
import { SectionHeader, SegmentedControl, ToggleRow } from '../StudioControls';

type AiMode = 'theme' | 'wallpaper' | 'icons' | 'refine';

interface WebSource {
  title: string;
  url: string;
}

interface CritiqueTip {
  title: string;
  reason: string;
  actionLabel: string;
  patch: Record<string, unknown>;
}

interface AiPanelProps {
  theme: HuaweiTheme;
  onChange: (updater: (prev: HuaweiTheme) => HuaweiTheme) => void;
  onSwitchScreen: (screen: PhoneScreen) => void;
  onUndo: () => void;
  canUndo: boolean;
  onNotify: (msg: string) => void;
  artRecipe: WallpaperArtRecipe | null;
  onArtRecipeChange: (recipe: WallpaperArtRecipe | null) => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
}

const MODE_OPTIONS: { value: AiMode; label: string }[] = [
  { value: 'theme', label: 'Вся тема' },
  { value: 'wallpaper', label: 'Обои' },
  { value: 'icons', label: 'Иконки' },
  { value: 'refine', label: 'Правка' },
];

const QUICK_IDEAS: Record<AiMode, string[]> = {
  theme: [
    'Новогодняя ночь: нарядная ёлка, гирлянды, салют и золотые иконки',
    'Монохром зима: пепельные матовые дуотон иконки, огромные часы, снег',
    'Токийский неон в дождь, стеклянные иконки и яркие акценты',
  ],
  wallpaper: [
    'Праздничная ёлка с гирляндами, салют в небе и мягкий снег',
    'Ч/Б заснеженная улица с фонарями, ветки сверху и зерно',
    'Северное сияние над горами, полумесяц и звёзды',
  ],
  icons: [
    'Матовые пепельно-серые иконки с жирными чёрными символами (дуотон)',
    'Новогодние тёмно-изумрудные и клюквенные значки с золотом',
    'Тёмное матовое стекло с ледяными голубыми символами',
  ],
  refine: [
    'Сделай иконки матовый дуотон, огромные часы и скрытый док',
    'Добавь на обои новогоднюю ёлку, гирлянды и салют',
    'Усиль контраст текста и сделай обои темнее',
  ],
};

function readFileAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Не удалось загрузить изображение.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.readAsDataURL(file);
  });
}

export const AiPanel: React.FC<AiPanelProps> = ({
  theme,
  onChange,
  onSwitchScreen,
  onUndo,
  canUndo,
  onNotify,
  artRecipe,
  onArtRecipeChange,
  pendingPrompt,
  onConsumePendingPrompt,
}) => {
  const [mode, setMode] = useState<AiMode>('theme');
  const [prompt, setPrompt] = useState('');
  const [refImage, setRefImage] = useState<string | null>(null);
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [webSources, setWebSources] = useState<WebSource[]>([]);
  const [error, setError] = useState<string | null>(null);

  // AI Critique / Auto-improve state
  const [auditing, setAuditing] = useState(false);
  const [auditOverview, setAuditOverview] = useState<string | null>(null);
  const [auditTips, setAuditTips] = useState<CritiqueTip[]>([]);

  const fileRef = useRef<HTMLInputElement>(null);
  const autoRanRef = useRef(false);

  const runAction = useCallback(
    async (activeMode: AiMode, rawPrompt: string, imageDataUrl: string | null) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed && !(activeMode === 'theme' && imageDataUrl)) {
        setError('Напишите короткое описание — например, желаемые цвета или атмосферу.');
        return;
      }

      setLoading(true);
      setError(null);
      setSummary(null);
      setWebSources([]);

      try {
        if (activeMode === 'theme') {
          const res = await fetch('/api/ai/generate-theme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: trimmed,
              imageDataUrl: imageDataUrl || undefined,
              useWebSearch: useWebSearch && !imageDataUrl,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Не удалось создать тему.');

          let generatedWpUrl: string | null = imageDataUrl;
          if (!imageDataUrl && data.artRecipe) {
            onArtRecipeChange(data.artRecipe as WallpaperArtRecipe);
            generatedWpUrl = renderArtRecipeToDataUrl(data.artRecipe as WallpaperArtRecipe, 1080, 2400);
          }

          onChange((prev) => ({
            ...prev,
            updatedAt: Date.now(),
            meta: {
              ...prev.meta,
              title: data.meta.title,
              briefInfo: data.meta.briefInfo,
              targetOS: data.meta.targetOS,
            },
            homeWallpaper: {
              ...prev.homeWallpaper,
              type: generatedWpUrl ? 'upload' : 'gradient',
              customDataUrl: generatedWpUrl || null,
              gradientFrom: data.wallpaper.gradientFrom,
              gradientMid: data.wallpaper.gradientMid,
              gradientTo: data.wallpaper.gradientTo,
              gradientAngle: data.wallpaper.gradientAngle,
              dim: data.wallpaper.dim,
              blur: data.wallpaper.blur,
              grayscale: 0,
              vignette: data.wallpaper.vignette,
            },
            syncLockWallpaper: true,
            colors: { ...data.colors },
            lockScreen: { ...prev.lockScreen, ...data.lockScreen },
            icons: {
              ...data.icons,
              overrides:
                data.iconOverrides && typeof data.iconOverrides === 'object' ? data.iconOverrides : {},
            },
          }));
          setSummary(data.summary);
          setWebSources(Array.isArray(data.webSources) ? data.webSources : []);
          setAuditOverview(null);
          setAuditTips([]);
          onSwitchScreen('home');
          onNotify(`Создана тема «${data.meta.title}»`);
        } else if (activeMode === 'wallpaper') {
          const res = await fetch('/api/ai/generate-wallpaper', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: trimmed }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Не удалось нарисовать обои.');

          const recipe = data.artRecipe as WallpaperArtRecipe;
          onArtRecipeChange(recipe);
          const dataUrl = renderArtRecipeToDataUrl(recipe, 1080, 2400);

          onChange((prev) => ({
            ...prev,
            updatedAt: Date.now(),
            homeWallpaper: {
              ...prev.homeWallpaper,
              type: 'upload',
              customDataUrl: dataUrl,
              dim: typeof data.suggestedDim === 'number' ? data.suggestedDim : prev.homeWallpaper.dim,
              grayscale: 0,
              vignette: recipe.vignette,
              gradientFrom: recipe.skyTop,
              gradientMid: recipe.skyMid,
              gradientTo: recipe.skyBottom,
            },
            syncLockWallpaper: true,
            lockScreen: {
              ...prev.lockScreen,
              textColor: data.suggestedClockColor || prev.lockScreen.textColor,
            },
          }));
          setSummary(data.summary);
          onSwitchScreen('lock');
          onNotify('Новые обои нарисованы и применены');
        } else if (activeMode === 'icons') {
          const res = await fetch('/api/ai/generate-icons', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: trimmed,
              polarity: theme.colors.polarity,
              accent: theme.colors.accent,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Не удалось создать иконки.');

          onChange((prev) => ({
            ...prev,
            updatedAt: Date.now(),
            icons: {
              ...data.icons,
              overrides:
                data.iconOverrides && typeof data.iconOverrides === 'object' ? data.iconOverrides : {},
            },
          }));
          setSummary(data.summary);
          onSwitchScreen('home');
          onNotify('Новый пакет иконок готов');
        } else {
          const res = await fetch('/api/ai/refine-theme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instruction: trimmed,
              theme,
              artRecipe,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Не удалось применить правку.');

          let newWpUrl: string | null = null;
          if (data.updateArtRecipe && data.artRecipe) {
            const recipe = data.artRecipe as WallpaperArtRecipe;
            onArtRecipeChange(recipe);
            newWpUrl = renderArtRecipeToDataUrl(recipe, 1080, 2400);
          }

          onChange((prev) => ({
            ...prev,
            updatedAt: Date.now(),
            meta: data.meta ? { ...prev.meta, ...data.meta } : prev.meta,
            homeWallpaper: {
              ...prev.homeWallpaper,
              ...(data.wallpaperPatch || {}),
              ...(newWpUrl ? { type: 'upload' as const, customDataUrl: newWpUrl, grayscale: 0 } : {}),
            },
            colors: data.colorsPatch ? { ...prev.colors, ...data.colorsPatch } : prev.colors,
            lockScreen: data.lockScreenPatch ? { ...prev.lockScreen, ...data.lockScreenPatch } : prev.lockScreen,
            icons: {
              ...prev.icons,
              ...(data.iconsPatch || {}),
              overrides: data.iconOverrides
                ? { ...prev.icons.overrides, ...data.iconOverrides }
                : prev.icons.overrides,
            },
          }));
          setSummary(data.summary);
          setPrompt('');
          onNotify('Правка применена');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка соединения с ИИ.');
      } finally {
        setLoading(false);
      }
    },
    [artRecipe, onArtRecipeChange, onChange, onNotify, onSwitchScreen, theme, useWebSearch],
  );

  const runAudit = async () => {
    setAuditing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/critique-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Не удалось проверить тему.');
      setAuditOverview(typeof data.overview === 'string' ? data.overview : null);
      setAuditTips(Array.isArray(data.tips) ? data.tips : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка анализа темы.');
    } finally {
      setAuditing(false);
    }
  };

  const applyAuditTip = (tip: CritiqueTip, idx: number) => {
    const p = tip.patch || {};
    onChange((prev) => ({
      ...prev,
      homeWallpaper: {
        ...prev.homeWallpaper,
        ...(typeof p.dim === 'number' ? { dim: Math.max(0, Math.min(55, p.dim)) } : {}),
        ...(typeof p.grayscale === 'number' ? { grayscale: Math.max(0, Math.min(100, p.grayscale)) } : {}),
        ...(typeof p.vignette === 'boolean' ? { vignette: p.vignette } : {}),
      },
      colors: {
        ...prev.colors,
        ...(typeof p.labelColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.labelColor)
          ? { labelColor: p.labelColor }
          : {}),
        ...(typeof p.accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.accent)
          ? { accent: p.accent }
          : {}),
        ...(p.dockStyle === 'glass' || p.dockStyle === 'solid' || p.dockStyle === 'hidden'
          ? { dockStyle: p.dockStyle }
          : {}),
      },
      lockScreen: {
        ...prev.lockScreen,
        ...(typeof p.clockTextColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.clockTextColor)
          ? { textColor: p.clockTextColor }
          : {}),
        ...(typeof p.clockLayout === 'string' &&
        ['classic', 'stacked', 'editorial', 'minimal', 'poster'].includes(p.clockLayout)
          ? { clockLayout: p.clockLayout as HuaweiTheme['lockScreen']['clockLayout'] }
          : {}),
        ...(typeof p.homeClockStyle === 'string' &&
        ['widget', 'poster', 'minimal'].includes(p.homeClockStyle)
          ? { homeClockStyle: p.homeClockStyle as HuaweiTheme['lockScreen']['homeClockStyle'] }
          : {}),
      },
      icons: {
        ...prev.icons,
        ...(typeof p.iconStyle === 'string' &&
        ['solid', 'tinted', 'outline', 'glass', 'gradient', 'duotone'].includes(p.iconStyle)
          ? { style: p.iconStyle as HuaweiTheme['icons']['style'] }
          : {}),
        ...(typeof p.iconBaseColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.iconBaseColor)
          ? { baseColor: p.iconBaseColor }
          : {}),
        ...(typeof p.iconGlyphColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.iconGlyphColor)
          ? { glyphColor: p.iconGlyphColor }
          : {}),
        ...(typeof p.iconBorderWidth === 'number'
          ? { borderWidth: Math.max(0, Math.min(3, Math.round(p.iconBorderWidth))) }
          : {}),
        ...(typeof p.iconShowShadow === 'boolean' ? { showShadow: p.iconShowShadow } : {}),
      },
    }));
    setAuditTips((prev) => prev.filter((_, i) => i !== idx));
    onNotify(`Применено: ${tip.title}`);
  };

  useEffect(() => {
    if (pendingPrompt && !autoRanRef.current) {
      autoRanRef.current = true;
      setMode('theme');
      setPrompt(pendingPrompt);
      onConsumePendingPrompt();
      void runAction('theme', pendingPrompt, null);
    } else if (!pendingPrompt) {
      autoRanRef.current = false;
    }
  }, [pendingPrompt, onConsumePendingPrompt, runAction]);

  const handleUploadRef = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file);
      setRefImage(dataUrl);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки фото.');
    } finally {
      e.target.value = '';
    }
  };

  const placeholderText =
    mode === 'theme'
      ? 'Опишите тему: настроение, цвета, ёлка, гирлянды, салют или монохром...'
      : mode === 'wallpaper'
        ? 'Опишите сцену: ёлка, салют, заснеженная улица, горы, луна...'
        : mode === 'icons'
          ? 'Опишите стиль значков: материал, форма, цвет символов...'
          : 'Скажите, что поправить: «добавь салют и ёлку», «сделай иконки дуотон»...';

  const ctaLabel =
    mode === 'theme'
      ? 'Создать тему'
      : mode === 'wallpaper'
        ? 'Нарисовать обои'
        : mode === 'icons'
          ? 'Создать иконки'
          : 'Применить правку';

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Умный ИИ-дизайнер"
        subtitle="Глубокий подбор палитр, контраста, обоев 1080×2400 и всех 18 иконок"
      />

      <SegmentedControl<AiMode>
        size="xs"
        options={MODE_OPTIONS}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
        }}
      />

      <div className="space-y-3">
        <textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={placeholderText}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void runAction(mode, prompt, mode === 'theme' ? refImage : null);
            }
          }}
          className="w-full rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-3 text-sm text-[#F4F6FA] placeholder:text-[#64748B] resize-none leading-relaxed focus:border-[#E5B567]/60 focus:outline-none transition-colors"
        />

        {mode === 'theme' && (
          <div className="space-y-2.5">
            {!refImage && (
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3 py-1">
                <ToggleRow
                  label="Искать идеи в интернете"
                  description="Учитывать актуальные палитры и тренды"
                  checked={useWebSearch}
                  onChange={setUseWebSearch}
                />
              </div>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUploadRef}
              className="hidden"
            />
            {refImage ? (
              <div className="flex items-center gap-3 p-2 rounded-xl bg-white/[0.04] border border-white/10">
                <img
                  src={refImage}
                  alt="Фото для анализа"
                  className="w-11 h-14 object-cover rounded-lg shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#F4F6FA]">Фото загружено</div>
                  <div className="text-[11px] text-[#94A3B8]">
                    ИИ подберёт цвета и иконки под этот фон
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRefImage(null)}
                  aria-label="Убрать фото"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.05] text-xs font-medium text-[#CBD5E1] transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#E5B567]" />
                <span>Подобрать тему по моему фото</span>
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void runAction(mode, prompt, mode === 'theme' ? refImage : null)}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] disabled:opacity-60 px-4 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(214,40,57,0.7)] transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {mode === 'theme' && useWebSearch && !refImage
                  ? 'Думаем и ищем идеи в сети...'
                  : 'Создаём...'}
              </span>
            </>
          ) : (
            <>
              {mode === 'refine' ? <Wand2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>{ctaLabel}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={auditing || loading}
            onClick={() => void runAudit()}
            className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-[#E2E8F0] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {auditing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5B567]" />
            ) : (
              <Wand2 className="w-3.5 h-3.5 text-[#E5B567]" />
            )}
            <span>Проверить и улучшить тему</span>
          </button>

          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              title="Отменить последнее изменение"
              className="min-h-[36px] px-3 inline-flex items-center justify-center rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#D62839]/40 bg-[#D62839]/12 p-3 text-xs text-[#FCA5A5] leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {summary && !error && (
        <div className="space-y-2.5">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#E5B567]/25 bg-[#E5B567]/[0.08] p-3.5 text-xs text-[#F4E4C1] leading-relaxed">
            <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#E5B567]" />
            <span>{summary}</span>
          </div>

          {webSources.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#94A3B8]">
                <Globe className="w-3 h-3 text-[#E5B567]" />
                <span>Найдено в интернете</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {webSources.slice(0, 4).map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10.5px] text-[#CBD5E1] hover:text-white max-w-full"
                  >
                    <span className="truncate max-w-[160px]">{s.title}</span>
                    <ArrowUpRight className="w-3 h-3 text-[#E5B567] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {auditOverview && (
        <div className="space-y-2.5 rounded-xl bg-[#161D2B] border border-white/10 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#E5B567]">Советы ИИ-дизайнера</span>
            <button
              type="button"
              onClick={() => {
                setAuditOverview(null);
                setAuditTips([]);
              }}
              aria-label="Скрыть советы"
              className="text-[#64748B] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">{auditOverview}</p>
          {auditTips.length > 0 && (
            <div className="space-y-2 pt-1">
              {auditTips.map((tip, idx) => (
                <div
                  key={`${tip.title}-${idx}`}
                  className="rounded-lg bg-white/[0.04] border border-white/[0.07] p-2.5 space-y-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{tip.title}</div>
                    <div className="text-[11px] text-[#94A3B8] leading-snug">{tip.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyAuditTip(tip, idx)}
                    className="min-h-[30px] px-3 rounded-md bg-[#E5B567] hover:bg-[#D6A454] text-[#090C12] text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    {tip.actionLabel || 'Применить'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="pt-3 border-t border-white/[0.08] space-y-2">
        <div className="text-[11px] font-semibold text-[#64748B]">Готовые идеи</div>
        <div className="space-y-1.5">
          {QUICK_IDEAS[mode].map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setPrompt(idea)}
              className="w-full text-left px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-xs text-[#CBD5E1] hover:text-white transition-colors cursor-pointer leading-snug"
            >
              {idea}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
