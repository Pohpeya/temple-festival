import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from '../components/TopBar.js';
import { ResultModal } from '../components/ResultModal.js';
import { sound } from '../utils/audio.js';
import { pickPrizeForStars } from '../data/prizes.js';
import { recordRoundResult } from '../utils/storage.js';

const TOTAL_DARTS = 15;
const FINGER_AIM_OFFSET = 64;

const BALLOON_COLORS = [
  { fill: '#ef4444', shine: '#fca5a5', knot: '#b91c1c' },
  { fill: '#38bdf8', shine: '#bae6fd', knot: '#0284c7' },
  { fill: '#facc15', shine: '#fef9c3', knot: '#ca8a04' },
  { fill: '#ec4899', shine: '#fbcfe8', knot: '#be185d' },
  { fill: '#22c55e', shine: '#bbf7d0', knot: '#15803d' },
  { fill: '#a855f7', shine: '#e9d5ff', knot: '#7e22ce' },
  { fill: '#f97316', shine: '#fed7aa', knot: '#c2410c' },
];

function createBalloonWave(boardW, boardH) {
  const balloons = [];
  const cols = 4;
  const rows = 4;
  const padX = boardW * 0.14;
  const padY = boardH * 0.14;
  const cellW = (boardW - padX * 2) / (cols - 1);
  const cellH = (boardH - padY * 2.2) / (rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Leave slight variety in layout
      const jitterX = (Math.random() - 0.5) * cellW * 0.24;
      const jitterY = (Math.random() - 0.5) * cellH * 0.2;
      const nx = padX + c * cellW + jitterX;
      const ny = padY + r * cellH + jitterY;

      const isGolden = r === 0 && c === 1 + Math.floor(Math.random() * 2);
      const isStarBonus = !isGolden && r === 2 && c === Math.floor(Math.random() * cols);
      const color = isGolden
        ? { fill: '#facc15', shine: '#ffffff', knot: '#b45309' }
        : isStarBonus
        ? { fill: '#fb7185', shine: '#ffe4e6', knot: '#be123c' }
        : BALLOON_COLORS[(r * cols + c + Math.floor(Math.random() * 3)) % BALLOON_COLORS.length];

      balloons.push({
        id: Math.random().toString(36).slice(2),
        nx,
        ny,
        baseNx: nx,
        baseNy: ny,
        rx: isGolden ? 26 : 24,
        ry: isGolden ? 30 : 28,
        color,
        type: isGolden ? 'gold' : isStarBonus ? 'star' : 'normal',
        points: isGolden ? 30 : isStarBonus ? 20 : 10,
        phase: Math.random() * Math.PI * 2,
        driftSpeed: isGolden ? 42 : isStarBonus ? 26 : 0,
        driftDir: Math.random() < 0.5 ? -1 : 1,
      });
    }
  }
  return balloons;
}

export function BalloonDartsGame({ isMuted, onToggleSound, onGoHome, onProgressUpdate, unlockedPrizes }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [dartsLeft, setDartsLeft] = useState(TOTAL_DARTS);
  const [roundResult, setRoundResult] = useState(null);
  const [showHint, setShowHint] = useState(true);

  const unlockedRef = useRef(unlockedPrizes);
  unlockedRef.current = unlockedPrizes;

  const gameRef = useRef(null);

  const initRound = useCallback(() => {
    setScore(0);
    setDartsLeft(TOTAL_DARTS);
    setRoundResult(null);
    setShowHint(true);
    gameRef.current = {
      score: 0,
      dartsLeft: TOTAL_DARTS,
      roundOver: false,
      balloons: [],
      boardInitialized: false,
      aim: {
        active: false,
        pointerId: null,
        x: 0,
        y: 0,
      },
      flyingDart: null,
      stuckDarts: [],
      particles: [],
      popRings: [],
      popups: [],
      time: 0,
    };
  }, []);

  useEffect(() => {
    initRound();
  }, [initRound]);

  const finishRound = useCallback(
    (finalScore) => {
      const stars = finalScore >= 180 ? 3 : finalScore >= 100 ? 2 : 1;
      const ticketsEarned = Math.max(10, Math.round(finalScore / 4) + stars * 5);
      const prize = pickPrizeForStars(stars, unlockedRef.current);
      const { progress, isNewBest, isNewPrize } = recordRoundResult(
        'balloon-darts',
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

    function getBoardRect() {
      const marginX = 14;
      const top = 16;
      const bottom = height - 74;
      return {
        x: marginX,
        y: top,
        w: Math.max(200, width - marginX * 2),
        h: Math.max(240, bottom - top),
      };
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
      if (state && !state.boardInitialized) {
        const board = getBoardRect();
        state.balloons = createBalloonWave(board.w, board.h);
        state.boardInitialized = true;
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    function spawnPopEffect(x, y, color, isBonus) {
      const state = gameRef.current;
      const count = isBonus ? 24 : 16;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 80 + Math.random() * 170;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          size: 3.5 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#ffffff' : isBonus && i % 2 === 0 ? '#fef08a' : color,
        });
      }
      state.popRings.push({
        x,
        y,
        color,
        life: 0,
        maxLife: 0.35,
        maxR: isBonus ? 52 : 40,
      });
    }

    function spawnPopup(x, y, text, isBonus) {
      gameRef.current.popups.push({
        x,
        y,
        text,
        isBonus,
        life: 0,
        maxLife: 0.9,
      });
    }

    function checkAfterDartLands() {
      const state = gameRef.current;
      if (state.dartsLeft <= 0 && !state.roundOver) {
        state.roundOver = true;
        setTimeout(() => {
          finishRound(state.score);
        }, 480);
      } else if (state.balloons.length <= 4 && !state.roundOver) {
        // Gentle wave refill so kids always have plenty of colorful balloons
        const board = getBoardRect();
        const extra = createBalloonWave(board.w, board.h).slice(0, 10);
        state.balloons.push(...extra);
      }
    }

    function step(dt) {
      const state = gameRef.current;
      if (!state) return;
      state.time += dt;

      const board = getBoardRect();

      // Update balloons (bobbing + horizontal drift for special balloons)
      state.balloons.forEach((b) => {
        if (b.driftSpeed > 0) {
          b.baseNx += b.driftSpeed * b.driftDir * dt;
          if (b.baseNx < b.rx + 18) {
            b.baseNx = b.rx + 18;
            b.driftDir = 1;
          } else if (b.baseNx > board.w - b.rx - 18) {
            b.baseNx = board.w - b.rx - 18;
            b.driftDir = -1;
          }
        }
        b.nx = b.baseNx + Math.sin(state.time * 2.2 + b.phase) * 3;
        b.ny = b.baseNy + Math.cos(state.time * 2.6 + b.phase) * 5;
      });

      // Update flying dart
      if (state.flyingDart) {
        const d = state.flyingDart;
        d.progress += dt * 5.8;
        if (d.progress >= 1) {
          const hitX = d.targetX;
          const hitY = d.targetY;
          state.flyingDart = null;

          // Check hit against balloons (top-most first)
          let poppedIndex = -1;
          for (let i = state.balloons.length - 1; i >= 0; i--) {
            const b = state.balloons[i];
            const bx = board.x + b.nx;
            const by = board.y + b.ny;
            const dx = (hitX - bx) / (b.rx * 1.15);
            const dy = (hitY - by) / (b.ry * 1.15);
            if (dx * dx + dy * dy <= 1.0) {
              poppedIndex = i;
              break;
            }
          }

          if (poppedIndex >= 0) {
            const b = state.balloons[poppedIndex];
            state.balloons.splice(poppedIndex, 1);
            const bx = board.x + b.nx;
            const by = board.y + b.ny;
            const isBonus = b.type !== 'normal';

            state.score += b.points;
            setScore(state.score);
            spawnPopEffect(bx, by, b.color.fill, isBonus);
            spawnPopup(bx, by - 14, `+${b.points}`, isBonus);
            sound.playBalloonPop(isBonus);
          } else {
            state.stuckDarts.push({ x: hitX, y: hitY, life: 0 });
            sound.playDartThud();
          }

          checkAfterDartLands();
        }
      }

      // Fade out stuck darts
      state.stuckDarts = state.stuckDarts.filter((sd) => {
        sd.life += dt;
        return sd.life < 1.1;
      });

      // Update pop rings
      state.popRings = state.popRings.filter((pr) => {
        pr.life += dt;
        return pr.life < pr.maxLife;
      });

      // Update particles
      state.particles = state.particles.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 280 * dt;
        return pt.life < pt.maxLife;
      });

      // Update popups
      state.popups = state.popups.filter((pp) => {
        pp.life += dt;
        pp.y -= 44 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawBoard(board) {
      // Wooden frame
      ctx.save();
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.roundRect(board.x - 6, board.y - 6, board.w + 12, board.h + 12, 22);
      ctx.fill();

      // Cork / festive board surface
      const bgGrad = ctx.createLinearGradient(0, board.y, 0, board.y + board.h);
      bgGrad.addColorStop(0, '#fef3c7');
      bgGrad.addColorStop(1, '#fde68a');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.roundRect(board.x, board.y, board.w, board.h, 18);
      ctx.fill();

      // Subtle decorative polka/wood texture
      ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
      for (let gx = board.x + 22; gx < board.x + board.w - 10; gx += 34) {
        for (let gy = board.y + 22; gy < board.y + board.h - 10; gy += 34) {
          ctx.beginPath();
          ctx.arc(gx, gy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Fairground bulbs around frame
      const bulbStep = 34;
      const perimeterPts = [];
      for (let x = board.x + 12; x <= board.x + board.w - 12; x += bulbStep) {
        perimeterPts.push({ x, y: board.y - 2 });
        perimeterPts.push({ x, y: board.y + board.h + 2 });
      }
      for (let y = board.y + 26; y <= board.y + board.h - 26; y += bulbStep) {
        perimeterPts.push({ x: board.x - 2, y });
        perimeterPts.push({ x: board.x + board.w + 2, y });
      }

      perimeterPts.forEach((pt, idx) => {
        const lit = Math.floor(gameRef.current.time * 4 + idx) % 2 === 0;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#fef08a' : '#fb923c';
        ctx.fill();
      });

      ctx.restore();
    }

    function drawBalloon(board, b) {
      const x = board.x + b.nx;
      const y = board.y + b.ny;

      ctx.save();
      ctx.translate(x, y);

      // String
      ctx.beginPath();
      ctx.moveTo(0, b.ry + 2);
      ctx.quadraticCurveTo(4, b.ry + 14, -2, b.ry + 24);
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      ctx.ellipse(3, 5, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Balloon body
      ctx.fillStyle = b.color.fill;
      ctx.strokeStyle = b.type === 'gold' ? '#ffffff' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = b.type === 'gold' ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Knot
      ctx.fillStyle = b.color.knot;
      ctx.beginPath();
      ctx.moveTo(-4, b.ry - 1);
      ctx.lineTo(4, b.ry - 1);
      ctx.lineTo(0, b.ry + 5);
      ctx.closePath();
      ctx.fill();

      // Gloss highlight
      ctx.fillStyle = b.color.shine;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(-b.rx * 0.36, -b.ry * 0.34, b.rx * 0.22, b.ry * 0.34, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Special star/points badge on bonus balloons
      if (b.type === 'gold') {
        ctx.fillStyle = '#7c2d12';
        ctx.font = '800 14px Kanit, Mali, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★30', 0, 2);
      } else if (b.type === 'star') {
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 13px Kanit, Mali, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★20', 0, 2);
      }

      ctx.restore();
    }

    function drawCrosshair(x, y) {
      ctx.save();
      ctx.translate(x, y);

      const pulse = 1 + Math.sin(gameRef.current.time * 10) * 0.08;
      ctx.scale(pulse, pulse);

      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Cross lines
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-14, 0);
      ctx.moveTo(14, 0);
      ctx.lineTo(30, 0);
      ctx.moveTo(0, -30);
      ctx.lineTo(0, -14);
      ctx.moveTo(0, 14);
      ctx.lineTo(0, 30);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();

      ctx.restore();
    }

    function drawReadyDart(state) {
      if (state.flyingDart || state.dartsLeft <= 0 || state.roundOver) return;
      const baseX = width * 0.5;
      const baseY = height - 24;
      let angle = 0;
      if (state.aim.active) {
        angle = Math.atan2(state.aim.x - baseX, baseY - state.aim.y) * 0.55;
      }

      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(angle);

      // Needle tip
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-3, -34);
      ctx.lineTo(3, -34);
      ctx.lineTo(0, -48);
      ctx.closePath();
      ctx.fill();

      // Body
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-6, -34, 12, 26, 5);
      ctx.fill();
      ctx.stroke();

      // Tail fins
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(-16, 4);
      ctx.lineTo(0, -4);
      ctx.lineTo(16, 4);
      ctx.lineTo(6, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    function drawFlyingDart(d) {
      const t = d.progress;
      const ease = 1 - Math.pow(1 - t, 2);
      const x = d.startX + (d.targetX - d.startX) * ease;
      const arc = Math.sin(t * Math.PI) * 32;
      const y = d.startY + (d.targetY - d.startY) * ease - arc;
      const scale = 1.15 - ease * 0.65;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-3, -18);
      ctx.lineTo(3, -18);
      ctx.lineTo(0, -32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-6, -18, 12, 24, 5);
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(-15, 16);
      ctx.lineTo(0, 10);
      ctx.lineTo(15, 16);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function render() {
      const state = gameRef.current;
      if (!state) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const board = getBoardRect();
      drawBoard(board);

      // Draw stuck darts
      state.stuckDarts.forEach((sd) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - sd.life / 1.1);
        ctx.translate(sd.x, sd.y);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(-3, 0, 6, 14, 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(-8, 18);
        ctx.lineTo(0, 10);
        ctx.lineTo(8, 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Draw balloons
      state.balloons.forEach((b) => drawBalloon(board, b));

      // Draw pop rings
      state.popRings.forEach((pr) => {
        const p = pr.life / pr.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4 * (1 - p);
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 10 + p * pr.maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Draw particles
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

      // Draw aiming line & crosshair above finger
      if (state.aim.active) {
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.5, height - 38);
        ctx.lineTo(state.aim.x, state.aim.y);
        ctx.stroke();
        ctx.restore();

        drawCrosshair(state.aim.x, state.aim.y);
      }

      drawReadyDart(state);

      if (state.flyingDart) {
        drawFlyingDart(state.flyingDart);
      }

      // Floating score popups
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

    const getAimPoint = (e) => {
      const rect = canvas.getBoundingClientRect();
      const board = getBoardRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      // Offset upward so finger does not block the child's target!
      const clampedX = Math.max(board.x + 12, Math.min(board.x + board.w - 12, px));
      const clampedY = Math.max(board.y + 14, Math.min(board.y + board.h - 14, py - FINGER_AIM_OFFSET));
      return { x: clampedX, y: clampedY };
    };

    const onPointerDown = (e) => {
      sound.unlock();
      const state = gameRef.current;
      if (!state || state.flyingDart || state.dartsLeft <= 0 || state.roundOver) return;

      canvas.setPointerCapture(e.pointerId);
      const pt = getAimPoint(e);
      state.aim = {
        active: true,
        pointerId: e.pointerId,
        x: pt.x,
        y: pt.y,
      };
    };

    const onPointerMove = (e) => {
      const state = gameRef.current;
      if (!state || !state.aim.active || state.aim.pointerId !== e.pointerId) return;
      const pt = getAimPoint(e);
      state.aim.x = pt.x;
      state.aim.y = pt.y;
    };

    const onPointerUp = (e) => {
      const state = gameRef.current;
      if (!state || !state.aim.active || state.aim.pointerId !== e.pointerId) return;
      const targetX = state.aim.x;
      const targetY = state.aim.y;
      state.aim = { active: false, pointerId: null, x: 0, y: 0 };

      state.dartsLeft -= 1;
      setDartsLeft(state.dartsLeft);
      setShowHint(false);

      state.flyingDart = {
        startX: width * 0.5,
        startY: height - 30,
        targetX,
        targetY,
        progress: 0,
      };
      sound.playDartThrow();
    };

    const onPointerCancel = (e) => {
      const state = gameRef.current;
      if (!state || state.aim.pointerId !== e.pointerId) return;
      state.aim = { active: false, pointerId: null, x: 0, y: 0 };
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [finishRound]);

  const hud = html`
    <div className="flex items-center gap-2">
      <div className="bg-purple-950/85 border-2 border-amber-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">🏆</span>
        <span className="font-display font-extrabold text-white text-base">${score}</span>
      </div>
      <div className="bg-purple-950/85 border-2 border-rose-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">🎯</span>
        <span className="font-display font-extrabold text-amber-300 text-base">${dartsLeft}</span>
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
          <div className="pointer-events-none absolute bottom-20 inset-x-3 flex justify-center">
            <div className="bg-purple-950/85 border-2 border-amber-300 text-amber-200 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-lg text-center animate-bounce">
              👆 แตะค้างเพื่อเล็ง ปล่อยนิ้วเพื่อปา!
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
