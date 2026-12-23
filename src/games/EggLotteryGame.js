import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from '../components/TopBar.js';
import { ResultModal } from '../components/ResultModal.js';
import { sound } from '../utils/audio.js';
import { pickPrizeForStars } from '../data/prizes.js';
import { recordRoundResult } from '../utils/storage.js';

const TOTAL_PICKS = 5;
const EGG_COUNT = 18;
const STIR_REQUIRED = 6.0;
const HAND_OFFSET_Y = 46;

const PASTEL_COLORS = ['#fca5a5', '#93c5fd', '#fde68a', '#f9a8d4', '#86efac', '#c4b5fd'];
const REWARDS = [5, 5, 5, 10, 10, 10, 10, 15, 15, 15, 20, 20, 20, 25, 30, 30, 50, 50];

function createEggs() {
  const rewards = REWARDS.slice(0, EGG_COUNT);
  for (let i = rewards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rewards[i], rewards[j]] = [rewards[j], rewards[i]];
  }

  const eggs = [];
  for (let i = 0; i < EGG_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 0.8;
    eggs.push({
      u: Math.cos(angle) * radius,
      v: Math.sin(angle) * radius,
      vu: 0,
      vv: 0,
      color: PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)],
      points: rewards[i],
      phase: Math.random() * Math.PI * 2,
    });
  }
  return eggs;
}

export function EggLotteryGame({ isMuted, onToggleSound, onGoHome, onProgressUpdate, unlockedPrizes }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [picksLeft, setPicksLeft] = useState(TOTAL_PICKS);
  const [roundResult, setRoundResult] = useState(null);
  const [showHint, setShowHint] = useState(true);

  const unlockedRef = useRef(unlockedPrizes);
  unlockedRef.current = unlockedPrizes;

  const gameRef = useRef(null);

  const initRound = useCallback(() => {
    setScore(0);
    setPicksLeft(TOTAL_PICKS);
    setRoundResult(null);
    setShowHint(true);
    gameRef.current = {
      score: 0,
      picksLeft: TOTAL_PICKS,
      roundOver: false,
      eggs: createEggs(),
      phase: 'stir', // 'stir' | 'grab' | 'reveal'
      stir: 0,
      stirSoundTimer: 0,
      hand: { x: 0, y: 0, active: false, pointerId: null, vx: 0, vy: 0, lastX: 0, lastY: 0, lastT: 0, placed: false },
      grab: null, // { egg, t, fromX, fromY }
      reveal: null, // { egg, t, cracked }
      particles: [],
      popups: [],
      time: 0,
    };
  }, []);

  useEffect(() => {
    initRound();
  }, [initRound]);

  const finishRound = useCallback(
    (finalScore) => {
      const stars = finalScore >= 110 ? 3 : finalScore >= 65 ? 2 : 1;
      const ticketsEarned = Math.max(12, Math.round(finalScore / 4) + stars * 5);
      const prize = pickPrizeForStars(stars, unlockedRef.current);
      const { progress, isNewBest, isNewPrize } = recordRoundResult(
        'egg-lottery',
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

    function getBarrel() {
      const cx = width * 0.5;
      const cy = height * 0.52;
      const RX = Math.min(width * 0.4, 165);
      const RY = RX * 0.42;
      const BH = Math.min(height * 0.26, 190);
      return { cx, cy, RX, RY, BH };
    }

    function isInsideOpening(x, y, barrel) {
      const nu = (x - barrel.cx) / barrel.RX;
      const nv = (y - barrel.cy) / barrel.RY;
      return nu * nu + nv * nv <= 1;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const state = gameRef.current;
      if (state && !state.hand.placed) {
        const b = getBarrel();
        state.hand.x = b.cx;
        state.hand.y = b.cy - b.RY - 30;
        state.hand.placed = true;
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    function spawnBurst(x, y, color, isGold) {
      const state = gameRef.current;
      const count = isGold ? 28 : 18;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const speed = 80 + Math.random() * 170;
        state.particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 30,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          size: 4 + Math.random() * 4,
          color: i % 2 === 0 ? '#fef08a' : color,
        });
      }
    }

    function spawnPopup(x, y, text, isBonus) {
      gameRef.current.popups.push({ x, y, text, isBonus, life: 0, maxLife: 1.1 });
    }

    function step(dt) {
      const state = gameRef.current;
      if (!state) return;
      state.time += dt;
      if (state.stirSoundTimer > 0) {
        state.stirSoundTimer = Math.max(0, state.stirSoundTimer - dt);
      }

      const barrel = getBarrel();
      const hand = state.hand;

      // Stirring force from hand while dragging inside barrel opening
      if (state.phase === 'stir' && hand.active && isInsideOpening(hand.x, hand.y, barrel)) {
        const hu = (hand.x - barrel.cx) / barrel.RX;
        const hv = (hand.y - barrel.cy) / barrel.RY;
        const hvu = hand.vx / barrel.RX;
        const hvv = hand.vy / barrel.RY;
        const handSpeed = Math.hypot(hvu, hvv);

        for (let i = 0; i < state.eggs.length; i++) {
          const e = state.eggs[i];
          const du = e.u - hu;
          const dv = e.v - hv;
          const d = Math.hypot(du, dv);
          if (d < 0.38) {
            e.vu += hvu * 0.9 * dt * 6;
            e.vv += hvv * 0.9 * dt * 6;
            const safeD = d || 0.001;
            const push = (0.38 - d) * 3 * dt;
            e.u += (du / safeD) * push;
            e.v += (dv / safeD) * push;
          }
        }

        state.stir += Math.min(handSpeed, 6) * dt;
        if (handSpeed > 0.5 && state.stirSoundTimer <= 0) {
          sound.playStir();
          state.stirSoundTimer = 0.18;
        }
      }

      // Decay hand velocity slightly between pointermove events
      hand.vx *= Math.exp(-10 * dt);
      hand.vy *= Math.exp(-10 * dt);

      // Update egg physics inside barrel
      const eggs = state.eggs;
      const damp = Math.exp(-2.4 * dt);
      for (let i = 0; i < eggs.length; i++) {
        const e = eggs[i];
        e.vu *= damp;
        e.vv *= damp;
        e.u += e.vu * dt + Math.sin(state.time * 2 + e.phase) * 0.002;
        e.v += e.vv * dt;
      }

      // Soft egg-egg repulsion
      for (let i = 0; i < eggs.length; i++) {
        for (let j = i + 1; j < eggs.length; j++) {
          const a = eggs[i];
          const b = eggs[j];
          const du = b.u - a.u;
          const dv = b.v - a.v;
          const d = Math.hypot(du, dv);
          if (d < 0.26) {
            const safeD = d || 0.001;
            const overlap = (0.26 - d) * 0.5;
            const nx = du / safeD;
            const ny = dv / safeD;
            a.u -= nx * overlap;
            a.v -= ny * overlap;
            b.u += nx * overlap;
            b.v += ny * overlap;
          }
        }
      }

      // Circular wall bounce
      for (let i = 0; i < eggs.length; i++) {
        const e = eggs[i];
        const r = Math.hypot(e.u, e.v);
        if (r > 0.84) {
          const nx = e.u / r;
          const ny = e.v / r;
          e.u = nx * 0.84;
          e.v = ny * 0.84;
          const vr = e.vu * nx + e.vv * ny;
          if (vr > 0) {
            e.vu -= 1.5 * vr * nx;
            e.vv -= 1.5 * vr * ny;
          }
        }
      }

      // Grab & lift phase (1.1s total)
      if (state.phase === 'grab' && state.grab) {
        state.grab.t += dt;
        if (state.grab.t >= 1.1) {
          state.reveal = { egg: state.grab.egg, t: 0, cracked: false };
          state.grab = null;
          state.phase = 'reveal';
        }
      }

      // Reveal phase (1.8s total)
      if (state.phase === 'reveal' && state.reveal) {
        const rv = state.reveal;
        rv.t += dt;
        if (rv.t >= 0.7 && !rv.cracked) {
          rv.cracked = true;
          const pts = rv.egg.points;
          const isGold = pts >= 50;
          const isBonus = pts >= 30;
          state.score += pts;
          setScore(state.score);
          const burstColor = isGold ? '#facc15' : rv.egg.color;
          spawnBurst(width * 0.5, height * 0.24, burstColor, isGold);
          spawnPopup(
            width * 0.5,
            height * 0.19,
            isGold ? `🌟 ไข่ทองคำ! +50` : `+${pts} คะแนน!`,
            isBonus
          );
          sound.playEggCrack(isBonus);
        }
        if (rv.t >= 1.8) {
          state.reveal = null;
          if (state.picksLeft <= 0 && !state.roundOver) {
            state.roundOver = true;
            setTimeout(() => {
              finishRound(state.score);
            }, 450);
          } else {
            state.stir = 0;
            state.phase = 'stir';
            hand.x = barrel.cx;
            hand.y = barrel.cy - barrel.RY - 30;
          }
        }
      }

      state.particles = state.particles.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 240 * dt;
        return pt.life < pt.maxLife;
      });

      state.popups = state.popups.filter((pp) => {
        pp.life += dt;
        pp.y -= 36 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawEgg(x, y, rx, ry, color, isGold = false) {
      ctx.save();
      ctx.translate(x, y);

      // Soft shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(2, 4, rx, ry * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shell
      ctx.fillStyle = color;
      ctx.strokeStyle = isGold ? '#ffffff' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = isGold ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Plastic capsule seam line
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rx + 2, 0);
      ctx.lineTo(rx - 2, 0);
      ctx.stroke();

      // Gloss shine
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.22, ry * 0.28, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isGold) {
        ctx.fillStyle = '#7c2d12';
        ctx.font = `800 ${Math.round(rx * 0.9)}px Kanit, Mali, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, -2);
      }

      ctx.restore();
    }

    function drawHand(x, y, gripping = false) {
      ctx.save();
      ctx.translate(x, y);

      // Arm extending upward off-screen with pink Thai-style sleeve
      ctx.fillStyle = '#fed7aa';
      ctx.strokeStyle = '#ea9a6a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-15, -height, 30, height - 10, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-22, -height, 44, height - 38, 10);
      ctx.fill();
      ctx.stroke();

      // Golden sleeve cuff
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(-23, -44, 46, 10, 4);
      ctx.fill();

      // Palm
      ctx.fillStyle = '#fed7aa';
      ctx.strokeStyle = '#ea9a6a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -6, 26, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thumb
      ctx.beginPath();
      ctx.ellipse(-24, -2, 8, 13, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 4 fingers pointing down
      const fingerXs = [-16, -5.5, 5.5, 16];
      const fingerLen = gripping ? 12 : 16;
      fingerXs.forEach((fx) => {
        ctx.beginPath();
        ctx.roundRect(fx - 5, 4, 10, fingerLen, 5);
        ctx.fill();
        ctx.stroke();
      });

      ctx.restore();
    }

    function drawBarrelBody(barrel) {
      const { cx, cy, RX, BH } = barrel;
      const x = cx - RX;
      const w = RX * 2;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + BH + 4, RX * 1.04, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden barrel body gradient
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#78350f');
      grad.addColorStop(0.28, '#92400e');
      grad.addColorStop(0.55, '#b45309');
      grad.addColorStop(0.82, '#92400e');
      grad.addColorStop(1, '#78350f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(x + w, cy + BH);
      ctx.quadraticCurveTo(cx, cy + BH + 22, x, cy + BH);
      ctx.closePath();
      ctx.fill();

      // Vertical plank seams
      ctx.strokeStyle = 'rgba(59, 24, 8, 0.45)';
      ctx.lineWidth = 2;
      const planks = 8;
      for (let i = 1; i < planks; i++) {
        const px = x + (w / planks) * i;
        ctx.beginPath();
        ctx.moveTo(px, cy + 4);
        ctx.lineTo(px, cy + BH + 6);
        ctx.stroke();
      }

      // 2 golden hoop bands
      [0.32, 0.76].forEach((frac) => {
        const hy = cy + BH * frac;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(x - 2, hy);
        ctx.quadraticCurveTo(cx, hy + 18, x + w + 2, hy);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, hy - 2);
        ctx.quadraticCurveTo(cx, hy + 16, x + w, hy - 2);
        ctx.stroke();
      });
    }

    function drawStirMeter(meter, time) {
      const barW = width * 0.7;
      const barH = 20;
      const bx = (width - barW) * 0.5;
      const by = 48;

      ctx.save();
      // Label
      ctx.font = '800 14px Kanit, Mali, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (meter >= 1) {
        const pulse = 1 + Math.sin(time * 8) * 0.06;
        ctx.save();
        ctx.translate(width * 0.5, by + barH + 16);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#fde047';
        ctx.fillText('✋ ยกนิ้วขึ้นเพื่อหยิบไข่!', 0, 0);
        ctx.restore();
      } else {
        ctx.fillStyle = '#fef3c7';
        ctx.fillText(`🥄 คนไข่ให้ทั่ว ${Math.round(meter * 100)}%`, width * 0.5, by + barH + 16);
      }

      // Track
      ctx.fillStyle = 'rgba(30, 11, 54, 0.7)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, 10);
      ctx.fill();
      ctx.stroke();

      // Fill
      if (meter > 0.01) {
        const fillW = Math.max(12, (barW - 6) * meter);
        const grad = ctx.createLinearGradient(bx, 0, bx + barW, 0);
        grad.addColorStop(0, '#22c55e');
        grad.addColorStop(1, '#facc15');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx + 3, by + 3, fillW, barH - 6, 7);
        ctx.fill();
      }
      ctx.restore();
    }

    function render() {
      const state = gameRef.current;
      if (!state) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // 1. Stall background gradient + title
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#581c87');
      bg.addColorStop(0.6, '#7e22ce');
      bg.addColorStop(1, '#9a3412');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#fef08a';
      ctx.font = '800 17px Kanit, Mali, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🥚 คนไข่ในถังแล้วหยิบลุ้นรางวัล!', width * 0.5, 28);

      const barrel = getBarrel();
      const { cx, cy, RX, RY } = barrel;
      const eggRx = RX * 0.13;
      const eggRy = eggRx * 1.25;

      // 2. Barrel body
      drawBarrelBody(barrel);

      // 3. Barrel opening interior
      ctx.fillStyle = '#3b1d0e';
      ctx.beginPath();
      ctx.ellipse(cx, cy, RX, RY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Determine hand draw placement during stir/grab
      const handInsideStir = state.phase === 'stir' && isInsideOpening(state.hand.x, state.hand.y, barrel);
      const isGrabDip = state.phase === 'grab' && state.grab && state.grab.t < 0.3;

      // 4. Eggs inside barrel (sorted back-to-front) + 5. hand if inside opening
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, RX - 2, RY - 2, 0, 0, Math.PI * 2);
      ctx.clip();

      const sorted = state.eggs.slice().sort((a, b) => a.v - b.v);
      for (let i = 0; i < sorted.length; i++) {
        const e = sorted[i];
        drawEgg(cx + e.u * RX, cy + e.v * RY, eggRx, eggRy, e.color, false);
      }

      if (handInsideStir) {
        drawHand(state.hand.x, state.hand.y, false);
      } else if (isGrabDip) {
        const dipT = state.grab.t / 0.3;
        drawHand(state.grab.fromX, state.grab.fromY + dipT * 14, true);
      }
      ctx.restore();

      // 6. Barrel front rim (lower half drawn over eggs & dipped hand for depth)
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, RX, RY, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, RX, RY, 0, 0, Math.PI);
      ctx.stroke();

      // Full rim back outline (subtle)
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, RX, RY, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // 7. Hand outside barrel / lifting in 'grab' / revealed egg in 'reveal'
      if (state.phase === 'stir' && !handInsideStir) {
        drawHand(state.hand.x, state.hand.y, false);
      } else if (state.phase === 'grab' && state.grab && state.grab.t >= 0.3) {
        const rawT = Math.min(1, (state.grab.t - 0.3) / 0.8);
        const ease = 1 - Math.pow(1 - rawT, 3);
        const tx = width * 0.5;
        const ty = height * 0.24;
        const hx = state.grab.fromX + (tx - state.grab.fromX) * ease;
        const hy = state.grab.fromY + 14 + (ty - (state.grab.fromY + 14)) * ease;
        const scale = 1 + ease * 0.9;
        ctx.save();
        // Slight scale emphasis while lifting
        ctx.translate(hx, hy + 18);
        ctx.scale(scale, scale);
        drawEgg(0, 0, eggRx, eggRy, state.grab.egg.color, false);
        ctx.restore();
        drawHand(hx, hy, true);
      } else if (state.phase === 'reveal' && state.reveal) {
        const rv = state.reveal;
        const rx = width * 0.5;
        const ry = height * 0.24;
        const isGold = rv.egg.points >= 50;
        const eggColor = isGold ? '#facc15' : rv.egg.color;

        if (!rv.cracked) {
          const prog = Math.min(1, rv.t / 0.7);
          const shake = Math.sin(state.time * 35) * 6 * prog;
          ctx.save();
          ctx.translate(rx + shake, ry);
          ctx.scale(1.9, 1.9);
          drawEgg(0, 0, eggRx, eggRy, eggColor, isGold);
          ctx.restore();
        } else {
          const sep = Math.min(1, (rv.t - 0.7) / 0.4);
          const off = 22 + sep * 26;

          ctx.save();
          ctx.translate(rx, ry);
          // Top cracked shell half
          ctx.fillStyle = eggColor;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, -off, eggRx * 1.9, eggRy * 1.0, 0, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bottom cracked shell half
          ctx.beginPath();
          ctx.ellipse(0, off, eggRx * 1.9, eggRy * 1.0, 0, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Big revealed point value
          ctx.font = '800 40px Kanit, Mali, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#3b0764';
          ctx.strokeText(`+${rv.egg.points}`, 0, 0);
          ctx.fillStyle = isGold ? '#fde047' : '#ffffff';
          ctx.fillText(`+${rv.egg.points}`, 0, 0);
          ctx.restore();
        }
      }

      // 8. Stir meter bar
      const meter = Math.min(1, state.stir / STIR_REQUIRED);
      drawStirMeter(meter, state.time);

      // 9. Particles & Popups
      state.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      state.popups.forEach((pp) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - pp.life / pp.maxLife) * 1.4);
        ctx.font = `800 ${pp.isBonus ? 25 : 20}px Kanit, Mali, sans-serif`;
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

    const getHandPoint = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top - HAND_OFFSET_Y,
      };
    };

    const onPointerDown = (e) => {
      sound.unlock();
      const state = gameRef.current;
      if (!state || state.phase !== 'stir' || state.roundOver || state.picksLeft <= 0) return;
      canvas.setPointerCapture(e.pointerId);
      const pt = getHandPoint(e);
      const now = performance.now();
      state.hand.active = true;
      state.hand.pointerId = e.pointerId;
      state.hand.x = pt.x;
      state.hand.y = pt.y;
      state.hand.vx = 0;
      state.hand.vy = 0;
      state.hand.lastX = pt.x;
      state.hand.lastY = pt.y;
      state.hand.lastT = now;
    };

    const onPointerMove = (e) => {
      const state = gameRef.current;
      if (!state || !state.hand.active || state.hand.pointerId !== e.pointerId) return;
      const pt = getHandPoint(e);
      const now = performance.now();
      const dt = Math.max(8, now - state.hand.lastT) / 1000;
      state.hand.vx = (pt.x - state.hand.lastX) / dt;
      state.hand.vy = (pt.y - state.hand.lastY) / dt;
      state.hand.x = pt.x;
      state.hand.y = pt.y;
      state.hand.lastX = pt.x;
      state.hand.lastY = pt.y;
      state.hand.lastT = now;
    };

    const onPointerUp = (e) => {
      const state = gameRef.current;
      if (!state || !state.hand.active || state.hand.pointerId !== e.pointerId) return;
      const handX = state.hand.x;
      const handY = state.hand.y;
      state.hand.active = false;
      state.hand.pointerId = null;
      state.hand.vx = 0;
      state.hand.vy = 0;

      if (state.phase !== 'stir' || state.roundOver) return;

      const meter = Math.min(1, state.stir / STIR_REQUIRED);
      const barrel = getBarrel();

      if (meter < 1) {
        spawnPopup(barrel.cx, barrel.cy - barrel.RY - 12, 'คนให้ทั่วก่อนนะ! 🥄', false);
        return;
      }

      if (state.eggs.length === 0) return;

      // Pick the egg nearest to the hand (or barrel center if hand is outside)
      let hu = 0;
      let hv = 0;
      if (isInsideOpening(handX, handY, barrel)) {
        hu = (handX - barrel.cx) / barrel.RX;
        hv = (handY - barrel.cy) / barrel.RY;
      }

      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < state.eggs.length; i++) {
        const egg = state.eggs[i];
        const d = Math.hypot(egg.u - hu, egg.v - hv);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }

      const [picked] = state.eggs.splice(bestIdx, 1);
      state.picksLeft -= 1;
      setPicksLeft(state.picksLeft);
      setShowHint(false);
      sound.playClick();

      const fromX = barrel.cx + picked.u * barrel.RX;
      const fromY = barrel.cy + picked.v * barrel.RY;
      state.grab = { egg: picked, t: 0, fromX, fromY };
      state.phase = 'grab';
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
      <div className="bg-purple-950/85 border-2 border-pink-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">🥚</span>
        <span className="font-display font-extrabold text-amber-300 text-base">${picksLeft}</span>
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
          <div className="pointer-events-none absolute bottom-12 inset-x-3 flex justify-center">
            <div className="bg-purple-950/85 border-2 border-amber-300 text-amber-200 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-lg text-center animate-bounce">
              👆 เอานิ้ววนคนไข่ในถัง แล้วยกนิ้วขึ้นเพื่อหยิบ!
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
