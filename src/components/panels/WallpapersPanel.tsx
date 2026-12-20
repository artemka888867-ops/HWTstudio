import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Globe,
  ImagePlus,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { GRADIENT_PRESETS, PRESET_WALLPAPERS } from '../../data/presets';
import {
  HuaweiTheme,
  PhoneScreen,
  WallpaperCatalogItem,
  WallpaperCatalogSource,
} from '../../types/theme';
import { ColorRow, SectionHeader, SegmentedControl, SliderRow, ToggleRow } from '../StudioControls';

interface WallpapersPanelProps {
  theme: HuaweiTheme;
  onChange: (updater: (prev: HuaweiTheme) => HuaweiTheme) => void;
  onSwitchScreen: (screen: PhoneScreen) => void;
  onNotify: (msg: string) => void;
}

type WpSubTab = 'studio' | 'web' | 'internet';

interface WebSearchSource {
  title: string;
  url: string;
}

interface WebSearchResult {
  query: string;
  answer: string;
  sources: WebSearchSource[];
  suggestedTags: string[];
}

const SOURCE_OPTIONS: { value: WallpaperCatalogSource; label: string }[] = [
  { value: 'all', label: 'Топ' },
  { value: 'wallhaven', label: 'Wallhaven' },
  { value: 'nasa', label: 'NASA' },
  { value: 'wikimedia', label: 'Wiki' },
  { value: 'artic', label: 'Art' },
];

const QUICK_TOPICS = [
  'Новый год',
  'Ёлка',
  'Снег',
  'Салют',
  'Монохром',
  'Аниме',
  'Космос',
  'Горы',
  'Неон',
];

const INTERNET_IDEAS = [
  'Лучшие тёмные новогодние обои и цвета для Huawei',
  'Трендовые монохромные иконки HarmonyOS 4',
  'Сочетание цветов для зимней темы с ёлкой и золотом',
];

async function urlToDataUrl(url: string): Promise<string> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('Не удалось скачать выбранные обои.');
  const blob = await resp.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Ошибка чтения изображения.'));
    };
    reader.onerror = () => reject(new Error('Ошибка чтения изображения.'));
    reader.readAsDataURL(blob);
  });
}

export const WallpapersPanel: React.FC<WallpapersPanelProps> = ({
  theme,
  onChange,
  onSwitchScreen,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<WpSubTab>('web');
  const fileRef = useRef<HTMLInputElement>(null);

  // Wallpaper catalog search state
  const [queryInput, setQueryInput] = useState('Новый год');
  const [activeQuery, setActiveQuery] = useState('Новый год');
  const [translatedLabel, setTranslatedLabel] = useState<string | null>(null);
  const [source, setSource] = useState<WallpaperCatalogSource>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<WallpaperCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<WallpaperCatalogItem | null>(null);
  const [applying, setApplying] = useState<'both' | 'lock' | 'ai' | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const fetchedOnceRef = useRef(false);

  // Live Google Internet search state
  const [netQuery, setNetQuery] = useState('');
  const [netLoading, setNetLoading] = useState(false);
  const [netError, setNetError] = useState<string | null>(null);
  const [netResult, setNetResult] = useState<WebSearchResult | null>(null);

  const runSearch = useCallback(
    async (q: string, src: WallpaperCatalogSource, pg: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: q.trim(),
          source: src,
          orientation: 'portrait',
          page: String(pg),
        });
        const resp = await fetch(`/api/wallpapers/search?${params.toString()}`);
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || 'Не удалось выполнить поиск.');
        const list = (Array.isArray(data.items) ? data.items : []) as WallpaperCatalogItem[];
        setItems((prev) => (append ? [...prev, ...list] : list));
        setTranslatedLabel(
          typeof data.translatedQuery === 'string' && data.translatedQuery !== q.trim()
            ? data.translatedQuery
            : null,
        );
        setPage(pg);
        if (!append) setBrokenIds({});
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки каталога.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  const runInternetSearch = useCallback(async (q: string) => {
    const cleaned = q.trim();
    if (!cleaned) {
      setNetError('Введите любой запрос для поиска в интернете.');
      return;
    }
    setNetLoading(true);
    setNetError(null);
    try {
      const resp = await fetch('/api/search/web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: cleaned }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Ошибка живого поиска в интернете.');
      setNetResult({
        query: cleaned,
        answer: typeof data.answer === 'string' ? data.answer : '',
        sources: Array.isArray(data.sources) ? data.sources : [],
        suggestedTags: Array.isArray(data.suggestedTags) ? data.suggestedTags : [],
      });
    } catch (err) {
      setNetError(err instanceof Error ? err.message : 'Не удалось выполнить поиск.');
    } finally {
      setNetLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'web' && !fetchedOnceRef.current) {
      fetchedOnceRef.current = true;
      void runSearch(activeQuery, source, 1, false);
    }
  }, [subTab, activeQuery, source, runSearch]);

  const handleUploadLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const url = reader.result;
        onChange((prev) => ({
          ...prev,
          homeWallpaper: { ...prev.homeWallpaper, type: 'upload', customDataUrl: url },
          syncLockWallpaper: true,
        }));
        onNotify('Обои загружены с устройства');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyCatalogWallpaper = async (item: WallpaperCatalogItem, mode: 'both' | 'lock' | 'ai') => {
    setApplying(mode);
    try {
      const dataUrl = await urlToDataUrl(item.fullUrl);
      if (mode === 'both') {
        onChange((prev) => ({
          ...prev,
          homeWallpaper: { ...prev.homeWallpaper, type: 'upload', customDataUrl: dataUrl },
          syncLockWallpaper: true,
        }));
        onSwitchScreen('home');
        onNotify(`Обои установлены (${item.sourceLabel})`);
        setSelectedItem(null);
      } else if (mode === 'lock') {
        onChange((prev) => ({
          ...prev,
          syncLockWallpaper: false,
          lockWallpaper: { ...prev.lockWallpaper, type: 'upload', customDataUrl: dataUrl },
        }));
        onSwitchScreen('lock');
        onNotify('Установлено на экран блокировки');
        setSelectedItem(null);
      } else {
        const res = await fetch('/api/ai/generate-theme', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Подбери гармоничную тему Huawei под эти обои (${item.title})`,
            imageDataUrl: dataUrl,
          }),
        });
        const aiData = await res.json();
        if (!res.ok) throw new Error(aiData?.error || 'Не удалось подобрать тему.');
        onChange((prev) => ({
          ...prev,
          updatedAt: Date.now(),
          meta: {
            ...prev.meta,
            title: aiData.meta.title,
            briefInfo: aiData.meta.briefInfo,
            targetOS: aiData.meta.targetOS,
          },
          homeWallpaper: {
            ...prev.homeWallpaper,
            type: 'upload',
            customDataUrl: dataUrl,
            dim: aiData.wallpaper.dim,
            blur: aiData.wallpaper.blur,
            grayscale: 0,
            vignette: aiData.wallpaper.vignette,
          },
          syncLockWallpaper: true,
          colors: { ...aiData.colors },
          lockScreen: { ...prev.lockScreen, ...aiData.lockScreen },
          icons: {
            ...aiData.icons,
            overrides: aiData.iconOverrides || {},
          },
        }));
        onSwitchScreen('home');
        onNotify(`ИИ собрал тему «${aiData.meta.title}»`);
        setSelectedItem(null);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка применения обоев.');
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Обои и поиск"
        subtitle="Вертикальные обои HD, коллекция и живой поиск в интернете"
      />

      <SegmentedControl<WpSubTab>
        size="xs"
        options={[
          { value: 'web', label: 'Обои HD' },
          { value: 'studio', label: 'Коллекция' },
          { value: 'internet', label: 'Интернет' },
        ]}
        value={subTab}
        onChange={setSubTab}
      />

      {subTab === 'studio' && (
        <div className="space-y-5">
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUploadLocal}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-[#E2E8F0] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-[#E5B567]" />
              <span>Загрузить своё фото</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {PRESET_WALLPAPERS.map((wp) => {
              const active =
                theme.homeWallpaper.type === 'preset' && theme.homeWallpaper.presetId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    onChange((prev) => ({
                      ...prev,
                      homeWallpaper: { ...prev.homeWallpaper, type: 'preset', presetId: wp.id },
                    }));
                    onNotify(`Обои «${wp.name}»`);
                  }}
                  className={`group relative aspect-[9/14] rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    active
                      ? 'border-[#E5B567] ring-2 ring-[#E5B567]/30'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                  style={{ backgroundColor: wp.dominantColor }}
                >
                  <img
                    src={wp.url}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-2 pt-6">
                    <div className="text-[10px] font-semibold text-white truncate">{wp.name}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
            <div className="text-xs font-semibold text-[#CBD5E1]">Градиентный фон</div>
            <div className="grid grid-cols-4 gap-2">
              {GRADIENT_PRESETS.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  title={g.name}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      homeWallpaper: {
                        ...prev.homeWallpaper,
                        type: 'gradient',
                        gradientFrom: g.from,
                        gradientMid: g.mid,
                        gradientTo: g.to,
                        gradientAngle: g.angle,
                      },
                    }))
                  }
                  className="h-10 rounded-lg border border-white/12 hover:border-white/40 transition-colors cursor-pointer"
                  style={{
                    background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.mid}, ${g.to})`,
                  }}
                />
              ))}
            </div>
            {theme.homeWallpaper.type === 'gradient' && (
              <div className="space-y-1.5 pt-1">
                <ColorRow
                  label="Верх"
                  value={theme.homeWallpaper.gradientFrom}
                  onChange={(hex) =>
                    onChange((p) => ({
                      ...p,
                      homeWallpaper: { ...p.homeWallpaper, gradientFrom: hex },
                    }))
                  }
                />
                <ColorRow
                  label="Низ"
                  value={theme.homeWallpaper.gradientTo}
                  onChange={(hex) =>
                    onChange((p) => ({
                      ...p,
                      homeWallpaper: { ...p.homeWallpaper, gradientTo: hex },
                    }))
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'web' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveQuery(queryInput.trim());
              void runSearch(queryInput.trim(), source, 1, false);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Новый год, ёлка, снег, аниме..."
                className="w-full min-h-[42px] rounded-xl bg-white/[0.04] border border-white/10 pl-9 pr-3 text-sm text-white placeholder:text-[#64748B] focus:border-[#E5B567]/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] px-4 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Найти
            </button>
          </form>

          <div className="flex gap-1.5 overflow-x-auto studio-scroll pb-0.5">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  setQueryInput(topic);
                  setActiveQuery(topic);
                  void runSearch(topic, source, 1, false);
                }}
                className={`min-h-[30px] px-3 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeQuery.toLowerCase() === topic.toLowerCase()
                    ? 'bg-[#E5B567] text-[#090C12] font-semibold'
                    : 'bg-white/[0.05] text-[#CBD5E1] hover:bg-white/[0.1]'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>

          <SegmentedControl<WallpaperCatalogSource>
            size="xs"
            options={SOURCE_OPTIONS}
            value={source}
            onChange={(next) => {
              setSource(next);
              void runSearch(activeQuery, next, 1, false);
            }}
          />

          {translatedLabel && !loading && items.length > 0 && (
            <div className="text-[11px] text-[#94A3B8] flex items-center justify-between gap-2">
              <span>Подобраны вертикальные обои по запросу</span>
              <span className="font-mono text-[#E5B567] truncate">{translatedLabel}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D62839]/40 bg-[#D62839]/12 p-3 text-xs text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[9/14] rounded-xl bg-white/[0.05] animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-center space-y-2">
              <div className="text-xs font-semibold text-white">Ничего не найдено</div>
              <div className="text-[11px] text-[#94A3B8]">
                Попробуйте вкладку «Интернет» или другое слово (например: «Ёлка», «Снег», «Салют»).
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {items
                  .filter((item) => !brokenIds[item.id])
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="group relative aspect-[9/14] rounded-xl overflow-hidden bg-white/[0.04] border border-white/10 hover:border-[#E5B567] transition-all text-left cursor-pointer"
                    >
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenIds((prev) => ({ ...prev, [item.id]: true }))}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent p-2.5 pt-8">
                        <div className="text-[11px] font-semibold text-white truncate">{item.title}</div>
                        <div className="text-[10px] text-white/75">{item.sourceLabel}</div>
                      </div>
                    </button>
                  ))}
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void runSearch(activeQuery, source, page + 1, true)}
                  className="w-full min-h-[40px] rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-[#E2E8F0] transition-colors cursor-pointer"
                >
                  {loadingMore ? 'Загрузка...' : 'Показать ещё'}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {subTab === 'internet' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runInternetSearch(netQuery);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <Globe className="w-4 h-4 text-[#E5B567] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={netQuery}
                onChange={(e) => setNetQuery(e.target.value)}
                placeholder="Искать в интернете любые идеи, сайты..."
                className="w-full min-h-[42px] rounded-xl bg-white/[0.04] border border-white/10 pl-9 pr-3 text-sm text-white placeholder:text-[#64748B] focus:border-[#E5B567]/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={netLoading}
              className="min-h-[42px] px-4 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] disabled:opacity-60 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {netLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Поиск'}
            </button>
          </form>

          {!netResult && !netLoading && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#64748B]">Примеры запросов</div>
              <div className="space-y-1.5">
                {INTERNET_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => {
                      setNetQuery(idea);
                      void runInternetSearch(idea);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-xs text-[#CBD5E1] hover:text-white transition-colors cursor-pointer leading-snug"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          )}

          {netError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D62839]/40 bg-[#D62839]/12 p-3 text-xs text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{netError}</span>
            </div>
          )}

          {netLoading && (
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-5 flex items-center gap-3 text-xs text-[#CBD5E1]">
              <Loader2 className="w-4 h-4 animate-spin text-[#E5B567] shrink-0" />
              <span>Ищем актуальную информацию в интернете...</span>
            </div>
          )}

          {netResult && !netLoading && (
            <div className="space-y-3.5">
              <div className="rounded-xl bg-[#161D2B] border border-white/10 p-4 text-xs text-[#E2E8F0] leading-relaxed whitespace-pre-line">
                {netResult.answer}
              </div>

              {netResult.suggestedTags.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#94A3B8]">
                    Найти обои HD по найденным тегам:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {netResult.suggestedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setQueryInput(tag);
                          setActiveQuery(tag);
                          setSubTab('web');
                          void runSearch(tag, 'all', 1, false);
                        }}
                        className="min-h-[30px] px-3 rounded-lg bg-[#E5B567]/15 hover:bg-[#E5B567] text-[#E5B567] hover:text-[#090C12] border border-[#E5B567]/30 text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {netResult.sources.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                  <div className="text-[11px] font-semibold text-[#94A3B8]">Источники из сети</div>
                  <div className="space-y-1.5">
                    {netResult.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] text-xs text-[#CBD5E1] hover:text-white transition-colors"
                      >
                        <span className="truncate">{src.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#E5B567] shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Shared Wallpaper Adjustments */}
      {subTab !== 'internet' && (
        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <SliderRow
            label="Затемнение"
            value={theme.homeWallpaper.dim}
            min={0}
            max={55}
            unit="%"
            onChange={(v) =>
              onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, dim: v } }))
            }
          />
          <SliderRow
            label="Размытие"
            value={theme.homeWallpaper.blur}
            min={0}
            max={14}
            unit="px"
            onChange={(v) =>
              onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, blur: v } }))
            }
          />
          <SliderRow
            label="Ч/Б (монохром)"
            value={theme.homeWallpaper.grayscale ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={(v) =>
              onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, grayscale: v } }))
            }
          />
          <ToggleRow
            label="Виньетка"
            checked={theme.homeWallpaper.vignette}
            onChange={(checked) =>
              onChange((p) => ({ ...p, homeWallpaper: { ...p.homeWallpaper, vignette: checked } }))
            }
          />
          <ToggleRow
            label="Одинаковые обои"
            description="Для блокировки и рабочего стола"
            checked={theme.syncLockWallpaper}
            onChange={(checked) => onChange((p) => ({ ...p, syncLockWallpaper: checked }))}
          />
        </div>
      )}

      {/* Web Wallpaper Preview Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => !applying && setSelectedItem(null)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-[#101520] border border-white/12 overflow-hidden shadow-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/13] bg-[#090C12] overflow-hidden">
              <img
                src={selectedItem.fullUrl}
                alt={selectedItem.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                disabled={Boolean(applying)}
                onClick={() => setSelectedItem(null)}
                aria-label="Закрыть"
                className="absolute top-3 right-3 h-9 w-9 flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white truncate">{selectedItem.title}</h4>
                  <div className="text-xs text-[#94A3B8]">
                    {selectedItem.sourceLabel} · {selectedItem.width}×{selectedItem.height}
                  </div>
                </div>
                <a
                  href={selectedItem.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 flex items-center justify-center rounded-lg border border-white/12 text-[#CBD5E1] hover:text-white shrink-0"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={Boolean(applying)}
                  onClick={() => void applyCatalogWallpaper(selectedItem, 'both')}
                  className="w-full min-h-[44px] rounded-xl bg-white/[0.1] hover:bg-white/[0.16] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {applying === 'both' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Установить на тему</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={Boolean(applying)}
                    onClick={() => void applyCatalogWallpaper(selectedItem, 'lock')}
                    className="min-h-[42px] rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-[#E2E8F0] transition-colors cursor-pointer"
                  >
                    Только блокировка
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(applying)}
                    onClick={() => void applyCatalogWallpaper(selectedItem, 'ai')}
                    className="min-h-[42px] rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {applying === 'ai' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Тема с ИИ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
