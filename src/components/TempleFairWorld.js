import { useEffect, useRef, useState, useCallback } from 'react';
import { html } from 'htm/react';
import * as THREE from 'three';
import { TopBar } from './TopBar.js';
import { sound } from '../utils/audio.js';
import {
  createCobblestoneTextures,
  createAyutthayaBrickTextures,
  createWoodTextures,
  createRoofTileTexture,
  createGlowSpriteTexture,
  createNightSkyTexture,
} from '../utils/textures3d.js';

const WORLD_HALF = 32;
const PLAYER_WALK_SPEED = 6.8;
const PLAYER_RUN_SPEED = 11.2;
const PLAYER_RADIUS = 0.65;

const BOOTHS = [
  {
    id: 'ring-toss',
    type: 'game',
    title: 'โยนห่วงเข้าขวด',
    actionLabel: '⭕ เล่นโยนห่วง!',
    x: -11,
    z: -11,
    w: 6.4,
    d: 3.8,
    rotY: 0.2,
    triggerX: -10.2,
    triggerZ: -7.4,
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
    z: -11,
    w: 6.4,
    d: 3.8,
    rotY: -0.2,
    triggerX: 10.2,
    triggerZ: -7.4,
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
    z: -15.5,
    w: 6.2,
    d: 3.4,
    rotY: 0,
    triggerX: 0,
    triggerZ: -12.2,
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
    rewardText: 'สายไหมหวานอร่อย! +5 🎟️',
    x: -11.5,
    z: 9.5,
    w: 5.0,
    d: 3.2,
    rotY: 0.38,
    triggerX: -9.0,
    triggerZ: 10.6,
    triggerR: 2.5,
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
    rewardText: 'ลูกชิ้นหอมอร่อยมาก! +5 🎟️',
    x: 11.5,
    z: 9.5,
    w: 5.0,
    d: 3.2,
    rotY: -0.38,
    triggerX: 9.0,
    triggerZ: 10.6,
    triggerR: 2.5,
    color: '#f59e0b',
    stripeA: 0xd97706,
    stripeB: 0xfef3c7,
    icon: '🍢',
  },
  {
    id: 'shaved-ice',
    type: 'snack',
    title: 'ร้านน้ำแข็งไสโบราณ',
    actionLabel: '🍧 กินน้ำแข็งไส!',
    rewardText: 'เย็นชื่นใจสุดๆ! +5 🎟️',
    x: -20.5,
    z: -6.5,
    w: 4.8,
    d: 3.2,
    rotY: 1.2,
    triggerX: -17.2,
    triggerZ: -5.4,
    triggerR: 2.5,
    color: '#38bdf8',
    stripeA: 0x0ea5e9,
    stripeB: 0xfef08a,
    icon: '🍧',
  },
  {
    id: 'khanom-krok',
    type: 'snack',
    title: 'ร้านขนมครก & ข้าวหลาม',
    actionLabel: '🥥 ชิมขนมครก!',
    rewardText: 'หอมกะทิอุ่นๆ! +5 🎟️',
    x: -20.5,
    z: 7.0,
    w: 4.8,
    d: 3.2,
    rotY: 1.4,
    triggerX: -17.2,
    triggerZ: 7.4,
    triggerR: 2.5,
    color: '#22c55e',
    stripeA: 0x16a34a,
    stripeB: 0xfef3c7,
    icon: '🥥',
  },
  {
    id: 'herbal-drink',
    type: 'snack',
    title: 'ร้านน้ำจรวด & เก๊กฮวย',
    actionLabel: '🥤 ดื่มน้ำเก๊กฮวย!',
    rewardText: 'ซ่าสดชื่นมาก! +5 🎟️',
    x: 20.5,
    z: -6.5,
    w: 4.8,
    d: 3.2,
    rotY: -1.2,
    triggerX: 17.2,
    triggerZ: -5.4,
    triggerR: 2.5,
    color: '#eab308',
    stripeA: 0xca8a04,
    stripeB: 0xffffff,
    icon: '🥤',
  },
  {
    id: 'lantern-shop',
    type: 'snack',
    title: 'ร้านโคมไฟ & หน้ากากไทย',
    actionLabel: '🏮 ชมร้านโคมไฟ!',
    rewardText: 'โคมไฟสวยงาม! +5 🎟️',
    x: 20.5,
    z: 7.0,
    w: 4.8,
    d: 3.2,
    rotY: -1.4,
    triggerX: 17.2,
    triggerZ: 7.4,
    triggerR: 2.5,
    color: '#fb7185',
    stripeA: 0xe11d48,
    stripeB: 0xfde047,
    icon: '🏮',
  },
  {
    id: 'dunk-tank',
    type: 'game',
    title: 'สาวน้อยตกน้ำ',
    actionLabel: '💦 เล่นสาวน้อยตกน้ำ!',
    x: -5.8,
    z: 4.8,
    w: 4.8,
    d: 3.2,
    rotY: 0,
    triggerX: -5.8,
    triggerZ: 8.0,
    triggerR: 2.4,
    color: '#38bdf8',
    stripeA: 0x0284c7,
    stripeB: 0xfef08a,
    icon: '💦',
  },
  {
    id: 'egg-lottery',
    type: 'game',
    title: 'จับสลากไข่หรรษา',
    actionLabel: '🥚 เล่นจับสลากไข่!',
    x: 5.8,
    z: 4.8,
    w: 4.8,
    d: 3.2,
    rotY: 0,
    triggerX: 5.8,
    triggerZ: 8.0,
    triggerR: 2.4,
    color: '#a855f7',
    stripeA: 0x9333ea,
    stripeB: 0xfde047,
    icon: '🥚',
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
    z: 17.5,
    triggerX: 0,
    triggerZ: 12.8,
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
  {
    id: 'stage',
    type: 'ride',
    title: 'เวทีเพลงเต้ยโขง',
    actionLabel: '🎤 ร้องเพลงเต้ยโขง!',
    exitLabel: '🚪 ลงจากเวที',
    x: -12.0,
    z: -0.5,
    triggerX: -7.6,
    triggerZ: -0.5,
    triggerR: 2.8,
    color: '#ec4899',
    icon: '🎤',
  },
];

const ALL_ATTRACTIONS = [...BOOTHS, ...RIDES];

const COLLIDERS = [
  ...BOOTHS.map((b) => ({ x: b.x, z: b.z, r: Math.max(b.w, b.d) * 0.5 })),
  { x: 0, z: 0, r: 2.4 }, // Central pavilion
  { x: 0, z: 17.5, r: 3.4 }, // Ferris wheel
  { x: 12.5, z: -0.5, r: 3.7 }, // Carousel
  { x: -12.0, z: -0.5, r: 3.6 }, // Music Stage
];

const NPC_CHAT = [
  'งานวัดกรุงศรีฯ สนุกจัง!',
  'ไปโยนห่วงกันเถอะออเจ้า!',
  'วงดนตรีเล่นเพราะมาก!',
  'ชิงช้าสวรรค์สูงลิบเลย!',
  'ม้าหมุนงดงามยิ่งนัก!',
  'ขนมครกหอมกรุ่นเลย!',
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
  ctx.font = '800 38px Kanit, Mali, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChatSprite(text) {
  const c = document.createElement('canvas');
  c.width = 340;
  c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 320, 56, 22);
  ctx.fill();
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#3b0764';
  ctx.font = '700 24px Mali, Kanit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 170, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 0.78, 1);
  return sprite;
}

/**
 * Builds a 3D character wearing Ayutthaya-era traditional Thai attire:
 * Chong Kraben (lower wrap), Sabai sash or traditional cotton shirt, and Thai hairstyle.
 */
function buildAyutthayaCharacter({
  shirtHex,
  chongHex,
  sabaiHex = null,
  isFemale = false,
  isPlayer = false,
}) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c391, roughness: 0.7 });

  // Torso (Smooth rounded capsule/cylinder instead of sharp box)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.27, 0.34, 6, 12),
    new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.6 })
  );
  torso.scale.set(1.12, 1, 0.72);
  torso.position.y = 1.08;
  torso.castShadow = true;
  group.add(torso);

  // Diagonal Sabai silk sash OR Pha Khao Ma waist belt
  if (sabaiHex !== null) {
    const sabai = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: sabaiHex, roughness: 0.35, metalness: 0.2 })
    );
    sabai.scale.set(1.05, 1, 0.75);
    sabai.position.set(0, 1.14, 0);
    sabai.rotation.z = 0.55;
    group.add(sabai);
  } else {
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.15, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
    );
    belt.scale.set(1.05, 1, 0.75);
    belt.position.y = 0.78;
    group.add(belt);
  }

  // Chong Kraben (โจงกระเบน) puffed waist/hip wrap
  const chong = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.28, 0.44, 14),
    new THREE.MeshStandardMaterial({ color: chongHex, roughness: 0.68 })
  );
  chong.position.y = 0.62;
  chong.castShadow = true;
  group.add(chong);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 14), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  group.add(head);

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.11, 1.74, 0.29);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.11, 1.74, 0.29);
  group.add(eyeL, eyeR);

  // Hair: Traditional Ayutthaya hairstyle (topknot bun or Mahadthai crop) or Player Golden Headband/Cap
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1423, roughness: 0.8 });
  if (isPlayer) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hair.position.y = 1.76;
    hair.rotation.x = -0.15;
    group.add(hair);

    // Cute golden Thai festival headband
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.335, 0.045, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.82;
    group.add(band);
  } else if (isFemale) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hair.position.y = 1.75;
    hair.rotation.x = -0.18;
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), hairMat);
    bun.position.set(0, 1.98, -0.16);
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 })
    );
    pin.position.set(0.08, 2.02, -0.16);
    group.add(hair, bun, pin);
  } else {
    // Classic Ayutthaya Mahadthai cropped hair on top
    const crop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.38), hairMat);
    crop.position.set(0, 2.02, 0);
    group.add(crop);
  }

  // Smooth Capsule Arms & Legs
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.36, 4, 8);
  const armL = new THREE.Mesh(armGeo, skinMat);
  armL.position.set(-0.42, 1.04, 0);
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, skinMat);
  armR.position.set(0.42, 1.04, 0);
  armR.castShadow = true;
  group.add(armL, armR);

  const legGeo = new THREE.CapsuleGeometry(0.095, 0.32, 4, 8);
  const legL = new THREE.Mesh(legGeo, skinMat);
  legL.position.set(-0.16, 0.26, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, skinMat);
  legR.position.set(0.16, 0.26, 0);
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
        opacity: 0.85,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);
  }

  return { group, armL, armR, legL, legR, ring };
}

function buildBoothMesh(b, woodTex) {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const counterMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xd97706, roughness: 0.65 });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(b.w, 0.22, b.d),
    new THREE.MeshStandardMaterial({ map: woodTex, color: 0x78350f, roughness: 0.85 })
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

  // Ayutthaya vendor behind counter
  const vendor = buildAyutthayaCharacter({
    shirtHex: b.stripeA,
    chongHex: 0x4c1d95,
    sabaiHex: b.stripeB,
    isFemale: true,
    isPlayer: false,
  });
  vendor.group.position.set(0, 0.2, -0.25);
  vendor.group.scale.setScalar(0.9);
  g.add(vendor.group);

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
    new THREE.PlaneGeometry(b.w * 0.84, 1.0),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signMesh.position.set(0, 3.72, b.d * 0.42);
  g.add(signMesh);

  // Market & Game Props on Counter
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
    [0xfde047, 0xfbcfe8, 0x38bdf8, 0xfdba74].forEach((col, i) => {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      p.position.set(-1.35 + i * 0.9, 1.52, b.d * 0.28);
      g.add(p);
    });
  } else if (b.id === 'cotton-candy' || b.id === 'shaved-ice') {
    [0xf472b6, 0x38bdf8, 0xfde047, 0x4ade80].forEach((col, i) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })
      );
      puff.position.set(-1.2 + i * 0.8, 1.48, b.d * 0.32);
      g.add(puff);
    });
  } else if (b.id === 'meatballs' || b.id === 'khanom-krok') {
    const pan = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.2, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x9a3412, emissiveIntensity: 0.55 })
    );
    pan.position.set(0, 1.28, b.d * 0.34);
    g.add(pan);
  } else if (b.id === 'herbal-drink') {
    [0xfacc15, 0xef4444, 0x22c55e, 0x38bdf8].forEach((col, i) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.2 })
      );
      jar.position.set(-1.2 + i * 0.8, 1.48, b.d * 0.32);
      g.add(jar);
    });
  } else if (b.id === 'lantern-shop') {
    [0xfb7185, 0xfacc15, 0x38bdf8, 0x4ade80].forEach((col, i) => {
      const lan = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshBasicMaterial({ color: col })
      );
      lan.position.set(-1.2 + i * 0.8, 2.55, b.d * 0.36);
      g.add(lan);
    });
  } else if (b.id === 'dunk-tank') {
    // Mini 3D water tank + red target on booth counter
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.0, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, roughness: 0.2 })
    );
    tank.position.set(-0.4, 1.7, b.d * 0.28);
    const tgt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    tgt.rotation.x = Math.PI / 2;
    tgt.position.set(1.0, 1.85, b.d * 0.36);
    g.add(tank, tgt);
  } else if (b.id === 'egg-lottery') {
    // Mini 3D colorful surprise eggs on counter
    [0xef4444, 0x38bdf8, 0xfacc15, 0xec4899, 0x22c55e].forEach((col, i) => {
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
      );
      egg.scale.set(1, 1.25, 1);
      egg.position.set(-1.2 + i * 0.6, 1.45, b.d * 0.34);
      g.add(egg);
    });
  }

  return g;
}

function buildCarouselMesh(cx, cz) {
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });

  const stepBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 3.7, 0.26, 24),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 })
  );
  stepBase.position.y = 0.13;
  stepBase.receiveShadow = true;
  group.add(stepBase);

  const spinner = new THREE.Group();
  group.add(spinner);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })
  );
  deck.position.y = 0.35;
  deck.receiveShadow = true;
  spinner.add(deck);

  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.4, 14), goldMat);
  centerPole.position.y = 2.05;
  centerPole.castShadow = true;
  spinner.add(centerPole);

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

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.85),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🎠 ม้าหมุนหรรษา', '#701a75', '#fde047'), side: THREE.DoubleSide })
  );
  sign.position.set(-2.5, 4.15, 0);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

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

function buildMusicStageMesh(sx, sz) {
  const group = new THREE.Group();
  group.position.set(sx, 0, sz);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
  const stageMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.7 });

  // Raised Stage Platform (facing +X toward central plaza)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 6.8), stageMat);
  deck.position.y = 0.425;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Front steps
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.4, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  );
  step.position.set(2.7, 0.2, 0);
  step.receiveShadow = true;
  group.add(step);

  // Backdrop Wall & Truss Pillars
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 3.8, 6.6),
    new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.7 })
  );
  back.position.set(-2.1, 2.7, 0);
  back.castShadow = true;
  group.add(back);

  // Glowing Stage Signboard
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.1),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🎤 เวทีดนตรีงานวัด 🎶', '#831843', '#22d3ee'), side: THREE.DoubleSide })
  );
  sign.position.set(-1.92, 4.15, 0);
  sign.rotation.y = Math.PI / 2;
  group.add(sign);

  // Overhead Lighting Truss Bar
  const truss = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 6.8), goldMat);
  truss.position.set(1.8, 4.4, 0);
  group.add(truss);

  [-3.2, 3.2].forEach((tz) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.5, 8), goldMat);
    pillar.position.set(1.8, 2.25, tz);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Pulsing Speaker Stacks
  const speakers = [];
  [-2.6, 2.6].forEach((spz) => {
    const spk = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.4, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    spk.position.set(1.2, 1.55, spz);
    spk.castShadow = true;
    const cone = new THREE.Mesh(
      new THREE.CircleGeometry(0.35, 16),
      new THREE.MeshBasicMaterial({ color: 0xec4899 })
    );
    cone.rotation.y = Math.PI / 2;
    cone.position.set(1.69, 1.6, spz);
    group.add(spk, cone);
    speakers.push(spk);
  });

  // 2 Ayutthaya Musicians on Stage (Drum & Ranat/Keyboard)
  const band1 = buildAyutthayaCharacter({
    shirtHex: 0xec4899,
    chongHex: 0x1e3a8a,
    sabaiHex: 0xfacc15,
    isFemale: true,
  });
  band1.group.position.set(-0.9, 0.85, -1.3);
  band1.group.rotation.y = Math.PI / 2;
  group.add(band1.group);

  const band2 = buildAyutthayaCharacter({
    shirtHex: 0x22d3ee,
    chongHex: 0x991b1b,
    sabaiHex: null,
    isFemale: false,
  });
  band2.group.position.set(-0.9, 0.85, 1.3);
  band2.group.rotation.y = Math.PI / 2;
  group.add(band2.group);

  // Thai Drum & Mic Stand
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.35, 0.8, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  drum.position.set(-0.1, 1.25, 1.3);
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), goldMat);
  micPole.position.set(0.7, 1.55, 0);
  group.add(drum, micPole);

  // Colorful Stage Spotlights
  const spotA = new THREE.PointLight(0xec4899, 3.2, 16);
  spotA.position.set(1.4, 4.2, -1.6);
  const spotB = new THREE.PointLight(0x22d3ee, 3.2, 16);
  spotB.position.set(1.4, 4.2, 1.6);
  group.add(spotA, spotB);

  return { group, speakers, band1, band2, spotA, spotB };
}

function buildAyutthayaTempleCity(scene, brickTex, roofTex, glowTex) {
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.82,
  });
  const roofRedMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    roughness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.65,
  });

  // Smooth LatheGeometry profile for authentic Ayutthaya Bell Chedi (เจดีย์ทรงระฆัง)
  const chediPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(2.3, 0.0),
    new THREE.Vector2(2.1, 1.0),
    new THREE.Vector2(1.55, 1.5),
    new THREE.Vector2(1.45, 2.8),
    new THREE.Vector2(0.95, 4.1),
    new THREE.Vector2(0.55, 4.6),
    new THREE.Vector2(0.62, 5.1),
    new THREE.Vector2(0.28, 6.6),
    new THREE.Vector2(0.03, 8.6),
  ];
  const chediLatheGeo = new THREE.LatheGeometry(chediPoints, 24);

  [
    [-25, -24],
    [25, -24],
    [-25, 24],
    [25, 24],
  ].forEach(([cx, cz]) => {
    const chedi = new THREE.Group();
    chedi.position.set(cx, 0, cz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 5.6), brickMat);
    base.position.y = 0.8;
    base.castShadow = true;
    base.receiveShadow = true;
    const bell = new THREE.Mesh(chediLatheGeo, goldMat);
    bell.position.y = 1.6;
    bell.castShadow = true;
    chedi.add(base, bell);

    // Warm golden uplight on each Chedi
    const upLight = new THREE.PointLight(0xfbbf24, 3.0, 18);
    upLight.position.set(0, 3.2, 0);
    chedi.add(upLight);

    scene.add(chedi);
  });

  // Traditional Ayutthaya Multi-tiered Temple Halls (วิหารหลังคาซ้อนชั้น)
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf5ead2, roughness: 0.78 });
  [
    { x: -16, z: -26, rot: 0 },
    { x: 16, z: -26, rot: 0 },
    { x: -29, z: 0, rot: Math.PI / 2 },
    { x: 29, z: 0, rot: -Math.PI / 2 },
  ].forEach((t) => {
    const hall = new THREE.Group();
    hall.position.set(t.x, 0, t.z);
    hall.rotation.y = t.rot;
    const base = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.1, 6.8), brickMat);
    base.position.y = 0.55;
    base.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.6, 5.8), plasterMat);
    body.position.y = 2.9;
    body.castShadow = true;
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 4), roofRedMat);
    roof1.position.y = 6.1;
    roof1.rotation.y = Math.PI / 4;
    roof1.castShadow = true;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.4, 4), goldMat);
    roof2.position.y = 7.7;
    roof2.rotation.y = Math.PI / 4;
    hall.add(base, body, roof1, roof2);
    scene.add(hall);
  });

  // Perimeter Ayutthaya Weathered Brick Wall
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(56, 2.1, 0.9), brickMat);
  wallN.position.set(0, 1.05, -28);
  wallN.castShadow = true;
  wallN.receiveShadow = true;
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1, 56), brickMat);
  wallW.position.set(-28, 1.05, 0);
  wallW.castShadow = true;
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1, 56), brickMat);
  wallE.position.set(28, 1.05, 0);
  wallE.castShadow = true;
  scene.add(wallN, wallW, wallE);

  // Glowing Thai Temple Fair Lanterns & Light Pools
  const lightColors = [0xfde047, 0x22d3ee, 0xec4899, 0x4ade80];
  [
    [-11, 3.8, -8, 0],
    [11, 3.8, -8, 1],
    [-18, 3.6, 0, 2],
    [18, 3.6, 0, 3],
    [0, 5.2, 16.5, 0],
    [-6, 3.4, 6, 0],
    [6, 3.4, 6, 2],
  ].forEach(([lx, ly, lz, ci]) => {
    const col = lightColors[ci];
    const pt = new THREE.PointLight(col, 2.6, 20);
    pt.position.set(lx, ly, lz);
    scene.add(pt);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: col,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(lx, ly, lz);
    halo.scale.set(2.8, 2.8, 1);
    scene.add(halo);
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
  const mountRef = useRef(null);
  const minimapRef = useRef(null);

  const [nearbyAttraction, setNearbyAttraction] = useState(null);
  const [ridingMode, setRidingMode] = useState(null); // null | 'ferris' | 'carousel' | 'stage'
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
  const snackCooldownRef = useRef(snackCooldowns);
  snackCooldownRef.current = snackCooldowns;

  const cameraYawRef = useRef(0);
  const worldStateRef = useRef({
    px: playerPosRef?.current?.x ?? 0,
    pz: playerPosRef?.current?.z ?? 7.5,
    angle: Math.PI,
    walkCycle: 0,
    stepTimer: 0,
  });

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
    sound.stopStageMusic();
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
        if (item.id === 'stage') {
          sound.startStageMusic();
          showNotice('🎤 ร้องเต้นเพลงเต้ยโขงกันเลย! 🎶');
        } else if (item.id === 'ferris') {
          showNotice('🎡 ชมวิวงานวัดบนชิงช้าสวรรค์!');
        } else {
          showNotice('🎠 นั่งม้าหมุนแสนสนุก!');
        }
      } else if (item.type === 'snack') {
        const now = Date.now();
        const readyAt = snackCooldownRef.current[item.id] || 0;
        if (now < readyAt) {
          sound.playClick();
          showNotice('เพิ่งชิมไปเมื่อกี้เอง อิ่มแล้ว!');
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
      sound.stopStageMusic();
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

  // Keyboard movement support (without F key)
  useEffect(() => {
    const onKeyDown = (e) => {
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      sound.stopStageMusic();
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x3e1e54);
    scene.fog = new THREE.FogExp2(0x4a245e, 0.0065);

    const camera = new THREE.PerspectiveCamera(52, 1, 0.4, 165);

    // Generate Realistic Procedural PBR Textures
    const cobbleTex = createCobblestoneTextures(16, 16);
    const pathCobbleTex = createCobblestoneTextures(8, 2);
    const brickTex = createAyutthayaBrickTextures(6, 2);
    const woodTex = createWoodTextures(2, 2);
    const roofTex = createRoofTileTexture('#991b1b', 4, 4);
    const glowTex = createGlowSpriteTexture();
    const skyTex = createNightSkyTexture();

    // Golden-Hour Twilight Sky Dome + Low Setting Sun & Soft Sunset Halo
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 24, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false })
    );
    sun.position.set(-28, 11, -56);
    scene.add(sun);

    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfb923c,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sunHalo.position.set(-28, 11, -56);
    sunHalo.scale.set(28, 28, 1);
    scene.add(sunHalo);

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

    // Bright Golden-Hour Twilight Lighting + Soft Sunset Shadows
    scene.add(new THREE.HemisphereLight(0xfde68a, 0x6b21a8, 1.18));

    const dirLight = new THREE.DirectionalLight(0xffbe76, 1.75);
    dirLight.position.set(-24, 22, -38);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    const d = 32;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const warmCenterLight = new THREE.PointLight(0xfde047, 3.0, 26);
    warmCenterLight.position.set(0, 4.5, 0);
    scene.add(warmCenterLight);

    // Textured Ground & Cobblestone Temple Plaza
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0x223826, roughness: 0.92 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(56, 0.08, 56),
      new THREE.MeshStandardMaterial({
        map: cobbleTex.map,
        bumpMap: cobbleTex.bumpMap,
        bumpScale: 0.08,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    plaza.position.y = 0.02;
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Walkways (slightly lighter stone paving)
    const pathMat = new THREE.MeshStandardMaterial({
      map: pathCobbleTex.map,
      bumpMap: pathCobbleTex.bumpMap,
      bumpScale: 0.06,
      color: 0xd6c7e8,
      roughness: 0.65,
    });
    const northPath = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 3.6), pathMat);
    northPath.position.set(0, 0.04, -6.8);
    northPath.receiveShadow = true;
    const southPath = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 3.6), pathMat);
    southPath.position.set(0, 0.04, 9.8);
    southPath.receiveShadow = true;
    const centerPath = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 46), pathMat);
    centerPath.position.set(0, 0.04, 4);
    centerPath.receiveShadow = true;
    const midCrossPath = new THREE.Mesh(new THREE.BoxGeometry(26, 0.1, 3.4), pathMat);
    midCrossPath.position.set(0, 0.04, -0.5);
    midCrossPath.receiveShadow = true;
    scene.add(northPath, southPath, centerPath, midCrossPath);

    // Ayutthaya Temple City Skyline & Perimeter
    buildAyutthayaTempleCity(scene, brickTex, roofTex, glowTex);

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
    BOOTHS.forEach((b) => scene.add(buildBoothMesh(b, woodTex)));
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

    // Giant 3D Rotating Ferris Wheel at (0, 0, 17.5)
    const fwGroup = new THREE.Group();
    fwGroup.position.set(0, 0, 17.5);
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

    // 3D Carousel at (12.5, 0, -0.5) & 3D Music Stage at (-12.0, 0, -0.5)
    const carouselObj = buildCarouselMesh(12.5, -0.5);
    scene.add(carouselObj.group);

    const stageObj = buildMusicStageMesh(-12.0, -0.5);
    scene.add(stageObj.group);

    // South Temple Entrance Archway
    const gate = new THREE.Group();
    gate.position.set(0, 0, 26.5);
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
      new THREE.MeshBasicMaterial({ map: makeSignTexture('⛩️ วัดหรรษากรุงศรีฯ ⛩️', '#7c2d12', '#fef08a'), side: THREE.DoubleSide })
    );
    gateSign.position.set(0, 5.35, 0.58);
    gate.add(gateSign);
    scene.add(gate);

    // Trees with Colorful Fairy Lights
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    const fairyColors = [0xef4444, 0xfacc15, 0x22d3ee, 0xec4899, 0x4ade80];
    [
      [-23, -18],
      [23, -18],
      [-23, 16],
      [23, 16],
    ].forEach(([tx, tz], tIdx) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.6, 8), trunkMat);
      trunk.position.set(tx, 1.3, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10), leafMat);
      crown.position.set(tx, 3.5, tz);
      crown.castShadow = true;
      scene.add(trunk, crown);

      for (let b = 0; b < 4; b++) {
        const a = (b * Math.PI) / 2 + tIdx;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 8, 8),
          new THREE.MeshBasicMaterial({ color: fairyColors[(b + tIdx) % fairyColors.length] })
        );
        bulb.position.set(tx + Math.cos(a) * 1.9, 3.3, tz + Math.sin(a) * 1.9);
        scene.add(bulb);
      }
    });

    // Overhead 3D Bunting Flags
    const flagGeo = new THREE.ConeGeometry(0.22, 0.45, 3);
    [
      [new THREE.Vector3(-11, 3.8, -8), new THREE.Vector3(0, 4.2, 0)],
      [new THREE.Vector3(11, 3.8, -8), new THREE.Vector3(0, 4.2, 0)],
      [new THREE.Vector3(-11, 3.8, -8), new THREE.Vector3(11, 3.8, -8)],
      [new THREE.Vector3(-12, 4.2, -0.5), new THREE.Vector3(0, 4.2, 0)],
      [new THREE.Vector3(12.5, 4.2, -0.5), new THREE.Vector3(0, 4.2, 0)],
    ].forEach(([p1, p2], lineIdx) => {
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const pos = new THREE.Vector3().lerpVectors(p1, p2, t);
        pos.y -= Math.sin(t * Math.PI) * 0.55;
        const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: fairyColors[(i + lineIdx) % fairyColors.length] }));
        flag.position.copy(pos);
        flag.rotation.x = Math.PI;
        scene.add(flag);
      }
    });

    // 3D Main Player Character (Ayutthaya-inspired Thai festival outfit)
    const playerRig = buildAyutthayaCharacter({
      shirtHex: 0xfacc15,
      chongHex: 0x1d4ed8,
      sabaiHex: null,
      isFemale: false,
      isPlayer: true,
    });
    scene.add(playerRig.group);

    // 3D Strolling Ayutthaya Townsfolk NPCs
    const npcOutfits = [
      { shirt: 0xec4899, chong: 0x7e22ce, sabai: 0xfde047, female: true },
      { shirt: 0x38bdf8, chong: 0x991b1b, sabai: null, female: false },
      { shirt: 0x4ade80, chong: 0x0f766e, sabai: 0xfbcfe8, female: true },
      { shirt: 0xfef3c7, chong: 0x1e3a8a, sabai: null, female: false },
      { shirt: 0xc084fc, chong: 0xbe185d, sabai: 0xfef08a, female: true },
      { shirt: 0xfb923c, chong: 0x451a03, sabai: null, female: false },
      { shirt: 0x2dd4bf, chong: 0x312e81, sabai: 0xfde047, female: true },
    ];
    const npcs = npcOutfits.map((o, idx) => {
      const rig = buildAyutthayaCharacter({
        shirtHex: o.shirt,
        chongHex: o.chong,
        sabaiHex: o.sabai,
        isFemale: o.female,
        isPlayer: false,
      });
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
        tx: (Math.random() - 0.5) * 20,
        tz: -5 + Math.random() * 17,
        speed: 2.1 + (idx % 3) * 0.4,
        walkCycle: idx,
        chatTimer: 2 + idx,
      };
    });

    // Touch-drag on 3D viewport to orbit camera yaw
    const orbitDrag = { active: false, pointerId: null, lastX: 0 };
    const onCanvasDown = (e) => {
      sound.unlock();
      orbitDrag.active = true;
      orbitDrag.pointerId = e.pointerId;
      orbitDrag.lastX = e.clientX;
    };
    const onCanvasMove = (e) => {
      if (!orbitDrag.active || orbitDrag.pointerId !== e.pointerId) return;
      const dx = e.clientX - orbitDrag.lastX;
      orbitDrag.lastX = e.clientX;
      cameraYawRef.current -= dx * 0.0055;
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
      let x = Math.max(-26, Math.min(26, px));
      let z = Math.max(-26, Math.min(25, pz));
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
      mctx.fillStyle = 'rgba(22, 11, 46, 0.92)';
      mctx.fillRect(0, 0, size, size);

      mctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
      const np = toMap(-18, -8.6);
      mctx.fillRect(np.x, np.y, 36 * scale, 3.6 * scale);
      const cp = toMap(-2.1, -19);
      mctx.fillRect(cp.x, cp.y, 4.2 * scale, 46 * scale);

      ALL_ATTRACTIONS.forEach((item) => {
        const p = toMap(item.x, item.z);
        mctx.fillStyle = item.color;
        mctx.beginPath();
        mctx.arc(p.x, p.y, 4.0, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#fff';
        mctx.lineWidth = 1.0;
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

      // Spin 3D Carousel & bob horses
      carouselObj.spinner.rotation.y = tSec * 0.75;
      carouselObj.horses.forEach((h) => {
        h.group.position.y = 1.28 + Math.sin(tSec * 3.4 + h.phase) * 0.32;
      });

      // Animate Music Stage lights, speakers & Ayutthaya band
      const beat = Math.abs(Math.sin(tSec * 6.2));
      stageObj.speakers.forEach((spk) => {
        spk.scale.setScalar(1 + beat * 0.08);
      });
      stageObj.spotA.intensity = 2.0 + Math.sin(tSec * 5) * 1.5;
      stageObj.spotB.intensity = 2.0 + Math.cos(tSec * 5) * 1.5;
      stageObj.band1.armL.rotation.x = -0.6 + Math.sin(tSec * 8) * 0.35;
      stageObj.band1.armR.rotation.x = -0.6 - Math.sin(tSec * 8) * 0.35;
      stageObj.band2.armL.rotation.x = -0.5 - Math.cos(tSec * 8) * 0.4;
      stageObj.band2.armR.rotation.x = -0.5 + Math.cos(tSec * 8) * 0.4;

      // Pulse trigger rings
      triggerRings.forEach(({ mesh, item }) => {
        const isNear = nearbyRef.current?.id === item.id;
        const s = isNear ? 1.15 + Math.sin(tSec * 6) * 0.08 : 0.95 + Math.sin(tSec * 3.5) * 0.06;
        mesh.scale.set(s, s, 1);
        mesh.material.color.setHex(isNear ? 0x4ade80 : 0xfde047);
      });

      const ws = worldStateRef.current;
      const riding = ridingRef.current;

      if (riding === 'ferris') {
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
        const desiredCam = new THREE.Vector3(
          tempWorldPos.x + Math.sin(yaw) * 14.0,
          tempWorldPos.y + 4.0,
          tempWorldPos.z + Math.cos(yaw) * 14.0
        );
        const desiredTarget = new THREE.Vector3(tempWorldPos.x, tempWorldPos.y + 0.8, tempWorldPos.z);
        camPos.lerp(desiredCam, 0.12);
        camTarget.lerp(desiredTarget, 0.14);
      } else if (riding === 'carousel') {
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
        const desiredCam = new THREE.Vector3(
          12.5 + Math.sin(yaw) * 11.5,
          6.2,
          -0.5 + Math.cos(yaw) * 11.5
        );
        const desiredTarget = new THREE.Vector3(12.5, 2.0, -0.5);
        camPos.lerp(desiredCam, 0.12);
        camTarget.lerp(desiredTarget, 0.14);
      } else if (riding === 'stage') {
        // Dance rhythmically on the 3D Music Stage!
        ws.px = -11.4;
        ws.pz = -0.5;
        const jump = Math.abs(Math.sin(tSec * 6.2)) * 0.25;
        playerRig.group.position.set(-11.4, 0.85 + jump, -0.5);
        playerRig.group.rotation.y = Math.PI / 2 + Math.sin(tSec * 3.1) * 0.35;
        if (playerRig.ring) playerRig.ring.visible = false;
        playerRig.armL.rotation.x = -1.3 + Math.sin(tSec * 9) * 0.45;
        playerRig.armR.rotation.x = -1.3 - Math.sin(tSec * 9) * 0.45;
        playerRig.legL.rotation.x = Math.sin(tSec * 6.2) * 0.3;
        playerRig.legR.rotation.x = -Math.sin(tSec * 6.2) * 0.3;

        const yaw = cameraYawRef.current;
        const desiredCam = new THREE.Vector3(
          -12.0 + Math.cos(yaw) * 10.5,
          5.6,
          -0.5 + Math.sin(yaw) * 10.5
        );
        const desiredTarget = new THREE.Vector3(-12.0, 2.2, -0.5);
        camPos.lerp(desiredCam, 0.12);
        camTarget.lerp(desiredTarget, 0.14);
      } else {
        // Normal GTA Walking / Running Mode (WASD + Shift or Joystick)
        if (playerRig.ring) playerRig.ring.visible = true;
        let ix = joystickRef.current.dx;
        let iy = joystickRef.current.dy;
        const keys = keysRef.current;
        if (keys['arrowleft'] || keys['a']) ix -= 1;
        if (keys['arrowright'] || keys['d']) ix += 1;
        if (keys['arrowup'] || keys['w']) iy -= 1;
        if (keys['arrowdown'] || keys['s']) iy += 1;

        const mag = Math.hypot(ix, iy);
        const isSprinting = Boolean(keys['shift']) || (joystickRef.current.active && mag > 0.78);
        const moveSpeed = isSprinting ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;

        if (mag > 0.08) {
          const clamped = Math.min(1, mag);
          const nx = ix / mag;
          const ny = iy / mag;
          const yaw = cameraYawRef.current;
          const worldDx = nx * Math.cos(yaw) + ny * Math.sin(yaw);
          const worldDz = -nx * Math.sin(yaw) + ny * Math.cos(yaw);

          const next = resolveCollisions(
            ws.px + worldDx * moveSpeed * clamped * dt,
            ws.pz + worldDz * moveSpeed * clamped * dt
          );
          ws.px = next.x;
          ws.pz = next.z;
          ws.angle = Math.atan2(worldDx, worldDz);
          ws.walkCycle += dt * (isSprinting ? 15 : 10) * clamped;
          ws.stepTimer += dt * clamped * (isSprinting ? 1.45 : 1);
          if (ws.stepTimer >= 0.34) {
            ws.stepTimer = 0;
            sound.playFootstep();
          }
          if (playerPosRef) {
            playerPosRef.current = { x: ws.px, z: ws.pz };
          }
          setShowWalkHint(false);

          const swing = Math.sin(ws.walkCycle) * (isSprinting ? 0.85 : 0.6);
          playerRig.legL.rotation.x = swing;
          playerRig.legR.rotation.x = -swing;
          playerRig.armL.rotation.x = -swing * 0.75;
          playerRig.armR.rotation.x = swing * 0.75;
        } else {
          playerRig.legL.rotation.x *= 0.8;
          playerRig.legR.rotation.x *= 0.8;
          playerRig.armL.rotation.x *= 0.8;
          playerRig.armR.rotation.x *= 0.8;
        }

        playerRig.group.position.set(ws.px, 0, ws.pz);
        playerRig.group.rotation.y = ws.angle;

        const yaw = cameraYawRef.current;
        const desiredCam = new THREE.Vector3(
          ws.px + Math.sin(yaw) * 10.8,
          8.2,
          ws.pz + Math.cos(yaw) * 10.8
        );
        const desiredTarget = new THREE.Vector3(ws.px, 1.5, ws.pz);
        camPos.lerp(desiredCam, 0.12);
        camTarget.lerp(desiredTarget, 0.16);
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

      // Update 3D Ayutthaya NPCs
      npcs.forEach((npc) => {
        const dx = npc.tx - npc.x;
        const dz = npc.tz - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.8) {
          npc.tx = (Math.random() - 0.5) * 24;
          npc.tz = -6 + Math.random() * 19;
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

        <!-- Title Badge (Top Right) -->
        <div className="pointer-events-none absolute top-2 right-3 bg-purple-950/80 border-2 border-amber-300/70 rounded-2xl px-3 py-1 text-right shadow-lg">
          <div className="font-display text-sm font-extrabold text-amber-300 leading-tight">งานวัดกรุงศรีฯ 3D</div>
          <div className="text-[10px] font-bold text-pink-200">เดินเที่ยวซุ้มงานวัด!</div>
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
              🕹️ เลื่อนจอยซ้ายเพื่อเดิน/วิ่ง • ปัดจอหมุนมุมกล้อง!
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
                  เดินเข้าวงแสงสีทอง<br />เพื่อแตะเล่นซุ้ม!
                </div>
              `}
        </div>

        <!-- Quick Map / Fast Travel Overlay -->
        ${showQuickMap &&
        html`
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-purple-950/80 backdrop-blur-sm">
            <div className="w-full max-w-[350px] rounded-[2rem] bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-4 animate-pop-in max-h-[82dvh] overflow-y-auto">
              <h3 className="font-display text-xl font-extrabold text-purple-950 text-center">
                🗺️ แผนที่งานวัดกรุงศรีฯ
              </h3>
              <p className="text-xs font-bold text-amber-800 text-center mt-0.5 mb-2.5">
                แตะซุ้ม ร้านค้า หรือเครื่องเล่นที่อยากไปได้เลย!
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
