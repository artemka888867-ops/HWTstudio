import React, { useMemo } from 'react';

interface SnowfallProps {
  count?: number;
  subtle?: boolean;
}

export const Snowfall: React.FC<SnowfallProps> = ({ count = 26, subtle = false }) => {
  const flakes = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      // Deterministic pseudo-random distribution so flakes never jump on re-render
      const s1 = Math.sin(idx * 12.9898) * 43758.5453;
      const s2 = Math.sin(idx * 78.233) * 24634.6345;
      const s3 = Math.sin(idx * 39.425) * 18432.1234;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      return {
        id: idx,
        left: `${(r1 * 100).toFixed(2)}%`,
        size: subtle ? 1.8 + r2 * 2.2 : 2.2 + r2 * 3.8,
        duration: `${11 + r3 * 14}s`,
        delay: `${-(r1 * 20)}s`,
        opacity: subtle ? 0.16 + r3 * 0.22 : 0.28 + r3 * 0.45,
        drift: `${(r2 - 0.5) * 60}px`,
      };
    });
  }, [count, subtle]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-[5]"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="hwt-snowflake"
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              animationDuration: f.duration,
              animationDelay: f.delay,
              '--flake-opacity': f.opacity,
              '--flake-drift': f.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
