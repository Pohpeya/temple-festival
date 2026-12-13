import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TopBar } from './TopBar.js';
import { sound } from '../utils/audio.js';

const WORLD_W = 1400;
const WORLD_H = 1200;
const PLAYER_SPEED = 225;
const PLAYER_RADIUS = 18;

const BOOTHS = [
  {
    id: 'ring-toss',
    type: 'game',
    title: 'โยนห่วงเข้าขวด',
    actionLabel: '⭕ เล่นโยนห่วง!',
    x: 280,
    y: 290,
    w: 240,
    h: 130,
    triggerX: 280,
    triggerY: 410,
    triggerR: 78,
    color: '#f97316',
    stripeA: '#ef4444',
    stripeB: '#facc15',
    icon: '⭕',
  },
  {
    id: 'balloon-darts',
    type: 'game',
    title: 'ปาลูกดอกป๊อปลูกโป่ง',
    actionLabel: '🎯 เล่นปาลูกดอก!',
    x: 1120,
    y: 290,
    w: 240,
    h: 130,
    triggerX: 1120,
    triggerY: 410,
    triggerR: 78,
    color: '#0ea5e9',
    stripeA: '#0284c7',
    stripeB: '#e0f2fe',
    icon: '🎯',
  },
  {
    id: 'prizes',
    type: 'prizes',
    title: 'ตู้โชว์ตุ๊กตารางวัล',
    actionLabel: '🧸 ดูตุ๊กตาของหนู',
    x: 700,
    y: 200,
    w: 230,
    h: 120,
    triggerX: 700,
    triggerY: 315,
    triggerR: 78,
    color: '#ec4899',
    stripeA: '#db2777',
    stripeB: '#fce7f3',
    icon: '🧸',
  },
  {
    id: 'cotton-candy',
    type: 'snack',
    title: 'ร้านสายไหมสีรุ้ง',
    actionLabel: '🍭 รับสายไหมฟรี!',
    rewardText: 'หวานอร่อยจัง! +5 🎟️',
    x: 240,
    y: 800,
    w: 190,
    h: 115,
    triggerX: 240,
    triggerY: 910,
    triggerR: 74,
    color: '#f472b6',
    stripeA: '#ec4899',
    stripeB: '#ffffff',
    icon: '🍭',
  },
  {
    id: 'meatballs',
    type: 'snack',
    title: 'ร้านลูกชิ้นปิ้งโบราณ',
    actionLabel: '🍢 ชิมลูกชิ้นปิ้ง!',
    rewardText: 'หอมอร่อยมาก! +5 🎟️',
    x: 1160,
    y: 800,
    w: 190,
    h: 115,
    triggerX: 1160,
    triggerY: 910,
    triggerR: 74,
    color: '#f59e0b',
    stripeA: '#d97706',
    stripeB: '#fef3c7',
    icon: '🍢',
  },
];

const COLLIDERS = [
  // Booth bodies
  ...BOOTHS.map((b) => ({
    x: b.x - b.w / 2,
    y: b.y - b.h / 2,
    w: b.w,
    h: b.h,
  })),
  // Central glowing pavilion
  { x: 645, y: 555, w: 110, h: 110 },
  // Ferris wheel base
  { x: 615, y: 920, w: 170, h: 110 },
];

const TREES = [
  { x: 80, y: 120, r: 42 },
  { x: 460, y: 110, r: 38 },
  { x: 940, y: 110, r: 38 },
  { x: 1320, y: 120, r: 42 },
  { x: 75, y: 560, r: 44 },
  { x: 1325, y: 560, r: 44 },
  { x: 85, y: 1060, r: 46 },
  { x: 1315, y: 1060, r: 46 },
];

const LAMPS = [
  { x: 460, y: 460 },
  { x: 940, y: 460 },
  { x: 460, y: 760 },
  { x: 940, y: 760 },
  { x: 520, y: 1060 },
  { x: 880, y: 1060 },
];

const BUNTING_LINES = [
  { x1: 280, y1: 350, x2: 700, y2: 260 },
  { x1: 700, y1: 260, x2: 1120, y2: 350 },
  { x1: 280, y1: 420, x2: 1120, y2: 420 },
  { x1: 240, y1: 780, x2: 700, y2: 610 },
  { x1: 1160, y1: 780, x2: 700, y2: 610 },
];

const NPC_CHAT = [
  'งานวัดสนุกจัง!',
  'ไปโยนห่วงกันเถอะ!',
  'ลูกโป่งสีทอง +30!',
  'สายไหมหวานมาก!',
  'ชิงช้าสวรรค์สวยจัง',
  'อยากได้ตุ๊กตาช้าง!',
];

function createNpcs() {
  const shirts = ['#38bdf8', '#fb7185', '#4ade80', '#facc15', '#c084fc', '#fb923c', '#2dd4bf', '#f472b6'];
  const waypoints = [
    { x: 460, y: 470 },
    { x: 940, y: 470 },
    { x: 940, y: 760 },
    { x: 460, y: 760 },
    { x: 700, y: 430 },
    { x: 700, y: 800 },
    { x: 350, y: 610 },
    { x: 1050, y: 610 },
  ];

  return shirts.map((shirt, idx) => {
    const start = waypoints[idx % waypoints.length];
    const next = waypoints[(idx + 2) % waypoints.length];
    return {
      x: start.x + (Math.random() - 0.5) * 40,
      y: start.y + (Math.random() - 0.5) * 40,
      targetX: next.x,
      targetY: next.y,
      speed: 58 + (idx % 3) * 14,
      shirt,
      hair: idx % 2 === 0 ? '#1e1b4b' : '#451a03',
      angle: 0,
      walkCycle: Math.random() * 10,
      chat: NPC_CHAT[idx % NPC_CHAT.length],
      chatTimer: 1 + idx * 1.4,
      showChat: idx % 3 === 0,
    };
  });
}

export function TempleFairWorld({
  progress,
  isMuted,
  onToggleSound,
  onEnterGame,
  onOpenPrizes,
  onEarnBonusTickets,
  playerPosRef,
}) {
  const canvasRef = useRef(null);
  const minimapRef = useRef(null);

  const [nearbyBooth, setNearbyBooth] = useState(null);
  const [showQuickMap, setShowQuickMap] = useState(false);
  const [showWalkHint, setShowWalkHint] = useState(true);
  const [snackCooldowns, setSnackCooldowns] = useState({});

  const joystickRef = useRef({
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
  });
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0, active: false });

  const keysRef = useRef({});
  const nearbyRef = useRef(null);
  const snackCooldownRef = useRef(snackCooldowns);
  snackCooldownRef.current = snackCooldowns;

  const worldRef = useRef({
    player: {
      x: playerPosRef?.current?.x ?? 700,
      y: playerPosRef?.current?.y ?? 770,
      angle: -Math.PI / 2,
      walkCycle: 0,
      isMoving: false,
      stepTimer: 0,
    },
    npcs: createNpcs(),
    popups: [],
    time: 0,
  });

  const handleBoothAction = useCallback(
    (booth) => {
      if (!booth) return;
      sound.unlock();
      if (booth.type === 'game') {
        sound.playClick();
        onEnterGame(booth.id);
      } else if (booth.type === 'prizes') {
        sound.playClick();
        onOpenPrizes();
      } else if (booth.type === 'snack') {
        const now = Date.now();
        const readyAt = snackCooldownRef.current[booth.id] || 0;
        if (now < readyAt) {
          sound.playClick();
          worldRef.current.popups.push({
            x: worldRef.current.player.x,
            y: worldRef.current.player.y - 36,
            text: 'เพิ่งกินไปเมื่อกี้เอง อิ่มแล้ว!',
            life: 0,
            maxLife: 1.2,
          });
          return;
        }
        sound.playPopupChime();
        setSnackCooldowns((prev) => ({ ...prev, [booth.id]: now + 15000 }));
        onEarnBonusTickets(5);
        worldRef.current.popups.push({
          x: worldRef.current.player.x,
          y: worldRef.current.player.y - 36,
          text: booth.rewardText,
          life: 0,
          maxLife: 1.35,
        });
      }
    },
    [onEnterGame, onOpenPrizes, onEarnBonusTickets]
  );

  const warpToBooth = useCallback((booth) => {
    sound.unlock();
    sound.playClick();
    const w = worldRef.current;
    w.player.x = booth.triggerX;
    w.player.y = booth.triggerY;
    w.player.angle = -Math.PI / 2;
    if (playerPosRef) {
      playerPosRef.current = { x: booth.triggerX, y: booth.triggerY };
    }
    setShowQuickMap(false);
    setShowWalkHint(false);
  }, [playerPosRef]);

  // Keyboard support (WASD / Arrows / Space / Enter)
  useEffect(() => {
    const onKeyDown = (e) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if ((e.key === ' ' || e.key === 'Enter') && nearbyRef.current) {
        e.preventDefault();
        handleBoothAction(nearbyRef.current);
      }
    };
    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleBoothAction]);

  // Main Overworld Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = 400;
    let height = 650;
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

    function resolveCollisions(px, py) {
      let x = Math.max(48, Math.min(WORLD_W - 48, px));
      let y = Math.max(60, Math.min(WORLD_H - 60, py));

      for (const c of COLLIDERS) {
        const nearestX = Math.max(c.x, Math.min(x, c.x + c.w));
        const nearestY = Math.max(c.y, Math.min(y, c.y + c.h));
        const dx = x - nearestX;
        const dy = y - nearestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = PLAYER_RADIUS - dist;
          x += (dx / dist) * overlap;
          y += (dy / dist) * overlap;
        }
      }

      for (const t of TREES) {
        const dx = x - t.x;
        const dy = y - t.y;
        const minD = PLAYER_RADIUS + t.r * 0.48;
        const distSq = dx * dx + dy * dy;
        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = minD - dist;
          x += (dx / dist) * overlap;
          y += (dy / dist) * overlap;
        }
      }
      return { x, y };
    }

    function step(dt) {
      const w = worldRef.current;
      w.time += dt;

      // Read input vector from joystick + keyboard
      let ix = joystickRef.current.dx;
      let iy = joystickRef.current.dy;
      const keys = keysRef.current;
      if (keys['arrowleft'] || keys['a']) ix -= 1;
      if (keys['arrowright'] || keys['d']) ix += 1;
      if (keys['arrowup'] || keys['w']) iy -= 1;
      if (keys['arrowdown'] || keys['s']) iy += 1;

      const mag = Math.hypot(ix, iy);
      if (mag > 0.08) {
        const clamped = Math.min(1, mag);
        const nx = ix / mag;
        const ny = iy / mag;
        const nextPos = resolveCollisions(
          w.player.x + nx * PLAYER_SPEED * clamped * dt,
          w.player.y + ny * PLAYER_SPEED * clamped * dt
        );
        w.player.x = nextPos.x;
        w.player.y = nextPos.y;
        w.player.angle = Math.atan2(ny, nx);
        w.player.walkCycle += dt * 11 * clamped;
        w.player.isMoving = true;
        w.player.stepTimer += dt * clamped;
        if (w.player.stepTimer >= 0.34) {
          w.player.stepTimer = 0;
          sound.playFootstep();
        }
        if (playerPosRef) {
          playerPosRef.current = { x: w.player.x, y: w.player.y };
        }
        setShowWalkHint(false);
      } else {
        w.player.isMoving = false;
      }

      // Check nearby booth trigger
      let foundBooth = null;
      for (const b of BOOTHS) {
        const dist = Math.hypot(w.player.x - b.triggerX, w.player.y - b.triggerY);
        if (dist <= b.triggerR) {
          foundBooth = b;
          break;
        }
      }
      if ((foundBooth?.id || null) !== (nearbyRef.current?.id || null)) {
        nearbyRef.current = foundBooth;
        setNearbyBooth(foundBooth);
      }

      // Update strolling NPCs
      w.npcs.forEach((npc) => {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 16) {
          npc.targetX = 320 + Math.random() * 760;
          npc.targetY = 420 + Math.random() * 440;
        } else {
          npc.x += (dx / dist) * npc.speed * dt;
          npc.y += (dy / dist) * npc.speed * dt;
          npc.angle = Math.atan2(dy, dx);
          npc.walkCycle += dt * 7;
        }

        npc.chatTimer -= dt;
        if (npc.chatTimer <= 0) {
          npc.showChat = !npc.showChat;
          npc.chatTimer = npc.showChat ? 3.2 : 3.5 + Math.random() * 4;
          if (npc.showChat) {
            npc.chat = NPC_CHAT[Math.floor(Math.random() * NPC_CHAT.length)];
          }
        }
      });

      // Update floating popups
      w.popups = w.popups.filter((pp) => {
        pp.life += dt;
        pp.y -= 32 * dt;
        return pp.life < pp.maxLife;
      });
    }

    function drawCharacter(x, y, angle, walkCycle, isMoving, shirtColor, hairColor, isPlayer) {
      ctx.save();
      ctx.translate(x, y);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isPlayer) {
        // Subtle player ring indicator on ground (GTA style)
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 6, 20, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const swing = isMoving ? Math.sin(walkCycle) * 6 : 0;

      ctx.save();
      ctx.rotate(angle + Math.PI / 2);

      // Feet / Shoes
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-6, 4 + swing, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(6, 4 - swing, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Arms
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(-13, -swing * 0.7, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(13, swing * 0.7, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Torso / Shirt
      ctx.fillStyle = shirtColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-11, -9, 22, 18, 8);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -1, 10, 0, Math.PI * 2);
      ctx.fill();

      // Hair / Cute Cap
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(0, 1.5, 10.2, -0.15 * Math.PI, 1.15 * Math.PI);
      ctx.fill();

      if (isPlayer) {
        // Bright red cap visor pointing forward
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -3, 10.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(0, -12, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
    }

    function drawWorld(camX, camY) {
      const w = worldRef.current;

      // Outer grass / temple yard
      ctx.fillStyle = '#1f1233';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Paved cobblestone plaza
      ctx.fillStyle = '#3b2459';
      ctx.beginPath();
      ctx.roundRect(65, 65, WORLD_W - 130, WORLD_H - 130, 42);
      ctx.fill();

      // Subtle cobblestone grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1.5;
      for (let x = 80; x < WORLD_W - 80; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 70);
        ctx.lineTo(x, WORLD_H - 70);
        ctx.stroke();
      }
      for (let y = 80; y < WORLD_H - 80; y += 48) {
        ctx.beginPath();
        ctx.moveTo(70, y);
        ctx.lineTo(WORLD_W - 70, y);
        ctx.stroke();
      }

      // Main Festival Walkways (Cross & Perimeter Loop)
      ctx.fillStyle = '#53357a';
      ctx.fillRect(210, 405, 980, 90); // North promenade
      ctx.fillRect(210, 735, 980, 90); // South promenade
      ctx.fillRect(425, 360, 85, 520); // West avenue
      ctx.fillRect(890, 360, 85, 520); // East avenue
      ctx.fillRect(645, 280, 110, 860); // Central grand avenue

      // Golden sidewalk curb stripes
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(210, 405, 980, 90);
      ctx.strokeRect(210, 735, 980, 90);

      // Warm radial light pools from streetlamps
      LAMPS.forEach((l) => {
        const grad = ctx.createRadialGradient(l.x, l.y, 6, l.x, l.y, 105);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(l.x, l.y, 105, 0, Math.PI * 2);
        ctx.fill();
      });

      // Central Sacred Lamp Pavilion (ศาลาโคมกลางลานวัด)
      ctx.save();
      ctx.translate(700, 610);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.roundRect(-58, -52, 116, 116, 22);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-52, -52, 104, 104, 18);
      ctx.fill();
      ctx.stroke();
      // Thai multi-tiered roof look from top
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-40, -40, 80, 80, 12);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨', 0, 0);
      ctx.restore();

      // Booth Trigger Zones (pulsing circles on ground)
      BOOTHS.forEach((b) => {
        const isNear = nearbyRef.current?.id === b.id;
        const pulse = 0.88 + Math.sin(w.time * 4) * 0.1;
        ctx.save();
        ctx.translate(b.triggerX, b.triggerY);
        ctx.fillStyle = isNear ? 'rgba(74, 222, 128, 0.34)' : 'rgba(250, 204, 21, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 0, b.triggerR * 0.72 * pulse, b.triggerR * 0.48 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isNear ? '#4ade80' : '#fde047';
        ctx.lineWidth = isNear ? 3.5 : 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.restore();
      });

      // Draw Booths (2.5D top-down awnings + realistic mini props)
      BOOTHS.forEach((b) => {
        const left = b.x - b.w / 2;
        const top = b.y - b.h / 2;

        ctx.save();
        // Booth drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.roundRect(left + 6, top + 10, b.w, b.h, 16);
        ctx.fill();

        // Wooden counter front
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.roundRect(left, top + b.h - 24, b.w, 28, 10);
        ctx.fill();

        // Mini props on counter!
        if (b.id === 'ring-toss') {
          const bottleColors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8', '#a855f7'];
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = bottleColors[i];
            ctx.beginPath();
            ctx.arc(left + 44 + i * 38, top + b.h - 10, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        } else if (b.id === 'balloon-darts') {
          const bColors = ['#ef4444', '#facc15', '#38bdf8', '#ec4899', '#22c55e', '#f97316'];
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = bColors[i];
            ctx.beginPath();
            ctx.arc(left + 35 + i * 34, top + b.h - 10, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.id === 'cotton-candy') {
          ['#f472b6', '#38bdf8', '#fde047'].forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(left + 48 + i * 46, top + b.h - 10, 8, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (b.id === 'meatballs') {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(left + 40, top + b.h - 16, 110, 12);
        }

        // Striped Awning Roof
        const stripes = 7;
        const sw = b.w / stripes;
        for (let i = 0; i < stripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? b.stripeA : b.stripeB;
          ctx.beginPath();
          ctx.roundRect(left + i * sw, top, sw + 1, b.h - 20, i === 0 ? [14, 0, 0, 6] : i === stripes - 1 ? [0, 14, 6, 0] : 0);
          ctx.fill();
        }
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(left, top, b.w, b.h - 20, 14);
        ctx.stroke();

        // Fairground Sign Marquee
        ctx.fillStyle = '#2e1065';
        ctx.beginPath();
        ctx.roundRect(b.x - 90, b.y - 24, 180, 34, 12);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 14px Kanit, Mali, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${b.icon} ${b.title}`, b.x, b.y - 7);

        ctx.restore();
      });

      // Giant Rotating Ferris Wheel Landmark (South Plaza)
      ctx.save();
      ctx.translate(700, 975);
      // Base platform
      ctx.fillStyle = '#4c1d95';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-85, -55, 170, 110, 20);
      ctx.fill();
      ctx.stroke();
      // Rotating Wheel
      ctx.save();
      ctx.rotate(w.time * 0.45);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.stroke();
      const fwColors = ['#ef4444', '#38bdf8', '#22c55e', '#ec4899', '#f97316', '#a855f7'];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = fwColors[i];
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 72, Math.sin(a) * 72, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // South Temple Entrance Arch (ซุ้มประตูวัด)
      ctx.save();
      ctx.translate(700, 1150);
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(-105, -18, 28, 36);
      ctx.fillRect(77, -18, 28, 36);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(-115, -24, 230, 18, 8);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.font = '800 12px Kanit, Mali, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⛩️ วัดหรรษา ⛩️', 0, -15);
      ctx.restore();

      // Sort & draw NPCs + Player by Y for natural 2.5D depth
      const actors = [
        ...w.npcs.map((n) => ({ ...n, isPlayer: false })),
        { ...w.player, shirt: '#facc15', hair: '#1e1b4b', isPlayer: true },
      ].sort((a, b) => a.y - b.y);

      actors.forEach((act) => {
        drawCharacter(act.x, act.y, act.angle, act.walkCycle, act.isMoving ?? true, act.shirt, act.hair, act.isPlayer);
        if (!act.isPlayer && act.showChat) {
          ctx.save();
          ctx.font = '700 11px Mali, Kanit, sans-serif';
          const tw = ctx.measureText(act.chat).width + 16;
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.beginPath();
          ctx.roundRect(act.x - tw / 2, act.y - 42, tw, 22, 10);
          ctx.fill();
          ctx.fillStyle = '#3b0764';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(act.chat, act.x, act.y - 31);
          ctx.restore();
        }
      });

      // Perimeter Trees with Fairy Lights (drawn above ground)
      TREES.forEach((t, idx) => {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(4, 6, t.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(0, 0, t.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-6, -6, t.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        // Twinkling fairy lights
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + idx;
          const lit = Math.floor(w.time * 3 + i + idx) % 2 === 0;
          ctx.fillStyle = lit ? '#fef08a' : '#fb7185';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * t.r * 0.65, Math.sin(a) * t.r * 0.65, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Overhead Bunting Flags & String Lights (player walks underneath!)
      const flagColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#f97316'];
      BUNTING_LINES.forEach((line, lIdx) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
        ctx.stroke();

        const steps = 10;
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const fx = line.x1 + (line.x2 - line.x1) * t;
          const fy = line.y1 + (line.y2 - line.y1) * t;
          ctx.fillStyle = flagColors[(i + lIdx) % flagColors.length];
          ctx.beginPath();
          ctx.moveTo(fx - 6, fy);
          ctx.lineTo(fx + 6, fy);
          ctx.lineTo(fx, fy + 11);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      });

      // Streetlamp tops
      LAMPS.forEach((l) => {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(l.x, l.y, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Floating world popups (e.g. snack rewards)
      w.popups.forEach((pp) => {
        const alpha = Math.min(1, (1 - pp.life / pp.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '800 17px Kanit, Mali, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#3b0764';
        ctx.strokeText(pp.text, pp.x, pp.y);
        ctx.fillStyle = '#fde047';
        ctx.fillText(pp.text, pp.x, pp.y);
        ctx.restore();
      });
    }

    function drawMinimap() {
      const mm = minimapRef.current;
      if (!mm) return;
      const mctx = mm.getContext('2d');
      const size = mm.width;
      const sx = size / WORLD_W;
      const sy = size / WORLD_H;
      const w = worldRef.current;

      mctx.clearRect(0, 0, size, size);
      mctx.fillStyle = 'rgba(30, 11, 54, 0.88)';
      mctx.fillRect(0, 0, size, size);

      // Walkways on minimap
      mctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
      mctx.fillRect(210 * sx, 405 * sy, 980 * sx, 90 * sy);
      mctx.fillRect(210 * sx, 735 * sy, 980 * sx, 90 * sy);
      mctx.fillRect(645 * sx, 280 * sy, 110 * sx, 860 * sy);

      // Booth dots
      BOOTHS.forEach((b) => {
        mctx.fillStyle = b.color;
        mctx.beginPath();
        mctx.arc(b.x * sx, b.y * sy, 5, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#fff';
        mctx.lineWidth = 1.2;
        mctx.stroke();
      });

      // Ferris wheel dot
      mctx.fillStyle = '#facc15';
      mctx.beginPath();
      mctx.arc(700 * sx, 975 * sy, 5, 0, Math.PI * 2);
      mctx.fill();

      // Player arrow
      mctx.save();
      mctx.translate(w.player.x * sx, w.player.y * sy);
      mctx.rotate(w.player.angle + Math.PI / 2);
      mctx.fillStyle = '#4ade80';
      mctx.strokeStyle = '#ffffff';
      mctx.lineWidth = 1.5;
      mctx.beginPath();
      mctx.moveTo(0, -6);
      mctx.lineTo(5, 5);
      mctx.lineTo(-5, 5);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
      mctx.restore();
    }

    function render() {
      const w = worldRef.current;
      const camX = Math.max(0, Math.min(WORLD_W - width, w.player.x - width * 0.5));
      const camY = Math.max(0, Math.min(WORLD_H - height, w.player.y - height * 0.5));

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(-camX, -camY);
      drawWorld(camX, camY);
      ctx.restore();

      drawMinimap();
    }

    function loop(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [playerPosRef]);

  // Virtual Joystick Handlers
  const maxKnobDist = 38;
  const updateJoystickFromEvent = (e, rect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxKnobDist) {
      dx = (dx / dist) * maxKnobDist;
      dy = (dy / dist) * maxKnobDist;
    }
    joystickRef.current.dx = dx / maxKnobDist;
    joystickRef.current.dy = dy / maxKnobDist;
    setKnobPos({ x: dx, y: dy, active: true });
  };

  const onJoyDown = (e) => {
    sound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    joystickRef.current.active = true;
    joystickRef.current.pointerId = e.pointerId;
    updateJoystickFromEvent(e, e.currentTarget.getBoundingClientRect());
  };

  const onJoyMove = (e) => {
    if (!joystickRef.current.active || joystickRef.current.pointerId !== e.pointerId) return;
    updateJoystickFromEvent(e, e.currentTarget.getBoundingClientRect());
  };

  const onJoyUp = (e) => {
    if (joystickRef.current.pointerId !== e.pointerId) return;
    joystickRef.current = { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
    setKnobPos({ x: 0, y: 0, active: false });
  };

  const topHud = html`
    <div className="flex items-center gap-1.5">
      <div className="bg-purple-950/85 border-2 border-amber-300 rounded-full px-3 py-1 flex items-center gap-1 shadow">
        <span className="text-sm">⭐</span>
        <span className="font-display font-extrabold text-white text-sm">${progress.totalStars}</span>
      </div>
      <div className="bg-purple-950/85 border-2 border-pink-300 rounded-full px-3 py-1 flex items-center gap-1 shadow">
        <span className="text-sm">🎟️</span>
        <span className="font-display font-extrabold text-white text-sm">${progress.totalTickets}</span>
      </div>
    </div>
  `;

  return html`
    <div className="relative z-10 flex-1 flex flex-col min-h-0">
      <${TopBar}
        showBack=${false}
        isMuted=${isMuted}
        onToggleSound=${onToggleSound}
        centerContent=${topHud}
      />

      <!-- Fullscreen GTA World Viewport -->
      <div className="relative flex-1 min-h-0">
        <canvas ref=${canvasRef} className="w-full h-full block" />

        <!-- GTA-Style Circular Mini-Map (Top Left) -->
        <button
          type="button"
          onClick=${() => {
            sound.unlock();
            sound.playClick();
            setShowQuickMap(true);
          }}
          aria-label="เปิดแผนที่ลัด"
          className="absolute top-2 left-3 w-24 h-24 rounded-full border-4 border-amber-300 shadow-2xl overflow-hidden bg-purple-950/90 active:scale-95 transition-transform"
        >
          <canvas ref=${minimapRef} width="96" height="96" className="w-full h-full block" />
          <div className="absolute bottom-0.5 inset-x-0 text-[9px] font-extrabold text-amber-200 text-center bg-purple-950/75">
            🗺️ แผนที่
          </div>
        </button>

        <!-- Title Badge (Top Right) -->
        <div className="pointer-events-none absolute top-2 right-3 bg-purple-950/80 border-2 border-amber-300/70 rounded-2xl px-3 py-1 text-right shadow-lg">
          <div className="font-display text-sm font-extrabold text-amber-300 leading-tight">งานวัดหรรษา</div>
          <div className="text-[10px] font-bold text-pink-200">เดินเลือกซุ้มเล่นเลย!</div>
        </div>

        <!-- Gentle Walk Hint -->
        ${showWalkHint &&
        html`
          <div className="pointer-events-none absolute top-28 inset-x-4 flex justify-center">
            <div className="bg-purple-950/85 border-2 border-amber-300 text-amber-200 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-lg text-center animate-bounce">
              🕹️ เลื่อนจอยซ้ายเพื่อเดินไปตามซุ้มต่างๆ!
            </div>
          </div>
        `}

        <!-- Virtual Analog Joystick (Bottom Left) -->
        <div
          onPointerDown=${onJoyDown}
          onPointerMove=${onJoyMove}
          onPointerUp=${onJoyUp}
          onPointerCancel=${onJoyUp}
          className="absolute bottom-5 left-4 w-28 h-28 rounded-full bg-purple-950/55 border-4 border-amber-300/75 backdrop-blur-sm shadow-2xl flex items-center justify-center touch-none"
        >
          <div
            className=${`w-12 h-12 rounded-full border-2 border-white shadow-lg transition-colors ${
              knobPos.active ? 'bg-amber-400' : 'bg-amber-300/90'
            }`}
            style=${{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          />
        </div>

        <!-- Context Action Button (Bottom Right) -->
        <div className="absolute bottom-6 right-4 flex flex-col items-end gap-2">
          ${nearbyBooth
            ? html`
                <button
                  type="button"
                  onClick=${() => handleBoothAction(nearbyBooth)}
                  className="btn-chunky px-5 py-4 rounded-3xl bg-gradient-to-b from-emerald-400 to-green-500 border-4 border-white border-b-[7px] border-b-emerald-700 text-white font-display text-lg font-extrabold shadow-2xl animate-bounce"
                >
                  ${nearbyBooth.actionLabel}
                </button>
              `
            : html`
                <div className="pointer-events-none px-4 py-3 rounded-3xl bg-purple-950/70 border-2 border-purple-400/50 text-purple-200 text-xs font-bold text-center shadow">
                  เดินเข้าใกล้ซุ้ม<br />เพื่อกดเล่นเกม!
                </div>
              `}
        </div>

        <!-- Quick Map / Fast Travel Overlay -->
        ${showQuickMap &&
        html`
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-purple-950/80 backdrop-blur-sm">
            <div className="w-full max-w-[350px] rounded-[2rem] bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-4 animate-pop-in">
              <h3 className="font-display text-xl font-extrabold text-purple-950 text-center">
                🗺️ แผนที่งานวัด (วาร์ปไปซุ้ม)
              </h3>
              <p className="text-xs font-bold text-amber-800 text-center mt-0.5 mb-3">
                แตะซุ้มที่อยากไปเดินเที่ยวได้เลย!
              </p>
              <div className="flex flex-col gap-2">
                ${BOOTHS.map(
                  (b) => html`
                    <button
                      key=${b.id}
                      type="button"
                      onClick=${() => warpToBooth(b)}
                      className="btn-chunky w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-amber-300 border-b-4 border-b-amber-500 flex items-center justify-between text-left shadow-sm"
                    >
                      <span className="font-display font-extrabold text-purple-950 text-sm">
                        ${b.icon} ${b.title}
                      </span>
                      <span className="text-xs font-extrabold text-orange-600">เดินไป →</span>
                    </button>
                  `
                )}
              </div>
              <button
                type="button"
                onClick=${() => {
                  sound.playClick();
                  setShowQuickMap(false);
                }}
                className="btn-chunky mt-3 w-full py-2.5 rounded-2xl bg-purple-900 text-white font-display font-bold text-sm"
              >
                ปิดแผนที่
              </button>
            </div>
          </div>
        `}
      </div>
    </div>
  `;
}
