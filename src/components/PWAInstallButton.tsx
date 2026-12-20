import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'panel') {
      return (
        <div className="flex items-center gap-2 text-xs font-medium text-[#6EE7B7]">
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Приложение уже установлено на устройство</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'panel' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.08] border border-white/12 px-4 py-2.5 text-sm font-semibold text-[#F4F6FA] hover:bg-white/[0.12] hover:border-white/20 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0 text-[#E5B567]" />
          <span>{isInstallable ? 'Установить на Android' : 'Как установить на телефон'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="Установить HWT Studio на телефон"
          className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isInstallable
              ? 'border-[#D62839] bg-[#D62839] text-white hover:bg-[#BE1F2F]'
              : 'border-white/12 bg-white/[0.06] text-[#E2E8F0] hover:bg-white/[0.1]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">На телефон</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-[#101520] border border-white/12 p-6 shadow-2xl pb-safe text-[#F4F6FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Установка HWT Studio на смартфон
                </h3>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  Работает как отдельное приложение с офлайн-экспортом файлов .hwt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Закрыть"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-[#CBD5E1]">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">01</span>
                  <span>Нажмите кнопку <strong className="text-white">«Поделиться»</strong> в нижней панели Safari.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">02</span>
                  <span>Прокрутите вниз и выберите <strong className="text-white">«На экран “Домой”»</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">03</span>
                  <span>Подтвердите нажатием <strong className="text-white">«Добавить»</strong> в правом верхнем углу.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-[#CBD5E1]">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">01</span>
                  <span>
                    Откройте эту страницу в <strong className="text-white">Chrome</strong>, <strong className="text-white">Huawei Browser</strong> или <strong className="text-white">Edge</strong> на {isAndroid ? 'вашем Android' : 'смартфоне Android'}.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">02</span>
                  <span>Нажмите меню браузера (три точки в углу экрана).</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#E5B567] mt-0.5 tabular-nums">03</span>
                  <span>Выберите <strong className="text-white">«Установить приложение»</strong> или <strong className="text-white">«Добавить на главный экран»</strong>.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#D62839] text-sm font-semibold text-white hover:bg-[#BE1F2F] transition-colors"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
