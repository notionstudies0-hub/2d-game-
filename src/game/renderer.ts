import {
  GameState,
  LevelConfig,
  Player,
  Barge,
  CapstanStation,
  SentryEnemy,
  CamouflagePredator,
  Particle,
  CameraState,
  Footprint,
  Vector2D,
  KeyBindings,
  LevelTheme,
  CosmeticItem,
} from './types';
import { PIGMENT_MODES, GAME_CONSTANTS, DEFAULT_KEY_BINDINGS, formatKeyCode } from './config';
import { getPointOnPath } from './physics';
import { getCosmeticById } from './journal';

const INK_DARK = '#241A12';
const INK_MID = '#4A3828';
const INK_FAINT = 'rgba(54, 38, 24, 0.24)';
const PAPER_BASE = '#EAE0C8';

interface ThemePalette {
  groundA: string;
  groundB: string;
  groundC: string;
  bankOuter: string;
  shoal: string;
  waterTop: string;
  waterMid: string;
  waterBot: string;
  rock: string;
}

const THEME_PALETTES: Record<LevelTheme, ThemePalette> = {
  jungle: {
    groundA: '#D7CEB2',
    groundB: '#C8C5A2',
    groundC: '#B8BD99',
    bankOuter: '#6C6447',
    shoal: '#B8A67D',
    waterTop: '#2F686B',
    waterMid: '#3E7E7C',
    waterBot: '#26585C',
    rock: '#8F8773',
  },
  fen: {
    groundA: '#D9D3B8',
    groundB: '#C5C7A4',
    groundC: '#B3B995',
    bankOuter: '#676447',
    shoal: '#BFB088',
    waterTop: '#326966',
    waterMid: '#437C75',
    waterBot: '#295754',
    rock: '#8D8974',
  },
  reedglass: {
    groundA: '#D2D3BE',
    groundB: '#BFC9B1',
    groundC: '#ACBFA7',
    bankOuter: '#5D664D',
    shoal: '#B5B490',
    waterTop: '#2B686F',
    waterMid: '#3B7F84',
    waterBot: '#23555C',
    rock: '#878E82',
  },
  silt: {
    groundA: '#DFD2B4',
    groundB: '#D2C29E',
    groundC: '#C2B38E',
    bankOuter: '#78684A',
    shoal: '#CCB98E',
    waterTop: '#3A6B69',
    waterMid: '#4B7D78',
    waterBot: '#2E5957',
    rock: '#9C9178',
  },
  limestone: {
    groundA: '#D8D7CA',
    groundB: '#C7CAB9',
    groundC: '#B7BDA9',
    bankOuter: '#6B6D5B',
    shoal: '#C4C0AA',
    waterTop: '#31656E',
    waterMid: '#437B82',
    waterBot: '#27535B',
    rock: '#A5A396',
  },
  chalk: {
    groundA: '#E1DFD0',
    groundB: '#CFD3C0',
    groundC: '#BFC6B1',
    bankOuter: '#6A6E5A',
    shoal: '#CECAB5',
    waterTop: '#2E626B',
    waterMid: '#3F787E',
    waterBot: '#255057',
    rock: '#B2B0A2',
  },
  floodgate: {
    groundA: '#CFCBB8',
    groundB: '#BEBEAA',
    groundC: '#ABB29F',
    bankOuter: '#5B5947',
    shoal: '#AEA488',
    waterTop: '#285862',
    waterMid: '#356D75',
    waterBot: '#1F4750',
    rock: '#7E7F74',
  },
};

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private waterTime: number = 0;
  private cachedLevelId: number | null = null;
  private cachedBackdrop: HTMLCanvasElement | null = null;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  /**
   * Builds and caches the static hand-illustrated field-journal terrain, irregular riverbanks,
   * foliage clusters, wooden walkways, and landmarks per level so 60fps rendering stays fast.
   */
  private ensureLevelBackdrop(level: LevelConfig) {
    if (this.cachedLevelId === level.id && this.cachedBackdrop) {
      return;
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = GAME_CONSTANTS.CANVAS_WIDTH;
    offscreen.height = GAME_CONSTANTS.CANVAS_HEIGHT;
    const octx = offscreen.getContext('2d');
    if (!octx) return;

    this.drawStaticJournalBackdrop(octx, level);

    this.cachedBackdrop = offscreen;
    this.cachedLevelId = level.id;
  }

  private seededRandom(seed: number): () => number {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  private drawStaticJournalBackdrop(ctx: CanvasRenderingContext2D, level: LevelConfig) {
    const W = GAME_CONSTANTS.CANVAS_WIDTH;
    const H = GAME_CONSTANTS.CANVAS_HEIGHT;
    const rand = this.seededRandom(level.id * 9187 + 1337);
    const palette = THEME_PALETTES[level.theme || 'jungle'];

    // 1. Warm Parchment & Regional Marsh/Limestone Ground Wash
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.groundA);
    bgGrad.addColorStop(0.5, palette.groundB);
    bgGrad.addColorStop(1, palette.groundC);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Gouache jungle forest wash patches
    const washColors = [
      'rgba(64, 96, 58, 0.22)',
      'rgba(48, 79, 52, 0.24)',
      'rgba(104, 118, 72, 0.18)',
      'rgba(148, 128, 92, 0.15)',
    ];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = washColors[i % washColors.length];
      ctx.beginPath();
      const wx = rand() * W;
      const wy = rand() * H;
      const rx = 60 + rand() * 130;
      const ry = 40 + rand() * 90;
      ctx.ellipse(wx, wy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle cartographic field-journal grid lines & paper grain stipples
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.07)';
    ctx.lineWidth = 1;
    for (let gx = 80; gx < W; gx += 120) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 80; gy < H; gy += 120) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(54, 40, 26, 0.08)';
    for (let i = 0; i < 360; i++) {
      ctx.fillRect(rand() * W, rand() * H, 1.5, 1.5);
    }

    // 2. Irregular Organic River Channel & Banks
    this.drawOrganicRiver(ctx, level);

    // 3. Layered Jungle Foliage Silhouettes (Ferns, Palms, Roots, Rocks)
    this.drawJungleFloraAndRocks(ctx, level, rand);

    // 4. Hand-Inked Wooden Walkways, Rope Bridges & Docks
    this.drawWalkwaysAndLandmarks(ctx, level, rand);

    // 5. Hand-Inked Compass Rose in Bottom-Right Margin
    this.drawCompassRose(ctx, W - 78, H - 72, 28);

    // 6. Cached aged-edge journal vignette & sepia border frame
    const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.48, W / 2, H / 2, W * 0.72);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(42, 30, 18, 0.28)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(42, 30, 18, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.strokeStyle = 'rgba(42, 30, 18, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, W - 20, H - 20);
  }

  private buildRiverEdgePoints(path: Vector2D[], halfWidth: number, jitterAmp: number, seedOffset: number) {
    const samples: { left: Vector2D; right: Vector2D; center: Vector2D; normal: Vector2D }[] = [];
    const stepsPerSeg = 14;

    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const startStep = i === 0 ? -2 : 0;
      const endStep = i === path.length - 2 ? stepsPerSeg + 2 : stepsPerSeg;

      for (let s = startStep; s < endStep; s++) {
        const t = s / stepsPerSeg;
        const cx = p1.x + dx * t;
        const cy = p1.y + dy * t;
        const globalT = i + t;

        // Multi-octave organic bank undulation
        const waveL =
          Math.sin(globalT * 4.3 + seedOffset) * jitterAmp +
          Math.cos(globalT * 9.7 + seedOffset * 2) * (jitterAmp * 0.45);
        const waveR =
          Math.cos(globalT * 3.9 + seedOffset * 1.7) * jitterAmp +
          Math.sin(globalT * 8.4 + seedOffset) * (jitterAmp * 0.45);

        samples.push({
          center: { x: cx, y: cy },
          normal: { x: nx, y: ny },
          left: { x: cx + nx * (halfWidth + waveL), y: cy + ny * (halfWidth + waveL) },
          right: { x: cx - nx * (halfWidth + waveR), y: cy - ny * (halfWidth + waveR) },
        });
      }
    }
    return samples;
  }

  private drawOrganicRiver(ctx: CanvasRenderingContext2D, level: LevelConfig) {
    const path = level.bargePath;
    if (path.length < 2) return;

    const bankSamples = this.buildRiverEdgePoints(path, 74, 13, level.id * 3.1);
    const shoalSamples = this.buildRiverEdgePoints(path, 62, 10, level.id * 3.1 + 0.5);
    const waterSamples = this.buildRiverEdgePoints(path, 52, 8, level.id * 3.1 + 1.1);

    const fillBankLoop = (samples: typeof bankSamples, fill: string, stroke?: string, lineWidth = 2) => {
      if (samples.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(samples[0].left.x, samples[0].left.y);
      for (let i = 1; i < samples.length; i++) {
        ctx.lineTo(samples[i].left.x, samples[i].left.y);
      }
      // Rounded estuary cap at end
      const last = samples[samples.length - 1];
      ctx.quadraticCurveTo(last.center.x + 28, last.center.y, last.right.x, last.right.y);
      for (let i = samples.length - 1; i >= 0; i--) {
        ctx.lineTo(samples[i].right.x, samples[i].right.y);
      }
      const first = samples[0];
      ctx.quadraticCurveTo(first.center.x - 28, first.center.y, first.left.x, first.left.y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    };

    const palette = THEME_PALETTES[level.theme || 'jungle'];

    // Outer damp earth & mossy bank wash
    fillBankLoop(bankSamples, palette.bankOuter, 'rgba(42, 30, 18, 0.45)', 1.5);

    // Sandy gravel shoal border
    fillBankLoop(shoalSamples, palette.shoal, 'rgba(54, 40, 24, 0.35)', 1);

    // Deep muted river blue-green gouache body
    const riverGrad = ctx.createLinearGradient(0, 220, 0, 560);
    riverGrad.addColorStop(0, palette.waterTop);
    riverGrad.addColorStop(0.5, palette.waterMid);
    riverGrad.addColorStop(1, palette.waterBot);
    fillBankLoop(waterSamples, palette.waterMid, INK_DARK, 2.2);

    ctx.save();
    // Apply gradient inside water contour
    ctx.beginPath();
    ctx.moveTo(waterSamples[0].left.x, waterSamples[0].left.y);
    for (let i = 1; i < waterSamples.length; i++) ctx.lineTo(waterSamples[i].left.x, waterSamples[i].left.y);
    for (let i = waterSamples.length - 1; i >= 0; i--) ctx.lineTo(waterSamples[i].right.x, waterSamples[i].right.y);
    ctx.closePath();
    ctx.fillStyle = riverGrad;
    ctx.fill();

    // Hand-inked shoreline contour hatch marks along banks
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < waterSamples.length - 1; i += 2) {
      const s = waterSamples[i];
      ctx.beginPath();
      ctx.moveTo(s.left.x, s.left.y);
      ctx.lineTo(s.left.x + s.normal.x * 8, s.left.y + s.normal.y * 8);
      ctx.moveTo(s.right.x, s.right.y);
      ctx.lineTo(s.right.x - s.normal.x * 8, s.right.y - s.normal.y * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawJungleFloraAndRocks(
    ctx: CanvasRenderingContext2D,
    level: LevelConfig,
    rand: () => number
  ) {
    const W = GAME_CONSTANTS.CANVAS_WIDTH;
    const H = GAME_CONSTANTS.CANVAS_HEIGHT;

    const isNearRiverOrWalkway = (x: number, y: number): boolean => {
      for (const pt of level.bargePath) {
        if (Math.hypot(x - pt.x, y - pt.y) < 110) return true;
      }
      for (const poly of level.walkablePolygons) {
        const minX = Math.min(...poly.map(p => p.x)) - 22;
        const maxX = Math.max(...poly.map(p => p.x)) + 22;
        const minY = Math.min(...poly.map(p => p.y)) - 22;
        const maxY = Math.max(...poly.map(p => p.y)) + 22;
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) return true;
      }
      return false;
    };

    // Draw gnarled jungle trees, fern clumps, and mossy boulders outside walkways
    for (let i = 0; i < 65; i++) {
      const x = 40 + rand() * (W - 80);
      const y = 40 + rand() * (H - 80);
      if (isNearRiverOrWalkway(x, y)) continue;

      const kind = rand();
      if (kind < 0.42) {
        // Hand-inked Fern & Broadleaf Clump
        this.drawHandInkedFern(ctx, x, y, 16 + rand() * 14, rand() * Math.PI * 2);
      } else if (kind < 0.78) {
        // Layered Canopy Tree Crown with trunk shadow
        this.drawCanopyTree(ctx, x, y, 24 + rand() * 18, rand());
      } else {
        // Mossy Riverbed / Jungle Boulder
        this.drawInkedBoulder(ctx, x, y, 12 + rand() * 10);
      }
    }

    // Riverbank boulders near path bends
    level.bargePath.forEach((pt, idx) => {
      if (idx === 0 || idx === level.bargePath.length - 1) return;
      this.drawInkedBoulder(ctx, pt.x - 24, pt.y + 56, 13);
      this.drawInkedBoulder(ctx, pt.x + 18, pt.y - 58, 10);
    });

    // Distinct thorny orchid dens around predator locations (Level 2)
    level.predators.forEach(pred => {
      ctx.save();
      ctx.translate(pred.x, pred.y);
      ctx.strokeStyle = '#3B281B';
      ctx.lineWidth = 2;
      for (let b = 0; b < 8; b++) {
        const a = (b * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.3) * 34,
          Math.sin(a + 0.3) * 34,
          Math.cos(a) * 44,
          Math.sin(a) * 44
        );
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  private drawHandInkedFern(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    const fronds = 5;
    for (let i = 0; i < fronds; i++) {
      const a = (i * Math.PI * 2) / fronds;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#426B41' : '#537D4C';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.5, -size * 0.28, size, 0);
      ctx.quadraticCurveTo(size * 0.5, size * 0.28, 0, 0);
      ctx.fill();
      ctx.stroke();

      // Central vein
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.85, 0);
      ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCanopyTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
    ctx.save();
    // Cast ink shadow
    ctx.fillStyle = 'rgba(32, 24, 16, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 7, y + 9, r, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer leaf lobes
    const fill = seed > 0.5 ? '#2F5636' : '#3C663F';
    ctx.fillStyle = fill;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const lx = x + Math.cos(a) * (r * 0.55);
      const ly = y + Math.sin(a) * (r * 0.55);
      ctx.moveTo(lx + r * 0.55, ly);
      ctx.arc(lx, ly, r * 0.55, 0, Math.PI * 2);
    }
    ctx.fill();

    // Crisp outer ink outline circle-cluster
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const rad = r * (0.85 + 0.16 * Math.sin(i * 2.5 + seed * 10));
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();

    // Sunlit inner gouache highlight
    ctx.fillStyle = 'rgba(168, 194, 114, 0.25)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawInkedBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(30, 22, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(3, 4, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8F8773';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(-r * 0.7, -r * 0.85, 0, -r * 0.75);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.65, r, 0);
    ctx.quadraticCurveTo(r * 0.6, r * 0.7, -r * 0.2, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Moss cap on boulder
    ctx.fillStyle = '#537A48';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.35, r * 0.45, r * 0.22, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWalkwaysAndLandmarks(
    ctx: CanvasRenderingContext2D,
    level: LevelConfig,
    rand: () => number
  ) {
    ctx.save();

    level.walkablePolygons.forEach((poly, polyIdx) => {
      if (poly.length < 3) return;
      const isBridge = level.bridgePolygonIndices
        ? level.bridgePolygonIndices.includes(polyIdx)
        : level.id === 2 && polyIdx === 1;
      // Bridges are drawn dynamically after the barge so boats always glide UNDER bridges!
      if (isBridge) return;
      this.drawSingleWalkwayPolygon(ctx, poly, false, rand);
    });

    // Level-specific handwritten map landmarks with soft parchment halo for readability
    ctx.font = 'italic 600 12px Georgia, serif';
    ctx.textAlign = 'center';
    const drawLandmarkText = (text: string, x: number, y: number) => {
      ctx.strokeStyle = 'rgba(244, 235, 212, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = 'rgba(42, 30, 18, 0.86)';
      ctx.fillText(text, x, y);
    };

    if (level.landmarks && level.landmarks.length > 0) {
      level.landmarks.forEach(lm => {
        drawLandmarkText(lm.text, lm.x, lm.y);
      });
    } else if (level.id === 1) {
      drawLandmarkText("Surveyor's Pier", 640, 150);
      drawLandmarkText('Shallow Weir', 400, 488);
    } else {
      drawLandmarkText('West Timber Mill', 330, 110);
      drawLandmarkText('Rope Span', 645, 148);
      drawLandmarkText('East Winch House', 955, 110);
      drawLandmarkText('Briar Path', 640, 668);
    }

    // Start & Goal Berth Docks
    // Depot Dock
    ctx.fillStyle = '#735132';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(level.dockStart.x - 46, level.dockStart.y - 42, 52, 84, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK_DARK;
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillText('DEPOT', level.dockStart.x - 20, level.dockStart.y - 48);

    // Goal Sanctuary Dock
    ctx.fillStyle = '#4A6E4D';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(level.dockEnd.x - 10, level.dockEnd.y - 48, 58, 96, 4);
    ctx.fill();
    ctx.stroke();

    // Inner parchment target berth square
    ctx.strokeStyle = '#EAE0C8';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(level.dockEnd.x - 4, level.dockEnd.y - 40, 46, 80);
    ctx.setLineDash([]);

    ctx.fillStyle = INK_DARK;
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.fillText('SANCTUARY BERTH', level.dockEnd.x + 19, level.dockEnd.y - 54);

    ctx.restore();
  }

  private drawSingleWalkwayPolygon(
    ctx: CanvasRenderingContext2D,
    poly: Vector2D[],
    isBridge: boolean,
    rand: () => number
  ) {
    const minX = Math.min(...poly.map(p => p.x));
    const maxX = Math.max(...poly.map(p => p.x));
    const minY = Math.min(...poly.map(p => p.y));
    const maxY = Math.max(...poly.map(p => p.y));
    const width = maxX - minX;
    const height = maxY - minY;
    const isVerticalBridge = isBridge && height > width * 1.25;

    // Cast ink-hatched drop shadow under wooden structure
    ctx.fillStyle = isBridge ? 'rgba(20, 28, 28, 0.36)' : 'rgba(28, 20, 12, 0.34)';
    ctx.beginPath();
    ctx.roundRect(minX + 4, minY + (isBridge ? 12 : 9), width, height, 4);
    ctx.fill();

    // Timber support pilings along edge
    ctx.fillStyle = '#4B321F';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    if (isVerticalBridge) {
      for (let py = minY + 18; py <= maxY - 18; py += 72) {
        ctx.beginPath();
        ctx.arc(minX - 2, py, 4.5, 0, Math.PI * 2);
        ctx.arc(maxX + 2, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      for (let px = minX + 18; px <= maxX - 18; px += 76) {
        ctx.beginPath();
        ctx.arc(px, maxY + 3, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Main weathered timber deck surface
    const woodGrad = ctx.createLinearGradient(
      minX,
      minY,
      isVerticalBridge ? maxX : minX,
      isVerticalBridge ? minY : maxY
    );
    woodGrad.addColorStop(0, isBridge ? '#987148' : '#8B6540');
    woodGrad.addColorStop(1, isBridge ? '#7D5935' : '#6E4D2D');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.roundRect(minX, minY, width, height, 4);
    ctx.fill();

    // Individual hand-inked plank boards & wood grain
    const plankStep = isBridge ? 18 : 26;
    if (isVerticalBridge) {
      for (let y = minY; y < maxY; y += plankStep) {
        const h = Math.min(plankStep, maxY - y);
        if (rand() > 0.5) {
          ctx.fillStyle = 'rgba(42, 26, 12, 0.08)';
          ctx.fillRect(minX + 2, y, width - 4, h - 1);
        }
        ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(minX, y);
        ctx.lineTo(maxX, y);
        ctx.stroke();

        ctx.fillStyle = '#332316';
        ctx.fillRect(minX + 7, y + h * 0.45, 2, 2);
        ctx.fillRect(maxX - 9, y + h * 0.45, 2, 2);
      }
    } else {
      for (let x = minX; x < maxX; x += plankStep) {
        const w = Math.min(plankStep, maxX - x);
        if (rand() > 0.5) {
          ctx.fillStyle = 'rgba(42, 26, 12, 0.08)';
          ctx.fillRect(x, minY + 2, w - 1, height - 4);
        }
        ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, minY);
        ctx.lineTo(x, maxY);
        ctx.stroke();

        ctx.fillStyle = '#332316';
        ctx.fillRect(x + w * 0.45, minY + 7, 2, 2);
        ctx.fillRect(x + w * 0.45, maxY - 9, 2, 2);
      }
    }

    // Outer inked timber frame
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(minX, minY, width, height, 4);
    ctx.stroke();

    // Rope suspension bridge handrail cables
    if (isBridge) {
      ctx.strokeStyle = '#B99867';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (isVerticalBridge) {
        ctx.moveTo(minX + 3, minY);
        ctx.quadraticCurveTo(minX + 12, (minY + maxY) / 2, minX + 3, maxY);
        ctx.moveTo(maxX - 3, minY);
        ctx.quadraticCurveTo(maxX - 12, (minY + maxY) / 2, maxX - 3, maxY);
      } else {
        ctx.moveTo(minX, minY + 3);
        ctx.quadraticCurveTo((minX + maxX) / 2, minY + 12, maxX, minY + 3);
        ctx.moveTo(minX, maxY - 3);
        ctx.quadraticCurveTo((minX + maxX) / 2, maxY - 12, maxX, maxY - 3);
      }
      ctx.stroke();

      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Mossy tufts creeping onto timber corners
    ctx.fillStyle = '#4B7242';
    for (let mx = minX + 20; mx < maxX - 20; mx += 95) {
      ctx.beginPath();
      ctx.arc(mx, minY + 2, 4.5, 0, Math.PI);
      ctx.fill();
    }
  }

  private drawOverheadSuspensionBridges(level: LevelConfig) {
    const ctx = this.ctx;
    ctx.save();
    const rand = this.seededRandom(level.id * 4099 + 77);
    level.walkablePolygons.forEach((poly, polyIdx) => {
      if (poly.length < 3) return;
      const isBridge = level.bridgePolygonIndices
        ? level.bridgePolygonIndices.includes(polyIdx)
        : level.id === 2 && polyIdx === 1;
      if (!isBridge) return;
      this.drawSingleWalkwayPolygon(ctx, poly, true, rand);
    });
    ctx.restore();
  }

  private drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(54, 38, 24, 0.35)';
    ctx.fillStyle = 'rgba(54, 38, 24, 0.25)';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(4, -5);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(-4, -5);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(54, 38, 24, 0.55)';
    ctx.fillText('N', 0, -r - 4);
    ctx.restore();
  }

  public render(
    state: GameState,
    level: LevelConfig,
    camera: CameraState,
    dt: number,
    reducedMotion: boolean = false,
    bindings: KeyBindings = DEFAULT_KEY_BINDINGS,
    equippedCosmeticId: string | null = null
  ) {
    this.waterTime += reducedMotion ? dt * 0.25 : dt;
    this.ensureLevelBackdrop(level);
    const equippedCosmetic = getCosmeticById(equippedCosmeticId);

    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const pixelW = Math.round(camera.viewportWidth * dpr);
    const pixelH = Math.round(camera.viewportHeight * dpr);

    if (ctx.canvas.width !== pixelW || ctx.canvas.height !== pixelH) {
      ctx.canvas.width = pixelW;
      ctx.canvas.height = pixelH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Desk / parchment margin backdrop around the map
    ctx.fillStyle = '#2B2219';
    ctx.fillRect(0, 0, camera.viewportWidth, camera.viewportHeight);

    // Apply responsive camera transform (fits full map on desktop, zooms cleanly on portrait phone)
    ctx.translate(camera.viewportWidth / 2, camera.viewportHeight / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Screen shake offset
    if (state.screenShake > 0 && !reducedMotion) {
      const shakeMag = state.screenShake * 10;
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    // 1. Blit pre-illustrated static field-journal level backdrop
    if (this.cachedBackdrop) {
      ctx.drawImage(this.cachedBackdrop, 0, 0);
    }

    // 2. Animated water currents, sheltered eddies, surge forecasts & shoreline reeds
    this.drawDynamicRiverEffects(state, level);

    // 3. Hand-inked cargo barge with wake & equipped boat cosmetics (floats under overhead bridges)
    this.drawBarge(state.barge, equippedCosmetic);

    // 4. Overhead suspension bridges (drawn above river & barge, beneath player & sentries)
    this.drawOverheadSuspensionBridges(level);

    // 5. Footsteps on wooden walkways & bridges
    this.drawFootprints(state.footprints);

    // 6. Inked click-to-move destination marker
    if (state.player.targetMovePos) {
      this.drawInkedTargetMarker(state.player.targetMovePos);
    }

    // 7. Capstan stations & braided hemp rope
    const activeCapstan = state.activeCapstanId
      ? state.capstans.find(c => c.id === state.activeCapstanId) || null
      : null;

    state.capstans.forEach(capstan => {
      this.drawCapstan(
        capstan,
        state.barge,
        state.activeCapstanId === capstan.id,
        state.player,
        state.player.isHauling,
        bindings,
        equippedCosmetic
      );
    });

    // 8. Camouflaged predators & thorny dens
    state.predators.forEach(predator => {
      this.drawPredator(predator, state.player);
    });

    // 9. Sound-sensitive sentries
    state.sentries.forEach(sentry => {
      this.drawSentry(sentry, state.noiseLevel);
    });

    // 10. Chameleon engineer
    this.drawPlayer(state, activeCapstan);

    // 11. Gouache & ink particles
    this.drawParticles(state.particles);

    // 12. Subtle corner hanging ink vines & soft journal edge shadow
    this.drawJournalFrameVines();

    // 12. Red ink wash flash when hurt
    if (state.flashAlpha > 0) {
      ctx.fillStyle = `rgba(168, 51, 40, ${state.flashAlpha * 0.35})`;
      ctx.fillRect(0, 0, GAME_CONSTANTS.CANVAS_WIDTH, GAME_CONSTANTS.CANVAS_HEIGHT);
    }

    ctx.restore();
  }

  private drawDynamicRiverEffects(state: GameState, level: LevelConfig) {
    const ctx = this.ctx;
    const path = level.bargePath;
    if (path.length < 2) return;

    const isSurge = state.current.surgeActive;
    const isWarning = Boolean(state.current.surgeWarning) && !isSurge;
    const flowSpeed = isSurge ? 48 : isWarning ? 30 : 18;
    const offset = (this.waterTime * flowSpeed) % 72;

    // Resolve active surge cross-tilt angle for lateral & alternating surges
    const cycleIdx = state.current.surgeCycleIndex || 0;
    let lateralTilt = 0;
    if (level.surgeDirection === 'lateral_north') lateralTilt = -0.35;
    else if (level.surgeDirection === 'lateral_south') lateralTilt = 0.35;
    else if (level.surgeDirection === 'alternating') {
      lateralTilt = cycleIdx % 2 === 0 ? -0.35 : 0.35;
    }

    ctx.save();

    // Subtle darkening wash over river channel during pre-surge warning or active surge
    if (isWarning || isSurge) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(path[0].x - 20, path[0].y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 92;
      ctx.strokeStyle = isSurge
        ? 'rgba(22, 46, 52, 0.22)'
        : 'rgba(26, 48, 52, 0.14)';
      ctx.stroke();
      ctx.restore();
    }

    // Animated gouache current lines (downstream = right to left)
    ctx.beginPath();
    ctx.moveTo(path[0].x - 30, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = isSurge ? 3.4 : isWarning ? 2.6 : 2;
    ctx.strokeStyle = isSurge
      ? 'rgba(244, 235, 212, 0.65)'
      : isWarning
      ? 'rgba(235, 196, 128, 0.52)'
      : 'rgba(220, 235, 224, 0.28)';
    ctx.setLineDash([22, 34]);
    ctx.lineDashOffset = -offset;
    ctx.stroke();

    // Secondary offset foam filament (accelerates & brightens during pre-surge warning)
    ctx.lineWidth = isSurge ? 2.0 : isWarning ? 1.8 : 1.4;
    ctx.strokeStyle = isSurge
      ? 'rgba(230, 165, 95, 0.48)'
      : isWarning
      ? 'rgba(240, 214, 152, 0.45)'
      : 'rgba(186, 214, 206, 0.22)';
    ctx.setLineDash([12, 26]);
    ctx.lineDashOffset = -offset * 1.45;
    ctx.stroke();
    ctx.setLineDash([]);

    // Reeds (lean downstream during warning/surge), water lilies, and current arrows per segment
    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const flowAngle = angle + Math.PI + (isSurge || isWarning ? lateralTilt : 0);

      // Swaying reeds on north shoal — lean sharply downstream on pre-surge warning & surge
      ctx.strokeStyle = isWarning ? '#5D7A42' : '#335935';
      ctx.lineWidth = 1.6;
      const reedLean = isSurge ? -11 : isWarning ? -7 : 0;
      for (let r = -2; r <= 2; r++) {
        const rx = mx + r * 5;
        const ry = my - 46;
        const sway = reedLean + Math.sin(this.waterTime * (isWarning ? 5 : 2) + i + r) * 3;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + sway, ry - 12, rx + sway * 1.4, ry - 20);
        ctx.stroke();
      }

      // Water lily pad & pale lotus bloom on south edge
      const lx = mx + 18;
      const ly = my + 34;
      ctx.fillStyle = '#4B7447';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(lx, ly, 8.5, 0.35, Math.PI * 1.85);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DF9A8E';
      ctx.beginPath();
      ctx.arc(lx, ly, 3, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inked current chevron (pulses amber during pre-surge warning, crimson during surge)
      const anim = Math.sin(this.waterTime * (isSurge ? 5.5 : 3.5) + i) * 6;
      ctx.save();
      ctx.translate(mx + Math.cos(flowAngle) * anim, my + Math.sin(flowAngle) * anim);
      ctx.rotate(flowAngle);
      ctx.strokeStyle = isSurge
        ? '#D96443'
        : isWarning
        ? '#E3A43B'
        : 'rgba(243, 234, 211, 0.5)';
      ctx.lineWidth = isSurge ? 2.6 : isWarning ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(5, 0);
      ctx.lineTo(-4, 5);
      ctx.stroke();
      ctx.restore();
    }

    // Draw sheltered eddy zones above lilypads/reeds so water labels always remain legible
    if (level.eddyZones && level.eddyZones.length > 0) {
      level.eddyZones.forEach(eddy => {
        const midProgress = (eddy.progressMin + eddy.progressMax) / 2;
        const pt = getPointOnPath(path, midProgress);
        const isBargeInside =
          state.barge.progress >= eddy.progressMin &&
          state.barge.progress <= eddy.progressMax;

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = isBargeInside
          ? 'rgba(138, 198, 178, 0.30)'
          : 'rgba(176, 214, 198, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 28, pt.angle, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isBargeInside
          ? 'rgba(243, 234, 211, 0.85)'
          : 'rgba(226, 238, 228, 0.52)';
        ctx.lineWidth = isBargeInside ? 2.2 : 1.5;
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -this.waterTime * 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 28, pt.angle, 0, Math.PI * 2);
        ctx.stroke();

        // Inner gentle spiral swirl
        ctx.setLineDash([4, 6]);
        ctx.lineDashOffset = this.waterTime * 8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 16, pt.angle, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const eddyText = eddy.label ? eddy.label.toUpperCase() : 'CALM EDDY';
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(22, 42, 48, 0.82)';
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.strokeText(eddyText, 0, 38);
        ctx.fillStyle = 'rgba(244, 235, 212, 0.96)';
        ctx.fillText(eddyText, 0, 38);
        ctx.restore();
      });
    }

    // Lantern glow on Goal Sanctuary Dock
    const lanternPulse = 0.7 + Math.sin(this.waterTime * 4) * 0.2;
    ctx.fillStyle = `rgba(218, 175, 86, ${lanternPulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(level.dockEnd.x + 19, level.dockEnd.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0B452';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(level.dockEnd.x + 19, level.dockEnd.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawFootprints(footprints: Footprint[]) {
    if (footprints.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    for (const fp of footprints) {
      const alpha = Math.max(0, 1 - fp.life / fp.maxLife) * 0.42;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.fillStyle = `rgba(43, 33, 24, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, fp.isLeft ? -3.5 : 3.5, 3, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawInkedTargetMarker(target: { x: number; y: number }) {
    const ctx = this.ctx;
    ctx.save();
    const pulse = Math.sin(this.waterTime * 6) * 2;
    ctx.translate(target.x, target.y);

    // Outer dashed inked survey ring
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 11 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hand-drawn ink X mark
    ctx.strokeStyle = '#9E3E29';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(5, 5);
    ctx.moveTo(5, -5);
    ctx.lineTo(-5, 5);
    ctx.stroke();

    ctx.restore();
  }

  private drawBarge(barge: Barge, equippedCosmetic: CosmeticItem | null = null) {
    const ctx = this.ctx;
    ctx.save();

    ctx.translate(barge.x, barge.y + barge.bobOffset);
    ctx.rotate(barge.angle);

    // Dynamic V-wake ripples behind moving barge
    const speedMag = Math.min(1, Math.abs(barge.velocity) * 20);
    ctx.strokeStyle = `rgba(243, 234, 211, ${0.28 + speedMag * 0.35})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 4, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 2);
    ctx.quadraticCurveTo(-GAME_CONSTANTS.BARGE_LENGTH * 0.72, -GAME_CONSTANTS.BARGE_WIDTH * 0.75, -GAME_CONSTANTS.BARGE_LENGTH * 0.95, -GAME_CONSTANTS.BARGE_WIDTH * 0.9);
    ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 4, GAME_CONSTANTS.BARGE_WIDTH / 2 - 2);
    ctx.quadraticCurveTo(-GAME_CONSTANTS.BARGE_LENGTH * 0.72, GAME_CONSTANTS.BARGE_WIDTH * 0.75, -GAME_CONSTANTS.BARGE_LENGTH * 0.95, GAME_CONSTANTS.BARGE_WIDTH * 0.9);
    ctx.stroke();

    // Barge shadow on water
    ctx.fillStyle = 'rgba(20, 32, 30, 0.35)';
    ctx.beginPath();
    ctx.roundRect(-GAME_CONSTANTS.BARGE_LENGTH / 2, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 5, GAME_CONSTANTS.BARGE_LENGTH, GAME_CONSTANTS.BARGE_WIDTH, 9);
    ctx.fill();

    // Wooden scow hull with pointed bow (themed if barge_paint cosmetic equipped)
    const hullColor =
      equippedCosmetic?.category === 'barge_paint'
        ? equippedCosmetic.primaryColor
        : '#7C512E';
    ctx.fillStyle = hullColor;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 3);
    ctx.lineTo(GAME_CONSTANTS.BARGE_LENGTH / 2 - 12, -GAME_CONSTANTS.BARGE_WIDTH / 2);
    ctx.quadraticCurveTo(GAME_CONSTANTS.BARGE_LENGTH / 2 + 4, 0, GAME_CONSTANTS.BARGE_LENGTH / 2 - 12, GAME_CONSTANTS.BARGE_WIDTH / 2);
    ctx.lineTo(-GAME_CONSTANTS.BARGE_LENGTH / 2, GAME_CONSTANTS.BARGE_WIDTH / 2 - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dappled camouflage / alder paint accents if barge_paint equipped
    if (equippedCosmetic?.category === 'barge_paint') {
      ctx.fillStyle = equippedCosmetic.secondaryColor;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(-18, -11, 8, 3.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(8, 11, 7, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Gunwale rail stripe / floodline trim cosmetics
    if (
      equippedCosmetic?.category === 'barge_trim' ||
      equippedCosmetic?.category === 'journal_plate'
    ) {
      ctx.strokeStyle = equippedCosmetic.primaryColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 3, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 4);
      ctx.lineTo(GAME_CONSTANTS.BARGE_LENGTH / 2 - 13, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 2.5);
      ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 3, GAME_CONSTANTS.BARGE_WIDTH / 2 - 4);
      ctx.lineTo(GAME_CONSTANTS.BARGE_LENGTH / 2 - 13, GAME_CONSTANTS.BARGE_WIDTH / 2 - 2.5);
      ctx.stroke();
    }

    // Deck plank seams
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.45)';
    ctx.lineWidth = 1.1;
    for (let x = -GAME_CONSTANTS.BARGE_LENGTH / 2 + 10; x < GAME_CONSTANTS.BARGE_LENGTH / 2 - 14; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 4);
      ctx.lineTo(x, GAME_CONSTANTS.BARGE_WIDTH / 2 - 4);
      ctx.stroke();
    }

    // Braided stern tiller wrap (if reed-woven tiller cosmetic) or standard tiller
    if (equippedCosmetic?.motif === 'tiller_braid') {
      ctx.strokeStyle = equippedCosmetic.secondaryColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 - 4, 0);
      ctx.lineTo(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 8, 0);
      ctx.stroke();
      ctx.strokeStyle = equippedCosmetic.primaryColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Patched olive expedition tarp over cargo
    const tarpFill =
      equippedCosmetic?.motif === 'floodgate_canopy'
        ? '#456A54'
        : equippedCosmetic?.motif === 'botanical_tarp'
        ? '#3E6F73'
        : '#587148';
    ctx.fillStyle = tarpFill;
    ctx.strokeStyle =
      equippedCosmetic?.motif === 'botanical_tarp' ||
      equippedCosmetic?.motif === 'sedge_border'
        ? equippedCosmetic.secondaryColor
        : INK_DARK;
    ctx.lineWidth = equippedCosmetic?.motif === 'botanical_tarp' ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.roundRect(-24, -12, 38, 24, 3);
    ctx.fill();
    ctx.stroke();

    // Floodgate canopy ribs & brass crest for Level 25 finale cosmetic
    if (equippedCosmetic?.motif === 'floodgate_canopy') {
      ctx.strokeStyle = '#D4AF5A';
      ctx.lineWidth = 2;
      [-14, -5, 4].forEach(rx => {
        ctx.beginPath();
        ctx.moveTo(rx, -12);
        ctx.lineTo(rx, 12);
        ctx.stroke();
      });
    }

    // Terracotta fabric repair patch or journal badge on cargo
    ctx.fillStyle =
      equippedCosmetic?.category === 'journal_plate'
        ? equippedCosmetic.primaryColor
        : '#A65638';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-10, -8, 11, 9);
    ctx.strokeRect(-10, -8, 11, 9);

    // Rope lashings
    ctx.strokeStyle = '#C8A972';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(10, 12);
    ctx.moveTo(-20, 12);
    ctx.lineTo(10, -12);
    ctx.stroke();

    // Stern fluttering surveyor pennant if a pennant cosmetic is equipped
    if (equippedCosmetic?.category === 'pennant') {
      const wave = Math.sin(this.waterTime * 6) * 2.5;
      ctx.save();
      ctx.translate(-GAME_CONSTANTS.BARGE_LENGTH / 2 + 5, -GAME_CONSTANTS.BARGE_WIDTH / 2 + 5);
      // Tiny brass mast stub
      ctx.fillStyle = '#C9A14A';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pennant banner streaming behind stern
      ctx.fillStyle = equippedCosmetic.primaryColor;
      ctx.beginPath();
      ctx.moveTo(0, -1.5);
      if (equippedCosmetic.motif === 'compass_fork') {
        ctx.lineTo(-22, -6 + wave);
        ctx.lineTo(-16, -1 + wave * 0.7);
        ctx.lineTo(-22, 4 + wave);
      } else {
        ctx.quadraticCurveTo(-11, -5 + wave * 0.5, -23, 0 + wave);
      }
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Accent stripe / marigold dot
      ctx.fillStyle = equippedCosmetic.secondaryColor;
      ctx.beginPath();
      ctx.arc(-8, wave * 0.3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Brass bow towing bitt & lantern
    ctx.fillStyle = '#A8823E';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(GAME_CONSTANTS.BARGE_LENGTH / 2 - 12, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E8BE5E';
    ctx.beginPath();
    ctx.arc(GAME_CONSTANTS.BARGE_LENGTH / 2 - 3, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawCapstan(
    capstan: CapstanStation,
    barge: Barge,
    isActive: boolean,
    player: Player,
    isHauling: boolean,
    bindings: KeyBindings = DEFAULT_KEY_BINDINGS,
    equippedCosmetic: CosmeticItem | null = null
  ) {
    const ctx = this.ctx;
    const modeConfig = PIGMENT_MODES[capstan.mode];

    ctx.save();

    const isRecovering =
      capstan.cableConnected && barge.progress < capstan.activeProgressMin;
    const isOverRange =
      capstan.cableConnected && barge.progress > capstan.activeProgressMax;

    // 1. Braided Hemp Cable with Pigment Tension Strand
    if (capstan.cableConnected) {
      ctx.save();
      const bittX = barge.x;
      const bittY = barge.y;
      const capX = capstan.x;
      const capY = capstan.y;

      const midX = (capX + bittX) / 2;
      const midY = (capY + bittY) / 2;
      const sag = isHauling ? 0 : (capstan.cableSlack || 0) * 32;
      const vibration = isHauling ? Math.sin(this.waterTime * 45) * 1.5 : 0;

      // Subtle dark ink casing under rope
      ctx.beginPath();
      ctx.moveTo(capX, capY);
      ctx.quadraticCurveTo(midX + vibration, midY + sag, bittX, bittY);
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = isHauling ? 5 : 4;
      ctx.stroke();

      // Braided hemp rope core
      ctx.strokeStyle = capstan.isOverheated
        ? '#B93226'
        : isOverRange
        ? '#D07A3B'
        : isRecovering
        ? '#DEC178'
        : '#C9AB76';
      ctx.lineWidth = isHauling ? 2.8 : 2.2;
      ctx.stroke();

      // Pigment-tinted tracer thread when hauling or active
      if (isActive && !capstan.isOverheated) {
        ctx.strokeStyle = isRecovering ? '#C2742B' : modeConfig.color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash(isRecovering ? [4, 7] : [6, 6]);
        ctx.lineDashOffset = isHauling ? -(this.waterTime * (isRecovering ? 36 : 55)) % 12 : 0;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // 2. Capstan Base Shadow & Stone Plinth
    ctx.fillStyle = 'rgba(28, 20, 12, 0.35)';
    ctx.beginPath();
    ctx.arc(capstan.x + 3, capstan.y + 5, capstan.radius + 7, 0, Math.PI * 2);
    ctx.fill();

    // Octagonal stone/iron foundation (Riverstone cosmetic changes base finish)
    ctx.fillStyle =
      equippedCosmetic?.motif === 'stone_inlay'
        ? equippedCosmetic.primaryColor
        : '#8F897A';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(capstan.x, capstan.y, capstan.radius + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scratched brass gear rim
    ctx.fillStyle = '#9E7B3B';
    ctx.beginPath();
    ctx.arc(capstan.x, capstan.y, capstan.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gouache pigment painted drum ring
    ctx.fillStyle = capstan.isOverheated ? '#B93226' : modeConfig.color;
    ctx.beginPath();
    ctx.arc(capstan.x, capstan.y, capstan.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Rotating Wooden Spoke Bars & Center Cap
    ctx.save();
    ctx.translate(capstan.x, capstan.y);
    ctx.rotate(capstan.rotation);

    const hasHandleWrap =
      equippedCosmetic?.motif === 'linen_wrap' ||
      equippedCosmetic?.motif === 'split_reed_grip';

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#734A28';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, capstan.radius + 12, 2.5);
      ctx.fill();
      ctx.stroke();

      if (hasHandleWrap && equippedCosmetic) {
        ctx.fillStyle = equippedCosmetic.primaryColor;
        ctx.fillRect(-4, capstan.radius - 2, 8, 8);
        ctx.strokeStyle = equippedCosmetic.secondaryColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-4, capstan.radius + 2);
        ctx.lineTo(4, capstan.radius + 2);
        ctx.stroke();
      }

      // Painted pigment band on handle tip
      ctx.fillStyle = capstan.isOverheated ? '#B93226' : modeConfig.color;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, capstan.radius + 9, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Center stamped brass hub (or Reedglass enamel medallion cosmetic)
    ctx.fillStyle =
      equippedCosmetic?.motif === 'hub_medallion'
        ? equippedCosmetic.primaryColor
        : '#C9A14A';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (equippedCosmetic?.motif === 'hub_medallion') {
      ctx.fillStyle = equippedCosmetic.secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 4. Stamped Pigment Symbol Badge next to Capstan (color-blind friendly)
    ctx.save();
    ctx.fillStyle = PAPER_BASE;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(capstan.x + capstan.radius + 12, capstan.y - capstan.radius + 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = modeConfig.inkAccent;
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = capstan.mode === 'MOSS' ? '♣' : capstan.mode === 'MIST' ? '≈' : '☼';
    ctx.fillText(glyph, capstan.x + capstan.radius + 12, capstan.y - capstan.radius + 4.5);
    ctx.restore();

    // 5. Heat Gauge Arc & Overheat Jam Callout
    if (capstan.isOverheated) {
      ctx.save();
      ctx.fillStyle = '#F4ECD8';
      ctx.strokeStyle = '#9E2A20';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(capstan.x - 58, capstan.y - capstan.radius - 28, 116, 18, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9E2A20';
      ctx.font = 'bold 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`JAMMED (${capstan.overheatCooldown.toFixed(1)}s)`, capstan.x, capstan.y - capstan.radius - 15);
      ctx.restore();
    } else if (capstan.heat > 40) {
      ctx.beginPath();
      ctx.arc(capstan.x, capstan.y, capstan.radius + 10, -Math.PI / 2, -Math.PI / 2 + (capstan.heat / 100) * Math.PI * 2);
      ctx.strokeStyle = capstan.heat > 78 ? '#B93226' : '#C2742B';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    // 6. Field-Note Prompt when Engineer is within reach
    const distToPlayer = Math.hypot(player.x - capstan.x, player.y - capstan.y);
    if (distToPlayer <= capstan.interactRadius) {
      ctx.save();
      const interactKey = formatKeyCode(bindings.interact);
      const haulKey = formatKeyCode(bindings.haul);
      const label = !capstan.cableConnected
        ? `[${interactKey}] Connect Rope`
        : isOverRange
        ? 'Rope Limit — Advance Station'
        : isRecovering && isActive
        ? `[Hold ${haulKey}] Recover (60%)`
        : isActive
        ? `[Hold ${haulKey}] Haul`
        : `[${interactKey}] Take Winch`;

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = isOverRange
        ? 'rgba(244, 218, 212, 0.96)'
        : isRecovering
        ? 'rgba(243, 223, 196, 0.96)'
        : 'rgba(244, 235, 212, 0.94)';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(capstan.x - w / 2, capstan.y + capstan.radius + 14, w, 20, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK_DARK;
      ctx.textAlign = 'center';
      ctx.fillText(label, capstan.x, capstan.y + capstan.radius + 28);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPlayer(state: GameState, activeCapstan: CapstanStation | null) {
    const player = state.player;
    const ctx = this.ctx;
    ctx.save();

    if (player.invulnerableTimer > 0) {
      if (Math.floor(this.waterTime * 14) % 2 === 0) {
        ctx.restore();
        return;
      }
    }

    const modeConfig = activeCapstan ? PIGMENT_MODES[activeCapstan.mode] : PIGMENT_MODES.MOSS;
    const baseHide = '#6C7352'; // Muted expedition olive-slate hide
    const baseHideDark = '#4D533B';
    const isMoving = Boolean(player.isMoving);
    const isHauling = player.isHauling;
    const recoilProgress = (player.recoilTimer || 0) / 0.55;
    const isRecoiling = recoilProgress > 0;
    const idleTime = player.idleTime || 0;

    // Determine nearest active threat and danger level for independent eye acting
    let nearestThreatPos: Vector2D | null = null;
    let nearestThreatDist = Infinity;
    let dangerLevel = 0;

    for (const s of state.sentries) {
      const d = Math.hypot(s.x - player.x, s.y - player.y);
      const threatWeight = s.isAlerted ? 1 : s.suspicion > 25 ? 0.6 : 0.25;
      if (d < 340 && (s.isAlerted || s.suspicion > 20 || d < 200)) {
        if (d < nearestThreatDist) {
          nearestThreatDist = d;
          nearestThreatPos = { x: s.x, y: s.y };
        }
        dangerLevel = Math.max(dangerLevel, threatWeight * (1 - d / 360));
      }
    }

    for (const p of state.predators) {
      const d = Math.hypot(p.x - player.x, p.y - player.y);
      if (p.state !== 'SLEEPING' && d < p.detectionRadius + 80) {
        if (d < nearestThreatDist) {
          nearestThreatDist = d;
          nearestThreatPos = { x: p.x, y: p.y };
        }
        const weight = p.state === 'HUNTING' ? 1.0 : 0.55;
        dangerLevel = Math.max(dangerLevel, weight);
      }
    }
    if (isRecoiling) dangerLevel = 1;

    // Posture offset: lean forward when hauling, recoil back when hit
    const leanForward = isHauling ? 3.5 : isRecoiling ? -4 * Math.sin(recoilProgress * Math.PI) : 0;
    const haulHeave = isHauling ? Math.sin(this.waterTime * 12) * 1.1 : 0;

    ctx.translate(player.x, player.y);
    ctx.rotate(player.facingAngle);

    // Inked drop shadow
    ctx.fillStyle = 'rgba(28, 20, 12, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-2, 5, player.radius * 1.15, player.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(leanForward + haulHeave, 0);
    if (isRecoiling) {
      ctx.scale(0.92, 1.07);
    }

    // Helper for pigment scale-ripple color from snout (+X) to tail (-X)
    const shiftTimer = player.modeShiftTimer || 0;
    const getScaleColor = (xPos: number): { fill: string; atWave: boolean } => {
      if (shiftTimer <= 0 || !player.modeShiftPrevColor) {
        return { fill: modeConfig.color, atWave: false };
      }
      const waveProgress = 1 - shiftTimer / 0.65; // 0 (snout) -> 1 (tail)
      const waveX = 16 - waveProgress * 44; // sweeps from +16 to -28
      const distFromWave = Math.abs(xPos - waveX);
      if (xPos >= waveX) {
        return { fill: modeConfig.color, atWave: distFromWave < 5 };
      }
      return { fill: player.modeShiftPrevColor, atWave: distFromWave < 5 };
    };

    // 1. Curled Prehensile Tail (visible behind torso; sways idle, uncurls walking, braces hauling)
    const tailSway = isMoving
      ? Math.sin(player.walkFrame * 5) * 0.18
      : isHauling
      ? 0
      : Math.sin(this.waterTime * 2.3) * 0.22;
    const tailUncurl = isMoving ? 1.18 : isHauling ? 0.88 : 1.0;

    ctx.save();
    ctx.translate(-12, 0);
    ctx.rotate(tailSway);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawTailPath = () => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        -8 * tailUncurl,
        -2,
        -15 * tailUncurl,
        -8 * tailUncurl,
        -15 * tailUncurl,
        -1
      );
      ctx.bezierCurveTo(
        -15 * tailUncurl,
        7 * tailUncurl,
        -7 * tailUncurl,
        8 * tailUncurl,
        -6 * tailUncurl,
        2
      );
    };

    drawTailPath();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 6.2;
    ctx.stroke();

    drawTailPath();
    ctx.strokeStyle = baseHide;
    ctx.lineWidth = 3.8;
    ctx.stroke();

    // Painted pigment tip on curled tail
    const tailTipColor = getScaleColor(-22).fill;
    ctx.fillStyle = tailTipColor;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-6 * tailUncurl, 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Low, Splayed 4-Clawed Stance (braces wide when hauling, strides when walking)
    const stride = isMoving ? Math.sin(player.walkFrame * 7) * 4.2 : 0;
    const haulBrace = isHauling ? 3.2 : 0;
    const legSpecs = [
      { hipX: -7, hipY: -8, footX: -8 - stride - haulBrace * 0.6, footY: -15 - haulBrace },
      { hipX: -7, hipY: 8, footX: -8 + stride - haulBrace * 0.6, footY: 15 + haulBrace },
      { hipX: 6, hipY: -8, footX: 9 + stride + haulBrace * 0.7, footY: -14 - haulBrace },
      { hipX: 6, hipY: 8, footX: 9 - stride + haulBrace * 0.7, footY: 14 + haulBrace },
    ];

    legSpecs.forEach((leg, idx) => {
      // Idle eye-rub gesture lifts front-right foot toward right eye
      let fx = leg.footX;
      let fy = leg.footY;
      if (!isMoving && !isHauling && idleTime > 1.8 && Math.floor((idleTime - 1.8) / 4.5) % 3 === 1 && idx === 3) {
        const rubCycle = Math.sin(this.waterTime * 7);
        fx = 13 + rubCycle * 1.3;
        fy = 8 + Math.cos(this.waterTime * 7) * 1.2;
      }

      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leg.hipX, leg.hipY);
      ctx.lineTo(fx, fy);
      ctx.stroke();

      ctx.strokeStyle = baseHideDark;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Zygodactyl 2-pronged chameleon mitten claw
      ctx.fillStyle = baseHide;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 3. Tapered Chameleon Body (Muted base hide)
    ctx.fillStyle = baseHide;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, -7.5);
    ctx.quadraticCurveTo(0, -11, -13, -5);
    ctx.quadraticCurveTo(-15, 0, -13, 5);
    ctx.quadraticCurveTo(0, 11, 10, 7.5);
    ctx.quadraticCurveTo(13, 0, 10, -7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Painted Dorsal Pigment Stripe & Uneven Back Crests
    const crestXs = [-10, -5.5, -1, 3.5, 7.5];
    // Painted dorsal band
    ctx.strokeStyle = getScaleColor(0).fill;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();

    // Uneven row of back crests & scale highlights
    crestXs.forEach((cx, i) => {
      const sc = getScaleColor(cx);
      const crestSize = i % 2 === 0 ? 3.2 : 2.3;
      ctx.fillStyle = sc.fill;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 2, -crestSize * 0.45);
      ctx.lineTo(cx + 0.5, -crestSize * 1.15);
      ctx.lineTo(cx + 2.4, crestSize * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (sc.atWave) {
        ctx.fillStyle = '#F7F1DF';
        ctx.beginPath();
        ctx.arc(cx, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 5. Expedition Engineer Gear: Patched strap, Rope Spool & Canvas Satchel
    // Patched diagonal leather strap
    ctx.strokeStyle = '#6E4524';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-5, -8.5);
    ctx.lineTo(4, 8.5);
    ctx.stroke();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // Stitched leather patch on strap
    ctx.fillStyle = '#A65638';
    ctx.fillRect(-1.5, -2, 4, 4);
    ctx.strokeRect(-1.5, -2, 4, 4);

    // Coiled rope spool on left flank
    ctx.fillStyle = '#734A28';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-7, -11.5, 8, 5, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#D4B67E';
    ctx.lineWidth = 1.4;
    for (let rx = -5; rx <= -1; rx += 2) {
      ctx.beginPath();
      ctx.moveTo(rx, -11);
      ctx.lineTo(rx, -7);
      ctx.stroke();
    }

    // Tiny canvas field satchel on right flank
    ctx.fillStyle = '#C4AA7D';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-8, 6.5, 9.5, 6, 1.8);
    ctx.fill();
    ctx.stroke();
    // Brass buckle
    ctx.fillStyle = '#D4AF5A';
    ctx.fillRect(-4.5, 8.5, 2.5, 2.2);

    // 6. Large Casque Head & Cheek Pigment Patch
    ctx.fillStyle = baseHide;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(7, -7);
    ctx.quadraticCurveTo(18, -8.5, 21.5, 0);
    ctx.quadraticCurveTo(18, 8.5, 7, 7);
    ctx.quadraticCurveTo(5, 0, 7, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Painted pigment cheek patches
    const headPigment = getScaleColor(13).fill;
    ctx.fillStyle = headPigment;
    ctx.beginPath();
    ctx.ellipse(12.5, -4.6, 2.8, 1.5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(12.5, 4.6, 2.8, 1.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 7. Brass Goggles pushed up on forehead casque
    ctx.strokeStyle = '#4B321C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(9, -6.5);
    ctx.lineTo(9, 6.5);
    ctx.stroke();

    [-3.3, 3.3].forEach(gy => {
      ctx.fillStyle = '#C9A14A';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(9.5, gy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DCE8E2';
      ctx.beginPath();
      ctx.arc(9.7, gy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });

    // 8. Independent Swiveling Eye Turrets (threat eye + route/task eye)
    // Idle map-scrap or gnat props
    const idleCycle = !isMoving && !isHauling && idleTime > 1.8 ? Math.floor((idleTime - 1.8) / 4.5) % 3 : -1;
    let routeTarget: Vector2D | null = null;
    if (idleCycle === 0) {
      // Checking tiny folded map scrap
      ctx.save();
      ctx.translate(22, 3);
      ctx.rotate(0.25);
      ctx.fillStyle = '#F3EAD3';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-3.5, -3, 7, 6);
      ctx.strokeRect(-3.5, -3, 7, 6);
      ctx.strokeStyle = '#B93226';
      ctx.beginPath();
      ctx.moveTo(-1.5, -1);
      ctx.lineTo(1.5, 1.5);
      ctx.moveTo(1.5, -1);
      ctx.lineTo(-1.5, 1.5);
      ctx.stroke();
      ctx.restore();
      routeTarget = {
        x: player.x + Math.cos(player.facingAngle) * 24,
        y: player.y + Math.sin(player.facingAngle) * 24,
      };
    } else if (idleCycle === 2) {
      // Tiny passing inked river gnat
      const gx = 25 + Math.cos(this.waterTime * 5) * 4;
      const gy = Math.sin(this.waterTime * 7) * 6;
      ctx.fillStyle = INK_DARK;
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243, 234, 211, 0.75)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(gx - 1, gy - 2, 2.2, 1, -0.5, 0, Math.PI * 2);
      ctx.ellipse(gx - 1, gy + 2, 2.2, 1, 0.5, 0, Math.PI * 2);
      ctx.stroke();
      const cosF = Math.cos(player.facingAngle);
      const sinF = Math.sin(player.facingAngle);
      routeTarget = {
        x: player.x + gx * cosF - gy * sinF,
        y: player.y + gx * sinF + gy * cosF,
      };
    } else if (player.targetMovePos) {
      routeTarget = player.targetMovePos;
    } else if (activeCapstan) {
      routeTarget = { x: activeCapstan.x, y: activeCapstan.y };
    }

    const isBlinking = (this.waterTime % 3.8) > 3.67 && dangerLevel < 0.5;

    const drawEyeTurret = (ey: number, worldTarget: Vector2D | null, fallbackSweep: number) => {
      ctx.fillStyle = baseHide;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(15.5, ey, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isBlinking) {
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(13, ey);
        ctx.lineTo(18, ey);
        ctx.stroke();
        return;
      }

      // Pale sclera aperture
      ctx.fillStyle = '#F7F1DF';
      ctx.beginPath();
      ctx.arc(15.5, ey, 2.5, 0, Math.PI * 2);
      ctx.fill();

      let localAngle = fallbackSweep;
      if (worldTarget) {
        const worldAngle = Math.atan2(worldTarget.y - player.y, worldTarget.x - player.x);
        localAngle = worldAngle - player.facingAngle;
      }

      const px = 15.5 + Math.cos(localAngle) * 1.1;
      const py = ey + Math.sin(localAngle) * 1.1;

      ctx.fillStyle = INK_DARK;
      if (isRecoiling || player.invulnerableTimer > 1.8) {
        // Wide surprised pupil
        ctx.beginPath();
        ctx.arc(px, py, 1.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (dangerLevel > 0.45) {
        // Narrow slit pupil when danger rises
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(localAngle);
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.75, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Left eye watches nearest threat; right eye watches route / capstan / map / insect
    drawEyeTurret(-6.5, nearestThreatPos, Math.sin(this.waterTime * 1.7) * 0.7 - 0.3);
    drawEyeTurret(6.5, routeTarget, Math.cos(this.waterTime * 1.3) * 0.6 + 0.2);

    ctx.restore();
  }

  private drawSentry(sentry: SentryEnemy, currentNoise: number) {
    const ctx = this.ctx;
    const isCanopy = sentry.variant === 'canopy';
    const gait = sentry.gaitPhase || 0;
    const earTwitch = sentry.earTwitch || 0;
    const isSuspicious = !sentry.isAlerted && sentry.suspicion > 22;
    const isAlert = sentry.isAlerted;
    ctx.save();

    // 1. Branch / Canopy Rail for Canopy Sentinels
    if (isCanopy && sentry.patrolPoints.length >= 2) {
      const pStart = sentry.patrolPoints[0];
      const pEnd = sentry.patrolPoints[sentry.patrolPoints.length - 1];
      ctx.save();
      ctx.strokeStyle = 'rgba(36, 26, 18, 0.22)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pStart.x - 16, pStart.y + 10);
      ctx.lineTo(pEnd.x + 16, pEnd.y + 10);
      ctx.stroke();

      ctx.strokeStyle = '#4B3A26';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(pStart.x - 16, pStart.y - 12);
      ctx.quadraticCurveTo((pStart.x + pEnd.x) / 2, pStart.y - 16, pEnd.x + 16, pEnd.y - 12);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Vision Cone (clean inked field of view)
    ctx.save();
    ctx.translate(sentry.x, sentry.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      sentry.visionRadius,
      sentry.facingAngle - sentry.visionAngle / 2,
      sentry.facingAngle + sentry.visionAngle / 2
    );
    ctx.closePath();
    if (isAlert) {
      ctx.fillStyle = 'rgba(185, 50, 38, 0.25)';
      ctx.strokeStyle = 'rgba(185, 50, 38, 0.55)';
    } else if (isSuspicious) {
      ctx.fillStyle = 'rgba(194, 116, 43, 0.2)';
      ctx.strokeStyle = 'rgba(194, 116, 43, 0.42)';
    } else {
      ctx.fillStyle = 'rgba(198, 175, 115, 0.13)';
      ctx.strokeStyle = 'rgba(74, 56, 40, 0.2)';
    }
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 3. Body Silhouette & Alert Stance
    ctx.save();
    ctx.translate(sentry.x, sentry.y);
    ctx.rotate(sentry.facingAngle);

    const stretchX = isAlert ? 1.14 : isSuspicious ? 0.94 : 1.0;
    const squashY = isAlert ? 0.88 : isSuspicious ? 1.04 : 1.0;
    ctx.scale(stretchX, squashY);

    // Ground/bridge drop shadow
    ctx.fillStyle = 'rgba(28, 20, 12, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, isCanopy ? 9 : 4, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Local direction toward noise source for ear & brass horn twitching
    const noiseLocalAngle =
      sentry.noiseOriginAngle !== undefined
        ? sentry.noiseOriginAngle - sentry.facingAngle
        : 0;
    const earSnap = Math.max(-0.65, Math.min(0.65, Math.sin(noiseLocalAngle) * 0.5)) *
      (0.35 + earTwitch * 0.65);

    if (isCanopy) {
      // --- CANOPY SENTINEL: Clinging branch arms, owl-like ear plumes & brass ear-trumpet ---
      const reach = Math.sin(gait) * 7;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      // Hand-over-hand reaching arms
      ctx.beginPath();
      ctx.moveTo(2, -7);
      ctx.lineTo(10 + reach, -15);
      ctx.moveTo(2, 7);
      ctx.lineTo(10 - reach, 15);
      ctx.stroke();
      ctx.strokeStyle = '#536249';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Gripping tail trailing behind
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(-22, Math.sin(gait * 0.5) * 6, -24, -4);
      ctx.stroke();
      ctx.strokeStyle = '#4B5942';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Arboreal torso
      ctx.fillStyle = isAlert ? '#8C352B' : '#536249';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-1, 0, 13, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head peering downward/forward
      ctx.fillStyle = isAlert ? '#9B3B2E' : '#637356';
      ctx.beginPath();
      ctx.arc(9, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // --- GROUND JUNGLE HOUND: Long-legged silhouette, narrow snout, leaf ear-fins & brass horn ---
      const stride = Math.sin(gait) * (isAlert ? 6.5 : 4.5);
      const houndLegs = [
        [-10, -7, -12 - stride, -15],
        [-10, 7, -12 + stride, 15],
        [6, -6, 8 + stride, -14],
        [6, 6, 8 - stride, 14],
      ];
      houndLegs.forEach(([hx, hy, fx, fy]) => {
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.strokeStyle = '#4F4235';
        ctx.lineWidth = 2.1;
        ctx.stroke();
      });

      // Whip tail (stiff straight back when alert, gently curved on patrol)
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(-22, isAlert ? 0 : Math.sin(this.waterTime * 4) * 3, -26, isAlert ? 0 : 2);
      ctx.stroke();

      // Lean hound torso with tucked waist
      ctx.fillStyle = isAlert ? '#94372B' : '#736250';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-15, -4);
      ctx.quadraticCurveTo(-6, -9.5, 4, -8.5);
      ctx.quadraticCurveTo(12, -6, 12, 0);
      ctx.quadraticCurveTo(12, 6, 4, 8.5);
      ctx.quadraticCurveTo(-6, 9.5, -15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dorsal spine ridge marks
      ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
      ctx.lineWidth = 1.2;
      for (let rx = -10; rx <= 2; rx += 4) {
        ctx.beginPath();
        ctx.moveTo(rx, -2.5);
        ctx.lineTo(rx + 2, 2.5);
        ctx.stroke();
      }

      // Narrow pointed snout
      ctx.fillStyle = isAlert ? '#A13E31' : '#806E5B';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(9, -6);
      ctx.lineTo(24, -2.2);
      ctx.quadraticCurveTo(26, 0, 24, 2.2);
      ctx.lineTo(9, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dark nose tip
      ctx.fillStyle = INK_DARK;
      ctx.beginPath();
      ctx.arc(24.2, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Leaf-like ear fins (shared signature sensory feature, twitching forward when suspicious/noisy)
    const earForward = isAlert ? 0.45 : isSuspicious ? 0.35 : 0;
    const earTwitchOsc = (earTwitch > 0.2 || isSuspicious) ? Math.sin(this.waterTime * 18) * 0.14 : 0;

    [-1, 1].forEach(side => {
      ctx.save();
      ctx.translate(isCanopy ? 7 : 10, side * 5.5);
      ctx.rotate(side * (-0.55 + earForward) + earSnap + earTwitchOsc * side);
      ctx.fillStyle = '#4B6642';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(5, side * 5, 11, side * 3.5);
      ctx.quadraticCurveTo(6, -side * 1.5, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Small brass listening horn mounted beside collar/head, turning toward sound
    ctx.save();
    ctx.translate(isCanopy ? 8 : 11, -7.2);
    ctx.rotate(earSnap - 0.15);
    ctx.fillStyle = '#C9A14A';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(6, -3.2);
    ctx.lineTo(6, 2.2);
    ctx.lineTo(-2, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Snout eyes
    const eyeX = isCanopy ? 12.5 : 15;
    const eyeY = isCanopy ? 3 : 2.8;
    ctx.fillStyle = isAlert ? '#F59E0B' : isSuspicious ? '#E5A93B' : '#EAE0C8';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(eyeX, -eyeY, 2.1, 0, Math.PI * 2);
    ctx.arc(eyeX, eyeY, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inked acoustic arcs right near snout/listening horn when hearing noise
    if (currentNoise > 14 || isSuspicious || isAlert) {
      const arcCount = isAlert || currentNoise > 65 ? 3 : currentNoise > 35 || isSuspicious ? 2 : 1;
      const arcOriginX = isCanopy ? 16 : 24;
      ctx.strokeStyle = isAlert
        ? 'rgba(185, 50, 38, 0.85)'
        : isSuspicious
        ? 'rgba(194, 116, 43, 0.85)'
        : 'rgba(63, 121, 130, 0.72)';
      ctx.lineWidth = 1.6;
      for (let a = 0; a < arcCount; a++) {
        const r = 7 + a * 5 + ((this.waterTime * 12) % 4);
        ctx.beginPath();
        ctx.arc(arcOriginX, 0, r, -0.55, 0.55);
        ctx.stroke();
      }
    }

    ctx.restore();

    // 4. Inked Journal Suspicion Flag
    if (sentry.suspicion > 5) {
      ctx.save();
      const barW = 34;
      const barH = 5;
      const barX = sentry.x - barW / 2;
      const barY = sentry.y - 28;

      ctx.fillStyle = PAPER_BASE;
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);

      const fillW = (sentry.suspicion / 100) * barW;
      ctx.fillStyle = isAlert ? '#B93226' : '#C2742B';
      ctx.fillRect(barX, barY, fillW, barH);

      ctx.font = 'bold 13px "Fraunces", Georgia, serif';
      ctx.fillStyle = isAlert ? '#B93226' : INK_DARK;
      ctx.textAlign = 'center';
      ctx.fillText(isAlert ? '!' : '?', sentry.x, barY - 4);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPredator(predator: CamouflagePredator, player: Player) {
    const ctx = this.ctx;
    const dangerRatio = Math.min(1, predator.dangerMeter / 100);
    const isRoot = predator.camouflageType !== 'lilypad';
    const lungeT = (predator.lungeTimer || 0) / 0.45;
    const lungeOffset = lungeT > 0 ? Math.sin(lungeT * Math.PI) * 20 : 0;
    const lungeAngle = predator.lungeAngle ?? Math.atan2(player.y - predator.y, player.x - predator.x);
    const angleToPlayer = Math.atan2(player.y - predator.y, player.x - predator.x);
    ctx.save();

    // 1. Subtle perimeter ring only during HUNTING or rising danger (hidden while sleeping)
    if (predator.state === 'HUNTING' || predator.dangerMeter > 25) {
      ctx.beginPath();
      ctx.arc(predator.x, predator.y, predator.detectionRadius, 0, Math.PI * 2);
      ctx.strokeStyle =
        predator.state === 'HUNTING'
          ? 'rgba(185, 50, 38, 0.42)'
          : 'rgba(194, 116, 43, 0.28)';
      ctx.lineWidth = predator.state === 'HUNTING' ? 1.8 : 1.2;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const drawX = predator.x + Math.cos(lungeAngle) * lungeOffset;
    const drawY = predator.y + Math.sin(lungeAngle) * lungeOffset;
    ctx.translate(drawX, drawY);

    // Physical danger quiver when watchful/hunting or danger rises
    if (predator.state !== 'SLEEPING' || dangerRatio > 0.1) {
      const quiverMag = 0.6 + dangerRatio * 1.8;
      ctx.translate(Math.sin(this.waterTime * 18) * quiverMag, 0);
    }

    const spreadFactor = predator.state === 'SLEEPING' ? 0 : predator.state === 'WATCHFUL' ? 0.25 : 0.6 + dangerRatio * 0.5;

    // 2. Emerging claws as danger rises
    if (spreadFactor > 0.3) {
      const clawReach = (spreadFactor - 0.25) * 14;
      ctx.strokeStyle = INK_DARK;
      ctx.fillStyle = '#332419';
      ctx.lineWidth = 1.4;
      [-0.75, -0.35, 0.35, 0.75].forEach(ca => {
        const a = angleToPlayer + ca;
        const bx = Math.cos(a) * (predator.radius - 4);
        const by = Math.sin(a) * (predator.radius - 4);
        const tx = Math.cos(a) * (predator.radius + clawReach);
        const ty = Math.sin(a) * (predator.radius + clawReach);
        ctx.beginPath();
        ctx.moveTo(bx - Math.sin(a) * 2.5, by + Math.cos(a) * 2.5);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + Math.sin(a) * 2.5, by - Math.cos(a) * 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    if (isRoot) {
      // --- CAMOUFLAGE VARIANT A: Knotted Riverbank Root Mound with Bark Scales ---
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + 0.3;
        const lift = spreadFactor * 0.22 * (i % 2 === 0 ? 1 : -1);
        ctx.save();
        ctx.rotate(a + lift);
        ctx.fillStyle = i % 2 === 0 ? '#5C452F' : '#4A3623';
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(predator.radius * 0.45, -7);
        ctx.quadraticCurveTo(predator.radius * 0.95, -9, predator.radius + 11, -1);
        ctx.quadraticCurveTo(predator.radius * 0.9, 9, predator.radius * 0.45, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Central knotted bark mound
      ctx.fillStyle = '#533E2A';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, predator.radius * 0.96, predator.radius * 0.82, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bark grain ridges & moss patches
      ctx.strokeStyle = 'rgba(30, 20, 12, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-8, -4, 14, 0.4, 2.2);
      ctx.moveTo(6, -16);
      ctx.quadraticCurveTo(14, -4, 8, 16);
      ctx.stroke();

      ctx.fillStyle = '#4B6F42';
      ctx.beginPath();
      ctx.ellipse(-12, 10, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(11, -11, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // --- CAMOUFLAGE VARIANT B: Floating Water-Lily Pads & Moss-Covered Stone ---
      const padAngles = [0.2, 1.6, 2.9, 4.3, 5.4];
      padAngles.forEach((a, i) => {
        const push = spreadFactor * 6;
        const px = Math.cos(a) * (predator.radius * 0.58 + push);
        const py = Math.sin(a) * (predator.radius * 0.58 + push);
        const r = i % 2 === 0 ? 17 : 14;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#4B7447' : '#3C623B';
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0.35, Math.PI * 1.85);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Central moss-draped river stone
      ctx.fillStyle = '#6E6B5C';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, predator.radius * 0.78, predator.radius * 0.68, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Moss cap on boulder
      ctx.fillStyle = '#4F7747';
      ctx.beginPath();
      ctx.ellipse(-3, -6, predator.radius * 0.52, predator.radius * 0.34, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Lotus buds shifting color with state
      ctx.fillStyle =
        predator.state === 'HUNTING'
          ? '#B93226'
          : predator.state === 'WATCHFUL'
          ? '#C2742B'
          : '#DF9A8E';
      [[-18, 12], [17, -13]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // 3. Inflating Throat Pouch & Snapping Jaws Tell as Danger Rises
    if (dangerRatio > 0.15 || lungeT > 0) {
      const pouchSize = 5 + dangerRatio * 7 + Math.sin(this.waterTime * 10) * 1.5;
      ctx.fillStyle = dangerRatio > 0.65 ? '#A83B2C' : '#9B653A';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 12, pouchSize * 1.25, pouchSize * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (lungeT > 0) {
      ctx.save();
      ctx.rotate(lungeAngle);
      ctx.fillStyle = '#EDE2C8';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.3;
      for (let f = -1; f <= 1; f += 2) {
        ctx.beginPath();
        ctx.moveTo(predator.radius - 4, f * 9);
        ctx.lineTo(predator.radius + 11, f * 4);
        ctx.lineTo(predator.radius - 2, f * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Eyes as the Primary Warning Telegraph
    // SLEEPING -> closed seam; WATCHFUL -> ONE eye cracks open w/ amber glint; HUNTING -> BOTH eyes track player
    const eyeSpread = 11;
    [-eyeSpread, eyeSpread].forEach((ox, idx) => {
      const isClosedInWatchful = predator.state === 'WATCHFUL' && idx === 1;
      if (predator.eyeOpenAmount <= 0.05 || isClosedInWatchful) {
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ox - 5, -1);
        ctx.quadraticCurveTo(ox, 2.5, ox + 5, -1);
        ctx.stroke();
      } else {
        const openAmt = predator.state === 'WATCHFUL' ? Math.min(0.5, predator.eyeOpenAmount * 1.2) : predator.eyeOpenAmount;
        const eyeHeight = 8 * openAmt;

        ctx.fillStyle = INK_DARK;
        ctx.beginPath();
        ctx.ellipse(ox, -1, 6.4, Math.max(1.6, eyeHeight + 1.1), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = predator.state === 'HUNTING' ? '#DC3F30' : '#E59C34';
        ctx.beginPath();
        ctx.ellipse(ox, -1, 4.9, Math.max(1.1, eyeHeight * 0.8), 0, 0, Math.PI * 2);
        ctx.fill();

        // Tracking slit pupil follows player position
        const lookX = predator.state === 'HUNTING' ? Math.cos(angleToPlayer) * 1.8 : 0;
        const lookY = predator.state === 'HUNTING' ? Math.sin(angleToPlayer) * 1.4 : 0;
        ctx.fillStyle = INK_DARK;
        ctx.beginPath();
        ctx.ellipse(ox + lookX, -1 + lookY, 1.35, Math.max(1, eyeHeight * 0.78), 0, 0, Math.PI * 2);
        ctx.fill();

        // Faint amber/ivory eye glint
        ctx.fillStyle = '#FFF5D6';
        ctx.beginPath();
        ctx.arc(ox - 1.5, -2, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 5. Inked Danger Bar (only shown when actively threatened)
    if (predator.state !== 'SLEEPING' || predator.dangerMeter > 0) {
      const barW = 42;
      const barH = 5;
      const barX = -barW / 2;
      const barY = -predator.radius - 15;

      if (predator.dangerMeter > 0) {
        ctx.fillStyle = PAPER_BASE;
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.2;
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);

        const fillW = (predator.dangerMeter / 100) * barW;
        ctx.fillStyle = predator.dangerMeter > 60 ? '#B93226' : '#C2742B';
        ctx.fillRect(barX, barY, fillW, barH);
      }

      ctx.fillStyle = predator.state === 'HUNTING' ? '#B93226' : '#8A5218';
      ctx.font = 'bold 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(predator.state === 'HUNTING' ? 'EYES OPEN!' : 'STIRRING', 0, barY - 4);
    }

    ctx.restore();
  }

  private drawParticles(particles: Particle[]) {
    const ctx = this.ctx;
    ctx.save();

    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.type === 'steam') {
        ctx.fillStyle = 'rgba(244, 236, 216, 0.8)';
        ctx.strokeStyle = INK_FAINT;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'sound_wave') {
        ctx.strokeStyle = INK_MID;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    ctx.restore();
  }

  private drawJournalFrameVines() {
    const ctx = this.ctx;
    ctx.save();

    // Swaying inked hanging vines along upper margin
    ctx.strokeStyle = '#2F4E32';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 9; i++) {
      const vx = i * 145 + 60;
      const len = 34 + (i % 3) * 18;
      const sway = Math.sin(this.waterTime * 1.2 + i) * 4;

      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + sway, len * 0.5, vx + sway * 1.4, len);
      ctx.stroke();

      ctx.fillStyle = '#487043';
      ctx.beginPath();
      ctx.ellipse(vx + sway * 1.4, len, 4.5, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
