import React from 'react';
import { HuaweiAppIconDef, IconPackConfig, ThemePolarity } from '../types/theme';
import { hexToRgba, mixHex } from '../utils/color';
import { AppGlyph } from './AppGlyph';

interface IconTileProps {
  app: HuaweiAppIconDef;
  config: IconPackConfig;
  polarity: ThemePolarity;
  size?: number;
  selected?: boolean;
  onClick?: () => void;
}

export const IconTile: React.FC<IconTileProps> = ({
  app,
  config,
  polarity,
  size = 48,
  selected = false,
  onClick,
}) => {
  const override = config.overrides[app.id] ?? {};
  const baseColor = override.bgColor || config.baseColor;
  const accentBg = override.bgColor || app.defaultBg;
  const glyphColor =
    config.style === 'tinted' && !override.glyphColor
      ? '#FFFFFF'
      : override.glyphColor || config.glyphColor;

  const isDiamond = config.shape === 'diamond';
  const radius =
    config.shape === 'circle'
      ? '50%'
      : config.shape === 'square'
        ? '8%'
        : config.shape === 'diamond'
          ? '18%'
          : config.shape === 'squircle'
            ? `${Math.max(24, Math.min(34, config.cornerRadius))}%`
            : `${config.cornerRadius}%`;

  const isDuotone = config.style === 'duotone';

  let background = baseColor;
  if (config.style === 'tinted') {
    background = `linear-gradient(180deg, ${mixHex(accentBg, '#FFFFFF', 0.14)} 0%, ${mixHex(accentBg, '#000000', 0.14)} 100%)`;
  } else if (config.style === 'glass') {
    background = `linear-gradient(145deg, ${hexToRgba(baseColor, 0.72)} 0%, ${hexToRgba(baseColor, 0.48)} 100%)`;
  } else if (config.style === 'gradient') {
    background = `linear-gradient(145deg, ${baseColor} 0%, ${override.bgColor ? mixHex(override.bgColor, '#000000', 0.3) : config.secondaryColor} 100%)`;
  } else if (config.style === 'outline') {
    background = hexToRgba(baseColor, 0.42);
  } else if (isDuotone) {
    background = hexToRgba(baseColor, 0.94);
  }

  const bw = isDuotone
    ? config.borderWidth
    : Math.max(
        config.borderWidth,
        config.style === 'outline' ? 1.5 : config.style === 'glass' ? 1 : 0,
      );
  const borderColor =
    config.style === 'outline'
      ? hexToRgba(glyphColor, 0.56)
      : isDuotone
        ? hexToRgba('#FFFFFF', 0.12)
        : polarity === 'dark'
          ? 'rgba(255,255,255,0.28)'
          : 'rgba(16,24,40,0.14)';

  const styleObj: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: radius,
    background: override.customImageUrl ? undefined : background,
    border: bw > 0 ? `${bw}px solid ${borderColor}` : undefined,
    backdropFilter: config.style === 'glass' ? 'blur(12px)' : undefined,
    WebkitBackdropFilter: config.style === 'glass' ? 'blur(12px)' : undefined,
    boxShadow: selected
      ? '0 0 0 2px #FFFFFF, 0 0 0 4px #D62839'
      : config.showShadow
        ? '0 6px 14px rgba(0,0,0,0.26)'
        : undefined,
    transform: isDiamond ? 'rotate(45deg) scale(0.76)' : undefined,
  };

  const innerContent = override.customImageUrl ? (
    <img
      src={override.customImageUrl}
      alt={app.label}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
      style={isDiamond ? { transform: 'rotate(-45deg) scale(1.32)' } : undefined}
    />
  ) : (
    <div
      className="w-full h-full flex items-center justify-center"
      style={isDiamond ? { transform: 'rotate(-45deg)' } : undefined}
    >
      <AppGlyph
        glyph={app.glyph}
        color={glyphColor}
        sizePercent={config.glyphScale}
        solid={isDuotone}
      />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={app.label}
        style={styleObj}
        className="relative overflow-hidden flex items-center justify-center transition-transform duration-150 hover:scale-[1.06] active:scale-[0.96] shrink-0"
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      style={styleObj}
      className="relative overflow-hidden flex items-center justify-center shrink-0"
    >
      {innerContent}
    </div>
  );
};
