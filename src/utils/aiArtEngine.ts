export type LandscapeType =
  | 'none'
  | 'mountains'
  | 'pines'
  | 'city'
  | 'waves'
  | 'dunes'
  | 'crystals'
  | 'street';

export type ParticleType = 'none' | 'snow' | 'stars' | 'sparkles' | 'rain';

export interface WallpaperArtRecipe {
  title: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accentGlow: string;
  accentGlow2: string;
  auroraEnabled: boolean;
  auroraColor: string;
  celestial: 'none' | 'moon' | 'crescent' | 'sun';
  celestialX: number; // 15..85 (%)
  celestialY: number; // 12..48 (%)
  celestialColor: string;
  landscape: LandscapeType;
  horizonColor: string;
  horizonMidColor: string;
  bokehCount: number; // 0..28
  bokehColor: string;
  particles: ParticleType;
  particleDensity: number; // 0..100
  vignette: boolean;
  branches?: boolean; // Bare winter tree branches framing the top edges
  grain?: number; // 0..50 subtle film grain texture
  desaturate?: number; // 0..100 monochrome mood filter
  fireworks?: boolean; // Festive glowing starburst fireworks in night sky
  stringLights?: boolean; // Warm draped fairy light garlands at top corners
  christmasTree?: boolean; // Glowing festive spruce tree with ornaments & star topper
}

function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hexAlpha(hex: string, alpha: number): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export function renderArtRecipeToDataUrl(
  recipe: WallpaperArtRecipe,
  width = 1080,
  height = 2400,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const seedNum = recipe.title.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 1337);
  const rand = seeded(seedNum);

  // 1. Multi-stop sky gradient
  const sky = ctx.createLinearGradient(0, 0, width * 0.2, height);
  sky.addColorStop(0, recipe.skyTop);
  sky.addColorStop(0.52, recipe.skyMid);
  sky.addColorStop(1, recipe.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // 2. Ambient radial glow orbs
  const orb1 = ctx.createRadialGradient(
    width * (0.25 + rand() * 0.5),
    height * (0.22 + rand() * 0.3),
    width * 0.02,
    width * 0.5,
    height * 0.34,
    width * 0.95,
  );
  orb1.addColorStop(0, hexAlpha(recipe.accentGlow, 0.42));
  orb1.addColorStop(0.55, hexAlpha(recipe.accentGlow, 0.08));
  orb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(
    width * 0.82,
    height * 0.72,
    width * 0.02,
    width * 0.78,
    height * 0.72,
    width * 0.85,
  );
  orb2.addColorStop(0, hexAlpha(recipe.accentGlow2, 0.36));
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // 3. Stars behind aurora
  if (recipe.particles === 'stars' || recipe.auroraEnabled) {
    const starCount = Math.round(90 + (recipe.particleDensity / 100) * 140);
    for (let i = 0; i < starCount; i++) {
      const x = rand() * width;
      const y = rand() * height * 0.72;
      const r = 0.8 + rand() * 2.4;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Layered Aurora ribbons
  if (recipe.auroraEnabled) {
    ctx.save();
    for (let band = 0; band < 3; band++) {
      const baseY = height * (0.2 + band * 0.11);
      const grad = ctx.createLinearGradient(0, baseY - 220, 0, baseY + 260);
      const col = band === 1 ? recipe.accentGlow2 : recipe.auroraColor;
      grad.addColorStop(0, hexAlpha(col, 0));
      grad.addColorStop(0.5, hexAlpha(col, 0.28 - band * 0.05));
      grad.addColorStop(1, hexAlpha(col, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-40, baseY + 120);
      for (let x = -40; x <= width + 40; x += 48) {
        const wave =
          Math.sin(x * 0.0045 + band * 1.9 + rand() * 0.02) * 110 +
          Math.cos(x * 0.009 - band * 0.8) * 48;
        ctx.lineTo(x, baseY + wave - 170);
      }
      for (let x = width + 40; x >= -40; x -= 48) {
        const wave =
          Math.sin(x * 0.0045 + band * 1.9) * 110 +
          Math.cos(x * 0.009 - band * 0.8) * 48;
        ctx.lineTo(x, baseY + wave + 210);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Celestial body (moon / crescent / sun)
  if (recipe.celestial !== 'none') {
    const cx = (recipe.celestialX / 100) * width;
    const cy = (recipe.celestialY / 100) * height;
    const r = recipe.celestial === 'sun' ? width * 0.17 : width * 0.115;

    const halo = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 3.8);
    halo.addColorStop(0, hexAlpha(recipe.celestialColor, 0.42));
    halo.addColorStop(0.45, hexAlpha(recipe.celestialColor, 0.12));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = recipe.celestialColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    if (recipe.celestial === 'crescent') {
      ctx.fillStyle = recipe.skyTop;
      ctx.beginPath();
      ctx.arc(cx + r * 0.36, cy - r * 0.14, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Layered Landscape silhouettes
  const baseHorizon = height * 0.72;
  if (recipe.landscape === 'mountains') {
    for (let layer = 0; layer < 3; layer++) {
      const yBase = baseHorizon - 140 + layer * 135;
      ctx.fillStyle =
        layer === 0
          ? hexAlpha(recipe.horizonMidColor, 0.55)
          : layer === 1
            ? hexAlpha(recipe.horizonMidColor, 0.82)
            : recipe.horizonColor;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, yBase);
      const peaks = 6 + layer * 2;
      for (let i = 1; i <= peaks; i++) {
        const px = (i / peaks) * width;
        const py = yBase - (rand() * 190 - 40);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }
  } else if (recipe.landscape === 'pines') {
    // Distant ridge
    ctx.fillStyle = hexAlpha(recipe.horizonMidColor, 0.65);
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, baseHorizon + 40);
    ctx.quadraticCurveTo(width * 0.35, baseHorizon - 120, width * 0.68, baseHorizon + 10);
    ctx.quadraticCurveTo(width * 0.88, baseHorizon + 70, width, baseHorizon - 40);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Foreground snowy ground curve
    ctx.fillStyle = recipe.horizonColor;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.84);
    ctx.quadraticCurveTo(width * 0.5, height * 0.78, width, height * 0.86);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Crisp pine silhouettes along edges and ridge
    const treeCount = 24;
    for (let i = 0; i < treeCount; i++) {
      const tx = (i / (treeCount - 1)) * width + (rand() - 0.5) * 32;
      const edgeWeight = Math.abs(tx / width - 0.5) * 2; // taller on sides, open middle
      const th = (180 + rand() * 210) * (0.65 + edgeWeight * 0.7);
      const tw = th * 0.42;
      const ty = height * 0.87 + (rand() - 0.5) * 90;
      ctx.fillStyle = edgeWeight > 0.4 ? recipe.horizonColor : hexAlpha(recipe.horizonMidColor, 0.9);
      for (let tier = 0; tier < 4; tier++) {
        const tierY = ty - tier * (th * 0.22);
        const tierW = tw * (1 - tier * 0.2);
        const tierH = th * 0.38;
        ctx.beginPath();
        ctx.moveTo(tx, tierY - tierH);
        ctx.lineTo(tx - tierW * 0.5, tierY);
        ctx.lineTo(tx + tierW * 0.5, tierY);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (recipe.landscape === 'city') {
    const drawSkyline = (yBase: number, col: string, litAlpha: number) => {
      let x = 0;
      while (x < width) {
        const bw = 64 + rand() * 110;
        const bh = 160 + rand() * 440;
        ctx.fillStyle = col;
        ctx.fillRect(x, yBase - bh, bw - 6, height - (yBase - bh));
        // Tiny warm windows
        ctx.fillStyle = hexAlpha(recipe.bokehColor, litAlpha);
        for (let wy = yBase - bh + 22; wy < height - 180; wy += 28) {
          for (let wx = x + 12; wx < x + bw - 20; wx += 20) {
            if (rand() > 0.58) {
              ctx.fillRect(wx, wy, 7, 11);
            }
          }
        }
        x += bw;
      }
    };
    drawSkyline(height * 0.84, hexAlpha(recipe.horizonMidColor, 0.72), 0.28);
    drawSkyline(height * 0.92, recipe.horizonColor, 0.62);
  } else if (recipe.landscape === 'waves' || recipe.landscape === 'dunes') {
    for (let layer = 0; layer < 4; layer++) {
      const y = height * (0.56 + layer * 0.11);
      const grad = ctx.createLinearGradient(0, y - 60, 0, height);
      grad.addColorStop(
        0,
        hexAlpha(layer % 2 === 0 ? recipe.horizonMidColor : recipe.accentGlow, 0.55 + layer * 0.1),
      );
      grad.addColorStop(1, recipe.horizonColor);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 40) {
        const amp = recipe.landscape === 'dunes' ? 88 : 52;
        const freq = recipe.landscape === 'dunes' ? 0.0038 : 0.0072;
        const wy = y + Math.sin(x * freq + layer * 1.6) * amp + Math.cos(x * freq * 1.8) * 20;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }
  } else if (recipe.landscape === 'crystals') {
    for (let i = 0; i < 14; i++) {
      const cx = rand() * width;
      const cy = height * (0.35 + rand() * 0.55);
      const cw = 90 + rand() * 210;
      const ch = 220 + rand() * 440;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rand() - 0.5) * 0.7);
      const g = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
      g.addColorStop(0, hexAlpha(i % 2 === 0 ? recipe.accentGlow : recipe.accentGlow2, 0.34));
      g.addColorStop(1, hexAlpha(recipe.horizonColor, 0.08));
      ctx.fillStyle = g;
      ctx.strokeStyle = hexAlpha('#FFFFFF', 0.22);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -ch / 2);
      ctx.lineTo(cw / 2, 0);
      ctx.lineTo(0, ch / 2);
      ctx.lineTo(-cw / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (recipe.landscape === 'street') {
    // Atmospheric foggy snowy winter alley receding toward center
    const vanishX = width * 0.5;
    const vanishY = height * 0.56;

    // Ground road / snow reflection
    const roadGrad = ctx.createLinearGradient(0, vanishY, 0, height);
    roadGrad.addColorStop(0, hexAlpha(recipe.horizonMidColor, 0.45));
    roadGrad.addColorStop(1, recipe.horizonColor);
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(vanishX - 120, vanishY);
    ctx.lineTo(vanishX + 120, vanishY);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Soft distant street buildings left & right
    const drawSideBlocks = (side: -1 | 1) => {
      for (let i = 0; i < 4; i++) {
        const depth = i / 4;
        const bx =
          side === -1
            ? width * (0.0 + depth * 0.28)
            : width * (0.72 - depth * 0.04 + (3 - i) * 0.05);
        const bw = width * (0.28 - depth * 0.05);
        const topY = height * (0.14 + depth * 0.26);
        ctx.fillStyle = hexAlpha(recipe.horizonColor, 0.48 + (1 - depth) * 0.32);
        ctx.fillRect(bx, topY, bw, height - topY);
        // Subtle lit apartment windows
        ctx.fillStyle = hexAlpha(recipe.bokehColor, 0.28 - depth * 0.04);
        for (let wy = topY + 60; wy < height * 0.78; wy += 68) {
          for (let wx = bx + 24; wx < bx + bw - 30; wx += 42) {
            if (rand() > 0.62) {
              ctx.fillRect(wx, wy, 14, 22);
            }
          }
        }
      }
    };
    drawSideBlocks(-1);
    drawSideBlocks(1);

    // Distant streetlamp poles & warm soft halos receding down the lane
    const lamps = [
      { x: width * 0.26, y: height * 0.52, r: 115 },
      { x: width * 0.38, y: height * 0.55, r: 75 },
      { x: width * 0.64, y: height * 0.54, r: 95 },
      { x: width * 0.56, y: height * 0.57, r: 58 },
    ];
    for (const lamp of lamps) {
      ctx.fillStyle = hexAlpha(recipe.horizonColor, 0.7);
      ctx.fillRect(lamp.x - 4, lamp.y, 8, height * 0.42);
      const glow = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, lamp.r * 1.9);
      glow.addColorStop(0, hexAlpha(recipe.bokehColor, 0.62));
      glow.addColorStop(0.35, hexAlpha(recipe.bokehColor, 0.2));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, lamp.r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexAlpha('#FFFFFF', 0.85);
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft rolling fog bank near horizon
    const mist = ctx.createLinearGradient(0, height * 0.38, 0, height * 0.78);
    mist.addColorStop(0, 'rgba(200,205,212,0)');
    mist.addColorStop(0.5, hexAlpha(recipe.skyMid, 0.36));
    mist.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.38, width, height * 0.4);
  }

  // 6b. Bare winter branches framing top corners (authentic monochrome street feel)
  if (recipe.branches) {
    const drawBranch = (
      x: number,
      y: number,
      angle: number,
      length: number,
      thickness: number,
      depth: number,
    ) => {
      if (depth <= 0 || length < 16) return;
      const nx = x + Math.cos(angle) * length;
      const ny = y + Math.sin(angle) * length;
      ctx.strokeStyle = hexAlpha(recipe.horizonColor, 0.55 + depth * 0.08);
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      const spread = 0.35 + rand() * 0.32;
      drawBranch(nx, ny, angle - spread, length * (0.68 + rand() * 0.12), thickness * 0.68, depth - 1);
      drawBranch(nx, ny, angle + spread * 0.9, length * (0.66 + rand() * 0.14), thickness * 0.68, depth - 1);
      if (depth >= 3 && rand() > 0.35) {
        drawBranch(
          (x + nx) * 0.5,
          (y + ny) * 0.5,
          angle + (rand() - 0.5) * 0.85,
          length * 0.55,
          thickness * 0.55,
          depth - 2,
        );
      }
    };
    drawBranch(-30, height * 0.11, 0.28, 220, 14, 5);
    drawBranch(width + 30, height * 0.08, Math.PI - 0.32, 235, 13, 5);
    drawBranch(width * 0.18, -20, 1.32, 175, 10, 4);
    drawBranch(width * 0.82, -16, 1.85, 165, 9, 4);
  }

  // 6c. Festive starburst fireworks in the upper sky
  if (recipe.fireworks) {
    const bursts = [
      { x: width * 0.24, y: height * 0.22, r: 165, col: recipe.bokehColor },
      { x: width * 0.78, y: height * 0.17, r: 195, col: recipe.accentGlow },
      { x: width * 0.54, y: height * 0.31, r: 135, col: recipe.accentGlow2 },
    ];
    for (const b of bursts) {
      const burstGlow = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r * 1.15);
      burstGlow.addColorStop(0, hexAlpha('#FFFFFF', 0.45));
      burstGlow.addColorStop(0.28, hexAlpha(b.col, 0.34));
      burstGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = burstGlow;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      const rays = 26;
      for (let rIdx = 0; rIdx < rays; rIdx++) {
        const ang = (rIdx / rays) * Math.PI * 2 + (rand() - 0.5) * 0.16;
        const len = b.r * (0.48 + rand() * 0.58);
        const midX = b.x + Math.cos(ang) * len * 0.55;
        const midY = b.y + Math.sin(ang) * len * 0.55;
        const endX = b.x + Math.cos(ang) * len;
        const endY = b.y + Math.sin(ang) * len + len * 0.16; // soft gravity droop
        ctx.strokeStyle = hexAlpha(rIdx % 3 === 0 ? '#FFFFFF' : b.col, 0.72 - rand() * 0.28);
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x + Math.cos(ang) * 10, b.y + Math.sin(ang) * 10);
        ctx.quadraticCurveTo(midX, midY, endX, endY);
        ctx.stroke();

        ctx.fillStyle = hexAlpha('#FFFFFF', 0.85);
        ctx.beginPath();
        ctx.arc(endX, endY, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 6d. Glowing festive Christmas tree centerpiece
  if (recipe.christmasTree) {
    const tx = width * 0.5;
    const baseY = height * 0.87;
    const treeH = height * 0.42;
    const tiers = 7;

    // Warm golden ambient aura behind tree
    const treeAura = ctx.createRadialGradient(tx, baseY - treeH * 0.48, 30, tx, baseY - treeH * 0.48, treeH * 0.78);
    treeAura.addColorStop(0, hexAlpha(recipe.bokehColor, 0.34));
    treeAura.addColorStop(0.55, hexAlpha(recipe.accentGlow, 0.14));
    treeAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = treeAura;
    ctx.beginPath();
    ctx.arc(tx, baseY - treeH * 0.48, treeH * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = hexAlpha('#2B1D14', 0.95);
    ctx.fillRect(tx - 24, baseY - 24, 48, 72);

    // Layered deep pine boughs
    for (let t = 0; t < tiers; t++) {
      const progress = t / (tiers - 1);
      const tipY = baseY - treeH + progress * (treeH * 0.68);
      const tierH = 175 + progress * 110;
      const tierW = 140 + progress * 340;
      ctx.fillStyle = t % 2 === 0 ? hexAlpha('#0B2A20', 0.96) : hexAlpha('#0F3629', 0.96);
      ctx.beginPath();
      ctx.moveTo(tx, tipY);
      ctx.quadraticCurveTo(tx + tierW * 0.25, tipY + tierH * 0.55, tx + tierW * 0.52, tipY + tierH);
      ctx.quadraticCurveTo(tx, tipY + tierH * 0.86, tx - tierW * 0.52, tipY + tierH);
      ctx.quadraticCurveTo(tx - tierW * 0.25, tipY + tierH * 0.55, tx, tipY);
      ctx.closePath();
      ctx.fill();

      // Draped fairy light garlands & ornaments along each tier
      const bulbs = 5 + t * 2;
      for (let bi = 0; bi < bulbs; bi++) {
        const u = bulbs === 1 ? 0.5 : bi / (bulbs - 1);
        const bx = tx + (u - 0.5) * (tierW * 0.84);
        const sag = Math.sin(u * Math.PI) * 28;
        const by = tipY + tierH * 0.76 + sag;
        const isOrnament = bi % 3 === 1;
        const bulbCol = isOrnament
          ? (bi % 2 === 0 ? recipe.accentGlow : '#D62839')
          : recipe.bokehColor;
        const g = ctx.createRadialGradient(bx, by, 2, bx, by, isOrnament ? 24 : 18);
        g.addColorStop(0, hexAlpha('#FFFFFF', 0.95));
        g.addColorStop(0.32, hexAlpha(bulbCol, 0.85));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, isOrnament ? 24 : 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isOrnament ? bulbCol : '#FFF6D8';
        ctx.beginPath();
        ctx.arc(bx, by, isOrnament ? 9 : 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Radiant star topper
    const starY = baseY - treeH - 8;
    const starHalo = ctx.createRadialGradient(tx, starY, 4, tx, starY, 108);
    starHalo.addColorStop(0, hexAlpha('#FFF9E2', 0.9));
    starHalo.addColorStop(0.35, hexAlpha(recipe.bokehColor, 0.45));
    starHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = starHalo;
    ctx.beginPath();
    ctx.arc(tx, starY, 108, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE89E';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = -Math.PI / 2 + (p * Math.PI) / 5;
      const rad = p % 2 === 0 ? 44 : 18;
      const sx = tx + Math.cos(ang) * rad;
      const sy = starY + Math.sin(ang) * rad;
      if (p === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 6e. Warm catenary fairy string lights framing top corners
  if (recipe.stringLights) {
    const strands = [
      { x0: -20, y0: height * 0.03, cx: width * 0.28, cy: height * 0.14, x1: width * 0.56, y1: -10, count: 9 },
      { x0: width * 0.44, y0: -10, cx: width * 0.72, cy: height * 0.13, x1: width + 20, y1: height * 0.04, count: 9 },
    ];
    for (const s of strands) {
      ctx.strokeStyle = hexAlpha('#E5B567', 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1);
      ctx.stroke();

      for (let i = 1; i <= s.count; i++) {
        const t = i / (s.count + 1);
        const mt = 1 - t;
        const lx = mt * mt * s.x0 + 2 * mt * t * s.cx + t * t * s.x1;
        const ly = mt * mt * s.y0 + 2 * mt * t * s.cy + t * t * s.y1;
        const col = i % 4 === 0 ? '#D62839' : recipe.bokehColor;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
        lg.addColorStop(0, hexAlpha('#FFF9E8', 0.95));
        lg.addColorStop(0.28, hexAlpha(col, 0.55));
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF7DC';
        ctx.beginPath();
        ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 7. Warm festive bokeh circles
  if (recipe.bokehCount > 0) {
    const count = Math.min(36, Math.max(0, Math.round(recipe.bokehCount)));
    for (let i = 0; i < count; i++) {
      const bx = rand() * width;
      const by = height * (0.18 + rand() * 0.74);
      const br = 24 + rand() * 92;
      const bg = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      bg.addColorStop(0, hexAlpha(recipe.bokehColor, 0.22 + rand() * 0.2));
      bg.addColorStop(0.75, hexAlpha(recipe.bokehColor, 0.08));
      bg.addColorStop(1, hexAlpha(recipe.bokehColor, 0));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. Foreground particles (snow / sparkles / rain)
  const pCount = Math.round((recipe.particleDensity / 100) * 150);
  if (recipe.particles === 'snow') {
    for (let i = 0; i < pCount; i++) {
      const px = rand() * width;
      const py = rand() * height;
      const pr = 2 + rand() * 7.5;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, `rgba(255,255,255,${0.55 + rand() * 0.4})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (recipe.particles === 'sparkles') {
    for (let i = 0; i < Math.round(pCount * 0.45); i++) {
      const px = rand() * width;
      const py = rand() * height * 0.88;
      const sr = 6 + rand() * 16;
      ctx.strokeStyle = hexAlpha(recipe.bokehColor, 0.55 + rand() * 0.4);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - sr, py);
      ctx.lineTo(px + sr, py);
      ctx.moveTo(px, py - sr);
      ctx.lineTo(px, py + sr);
      ctx.stroke();
    }
  } else if (recipe.particles === 'rain') {
    ctx.strokeStyle = 'rgba(220,235,255,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < pCount; i++) {
      const px = rand() * width;
      const py = rand() * height;
      const len = 36 + rand() * 56;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 10, py + len);
      ctx.stroke();
    }
  }

  // 9. Optional vignette for rich depth
  if (recipe.vignette) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.25,
      width * 0.5,
      height * 0.5,
      height * 0.65,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // 10. Optional monochrome desaturation + subtle film grain for moody photographic look
  const desat = Math.min(100, Math.max(0, recipe.desaturate ?? 0));
  if (desat > 0) {
    const tmp = document.createElement('canvas');
    tmp.width = width;
    tmp.height = height;
    const tctx = tmp.getContext('2d');
    if (tctx) {
      tctx.filter = `grayscale(${desat}%) contrast(106%)`;
      tctx.drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(tmp, 0, 0);
    }
  }

  const grainAmount = Math.min(50, Math.max(0, recipe.grain ?? 0));
  if (grainAmount > 0) {
    const specks = Math.round(grainAmount * 900);
    for (let i = 0; i < specks; i++) {
      const gx = rand() * width;
      const gy = rand() * height;
      const light = rand() > 0.5;
      ctx.fillStyle = light
        ? `rgba(255,255,255,${0.03 + rand() * 0.045})`
        : `rgba(0,0,0,${0.04 + rand() * 0.055})`;
      ctx.fillRect(gx, gy, 2.2, 2.2);
    }
  }

  return canvas.toDataURL('image/jpeg', 0.9);
}
