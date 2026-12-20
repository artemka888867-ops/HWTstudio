import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Columns2,
  Download,
  Eye,
  Image as ImageIcon,
  Layers,
  Loader2,
  Palette,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhonePreview } from './components/PhonePreview';
import { Snowfall } from './components/Snowfall';
import { ThemeShowcaseModal } from './components/ThemeShowcaseModal';
import { WelcomeHero } from './components/WelcomeHero';
import { AiPanel } from './components/panels/AiPanel';
import { ExportPanel } from './components/panels/ExportPanel';
import { ScratchEditorPanel } from './components/panels/ScratchEditorPanel';
import { StylePanel } from './components/panels/StylePanel';
import { WallpapersPanel } from './components/panels/WallpapersPanel';
import { cloneTheme, createBlankTheme, STARTER_THEMES } from './data/presets';
import { HuaweiTheme, PhoneScreen, StudioTab } from './types/theme';
import { WallpaperArtRecipe } from './utils/aiArtEngine';
import { hexToRgba } from './utils/color';
import { exportHwtArchive, formatBytes } from './utils/hwtExporter';

const STORAGE_PROJECTS_KEY = 'hwt_studio_projects_v1';
const STORAGE_ACTIVE_KEY = 'hwt_studio_active_v1';

const NAV_TABS: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'ai', label: 'ИИ', icon: Sparkles },
  { id: 'wallpaper', label: 'Обои', icon: ImageIcon },
  { id: 'design', label: 'Дизайн', icon: Palette },
  { id: 'export', label: 'Экспорт', icon: Download },
];

const SCREEN_TABS: { id: PhoneScreen; label: string }[] = [
  { id: 'lock', label: 'Блокировка' },
  { id: 'home', label: 'Стол' },
  { id: 'control', label: 'Шторка' },
  { id: 'settings', label: 'Настройки' },
];

function loadInitialProjects(): HuaweiTheme[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.meta?.title) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return [cloneTheme(STARTER_THEMES[0], `theme-${Date.now()}`)];
}

export function App() {
  const [projects, setProjects] = useState<HuaweiTheme[]>(() => loadInitialProjects());
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return '';
  });

  const [showWelcome, setShowWelcome] = useState(true);
  const [editorMode, setEditorMode] = useState<'studio' | 'manual'>('studio');
  const [activeTab, setActiveTab] = useState<StudioTab>('ai');
  const [activeScreen, setActiveScreen] = useState<PhoneScreen>('home');
  const [duoView, setDuoView] = useState(false);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [showShowcase, setShowShowcase] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [history, setHistory] = useState<HuaweiTheme[]>([]);
  const [artRecipe, setArtRecipe] = useState<WallpaperArtRecipe | null>(null);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ label: string; percent: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const currentTheme = projects.find((p) => p.id === activeId) ?? projects[0];

  useEffect(() => {
    if (!activeId && projects[0]) {
      setActiveId(projects[0].id);
    }
  }, [activeId, projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
      if (currentTheme?.id) localStorage.setItem(STORAGE_ACTIVE_KEY, currentTheme.id);
    } catch {
      // Quota exceeded or disabled
    }
  }, [projects, currentTheme?.id]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const updateCurrentTheme = useCallback(
    (updater: (prev: HuaweiTheme) => HuaweiTheme) => {
      const snapshot = currentTheme;
      setHistory((h) => (snapshot ? [...h.slice(-14), snapshot] : h));
      setProjects((list) =>
        list.map((p) => (p.id === snapshot.id ? { ...updater(p), updatedAt: Date.now() } : p)),
      );
    },
    [currentTheme],
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setProjects((list) => list.map((p) => (p.id === last.id ? last : p)));
      return prev.slice(0, -1);
    });
    notify('Изменение отменено');
  }, [notify]);

  const handleExportHwt = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    setExportProgress({ label: 'Подготовка ресурсов...', percent: 6 });
    try {
      const res = await exportHwtArchive(currentTheme, (label, percent) => {
        setExportProgress({ label, percent });
      });
      notify(`Готово: ${res.filename} (${formatBytes(res.bytes)})`);
    } catch {
      notify('Ошибка экспорта .hwt');
    } finally {
      setExporting(false);
      window.setTimeout(() => setExportProgress(null), 900);
    }
  }, [currentTheme, exporting, notify]);

  const handleStartWithAi = (prompt: string) => {
    setEditorMode('studio');
    setPendingAiPrompt(prompt);
    setActiveTab('ai');
    setShowWelcome(false);
    setMobileDrawerOpen(true);
  };

  const handleStartFromScratch = () => {
    const blank = createBlankTheme(`theme-${Date.now()}`, `Моя тема ${projects.length + 1}`);
    setProjects((prev) => [blank, ...prev]);
    setActiveId(blank.id);
    setHistory([]);
    setArtRecipe(null);
    setSelectedIconId(null);
    setEditorMode('manual');
    setActiveScreen('home');
    setShowWelcome(false);
    setMobileDrawerOpen(true);
    notify('Чистый лист готов — собирай вручную без ИИ');
  };

  const handleResetBlankInManual = () => {
    const blank = createBlankTheme(currentTheme.id, 'Моя тема с нуля');
    setProjects((list) => list.map((p) => (p.id === currentTheme.id ? blank : p)));
    setHistory([]);
    setArtRecipe(null);
    setSelectedIconId(null);
    notify('Тема очищена до пустого листа');
  };

  if (showWelcome) {
    return (
      <>
        <WelcomeHero
          onOpenEditor={() => {
            setEditorMode('studio');
            setShowWelcome(false);
          }}
          onStartFromScratch={handleStartFromScratch}
          onStartWithAi={handleStartWithAi}
        />
        <OfflineIndicator />
      </>
    );
  }

  const renderPanelContent = () => {
    if (editorMode === 'manual') {
      return (
        <ScratchEditorPanel
          theme={currentTheme}
          selectedIconId={selectedIconId}
          onSelectIcon={setSelectedIconId}
          onChange={updateCurrentTheme}
          onSwitchScreen={setActiveScreen}
          onExportHwt={handleExportHwt}
          exporting={exporting}
          exportProgress={exportProgress}
          onResetBlank={handleResetBlankInManual}
          onNotify={notify}
        />
      );
    }
    if (activeTab === 'ai') {
      return (
        <AiPanel
          theme={currentTheme}
          onChange={updateCurrentTheme}
          onSwitchScreen={setActiveScreen}
          onUndo={handleUndo}
          canUndo={history.length > 0}
          onNotify={notify}
          artRecipe={artRecipe}
          onArtRecipeChange={setArtRecipe}
          pendingPrompt={pendingAiPrompt}
          onConsumePendingPrompt={() => setPendingAiPrompt(null)}
        />
      );
    }
    if (activeTab === 'wallpaper') {
      return (
        <WallpapersPanel
          theme={currentTheme}
          onChange={updateCurrentTheme}
          onSwitchScreen={setActiveScreen}
          onNotify={notify}
        />
      );
    }
    if (activeTab === 'design') {
      return (
        <StylePanel
          theme={currentTheme}
          selectedIconId={selectedIconId}
          onSelectIcon={setSelectedIconId}
          onChange={updateCurrentTheme}
          onSwitchScreen={setActiveScreen}
        />
      );
    }
    return (
      <ExportPanel
        theme={currentTheme}
        projects={projects}
        activeId={currentTheme.id}
        onChange={updateCurrentTheme}
        onExportHwt={handleExportHwt}
        exporting={exporting}
        exportProgress={exportProgress}
        onSelectProject={(id) => {
          setActiveId(id);
          setHistory([]);
          notify('Проект открыт');
        }}
        onCreateNew={() => {
          const fresh = cloneTheme(STARTER_THEMES[0], `theme-${Date.now()}`);
          fresh.meta.title = `Новая тема ${projects.length + 1}`;
          setProjects((p) => [fresh, ...p]);
          setActiveId(fresh.id);
          setHistory([]);
          notify('Создана новая тема');
        }}
        onDuplicate={(id) => {
          const src = projects.find((p) => p.id === id);
          if (!src) return;
          const copy = cloneTheme(src, `theme-${Date.now()}`);
          copy.meta.title = `${src.meta.title} (копия)`;
          setProjects((p) => [copy, ...p]);
          setActiveId(copy.id);
          notify('Копия создана');
        }}
        onDelete={(id) => {
          if (projects.length <= 1) return;
          const next = projects.filter((p) => p.id !== id);
          setProjects(next);
          if (activeId === id) setActiveId(next[0].id);
          notify('Проект удалён');
        }}
        onImportJson={(imported) => {
          setProjects((p) => [imported, ...p]);
          setActiveId(imported.id);
          notify(`Импортировано: ${imported.meta.title}`);
        }}
        onApplyStarter={(starter) => {
          const next = cloneTheme(starter, currentTheme.id);
          setProjects((list) => list.map((p) => (p.id === currentTheme.id ? next : p)));
          setHistory([]);
          notify(`Применён шаблон «${starter.meta.title}»`);
        }}
        onNotify={notify}
      />
    );
  };

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-[#090C12] text-[#F4F6FA] overflow-hidden">
      {/* Subtle falling snow in background */}
      <Snowfall count={18} subtle />

      {/* Quiet Dark Top Bar — minimal buttons */}
      <header className="relative z-20 h-14 px-4 sm:px-6 flex items-center justify-between gap-3 bg-[#090C12]/80 backdrop-blur-md border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => setShowWelcome(true)}
          title="На главный экран"
          className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
        >
          <span className="w-2.5 h-2.5 rounded-[4px] bg-[#D62839] shadow-[0_0_10px_rgba(214,40,57,0.7)]" />
          <span className="font-bold text-sm sm:text-base tracking-[-0.025em] text-white group-hover:text-[#E5B567] transition-colors">
            HWT Studio
          </span>
        </button>

        {/* Desktop Navigation: Studio 4 tabs OR Manual badge + switch */}
        <nav
          aria-label="Разделы редактора"
          className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] border border-white/[0.06]"
        >
          {editorMode === 'studio' ? (
            <>
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[34px] px-3.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1D2536] text-white ring-1 ring-white/12'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#E5B567]' : ''}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleStartFromScratch}
                className="min-h-[34px] px-3 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5B567] hover:bg-white/[0.06] transition-all whitespace-nowrap cursor-pointer border-l border-white/[0.08] ml-1"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>С нуля</span>
              </button>
            </>
          ) : (
            <>
              <span className="min-h-[34px] px-3.5 rounded-lg bg-[#E5B567]/15 text-[#E5B567] inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                <Layers className="w-3.5 h-3.5" />
                <span>Ручной режим (без ИИ)</span>
              </span>
              <button
                type="button"
                onClick={() => setEditorMode('studio')}
                className="min-h-[34px] px-3 rounded-lg text-xs font-semibold text-[#CBD5E1] hover:text-white hover:bg-white/[0.08] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5B567]" />
                <span>В студию</span>
              </button>
            </>
          )}
        </nav>

        {/* Right minimal actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowShowcase(true)}
            className="min-h-[36px] px-3 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] inline-flex items-center gap-1.5 text-xs font-semibold text-[#E2E8F0] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#E5B567]" />
            <span className="hidden sm:inline">Просмотр</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportHwt()}
            className="min-h-[36px] px-3.5 rounded-lg bg-[#D62839] hover:bg-[#BE1F2F] disabled:opacity-60 inline-flex items-center gap-1.5 text-xs font-semibold text-white shadow-[0_4px_16px_-4px_rgba(214,40,57,0.65)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Скачать .hwt</span>
            <span className="sm:hidden">.hwt</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Sidebar Inspector */}
        <aside className="hidden lg:flex flex-col w-[360px] xl:w-[390px] shrink-0 bg-[#101520]/88 backdrop-blur-md border-r border-white/[0.08] overflow-y-auto studio-scroll p-6">
          {renderPanelContent()}
        </aside>

        {/* Central Midnight Drafting Stage */}
        <main
          className="relative flex-1 flex flex-col items-center justify-center overflow-y-auto studio-scroll px-4 pt-5 pb-24 lg:py-6"
          style={{
            backgroundImage: `radial-gradient(ellipse 65% 55% at 50% 42%, ${hexToRgba(currentTheme.colors.accent, 0.16)} 0%, transparent 65%), radial-gradient(ellipse 45% 40% at 68% 72%, rgba(229,181,103,0.08) 0%, transparent 62%), radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)`,
            backgroundSize: '100% 100%, 100% 100%, 24px 24px',
          }}
        >
          {/* Screen Switcher Bar */}
          <div className="mb-5 flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#101520]/85 backdrop-blur-md border border-white/[0.09]">
              {SCREEN_TABS.map((scr) => {
                const active = activeScreen === scr.id;
                return (
                  <button
                    key={scr.id}
                    type="button"
                    onClick={() => setActiveScreen(scr.id)}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white/[0.14] text-white font-semibold'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {scr.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setDuoView((v) => !v)}
              title="Показать два экрана рядом"
              className={`hidden xl:inline-flex min-h-[40px] w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                duoView
                  ? 'bg-[#D62839] border-[#D62839] text-white'
                  : 'bg-[#101520]/85 border-white/[0.09] text-[#94A3B8] hover:text-white'
              }`}
            >
              <Columns2 className="w-4 h-4" />
            </button>
          </div>

          {/* Live Phone Mockup(s) */}
          <div className="flex items-center justify-center gap-8 my-auto">
            {duoView ? (
              <>
                <PhonePreview
                  theme={currentTheme}
                  screen="lock"
                  selectedIconId={selectedIconId}
                  onSelectIcon={(id) => {
                    setSelectedIconId(id);
                    if (editorMode === 'studio') setActiveTab('design');
                  }}
                  onUnlock={() => setActiveScreen('home')}
                  compact
                />
                <PhonePreview
                  theme={currentTheme}
                  screen="home"
                  selectedIconId={selectedIconId}
                  onSelectIcon={(id) => {
                    setSelectedIconId(id);
                    if (editorMode === 'studio') setActiveTab('design');
                  }}
                  compact
                />
              </>
            ) : (
              <PhonePreview
                theme={currentTheme}
                screen={activeScreen}
                selectedIconId={selectedIconId}
                onSelectIcon={(id) => {
                  setSelectedIconId(id);
                  if (editorMode === 'studio') setActiveTab('design');
                }}
                onUnlock={() => setActiveScreen('home')}
              />
            )}
          </div>

          {/* Subtle palette swatch strip below phone */}
          <div className="mt-5 hidden sm:flex items-center gap-2 text-[11px] text-[#94A3B8]">
            <span className="font-semibold text-[#E2E8F0]">{currentTheme.meta.title}</span>
            <span aria-hidden="true">·</span>
            <div className="flex items-center gap-1.5">
              {[
                currentTheme.colors.accent,
                currentTheme.colors.accentSecondary,
                currentTheme.icons.baseColor,
                currentTheme.icons.glyphColor,
              ].map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  title={`Скопировать ${hex}`}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(hex);
                      notify(`Цвет ${hex} скопирован`);
                    } catch {
                      notify(hex);
                    }
                  }}
                  className="w-3.5 h-3.5 rounded-full border border-white/25 hover:scale-125 transition-transform cursor-pointer"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden fixed bottom-20 right-4 z-20 min-h-[44px] px-4 rounded-full bg-[#161D2B] border border-white/15 shadow-xl inline-flex items-center gap-2 text-xs font-semibold text-white"
          >
            <Sliders className="w-4 h-4 text-[#E5B567]" />
            <span>Настроить</span>
          </button>
        </main>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] flex flex-col justify-end"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="max-h-[78dvh] rounded-t-3xl bg-[#101520] border-t border-white/12 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-2 flex items-center justify-between border-b border-white/[0.06] shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Свернуть панель"
                className="absolute right-3 top-2.5 h-9 w-9 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto studio-scroll p-5 pb-24">
              {renderPanelContent()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Навигация"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 pb-safe bg-[#090C12]/90 backdrop-blur-md border-t border-white/[0.08] grid ${
          editorMode === 'manual' ? 'grid-cols-2' : 'grid-cols-5'
        }`}
      >
        {editorMode === 'manual' ? (
          <>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-[#E5B567]"
            >
              <Layers className="w-4 h-4" />
              <span>С нуля</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditorMode('studio');
                setMobileDrawerOpen(true);
              }}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#94A3B8]"
            >
              <Sparkles className="w-4 h-4" />
              <span>В студию</span>
            </button>
          </>
        ) : (
          <>
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileDrawerOpen(true);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors ${
                    active ? 'text-[#E5B567]' : 'text-[#94A3B8]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleStartFromScratch}
              className="flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium text-[#94A3B8]"
            >
              <Layers className="w-4 h-4" />
              <span>С нуля</span>
            </button>
          </>
        )}
      </nav>

      {/* Fullscreen Theme Showcase Gallery */}
      <ThemeShowcaseModal
        theme={currentTheme}
        open={showShowcase}
        onClose={() => setShowShowcase(false)}
        onExportHwt={handleExportHwt}
        exporting={exporting}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-xl bg-[#161D2B] border border-[#E5B567]/35 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5 text-[#E5B567]" />
          <span>{toast}</span>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
