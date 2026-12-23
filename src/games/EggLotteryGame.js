import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from '../components/TopBar.js';
import { ResultModal } from '../components/ResultModal.js';
import { sound } from '../utils/audio.js';
import { pickPrizeForStars } from '../data/prizes.js';
import { recordRoundResult } from '../utils/storage.js';

const TOTAL_PICKS = 8;

const EGG_STYLES = [
  { color: '#ef4444', shine: '#fca5a5', label: 'ไข่แดง' },
  { color: '#38bdf8', shine: '#bae6fd', label: 'ไข่ฟ้า' },
  { color: '#ec4899', shine: '#fbcfe8', label: 'ไข่ชมพู' },
  { color: '#22c55e', shine: '#bbf7d0', label: 'ไข่เขียว' },
  { color: '#a855f7', shine: '#e9d5ff', label: 'ไข่ม่วง' },
];

function createEggs(boardW, boardH) {
  const rewards = [10, 10, 15, 15, 15, 20, 20, 20, 20, 30, 30, 30, 50, 50, 15, 25];
  // Shuffle rewards
  for (let i = rewards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rewards[i], rewards[j]] = [rewards[j], rewards[i]];
  }

  const cols = 4;
  const rows = 4;
  const padX = boardW * 0.16;
  const padY = boardH * 0.18;
  const cellW = (boardW - padX * 2) / (cols - 1);
  const cellH = (boardH - padY * 2) / (rows - 1);

  const eggs = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const pts = rewards[idx];
      const isGold = pts >= 50;
      const isStar = pts === 30 || pts === 25;
      const style = isGold
        ? { color: '#facc15', shine: '#ffffff', label: 'ไข่ทองคำ!' }
        : EGG_STYLES[idx % EGG_STYLES.length];

      eggs.push({
        id: idx,
        baseX: padX + c * cellW + (Math.random() - 0.5) * 14,
        baseY: padY + r * cellH + (Math.random() - 0.5) * 12,
        x: 0,
        y: 0,
        rx: isGold ? 25 : 22,
        ry: isGold ? 31 : 28,
        points: pts,
        isGold,
        isStar,
        style,
        phase: Math.random() * Math.PI * 2,
        opened: false,
      });
    }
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
      eggs: [],
      initialized: false,
      openingEgg: null,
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
      const stars = finalScore >= 180 ? 3 : finalScore >= 110 ? 2 : 1;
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

    function getPondRect() {
      return {
        x: 16,
        y: 52,
        w: Math.max(220, width - 32),
        h: Math.max(260, height - 80),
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
      if (state && !state.initialized) {
        const pond = getPondRect();
        state.eggs = createEggs(pond.w, pond.h);
        state.initialized = true;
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

    function step(dt) {
      const state = gameRef.current;
      if (!state) return;
      state.time += dt;

      const pond = getPondRect();

      state.eggs.forEach((egg) => {
        egg.x = pond.x + egg.baseX + Math.sin(state.time * 2 + egg.phase) * 5;
        egg.y = pond.y + egg.baseY + Math.cos(state.time * 2.3 + egg.phase) * 4;
      });

      if (state.openingEgg) {
        const oe = state.openingEgg;
        oe.progress += dt * 2.8;
        if (oe.progress >= 1 && !oe.revealed) {
          oe.revealed = true;
          state.score += oe.egg.points;
          setScore(state.score);
          spawnBurst(width * 0.5, height * 0.48, oe.egg.style.color, oe.egg.isGold);
          state.popups.push({
            x: width * 0.5,
            y: height * 0.43,
            text: oe.egg.isGold ? `🌟 ไข่ทองคำ! +${oe.egg.points}` : `+${oe.egg.points} คะแนน!`,
            isBonus: oe.egg.isGold || oe.egg.isStar,
            life: 0,
            maxLife: 1.05,
          });
          sound.playEggCrack(oe.egg.isGold || oe.egg.isStar);
        }
        if (oe.progress >= 1.7) {
          state.openingEgg = null;
          if (state.picksLeft <= 0 && !state.roundOver) {
            state.roundOver = true;
            setTimeout(() => {
              finishRound(state.score);
            }, 420);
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
        pp.y -= 38 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawEggShape(x, y, rx, ry, egg, scale = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Shadow in water
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(3, 6, rx, ry * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Egg shell
      ctx.fillStyle = egg.style.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = egg.isGold ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mid seam line (plastic surprise egg)
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rx + 2, 0);
      ctx.lineTo(rx - 2, 0);
      ctx.stroke();

      // Shine
      ctx.fillStyle = egg.style.shine;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.22, ry * 0.28, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (egg.isGold) {
        ctx.fillStyle = '#7c2d12';
        ctx.font = '800 15px Kanit, Mali, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, -2);
      }

      ctx.restore();
    }

    function render() {
      const state = gameRef.current;
      if (!state) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Warm stall background
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#581c87');
      bg.addColorStop(1, '#9a3412');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Festive title banner inside canvas
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 18px Kanit, Mali, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🥚 บ่อจับสลากไข่หรรษา 🥚', width * 0.5, 30);

      // Wooden Egg Pond
      const pond = getPondRect();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(pond.x - 6, pond.y - 6, pond.w + 12, pond.h + 12, 28);
      ctx.fill();

      const waterGrad = ctx.createLinearGradient(0, pond.y, 0, pond.y + pond.h);
      waterGrad.addColorStop(0, '#0ea5e9');
      waterGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(pond.x, pond.y, pond.w, pond.h, 24);
      ctx.fill();

      // Water ripples
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const ry = pond.y + 45 + i * (pond.h * 0.22);
        ctx.beginPath();
        ctx.moveTo(pond.x + 20, ry);
        ctx.bezierCurveTo(
          pond.x + pond.w * 0.35,
          ry + Math.sin(state.time * 2 + i) * 8,
          pond.x + pond.w * 0.65,
          ry - Math.sin(state.time * 2 + i) * 8,
          pond.x + pond.w - 20,
          ry
        );
        ctx.stroke();
      }

      // Floating Eggs
      state.eggs.forEach((egg) => {
        if (!egg.opened) {
          drawEggShape(egg.x, egg.y, egg.rx, egg.ry, egg, 1);
        }
      });

      // Opening Egg Zoom-In Animation
      if (state.openingEgg) {
        const oe = state.openingEgg;
        const t = Math.min(1, oe.progress);
        const cx = oe.startX + (width * 0.5 - oe.startX) * t;
        const cy = oe.startY + (height * 0.48 - oe.startY) * t;
        const scale = 1 + t * 1.1;

        if (!oe.revealed) {
          const shake = Math.sin(state.time * 35) * 6 * t;
          drawEggShape(cx + shake, cy, oe.egg.rx, oe.egg.ry, oe.egg, scale);
        } else {
          // Cracked halves
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = oe.egg.style.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(-26, -12, 26, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(26, 12, 26, 0, Math.PI);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Particles
      state.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Popups
      state.popups.forEach((pp) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - pp.life / pp.maxLife) * 1.4);
        ctx.font = `800 ${pp.isBonus ? 26 : 22}px Kanit, Mali, sans-serif`;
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

    const onPointerDown = (e) => {
      sound.unlock();
      const state = gameRef.current;
      if (!state || state.openingEgg || state.picksLeft <= 0 || state.roundOver) return;

      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      for (let i = state.eggs.length - 1; i >= 0; i--) {
        const egg = state.eggs[i];
        if (egg.opened) continue;
        const dx = (px - egg.x) / (egg.rx * 1.2);
        const dy = (py - egg.y) / (egg.ry * 1.2);
        if (dx * dx + dy * dy <= 1) {
          egg.opened = true;
          state.picksLeft -= 1;
          setPicksLeft(state.picksLeft);
          setShowHint(false);
          state.openingEgg = {
            egg,
            startX: egg.x,
            startY: egg.y,
            progress: 0,
            revealed: false,
          };
          sound.playClick();
          break;
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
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
              👆 แตะเลือกไข่ในบ่อเพื่อลุ้นรางวัล!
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
