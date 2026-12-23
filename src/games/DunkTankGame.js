import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from '../components/TopBar.js';
import { ResultModal } from '../components/ResultModal.js';
import { sound } from '../utils/audio.js';
import { pickPrizeForStars } from '../data/prizes.js';
import { recordRoundResult } from '../utils/storage.js';

const TOTAL_BALLS = 10;
const FINGER_AIM_OFFSET = 64;
const BALL_COLORS = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#ec4899'];

export function DunkTankGame({ isMuted, onToggleSound, onGoHome, onProgressUpdate, unlockedPrizes }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(TOTAL_BALLS);
  const [roundResult, setRoundResult] = useState(null);
  const [showHint, setShowHint] = useState(true);

  const unlockedRef = useRef(unlockedPrizes);
  unlockedRef.current = unlockedPrizes;

  const gameRef = useRef(null);

  const initRound = useCallback(() => {
    setScore(0);
    setBallsLeft(TOTAL_BALLS);
    setRoundResult(null);
    setShowHint(true);
    gameRef.current = {
      score: 0,
      ballsLeft: TOTAL_BALLS,
      roundOver: false,
      girlState: 'sitting', // 'sitting' | 'falling' | 'splashed'
      girlYOffset: 0,
      girlTimer: 0,
      girlSpeech: 'ปาให้โดนจุดเหลืองตรงกลางเลยจ้า!',
      orbitAngle: 0,
      orbitSpeed: 2.1,
      targetWobble: 0,
      aim: { active: false, pointerId: null, x: 0, y: 0 },
      flyingBall: null,
      ballColorIdx: 0,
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
      const stars = finalScore >= 90 ? 3 : finalScore >= 35 ? 2 : 1;
      const ticketsEarned = Math.max(10, Math.round(finalScore / 4) + stars * 5);
      const prize = pickPrizeForStars(stars, unlockedRef.current);
      const { progress, isNewBest, isNewPrize } = recordRoundResult(
        'dunk-tank',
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

    function getLayout() {
      const tankX = width * 0.5;
      const tankY = height * 0.56;
      const tankW = Math.min(190, width * 0.5);
      const tankH = Math.min(170, height * 0.28);
      const seatY = tankY - tankH * 0.52;

      // Big target orbits in a full circle around the girl
      const ocx = tankX;
      const ocy = seatY - 10;
      const targetR = Math.min(56, width * 0.15);
      const orbitR = Math.min(
        Math.min(width * 0.38, height * 0.24, 150),
        Math.max(40, ocy - targetR - 44)
      );
      const state = gameRef.current;
      const angle = state ? state.orbitAngle : 0;
      const targetX = ocx + Math.cos(angle) * orbitR;
      const targetY = ocy + Math.sin(angle) * orbitR;

      return { tankX, tankY, tankW, tankH, seatY, ocx, ocy, orbitR, targetX, targetY, targetR };
    }

    function spawnSplashParticles(x, y) {
      const state = gameRef.current;
      for (let i = 0; i < 28; i++) {
        const angle = -Math.PI + Math.random() * Math.PI;
        const speed = 90 + Math.random() * 210;
        state.particles.push({
          x: x + (Math.random() - 0.5) * 40,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.3,
          size: 4 + Math.random() * 5,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#38bdf8' : '#bae6fd',
        });
      }
    }

    function spawnHitSparkles(x, y, color) {
      const state = gameRef.current;
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16;
        const speed = 70 + Math.random() * 130;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.2,
          size: 3.5 + Math.random() * 3.5,
          color: i % 2 === 0 ? '#fef08a' : color,
        });
      }
    }

    function spawnPopup(x, y, text, isBonus) {
      gameRef.current.popups.push({ x, y, text, isBonus, life: 0, maxLife: 1.0 });
    }

    function checkEndRound() {
      const state = gameRef.current;
      if (state.ballsLeft <= 0 && !state.roundOver) {
        state.roundOver = true;
        setTimeout(() => {
          finishRound(state.score);
        }, 900);
      } else {
        state.ballColorIdx += 1;
      }
    }

    function step(dt) {
      const state = gameRef.current;
      if (!state) return;
      state.time += dt;
      state.orbitAngle += state.orbitSpeed * dt;

      if (state.targetWobble > 0) {
        state.targetWobble = Math.max(0, state.targetWobble - dt * 2.5);
      }

      const layout = getLayout();

      // Girl dunking state machine
      if (state.girlState === 'falling') {
        state.girlYOffset += 380 * dt;
        if (state.girlYOffset >= layout.tankH * 0.48) {
          state.girlYOffset = layout.tankH * 0.48;
          state.girlState = 'splashed';
          state.girlTimer = 1.25;
          spawnSplashParticles(layout.tankX, layout.tankY + 12);
          sound.playSplash();
        }
      } else if (state.girlState === 'splashed') {
        state.girlTimer -= dt;
        if (state.girlTimer <= 0) {
          state.girlState = 'sitting';
          state.girlYOffset = 0;
          state.girlSpeech = 'มาอีกๆ สนุกจัง!';
        }
      }

      // Update flying ball
      if (state.flyingBall) {
        const b = state.flyingBall;
        b.progress += dt * 4.2;
        if (b.progress >= 1) {
          const hitX = b.targetX;
          const hitY = b.targetY;
          const ballColor = b.color;
          state.flyingBall = null;

          const dist = Math.hypot(hitX - layout.targetX, hitY - layout.targetY);
          if (dist <= layout.targetR * 0.34 && state.girlState === 'sitting') {
            // Bullseye center only! Dunk the girl!
            state.score += 30;
            setScore(state.score);
            state.targetWobble = 1;
            state.girlState = 'falling';
            state.girlSpeech = 'ว้าย! ตกน้ำแล้ว ฮ่าๆ';
            const nextMag = Math.min(3.4, Math.abs(state.orbitSpeed) + 0.3);
            state.orbitSpeed = -Math.sign(state.orbitSpeed || 1) * nextMag;
            spawnHitSparkles(layout.targetX, layout.targetY, '#facc15');
            spawnPopup(layout.targetX, layout.targetY - 26, '+30 ตกน้ำ!', true);
            sound.playRingScore(true);
          } else if (dist <= layout.targetR) {
            // On target, but not dead center — no dunk!
            state.score += 5;
            setScore(state.score);
            state.targetWobble = 0.6;
            spawnHitSparkles(hitX, hitY, ballColor);
            spawnPopup(hitX, hitY - 18, '+5 เกือบแล้ว! ต้องตรงกลาง', false);
            sound.playRingClink();
          } else {
            spawnPopup(hitX, hitY - 14, 'วืด!', false);
            sound.playDartThud();
          }

          checkEndRound();
        }
      }

      state.particles = state.particles.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        return pt.life < pt.maxLife;
      });

      state.popups = state.popups.filter((pp) => {
        pp.life += dt;
        pp.y -= 40 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawGirl(x, y, state) {
      ctx.save();
      ctx.translate(x, y);

      // Hair bun & Thai flower
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, -34, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -50, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(7, -48, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Sabai Thai dress
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -18, 28, 26, 8);
      ctx.fill();
      ctx.stroke();

      // Golden Sabai sash
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(12, 4);
      ctx.stroke();

      // Face
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -32, 13, 0, Math.PI * 2);
      ctx.fill();

      // Eyes & Happy Smile
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(-4.5, -33, 2, 0, Math.PI * 2);
      ctx.arc(4.5, -33, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (state.girlState === 'sitting') {
        ctx.arc(0, -29, 4.5, 0.1 * Math.PI, 0.9 * Math.PI);
      } else {
        ctx.arc(0, -27, 4, 0, Math.PI * 2);
      }
      ctx.stroke();

      // Waving arms
      const wave = state.girlState === 'sitting' ? Math.sin(state.time * 6) * 6 : -14;
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-24, -22 + wave);
      ctx.moveTo(14, -12);
      ctx.lineTo(24, -22 - wave);
      ctx.stroke();

      ctx.restore();
    }

    function drawCrosshair(x, y) {
      ctx.save();
      ctx.translate(x, y);
      const pulse = 1 + Math.sin(gameRef.current.time * 10) * 0.08;
      ctx.scale(pulse, pulse);

      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.restore();
    }

    function render() {
      const state = gameRef.current;
      if (!state) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Booth backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#4c1d95');
      bg.addColorStop(0.65, '#7e22ce');
      bg.addColorStop(1, '#9a3412');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Striped awning at top
      const stripes = 8;
      const sw = width / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
        ctx.beginPath();
        ctx.roundRect(i * sw, 0, sw + 1, 34, [0, 0, 12, 12]);
        ctx.fill();
      }

      const layout = getLayout();
      const { tankX, tankY, tankW, tankH, seatY, ocx, ocy, orbitR, targetX, targetY, targetR } = layout;

      // Faint dashed orbit track around the girl
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ocx, ocy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Golden spoke connecting orbit center to the target
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ocx, ocy);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // Girl sitting on top of tank (or falling into water)
      drawGirl(tankX, seatY + state.girlYOffset, state);

      // Hinged wooden seat
      ctx.save();
      ctx.translate(tankX, seatY + 8);
      if (state.girlState !== 'sitting') {
        ctx.rotate(0.75);
      }
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-26, -4, 52, 9, 4);
      ctx.fill();
      ctx.restore();

      // Glass Water Tank
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(tankX - tankW / 2, tankY - tankH / 2, tankW, tankH, 16);
      ctx.fill();
      ctx.stroke();

      // Animated water fill inside tank
      const waterTop = tankY - tankH * 0.15;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.65)';
      ctx.beginPath();
      ctx.moveTo(tankX - tankW / 2 + 4, tankY + tankH / 2 - 4);
      for (let wx = tankX - tankW / 2 + 4; wx <= tankX + tankW / 2 - 4; wx += 12) {
        const waveY = waterTop + Math.sin(state.time * 4 + wx * 0.08) * 4;
        ctx.lineTo(wx, waveY);
      }
      ctx.lineTo(tankX + tankW / 2 - 4, tankY + tankH / 2 - 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Speech bubble fixed under the awning
      ctx.save();
      ctx.font = '700 13px Mali, Kanit, sans-serif';
      const tw = ctx.measureText(state.girlSpeech).width + 20;
      const bx = width * 0.5;
      const by = 52;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 14, tw, 26, 12);
      ctx.fill();
      ctx.fillStyle = '#3b0764';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.girlSpeech, bx, by - 1);
      ctx.restore();

      // Bullseye Target (drawn after girl/tank so it passes in front)
      ctx.save();
      ctx.translate(targetX, targetY);
      ctx.rotate(Math.sin(state.time * 24) * 0.18 * state.targetWobble);

      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, targetR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, targetR * 0.66, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, targetR * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, targetR * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Ready Ball at bottom
      const readyColor = BALL_COLORS[state.ballColorIdx % BALL_COLORS.length];
      if (!state.flyingBall && state.ballsLeft > 0 && !state.roundOver) {
        ctx.save();
        ctx.fillStyle = readyColor;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(width * 0.5, height - 36, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Aiming line & crosshair
      if (state.aim.active) {
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.5, height - 36);
        ctx.lineTo(state.aim.x, state.aim.y);
        ctx.stroke();
        ctx.restore();
        drawCrosshair(state.aim.x, state.aim.y);
      }

      // Flying Ball (2.5D parabolic arc)
      if (state.flyingBall) {
        const b = state.flyingBall;
        const t = b.progress;
        const x = b.startX + (b.targetX - b.startX) * t;
        const y = b.startY + (b.targetY - b.startY) * t - Math.sin(t * Math.PI) * 55;
        const r = 22 * (1 - t * 0.52);

        ctx.save();
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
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
        ctx.font = `800 ${pp.isBonus ? 24 : 20}px Kanit, Mali, sans-serif`;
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
      const px = Math.max(20, Math.min(width - 20, e.clientX - rect.left));
      const py = Math.max(40, Math.min(height - 70, e.clientY - rect.top - FINGER_AIM_OFFSET));
      return { x: px, y: py };
    };

    const onPointerDown = (e) => {
      sound.unlock();
      const state = gameRef.current;
      if (!state || state.flyingBall || state.ballsLeft <= 0 || state.roundOver) return;
      canvas.setPointerCapture(e.pointerId);
      const pt = getAimPoint(e);
      state.aim = { active: true, pointerId: e.pointerId, x: pt.x, y: pt.y };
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

      state.ballsLeft -= 1;
      setBallsLeft(state.ballsLeft);
      setShowHint(false);

      state.flyingBall = {
        startX: width * 0.5,
        startY: height - 36,
        targetX,
        targetY,
        progress: 0,
        color: BALL_COLORS[state.ballColorIdx % BALL_COLORS.length],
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
      <div className="bg-purple-950/85 border-2 border-cyan-300 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow">
        <span className="text-base">⚾</span>
        <span className="font-display font-extrabold text-amber-300 text-base">${ballsLeft}</span>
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
              👆 เล็งให้โดน 'จุดเหลืองตรงกลาง' เท่านั้นถึงจะตกน้ำ!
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
