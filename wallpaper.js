/**
 * ============================================================================
 * LIVING ASCII PORTRAIT — "RUKSANA"
 * CORE RENDERING & INTERACTION ENGINE
 * ============================================================================
 * High-performance HTML5 Canvas creative coding engine.
 * Converts source portrait photography into a living, breathing,
 * cinematic ASCII character matrix against a pure black digital void.
 *
 * KEY HIGHLIGHTS:
 * 1. STRICTLY PROTECTED FACE:
 *    - Eyes, pupils, eyebrows, forehead, nose, lips, cheeks, chin, jawline are
 *      enclosed in a normalized polygon mask and 100% locked.
 *    - Zero particle displacement, zero wave distortion, zero character replacement.
 *    - Face remains completely stable, crisp, and recognizable at all times.
 *
 * 2. CONTROLLED CURSOR & SELECTIVE BODY-PART ANIMATION:
 *    - Hair Region: Gentle breeze wave motion + subtle cursor dispersion (max 3.8px).
 *    - Chest & Shoulders: Soft breathing wave + gentle cursor response (max 2.8px).
 *    - Hand Region: Subtle floating movement + delicate cursor response (max 3.2px).
 *    - Particles smoothly return to their exact origin via spring-damper physics with
 *      ZERO permanent drift.
 *
 * 3. NO EYE-TRACKING:
 *    - All gaze tracking, pupil steering, and ocular manipulation are completely removed.
 *
 * 4. SIGNATURE & AMBIENT ATMOSPHERE:
 *    - Dedicated vertical clearance for top-center "Ruksana" signature.
 *    - Tiny floating ambient ASCII particles, peripheral code streams, and subtle vignette.
 */

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. CONFIGURATION & STATE
    // -------------------------------------------------------------------------
    const CONFIG = window.PORTRAIT_DATA || {};

    const TYPO = CONFIG.typography || {
        fontFamily: 'Consolas, ui-monospace, SFMono-Regular, Menlo, Monaco, "Liberation Mono", monospace',
        desktopGridRows: 88,
        mobileGridRows: 65,
        charAspect: 0.54,
        lineHeightMultiplier: 0.98,
        letterSpacingMultiplier: 1.0
    };

    const TONE = CONFIG.toneMapping || {
        shadowFloor: 0.08,
        contrast: 1.35,
        brightness: 1.15,
        gamma: 0.85,
        blackThreshold: 0.02
    };

    const ANIM = CONFIG.animation || {
        revealDuration: 2200,
        revealFuzziness: 0.28,
        flickerAlphaJitter: 0.08,
        breathingSpeed: 0.0013,
        breathingIntensity: 0.8
    };

    // Controlled Interaction Physics
    const INTERACT = (CONFIG.interaction) || {
        enabled: true,
        radius: 85,
        maxDisplacement: 4.2,
        strength: 2.2,
        damping: 0.82,
        returnSpring: 0.12
    };

    // Body Regions & Normalized Polygon Masks
    const REGIONS = (CONFIG.bodyRegions) || {
        facePolygon: [
            [0.32, 0.14],
            [0.48, 0.12],
            [0.60, 0.18],
            [0.64, 0.27],
            [0.61, 0.38],
            [0.55, 0.44],
            [0.49, 0.52],
            [0.38, 0.54],
            [0.28, 0.50],
            [0.24, 0.38],
            [0.25, 0.25]
        ],
        handPolygon: [
            [0.53, 0.39],
            [0.67, 0.38],
            [0.76, 0.45],
            [0.74, 0.55],
            [0.58, 0.56],
            [0.52, 0.47]
        ],
        chestThresholdV: 0.53,
        dynamics: {
            hair: { waveSpeed: 0.0016, waveAmpX: 1.6, waveAmpY: 0.8, cursorRepulsion: 3.8 },
            chest: { breatheSpeed: 0.0013, breatheAmpY: 1.0, breatheAmpX: 0.5, cursorRepulsion: 2.8 },
            hand: { floatSpeed: 0.0017, floatAmp: 0.7, cursorRepulsion: 3.2 },
            face: { protected: true, displacement: 0, wave: 0, stable: true }
        }
    };

    // Active Character Ramp
    const activeRampKey = CONFIG.activeRamp || "cinematic";
    const CHAR_RAMP = (CONFIG.characterRamps && CONFIG.characterRamps[activeRampKey])
        ? CONFIG.characterRamps[activeRampKey]
        : "  .:;~-+=/?|()[]{}*170#%&8WM@$";
    const RAMP_LEN = CHAR_RAMP.length;

    // Palette
    const COLOR_BG = (CONFIG.colors && CONFIG.colors.background) || "#000000";
    const COLOR_TEXT = (CONFIG.colors && CONFIG.colors.primaryWhite) || "#FFFFFF";

    // Engine Core State
    const state = {
        canvas: null,
        ctx: null,
        dpr: 1,
        width: 0,
        height: 0,

        // Source image and luminance cache
        sourceImage: null,
        imgWidth: 0,
        imgHeight: 0,
        lumMap: null,
        lumWidth: 0,
        lumHeight: 0,

        // Grid layout
        gridCols: 0,
        gridRows: 0,
        cellWidth: 0,
        cellHeight: 0,
        fontSize: 14,
        gridStartX: 0,
        gridStartY: 0,
        gridPixelWidth: 0,
        gridPixelHeight: 0,

        // Cell dynamic data
        cells: [],

        // Animation timing
        startTime: 0,
        currentTime: 0,
        isRevealing: true,

        // Mouse & Pointer Interaction
        pointer: {
            x: -9999,
            y: -9999,
            isActive: false,
            lastMoved: 0
        },

        // Ambient Aesthetics
        ambientParticles: [],
        codeRainColumns: [],

        // RAF Handle
        rafId: null
    };

    // -------------------------------------------------------------------------
    // 2. RAY-CASTING POINT-IN-POLYGON CLASSIFICATION
    // -------------------------------------------------------------------------
    function isPointInPolygon(u, v, poly) {
        if (!poly || poly.length < 3) return false;
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i][0], yi = poly[i][1];
            const xj = poly[j][0], yj = poly[j][1];
            const intersect = ((yi > v) !== (yj > v)) &&
                (u < (xj - xi) * (v - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    function classifyCellRegion(u, v, lum) {
        if (lum < TONE.blackThreshold) {
            return 'void';
        }

        // 1. STRICT PRIORITY: Protected Face Region
        if (isPointInPolygon(u, v, REGIONS.facePolygon)) {
            return 'face';
        }

        // 2. Hand Region (supporting cheek/chin)
        if (isPointInPolygon(u, v, REGIONS.handPolygon)) {
            return 'hand';
        }

        // 3. Chest & Shoulders Region
        if (v >= REGIONS.chestThresholdV) {
            return 'chest';
        }

        // 4. Hair Region (above chest, surrounding face and hand)
        return 'hair';
    }

    // -------------------------------------------------------------------------
    // 3. AMBIENT PARTICLES & MATRIX STREAMS INITIALIZATION
    // -------------------------------------------------------------------------
    const AMBIENT_CHARS = [".", ":", "*", "+", "/", "0", "1", "·", "✦", "°"];
    const MATRIX_CHARS = ["0", "1", "7", "·", "✦", "°", "~", "+", "x", "z", "8", "#", "░", "<", "/"];

    function initAmbientElements() {
        const w = state.width || window.innerWidth;
        const h = state.height || window.innerHeight;

        // Tiny floating ambient ASCII characters outside portrait
        const count = 65;
        state.ambientParticles = [];
        for (let i = 0; i < count; i++) {
            state.ambientParticles.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.22,
                vy: (Math.random() - 0.5) * 0.18,
                char: AMBIENT_CHARS[Math.floor(Math.random() * AMBIENT_CHARS.length)],
                baseAlpha: 0.08 + Math.random() * 0.28,
                twinkleSpeed: 0.0012 + Math.random() * 0.0028,
                twinkleOffset: Math.random() * Math.PI * 2,
                size: 9 + Math.random() * 4
            });
        }

        // Peripheral code rain columns in outer margins
        state.codeRainColumns = [];
        const numCols = 18;
        for (let i = 0; i < numCols; i++) {
            const side = i < numCols / 2 ? 'left' : 'right';
            state.codeRainColumns.push({
                side: side,
                relX: (i % (numCols / 2)) / (numCols / 2),
                y: Math.random() * h,
                speed: 0.4 + Math.random() * 0.9,
                chars: Array.from({ length: 12 + Math.floor(Math.random() * 8) }, () =>
                    MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)]
                ),
                charChangeTimer: 0,
                baseOpacity: 0.05 + Math.random() * 0.11
            });
        }
    }

    // -------------------------------------------------------------------------
    // 4. IMAGE PREPARATION & LUMINANCE CACHE
    // -------------------------------------------------------------------------
    function initImage() {
        const img = new Image();
        img.crossOrigin = "anonymous";

        img.onload = function () {
            state.sourceImage = img;
            state.imgWidth = img.naturalWidth || img.width;
            state.imgHeight = img.naturalHeight || img.height;
            buildLuminanceMap(img);
            recalculateLayout();
            initAmbientElements();
            startLoop();
        };

        img.onerror = function () {
            console.warn("Primary image source failed to load. Trying fallback...");
            if (img.src !== (CONFIG.fallbackSrc || "original.jpg")) {
                img.src = CONFIG.fallbackSrc || "original.jpg";
            }
        };

        if (CONFIG.imageDataUrl && CONFIG.imageDataUrl.length > 50) {
            img.src = CONFIG.imageDataUrl;
        } else {
            img.src = CONFIG.imageSrc || "portrait.jpg";
        }
    }

    function buildLuminanceMap(img) {
        const offCanvas = document.createElement("canvas");
        const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });

        const maxDim = 400;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
            if (w > h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
            } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
            }
        }

        offCanvas.width = w;
        offCanvas.height = h;
        offCtx.drawImage(img, 0, 0, w, h);

        const imgData = offCtx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const totalPixels = w * h;
        const lum = new Float32Array(totalPixels);

        for (let i = 0; i < totalPixels; i++) {
            const idx = i * 4;
            const r = data[idx] / 255.0;
            const g = data[idx + 1] / 255.0;
            const b = data[idx + 2] / 255.0;

            let l = 0.2126 * r + 0.7152 * g + 0.0722 * b;

            l = Math.pow(l, TONE.gamma);
            l = (l - 0.5) * TONE.contrast + 0.5;
            l = l * TONE.brightness;
            lum[i] = Math.max(0, Math.min(1, l));
        }

        state.lumMap = lum;
        state.lumWidth = w;
        state.lumHeight = h;
    }

    function sampleLuminance(u, v) {
        if (!state.lumMap) return 0;
        const w = state.lumWidth;
        const h = state.lumHeight;

        const x = Math.max(0, Math.min(w - 1, u * (w - 1)));
        const y = Math.max(0, Math.min(h - 1, v * (h - 1)));

        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const x1 = Math.min(w - 1, x0 + 1);
        const y1 = Math.min(h - 1, y0 + 1);

        const fx = x - x0;
        const fy = y - y0;

        const top = state.lumMap[y0 * w + x0] * (1 - fx) + state.lumMap[y0 * w + x1] * fx;
        const bottom = state.lumMap[y1 * w + x0] * (1 - fx) + state.lumMap[y1 * w + x1] * fx;

        return top * (1 - fy) + bottom * fy;
    }

    // -------------------------------------------------------------------------
    // 5. RESPONSIVE GRID LAYOUT & CELL INITIALIZATION
    // -------------------------------------------------------------------------
    function recalculateLayout() {
        if (!state.canvas || !state.sourceImage) return;

        const w = state.canvas.clientWidth || window.innerWidth;
        const h = state.canvas.clientHeight || window.innerHeight;

        state.width = w;
        state.height = h;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);

        state.canvas.width = Math.floor(w * state.dpr);
        state.canvas.height = Math.floor(h * state.dpr);
        state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        const isMobile = w < 768;
        const targetRows = isMobile ? TYPO.mobileGridRows : TYPO.desktopGridRows;

        const imgAspect = (state.imgWidth && state.imgHeight) ? (state.imgWidth / state.imgHeight) : 0.79;
        const charAspect = TYPO.charAspect;

        // Ensure vertical clearance for top signature "Ruksana"
        const topHeaderReserve = isMobile ? 70 : 88;
        const maxGridHeight = (h - topHeaderReserve) * 0.92;
        const maxGridWidth = w * 0.88;

        let cellH = maxGridHeight / targetRows;
        let cellW = cellH * charAspect;

        let numCols = Math.round((targetRows * cellH * imgAspect) / cellW);
        let totalGridW = numCols * cellW;
        let totalGridH = targetRows * cellH;

        if (totalGridW > maxGridWidth) {
            const scale = maxGridWidth / totalGridW;
            cellH *= scale;
            cellW *= scale;
            totalGridW = numCols * cellW;
            totalGridH = targetRows * cellH;
        }

        state.cellWidth = cellW;
        state.cellHeight = cellH;
        state.fontSize = Math.max(7, Math.floor(cellH * 0.96));
        state.gridCols = numCols;
        state.gridRows = targetRows;
        state.gridPixelWidth = totalGridW;
        state.gridPixelHeight = totalGridH;
        state.gridStartX = Math.floor((w - totalGridW) / 2);

        // Position portrait cleanly below signature
        const availableVerticalSpace = h - totalGridH;
        state.gridStartY = Math.max(topHeaderReserve + 10, Math.floor(availableVerticalSpace / 2) + 24);

        buildGridCells();
    }

    function buildGridCells() {
        const cols = state.gridCols;
        const rows = state.gridRows;
        const startX = state.gridStartX;
        const startY = state.gridStartY;
        const cellW = state.cellWidth;
        const cellH = state.cellHeight;

        state.cells = new Array(cols * rows);

        for (let r = 0; r < rows; r++) {
            const v = (r + 0.5) / rows;
            for (let c = 0; c < cols; c++) {
                const u = (c + 0.5) / cols;
                const lum = sampleLuminance(u, v);
                const region = classifyCellRegion(u, v, lum);

                // Compute exact static anchor positions
                const originX = startX + c * cellW + (cellW * 0.5);
                const originY = startY + r * cellH + (cellH * 0.5);

                // Map to static ASCII character
                let char = " ";
                if (lum >= TONE.blackThreshold) {
                    const rampIdx = Math.min(RAMP_LEN - 1, Math.floor(lum * RAMP_LEN));
                    char = CHAR_RAMP[rampIdx];
                }

                // Staggered reveal delay from center
                const centerDist = Math.hypot(u - 0.5, v - 0.42);
                const revealDelay = centerDist * (ANIM.revealDuration * 0.72) + Math.random() * (ANIM.revealDuration * 0.28);

                state.cells[r * cols + c] = {
                    c: c,
                    r: r,
                    u: u,
                    v: v,
                    lum: lum,
                    region: region,
                    char: char,
                    originX: originX,
                    originY: originY,
                    currentX: originX,
                    currentY: originY,
                    vx: 0,
                    vy: 0,
                    revealDelay: revealDelay,
                    flickerPhase: Math.random() * Math.PI * 2
                };
            }
        }
    }

    // -------------------------------------------------------------------------
    // 6. CONTROLLED PHYSICS & REGION-SELECTIVE ANIMATION
    // -------------------------------------------------------------------------
    function updateCellsPhysics(time) {
        const cells = state.cells;
        const numCells = cells.length;
        if (!numCells) return;

        const pointer = state.pointer;
        const isPointerActive = pointer.isActive && (time - pointer.lastMoved < 2500);

        const radius = INTERACT.radius;
        const radiusSq = radius * radius;
        const returnSpring = INTERACT.returnSpring;
        const damping = INTERACT.damping;

        const dynamics = REGIONS.dynamics;

        for (let i = 0; i < numCells; i++) {
            const cell = cells[i];

            // 1. STRICTLY PROTECTED FACE REGION:
            // 100% frozen facial stability. Never waves, never displaces.
            if (cell.region === 'face' || cell.region === 'void') {
                cell.currentX = cell.originX;
                cell.currentY = cell.originY;
                cell.vx = 0;
                cell.vy = 0;
                continue;
            }

            // 2. REGION-BASED AMBIENT WAVE MOTION
            let waveX = 0;
            let waveY = 0;
            let maxDisp = INTERACT.maxDisplacement;

            if (cell.region === 'hair') {
                // Natural breeze wave flowing through hair strands
                const hDyn = dynamics.hair;
                waveX = Math.sin(time * hDyn.waveSpeed + cell.r * 0.18 + cell.c * 0.08) * hDyn.waveAmpX;
                waveY = Math.cos(time * 0.0012 + cell.c * 0.12) * hDyn.waveAmpY;
                maxDisp = hDyn.cursorRepulsion || 3.8;
            } else if (cell.region === 'chest') {
                // Gentle rhythmic breathing movement
                const cDyn = dynamics.chest;
                waveX = Math.sin(time * 0.0010 + cell.c * 0.06) * cDyn.breatheAmpX;
                waveY = Math.sin(time * cDyn.breatheSpeed) * cDyn.breatheAmpY;
                maxDisp = cDyn.cursorRepulsion || 2.8;
            } else if (cell.region === 'hand') {
                // Subtle floating/resting movement
                const handDyn = dynamics.hand;
                waveX = Math.cos(time * handDyn.floatSpeed + cell.r * 0.14) * handDyn.floatAmp;
                waveY = Math.sin(time * 0.0015 + cell.c * 0.10) * handDyn.floatAmp;
                maxDisp = handDyn.cursorRepulsion || 3.2;
            }

            // Target position without cursor push
            let targetX = cell.originX + waveX;
            let targetY = cell.originY + waveY;

            // 3. CONTROLLED CURSOR INTERACTION (Nearby particles gently move away, max 3-5px)
            if (isPointerActive) {
                const dx = cell.currentX - pointer.x;
                const dy = cell.currentY - pointer.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < radiusSq && distSq > 0.01) {
                    const dist = Math.sqrt(distSq);
                    const normDist = 1.0 - (dist / radius);
                    // Smooth quadratic easing: delicate push that falls off gracefully
                    const ease = normDist * normDist;
                    const force = ease * maxDisp;

                    targetX += (dx / dist) * force;
                    targetY += (dy / dist) * force;
                }
            }

            // 4. SPRING-DAMPER RESTORATION (Smooth recovery, zero permanent drift)
            const fx = (targetX - cell.currentX) * returnSpring;
            const fy = (targetY - cell.currentY) * returnSpring;

            cell.vx = (cell.vx + fx) * damping;
            cell.vy = (cell.vy + fy) * damping;

            cell.currentX += cell.vx;
            cell.currentY += cell.vy;
        }
    }

    // -------------------------------------------------------------------------
    // 7. AMBIENT AESTHETICS (STARDUST, CODE RAIN, VIGNETTE, TELEMETRY)
    // -------------------------------------------------------------------------
    function renderAmbientAesthetics(ctx, time) {
        const w = state.width;
        const h = state.height;
        const leftBoundary = state.gridStartX;
        const rightBoundary = state.gridStartX + state.gridPixelWidth;

        // --- LAYER A: TINY FLOATING AMBIENT PARTICLES ---
        ctx.save();
        ctx.font = '10px Consolas, ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const parts = state.ambientParticles;
        const pointer = state.pointer;

        for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0) p.x = w;
            if (p.x > w) p.x = 0;
            if (p.y < 0) p.y = h;
            if (p.y > h) p.y = 0;

            // Avoid drawing inside the central dense portrait
            const isInsidePortrait = (p.x > leftBoundary + 30 && p.x < rightBoundary - 30 &&
                                      p.y > state.gridStartY + 30 && p.y < state.gridStartY + state.gridPixelHeight - 30);
            if (isInsidePortrait) continue;

            const twinkle = 0.6 + 0.4 * Math.sin(time * p.twinkleSpeed + p.twinkleOffset);
            let alpha = p.baseAlpha * twinkle;

            // Proximity glow
            if (pointer.isActive) {
                const dist = Math.hypot(pointer.x - p.x, pointer.y - p.y);
                if (dist < 140) {
                    alpha = Math.min(0.85, alpha + (1.0 - (dist / 140)) * 0.45);
                }
            }

            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.fillText(p.char, p.x, p.y);
        }
        ctx.restore();

        // --- LAYER B: SUBTLE PERIPHERAL MATRIX CODE RAIN ---
        ctx.save();
        ctx.font = '11px Consolas, ui-monospace, monospace';
        ctx.textAlign = 'center';

        const cols = state.codeRainColumns;
        for (let i = 0; i < cols.length; i++) {
            const col = cols[i];
            let colX = 0;
            if (col.side === 'left') {
                const avail = Math.max(20, leftBoundary - 35);
                colX = 25 + col.relX * avail;
            } else {
                const avail = Math.max(20, (w - rightBoundary) - 35);
                colX = rightBoundary + 25 + col.relX * avail;
            }

            col.y += col.speed;
            if (col.y > h + 180) col.y = -100;

            col.charChangeTimer++;
            if (col.charChangeTimer > 40) {
                col.charChangeTimer = 0;
                const idx = Math.floor(Math.random() * col.chars.length);
                col.chars[idx] = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
            }

            for (let j = 0; j < col.chars.length; j++) {
                const charY = col.y - (j * 15);
                if (charY < -20 || charY > h + 20) continue;

                let alpha = col.baseOpacity;
                if (j === 0) {
                    alpha = Math.min(0.40, col.baseOpacity * 2.8);
                    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
                } else {
                    alpha = col.baseOpacity * (1 - (j / col.chars.length));
                    ctx.fillStyle = `rgba(215, 225, 220, ${alpha.toFixed(3)})`;
                }

                ctx.fillText(col.chars[j], colX, charY);
            }
        }
        ctx.restore();

        // --- LAYER C: SUBTLE CINEMATIC VIGNETTE ---
        ctx.save();
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        grad.addColorStop(0, "rgba(0, 0, 0, 0)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0.65)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // --- LAYER D: MINIMALIST GALLERY MONOSPACE TELEMETRY BADGES ---
        renderGalleryTelemetry(ctx, w, h);
    }

    function renderGalleryTelemetry(ctx, w, h) {
        ctx.save();
        ctx.font = '10px Consolas, ui-monospace, SFMono-Regular, monospace';
        ctx.textBaseline = 'top';

        const padding = 28;
        const colorMuted = 'rgba(255, 255, 255, 0.28)';
        const colorHighlight = 'rgba(255, 255, 255, 0.65)';

        // Top-Left: Artwork Identification
        ctx.textAlign = 'left';
        ctx.fillStyle = colorHighlight;
        ctx.fillText('\u250C\u2500 LIVING ASCII PORTRAIT // "RUKSANA"', padding, padding);
        ctx.fillStyle = colorMuted;
        ctx.fillText('\u2514\u2500 LATENT GENERATIVE MATRIX \u00B7 2026', padding, padding + 15);

        // Top-Right: Masking & Protection Status (NO gaze tracking references)
        ctx.textAlign = 'right';
        ctx.fillStyle = colorHighlight;
        ctx.fillText('[ MASKING: REGION ISOLATED ]', w - padding, padding);
        ctx.fillStyle = colorMuted;
        ctx.fillText('[ FACE: PROTECTED \u00B7 60FPS ]', w - padding, padding + 15);

        // Bottom-Left: Live Cursor Coordinates
        ctx.textBaseline = 'bottom';
        ctx.textAlign = 'left';
        let coordText = 'CURSOR // INTERACTIVE LATENT FIELD';
        if (state.pointer.isActive) {
            const px = String(Math.max(0, Math.round(state.pointer.x))).padStart(4, '0');
            const py = String(Math.max(0, Math.round(state.pointer.y))).padStart(4, '0');
            coordText = `CURSOR // X: ${px} \u00B7 Y: ${py}`;
        }
        ctx.fillStyle = colorMuted;
        ctx.fillText(coordText, padding, h - padding);

        // Bottom-Right: System Specs
        ctx.textAlign = 'right';
        ctx.fillStyle = colorMuted;
        ctx.fillText(`MONOCHROME CANVAS // ${state.gridCols}\u00D7${state.gridRows} GLYPHS`, w - padding, h - padding);

        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // 8. CORE ASCII PORTRAIT RENDERING
    // -------------------------------------------------------------------------
    function renderPortrait(time) {
        const ctx = state.ctx;
        const cells = state.cells;
        const numCells = cells.length;
        if (!numCells) return;

        ctx.font = `${state.fontSize}px ${TYPO.fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const elapsed = time - state.startTime;

        for (let i = 0; i < numCells; i++) {
            const cell = cells[i];

            // Staggered reveal logic
            if (state.isRevealing) {
                if (elapsed < cell.revealDelay) {
                    continue;
                }
            }

            const char = cell.char;
            if (!char || char === " ") {
                continue;
            }

            const lum = cell.lum;

            // Face characters have 0 flicker for rock-solid stability!
            let alpha = lum * 1.05;
            if (cell.region !== 'face') {
                const flicker = Math.sin(time * 0.003 + cell.flickerPhase) * ANIM.flickerAlphaJitter;
                alpha += flicker;
            }

            alpha = Math.max(0.12, Math.min(1.0, alpha));

            // Specular highlights on brightest characters
            if (lum > 0.88) {
                ctx.fillStyle = COLOR_TEXT;
            } else {
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            }

            ctx.fillText(char, cell.currentX, cell.currentY);
        }

        if (state.isRevealing && elapsed > ANIM.revealDuration + 800) {
            state.isRevealing = false;
        }
    }

    // -------------------------------------------------------------------------
    // 9. ANIMATION LOOP
    // -------------------------------------------------------------------------
    function render(timestamp) {
        state.currentTime = timestamp;
        if (!state.startTime) state.startTime = timestamp;

        const ctx = state.ctx;
        if (!ctx) return;

        // Clear screen to pure black
        ctx.fillStyle = COLOR_BG;
        ctx.fillRect(0, 0, state.width, state.height);

        // Update selective body physics & cursor interaction
        updateCellsPhysics(timestamp);

        // Render ambient aesthetics (particles, code streams, vignette, telemetry)
        renderAmbientAesthetics(ctx, timestamp);

        // Render the living ASCII portrait
        renderPortrait(timestamp);

        state.rafId = requestAnimationFrame(render);
    }

    function startLoop() {
        if (state.rafId) cancelAnimationFrame(state.rafId);
        state.startTime = 0;
        state.isRevealing = true;
        state.rafId = requestAnimationFrame(render);
    }

    // -------------------------------------------------------------------------
    // 10. EVENT LISTENERS & INTERACTION BINDINGS
    // -------------------------------------------------------------------------
    function bindEvents() {
        // Window Resize
        let resizeTimeout;
        window.addEventListener("resize", function () {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(function () {
                recalculateLayout();
                initAmbientElements();
            }, 100);
        }, { passive: true });

        // Pointer / Mouse Tracking
        window.addEventListener("mousemove", function (e) {
            state.pointer.x = e.clientX;
            state.pointer.y = e.clientY;
            state.pointer.isActive = true;
            state.pointer.lastMoved = performance.now();
        }, { passive: true });

        window.addEventListener("mouseleave", function () {
            state.pointer.isActive = false;
        }, { passive: true });

        // Touch Tracking for Mobile / Tablets
        window.addEventListener("touchstart", function (e) {
            if (e.touches && e.touches.length > 0) {
                state.pointer.x = e.touches[0].clientX;
                state.pointer.y = e.touches[0].clientY;
                state.pointer.isActive = true;
                state.pointer.lastMoved = performance.now();
            }
        }, { passive: true });

        window.addEventListener("touchmove", function (e) {
            if (e.touches && e.touches.length > 0) {
                state.pointer.x = e.touches[0].clientX;
                state.pointer.y = e.touches[0].clientY;
                state.pointer.isActive = true;
                state.pointer.lastMoved = performance.now();
            }
        }, { passive: true });

        window.addEventListener("touchend", function () {
            state.pointer.isActive = false;
        }, { passive: true });

        // Click Trigger to Re-reveal
        window.addEventListener("click", function (e) {
            // Don't trigger if clicked near top signature
            if (e.clientY < 90) return;
            state.startTime = performance.now();
            state.isRevealing = true;
        });

        // Spacebar to trigger re-reveal
        window.addEventListener("keydown", function (e) {
            if (e.code === "Space") {
                state.startTime = performance.now();
                state.isRevealing = true;
            }
        });
    }

    // -------------------------------------------------------------------------
    // 11. INITIALIZATION
    // -------------------------------------------------------------------------
    function init() {
        const canvas = document.getElementById("wallpaper");
        if (!canvas) {
            console.error("Canvas element #wallpaper not found.");
            return;
        }

        state.canvas = canvas;
        state.ctx = canvas.getContext("2d", { alpha: false });

        bindEvents();
        initImage();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
