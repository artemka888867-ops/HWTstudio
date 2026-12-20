import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileImage,
  FileJson,
  FolderPlus,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PRESET_WALLPAPERS, STARTER_THEMES } from '../../data/presets';
import { HuaweiTheme, TargetOS } from '../../types/theme';
import {
  exportIconSheetPng,
  exportProjectJson,
  exportWallpaperPair,
} from '../../utils/hwtExporter';
import { PWAInstallButton } from '../PWAInstallButton';
import { SectionHeader, SegmentedControl } from '../StudioControls';

interface ExportPanelProps {
  theme: HuaweiTheme;
  projects: HuaweiTheme[];
  activeId: string;
  onChange: (updater: (prev: HuaweiTheme) => HuaweiTheme) => void;
  onExportHwt: () => Promise<void>;
  exporting: boolean;
  exportProgress: { label: string; percent: number } | null;
  onSelectProject: (id: string) => void;
  onCreateNew: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onImportJson: (theme: HuaweiTheme) => void;
  onApplyStarter: (starter: HuaweiTheme) => void;
  onNotify: (msg: string) => void;
}

type ExportSubTab = 'export' | 'projects';

export const ExportPanel: React.FC<ExportPanelProps> = ({
  theme,
  projects,
  activeId,
  onChange,
  onExportHwt,
  exporting,
  exportProgress,
  onSelectProject,
  onCreateNew,
  onDuplicate,
  onDelete,
  onImportJson,
  onApplyStarter,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<ExportSubTab>('export');
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [auxExport, setAuxExport] = useState<'wp' | 'icons' | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const handleAiDescribe = async () => {
    setAiDescLoading(true);
    try {
      const res = await fetch('/api/ai/describe-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Не удалось создать описание.');
      onChange((prev) => ({
        ...prev,
        meta: {
          ...prev.meta,
          title: data.title || prev.meta.title,
          briefInfo: data.briefInfo || prev.meta.briefInfo,
        },
      }));
      onNotify('Название и описание обновлены');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка ИИ');
    } finally {
      setAiDescLoading(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as HuaweiTheme;
        if (!parsed?.meta?.title || !parsed?.colors || !parsed?.icons) {
          throw new Error('Неверный формат файла темы');
        }
        onImportJson({
          ...parsed,
          id: `theme-${Date.now()}`,
          updatedAt: Date.now(),
        });
      } catch {
        onNotify('Не удалось прочитать JSON-файл проекта');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Экспорт и проекты"
        subtitle="Готовый архив .hwt для Huawei и ваши сохранённые темы"
      />

      <SegmentedControl<ExportSubTab>
        options={[
          { value: 'export', label: 'Экспорт .hwt' },
          { value: 'projects', label: `Проекты (${projects.length})` },
        ]}
        value={subTab}
        onChange={setSubTab}
      />

      {subTab === 'export' ? (
        <div className="space-y-5">
          {/* Metadata */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#CBD5E1]">Название темы</label>
              <button
                type="button"
                disabled={aiDescLoading}
                onClick={() => void handleAiDescribe()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5B567] hover:text-[#F4E4C1] disabled:opacity-50 cursor-pointer"
              >
                {aiDescLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>ИИ-описание</span>
              </button>
            </div>
            <input
              type="text"
              maxLength={40}
              value={theme.meta.title}
              onChange={(e) =>
                onChange((p) => ({ ...p, meta: { ...p.meta, title: e.target.value } }))
              }
              className="w-full min-h-[42px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-sm text-white focus:border-[#E5B567]/60 focus:outline-none"
            />

            <textarea
              rows={2}
              maxLength={180}
              value={theme.meta.briefInfo}
              onChange={(e) =>
                onChange((p) => ({ ...p, meta: { ...p.meta, briefInfo: e.target.value } }))
              }
              placeholder="Короткое описание для description.xml"
              className="w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 text-xs text-[#E2E8F0] placeholder:text-[#64748B] resize-none focus:border-[#E5B567]/60 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5">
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
          </div>

          {/* Primary .hwt Download CTA */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void onExportHwt()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] disabled:opacity-60 px-4 text-sm font-bold text-white shadow-[0_10px_28px_-8px_rgba(214,40,57,0.75)] transition-all cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{exporting ? 'Собираем архив...' : 'Скачать готовый файл .hwt'}</span>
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

            {/* Secondary exports in one tidy row */}
            <div className="grid grid-cols-3 gap-2 pt-1">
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

          {/* Concise Huawei install steps */}
          <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
            <div className="text-xs font-semibold text-[#CBD5E1]">Как установить на Huawei</div>
            <ol className="space-y-2 text-xs text-[#94A3B8] leading-relaxed">
              <li className="flex gap-2.5">
                <span className="font-mono text-[#E5B567] font-semibold">01</span>
                <span>Скопируйте скачанный файл <span className="font-mono text-[#E2E8F0]">.hwt</span> в папку <span className="font-mono text-[#E2E8F0]">Huawei/Themes</span>.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-[#E5B567] font-semibold">02</span>
                <span>Откройте приложение «Темы» → «Я» → «Темы».</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-[#E5B567] font-semibold">03</span>
                <span>Выберите «{theme.meta.title}» и нажмите «Применить».</span>
              </li>
            </ol>
          </div>

          {/* Install Studio as PWA */}
          <div className="pt-3 border-t border-white/[0.08]">
            <PWAInstallButton variant="panel" />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] text-xs font-semibold text-white cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Новая тема</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-[#E2E8F0] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Импорт JSON</span>
            </button>
          </div>

          {/* Saved projects */}
          <div className="space-y-2">
            {projects.map((p) => {
              const active = p.id === activeId;
              const wpUrl =
                p.homeWallpaper.type === 'upload' && p.homeWallpaper.customDataUrl
                  ? p.homeWallpaper.customDataUrl
                  : PRESET_WALLPAPERS.find((w) => w.id === p.homeWallpaper.presetId)?.url;
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProject(p.id)}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#161D2B] border-[#E5B567]/60'
                      : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                  }`}
                >
                  <div
                    className="w-10 h-14 rounded-lg overflow-hidden shrink-0 border border-white/10"
                    style={{ backgroundColor: p.homeWallpaper.gradientFrom }}
                  >
                    {wpUrl && (
                      <img src={wpUrl} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{p.meta.title}</div>
                    <div className="text-[11px] text-[#94A3B8] truncate">{p.meta.targetOS}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Дублировать"
                      onClick={() => onDuplicate(p.id)}
                      className="h-8 w-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        title="Удалить"
                        onClick={() => onDelete(p.id)}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FCA5A5] hover:bg-[#D62839]/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Starter templates */}
          <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
            <div className="text-xs font-semibold text-[#CBD5E1]">Готовые шаблоны</div>
            <div className="grid grid-cols-2 gap-2">
              {STARTER_THEMES.slice(0, 4).map((st) => {
                const wpUrl = PRESET_WALLPAPERS.find((w) => w.id === st.homeWallpaper.presetId)?.url;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onApplyStarter(st)}
                    className="group relative aspect-[16/10] rounded-xl overflow-hidden border border-white/10 hover:border-[#E5B567] text-left cursor-pointer"
                  >
                    {wpUrl && (
                      <img
                        src={wpUrl}
                        alt={st.meta.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-2.5 flex items-end">
                      <span className="text-[11px] font-bold text-white truncate">
                        {st.meta.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
