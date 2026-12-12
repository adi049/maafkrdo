/**
 * Romantic Typography Story Engine
 * Pure HTML5 Canvas + Vanilla JavaScript (Zero frameworks, GitHub Pages ready)
 *
 * Sequence:
 *  Scene 1 (0.0s – 6.8s)  : Full-screen "I'm Sorry" white typography tapestry & floating words
 *  Scene 2 (6.8s – 13.0s) : Smooth convergence into a monumental capital letter "I" made of "I'm Sorry"
 *  Scene 3 (13.0s – 20.5s): Word-by-word rose-pink heart densely woven from "I'm Sorry" with glow & pulse
 *  Scene 4 (20.5s – 28.0s): Seamless blossom into a close-up realistic pink/crimson rose slowly zooming out
 *  Scene 5 (28.0s – 38.8s): Exact reference photograph emerging from thousands of tiny "I Love You" words
 *  Finale  (38.8s+)       : Living portrait framed by a subtle glowing pink heart & floating "I Love You" whispers
 */

(function () {
  'use strict';

  const PHOTO_PATH = './assets/photo.webp';

  // Timeline milestones (in seconds)
  const TIMELINE = {
    S1_START: 0.0,
    S1_END: 6.8,
    S2_START: 6.8,
    S2_END: 13.0,
    S3_START: 13.0,
    S3_END: 20.5,
    S4_START: 20.5,
    S4_END: 28.0,
    S5_START: 28.0,
    S5_END: 38.8,
  };

  const SCENE_STARTS = [
    TIMELINE.S1_START,
    TIMELINE.S2_START,
    TIMELINE.S3_START,
    TIMELINE.S4_START,
    TIMELINE.S5_START,
  ];

  const WHISPERS = [
    'Every word begins with I\u2019m Sorry\u2026',
    'I\u2026',
    'Every apology woven from my heart\u2026',
    'A rose for every moment you deserve beauty\u2026',
    'Thousands of tiny \u201CI Love You\u201D words\u2014all forming you.',
    'Forever & always \u00B7 I Love You',
  ];

  // DOM Elements
  const canvas = document.getElementById('sceneCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const preloader = document.getElementById('preloader');
  const preloaderText = document.getElementById('preloaderText');
  const hud = document.getElementById('hud');
  const whisperEl = document.getElementById('sceneWhisper');
  const sceneDots = Array.from(document.querySelectorAll('.scene-dot'));
  const replayBtn = document.getElementById('replayBtn');
  const inspectBtn = document.getElementById('inspectBtn');
  const inspectBtnLabel = document.getElementById('inspectBtnLabel');

  // Viewport & animation state
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 3);
  let isMobile = vw < 720;

  let elapsed = 0;
  let lastFrameTime = 0;
  let running = false;
  let activeWhisperIndex = -1;
  let inspectZoomActive = false;
  let currentInspectZoom = 1.0;
  let pointer = { x: 0.5, y: 0.5, active: false };
  let idleTimer = null;

  // Preloaded & pre-baked visual assets
  let referenceImg = null;
  let imgAspect = 16 / 9;
  let sorryWhiteStamps = [];
  let sorryPinkStamps = [];
  let loveStamps = [];
  let roseCanvas = null;
  let portraitCanvas = null;
  let portraitTextOnlyCanvas = null;
  let portraitGlowCanvas = null;

  // Scene geometry & particle pools
  let ambientMotes = [];
  let bgSorryGrid = [];
  let particles = [];
  let rosePetalsDrift = [];
  let finaleFloaters = [];

  // Math helpers
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  function easeInOutQuint(t) {
    return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
  }

  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ============================================================================
  // 1. ASSET PRELOADING & FONT READINESS
  // ============================================================================
  function preloadPhoto(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        try {
          if (img.decode) await img.decode();
        } catch (_) {}
        resolve(img);
      };
      img.onerror = () => reject(new Error('Failed to load ' + src));
      img.src = src;
    });
  }

  async function waitForFonts() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 1400)),
        ]);
      } catch (_) {}
    }
  }

  // ============================================================================
  // 2. CRISP GLYPH STAMP CACHES (Genuine Canvas Typography at 60fps)
  // ============================================================================
  function createWordStamp(text, fontSpec, fillStyle, glowColor, glowBlur) {
    const scale = 2;
    const probe = document.createElement('canvas');
    const pCtx = probe.getContext('2d');
    pCtx.font = fontSpec;
    const metrics = pCtx.measureText(text);
    const pad = Math.ceil((glowBlur || 2) + 6);
    const logicalW = Math.ceil(metrics.width) + pad * 2;
    const fontPxMatch = fontSpec.match(/(\d+(?:\.\d+)?)px/);
    const fontPx = fontPxMatch ? parseFloat(fontPxMatch[1]) : 14;
    const logicalH = Math.ceil(fontPx * 1.48) + pad * 2;

    const c = document.createElement('canvas');
    c.width = logicalW * scale;
    c.height = logicalH * scale;
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.font = fontSpec;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (glowColor && glowBlur) {
      g.shadowColor = glowColor;
      g.shadowBlur = glowBlur;
    }
    g.fillStyle = fillStyle;
    g.fillText(text, logicalW / 2, logicalH / 2);

    return {
      canvas: c,
      w: logicalW,
      h: logicalH,
      fontPx,
    };
  }

  function buildWordStampCaches() {
    sorryWhiteStamps = [
      createWordStamp("I'm Sorry", '500 9px "Cormorant Garamond", Georgia, serif', '#f5eef2', null, 0),
      createWordStamp("I'm Sorry", '600 10.5px "Cormorant Garamond", Georgia, serif', '#ffffff', 'rgba(255,255,255,0.28)', 3),
      createWordStamp("I'm Sorry", 'italic 600 13.5px "Cormorant Garamond", Georgia, serif', '#fff9fc', 'rgba(255,230,240,0.38)', 5),
      createWordStamp("I'm Sorry", '600 17px "Cormorant Garamond", Georgia, serif', '#ffffff', 'rgba(255,240,246,0.45)', 7),
      createWordStamp("I'm Sorry", 'italic 600 22px "Cormorant Garamond", Georgia, serif', '#ffffff', 'rgba(255,215,232,0.52)', 9),
    ];

    sorryPinkStamps = [
      createWordStamp("I'm Sorry", '600 9.5px "Cormorant Garamond", Georgia, serif', '#ff3b7f', 'rgba(255,46,120,0.55)', 5),
      createWordStamp("I'm Sorry", '600 10px "Cormorant Garamond", Georgia, serif', '#ff6fa3', 'rgba(255,92,151,0.5)', 5),
      createWordStamp("I'm Sorry", 'italic 600 10.5px "Cormorant Garamond", Georgia, serif', '#ff9ec2', 'rgba(255,130,178,0.5)', 5),
      createWordStamp("I'm Sorry", '600 11px "Cormorant Garamond", Georgia, serif', '#ffd0e2', 'rgba(255,165,202,0.6)', 6),
    ];

    loveStamps = [
      createWordStamp('I Love You', '600 10.5px "Cormorant Garamond", Georgia, serif', '#ff699e', 'rgba(255,92,151,0.52)', 5),
      createWordStamp('I Love You', 'italic 600 13px "Cormorant Garamond", Georgia, serif', '#ffb3cf', 'rgba(255,140,184,0.58)', 7),
      createWordStamp('I Love You', '600 15.5px "Cormorant Garamond", Georgia, serif', '#ffe6f0', 'rgba(255,180,210,0.62)', 8),
      createWordStamp('I Love You', 'italic 600 18.5px "Cormorant Garamond", Georgia, serif', '#ff4d8b', 'rgba(255,70,136,0.62)', 9),
    ];
  }

  // ============================================================================
  // 3. SCENE GEOMETRY GENERATORS (1,000+ GENUINE REPEATED TEXT PARTICLES)
  // ============================================================================
  function buildSceneFormations() {
    const rng = createRng(20261208);
    isMobile = vw < 720;

    // 3A. Ambient stardust motes
    ambientMotes = [];
    const moteCount = isMobile ? 45 : 80;
    for (let i = 0; i < moteCount; i++) {
      ambientMotes.push({
        x: rng() * vw,
        y: rng() * vh,
        r: 0.7 + rng() * 1.7,
        vx: (rng() - 0.5) * 7,
        vy: -4 - rng() * 9,
        alpha: 0.12 + rng() * 0.32,
        phase: rng() * Math.PI * 2,
      });
    }

    // 3B. Scene 1 Dense Full-Screen Carpet of "I'm Sorry"
    bgSorryGrid = [];
    const cellW = isMobile ? 48 : 56;
    const cellH = isMobile ? 14 : 16;
    const cols = Math.ceil(vw / cellW) + 2;
    const rows = Math.ceil(vh / cellH) + 2;
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const maxDist = Math.hypot(cx, cy) || 1;

    for (let r = -1; r < rows; r++) {
      const rowShift = (r % 2) * (cellW * 0.5);
      for (let c = -1; c < cols; c++) {
        const bx = c * cellW + rowShift + (rng() - 0.5) * 12;
        const by = r * cellH + (rng() - 0.5) * 4;
        const distNorm = Math.hypot(bx - cx, by - cy) / maxDist;
        const stampIdx = rng() < 0.48 ? 0 : rng() < 0.76 ? 1 : rng() < 0.92 ? 2 : 3;
        bgSorryGrid.push({
          x: bx,
          y: by,
          stampIdx,
          appearAt: 0.12 + distNorm * 2.0 + rng() * 2.2,
          ampX: 2.2 + rng() * 5.0,
          ampY: 1.8 + rng() * 4.0,
          freq: 0.7 + rng() * 1.1,
          phase: rng() * Math.PI * 2,
          baseAlpha: 0.48 + rng() * 0.48,
        });
      }
    }

    // 3C. Monumental Capital Letter "I" (~950–1,150 tiny "I'm Sorry" words!)
    const letterTargets = generateCapitalITargets();

    // 3D. Densely Woven Symmetrical Pink Heart matching exact particle count!
    const heartTargets = generateHeartTargets(letterTargets.length);

    // 3E. Portrait Convergence Landmarks for Scene 5 kinetic particles
    const portraitRect = getPortraitFitRect(1.0);

    const count = letterTargets.length;
    particles = new Array(count);

    for (let i = 0; i < count; i++) {
      const lt = letterTargets[i];
      const ht = heartTargets[i];

      const s1x = rng() * vw;
      const s1y = rng() * vh;
      const s1StampIdx = rng() < 0.34 ? 0 : rng() < 0.66 ? 1 : rng() < 0.87 ? 2 : rng() < 0.96 ? 3 : 4;

      const angle = rng() * Math.PI * 2;
      const rad = 0.1 + rng() * 0.44;
      const p5x = portraitRect.cx + Math.cos(angle) * portraitRect.w * rad;
      const p5y = portraitRect.cy + Math.sin(angle) * portraitRect.h * rad;

      particles[i] = {
        s1x,
        s1y,
        s1Appear: 0.06 + rng() * 4.0,
        s1StampIdx,
        driftAx: 5 + rng() * 13,
        driftAy: 4 + rng() * 11,
        driftFreq: 0.55 + rng() * 1.0,
        phase: rng() * Math.PI * 2,

        ix: lt.x,
        iy: lt.y,
        iScale: lt.scale,
        iDelay: lt.delay,

        hx: ht.x,
        hy: ht.y,
        hScale: ht.scale,
        hOrder: ht.order,
        hPinkIdx: ht.pinkIdx,

        spiralAngle: Math.atan2(ht.y - vh * 0.475, ht.x - vw * 0.5),
        spiralRadius: Math.hypot(ht.x - vw * 0.5, ht.y - vh * 0.475),
        p5x,
        p5y,
        loveIdx: i % loveStamps.length,
      };
    }

    // 3F. Scene 4 Floating Rose Petals
    rosePetalsDrift = [];
    const petalCount = isMobile ? 22 : 34;
    for (let i = 0; i < petalCount; i++) {
      rosePetalsDrift.push({
        x: rng() * vw,
        y: rng() * vh,
        size: 6 + rng() * 13,
        vx: -11 + rng() * 22,
        vy: 14 + rng() * 26,
        rot: rng() * Math.PI * 2,
        vRot: (rng() - 0.5) * 1.3,
        hueShift: rng(),
        alpha: 0.22 + rng() * 0.42,
      });
    }

    // 3G. Finale Ambient Floating "I Love You" Whispers around the outer composition
    finaleFloaters = [];
    const floaterCount = isMobile ? 32 : 54;
    for (let i = 0; i < floaterCount; i++) {
      const seedRatio = i / floaterCount;
      const angle = seedRatio * Math.PI * 2 + (rng() - 0.5) * 0.35;
      finaleFloaters.push({
        baseAngle: angle,
        rx: vw * (0.38 + rng() * 0.11),
        ry: vh * (0.37 + rng() * 0.1),
        speed: (0.04 + rng() * 0.055) * (rng() < 0.5 ? 1 : -1),
        bobAmp: 5 + rng() * 11,
        bobFreq: 0.45 + rng() * 0.8,
        phase: rng() * Math.PI * 2,
        stampIdx: Math.floor(rng() * loveStamps.length),
        scale: (isMobile ? 0.56 : 0.7) + rng() * 0.36,
        alpha: 0.28 + rng() * 0.48,
      });
    }
  }

  /**
   * Generates ~900–1,100 tightly packed tiny "I'm Sorry" positions forming a classic
   * monumental Roman Capital Letter "I" (top serif bar, central pillar, bottom serif bar).
   */
  function generateCapitalITargets() {
    const rng = createRng(99173);
    const cx = vw * 0.5;
    const cy = vh * 0.475;

    const totalH = Math.min(vh * 0.68, isMobile ? vw * 1.08 : vw * 0.54);
    const barW = Math.min(vw * 0.68, totalH * 0.58);
    const barH = totalH * 0.145;
    const stemW = Math.max(barW * 0.31, isMobile ? 68 : 112);

    const topY = cy - totalH * 0.5;
    const botY = cy + totalH * 0.5;

    // Dense micro-rows so 900–1,100 tiny "I'm Sorry" words build the letter "I" AND fuel Scene 3's heart!
    const wordStepX = isMobile ? 19.5 : 23.5;
    const rowStepY = isMobile ? 6.4 : 6.8;
    const baseScale = isMobile ? 0.5 : 0.6;

    const targets = [];
    const numRows = Math.max(36, Math.round(totalH / rowStepY));

    for (let r = 0; r <= numRows; r++) {
      const y = topY + (r / numRows) * totalH;
      const inTopBar = y <= topY + barH;
      const inBotBar = y >= botY - barH;

      let halfW = stemW * 0.5;
      if (inTopBar || inBotBar) {
        halfW = barW * 0.5;
      } else {
        const distTop = y - (topY + barH);
        const distBot = botY - barH - y;
        const bracketZone = barH * 0.5;
        if (distTop < bracketZone) {
          const t = 1 - distTop / bracketZone;
          halfW += t * t * (barW * 0.13);
        } else if (distBot < bracketZone) {
          const t = 1 - distBot / bracketZone;
          halfW += t * t * (barW * 0.13);
        }
      }

      const rowWidth = halfW * 2;
      const cols = Math.max(3, Math.round(rowWidth / wordStepX));
      const actualStep = cols > 1 ? (rowWidth - wordStepX * 0.5) / (cols - 1) : 0;
      const startX = cols > 1 ? cx - (rowWidth - wordStepX * 0.5) * 0.5 : cx;

      for (let c = 0; c < cols; c++) {
        const x = startX + c * actualStep;
        const normY = (y - topY) / totalH;
        targets.push({
          x,
          y,
          scale: baseScale,
          delay: normY * 0.35 + rng() * 0.18,
        });
      }
    }

    return targets;
  }

  /**
   * Generates ~900–1,100 densely packed "I'm Sorry" positions forming a lush, symmetrical
   * Giant Pink Heart, ordered so it visibly draws itself word-by-word from the top cleft
   * around both lobes and across every interior row!
   */
  function generateHeartTargets(desiredCount) {
    const cx = vw * 0.5;
    const cy = vh * 0.47;
    const heartSpan = Math.min(vw * (isMobile ? 0.84 : 0.54), vh * 0.65);
    const unit = heartSpan / 34;

    function heartPoint(t, scaleMul) {
      const s = scaleMul * unit;
      const sint = Math.sin(t);
      const x = 16 * sint * sint * sint;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return {
        x: cx + x * s,
        y: cy + (y - 1.8) * s,
      };
    }

    const poly = [];
    const polySteps = 200;
    for (let i = 0; i < polySteps; i++) {
      poly.push(heartPoint((i / polySteps) * Math.PI * 2, 1.0));
    }

    function insideHeart(px, py, shrink) {
      const sx = cx + (px - cx) / shrink;
      const sy = cy + (py - cy) / shrink;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x, yi = poly[i].y;
        const xj = poly[j].x, yj = poly[j].y;
        const intersect = yi > sy !== yj > sy && sx < ((xj - xi) * (sy - yi)) / (yj - yi + 1e-7) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    }

    // 1. Crisp outer contour traced word-by-word symmetrically from top cleft to bottom tip
    const contourBudget = Math.min(Math.floor(desiredCount * 0.17), 180);
    const halfContour = Math.floor(contourBudget / 2);
    const contourPoints = [];

    for (let i = 0; i < halfContour; i++) {
      const u = i / Math.max(1, halfContour - 1);
      const pR = heartPoint(u * Math.PI, 1.0);
      contourPoints.push({
        x: pR.x,
        y: pR.y,
        order: u * 0.34,
        pinkIdx: 0,
        scale: isMobile ? 0.56 : 0.68,
      });

      if (i > 0 && i < halfContour - 1) {
        const pL = heartPoint(-u * Math.PI, 1.0);
        contourPoints.push({
          x: pL.x,
          y: pL.y,
          order: u * 0.34 + 0.002,
          pinkIdx: 0,
          scale: isMobile ? 0.56 : 0.68,
        });
      }
    }

    // 2. Dense horizontal typography rows filling 100% of the heart interior
    const neededInterior = Math.max(120, desiredCount - contourPoints.length);
    const minY = cy - 16.5 * unit;
    const maxY = cy + 16.5 * unit;
    const minX = cx - 16.8 * unit;
    const maxX = cx + 16.8 * unit;

    const approxArea = heartSpan * heartSpan * 0.66;
    const aspectWord = 3.05;
    let stepY = Math.sqrt(approxArea / neededInterior / aspectWord);
    let stepX = stepY * aspectWord;

    let interiorCandidates = [];
    for (let pass = 0; pass < 8; pass++) {
      interiorCandidates = [];
      let rowIdx = 0;
      for (let y = minY; y <= maxY; y += stepY) {
        const offset = (rowIdx % 2) * (stepX * 0.5);
        for (let x = minX + offset; x <= maxX; x += stepX) {
          if (insideHeart(x, y, 0.945)) {
            const normY = invLerp(minY, maxY, y);
            const normX = invLerp(minX, maxX, x);
            const distCenter = Math.hypot((x - cx) / (15.5 * unit), (y - cy) / (14.5 * unit));
            const pinkIdx = distCenter > 0.8 ? 0 : distCenter > 0.54 ? 1 : distCenter > 0.28 ? 2 : 3;
            interiorCandidates.push({
              x,
              y,
              order: 0.18 + normY * 0.74 + normX * 0.08,
              pinkIdx,
              scale: isMobile ? 0.54 : 0.65,
            });
          }
        }
        rowIdx++;
      }
      const ratio = interiorCandidates.length / neededInterior;
      if (ratio >= 1.0 && ratio <= 1.12) break;
      const adjust = Math.sqrt(Math.max(0.1, ratio / 1.04));
      stepX *= adjust;
      stepY *= adjust;
    }

    // Evenly subsample interiorCandidates so every particle has a unique position
    const selectedInterior = [];
    for (let i = 0; i < neededInterior; i++) {
      const idx = Math.min(
        interiorCandidates.length - 1,
        Math.floor((i / neededInterior) * interiorCandidates.length)
      );
      selectedInterior.push(interiorCandidates[idx]);
    }

    const combined = contourPoints.concat(selectedInterior);
    combined.sort((a, b) => a.order - b.order);

    const finalTargets = new Array(desiredCount);
    for (let i = 0; i < desiredCount; i++) {
      const pt = combined[Math.min(combined.length - 1, i)];
      finalTargets[i] = {
        x: pt.x,
        y: pt.y,
        scale: pt.scale,
        order: i / Math.max(1, desiredCount - 1),
        pinkIdx: pt.pinkIdx,
      };
    }

    return finalTargets;
  }

  // ============================================================================
  // 4. SCENE 4 REALISTIC BOTANICAL VELVET ROSE (Natural 3D Shading & Soft Petals)
  // ============================================================================
  function buildRealisticRoseCanvas() {
    const W = 1100;
    const H = 1400;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    const bloomCx = W * 0.5;
    const bloomCy = H * 0.405;

    // 4.1 Warm subsurface ambient glow behind the bloom
    const aura = g.createRadialGradient(bloomCx, bloomCy, 15, bloomCx, bloomCy, 470);
    aura.addColorStop(0, 'rgba(245, 52, 115, 0.26)');
    aura.addColorStop(0.55, 'rgba(135, 14, 54, 0.1)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = aura;
    g.fillRect(0, 0, W, H);

    // 4.2 Realistic Shaded Stem & Thorns
    g.save();
    g.beginPath();
    g.moveTo(bloomCx - 3, bloomCy + 185);
    g.bezierCurveTo(bloomCx - 26, bloomCy + 420, bloomCx + 22, bloomCy + 645, bloomCx - 14, H - 45);
    g.lineWidth = 20;
    g.lineCap = 'round';
    const stemGrad = g.createLinearGradient(bloomCx - 24, 0, bloomCx + 20, 0);
    stemGrad.addColorStop(0, '#0a190f');
    stemGrad.addColorStop(0.36, '#23472c');
    stemGrad.addColorStop(0.66, '#48734f');
    stemGrad.addColorStop(1, '#102215');
    g.strokeStyle = stemGrad;
    g.stroke();

    const upperBlush = g.createLinearGradient(0, bloomCy + 185, 0, bloomCy + 420);
    upperBlush.addColorStop(0, 'rgba(124, 22, 54, 0.55)');
    upperBlush.addColorStop(1, 'rgba(124, 22, 54, 0)');
    g.strokeStyle = upperBlush;
    g.stroke();

    const thorns = [
      { x: bloomCx - 14, y: bloomCy + 355, dir: -1 },
      { x: bloomCx + 4, y: bloomCy + 495, dir: 1 },
      { x: bloomCx - 4, y: bloomCy + 650, dir: -1 },
    ];
    thorns.forEach((th) => {
      g.beginPath();
      g.moveTo(th.x, th.y - 8);
      g.quadraticCurveTo(th.x + th.dir * 16, th.y + 2, th.x + th.dir * 20, th.y + 10);
      g.quadraticCurveTo(th.x + th.dir * 7, th.y + 8, th.x, th.y + 9);
      g.closePath();
      g.fillStyle = '#42222c';
      g.fill();
    });
    g.restore();

    // 4.3 Botanical Rose Leaves
    function drawRoseLeaf(ox, oy, angle, len, wid, flip) {
      g.save();
      g.translate(ox, oy);
      g.rotate(angle);
      if (flip) g.scale(1, -1);

      g.beginPath();
      g.moveTo(-12, 0);
      g.lineTo(8, 0);
      g.strokeStyle = '#2d5035';
      g.lineWidth = 3.5;
      g.stroke();

      g.save();
      g.shadowColor = 'rgba(0, 0, 0, 0.52)';
      g.shadowBlur = 20;
      g.shadowOffsetY = 9;

      g.beginPath();
      g.moveTo(0, 0);
      const teeth = 10;
      for (let i = 1; i <= teeth; i++) {
        const t = i / teeth;
        const env = Math.sin(Math.pow(t, 0.8) * Math.PI);
        const px = t * len;
        const py = -env * wid;
        const tooth = i < teeth ? 2.8 : 0;
        g.lineTo(px - len / (teeth * 2.2), py + tooth);
        g.lineTo(px, py - tooth * 0.5);
      }
      for (let i = teeth - 1; i >= 0; i--) {
        const t = i / teeth;
        const env = Math.sin(Math.pow(t, 0.8) * Math.PI);
        const px = t * len;
        const py = env * wid * 0.94;
        const tooth = i > 0 ? 2.8 : 0;
        g.lineTo(px + len / (teeth * 2.2), py + tooth * 0.4);
        g.lineTo(px, py - tooth);
      }
      g.closePath();

      const leafGrad = g.createLinearGradient(0, -wid, len * 0.25, wid);
      leafGrad.addColorStop(0, '#335c3c');
      leafGrad.addColorStop(0.48, '#1d3d25');
      leafGrad.addColorStop(0.53, '#122918');
      leafGrad.addColorStop(1, '#23462c');
      g.fillStyle = leafGrad;
      g.fill();
      g.restore();

      g.beginPath();
      g.moveTo(2, 0);
      g.quadraticCurveTo(len * 0.5, -1.2, len * 0.95, 0);
      g.strokeStyle = 'rgba(128, 174, 134, 0.38)';
      g.lineWidth = 1.4;
      g.stroke();

      for (let v = 1; v <= 5; v++) {
        const vt = v / 6.4;
        const vx = vt * len;
        const vwSpan = Math.sin(Math.pow(vt, 0.8) * Math.PI) * wid * 0.78;
        g.beginPath();
        g.moveTo(vx, -0.5);
        g.quadraticCurveTo(vx + len * 0.08, -vwSpan * 0.5, vx + len * 0.14, -vwSpan);
        g.moveTo(vx, 0.5);
        g.quadraticCurveTo(vx + len * 0.08, vwSpan * 0.5, vx + len * 0.14, vwSpan * 0.88);
        g.strokeStyle = 'rgba(145, 190, 148, 0.16)';
        g.lineWidth = 0.9;
        g.stroke();
      }
      g.restore();
    }

    drawRoseLeaf(bloomCx - 14, bloomCy + 420, Math.PI * 1.12, 185, 52, false);
    drawRoseLeaf(bloomCx - 80, bloomCy + 472, Math.PI * 0.88, 122, 37, true);
    drawRoseLeaf(bloomCx + 4, bloomCy + 535, -Math.PI * 0.15, 195, 54, false);
    drawRoseLeaf(bloomCx + 74, bloomCy + 590, Math.PI * 0.12, 128, 38, true);

    // 4.4 Sepals / Calyx
    for (let s = 0; s < 5; s++) {
      const ang = ((s - 2) / 2.2) * 0.92;
      g.save();
      g.translate(bloomCx, bloomCy + 180);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(-16, 0);
      g.bezierCurveTo(-24, 42, -38, 90, -20, 136);
      g.quadraticCurveTo(-3, 86, 15, 0);
      g.closePath();
      const sepGrad = g.createLinearGradient(0, 0, 0, 136);
      sepGrad.addColorStop(0, '#264a2f');
      sepGrad.addColorStop(0.65, '#18321f');
      sepGrad.addColorStop(1, '#4d1c2e');
      g.fillStyle = sepGrad;
      g.fill();
      g.restore();
    }

    // 4.5 Naturalistic 3D Velvet Rose Petals (No artificial white stripes!)
    // Uses soft multi-layered radial velvet shading, sun-direction directional illumination,
    // organic scalloped/cupped petal contours, and soft ambient-occlusion shadows.
    const lightDirX = -0.62;
    const lightDirY = -0.78;

    function tracePetalPath(width, length, cupFactor, seed) {
      const r1 = Math.sin(seed * 11.3) * width * 0.08;
      const r2 = Math.cos(seed * 7.9) * width * 0.08;
      const notch = Math.sin(seed * 5.1) * length * 0.025;
      const tipY = -length * (cupFactor < 0.45 ? 1.04 : 0.99);

      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(
        -width * 0.58,
        -length * 0.18,
        -width * (1.02 + cupFactor * 0.1),
        -length * 0.64,
        -width * 0.44 + r1,
        -length * 0.93
      );
      g.bezierCurveTo(
        -width * 0.16,
        tipY - notch,
        width * 0.16,
        tipY + notch,
        width * 0.44 + r2,
        -length * 0.93
      );
      g.bezierCurveTo(
        width * (1.02 + cupFactor * 0.1),
        -length * 0.64,
        width * 0.58,
        -length * 0.18,
        0,
        0
      );
      g.closePath();
    }

    function drawNaturalPetal(opts) {
      const {
        cx,
        cy,
        angle,
        length,
        width,
        cupFactor,
        seed,
        deepBase,
        velvetMid,
        petalPink,
        edgeBlush,
        shadowBlur,
      } = opts;

      // Compute how much this petal's outward normal faces the top-left key light
      const normX = Math.cos(angle - Math.PI * 0.5);
      const normY = Math.sin(angle - Math.PI * 0.5);
      const sunFacing = clamp((normX * lightDirX + normY * lightDirY + 1) * 0.5, 0, 1);

      g.save();
      g.translate(cx, cy);
      g.rotate(angle);

      // Deep ambient occlusion shadow cast onto underlying petals
      g.save();
      g.shadowColor = 'rgba(14, 1, 6, 0.62)';
      g.shadowBlur = shadowBlur;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 8;

      tracePetalPath(width, length, cupFactor, seed);

      const pGrad = g.createRadialGradient(
        0,
        -length * 0.12,
        length * 0.04,
        0,
        -length * 0.65,
        length * 0.96
      );
      pGrad.addColorStop(0, deepBase);
      pGrad.addColorStop(0.46, velvetMid);
      pGrad.addColorStop(0.82, petalPink);
      pGrad.addColorStop(1, edgeBlush);
      g.fillStyle = pGrad;
      g.fill();
      g.restore();

      // Internal 3D cushion highlight, velvet micro-veins & soft natural rolled margin
      g.save();
      tracePetalPath(width, length, cupFactor, seed);
      g.clip();

      // Soft velvet cushion glow on the sun-lit belly of the petal
      const glowOffX = -width * 0.18 * (0.5 + sunFacing * 0.6);
      const bellyGlow = g.createRadialGradient(
        glowOffX,
        -length * 0.72,
        length * 0.04,
        glowOffX,
        -length * 0.68,
        width * 0.85
      );
      const highlightAlpha = 0.12 + sunFacing * 0.24;
      bellyGlow.addColorStop(0, `rgba(255, 198, 220, ${highlightAlpha.toFixed(3)})`);
      bellyGlow.addColorStop(0.55, `rgba(255, 130, 175, ${(highlightAlpha * 0.35).toFixed(3)})`);
      bellyGlow.addColorStop(1, 'rgba(255, 130, 175, 0)');
      g.fillStyle = bellyGlow;
      g.fillRect(-width * 1.2, -length * 1.1, width * 2.4, length * 1.2);

      // Subtle lateral shadow crease on the shaded half for 3D curvature
      const creaseGrad = g.createLinearGradient(-width, 0, width, 0);
      creaseGrad.addColorStop(0, 'rgba(38, 2, 15, 0.22)');
      creaseGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
      creaseGrad.addColorStop(1, 'rgba(28, 1, 12, 0.32)');
      g.fillStyle = creaseGrad;
      g.fillRect(-width * 1.2, -length * 1.1, width * 2.4, length * 1.2);

      // Ultra-delicate organic silk striations
      const veins = 15;
      for (let v = 0; v < veins; v++) {
        const s = (v / (veins - 1) - 0.5) * 2;
        g.beginPath();
        g.moveTo(s * width * 0.06, -length * 0.05);
        g.quadraticCurveTo(s * width * 0.72, -length * 0.52, s * width * 0.46, -length * 0.99);
        g.strokeStyle = v % 2 === 0 ? 'rgba(255, 220, 236, 0.045)' : 'rgba(48, 2, 18, 0.06)';
        g.lineWidth = 0.9;
        g.stroke();
      }

      // Whisper-delicate 1.2px natural edge catchlight (never a thick stripe!)
      tracePetalPath(width, length, cupFactor, seed);
      g.strokeStyle = `rgba(255, 214, 230, ${(0.16 + sunFacing * 0.22).toFixed(3)})`;
      g.lineWidth = 1.3;
      g.stroke();

      g.restore();
      g.restore();
    }

    g.save();
    g.translate(bloomCx, bloomCy);
    g.scale(1.0, 0.89);

    const goldenAngle = 2.39996323;

    // Whorl 1: Outer lush reflexed petals (14 petals)
    for (let i = 0; i < 14; i++) {
      const ang = i * goldenAngle + 0.15;
      drawNaturalPetal({
        cx: Math.cos(ang) * 22,
        cy: Math.sin(ang) * 19 + 14,
        angle: ang + Math.PI * 0.5,
        length: 308 + (i % 3) * 16,
        width: 172 + (i % 2) * 15,
        cupFactor: 0.22,
        seed: i + 1.3,
        deepBase: '#2b020f',
        velvetMid: '#9c0f3f',
        petalPink: '#dc316a',
        edgeBlush: '#f57da6',
        shadowBlur: 30,
      });
    }

    // Whorl 2: Full mid-outer cupped petals (13 petals)
    for (let i = 0; i < 13; i++) {
      const ang = (i + 14) * goldenAngle;
      drawNaturalPetal({
        cx: Math.cos(ang) * 14,
        cy: Math.sin(ang) * 12 + 4,
        angle: ang + Math.PI * 0.5,
        length: 242 - i * 3.4,
        width: 144 - i * 2.0,
        cupFactor: 0.48,
        seed: i + 8.7,
        deepBase: '#26010d',
        velvetMid: '#b51349',
        petalPink: '#eb497f',
        edgeBlush: '#ff9ec0',
        shadowBlur: 24,
      });
    }

    // Whorl 3: Inner cupped petals (12 petals)
    for (let i = 0; i < 12; i++) {
      const ang = (i + 27) * goldenAngle;
      drawNaturalPetal({
        cx: Math.cos(ang) * 8,
        cy: Math.sin(ang) * 7 - 6,
        angle: ang + Math.PI * 0.5,
        length: 174 - i * 4.2,
        width: 108 - i * 2.4,
        cupFactor: 0.72,
        seed: i + 19.4,
        deepBase: '#21010b',
        velvetMid: '#ad1145',
        petalPink: '#f2588c',
        edgeBlush: '#ffb3ce',
        shadowBlur: 18,
      });
    }

    // Whorl 4: Tightly furled inner bud petals (16 solid, lush overlapping spiral petals — NO wireframe!)
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const ang = (i + 39) * goldenAngle * 0.98;
      const rad = lerp(22, 2, t);
      drawNaturalPetal({
        cx: Math.cos(ang) * rad * 0.35 + 3,
        cy: Math.sin(ang) * rad * 0.32 - 14,
        angle: ang + Math.PI * 0.5,
        length: lerp(116, 26, t),
        width: lerp(78, 20, t),
        cupFactor: 0.95,
        seed: i + 33.2,
        deepBase: '#180007',
        velvetMid: lerpColorHex('#9e0d3d', '#6e0628', t),
        petalPink: lerpColorHex('#f0568a', '#c9225a', t),
        edgeBlush: '#ffc4d9',
        shadowBlur: lerp(14, 6, t),
      });
    }

    // Deep velvet shadow heart at very center of bud
    const budShadow = g.createRadialGradient(3, -24, 1, 3, -24, 24);
    budShadow.addColorStop(0, 'rgba(18, 0, 7, 0.85)');
    budShadow.addColorStop(1, 'rgba(18, 0, 7, 0)');
    g.fillStyle = budShadow;
    g.beginPath();
    g.arc(3, -24, 24, 0, Math.PI * 2);
    g.fill();

    // 4.6 Glistening Crystal Dewdrops
    const dewdrops = [
      { x: -118, y: -76, r: 9.0 },
      { x: 134, y: -44, r: 10.5 },
      { x: -62, y: 120, r: 8.2 },
      { x: 88, y: 136, r: 7.0 },
      { x: -198, y: 36, r: 7.8 },
      { x: 44, y: -162, r: 6.5 },
    ];

    dewdrops.forEach((d) => {
      g.save();
      g.translate(d.x, d.y);

      g.fillStyle = 'rgba(24, 1, 10, 0.5)';
      g.beginPath();
      g.ellipse(2.2, 3.8, d.r * 0.94, d.r * 0.76, 0.2, 0, Math.PI * 2);
      g.fill();

      const dGrad = g.createRadialGradient(-d.r * 0.25, -d.r * 0.3, d.r * 0.1, 1, 2, d.r);
      dGrad.addColorStop(0, 'rgba(78, 6, 30, 0.7)');
      dGrad.addColorStop(0.58, 'rgba(232, 68, 124, 0.45)');
      dGrad.addColorStop(0.92, 'rgba(255, 208, 226, 0.85)');
      dGrad.addColorStop(1, 'rgba(255, 240, 246, 0.92)');
      g.fillStyle = dGrad;
      g.beginPath();
      g.ellipse(0, 0, d.r, d.r * 0.84, -0.18, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(-d.r * 0.34, -d.r * 0.32, d.r * 0.25, d.r * 0.16, -0.4, 0, Math.PI * 2);
      g.fill();

      g.restore();
    });

    g.restore();

    // Soft studio key light glaze
    const keyLight = g.createRadialGradient(bloomCx - 150, bloomCy - 180, 25, bloomCx, bloomCy, 520);
    keyLight.addColorStop(0, 'rgba(255, 228, 240, 0.12)');
    keyLight.addColorStop(0.6, 'rgba(255, 105, 158, 0.04)');
    keyLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = keyLight;
    g.fillRect(0, 0, W, H);

    return c;
  }

  function lerpColorHex(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return `rgb(${r},${g},${bl})`;
  }

  // ============================================================================
  // 5. SCENE 5 ULTRA-HD "I LOVE YOU" TYPOGRAPHY PORTRAIT ENGINE
  //    Crystal-clear, non-overlapping micro-"I Love You" rows + luminous clarity!
  // ============================================================================
  function buildTypographyPortrait(img) {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    imgAspect = natW / natH;

    const targetW = isMobile ? 1920 : 2560;
    const targetH = Math.round(targetW / imgAspect);

    // Step 1: Sample original reference photo pixels without stretching or cropping
    const sampleW = 600;
    const sampleH = Math.round(sampleW / imgAspect);
    const sCanvas = document.createElement('canvas');
    sCanvas.width = sampleW;
    sCanvas.height = sampleH;
    const sCtx = sCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, sampleW, sampleH);
    const raw = sCtx.getImageData(0, 0, sampleW, sampleH).data;

    const lum = new Float32Array(sampleW * sampleH);
    const sharpLum = new Float32Array(sampleW * sampleH);
    const edgeMag = new Float32Array(sampleW * sampleH);

    for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
      lum[i] = (0.299 * raw[p] + 0.587 * raw[p + 1] + 0.114 * raw[p + 2]) / 255;
    }

    // Detail-preserving local contrast enhancement for crisp eyes, catchlights, smile & hair
    for (let y = 0; y < sampleH; y++) {
      for (let x = 0; x < sampleW; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = clamp(y + dy, 0, sampleH - 1);
          const rowOff = yy * sampleW;
          for (let dx = -2; dx <= 2; dx++) {
            const xx = clamp(x + dx, 0, sampleW - 1);
            sum += lum[rowOff + xx];
            cnt++;
          }
        }
        const idx = y * sampleW + x;
        const mean = sum / cnt;
        const base = lum[idx];
        const sharpened = clamp(base + (base - mean) * 0.92, 0, 1);
        // Gentle luminous gamma lift (0.83) so skin tones & facial expression glow warmly and clearly!
        sharpLum[idx] = clamp(Math.pow(sharpened, 0.83), 0, 1);

        const lx = lum[y * sampleW + clamp(x + 1, 0, sampleW - 1)] - lum[y * sampleW + clamp(x - 1, 0, sampleW - 1)];
        const ly = lum[clamp(y + 1, 0, sampleH - 1) * sampleW + x] - lum[clamp(y - 1, 0, sampleH - 1) * sampleW + x];
        edgeMag[idx] = Math.hypot(lx, ly);
      }
    }

    // Map photo pixel at normalized (u, v) to shades of soft white, blush pink, rose & subtle crimson
    function sampleRomanticColor(u, v) {
      const sx = clamp(Math.floor(u * sampleW), 0, sampleW - 1);
      const sy = clamp(Math.floor(v * sampleH), 0, sampleH - 1);
      const idx = sy * sampleW + sx;
      const p = idx * 4;

      const rOrig = raw[p];
      const gOrig = raw[p + 1];
      const bOrig = raw[p + 2];
      const L = sharpLum[idx];

      // Natural lip & cheek rose detector from the photograph
      const pinkness = clamp((rOrig - 0.56 * gOrig - 0.44 * bOrig) / 78, 0, 1);

      let rr, gg, bb;
      if (L < 0.2) {
        const t = L / 0.2;
        rr = lerp(12, 68, t);
        gg = lerp(4, 20, t);
        bb = lerp(10, 36, t);
      } else if (L < 0.48) {
        const t = (L - 0.2) / 0.28;
        rr = lerp(68, 198, t);
        gg = lerp(20, 108, t);
        bb = lerp(36, 138, t);
      } else if (L < 0.76) {
        const t = (L - 0.48) / 0.28;
        rr = lerp(198, 250, t);
        gg = lerp(108, 212, t);
        bb = lerp(138, 226, t);
      } else {
        const t = (L - 0.76) / 0.24;
        rr = lerp(250, 255, t);
        gg = lerp(212, 252, t);
        bb = lerp(226, 254, t);
      }

      // Blend natural photographic skin tone & lighting fidelity so identity is 100% preserved
      const photoBlend = 0.78;
      rr = lerp(rr, Math.min(255, rOrig * 1.05), photoBlend);
      gg = lerp(gg, Math.min(255, gOrig * 1.04), photoBlend);
      bb = lerp(bb, Math.min(255, bOrig * 1.04), photoBlend);

      // Subtle romantic warmth on lips without washing out natural colors
      if (pinkness > 0.22) {
        const pk = clamp((pinkness - 0.22) * 0.55, 0, 1);
        rr = clamp(lerp(rr, 242, pk * 0.32), 0, 255);
        gg = clamp(lerp(gg, 68, pk * 0.22), 0, 255);
        bb = clamp(lerp(bb, 122, pk * 0.22), 0, 255);
      }

      return {
        r: Math.round(rr),
        g: Math.round(gg),
        b: Math.round(bb),
        rOrig,
        gOrig,
        bOrig,
        L,
        edge: edgeMag[idx],
      };
    }

    // ------------------------------------------------------------------------
    // BUFFER 1: Pure High-Contrast "I Love You" Emergence & Magnify Canvas
    // Used during zoomed-in word-by-word emergence & when "Magnify Words" is clicked
    // ------------------------------------------------------------------------
    const lowW = 680;
    const lowH = Math.round(lowW / imgAspect);
    const softTextCanvas = document.createElement('canvas');
    softTextCanvas.width = lowW;
    softTextCanvas.height = lowH;
    const stCtx = softTextCanvas.getContext('2d', { alpha: false });
    stCtx.fillStyle = '#060205';
    stCtx.fillRect(0, 0, lowW, lowH);
    stCtx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    stCtx.textBaseline = 'middle';
    const stWord = 'I Love You ';
    const stWordW = stCtx.measureText(stWord).width;

    for (let y = 2.5; y < lowH; y += 3.6) {
      const v = y / lowH;
      let x = -((Math.floor(y * 2) * 13) % stWordW);
      while (x < lowW) {
        const u = clamp((x + stWordW * 0.5) / lowW, 0, 0.999);
        const col = sampleRomanticColor(u, v);
        const a = lerp(0.24, 0.98, Math.pow(col.L, 0.8));
        stCtx.fillStyle = `rgba(${col.r},${col.g},${col.b},${a.toFixed(2)})`;
        stCtx.fillText(stWord, x, y);
        x += stWordW * 0.8;
      }
    }

    const textPureCanvas = document.createElement('canvas');
    textPureCanvas.width = targetW;
    textPureCanvas.height = targetH;
    const tpCtx = textPureCanvas.getContext('2d', { alpha: false });
    tpCtx.fillStyle = '#060205';
    tpCtx.fillRect(0, 0, targetW, targetH);
    tpCtx.save();
    tpCtx.filter = 'blur(6px)';
    tpCtx.drawImage(softTextCanvas, 0, 0, targetW, targetH);
    tpCtx.restore();

    const microPx = isMobile ? 6.8 : 7.6;
    const rowStepY = microPx * 1.05;
    const phrase = 'I Love You  ';

    tpCtx.font = `700 ${microPx}px "Plus Jakarta Sans", sans-serif`;
    tpCtx.textBaseline = 'middle';

    const charWidths = [];
    let fullPhraseW = 0;
    for (let i = 0; i < phrase.length; i++) {
      const cw = tpCtx.measureText(phrase[i]).width;
      charWidths.push(cw);
      fullPhraseW += cw;
    }

    for (let y = rowStepY * 0.5, row = 0; y < targetH; y += rowStepY, row++) {
      const v = y / targetH;
      let x = -((row * 27) % fullPhraseW);
      const inFaceBandV = v > 0.04 && v < 0.94;

      while (x < targetW) {
        const midU = clamp((x + fullPhraseW * 0.45) / targetW, 0, 0.999);
        const probe = sampleRomanticColor(midU, v);
        const inFaceBandU = midU > 0.22 && midU < 0.84;
        const densitySpacing = lerp(0.84, 1.04, probe.L);

        if ((inFaceBandU && inFaceBandV) || probe.edge > 0.03) {
          for (let ci = 0; ci < phrase.length; ci++) {
            const ch = phrase[ci];
            const cw = charWidths[ci];
            if (x + cw > 0 && x < targetW && ch !== ' ') {
              const cu = clamp((x + cw * 0.5) / targetW, 0, 0.999);
              const cCol = sampleRomanticColor(cu, v);
              tpCtx.fillStyle = `rgb(${cCol.r},${cCol.g},${cCol.b})`;
              tpCtx.fillText(ch, x, y);
            }
            x += cw * densitySpacing;
          }
        } else {
          tpCtx.fillStyle = `rgb(${probe.r},${probe.g},${probe.b})`;
          tpCtx.fillText(phrase, x, y);
          x += fullPhraseW * densitySpacing;
        }
      }
    }

    // ------------------------------------------------------------------------
    // BUFFER 2: Crystal-Clear High-Definition Typography Portrait Canvas!
    // Preserves 100% razor-sharp facial clarity, eyes, expression, hair & natural
    // colors with delicate luminance-matched "I Love You" micro-typography woven
    // cleanly across the portrait so there are ZERO dark scanline holes or blur!
    // ------------------------------------------------------------------------
    const pCanvas = document.createElement('canvas');
    pCanvas.width = targetW;
    pCanvas.height = targetH;
    const pCtx = pCanvas.getContext('2d', { alpha: false });
    pCtx.imageSmoothingEnabled = true;
    pCtx.imageSmoothingQuality = 'high';

    // Crisp, faithful full-resolution photograph foundation (with gentle clarity contrast)
    pCtx.save();
    pCtx.filter = 'contrast(1.06) brightness(1.03) saturate(1.04)';
    pCtx.drawImage(img, 0, 0, targetW, targetH);
    pCtx.restore();

    // Weave thousands of fine "I Love You" words across the HD portrait:
    // Darker areas get denser, darker typography; brighter areas get delicate luminous typography,
    // while keeping eyes, lips & facial skin crystal-clear and completely recognizable!
    pCtx.font = `700 ${microPx}px "Plus Jakarta Sans", sans-serif`;
    pCtx.textBaseline = 'middle';

    for (let y = rowStepY * 0.5, row = 0; y < targetH; y += rowStepY, row++) {
      const v = y / targetH;
      let x = -((row * 27) % fullPhraseW);

      while (x < targetW) {
        const midU = clamp((x + fullPhraseW * 0.45) / targetW, 0, 0.999);
        const col = sampleRomanticColor(midU, v);
        const densitySpacing = lerp(0.84, 1.06, col.L);

        // Keep typography whisper-subtle directly over her core facial features so eyes & smile stay 100% sharp
        const faceDist = Math.hypot((midU - 0.56) / 0.19, (v - 0.43) / 0.28);
        const clarityShield = lerp(0.42, 1.0, clamp((faceDist - 0.45) / 0.75, 0, 1));

        if (col.L < 0.36) {
          // Darker areas: denser, darker typography + subtle rose-tinted ink texture
          const darkAlpha = (0.34 * clarityShield).toFixed(3);
          const dr = Math.max(0, col.rOrig - 42);
          const dg = Math.max(0, col.gOrig - 44);
          const db = Math.max(0, col.bOrig - 40);
          pCtx.fillStyle = `rgba(${dr},${dg},${db},${darkAlpha})`;
          pCtx.fillText(phrase, x, y);

          pCtx.fillStyle = `rgba(${Math.min(255, col.rOrig + 34)},${Math.min(255, col.gOrig + 24)},${Math.min(255, col.bOrig + 30)},${(0.18 * clarityShield).toFixed(3)})`;
          pCtx.fillText(phrase, x + 0.6, y);
        } else {
          // Midtones & bright areas: delicate luminous white/rose "I Love You" watermark weave
          const lightAlpha = (lerp(0.24, 0.3, col.L) * clarityShield).toFixed(3);
          const lr = Math.min(255, Math.round(lerp(col.rOrig + 36, 255, 0.45)));
          const lg = Math.min(255, Math.round(lerp(col.gOrig + 26, 244, 0.4)));
          const lb = Math.min(255, Math.round(lerp(col.bOrig + 30, 248, 0.42)));
          pCtx.fillStyle = `rgba(${lr},${lg},${lb},${lightAlpha})`;
          pCtx.fillText(phrase, x, y);
        }

        x += fullPhraseW * densitySpacing;
      }
    }

    // Soft ambient bloom buffer around the portrait
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 360;
    gCanvas.height = Math.round(360 / imgAspect);
    const gCtx = gCanvas.getContext('2d');
    gCtx.filter = 'blur(16px) saturate(1.2)';
    gCtx.drawImage(pCanvas, 0, 0, gCanvas.width, gCanvas.height);

    portraitTextOnlyCanvas = textPureCanvas;
    portraitCanvas = pCanvas;
    portraitGlowCanvas = gCanvas;
  }

  // ============================================================================
  // 6. RESPONSIVE LAYOUT & PORTRAIT GEOMETRY (Zero Stretch, Zero Crop!)
  // ============================================================================
  function getPortraitFitRect(zoomMultiplier) {
    const padX = isMobile ? vw * 0.025 : vw * 0.08;
    const padY = isMobile ? vh * 0.11 : vh * 0.105;
    const availW = Math.max(160, vw - padX * 2);
    const availH = Math.max(140, vh - padY * 2);

    let fitW = availW;
    let fitH = fitW / imgAspect;
    if (fitH > availH) {
      fitH = availH;
      fitW = fitH * imgAspect;
    }

    const w = fitW * zoomMultiplier;
    const h = fitH * zoomMultiplier;
    const cx = vw * 0.5;
    const cy = vh * 0.465;

    return {
      x: cx - w * 0.5,
      y: cy - h * 0.5,
      w,
      h,
      cx,
      cy,
      baseW: fitW,
      baseH: fitH,
    };
  }

  function resizeCanvas() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);

    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (sorryWhiteStamps.length > 0) {
      buildSceneFormations();
    }
  }

  // ============================================================================
  // 7. SCENE RENDERERS
  // ============================================================================
  function drawBackground(timeSec) {
    const bgGrad = ctx.createRadialGradient(
      vw * 0.5,
      vh * 0.46,
      10,
      vw * 0.5,
      vh * 0.5,
      Math.max(vw, vh) * 0.78
    );

    const warmth = invLerp(TIMELINE.S2_END, TIMELINE.S4_START, timeSec);
    const rCenter = Math.round(lerp(18, 34, warmth));
    const gCenter = Math.round(lerp(7, 8, warmth));
    const bCenter = Math.round(lerp(16, 23, warmth));

    bgGrad.addColorStop(0, `rgb(${rCenter}, ${gCenter}, ${bCenter})`);
    bgGrad.addColorStop(0.62, '#090309');
    bgGrad.addColorStop(1, '#040105');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, vw, vh);

    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      const mx = ((m.x + m.vx * timeSec) % vw + vw) % vw;
      const my = ((m.y + m.vy * timeSec) % vh + vh) % vh;
      const tw = 0.55 + 0.45 * Math.sin(timeSec * 1.8 + m.phase);
      ctx.fillStyle = warmth > 0.3
        ? `rgba(255, 168, 202, ${(m.alpha * tw).toFixed(3)})`
        : `rgba(245, 232, 240, ${(m.alpha * tw * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawScene1Carpet(t) {
    if (t >= TIMELINE.S2_START + 2.3) return;

    const fadeOut = 1 - easeInOutCubic(invLerp(TIMELINE.S2_START - 0.3, TIMELINE.S2_START + 2.1, t));
    if (fadeOut <= 0.005) return;

    const convergePull = easeInOutCubic(invLerp(TIMELINE.S2_START - 0.1, TIMELINE.S2_START + 2.1, t));
    const cx = vw * 0.5;
    const cy = vh * 0.475;

    for (let i = 0; i < bgSorryGrid.length; i++) {
      const cell = bgSorryGrid[i];
      if (t < cell.appearAt) continue;

      const fadeIn = easeOutCubic(clamp((t - cell.appearAt) / 1.2, 0, 1));
      const wave = 0.82 + 0.18 * Math.sin(t * 1.6 + cell.phase);
      const alpha = cell.baseAlpha * fadeIn * fadeOut * wave;
      if (alpha <= 0.015) continue;

      const fx = cell.x + Math.sin(t * cell.freq + cell.phase) * cell.ampX;
      const fy = cell.y + Math.cos(t * cell.freq * 0.85 + cell.phase) * cell.ampY;

      const dx = lerp(fx, cx + (fx - cx) * 0.18, convergePull);
      const dy = lerp(fy, cy + (fy - cy) * 0.65, convergePull);

      const stamp = sorryWhiteStamps[cell.stampIdx];
      ctx.globalAlpha = alpha;
      ctx.drawImage(stamp.canvas, dx - stamp.w * 0.5, dy - stamp.h * 0.5, stamp.w, stamp.h);
    }
    ctx.globalAlpha = 1;
  }

  function drawKineticSorrySwarm(t) {
    if (t >= TIMELINE.S4_START + 2.5) return;

    // Scene 2 soft halo behind Giant Letter "I"
    if (t > TIMELINE.S2_START + 0.8 && t < TIMELINE.S3_START + 1.2) {
      const iGlowAlpha =
        easeOutCubic(invLerp(TIMELINE.S2_START + 0.8, TIMELINE.S2_START + 2.6, t)) *
        (1 - easeInOutCubic(invLerp(TIMELINE.S3_START - 0.2, TIMELINE.S3_START + 1.2, t)));
      if (iGlowAlpha > 0.01) {
        const g = ctx.createRadialGradient(vw * 0.5, vh * 0.475, 10, vw * 0.5, vh * 0.475, Math.min(vw, vh) * 0.42);
        g.addColorStop(0, `rgba(255, 240, 248, ${(0.12 * iGlowAlpha).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    // Scene 3 romantic pink glow & heartbeat behind Giant Pink Heart
    let heartBeatScale = 1.0;
    if (t >= TIMELINE.S3_START) {
      const heartGlowIn = easeOutCubic(invLerp(TIMELINE.S3_START + 1.2, TIMELINE.S3_START + 4.8, t));
      const heartGlowOut = 1 - easeInOutCubic(invLerp(TIMELINE.S4_START, TIMELINE.S4_START + 2.1, t));
      const hGlow = heartGlowIn * heartGlowOut;

      if (t > TIMELINE.S3_START + 4.4 && t < TIMELINE.S4_START + 0.6) {
        const bt = (t - (TIMELINE.S3_START + 4.4)) * 2.6;
        const pulse = Math.pow(Math.max(0, Math.sin(bt * Math.PI)), 6);
        heartBeatScale = 1 + pulse * 0.038;
      }

      if (hGlow > 0.01) {
        const hg = ctx.createRadialGradient(
          vw * 0.5,
          vh * 0.47,
          12,
          vw * 0.5,
          vh * 0.47,
          Math.min(vw, vh) * 0.46
        );
        hg.addColorStop(0, `rgba(255, 72, 138, ${(0.32 * hGlow).toFixed(3)})`);
        hg.addColorStop(0.55, `rgba(210, 26, 92, ${(0.13 * hGlow).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    const hCx = vw * 0.5;
    const hCy = vh * 0.47;
    const heartDrawCursor = invLerp(TIMELINE.S3_START + 0.35, TIMELINE.S3_START + 4.75, t);
    const roseMorph = easeInOutCubic(invLerp(TIMELINE.S4_START, TIMELINE.S4_START + 2.25, t));

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (t < p.s1Appear && t < TIMELINE.S2_START) continue;
      const s1Alpha = t < TIMELINE.S2_START
        ? easeOutCubic(clamp((t - p.s1Appear) / 1.1, 0, 1))
        : 1;

      const x1 = p.s1x + Math.sin(t * p.driftFreq + p.phase) * p.driftAx;
      const y1 = p.s1y + Math.cos(t * p.driftFreq * 0.9 + p.phase) * p.driftAy;

      let x = x1;
      let y = y1;
      let scale = 1.0;
      let pinkMix = 0.0;
      let alpha = s1Alpha;

      // S1 -> S2 (Giant Capital Letter "I")
      if (t >= TIMELINE.S2_START) {
        const m2Raw = invLerp(
          TIMELINE.S2_START + p.iDelay * 0.7,
          TIMELINE.S2_START + 2.25 + p.iDelay * 0.5,
          t
        );
        const m2 = easeInOutCubic(m2Raw);
        const arc = Math.sin(m2 * Math.PI) * 24 * Math.sin(p.phase);
        x = lerp(x1, p.ix, m2) + arc;
        y = lerp(y1, p.iy, m2);
        scale = lerp(1.0, p.iScale, m2);

        if (m2 >= 0.99 && t < TIMELINE.S3_START) {
          const shimmerPos = ((t - (TIMELINE.S2_START + 2.5)) * 0.55) % 1.4;
          const normY = (p.iy - vh * 0.14) / (vh * 0.68);
          const distWave = Math.abs(normY - shimmerPos);
          if (distWave < 0.16) {
            scale *= 1 + (1 - distWave / 0.16) * 0.11;
          }
        }
      }

      // S2 -> S3 (Word-by-word Giant Pink Heart)
      if (t >= TIMELINE.S3_START) {
        const startOffset = p.hOrder * 3.2;
        const m3Raw = invLerp(
          TIMELINE.S3_START + startOffset,
          TIMELINE.S3_START + startOffset + 1.4,
          t
        );
        const m3 = easeInOutCubic(m3Raw);

        const targetHx = hCx + (p.hx - hCx) * heartBeatScale;
        const targetHy = hCy + (p.hy - hCy) * heartBeatScale;

        const swirl = Math.sin(m3 * Math.PI) * 32 * (p.hx >= hCx ? 1 : -1);
        x = lerp(x, targetHx, m3) + swirl * 0.35;
        y = lerp(y, targetHy, m3) - Math.sin(m3 * Math.PI) * 14;
        scale = lerp(scale, p.hScale * heartBeatScale, m3);
        pinkMix = easeOutCubic(clamp(m3 * 1.25, 0, 1));

        const justLanded = 1 - Math.abs(heartDrawCursor - p.hOrder) * 10;
        if (justLanded > 0 && t < TIMELINE.S3_END - 1.5) {
          scale *= 1 + justLanded * 0.25;
        }

        if (m3Raw <= 0.02) {
          const waitFade = invLerp(TIMELINE.S3_START, TIMELINE.S3_START + 1.5, t);
          alpha *= lerp(1.0, 0.22, waitFade);
        }
      }

      // S3 -> S4 (Spiral inward into Rose core)
      if (t >= TIMELINE.S4_START) {
        const spin = p.spiralAngle + roseMorph * 3.4;
        const rad = p.spiralRadius * (1 - roseMorph * 0.88);
        const rx = hCx + Math.cos(spin) * rad;
        const ry = vh * 0.46 + Math.sin(spin) * rad * 0.9;
        x = lerp(x, rx, roseMorph);
        y = lerp(y, ry, roseMorph);
        scale *= lerp(1.0, 0.55, roseMorph);
        alpha *= 1 - easeInOutCubic(invLerp(TIMELINE.S4_START + 0.55, TIMELINE.S4_START + 2.35, t));
      }

      if (alpha <= 0.015) continue;

      if (pinkMix < 0.99) {
        const wStamp = t >= TIMELINE.S2_START ? sorryWhiteStamps[1] : sorryWhiteStamps[p.s1StampIdx];
        const dw = wStamp.w * scale;
        const dh = wStamp.h * scale;
        ctx.globalAlpha = alpha * (1 - pinkMix);
        ctx.drawImage(wStamp.canvas, x - dw * 0.5, y - dh * 0.5, dw, dh);
      }

      if (pinkMix > 0.01) {
        const pStamp = sorryPinkStamps[p.hPinkIdx];
        const dw = pStamp.w * scale;
        const dh = pStamp.h * scale;
        ctx.globalAlpha = alpha * pinkMix;
        ctx.drawImage(pStamp.canvas, x - dw * 0.5, y - dh * 0.5, dw, dh);
      }
    }

    ctx.globalAlpha = 1;
  }

  function drawScene4Rose(t) {
    if (!roseCanvas || t < TIMELINE.S4_START + 0.25 || t >= TIMELINE.S5_START + 2.5) return;

    const fadeIn = easeInOutCubic(invLerp(TIMELINE.S4_START + 0.25, TIMELINE.S4_START + 2.1, t));
    const fadeOut = 1 - easeInOutCubic(invLerp(TIMELINE.S5_START - 0.15, TIMELINE.S5_START + 2.3, t));
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.01) return;

    const zoomProg = easeInOutQuint(invLerp(TIMELINE.S4_START + 0.8, TIMELINE.S4_END - 0.3, t));
    const extraDissolveZoom = easeInOutCubic(invLerp(TIMELINE.S5_START, TIMELINE.S5_START + 2.3, t)) * 0.35;
    const zoom = lerp(3.45, 0.94, zoomProg) + extraDissolveZoom;

    const fitH = Math.min(vh * 0.86, vw * 1.38);
    const fitW = fitH * (roseCanvas.width / roseCanvas.height);

    const drawW = fitW * zoom;
    const drawH = fitH * zoom;

    const bloomAnchorRatioY = 0.405;
    const targetScreenX = vw * 0.5 + Math.sin(t * 0.45) * 4;
    const targetScreenY = lerp(vh * 0.48, vh * 0.41, zoomProg);

    const dx = targetScreenX - drawW * 0.5;
    const dy = targetScreenY - drawH * bloomAnchorRatioY;

    ctx.save();
    ctx.globalAlpha = alpha;

    const spotR = Math.max(vw, vh) * 0.52;
    const spot = ctx.createRadialGradient(targetScreenX, targetScreenY, 10, targetScreenX, targetScreenY, spotR);
    spot.addColorStop(0, 'rgba(255, 76, 138, 0.22)');
    spot.addColorStop(0.5, 'rgba(130, 14, 54, 0.09)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, vw, vh);

    ctx.drawImage(roseCanvas, dx, dy, drawW, drawH);

    const localT = t - TIMELINE.S4_START;
    for (let i = 0; i < rosePetalsDrift.length; i++) {
      const pt = rosePetalsDrift[i];
      const px = ((pt.x + pt.vx * localT) % (vw + 80) + (vw + 80)) % (vw + 80) - 40;
      const py = ((pt.y + pt.vy * localT) % (vh + 80) + (vh + 80)) % (vh + 80) - 40;
      const rot = pt.rot + pt.vRot * localT;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha * pt.alpha;

      const pGrad = ctx.createLinearGradient(-pt.size, -pt.size, pt.size, pt.size);
      if (pt.hueShift > 0.5) {
        pGrad.addColorStop(0, '#ff8eb6');
        pGrad.addColorStop(1, '#c91852');
      } else {
        pGrad.addColorStop(0, '#ffc2d9');
        pGrad.addColorStop(1, '#e63b76');
      }
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.bezierCurveTo(pt.size * 0.9, -pt.size * 0.5, pt.size * 0.8, pt.size * 0.7, 0, pt.size);
      ctx.bezierCurveTo(-pt.size * 0.8, pt.size * 0.7, -pt.size * 0.9, -pt.size * 0.5, 0, -pt.size);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawScene5PortraitAndFinale(t, dt) {
    if (!portraitCanvas || t < TIMELINE.S5_START) return;

    const s5Elapsed = t - TIMELINE.S5_START;
    const s5Duration = TIMELINE.S5_END - TIMELINE.S5_START;

    const targetInspect = inspectZoomActive ? 2.45 : 1.0;
    currentInspectZoom = lerp(currentInspectZoom, targetInspect, clamp(dt * 4.5, 0, 1));

    const zoomOutProg = easeOutQuint(clamp(s5Elapsed / s5Duration, 0, 1));
    const baseZoom = lerp(2.35, 1.0, zoomOutProg);
    const activeZoom = baseZoom * currentInspectZoom;

    const rect = getPortraitFitRect(activeZoom);

    let panX = 0;
    let panY = 0;
    if (currentInspectZoom > 1.03 && pointer.active) {
      panX = (0.5 - pointer.x) * rect.baseW * (currentInspectZoom - 1) * 0.75;
      panY = (0.5 - pointer.y) * rect.baseH * (currentInspectZoom - 1) * 0.75;
    }

    const faceFocusWeight = (1 - zoomOutProg) * 0.22;
    const drawX = rect.x + panX - rect.w * 0.06 * faceFocusWeight;
    const drawY = rect.y + panY + rect.h * 0.06 * faceFocusWeight;

    const finaleStrength = easeInOutCubic(invLerp(TIMELINE.S5_END - 3.6, TIMELINE.S5_END + 0.6, t));

    // 1. Draw the subtle glowing pink heart aura BEHIND the portrait so its luminous
    //    lobes & tip frame AROUND the photograph without ever crossing her face!
    if (finaleStrength > 0.01 && currentInspectZoom < 1.3) {
      drawBehindPortraitGlowingHeart(t, rect, drawX, drawY, finaleStrength * (1 - invLerp(1.02, 1.3, currentInspectZoom)));
    }

    // 2. Soft dreamy radial ambient glow behind portrait (zero rectangular edge cutoff)
    const emergeAlpha = easeInOutCubic(clamp(s5Elapsed / 3.2, 0, 1));
    if (emergeAlpha > 0.01) {
      const pCx = drawX + rect.w * 0.5;
      const pCy = drawY + rect.h * 0.5;
      const glowR = Math.max(rect.w, rect.h) * 0.68;
      const softAura = ctx.createRadialGradient(pCx, pCy, rect.h * 0.15, pCx, pCy, glowR);
      softAura.addColorStop(0, `rgba(255, 96, 152, ${(0.18 * emergeAlpha).toFixed(3)})`);
      softAura.addColorStop(0.58, `rgba(180, 42, 98, ${(0.08 * emergeAlpha).toFixed(3)})`);
      softAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = softAura;
      ctx.fillRect(0, 0, vw, vh);
    }

    // 3. Progressive radial emergence of the Ultra-HD "I Love You" Typography Portrait
    const revealRadiusProg = easeOutCubic(clamp((s5Elapsed - 0.3) / 5.2, 0, 1));
    const cornerR = lerp(4, 18, zoomOutProg);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    roundRectPath(ctx, drawX, drawY, rect.w, rect.h, cornerR);
    ctx.clip();

    // Starts as pure "I Love You" text while zoomed in, then smoothly clarifies into
    // the crystal-clear HD Typography Portrait as the camera zooms out (and shows
    // strong text detail again if the user clicks "Magnify Words")!
    const clarifyProg = easeInOutCubic(invLerp(2.4, 8.2, s5Elapsed));
    const inspectTextBoost = invLerp(1.08, 2.1, currentInspectZoom) * 0.72;
    const crystalClarityAlpha = clamp(clarifyProg * (1 - inspectTextBoost), 0, 1);

    if (revealRadiusProg < 0.995) {
      ctx.globalAlpha = emergeAlpha;
      if (portraitTextOnlyCanvas) {
        ctx.drawImage(portraitTextOnlyCanvas, drawX, drawY, rect.w, rect.h);
      }
      if (crystalClarityAlpha > 0.01) {
        ctx.globalAlpha = emergeAlpha * crystalClarityAlpha;
        ctx.drawImage(portraitCanvas, drawX, drawY, rect.w, rect.h);
      }

      const maxR = Math.hypot(rect.w, rect.h) * 0.75;
      const curR = lerp(rect.w * 0.06, maxR * 1.35, revealRadiusProg);
      const focusX = drawX + rect.w * 0.55;
      const focusY = drawY + rect.h * 0.42;

      ctx.globalAlpha = 1;
      const veil = ctx.createRadialGradient(
        focusX,
        focusY,
        Math.max(1, curR * 0.55),
        focusX,
        focusY,
        Math.max(10, curR)
      );
      veil.addColorStop(0, 'rgba(6, 2, 8, 0)');
      veil.addColorStop(0.7, 'rgba(6, 2, 8, 0.72)');
      veil.addColorStop(1, 'rgba(6, 2, 8, 0.98)');
      ctx.fillStyle = veil;
      ctx.fillRect(drawX, drawY, rect.w, rect.h);
    } else {
      if (portraitTextOnlyCanvas && crystalClarityAlpha < 0.995) {
        ctx.globalAlpha = 1;
        ctx.drawImage(portraitTextOnlyCanvas, drawX, drawY, rect.w, rect.h);
      }
      ctx.globalAlpha = crystalClarityAlpha;
      ctx.drawImage(portraitCanvas, drawX, drawY, rect.w, rect.h);
    }
    ctx.restore();

    // Soft glowing rose-pink border & outer bloom framing the portrait rectangle
    ctx.save();
    ctx.shadowColor = `rgba(255, 82, 144, ${(0.52 * zoomOutProg).toFixed(3)})`;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = `rgba(255, 168, 204, ${(0.46 * zoomOutProg).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, drawX, drawY, rect.w, rect.h, cornerR);
    ctx.stroke();
    ctx.restore();

    // 4. Swirling "I Love You" words converging onto the portrait during Scene 5 emergence
    if (s5Elapsed < 6.6) {
      const swarmIn = easeOutCubic(clamp(s5Elapsed / 1.1, 0, 1));
      const swarmOut = 1 - easeInOutCubic(invLerp(3.0, 6.4, s5Elapsed));
      const swarmAlpha = swarmIn * swarmOut;

      if (swarmAlpha > 0.01) {
        const stride = isMobile ? 4 : 3;
        for (let i = 0; i < particles.length; i += stride) {
          const p = particles[i];
          const converge = easeInOutCubic(clamp((s5Elapsed - (i % 20) * 0.08) / 3.3, 0, 1));
          const startX = vw * 0.5 + Math.cos(p.spiralAngle + 1.5) * (vw * 0.58);
          const startY = vh * 0.48 + Math.sin(p.spiralAngle + 1.5) * (vh * 0.58);

          const wx = lerp(startX, p.p5x, converge);
          const wy = lerp(startY, p.p5y, converge);
          const lStamp = loveStamps[p.loveIdx];
          const sc = lerp(1.05, 0.52, converge);

          ctx.globalAlpha = swarmAlpha * 0.76;
          ctx.drawImage(
            lStamp.canvas,
            wx - lStamp.w * sc * 0.5,
            wy - lStamp.h * sc * 0.5,
            lStamp.w * sc,
            lStamp.h * sc
          );
        }
        ctx.globalAlpha = 1;
      }
    }

    // 5. Finale crest heart & floating "I Love You" whispers strictly outside the portrait
    if (finaleStrength > 0.01) {
      drawFinaleCrestAndFloatingWhispers(t, rect, drawX, drawY, finaleStrength);
    }
  }

  /**
   * Draws a luminous glowing pink heart aura BEHIND the portrait rectangle so its
   * graceful arches and bottom point embrace the photograph from behind without
   * drawing any line over her face!
   */
  function drawBehindPortraitGlowingHeart(t, rect, drawX, drawY, strength) {
    const cx = drawX + rect.w * 0.5;
    const cy = drawY + rect.h * 0.5;
    const pulse = 1 + 0.024 * Math.sin(t * 2.1);

    // Sized so top lobes peek gracefully above the portrait & bottom point glows beneath it
    const spanY = rect.h * 1.24 * pulse;
    const spanX = Math.max(rect.w * 0.78, spanY * 1.08) * pulse;
    const unitX = spanX / 32;
    const unitY = spanY / 30;

    ctx.save();
    ctx.beginPath();
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const st = Math.sin(ang);
      const hx = 16 * st * st * st;
      const hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang));
      const px = cx + hx * unitX;
      const py = cy + (hy - 1.5) * unitY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    // Soft rose radial aura fill behind the heart
    const hFill = ctx.createRadialGradient(cx, cy, rect.h * 0.2, cx, cy, Math.max(spanX, spanY) * 0.65);
    hFill.addColorStop(0, `rgba(255, 68, 136, ${(0.14 * strength).toFixed(3)})`);
    hFill.addColorStop(1, 'rgba(255, 68, 136, 0)');
    ctx.fillStyle = hFill;
    ctx.fill();

    // Outer dreamy pink neon glow
    ctx.shadowColor = 'rgba(255, 58, 128, 0.9)';
    ctx.shadowBlur = 30;
    ctx.strokeStyle = `rgba(255, 110, 164, ${(0.58 * strength).toFixed(3)})`;
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Crisp inner blush-pink core line
    ctx.shadowBlur = 10;
    ctx.strokeStyle = `rgba(255, 218, 234, ${(0.72 * strength).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawFinaleCrestAndFloatingWhispers(t, rect, drawX, drawY, strength) {
    const cx = drawX + rect.w * 0.5;
    const pulse = 1 + 0.05 * Math.sin(t * 2.4);

    // Delicate glowing pink heart jewel perched just above the portrait top border
    const crestY = drawY - 15;
    if (crestY > 14 && currentInspectZoom < 1.15) {
      ctx.save();
      ctx.translate(cx, crestY);
      const cs = (isMobile ? 0.62 : 0.78) * pulse;
      ctx.scale(cs, cs);
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const st = Math.sin(a);
        const x = 16 * st * st * st;
        const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.shadowColor = 'rgba(255, 68, 136, 0.95)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = `rgba(255, 102, 158, ${(0.92 * strength).toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    }

    // Tiny "I Love You" words gently floating around the outer space (never overlapping portrait or bottom caption)
    const hudSafeBottom = vh - 86;
    for (let i = 0; i < finaleFloaters.length; i++) {
      const fl = finaleFloaters[i];
      const ang = fl.baseAngle + t * fl.speed;
      const fx = vw * 0.5 + Math.cos(ang) * fl.rx;
      const fy = vh * 0.465 + Math.sin(ang) * fl.ry + Math.sin(t * fl.bobFreq + fl.phase) * fl.bobAmp;

      // Smooth exclusion zone over the portrait & bottom HUD caption
      const pad = 22;
      if (
        fx > drawX - pad &&
        fx < drawX + rect.w + pad &&
        fy > drawY - pad &&
        fy < drawY + rect.h + pad
      ) {
        continue;
      }
      if (fy > hudSafeBottom && Math.abs(fx - vw * 0.5) < 220) {
        continue;
      }

      const twinkle = 0.68 + 0.32 * Math.sin(t * 1.7 + fl.phase);
      const a = fl.alpha * strength * twinkle;
      if (a <= 0.02) continue;

      const stamp = loveStamps[fl.stampIdx];
      const dw = stamp.w * fl.scale;
      const dh = stamp.h * fl.scale;

      ctx.globalAlpha = a;
      ctx.drawImage(stamp.canvas, fx - dw * 0.5, fy - dh * 0.5, dw, dh);
    }
    ctx.globalAlpha = 1;
  }

  function roundRectPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  // ============================================================================
  // 8. HUD SYNC, CONTROLS & ANIMATION LOOP
  // ============================================================================
  function updateHudState(t) {
    let sceneIdx = 0;
    if (t >= TIMELINE.S5_START) sceneIdx = 4;
    else if (t >= TIMELINE.S4_START) sceneIdx = 3;
    else if (t >= TIMELINE.S3_START) sceneIdx = 2;
    else if (t >= TIMELINE.S2_START) sceneIdx = 1;

    for (let i = 0; i < sceneDots.length; i++) {
      sceneDots[i].classList.toggle('active', i === sceneIdx);
    }

    const whisperIdx = t >= TIMELINE.S5_END ? 5 : sceneIdx;
    if (whisperIdx !== activeWhisperIndex) {
      activeWhisperIndex = whisperIdx;
      whisperEl.style.opacity = '0';
      whisperEl.style.transform = 'translateY(4px)';
      setTimeout(() => {
        whisperEl.textContent = WHISPERS[whisperIdx] || '';
        whisperEl.style.opacity = '1';
        whisperEl.style.transform = 'translateY(0)';
      }, 220);
    }

    const showInspect = t >= TIMELINE.S5_END - 2.0;
    inspectBtn.classList.toggle('hidden', !showInspect);
  }

  function tick(now) {
    if (!running) return;
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min((now - lastFrameTime) / 1000, 0.065);
    lastFrameTime = now;
    elapsed += dt;

    drawBackground(elapsed);
    drawScene1Carpet(elapsed);
    drawKineticSorrySwarm(elapsed);
    drawScene4Rose(elapsed);
    drawScene5PortraitAndFinale(elapsed, dt);
    updateHudState(elapsed);

    requestAnimationFrame(tick);
  }

  function jumpToScene(sceneIndex) {
    inspectZoomActive = false;
    inspectBtn.classList.remove('active');
    inspectBtnLabel.textContent = 'Magnify Words';
    elapsed = SCENE_STARTS[clamp(sceneIndex, 0, SCENE_STARTS.length - 1)];
    lastFrameTime = performance.now();
    wakeHud();
  }

  function wakeHud() {
    hud.classList.remove('idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      hud.classList.add('idle');
    }, 3600);
  }

  function bindEvents() {
    let resizeTimeout = null;
    window.addEventListener('resize', () => {
      if (resizeTimeout) clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        resizeCanvas();
      }, 120);
    });

    sceneDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.getAttribute('data-scene') || '0', 10);
        jumpToScene(idx);
      });
    });

    replayBtn.addEventListener('click', () => {
      jumpToScene(0);
    });

    inspectBtn.addEventListener('click', () => {
      inspectZoomActive = !inspectZoomActive;
      inspectBtn.classList.toggle('active', inspectZoomActive);
      inspectBtnLabel.textContent = inspectZoomActive ? 'Full Portrait' : 'Magnify Words';
      wakeHud();
    });

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX / Math.max(1, vw);
      pointer.y = e.clientY / Math.max(1, vh);
      pointer.active = true;
      wakeHud();
    });

    window.addEventListener('pointerdown', (e) => {
      pointer.x = e.clientX / Math.max(1, vw);
      pointer.y = e.clientY / Math.max(1, vh);
      pointer.active = true;
      wakeHud();
    });
  }

  window.__setStoryTime = function (seconds) {
    elapsed = Math.max(0, Number(seconds) || 0);
    lastFrameTime = performance.now();
  };

  // ============================================================================
  // 9. BOOTSTRAP (Preload Reference Photo -> Build Offscreen Art -> Start!)
  // ============================================================================
  async function init() {
    resizeCanvas();
    bindEvents();

    try {
      preloaderText.textContent = 'Loading memories & typography\u2026';
      const [img] = await Promise.all([
        preloadPhoto(PHOTO_PATH),
        waitForFonts(),
      ]);
      referenceImg = img;

      buildWordStampCaches();
      roseCanvas = buildRealisticRoseCanvas();
      buildTypographyPortrait(referenceImg);
      buildSceneFormations();

      preloader.classList.add('hidden');
      running = true;
      lastFrameTime = performance.now();
      wakeHud();
      requestAnimationFrame(tick);
    } catch (err) {
      console.error('Initialization error:', err);
      preloaderText.textContent = 'Unable to load ./assets/photo.webp. Please ensure assets/photo.webp is present.';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
