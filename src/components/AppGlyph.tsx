import React from 'react';
import { HuaweiAppIconDef } from '../types/theme';

// Pure SVG inner elements (viewBox 0 0 24 24) shared between UI preview and Canvas .hwt export
export const GLYPH_PATHS: Record<HuaweiAppIconDef['glyph'], string> = {
  phone:
    '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />',
  messages:
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><line x1="8" y1="9" x2="16" y2="9" /><line x1="8" y1="13" x2="13" y2="13" />',
  camera:
    '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3.2" />',
  gallery:
    '<rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />',
  settings:
    '<circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />',
  browser:
    '<circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />',
  music:
    '<path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />',
  video:
    '<rect x="2" y="5" width="20" height="14" rx="3" /><polygon points="10 9 16 12 10 15 10 9" />',
  weather:
    '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />',
  clock:
    '<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />',
  calendar:
    '<rect x="3" y="4" width="18" height="18" rx="3" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />',
  calculator:
    '<rect x="4" y="2" width="16" height="20" rx="2.5" /><line x1="8" y1="6" x2="16" y2="6" /><line x1="8" y1="11" x2="8.01" y2="11" /><line x1="12" y1="11" x2="12.01" y2="11" /><line x1="16" y1="11" x2="16.01" y2="11" /><line x1="8" y1="15" x2="8.01" y2="15" /><line x1="12" y1="15" x2="12.01" y2="15" /><line x1="16" y1="15" x2="16" y2="18" /><line x1="8" y1="18" x2="12" y2="18" />',
  notes:
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="13" y2="17" />',
  themes:
    '<path d="M12 22a10 10 0 1 1 10-10 4 4 0 0 1-4 4h-2a2 2 0 0 0-2 2 2 2 0 0 1-2 2Z" /><circle cx="7.5" cy="11.5" r="1" /><circle cx="10.5" cy="7.5" r="1" /><circle cx="15.5" cy="8.5" r="1" />',
  files:
    '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />',
  optimizer:
    '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" />',
  contacts:
    '<circle cx="12" cy="8" r="4" /><path d="M5 20a7 7 0 0 1 14 0" />',
  recorder:
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="22" />',
};

// Chunky solid monochrome silhouette glyphs (evenodd cutouts where needed) inspired by matte duotone launcher packs
export const GLYPH_SOLID_PATHS: Record<HuaweiAppIconDef['glyph'], string> = {
  phone:
    '<path d="M6.6 2.5h3.2a1.8 1.8 0 0 1 1.75 1.38l.72 2.9a1.8 1.8 0 0 1-.52 1.73l-1.9 1.85a13.5 13.5 0 0 0 3.79 3.79l1.85-1.9a1.8 1.8 0 0 1 1.73-.52l2.9.72a1.8 1.8 0 0 1 1.38 1.75v3.2A2.2 2.2 0 0 1 19.3 20C10.5 20 4 13.5 4 4.7A2.2 2.2 0 0 1 6.6 2.5Z" />',
  messages:
    '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2h11A2.5 2.5 0 0 1 20 4.5v8.8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.6c-.65.5-1.5.04-1.5-.78V4.5Z" />',
  camera:
    '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z" /><circle cx="12" cy="12" r="2.8" />',
  gallery:
    '<path fill-rule="evenodd" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3Zm2.8 5.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2ZM4.8 18.4l5-6.2 3.2 3.5 2.4-2.8 3.8 5.5H4.8Z" />',
  settings:
    '<path fill-rule="evenodd" d="M10.4 2.2h3.2l.65 2.45a7.5 7.5 0 0 1 1.75.73l2.22-1.25 2.26 2.26-1.25 2.22c.3.55.55 1.14.73 1.75l2.45.65v3.2l-2.45.65a7.5 7.5 0 0 1-.73 1.75l1.25 2.22-2.26 2.26-2.22-1.25c-.55.3-1.14.55-1.75.73l-.65 2.45h-3.2l-.65-2.45a7.5 7.5 0 0 1-1.75-.73l-2.22 1.25-2.26-2.26 1.25-2.22a7.5 7.5 0 0 1-.73-1.75l-2.45-.65v-3.2l2.45-.65c.18-.61.43-1.2.73-1.75L3.92 6.39l2.26-2.26 2.22 1.25c.55-.3 1.14-.55 1.75-.73L10.4 2.2ZM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z" />',
  browser:
    '<path fill-rule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Z" /><path d="M17.2 17.2l2.4 2.4" stroke-width="2" />',
  music:
    '<path d="M15.8 3v10.2a4 4 0 1 1-2.4-3.66V6.2L19.5 4.8v2.7L15.8 8.3V3Z" /><circle cx="10.4" cy="17.2" r="3.4" />',
  video:
    '<path fill-rule="evenodd" d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5Zm5.5 3.6v6.8l6-3.4-6-3.4Z" />',
  weather:
    '<path d="M17.6 19.2H8.2a5.2 5.2 0 0 1-.8-10.33A6.5 6.5 0 0 1 19.6 10.6a4.4 4.4 0 0 1-2 8.6Z" />',
  clock:
    '<path fill-rule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Zm-1.2 4.6h2.4v4.7l3.6 2.1-1.2 2.05-4.8-2.85V6.8Z" />',
  calendar:
    '<path fill-rule="evenodd" d="M4.5 4h15A2.5 2.5 0 0 1 22 6.5v13a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 19.5v-13A2.5 2.5 0 0 1 4.5 4Zm0 4.5v11h15v-11h-15Z" /><circle cx="7.6" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="16.4" cy="12" r="1.4" /><circle cx="7.6" cy="16.2" r="1.4" /><circle cx="12" cy="16.2" r="1.4" /><circle cx="16.4" cy="16.2" r="1.4" />',
  calculator:
    '<path fill-rule="evenodd" d="M6 2h12a2.5 2.5 0 0 1 2.5 2.5v15A2.5 2.5 0 0 1 18 22H6a2.5 2.5 0 0 1-2.5-2.5v-15A2.5 2.5 0 0 1 6 2Zm1 3v4h10V5H7Zm1.5 6.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM8.5 16a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm2.2 0h2.6v3.2h-2.6V16Z" />',
  notes:
    '<path fill-rule="evenodd" d="M6 2.5h9l4 4V19a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 19V5A2.5 2.5 0 0 1 6 2.5Zm1.5 8v2h9v-2h-9Zm0 4.2v2h6.2v-2H7.5Z" />',
  themes:
    '<path d="M5 3h14a1.5 1.5 0 0 1 1.5 1.5v7.5a2 2 0 0 1-2 2h-4.7v4.6a2.4 2.4 0 0 1-4.8 0V14H5.5a2 2 0 0 1-2-2V4.5A1.5 1.5 0 0 1 5 3Z" />',
  files:
    '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4.4l2.1 2.4h6.5A2.5 2.5 0 0 1 21 8.9v8.6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11Z" />',
  optimizer:
    '<path fill-rule="evenodd" d="M12 2.4l8 3.2v6.6c0 5.3-3.4 9.1-8 10.4-4.6-1.3-8-5.1-8-10.4V5.6l8-3.2Zm-1.2 12.2l5.4-5.4-1.5-1.5-3.9 3.9-1.9-1.9-1.5 1.5 3.4 3.4Z" />',
  contacts:
    '<circle cx="12" cy="7.8" r="4.2" /><path d="M4.2 20c0-4.1 3.5-6.6 7.8-6.6s7.8 2.5 7.8 6.6a1.5 1.5 0 0 1-1.5 1.5H5.7A1.5 1.5 0 0 1 4.2 20Z" />',
  recorder:
    '<rect x="8.5" y="2.5" width="7" height="12" rx="3.5" /><path d="M6 11a1.2 1.2 0 0 1 1.2 1.2 4.8 4.8 0 0 0 9.6 0 1.2 1.2 0 0 1 2.4 0A7.2 7.2 0 0 1 13.2 19.3V22h-2.4v-2.7A7.2 7.2 0 0 1 4.8 12.2 1.2 1.2 0 0 1 6 11Z" />',
};

interface GlyphSvgProps {
  glyph: HuaweiAppIconDef['glyph'];
  color: string;
  sizePercent?: number;
  strokeWidth?: number;
  solid?: boolean;
}

export const AppGlyph: React.FC<GlyphSvgProps> = ({
  glyph,
  color,
  sizePercent = 52,
  strokeWidth = 1.85,
  solid = false,
}) => {
  const pct = `${solid ? Math.min(82, sizePercent + 12) : sizePercent}%`;
  const inner = { width: pct, height: pct };

  if (solid) {
    return (
      <svg viewBox="0 0 24 24" fill={color} style={inner}>
        {glyph === 'phone' && (
          <path d="M6.6 2.5h3.2a1.8 1.8 0 0 1 1.75 1.38l.72 2.9a1.8 1.8 0 0 1-.52 1.73l-1.9 1.85a13.5 13.5 0 0 0 3.79 3.79l1.85-1.9a1.8 1.8 0 0 1 1.73-.52l2.9.72a1.8 1.8 0 0 1 1.38 1.75v3.2A2.2 2.2 0 0 1 19.3 20C10.5 20 4 13.5 4 4.7A2.2 2.2 0 0 1 6.6 2.5Z" />
        )}
        {glyph === 'messages' && (
          <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2h11A2.5 2.5 0 0 1 20 4.5v8.8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.6c-.65.5-1.5.04-1.5-.78V4.5Z" />
        )}
        {glyph === 'camera' && (
          <>
            <path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z" />
            <circle cx="12" cy="12" r="2.8" />
          </>
        )}
        {glyph === 'gallery' && (
          <path fillRule="evenodd" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3Zm2.8 5.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2ZM4.8 18.4l5-6.2 3.2 3.5 2.4-2.8 3.8 5.5H4.8Z" />
        )}
        {glyph === 'settings' && (
          <path fillRule="evenodd" d="M10.4 2.2h3.2l.65 2.45a7.5 7.5 0 0 1 1.75.73l2.22-1.25 2.26 2.26-1.25 2.22c.3.55.55 1.14.73 1.75l2.45.65v3.2l-2.45.65a7.5 7.5 0 0 1-.73 1.75l1.25 2.22-2.26 2.26-2.22-1.25c-.55.3-1.14.55-1.75.73l-.65 2.45h-3.2l-.65-2.45a7.5 7.5 0 0 1-1.75-.73l-2.22 1.25-2.26-2.26 1.25-2.22a7.5 7.5 0 0 1-.73-1.75l-2.45-.65v-3.2l2.45-.65c.18-.61.43-1.2.73-1.75L3.92 6.39l2.26-2.26 2.22 1.25c.55-.3 1.14-.55 1.75-.73L10.4 2.2ZM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z" />
        )}
        {glyph === 'browser' && (
          <>
            <path fillRule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Z" />
            <path d="M17.2 17.2l2.4 2.4" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {glyph === 'music' && (
          <>
            <path d="M15.8 3v10.2a4 4 0 1 1-2.4-3.66V6.2L19.5 4.8v2.7L15.8 8.3V3Z" />
            <circle cx="10.4" cy="17.2" r="3.4" />
          </>
        )}
        {glyph === 'video' && (
          <path fillRule="evenodd" d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5Zm5.5 3.6v6.8l6-3.4-6-3.4Z" />
        )}
        {glyph === 'weather' && (
          <path d="M17.6 19.2H8.2a5.2 5.2 0 0 1-.8-10.33A6.5 6.5 0 0 1 19.6 10.6a4.4 4.4 0 0 1-2 8.6Z" />
        )}
        {glyph === 'clock' && (
          <path fillRule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Zm-1.2 4.6h2.4v4.7l3.6 2.1-1.2 2.05-4.8-2.85V6.8Z" />
        )}
        {glyph === 'calendar' && (
          <>
            <path fillRule="evenodd" d="M4.5 4h15A2.5 2.5 0 0 1 22 6.5v13a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 19.5v-13A2.5 2.5 0 0 1 4.5 4Zm0 4.5v11h15v-11h-15Z" />
            <circle cx="7.6" cy="12" r="1.4" />
            <circle cx="12" cy="12" r="1.4" />
            <circle cx="16.4" cy="12" r="1.4" />
            <circle cx="7.6" cy="16.2" r="1.4" />
            <circle cx="12" cy="16.2" r="1.4" />
            <circle cx="16.4" cy="16.2" r="1.4" />
          </>
        )}
        {glyph === 'calculator' && (
          <path fillRule="evenodd" d="M6 2h12a2.5 2.5 0 0 1 2.5 2.5v15A2.5 2.5 0 0 1 18 22H6a2.5 2.5 0 0 1-2.5-2.5v-15A2.5 2.5 0 0 1 6 2Zm1 3v4h10V5H7Zm1.5 6.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM8.5 16a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm3.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm2.2 0h2.6v3.2h-2.6V16Z" />
        )}
        {glyph === 'notes' && (
          <path fillRule="evenodd" d="M6 2.5h9l4 4V19a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 19V5A2.5 2.5 0 0 1 6 2.5Zm1.5 8v2h9v-2h-9Zm0 4.2v2h6.2v-2H7.5Z" />
        )}
        {glyph === 'themes' && (
          <path d="M5 3h14a1.5 1.5 0 0 1 1.5 1.5v7.5a2 2 0 0 1-2 2h-4.7v4.6a2.4 2.4 0 0 1-4.8 0V14H5.5a2 2 0 0 1-2-2V4.5A1.5 1.5 0 0 1 5 3Z" />
        )}
        {glyph === 'files' && (
          <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4.4l2.1 2.4h6.5A2.5 2.5 0 0 1 21 8.9v8.6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11Z" />
        )}
        {glyph === 'optimizer' && (
          <path fillRule="evenodd" d="M12 2.4l8 3.2v6.6c0 5.3-3.4 9.1-8 10.4-4.6-1.3-8-5.1-8-10.4V5.6l8-3.2Zm-1.2 12.2l5.4-5.4-1.5-1.5-3.9 3.9-1.9-1.9-1.5 1.5 3.4 3.4Z" />
        )}
        {glyph === 'contacts' && (
          <>
            <circle cx="12" cy="7.8" r="4.2" />
            <path d="M4.2 20c0-4.1 3.5-6.6 7.8-6.6s7.8 2.5 7.8 6.6a1.5 1.5 0 0 1-1.5 1.5H5.7A1.5 1.5 0 0 1 4.2 20Z" />
          </>
        )}
        {glyph === 'recorder' && (
          <>
            <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
            <path d="M6 11a1.2 1.2 0 0 1 1.2 1.2 4.8 4.8 0 0 0 9.6 0 1.2 1.2 0 0 1 2.4 0A7.2 7.2 0 0 1 13.2 19.3V22h-2.4v-2.7A7.2 7.2 0 0 1 4.8 12.2 1.2 1.2 0 0 1 6 11Z" />
          </>
        )}
      </svg>
    );
  }

  switch (glyph) {
    case 'phone':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    case 'messages':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <line x1="8" y1="9" x2="16" y2="9" />
          <line x1="8" y1="13" x2="13" y2="13" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3.2" />
        </svg>
      );
    case 'gallery':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'browser':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case 'video':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <polygon points="10 9 16 12 10 15 10 9" />
        </svg>
      );
    case 'weather':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'calculator':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <rect x="4" y="2" width="16" height="20" rx="2.5" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="11" x2="8.01" y2="11" />
          <line x1="12" y1="11" x2="12.01" y2="11" />
          <line x1="16" y1="11" x2="16.01" y2="11" />
          <line x1="8" y1="15" x2="8.01" y2="15" />
          <line x1="12" y1="15" x2="12.01" y2="15" />
          <line x1="16" y1="15" x2="16" y2="18" />
          <line x1="8" y1="18" x2="12" y2="18" />
        </svg>
      );
    case 'notes':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'themes':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M12 22a10 10 0 1 1 10-10 4 4 0 0 1-4 4h-2a2 2 0 0 0-2 2 2 2 0 0 1-2 2Z" />
          <circle cx="7.5" cy="11.5" r="1" />
          <circle cx="10.5" cy="7.5" r="1" />
          <circle cx="15.5" cy="8.5" r="1" />
        </svg>
      );
    case 'files':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
        </svg>
      );
    case 'optimizer':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'contacts':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'recorder':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={inner}>
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      );
  }
};
