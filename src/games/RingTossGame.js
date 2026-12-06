import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from '../components/TopBar.js';
import { ResultModal } from '../components/ResultModal.js';
import { sound } from '../utils/audio.js';
import { pickPrizeForStars } from '../data/prizes.js';
import { recordRoundResult } from '../utils/storage.js';

const TOTAL_RINGS = 10;
const GRAVITY = 3.2;

const SODA_PALETTES = [
  { body: '#ef4444', shine: '#fca5a5', label: '#fef08a', cap: '#facc15' }, // น้ำแดง
  { body: '#22c55e', shine: '#86efac', label: '#ffffff', cap: '#ef4444' }, // น้ำเขียว
  { body: '#f97316', shine: '#fdba74', label: '#fef9c3', cap: '#38bdf8' }, // น้ำส้ม
  { body: '#38bdf8', shine: '#bae6fd', label: '#ffffff', cap: '#facc15' }, // น้ำฟ้า
  { body: '#a855f7', shine: '#d8b4fe', label: '#fef08a', cap: '#fb7185' }, // น้ำองุ่น
  { body: '#ec4899', shine: '#f9a8d4', label: '#ffffff', cap: '#facc15' }, // น้ำชมพู
];

const GOLD_PALETTE = {
  body: '#facc15',
  shine: '#fef9c3',
  label: '#7c2d12',
  cap: '#ffffff',
  isGold: true,
};

const RING_COLORS = ['#facc15', '#38bdf8', '#fb7185', '#4ade80', '#f97316'];

function createBottles() {
  const rows = [
    // Back row (deepest, highest points)
    { row: 2, z: 0.86, shelfLift: 0.30, xs: [-0.46, 0, 0.46], pts: 30 },
    // Middle row
    { row: 1, z: 0.56, shelfLift: 0.16, xs: [-0.62, -0.21, 0.21, 0.62], pts: 20 },
    // Front row
    { row: 0, z: 0.26, shelfLift: 0.03, xs: [-0.46, 0, 0.46], pts: 10 },
  ];

  const bottles = [];
  let colorIdx = 0;

  rows.forEach((r) => {
    r.xs.forEach((wx, idx) => {
      const isCenterGold = r.row === 2 && idx === 1;
      bottles.push({
        id: `${r.row}-${idx}`,
        row: r.row,
        wx,
        wz: r.z,
        shelfLift: r.shelfLift,
        points: isCenterGold ? 50 : r.pts,
        palette: isCenterGold ? GOLD_PALETTE : SODA_PALETTES[colorIdx++ % SODA_PALETTES.length],
        wobble: 0,
        ringColors: [],
      });
    });
  });

  return bottles;
}

export function RingTossGame({ isMuted, onToggleSound, onGoHome, onProgressUpdate, unlockedPrizes }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [ringsLeft, setRingsLeft] = useState(TOTAL_RINGS);
  const [roundResult, setRoundResult] = useState(null);
  const [showHint, setShowHint] = useState(true);

  const unlockedRef = useRef(unlockedPrizes);
  unlockedRef.current = unlockedPrizes;

  const gameRef = useRef(null);

  const initRound = useCallback(() => {
    setScore(0);
    setRingsLeft(TOTAL_RINGS);
    setRoundResult(null);
    setShowHint(true);
    gameRef.current = {
      score: 0,
      ringsLeft: TOTAL_RINGS,
      roundOver: false,
      bottles: createBottles(),
      activeRing: null,
      missedRings: [],
      particles: [],
      popups: [],
      nextRingColor: RING_COLORS[0],
      ringIndex: 0,
      drag: {
        active: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        curX: 0,
        curY: 0,
        samples: [],
      },
      time: 0,
    };
  }, []);

  useEffect(() => {
    initRound();
  }, [initRound]);

  const finishRound = useCallback(
    (finalScore) => {
      const stars = finalScore >= 160 ? 3 : finalScore >= 80 ? 2 : 1;
      const ticketsEarned = Math.max(10, Math.round(finalScore / 4) + stars * 5);
      const prize = pickPrizeForStars(stars, unlockedRef.current);
      const { progress, isNewBest, isNewPrize } = recordRoundResult(
        'ring-toss',
        finalScore,
        stars,
        ticketsEarned,
        prize?.id
      );
      onProgressUpdate(progress);
      sound.playFanfare();
      setRoundResult({
        score: finalScore,
        stars,
        ticketsEarned,
        prize,
        isNewBest,
        isNewPrize,
      });
    },
    [onProgressUpdate]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = 360;
    let height = 560;
    let dpr = 1;
    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    // 2.5D projection helper
    function project(wx, wy, wz) {
      const p = 1 / (1 + wz * 0.78);
      const groundY = height * 0.84 - wz * height * 0.34;
      const screenX = width * 0.5 + wx * width * 0.42 * p;
      const screenY = groundY - wy * height * 0.42 * p;
      return { x: screenX, y: screenY, p, groundY };
    }

    function computeLaunchVelocity(drag) {
      const dy = drag.startY - drag.curY;
      const dx = drag.curX - drag.startX;

      // Compute recent pointer velocity for snappy swipe feel
      let velVx = 0;
      let velVy = 0;
      const samples = drag.samples;
      if (samples.length >= 2) {
        const recent = samples[samples.length - 1];
        let oldest = samples[0];
        for (let i = samples.length - 2; i >= 0; i--) {
          if (recent.t - samples[i].t <= 140) {
            oldest = samples[i];
          } else {
            break;
          }
        }
        const dt = Math.max(16, recent.t - oldest.t) / 1000;
        velVx = (recent.x - oldest.x) / dt;
        velVy = (oldest.y - recent.y) / dt; // upward positive
      }

      const dragPower = Math.max(0, Math.min(1, (dy - 18) / (height * 0.34)));
      const speedPower = Math.max(0, Math.min(1, (velVy - 140) / 1100));
      const power = Math.max(dragPower, speedPower * 0.92);

      // Map power cleanly across all 3 bottle rows (wz 0.26..0.86) and clear back-row necks
      const vy = 1.15 + power * 1.22;
      const vz = 0.35 + power * 0.60;

      // Combine horizontal swipe delta and finger X offset so far-left/right bottles are easy to reach
      const estFlight = 0.55 + power * 0.50;
      const swipeOffset = dx / (width * 0.32);
      const screenOffset = (drag.curX - width * 0.5) / (width * 0.42);
      const targetWx = Math.max(-1.05, Math.min(1.05, swipeOffset * 0.6 + screenOffset * 0.45));
      const vx = targetWx / estFlight;

      return { vx, vy, vz, power };
    }

    function spawnParticles(x, y, color, count = 16) {
      const state = gameRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 70 + Math.random() * 140;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          size: 3 + Math.random() * 4,
          color: i % 2 === 0 ? '#fef08a' : color,
        });
      }
    }

    function spawnPopup(x, y, text, isBonus) {
      gameRef.current.popups.push({
        x,
        y,
        text,
        isBonus,
        life: 0,
        maxLife: 0.95,
      });
    }

    function checkAfterRingSettles() {
      const state = gameRef.current;
      if (state.ringsLeft <= 0 && !state.roundOver) {
        state.roundOver = true;
        setTimeout(() => {
          finishRound(state.score);
        }, 420);
      } else if (!state.roundOver) {
        state.ringIndex += 1;
        state.nextRingColor = RING_COLORS[state.ringIndex % RING_COLORS.length];
      }
    }

    function step(dt) {
      const state = gameRef.current;
      if (!state) return;
      state.time += dt;

      // Update bottle wobbles
      state.bottles.forEach((b) => {
        if (b.wobble > 0) {
          b.wobble = Math.max(0, b.wobble - dt * 2.2);
        }
      });

      // Update active flying or sliding ring
      const ring = state.activeRing;
      if (ring) {
        if (ring.mode === 'flying') {
          ring.wx += ring.vx * dt;
          ring.wy += ring.vy * dt;
          ring.wz += ring.vz * dt;
          ring.vy -= GRAVITY * dt; // Gravity
          ring.spin += dt * 7;

          // Check collision with bottle necks while descending
          if (ring.vy < 0.25) {
            for (let i = state.bottles.length - 1; i >= 0; i--) {
              const b = state.bottles[i];
              const neckWy = b.shelfLift + 0.25;
              const dx = Math.abs(ring.wx - b.wx);
              const dz = Math.abs(ring.wz - b.wz);
              const dy = Math.abs(ring.wy - neckWy);

              // Generous kid-friendly landing zone around bottle neck
              if (dx < 0.155 && dz < 0.14 && dy < 0.13) {
                ring.mode = 'sliding';
                ring.targetBottle = b;
                ring.slideProgress = 0;
                ring.wx = b.wx;
                ring.wz = b.wz;
                b.wobble = 1;

                state.score += b.points;
                setScore(state.score);

                const pos = project(b.wx, b.shelfLift + 0.26, b.wz);
                spawnParticles(pos.x, pos.y, ring.color, b.points >= 30 ? 22 : 14);
                spawnPopup(pos.x, pos.y - 18, `+${b.points}`, b.points >= 30);
                sound.playRingScore(b.points >= 30);
                break;
              } else if (!ring.clinked && dx < 0.2 && dz < 0.15 && dy < 0.11) {
                ring.clinked = true;
                b.wobble = 0.45;
                ring.vx += (ring.wx >= b.wx ? 0.25 : -0.25);
                ring.vy = 0.22;
                sound.playRingClink();
              }
            }
          }

          // Check ground/table miss
          if (ring.mode === 'flying' && (ring.wy <= 0.0 || ring.wz > 1.28)) {
            state.missedRings.push({
              wx: ring.wx,
              wy: Math.max(0.02, ring.wy),
              wz: Math.min(1.12, ring.wz),
              color: ring.color,
              life: 0,
            });
            state.activeRing = null;
            checkAfterRingSettles();
          }
        } else if (ring.mode === 'sliding') {
          ring.slideProgress += dt * 4.5;
          if (ring.slideProgress >= 1) {
            ring.targetBottle.ringColors.push(ring.color);
            state.activeRing = null;
            checkAfterRingSettles();
          }
        }
      }

      // Fade out missed rings
      state.missedRings = state.missedRings.filter((mr) => {
        mr.life += dt;
        return mr.life < 0.9;
      });

      // Update particles
      state.particles = state.particles.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        return pt.life < pt.maxLife;
      });

      // Update floating popups
      state.popups = state.popups.filter((pp) => {
        pp.life += dt;
        pp.y -= 42 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawStallBackdrop() {
      // Wooden booth background
      const boothTop = height * 0.08;
      const boothGrad = ctx.createLinearGradient(0, boothTop, 0, height * 0.78);
      boothGrad.addColorStop(0, '#581c87');
      boothGrad.addColorStop(0.55, '#7e22ce');
      boothGrad.addColorStop(1, '#c2410c');
      ctx.fillStyle = boothGrad;
      ctx.fillRect(width * 0.04, boothTop, width * 0.92, height * 0.72);

      // Side wooden posts
      ctx.fillStyle = '#78350f';
      ctx.fillRect(width * 0.02, boothTop, width * 0.045, height * 0.72);
      ctx.fillRect(width * 0.935, boothTop, width * 0.045, height * 0.72);

      // Striped red & yellow awning at top
      const stripes = 9;
      const awW = (width * 0.96) / stripes;
      const awY = height * 0.02;
      const awH = height * 0.09;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#facc15';
        const sx = width * 0.02 + i * awW;
        ctx.beginPath();
        ctx.roundRect(sx, awY, awW + 1, awH, [4, 4, 14, 14]);
        ctx.fill();
      }

      // Blinking fairground light bulbs along awning
      for (let i = 0; i < 11; i++) {
        const lx = width * 0.06 + (i / 10) * (width * 0.88);
        const ly = awY + awH - 2;
        const glowOn = Math.floor(gameRef.current.time * 3 + i) % 2 === 0;
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = glowOn ? '#fef08a' : '#f59e0b';
        ctx.fill();
        if (glowOn) {
          ctx.beginPath();
          ctx.arc(lx, ly, 9, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
          ctx.fill();
        }
      }

      // Floor / counter apron in front
      const floorGrad = ctx.createLinearGradient(0, height * 0.75, 0, height);
      floorGrad.addColorStop(0, '#9a3412');
      floorGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, height * 0.75, width, height * 0.25);

      // Draw 3 stepped shelves (back -> middle -> front)
      const shelfDefs = [
        { z: 0.86, lift: 0.30, colorTop: '#f59e0b', colorFront: '#b45309' },
        { z: 0.56, lift: 0.16, colorTop: '#fb923c', colorFront: '#c2410c' },
        { z: 0.26, lift: 0.03, colorTop: '#fdba74', colorFront: '#9a3412' },
      ];

      shelfDefs.forEach((s) => {
        const left = project(-0.92, s.lift, s.z);
        const right = project(0.92, s.lift, s.z);
        const shelfW = right.x - left.x;
        const depthH = 16 * left.p;
        const frontH = 18 * left.p;

        ctx.fillStyle = s.colorTop;
        ctx.beginPath();
        ctx.roundRect(left.x, left.y - depthH * 0.4, shelfW, depthH, 6);
        ctx.fill();

        ctx.fillStyle = s.colorFront;
        ctx.fillRect(left.x + 2, left.y + depthH * 0.4, shelfW - 4, frontH);
      });
    }

    function drawRingHalf(x, y, rx, ry, color, thickness, isBackHalf) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, isBackHalf ? Math.PI : 0, isBackHalf ? Math.PI * 2 : Math.PI);
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Gloss highlight
      ctx.beginPath();
      ctx.ellipse(x, y - thickness * 0.14, rx, ry * 0.9, 0, isBackHalf ? Math.PI : 0, isBackHalf ? Math.PI * 2 : Math.PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.5, thickness * 0.25);
      ctx.stroke();
      ctx.restore();
    }

    function drawBottle(bottle, slidingRing) {
      const base = project(bottle.wx, bottle.shelfLift, bottle.wz);
      const scale = base.p;
      const bodyW = 30 * scale;
      const bodyH = 44 * scale;
      const neckW = 11 * scale;
      const neckH = 26 * scale;

      const wobbleAngle =
        bottle.wobble > 0 ? Math.sin(gameRef.current.time * 28) * 0.12 * bottle.wobble : 0;

      ctx.save();
      ctx.translate(base.x, base.y);
      ctx.rotate(wobbleAngle);

      // Shadow on shelf
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 2, bodyW * 0.65, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Back half of any landed rings (around neck)
      const ringRx = 18 * scale;
      const ringRy = 6.5 * scale;
      const ringThickness = Math.max(4, 6.5 * scale);

      bottle.ringColors.forEach((rc, idx) => {
        const ryOffset = -bodyH - 4 * scale - idx * 3 * scale;
        drawRingHalf(0, ryOffset, ringRx, ringRy, rc, ringThickness, true);
      });

      if (slidingRing) {
        const sy = -bodyH - neckH + slidingRing.slideProgress * (neckH - 3 * scale);
        drawRingHalf(0, sy, ringRx * 1.15, ringRy * 1.15, slidingRing.color, ringThickness * 1.1, true);
      }

      // Bottle body
      ctx.fillStyle = bottle.palette.body;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.roundRect(-bodyW / 2, -bodyH, bodyW, bodyH, [10 * scale, 10 * scale, 5 * scale, 5 * scale]);
      ctx.fill();
      ctx.stroke();

      // Bottle neck
      ctx.fillStyle = bottle.palette.body;
      ctx.beginPath();
      ctx.roundRect(-neckW / 2, -bodyH - neckH, neckW, neckH + 4 * scale, 4 * scale);
      ctx.fill();
      ctx.stroke();

      // Cap
      ctx.fillStyle = bottle.palette.cap;
      ctx.beginPath();
      ctx.roundRect(-neckW * 0.65, -bodyH - neckH - 4 * scale, neckW * 1.3, 6 * scale, 3 * scale);
      ctx.fill();

      // Glass shine
      ctx.fillStyle = bottle.palette.shine;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.roundRect(-bodyW * 0.34, -bodyH + 6 * scale, bodyW * 0.18, bodyH * 0.72, 4 * scale);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Label badge with points
      ctx.fillStyle = bottle.palette.label;
      ctx.beginPath();
      ctx.roundRect(-bodyW * 0.42, -bodyH * 0.66, bodyW * 0.84, bodyH * 0.44, 4 * scale);
      ctx.fill();

      ctx.fillStyle = bottle.palette.isGold ? '#fef08a' : '#1e1b4b';
      ctx.font = `800 ${Math.max(10, Math.round(12 * scale))}px Kanit, Mali, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${bottle.points}`, 0, -bodyH * 0.44);

      // Gold star sparkle on 50pt bottle
      if (bottle.palette.isGold) {
        const pulse = 0.85 + Math.sin(gameRef.current.time * 5) * 0.18;
        ctx.fillStyle = '#fef08a';
        ctx.font = `${Math.round(14 * scale * pulse)}px sans-serif`;
        ctx.fillText('★', 0, -bodyH - neckH - 14 * scale);
      }

      // Front half of landed rings (overlapping neck)
      bottle.ringColors.forEach((rc, idx) => {
        const ryOffset = -bodyH - 4 * scale - idx * 3 * scale;
        drawRingHalf(0, ryOffset, ringRx, ringRy, rc, ringThickness, false);
      });

      if (slidingRing) {
        const sy = -bodyH - neckH + slidingRing.slideProgress * (neckH - 3 * scale);
        drawRingHalf(0, sy, ringRx * 1.15, ringRy * 1.15, slidingRing.color, ringThickness * 1.1, false);
      }

      ctx.restore();
    }

    function drawFlyingRing(ring) {
      const groundPos = project(ring.wx, 0.02, ring.wz);
      const pos = project(ring.wx, ring.wy, ring.wz);
      const rx = 38 * pos.p;
      const ry = 14 * pos.p;
      const thickness = Math.max(5, 10 * pos.p);

      // Shadow on floor/shelf
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(groundPos.x, groundPos.y, rx * 0.8, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ring
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(Math.sin(ring.spin) * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = thickness;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -thickness * 0.14, rx, ry * 0.88, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = Math.max(2, thickness * 0.25);
      ctx.stroke();
      ctx.restore();
    }

    function drawAimingGuide(drag) {
      if (!drag.active || drag.startY - drag.curY < 16) return;
      const vel = computeLaunchVelocity(drag);
      ctx.save();
      for (let i = 1; i <= 9; i++) {
        const t = i * 0.085;
        const wx = vel.vx * t;
        const wy = 0.06 + vel.vy * t - 0.5 * GRAVITY * t * t;
        const wz = 0.0 + vel.vz * t;
        const p = project(wx, wy, wz);
        const alpha = 1 - i / 10.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(3, 6.5 * p.p), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(124, 45, 18, ${alpha * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawReadyRing(state) {
      if (state.activeRing || state.ringsLeft <= 0 || state.roundOver) return;
      const pos = project(0, 0.03, 0);
      const bob = Math.sin(state.time * 4) * 3;
      const rx = 44;
      const ry = 16;

      // Soft target glow pad
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 8, 58, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ready ring
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + bob, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = state.nextRingColor;
      ctx.lineWidth = 11;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + bob - 2, rx, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    function render() {
      const state = gameRef.current;
      if (!state) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      drawStallBackdrop();

      // Draw missed rings on floor
      state.missedRings.forEach((mr) => {
        const pos = project(mr.wx, mr.wy, mr.wz);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - mr.life / 0.9);
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, 34 * pos.p, 12 * pos.p, 0, 0, Math.PI * 2);
        ctx.strokeStyle = mr.color;
        ctx.lineWidth = Math.max(4, 8 * pos.p);
        ctx.stroke();
        ctx.restore();
      });

      // Draw bottles back-to-front (row 2 -> row 1 -> row 0)
      const activeRing = state.activeRing;
      state.bottles.forEach((b) => {
        const sliding =
          activeRing && activeRing.mode === 'sliding' && activeRing.targetBottle === b
            ? activeRing
            : null;
        drawBottle(b, sliding);
      });

      // Draw aiming dotted guideline and ready ring
      drawAimingGuide(state.drag);
      drawReadyRing(state);

      // Draw active flying ring on top
      if (activeRing && activeRing.mode === 'flying') {
        drawFlyingRing(activeRing);
      }

      // Draw sparkle particles
      state.particles.forEach((pt) => {
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw floating score popups
      state.popups.forEach((pp) => {
        const alpha = Math.min(1, (1 - pp.life / pp.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${pp.isBonus ? 28 : 22}px Kanit, Mali, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#3b0764';
        ctx.strokeText(pp.text, pp.x, pp.y);
        ctx.fillStyle = pp.isBonus ? '#fde047' : '#ffffff';
        ctx.fillText(pp.text, pp.x, pp.y);
        ctx.restore();
      });

      ctx.restore();
    }

    function loop(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    // Pointer Events for touch-friendly Swipe Up
    const getLocalPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onPointerDown = (e) => {
      sound.unlock();
      const state = gameRef.current;
      if (!state || state.activeRing || state.ringsLeft <= 0 || state.roundOver) return;
      const pos = getLocalPos(e);
      if (pos.y < height * 0.42) return;

      canvas.setPointerCapture(e.pointerId);
      state.drag = {
        active: true,
        pointerId: e.pointerId,
        startX: pos.x,
        startY: pos.y,
        curX: pos.x,
        curY: pos.y,
        samples: [{ x: pos.x, y: pos.y, t: performance.now() }],
      };
    };

    const onPointerMove = (e) => {
      const state = gameRef.current;
      if (!state || !state.drag.active || state.drag.pointerId !== e.pointerId) return;
      const pos = getLocalPos(e);
      state.drag.curX = pos.x;
      state.drag.curY = pos.y;
      state.drag.samples.push({ x: pos.x, y: pos.y, t: performance.now() });
      if (state.drag.samples.length > 10) {
        state.drag.samples.shift();
      }
    };

    const onPointerUp = (e) => {
      const state = gameRef.current;
      if (!state || !state.drag.active || state.drag.pointerId !== e.pointerId) return;
      const drag = state.drag;
      state.drag = { active: false, pointerId: null, startX: 0, startY: 0, curX: 0, curY: 0, samples: [] };

      const dy = drag.startY - drag.curY;
      if (dy < 22) return; // Require deliberate upward swipe

      const vel = computeLaunchVelocity(drag);
      state.ringsLeft -= 1;
      setRingsLeft(state.ringsLeft);
      setShowHint(false);

      state.activeRing = {
        mode: 'flying',
        wx: 0,
        wy: 0.06,
        wz: 0,
        vx: vel.vx,
        vy: vel.vy,
        vz: vel.vz,
        spin: 0,
        color: state.nextRingColor,
        clinked: false,
      };
      sound.playThrow();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, [finishRound]);

  const hud = html`
    <div className="flex items-center gap-2">
      <div className="bg-purple-950/85 border-2 border-amber-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">🏆</span>
        <span className="font-display font-extrabold text-white text-base">${score}</span>
      </div>
      <div className="bg-purple-950/85 border-2 border-sky-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">⭕</span>
        <span className="font-display font-extrabold text-amber-300 text-base">${ringsLeft}</span>
      </div>
    </div>
  `;

  return html`
    <div className="relative z-10 flex-1 flex flex-col min-h-0">
      <${TopBar}
        showBack=${true}
        onBack=${() => {
          sound.playClick();
          onGoHome();
        }}
        isMuted=${isMuted}
        onToggleSound=${onToggleSound}
        centerContent=${hud}
      />

      <div className="relative flex-1 min-h-0 px-2 pb-2">
        <canvas
          ref=${canvasRef}
          className="w-full h-full rounded-3xl shadow-2xl border-4 border-amber-300/80 bg-purple-950/30"
        />

        ${showHint &&
        !roundResult &&
        html`
          <div className="pointer-events-none absolute bottom-24 inset-x-3 flex justify-center">
            <div className="bg-purple-950/85 border-2 border-amber-300 text-amber-200 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-lg text-center animate-bounce">
              👆 แตะห่วงแล้วปัดนิ้วขึ้นเพื่อโยน!
            </div>
          </div>
        `}
      </div>

      ${roundResult &&
      html`
        <${ResultModal}
          score=${roundResult.score}
          stars=${roundResult.stars}
          ticketsEarned=${roundResult.ticketsEarned}
          prize=${roundResult.prize}
          isNewBest=${roundResult.isNewBest}
          isNewPrize=${roundResult.isNewPrize}
          onPlayAgain=${() => {
            sound.playClick();
            initRound();
          }}
          onGoHome=${() => {
            sound.playClick();
            onGoHome();
          }}
        />
      `}
    </div>
  `;
}
