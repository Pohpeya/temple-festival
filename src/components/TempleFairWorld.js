import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import * as THREE from 'three';
import { TopBar } from './TopBar.js';
import { sound } from '../utils/audio.js';

const WORLD_HALF = 28;
const PLAYER_SPEED = 7.4;
const PLAYER_RADIUS = 0.65;

const BOOTHS = [
  {
    id: 'ring-toss',
    type: 'game',
    title: 'โยนห่วงเข้าขวด',
    actionLabel: '⭕ เล่นโยนห่วง!',
    x: -11,
    z: -10,
    w: 6.4,
    d: 3.8,
    rotY: 0.22,
    triggerX: -10.2,
    triggerZ: -6.4,
    triggerR: 2.7,
    color: '#f97316',
    stripeA: 0xef4444,
    stripeB: 0xfacc15,
    icon: '⭕',
  },
  {
    id: 'balloon-darts',
    type: 'game',
    title: 'ปาลูกดอกป๊อปลูกโป่ง',
    actionLabel: '🎯 เล่นปาลูกดอก!',
    x: 11,
    z: -10,
    w: 6.4,
    d: 3.8,
    rotY: -0.22,
    triggerX: 10.2,
    triggerZ: -6.4,
    triggerR: 2.7,
    color: '#0ea5e9',
    stripeA: 0x0284c7,
    stripeB: 0xe0f2fe,
    icon: '🎯',
  },
  {
    id: 'prizes',
    type: 'prizes',
    title: 'ตู้โชว์ตุ๊กตารางวัล',
    actionLabel: '🧸 ดูตุ๊กตาของหนู',
    x: 0,
    z: -14.5,
    w: 6.2,
    d: 3.4,
    rotY: 0,
    triggerX: 0,
    triggerZ: -11.2,
    triggerR: 2.7,
    color: '#ec4899',
    stripeA: 0xdb2777,
    stripeB: 0xfce7f3,
    icon: '🧸',
  },
  {
    id: 'cotton-candy',
    type: 'snack',
    title: 'ร้านสายไหมสีรุ้ง',
    actionLabel: '🍭 รับสายไหมฟรี!',
    rewardText: 'หวานอร่อยจัง! +5 🎟️',
    x: -12.5,
    z: 8.5,
    w: 5.2,
    d: 3.4,
    rotY: 0.45,
    triggerX: -9.8,
    triggerZ: 9.8,
    triggerR: 2.6,
    color: '#f472b6',
    stripeA: 0xec4899,
    stripeB: 0xffffff,
    icon: '🍭',
  },
  {
    id: 'meatballs',
    type: 'snack',
    title: 'ร้านลูกชิ้นปิ้งโบราณ',
    actionLabel: '🍢 ชิมลูกชิ้นปิ้ง!',
    rewardText: 'หอมอร่อยมาก! +5 🎟️',
    x: 12.5,
    z: 8.5,
    w: 5.2,
    d: 3.4,
    rotY: -0.45,
    triggerX: 9.8,
    triggerZ: 9.8,
    triggerR: 2.6,
    color: '#f59e0b',
    stripeA: 0xd97706,
    stripeB: 0xfef3c7,
    icon: '🍢',
  },
];

const RIDES = [
  {
    id: 'ferris',
    type: 'ride',
    title: 'ชิงช้าสวรรค์ยักษ์',
    actionLabel: '🎡 นั่งชิงช้าสวรรค์!',
    exitLabel: '🚪 ลงจากชิงช้า',
    x: 0,
    z: 16.5,
    triggerX: 0,
    triggerZ: 12.0,
    triggerR: 2.8,
    color: '#facc15',
    icon: '🎡',
  },
  {
    id: 'carousel',
    type: 'ride',
    title: 'ม้าหมุนหรรษา',
    actionLabel: '🎠 นั่งม้าหมุน!',
    exitLabel: '🚪 ลงจากม้าหมุน',
    x: 12.5,
    z: -0.5,
    triggerX: 8.2,
    triggerZ: -0.5,
    triggerR: 2.8,
    color: '#c084fc',
    icon: '🎠',
  },
];

const ALL_ATTRACTIONS = [...BOOTHS, ...RIDES];

const COLLIDERS = [
  ...BOOTHS.map((b) => ({ x: b.x, z: b.z, r: Math.max(b.w, b.d) * 0.52 })),
  { x: 0, z: 0, r: 2.4 }, // Central Thai pavilion
  { x: 0, z: 16.5, r: 3.4 }, // Giant Ferris wheel base
  { x: 12.5, z: -0.5, r: 3.7 }, // Carousel base
];

const NPC_CHAT = [
  'งานวัดสนุกจัง!',
  'ไปโยนห่วงกัน!',
  'ชิงช้าสวรรค์สูงมาก!',
  'ม้าหมุนน่ารักสุดๆ!',
  'ลูกโป่งสีทอง +30!',
  'สายไหมหวานมาก!',
];

function makeSignTexture(text, bgColor = '#2e1065', borderColor = '#facc15') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 112, 24);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px Kanit, Mali, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChatSprite(text) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 296, 56, 22);
  ctx.fill();
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#3b0764';
  ctx.font = '700 26px Mali, Kanit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.1, 0.78, 1);
  return sprite;
}

function buildCharacterMesh(shirtHex, hairHex, isPlayer = false) {
  const group = new THREE.Group();

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.75, 0.4),
    new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 })
  );
  torso.position.y = 1.05;
  torso.castShadow = true;
  group.add(torso);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1a4, roughness: 0.7 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  group.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.12, 1.74, 0.3);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.12, 1.74, 0.3);
  group.add(eyeL, eyeR);

  if (isPlayer) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    cap.position.y = 1.76;
    cap.castShadow = true;
    group.add(cap);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    visor.position.set(0, 1.82, 0.3);
    group.add(visor);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.355, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.8 })
    );
    hair.position.y = 1.75;
    hair.rotation.x = -0.2;
    group.add(hair);
  }

  const armGeo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
  const armL = new THREE.Mesh(armGeo, skinMat);
  armL.position.set(-0.46, 1.05, 0);
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, skinMat);
  armR.position.set(0.46, 1.05, 0);
  armR.castShadow = true;
  group.add(armL, armR);

  const legGeo = new THREE.BoxGeometry(0.24, 0.65, 0.24);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const legL = new THREE.Mesh(legGeo, legMat);
  legL.position.set(-0.18, 0.34, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, legMat);
  legR.position.set(0.18, 0.34, 0);
  legR.castShadow = true;
  group.add(legL, legR);

  let ring = null;
  if (isPlayer) {
    ring = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.84, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);
  }

  return { group, armL, armR, legL, legR, ring };
}

function buildBoothMesh(b) {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(b.w, 0.22, b.d),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  floor.position.y = 0.11;
  floor.receiveShadow = true;
  g.add(floor);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.3, 1.1, 0.8), counterMat);
  counter.position.set(0, 0.65, b.d * 0.34);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(b.w - 0.3, 2.7, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.8 })
  );
  backWall.position.set(0, 1.45, -b.d * 0.42);
  backWall.castShadow = true;
  g.add(backWall);

  const postGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.0, 8);
  [
    [-b.w * 0.46, -b.d * 0.42],
    [b.w * 0.46, -b.d * 0.42],
    [-b.w * 0.46, b.d * 0.42],
    [b.w * 0.46, b.d * 0.42],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.5, pz);
    post.castShadow = true;
    g.add(post);
  });

  const stripes = 6;
  const sw = (b.w + 0.4) / stripes;
  for (let i = 0; i < stripes; i++) {
    const roofTile = new THREE.Mesh(
      new THREE.BoxGeometry(sw + 0.02, 0.16, b.d + 0.7),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? b.stripeA : b.stripeB,
        roughness: 0.55,
      })
    );
    roofTile.position.set(-b.w * 0.5 - 0.2 + (i + 0.5) * sw, 3.15, 0.08);
    roofTile.rotation.x = 0.18;
    roofTile.castShadow = true;
    g.add(roofTile);
  }

  const signTex = makeSignTexture(`${b.icon} ${b.title}`);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(b.w * 0.82, 1.05),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signMesh.position.set(0, 3.72, b.d * 0.42);
  g.add(signMesh);

  if (b.id === 'ring-toss') {
    const bottleColors = [0xef4444, 0x22c55e, 0xfacc15, 0x38bdf8, 0xa855f7];
    const bGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.55, 10);
    for (let i = 0; i < 5; i++) {
      const bm = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color: bottleColors[i], roughness: 0.3 }));
      bm.position.set(-1.6 + i * 0.8, 1.5, b.d * 0.34);
      bm.castShadow = true;
      g.add(bm);
    }
  } else if (b.id === 'balloon-darts') {
    const bColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899, 0x22c55e, 0xf97316];
    const balGeo = new THREE.SphereGeometry(0.26, 12, 10);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        const bal = new THREE.Mesh(
          balGeo,
          new THREE.MeshStandardMaterial({ color: bColors[(r * 5 + c) % bColors.length], roughness: 0.25 })
        );
        bal.scale.set(1, 1.2, 0.8);
        bal.position.set(-1.8 + c * 0.9, 1.45 + r * 0.65, -b.d * 0.26);
        g.add(bal);
      }
    }
  } else if (b.id === 'prizes') {
    const plushColors = [0xfde047, 0xfbcfe8, 0x38bdf8, 0xfdba74];
    const pGeo = new THREE.SphereGeometry(0.32, 12, 10);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ color: plushColors[i], roughness: 0.6 }));
      p.position.set(-1.35 + i * 0.9, 1.52, b.d * 0.28);
      g.add(p);
    }
  } else if (b.id === 'cotton-candy') {
    [0xf472b6, 0x38bdf8, 0xfde047].forEach((col, i) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
      );
      puff.position.set(-0.9 + i * 0.9, 1.55, b.d * 0.32);
      g.add(puff);
    });
  } else if (b.id === 'meatballs') {
    const grill = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.22, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x9a3412, emissiveIntensity: 0.5 })
    );
    grill.position.set(0, 1.28, b.d * 0.34);
    g.add(grill);
  }

  return g;
}

function buildCarouselMesh(cx, cz) {
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });

  // Fixed outer base step
  const stepBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 3.7, 0.26, 24),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 })
  );
  stepBase.position.y = 0.13;
  stepBase.receiveShadow = true;
  group.add(stepBase);

  // Rotating turntable + canopy + horses
  const spinner = new THREE.Group();
  group.add(spinner);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })
  );
  deck.position.y = 0.35;
  deck.receiveShadow = true;
  spinner.add(deck);

  // Center ornate column
  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.4, 14), goldMat);
  centerPole.position.y = 2.05;
  centerPole.castShadow = true;
  spinner.add(centerPole);

  // Conical canopy roof
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.65, 16), redMat);
  canopy.position.y = 4.45;
  canopy.castShadow = true;
  spinner.add(canopy);

  const canopyRim = new THREE.Mesh(new THREE.TorusGeometry(3.48, 0.12, 8, 24), goldMat);
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.position.y = 3.65;
  spinner.add(canopyRim);

  const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), goldMat);
  topFinial.position.y = 5.4;
  spinner.add(topFinial);

  // Signboard facing left (-X) toward plaza
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.85),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🎠 ม้าหมุนหรรษา', '#701a75', '#fde047'), side: THREE.DoubleSide })
  );
  sign.position.set(-2.5, 4.15, 0);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

  // 6 Cute Carousel Horses on golden poles
  const horseColors = [0xffffff, 0xfbcfe8, 0x38bdf8, 0xfde047, 0x4ade80, 0xc084fc];
  const horses = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const rx = Math.cos(a) * 2.25;
    const rz = Math.sin(a) * 2.25;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.3, 8), goldMat);
    pole.position.set(rx, 2.0, rz);
    spinner.add(pole);

    const horse = new THREE.Group();
    horse.position.set(rx, 1.25, rz);
    // Face tangent direction around circle
    horse.rotation.y = -a;

    const hMat = new THREE.MeshStandardMaterial({ color: horseColors[i], roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.95), hMat);
    body.castShadow = true;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.45, 0.28), hMat);
    neck.position.set(0, 0.34, 0.34);
    neck.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), hMat);
    head.position.set(0, 0.56, 0.52);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.42), pinkMat);
    saddle.position.set(0, 0.24, 0);
    horse.add(body, neck, head, saddle);

    spinner.add(horse);
    horses.push({ group: horse, phase: i * 1.05 });
  }

  return { group, spinner, horses };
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
  const mountRef = useRef(null);
  const minimapRef = useRef(null);

  const [nearbyAttraction, setNearbyAttraction] = useState(null);
  const [ridingMode, setRidingMode] = useState(null); // null | 'ferris' | 'carousel'
  const [cameraMode, setCameraMode] = useState('third'); // 'third' | 'first'
  const [showQuickMap, setShowQuickMap] = useState(false);
  const [showWalkHint, setShowWalkHint] = useState(true);
  const [snackCooldowns, setSnackCooldowns] = useState({});
  const [floatingNotice, setFloatingNotice] = useState('');

  const joystickRef = useRef({
    active: false,
    pointerId: null,
    dx: 0,
    dy: 0,
  });
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0, active: false });

  const keysRef = useRef({});
  const nearbyRef = useRef(null);
  const ridingRef = useRef(null);
  const cameraModeRef = useRef('third');
  const snackCooldownRef = useRef(snackCooldowns);
  snackCooldownRef.current = snackCooldowns;

  const cameraYawRef = useRef(0);
  const cameraPitchRef = useRef(0);
  const worldStateRef = useRef({
    px: playerPosRef?.current?.x ?? 0,
    pz: playerPosRef?.current?.z ?? 7.5,
    angle: Math.PI,
    walkCycle: 0,
    stepTimer: 0,
  });

  const toggleCameraMode = useCallback(() => {
    sound.unlock();
    sound.playClick();
    const next = cameraModeRef.current === 'third' ? 'first' : 'third';
    cameraModeRef.current = next;
    setCameraMode(next);
    if (next === 'first') {
      cameraYawRef.current = worldStateRef.current.angle + Math.PI;
      cameraPitchRef.current = 0;
    }
  }, []);

  const showNotice = useCallback((msg) => {
    setFloatingNotice(msg);
    setTimeout(() => {
      setFloatingNotice((cur) => (cur === msg ? '' : cur));
    }, 1800);
  }, []);

  const exitRide = useCallback(() => {
    const mode = ridingRef.current;
    if (!mode) return;
    sound.unlock();
    sound.playClick();
    const ride = RIDES.find((r) => r.id === mode);
    if (ride) {
      worldStateRef.current.px = ride.triggerX;
      worldStateRef.current.pz = ride.triggerZ;
      if (playerPosRef) {
        playerPosRef.current = { x: ride.triggerX, z: ride.triggerZ };
      }
    }
    ridingRef.current = null;
    setRidingMode(null);
  }, [playerPosRef]);

  const handleAction = useCallback(
    (item) => {
      if (ridingRef.current) {
        exitRide();
        return;
      }
      if (!item) return;
      sound.unlock();

      if (item.type === 'game') {
        sound.playClick();
        onEnterGame(item.id);
      } else if (item.type === 'prizes') {
        sound.playClick();
        onOpenPrizes();
      } else if (item.type === 'ride') {
        sound.playPopupChime();
        ridingRef.current = item.id;
        setRidingMode(item.id);
        setShowWalkHint(false);
        showNotice(item.id === 'ferris' ? '🎡 ชมวิวบนชิงช้าสวรรค์เลย!' : '🎠 นั่งม้าหมุนแสนสนุก!');
      } else if (item.type === 'snack') {
        const now = Date.now();
        const readyAt = snackCooldownRef.current[item.id] || 0;
        if (now < readyAt) {
          sound.playClick();
          showNotice('เพิ่งกินไปเมื่อกี้เอง อิ่มแล้ว!');
          return;
        }
        sound.playPopupChime();
        setSnackCooldowns((prev) => ({ ...prev, [item.id]: now + 15000 }));
        onEarnBonusTickets(5);
        showNotice(item.rewardText);
      }
    },
    [onEnterGame, onOpenPrizes, onEarnBonusTickets, showNotice, exitRide]
  );

  const warpToAttraction = useCallback(
    (item) => {
      sound.unlock();
      sound.playClick();
      ridingRef.current = null;
      setRidingMode(null);
      worldStateRef.current.px = item.triggerX;
      worldStateRef.current.pz = item.triggerZ;
      worldStateRef.current.angle = Math.PI;
      cameraYawRef.current = 0;
      if (playerPosRef) {
        playerPosRef.current = { x: item.triggerX, z: item.triggerZ };
      }
      setShowQuickMap(false);
      setShowWalkHint(false);
    },
    [playerPosRef]
  );

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key === 'Enter') {
        if (ridingRef.current || nearbyRef.current) {
          e.preventDefault();
          handleAction(nearbyRef.current);
        }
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
  }, [handleAction]);

  // Three.js 3D World Setup & Render Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x230f42);
    scene.fog = new THREE.FogExp2(0x230f42, 0.015);

    const camera = new THREE.PerspectiveCamera(52, 1, 0.4, 130);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    // Lighting
    scene.add(new THREE.HemisphereLight(0xc084fc, 0x3b1d5e, 0.88));

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    dirLight.position.set(16, 28, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 85;
    const d = 28;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const warmCenterLight = new THREE.PointLight(0xfde047, 2.2, 24);
    warmCenterLight.position.set(0, 4.5, 0);
    scene.add(warmCenterLight);

    // Night Sky Stars
    const starPts = [];
    for (let i = 0; i < 180; i++) {
      starPts.push((Math.random() - 0.5) * 110, 18 + Math.random() * 28, (Math.random() - 0.5) * 110);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));

    // Ground & Paved Temple Plaza
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({ color: 0x1e1333, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(52, 0.08, 52),
      new THREE.MeshStandardMaterial({ color: 0x3d265c, roughness: 0.88 })
    );
    plaza.position.y = 0.02;
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Walkways
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x5b3c82, roughness: 0.82 });
    const northPath = new THREE.Mesh(new THREE.BoxGeometry(30, 0.1, 3.6), pathMat);
    northPath.position.set(0, 0.04, -6.5);
    northPath.receiveShadow = true;
    const southPath = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 3.6), pathMat);
    southPath.position.set(0, 0.04, 9.8);
    southPath.receiveShadow = true;
    const centerPath = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 44), pathMat);
    centerPath.position.set(0, 0.04, 5);
    centerPath.receiveShadow = true;
    const carouselPath = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 3.4), pathMat);
    carouselPath.position.set(5, 0.04, -0.5);
    carouselPath.receiveShadow = true;
    scene.add(northPath, southPath, centerPath, carouselPath);

    // Central Thai Pavilion
    const pav = new THREE.Group();
    const pavBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.9, 0.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    pavBase.position.y = 0.2;
    pavBase.receiveShadow = true;
    pav.add(pavBase);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
    [
      [-1.3, -1.3],
      [1.3, -1.3],
      [-1.3, 1.3],
      [1.3, 1.3],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), goldMat);
      col.position.set(px, 1.8, pz);
      col.castShadow = true;
      pav.add(col);
    });
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.4, 4), redMat);
    roof1.position.y = 3.9;
    roof1.rotation.y = Math.PI / 4;
    roof1.castShadow = true;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.1, 4), goldMat);
    roof2.position.y = 4.75;
    roof2.rotation.y = Math.PI / 4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 8), goldMat);
    spire.position.y = 5.6;
    pav.add(roof1, roof2, spire);
    scene.add(pav);

    // Booths & Trigger Rings
    const triggerRings = [];
    BOOTHS.forEach((b) => scene.add(buildBoothMesh(b)));
    ALL_ATTRACTIONS.forEach((item) => {
      const tr = new THREE.Mesh(
        new THREE.RingGeometry(1.25, 1.65, 32),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      tr.rotation.x = -Math.PI / 2;
      tr.position.set(item.triggerX, 0.11, item.triggerZ);
      scene.add(tr);
      triggerRings.push({ mesh: tr, item });
    });

    // Giant 3D Rotating Ferris Wheel (Rideable Cabin #0!)
    const fwGroup = new THREE.Group();
    fwGroup.position.set(0, 0, 16.5);
    const legGeo = new THREE.CylinderGeometry(0.18, 0.24, 9.6, 8);
    [
      [-2.4, -1.2, 0.24],
      [2.4, -1.2, -0.24],
      [-2.4, 1.2, 0.24],
      [2.4, 1.2, -0.24],
    ].forEach(([lx, lz, rz]) => {
      const leg = new THREE.Mesh(legGeo, goldMat);
      leg.position.set(lx * 0.55, 4.4, lz);
      leg.rotation.z = rz;
      leg.castShadow = true;
      fwGroup.add(leg);
    });

    const wheelSpinner = new THREE.Group();
    wheelSpinner.position.set(0, 8.6, 0);
    wheelSpinner.add(new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.16, 8, 36), goldMat));

    const cabinColors = [0xef4444, 0x38bdf8, 0x22c55e, 0xec4899, 0xf97316, 0xa855f7, 0xfacc15, 0x14b8a6];
    const cabins = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.2, 6), goldMat);
      spoke.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0);
      spoke.rotation.z = a - Math.PI / 2;
      wheelSpinner.add(spoke);

      const cab = new THREE.Group();
      cab.position.set(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0);
      const cabBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.95, 1.15),
        new THREE.MeshStandardMaterial({ color: cabinColors[i], roughness: 0.4 })
      );
      cab.add(cabBox);
      wheelSpinner.add(cab);
      cabins.push(cab);
    }
    fwGroup.add(wheelSpinner);
    scene.add(fwGroup);

    // 3D Rideable Carousel (ม้าหมุนหรรษา) at (12.5, 0, -0.5)
    const carouselObj = buildCarouselMesh(12.5, -0.5);
    scene.add(carouselObj.group);

    // Temple Entrance Archway
    const gate = new THREE.Group();
    gate.position.set(0, 0, 24.5);
    [-3.4, 3.4].forEach((gx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.2, 0.8), redMat);
      pillar.position.set(gx, 2.6, 0);
      pillar.castShadow = true;
      gate.add(pillar);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 1.1), goldMat);
    lintel.position.set(0, 5.3, 0);
    lintel.castShadow = true;
    gate.add(lintel);
    const gateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.1),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('⛩️ วัดหรรษา ⛩️', '#7c2d12', '#fef08a'), side: THREE.DoubleSide })
    );
    gateSign.position.set(0, 5.35, 0.58);
    gate.add(gateSign);
    scene.add(gate);

    // Trees & Streetlamps
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    [
      [-21, -20],
      [21, -20],
      [-21, 0],
      [21, 0],
      [-21, 18],
      [21, 18],
    ].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.6, 8), trunkMat);
      trunk.position.set(tx, 1.3, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 10), leafMat);
      crown.position.set(tx, 3.4, tz);
      crown.castShadow = true;
      scene.add(trunk, crown);
    });

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [
      [-6, -5],
      [6, -5],
      [-6, 7],
      [6, 7],
    ].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), goldMat);
      pole.position.set(lx, 1.8, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bulbMat);
      bulb.position.set(lx, 3.7, lz);
      scene.add(pole, bulb);
    });

    // Overhead 3D Bunting Flags
    const flagColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xec4899, 0xf97316];
    const flagGeo = new THREE.ConeGeometry(0.22, 0.45, 3);
    [
      [new THREE.Vector3(-11, 3.8, -8), new THREE.Vector3(0, 4.2, 0)],
      [new THREE.Vector3(11, 3.8, -8), new THREE.Vector3(0, 4.2, 0)],
      [new THREE.Vector3(-11, 3.8, -8), new THREE.Vector3(11, 3.8, -8)],
    ].forEach(([p1, p2], lineIdx) => {
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const pos = new THREE.Vector3().lerpVectors(p1, p2, t);
        pos.y -= Math.sin(t * Math.PI) * 0.55;
        const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: flagColors[(i + lineIdx) % flagColors.length] }));
        flag.position.copy(pos);
        flag.rotation.x = Math.PI;
        scene.add(flag);
      }
    });

    // 3D Player Character
    const playerRig = buildCharacterMesh(0xfacc15, 0x1e1b4b, true);
    scene.add(playerRig.group);

    // 3D Strolling NPCs
    const npcShirts = [0x38bdf8, 0xfb7185, 0x4ade80, 0xc084fc, 0xfb923c, 0x2dd4bf, 0xf472b6];
    const npcs = npcShirts.map((col, idx) => {
      const rig = buildCharacterMesh(col, idx % 2 === 0 ? 0x1e1b4b : 0x451a03, false);
      const startX = -10 + (idx % 4) * 5.2;
      const startZ = -4 + Math.floor(idx / 4) * 10;
      rig.group.position.set(startX, 0, startZ);
      scene.add(rig.group);

      const chat = makeChatSprite(NPC_CHAT[idx % NPC_CHAT.length]);
      chat.position.set(0, 2.55, 0);
      chat.visible = idx % 2 === 0;
      rig.group.add(chat);

      return {
        rig,
        chat,
        x: startX,
        z: startZ,
        tx: (Math.random() - 0.5) * 18,
        tz: -5 + Math.random() * 17,
        speed: 2.1 + (idx % 3) * 0.4,
        walkCycle: idx,
        chatTimer: 2 + idx,
      };
    });

    // Touch-drag on 3D viewport to orbit camera yaw (and pitch in First-Person)
    const orbitDrag = { active: false, pointerId: null, lastX: 0, lastY: 0 };
    const onCanvasDown = (e) => {
      sound.unlock();
      orbitDrag.active = true;
      orbitDrag.pointerId = e.pointerId;
      orbitDrag.lastX = e.clientX;
      orbitDrag.lastY = e.clientY;
    };
    const onCanvasMove = (e) => {
      if (!orbitDrag.active || orbitDrag.pointerId !== e.pointerId) return;
      const dx = e.clientX - orbitDrag.lastX;
      const dy = e.clientY - orbitDrag.lastY;
      orbitDrag.lastX = e.clientX;
      orbitDrag.lastY = e.clientY;
      cameraYawRef.current -= dx * 0.0055;
      if (cameraModeRef.current === 'first') {
        cameraPitchRef.current = Math.max(-0.45, Math.min(0.55, cameraPitchRef.current - dy * 0.0045));
      }
    };
    const onCanvasUp = (e) => {
      if (orbitDrag.pointerId === e.pointerId) {
        orbitDrag.active = false;
        orbitDrag.pointerId = null;
      }
    };
    renderer.domElement.addEventListener('pointerdown', onCanvasDown);
    renderer.domElement.addEventListener('pointermove', onCanvasMove);
    renderer.domElement.addEventListener('pointerup', onCanvasUp);
    renderer.domElement.addEventListener('pointercancel', onCanvasUp);

    function resolveCollisions(px, pz) {
      let x = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, px));
      let z = Math.max(-WORLD_HALF + 4, Math.min(WORLD_HALF - 2, pz));
      for (const c of COLLIDERS) {
        const dx = x - c.x;
        const dz = z - c.z;
        const minD = c.r + PLAYER_RADIUS;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const dist = Math.sqrt(dSq) || 0.001;
          const push = minD - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        }
      }
      return { x, z };
    }

    function drawMinimap() {
      const mm = minimapRef.current;
      if (!mm) return;
      const mctx = mm.getContext('2d');
      const size = mm.width;
      const scale = size / (WORLD_HALF * 2);
      const toMap = (wx, wz) => ({
        x: (wx + WORLD_HALF) * scale,
        y: (wz + WORLD_HALF) * scale,
      });

      mctx.clearRect(0, 0, size, size);
      mctx.fillStyle = 'rgba(30, 11, 54, 0.9)';
      mctx.fillRect(0, 0, size, size);

      mctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
      const np = toMap(-15, -8.3);
      mctx.fillRect(np.x, np.y, 30 * scale, 3.6 * scale);
      const cp = toMap(-2.1, -17);
      mctx.fillRect(cp.x, cp.y, 4.2 * scale, 44 * scale);

      ALL_ATTRACTIONS.forEach((item) => {
        const p = toMap(item.x, item.z);
        mctx.fillStyle = item.color;
        mctx.beginPath();
        mctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#fff';
        mctx.lineWidth = 1.2;
        mctx.stroke();
      });

      const pp = toMap(worldStateRef.current.px, worldStateRef.current.pz);
      mctx.save();
      mctx.translate(pp.x, pp.y);
      mctx.rotate(-worldStateRef.current.angle + Math.PI);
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

    let rafId = 0;
    let lastTs = performance.now();
    const camPos = new THREE.Vector3(0, 9.5, 19);
    const camTarget = new THREE.Vector3(0, 1.4, 7.5);
    const tempWorldPos = new THREE.Vector3();

    const animate = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const tSec = ts * 0.001;

      // Spin 3D Ferris wheel & keep cabins upright
      wheelSpinner.rotation.z = tSec * 0.35;
      cabins.forEach((c) => {
        c.rotation.z = -wheelSpinner.rotation.z;
      });

      // Spin 3D Carousel & bob horses up and down
      carouselObj.spinner.rotation.y = tSec * 0.75;
      carouselObj.horses.forEach((h) => {
        h.group.position.y = 1.28 + Math.sin(tSec * 3.4 + h.phase) * 0.32;
      });

      // Pulse trigger rings
      triggerRings.forEach(({ mesh, item }) => {
        const isNear = nearbyRef.current?.id === item.id;
        const s = isNear ? 1.15 + Math.sin(tSec * 6) * 0.08 : 0.95 + Math.sin(tSec * 3.5) * 0.06;
        mesh.scale.set(s, s, 1);
        mesh.material.color.setHex(isNear ? 0x4ade80 : 0xfde047);
      });

      const ws = worldStateRef.current;
      const riding = ridingRef.current;
      const isFirst = cameraModeRef.current === 'first';
      playerRig.group.visible = !isFirst;

      if (riding === 'ferris') {
        // Seat player inside Cabin #0 of the Ferris wheel!
        cabins[0].getWorldPosition(tempWorldPos);
        ws.px = tempWorldPos.x;
        ws.pz = tempWorldPos.z;
        playerRig.group.position.set(tempWorldPos.x, tempWorldPos.y - 0.55, tempWorldPos.z);
        playerRig.group.rotation.y = Math.PI;
        if (playerRig.ring) playerRig.ring.visible = false;
        playerRig.legL.rotation.x = -1.1;
        playerRig.legR.rotation.x = -1.1;
        playerRig.armL.rotation.x = -0.4;
        playerRig.armR.rotation.x = -0.4;

        const yaw = cameraYawRef.current;
        const pitch = cameraPitchRef.current;
        if (isFirst) {
          camPos.set(tempWorldPos.x, tempWorldPos.y + 0.35, tempWorldPos.z);
          camTarget.set(
            tempWorldPos.x - Math.sin(yaw) * Math.cos(pitch) * 8,
            tempWorldPos.y + 0.35 + Math.sin(pitch) * 8,
            tempWorldPos.z - Math.cos(yaw) * Math.cos(pitch) * 8
          );
        } else {
          const desiredCam = new THREE.Vector3(
            tempWorldPos.x + Math.sin(yaw) * 6.5,
            tempWorldPos.y + 1.8,
            tempWorldPos.z - Math.cos(yaw) * 6.5
          );
          const desiredTarget = new THREE.Vector3(tempWorldPos.x, tempWorldPos.y + 0.5, tempWorldPos.z - 4);
          camPos.lerp(desiredCam, 0.14);
          camTarget.lerp(desiredTarget, 0.14);
        }
      } else if (riding === 'carousel') {
        // Seat player on Horse #0 of the Carousel!
        const horse0 = carouselObj.horses[0].group;
        horse0.getWorldPosition(tempWorldPos);
        ws.px = tempWorldPos.x;
        ws.pz = tempWorldPos.z;
        playerRig.group.position.set(tempWorldPos.x, tempWorldPos.y - 0.18, tempWorldPos.z);
        playerRig.group.rotation.y = carouselObj.spinner.rotation.y;
        if (playerRig.ring) playerRig.ring.visible = false;
        playerRig.legL.rotation.x = -0.7;
        playerRig.legR.rotation.x = -0.7;
        playerRig.armL.rotation.x = -0.8;
        playerRig.armR.rotation.x = -0.8;

        const yaw = cameraYawRef.current;
        const pitch = cameraPitchRef.current;
        if (isFirst) {
          const lookYaw = yaw + carouselObj.spinner.rotation.y;
          camPos.set(tempWorldPos.x, tempWorldPos.y + 1.25, tempWorldPos.z);
          camTarget.set(
            tempWorldPos.x - Math.sin(lookYaw) * Math.cos(pitch) * 8,
            tempWorldPos.y + 1.25 + Math.sin(pitch) * 8,
            tempWorldPos.z - Math.cos(lookYaw) * Math.cos(pitch) * 8
          );
        } else {
          const desiredCam = new THREE.Vector3(
            12.5 + Math.sin(yaw) * 9.0,
            4.8,
            -0.5 + Math.cos(yaw) * 9.0
          );
          const desiredTarget = new THREE.Vector3(tempWorldPos.x, tempWorldPos.y + 0.7, tempWorldPos.z);
          camPos.lerp(desiredCam, 0.12);
          camTarget.lerp(desiredTarget, 0.14);
        }
      } else {
        // Normal GTA Walking Mode
        if (playerRig.ring) playerRig.ring.visible = !isFirst;
        let ix = joystickRef.current.dx;
        let iy = joystickRef.current.dy;
        const keys = keysRef.current;
        if (keys['arrowleft'] || keys['a']) ix -= 1;
        if (keys['arrowright'] || keys['d']) ix += 1;
        if (keys['arrowup'] || keys['w']) iy -= 1;
        if (keys['arrowdown'] || keys['s']) iy += 1;

        let isWalkingNow = false;
        const mag = Math.hypot(ix, iy);
        if (mag > 0.08) {
          isWalkingNow = true;
          const clamped = Math.min(1, mag);
          const nx = ix / mag;
          const ny = iy / mag;
          const yaw = cameraYawRef.current;
          const worldDx = nx * Math.cos(yaw) + ny * Math.sin(yaw);
          const worldDz = -nx * Math.sin(yaw) + ny * Math.cos(yaw);

          const next = resolveCollisions(
            ws.px + worldDx * PLAYER_SPEED * clamped * dt,
            ws.pz + worldDz * PLAYER_SPEED * clamped * dt
          );
          ws.px = next.x;
          ws.pz = next.z;
          ws.angle = Math.atan2(worldDx, worldDz);
          ws.walkCycle += dt * 11 * clamped;
          ws.stepTimer += dt * clamped;
          if (ws.stepTimer >= 0.34) {
            ws.stepTimer = 0;
            sound.playFootstep();
          }
          if (playerPosRef) {
            playerPosRef.current = { x: ws.px, z: ws.pz };
          }
          setShowWalkHint(false);

          const swing = Math.sin(ws.walkCycle) * 0.65;
          playerRig.legL.rotation.x = swing;
          playerRig.legR.rotation.x = -swing;
          playerRig.armL.rotation.x = -swing * 0.7;
          playerRig.armR.rotation.x = swing * 0.7;
        } else {
          playerRig.legL.rotation.x *= 0.8;
          playerRig.legR.rotation.x *= 0.8;
          playerRig.armL.rotation.x *= 0.8;
          playerRig.armR.rotation.x *= 0.8;
        }

        playerRig.group.position.set(ws.px, 0, ws.pz);
        playerRig.group.rotation.y = ws.angle;

        const yaw = cameraYawRef.current;
        const pitch = cameraPitchRef.current;
        if (isFirst) {
          const bob = isWalkingNow ? Math.sin(ws.walkCycle * 2) * 0.045 : 0;
          const eyeY = 1.78 + bob;
          camPos.set(ws.px, eyeY, ws.pz);
          camTarget.set(
            ws.px - Math.sin(yaw) * Math.cos(pitch) * 8,
            eyeY + Math.sin(pitch) * 8,
            ws.pz - Math.cos(yaw) * Math.cos(pitch) * 8
          );
        } else {
          const desiredCam = new THREE.Vector3(
            ws.px + Math.sin(yaw) * 10.5,
            8.2,
            ws.pz + Math.cos(yaw) * 10.5
          );
          const desiredTarget = new THREE.Vector3(ws.px, 1.5, ws.pz);
          camPos.lerp(desiredCam, 0.12);
          camTarget.lerp(desiredTarget, 0.16);
        }
      }

      // Nearby attraction check
      let found = null;
      if (!riding) {
        for (const item of ALL_ATTRACTIONS) {
          if (Math.hypot(ws.px - item.triggerX, ws.pz - item.triggerZ) <= item.triggerR) {
            found = item;
            break;
          }
        }
      }
      if ((found?.id || null) !== (nearbyRef.current?.id || null)) {
        nearbyRef.current = found;
        setNearbyAttraction(found);
      }

      // Update 3D NPCs
      npcs.forEach((npc) => {
        const dx = npc.tx - npc.x;
        const dz = npc.tz - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.8) {
          npc.tx = (Math.random() - 0.5) * 18;
          npc.tz = -5 + Math.random() * 17;
        } else {
          npc.x += (dx / dist) * npc.speed * dt;
          npc.z += (dz / dist) * npc.speed * dt;
          npc.rig.group.position.set(npc.x, 0, npc.z);
          npc.rig.group.rotation.y = Math.atan2(dx, dz);
          npc.walkCycle += dt * 7;
          const sw = Math.sin(npc.walkCycle) * 0.55;
          npc.rig.legL.rotation.x = sw;
          npc.rig.legR.rotation.x = -sw;
          npc.rig.armL.rotation.x = -sw * 0.6;
          npc.rig.armR.rotation.x = sw * 0.6;
        }
        npc.chatTimer -= dt;
        if (npc.chatTimer <= 0) {
          npc.chat.visible = !npc.chat.visible;
          npc.chatTimer = npc.chat.visible ? 3.2 : 3.5 + Math.random() * 4;
        }
      });

      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      renderer.render(scene, camera);
      drawMinimap();
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onCanvasDown);
      renderer.domElement.removeEventListener('pointermove', onCanvasMove);
      renderer.domElement.removeEventListener('pointerup', onCanvasUp);
      renderer.domElement.removeEventListener('pointercancel', onCanvasUp);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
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
    joystickRef.current = { active: false, pointerId: null, dx: 0, dy: 0 };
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

  const activeRideInfo = ridingMode ? RIDES.find((r) => r.id === ridingMode) : null;

  return html`
    <div className="relative z-10 flex-1 flex flex-col min-h-0">
      <${TopBar}
        showBack=${false}
        isMuted=${isMuted}
        onToggleSound=${onToggleSound}
        centerContent=${topHud}
      />

      <!-- 3D WebGL GTA World Viewport -->
      <div className="relative flex-1 min-h-0">
        <div ref=${mountRef} className="w-full h-full touch-none" />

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
            🗺️ แผนที่ 3D
          </div>
        </button>

        <!-- Title Badge & Camera Mode Toggle (Top Right) -->
        <div className="absolute top-2 right-3 flex flex-col items-end gap-1.5">
          <div className="pointer-events-none bg-purple-950/80 border-2 border-amber-300/70 rounded-2xl px-3 py-1 text-right shadow-lg">
            <div className="font-display text-sm font-extrabold text-amber-300 leading-tight">งานวัดหรรษา 3D</div>
            <div className="text-[10px] font-bold text-pink-200">ปัดจอหมุนมุมกล้องได้!</div>
          </div>

          <button
            type="button"
            onClick=${toggleCameraMode}
            className=${`btn-chunky px-3 py-1.5 rounded-2xl border-2 border-b-4 text-xs font-extrabold shadow-lg ${
              cameraMode === 'first'
                ? 'bg-sky-400 border-white border-b-sky-600 text-slate-950'
                : 'bg-purple-900/90 border-amber-300 border-b-purple-950 text-amber-200'
            }`}
          >
            ${cameraMode === 'first' ? '🎥 มุมมอง 3D (GTA)' : '👁️ มุมมองตาเรา'}
          </button>
        </div>

        ${floatingNotice &&
        html`
          <div className="pointer-events-none absolute top-28 inset-x-4 flex justify-center">
            <div className="bg-amber-400 border-2 border-white text-purple-950 px-4 py-1.5 rounded-full text-sm font-extrabold shadow-xl animate-pop-in">
              ${floatingNotice}
            </div>
          </div>
        `}

        ${showWalkHint &&
        !floatingNotice &&
        !ridingMode &&
        html`
          <div className="pointer-events-none absolute top-28 inset-x-4 flex justify-center">
            <div className="bg-purple-950/85 border-2 border-amber-300 text-amber-200 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-lg text-center animate-bounce">
              🕹️ เลื่อนจอยซ้ายเพื่อเดิน • ปัดจอหมุนกล้อง!
            </div>
          </div>
        `}

        <!-- Virtual Analog Joystick (Hidden while riding) -->
        ${!ridingMode &&
        html`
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
        `}

        <!-- Context Action Button (Bottom Right) -->
        <div className="absolute bottom-6 right-4 flex flex-col items-end gap-2">
          ${activeRideInfo
            ? html`
                <button
                  type="button"
                  onClick=${exitRide}
                  className="btn-chunky px-5 py-4 rounded-3xl bg-gradient-to-b from-rose-400 to-red-500 border-4 border-white border-b-[7px] border-b-rose-800 text-white font-display text-lg font-extrabold shadow-2xl"
                >
                  ${activeRideInfo.exitLabel}
                </button>
              `
            : nearbyAttraction
            ? html`
                <button
                  type="button"
                  onClick=${() => handleAction(nearbyAttraction)}
                  className="btn-chunky px-5 py-4 rounded-3xl bg-gradient-to-b from-emerald-400 to-green-500 border-4 border-white border-b-[7px] border-b-emerald-700 text-white font-display text-lg font-extrabold shadow-2xl animate-bounce"
                >
                  ${nearbyAttraction.actionLabel}
                </button>
              `
            : html`
                <div className="pointer-events-none px-4 py-3 rounded-3xl bg-purple-950/70 border-2 border-purple-400/50 text-purple-200 text-xs font-bold text-center shadow">
                  เดินเข้าวงแสงสีทอง<br />เพื่อเล่นซุ้มหรือขึ้นเครื่องเล่น!
                </div>
              `}
        </div>

        <!-- Quick Map / Fast Travel Overlay -->
        ${showQuickMap &&
        html`
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-purple-950/80 backdrop-blur-sm">
            <div className="w-full max-w-[350px] rounded-[2rem] bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-4 animate-pop-in max-h-[82dvh] overflow-y-auto">
              <h3 className="font-display text-xl font-extrabold text-purple-950 text-center">
                🗺️ แผนที่งานวัด 3D
              </h3>
              <p className="text-xs font-bold text-amber-800 text-center mt-0.5 mb-2.5">
                แตะซุ้มหรือเครื่องเล่นที่อยากไปได้เลย!
              </p>
              <div className="flex flex-col gap-1.5">
                ${ALL_ATTRACTIONS.map(
                  (item) => html`
                    <button
                      key=${item.id}
                      type="button"
                      onClick=${() => warpToAttraction(item)}
                      className="btn-chunky w-full px-3.5 py-2 rounded-2xl bg-white border-2 border-amber-300 border-b-4 border-b-amber-500 flex items-center justify-between text-left shadow-sm"
                    >
                      <span className="font-display font-extrabold text-purple-950 text-sm">
                        ${item.icon} ${item.title}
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
