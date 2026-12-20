import React, { useState } from 'react';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import creeperHeroImg from '../assets/images/creeper_santa_hero_1797799314808.jpg';
import { Snowfall } from './Snowfall';

interface WelcomeHeroProps {
  onOpenEditor: () => void;
  onStartFromScratch: () => void;
  onStartWithAi: (prompt: string) => void;
}

const CREEPER_HERO_SRC = creeperHeroImg;

export const WelcomeHero: React.FC<WelcomeHeroProps> = ({
  onOpenEditor,
  onStartFromScratch,
  onStartWithAi,
}) => {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    onStartWithAi(
      cleaned || 'Новогодняя тёмная тема с северным сиянием, ёлочными огнями и золотыми иконками',
    );
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#090C12] text-[#F4F6FA] flex flex-col">
      {/* Full-bleed Creeper in Santa Hat backdrop */}
      <div className="absolute inset-0">
        <img
          src={CREEPER_HERO_SRC}
          alt="Новогодний крипер в шапочке Санты в заснеженном ночном лесу"
          className="w-full h-full object-cover object-[72%_28%] sm:object-[68%_32%] select-none"
        />
        {/* Seamless midnight scrims so text is effortlessly readable and Creeper glows on right/top */}
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden md:block bg-gradient-to-r from-[#090C12] via-[#090C12]/78 to-[#090C12]/12"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden bg-gradient-to-t from-[#090C12] via-[#090C12]/72 to-[#090C12]/18"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#090C12]/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#090C12] to-transparent"
        />
        {/* Warm champagne holiday aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-[#D62839]/14 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-1/3 w-[360px] h-[360px] rounded-full bg-[#E5B567]/10 blur-[100px]"
        />
      </div>

      {/* Gentle Snowfall */}
      <Snowfall count={34} />

      {/* Quiet minimal top bar */}
      <header className="relative z-10 h-16 px-6 sm:px-10 lg:px-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-[4px] bg-[#D62839] shadow-[0_0_12px_rgba(214,40,57,0.7)]" />
          <span className="font-bold text-base tracking-[-0.025em] text-white">HWT Studio</span>
        </div>
        <span className="text-xs font-medium text-[#E5B567]/90 tracking-[0.01em]">
          С Новым годом
        </span>
      </header>

      {/* Main Content — intentionally airy and minimal */}
      <main className="relative z-10 flex-1 flex items-end md:items-center px-6 sm:px-10 lg:px-14 pb-10 pt-24 md:py-12">
        <div className="w-full max-w-[540px] space-y-6">
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-extrabold leading-[1.03] tracking-[-0.035em] text-white text-balance">
              Темы Huawei
              <span className="block text-[#E5B567]">к Новому году</span>
            </h1>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-[440px]">
              Опиши идею — умный ИИ сам нарисует обои, соберёт иконки и подготовит готовый файл{' '}
              <span className="font-mono text-[#F4F6FA]">.hwt</span>.
            </p>
          </div>

          {/* Single clean AI prompt bar */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-[#101520]/85 backdrop-blur-md border border-white/12 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)]">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Например: лесной домик, снег и золото..."
                aria-label="Описание темы для ИИ"
                className="flex-1 min-w-0 min-h-[46px] bg-transparent px-3.5 text-sm text-white placeholder:text-[#94A3B8] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D62839] hover:bg-[#BE1F2F] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(214,40,57,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Создать с ИИ</span>
              </button>
            </div>
          </form>

          {/* Two clean secondary CTAs: Studio or pure manual From Scratch */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            <button
              type="button"
              onClick={onStartFromScratch}
              className="group inline-flex items-center gap-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/14 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#E5B567]" />
              <span>С нуля (без ИИ)</span>
            </button>
            <button
              type="button"
              onClick={onOpenEditor}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-[#E2E8F0] hover:text-white transition-colors py-1 cursor-pointer"
            >
              <span>Открыть студию</span>
              <ArrowRight className="w-4 h-4 text-[#E5B567] group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
