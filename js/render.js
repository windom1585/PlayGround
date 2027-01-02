// 蒼穹のターフ — canvas race renderer
// A hand-drawn, side-on turf race: sky, grandstand, rail, gate, eight horses and jockeys.
// Rendering behavior is unchanged; this comment is for the publish check.

import { progressAt, clamp, lerp, smooth } from './engine.js?v=marketfix22';
import { shade } from './silk.js';
import { isValidGearId } from './gear.js';
import { resolveTrackCondition } from './track.js';

const TRACK_LEN = 2600;

// Race-view horizontal camera. The leader sits near the right edge and the
// trailing horse near the left edge so the field stretches across the stage.
const LEADER_SCREEN = 0.82;
const FIELD_SPAN = 0.68;
const MIN_VIEW_LENS = 6;
const STYLE_ORDER = { '逃げ': 0, '先行': 1, '差し': 2, '追込': 3 };

const PALETTES = {
  morning: {
    skyTop: '#6fb2e4', skyMid: '#bfe0f1', skyBottom: '#f7e7c8', sun: '#fff4c9', sunGlow: 'rgba(255,244,201,.55)',
    sunX: 0.74, sunY: 0.22, sunR: 0.075, cloud: 'rgba(255,255,255,.72)', cloudAlpha: 0.8,
    hillFar: '#86ab90', hillNear: '#557f67', infieldTop: '#4f8a5f', infieldBottom: '#3a704d',
    turfTop: '#4b9a62', turfMid: '#3d8754', turfBottom: '#2b6a43', rail: '#f7f4e8',
    grandstand: '#ded5c2', grandstandDark: '#9a907d', roof: '#f0e8d6', tree: '#2f5d45', treeLight: '#3f7556',
    dirtTop: '#8a6a4a', dirtBottom: '#5d4632', gate: '#2a4a3e', gateLight: '#3f6b59',
    dust: 'rgba(232,214,178,.34)', haze: 'rgba(255,240,210,.16)', stars: false, floodlight: 0.25,
    crowd: ['#d94f35', '#e7b84b', '#f4f1e8', '#3f7fc4', '#2c7a4b', '#8b5fc7'],
  },
  day: {
    skyTop: '#4a9ae0', skyMid: '#9bd1ef', skyBottom: '#f6e9cd', sun: '#fff8da', sunGlow: 'rgba(255,248,218,.5)',
    sunX: 0.78, sunY: 0.19, sunR: 0.07, cloud: 'rgba(255,255,255,.8)', cloudAlpha: 0.85,
    hillFar: '#7fa88c', hillNear: '#4d7d64', infieldTop: '#4a8a5d', infieldBottom: '#35704c',
    turfTop: '#4a9c63', turfMid: '#3b8955', turfBottom: '#286a42', rail: '#fbf8ee',
    grandstand: '#e2d9c6', grandstandDark: '#9c927e', roof: '#f4eddc', tree: '#2c5c44', treeLight: '#3d7657',
    dirtTop: '#8d6c4b', dirtBottom: '#5e4733', gate: '#29483c', gateLight: '#3e6a58',
    dust: 'rgba(232,214,178,.34)', haze: 'rgba(255,245,220,.12)', stars: false, floodlight: 0.15,
    crowd: ['#d94f35', '#e7b84b', '#f4f1e8', '#3f7fc4', '#2c7a4b', '#8b5fc7'],
  },
  afternoon: {
    skyTop: '#4b8bc4', skyMid: '#a6cde0', skyBottom: '#f3ddb5', sun: '#fff0c2', sunGlow: 'rgba(255,240,194,.55)',
    sunX: 0.7, sunY: 0.24, sunR: 0.08, cloud: 'rgba(255,248,235,.7)', cloudAlpha: 0.8,
    hillFar: '#7d9f8d', hillNear: '#4d7865', infieldTop: '#4b855c', infieldBottom: '#356c4c',
    turfTop: '#4b9862', turfMid: '#3c8554', turfBottom: '#296741', rail: '#faf6ea',
    grandstand: '#dcd2bd', grandstandDark: '#938875', roof: '#efe6d2', tree: '#2e5a43', treeLight: '#3f7254',
    dirtTop: '#8b6948', dirtBottom: '#5c4531', gate: '#29473b', gateLight: '#3d6856',
    dust: 'rgba(236,214,174,.36)', haze: 'rgba(255,235,200,.16)', stars: false, floodlight: 0.25,
    crowd: ['#d94f35', '#e7b84b', '#f4f1e8', '#3f7fc4', '#2c7a4b', '#8b5fc7'],
  },
  golden: {
    skyTop: '#3d5a86', skyMid: '#d98a5f', skyBottom: '#f7cf86', sun: '#ffe1a0', sunGlow: 'rgba(255,214,140,.62)',
    sunX: 0.7, sunY: 0.3, sunR: 0.095, cloud: 'rgba(255,214,170,.55)', cloudAlpha: 0.8,
    hillFar: '#7d6f78', hillNear: '#4d555c', infieldTop: '#4a6b52', infieldBottom: '#34533f',
    turfTop: '#4f8f5c', turfMid: '#3d7b4e', turfBottom: '#285c3d', rail: '#fbf2dd',
    grandstand: '#d9b98f', grandstandDark: '#8a6e58', roof: '#f0d6ae', tree: '#2c4a3a', treeLight: '#3d6049',
    dirtTop: '#8a5f42', dirtBottom: '#5a3d2d', gate: '#2a3f38', gateLight: '#3f5d50',
    dust: 'rgba(255,214,160,.42)', haze: 'rgba(255,190,120,.2)', stars: false, floodlight: 0.45,
    crowd: ['#d94f35', '#e7b84b', '#f4f1e8', '#3f7fc4', '#2c7a4b', '#8b5fc7'],
  },
  final: {
    skyTop: '#0d1738', skyMid: '#4b2b60', skyBottom: '#e8784f', sun: '#ffd07a', sunGlow: 'rgba(255,190,110,.62)',
    sunX: 0.72, sunY: 0.35, sunR: 0.115, cloud: 'rgba(255,170,130,.32)', cloudAlpha: 0.7,
    hillFar: '#3d3358', hillNear: '#242a45', infieldTop: '#2c4a45', infieldBottom: '#1f3a36',
    turfTop: '#397a54', turfMid: '#2c6546', turfBottom: '#1c4934', rail: '#f7eedb',
    grandstand: '#6b5a6e', grandstandDark: '#3a3048', roof: '#8a6f7e', tree: '#1d3a34', treeLight: '#2a5146',
    dirtTop: '#5c4639', dirtBottom: '#352a25', gate: '#1e3530', gateLight: '#31544a',
    dust: 'rgba(255,196,140,.4)', haze: 'rgba(255,150,100,.16)', stars: true, floodlight: 0.95,
    crowd: ['#ffd07a', '#f4f1e8', '#e0603f', '#7cc4e8', '#f29bb5', '#e7b84b'],
  },
  paris: {
    skyTop: '#243b6b', skyMid: '#c47a6a', skyBottom: '#f6c98a', sun: '#ffe2a8', sunGlow: 'rgba(255,214,150,.62)',
    sunX: 0.68, sunY: 0.3, sunR: 0.1, cloud: 'rgba(255,220,190,.5)', cloudAlpha: 0.75,
    hillFar: '#6f6f8f', hillNear: '#3f4a66', infieldTop: '#3f6a58', infieldBottom: '#2d5145',
    turfTop: '#4a8f5e', turfMid: '#397a50', turfBottom: '#255c3e', rail: '#fbf3e2',
    grandstand: '#d8c2a4', grandstandDark: '#7f6a5c', roof: '#edd7b8', tree: '#294a3d', treeLight: '#3a6350',
    dirtTop: '#8a6548', dirtBottom: '#573f30', gate: '#273f38', gateLight: '#3c5f52',
    dust: 'rgba(255,220,170,.4)', haze: 'rgba(255,190,130,.2)', stars: true, floodlight: 0.7,
    crowd: ['#2f5fbf', '#f4f1e8', '#d3312b', '#e7b84b', '#1c1c1c', '#7cc4e8'],
  },
  dubai: {
    skyTop: '#0b122b', skyMid: '#3b2a52', skyBottom: '#d98a58', sun: '#ffd08a', sunGlow: 'rgba(255,186,110,.58)',
    sunX: 0.2, sunY: 0.31, sunR: 0.105, cloud: 'rgba(255,176,128,.28)', cloudAlpha: 0.65,
    hillFar: '#4a3b5c', hillNear: '#2c233c', infieldTop: '#6b5138', infieldBottom: '#47331f',
    turfTop: '#3f7c55', turfMid: '#316446', turfBottom: '#204834', rail: '#f8ecd4',
    grandstand: '#d9bb8e', grandstandDark: '#6f5539', roof: '#ecd3a6', tree: '#3e5a3a', treeLight: '#587545',
    dirtTop: '#a27446', dirtBottom: '#6b492a', gate: '#2b2a3a', gateLight: '#45405c',
    dust: 'rgba(255,212,152,.48)', haze: 'rgba(255,170,110,.2)', stars: true, floodlight: 1,
    crowd: ['#ffd07a', '#f4f1e8', '#c8102e', '#00732f', '#7cc4e8', '#e7b84b'],
  },
};

// Coat palettes follow the existing coat indexes (0-5) used by data.js/saves.
// Extra fields carry the richer Thoroughbred coat shading without changing data.
const COATS = [
  { name: '鹿毛', body: '#8a4b2a', dark: '#5a2f1b', light: '#b06a3f', mane: '#2a1a12', outline: '#2b170e', sheen: 'rgba(255,218,176,.55)', muzzle: '#3c2519', hoof: '#19120e', sock: '#f0ebdf', dapple: false },
  { name: '栗毛', body: '#a85a2a', dark: '#6e3718', light: '#c97a45', mane: '#4a2412', outline: '#3a1e0f', sheen: 'rgba(255,226,186,.55)', muzzle: '#482a1a', hoof: '#1a130f', sock: '#f2ede1', dapple: false },
  { name: '青鹿毛', body: '#5a3524', dark: '#352015', light: '#7d4d35', mane: '#1c120c', outline: '#1e110b', sheen: 'rgba(232,196,160,.42)', muzzle: '#2d1a12', hoof: '#16100d', sock: '#ece6da', dapple: false },
  { name: '芦毛', body: '#a9adb2', dark: '#6f747a', light: '#c9cdd2', mane: '#4a4d52', outline: '#383b40', sheen: 'rgba(255,255,255,.62)', muzzle: '#4d4844', hoof: '#1a1716', sock: '#f2efe8', dapple: true },
  { name: '黒鹿毛', body: '#3a2f2a', dark: '#1c1512', light: '#5a4a42', mane: '#120e0c', outline: '#110c09', sheen: 'rgba(170,160,178,.38)', muzzle: '#211713', hoof: '#120d0b', sock: '#e5e0d5', dapple: false },
  { name: '白毛', body: '#e2ddd2', dark: '#b3ada0', light: '#f5f2ea', mane: '#8a8378', outline: '#5c554d', sheen: 'rgba(255,255,255,.78)', muzzle: '#b59485', hoof: '#2a211c', sock: '#f4f1e9', dapple: false },
];

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function createRaceRenderer(canvas, race, sim, playerIdx) {
  const ctx = canvas.getContext('2d');
  const pal = PALETTES[race.theme] || PALETTES.day;
  const n = sim.paths.length;
  const horses = sim.ctx.horses;
  const runners = sim.ctx.runners;
  // Put front-runners on the inside rail and closers on the outside lanes so
  // late runs visibly sweep past on the outside.
  const laneOrder = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const sa = STYLE_ORDER[horses[a].style] ?? 1;
    const sb = STYLE_ORDER[horses[b].style] ?? 1;
    return sa - sb || horses[a].num - horses[b].num;
  });
  const horseAtLane = new Array(n);
  laneOrder.forEach((idx, lane) => {
    horseAtLane[lane] = idx;
  });
  const fieldLength = race.distance / 2.4;
  // Post-finish run-out. Once the first runner crosses the line the whole
  // field shares one forward displacement curve (same speed, same easing), so
  // the gaps earned at the finish are preserved while they run out.
  const POST_GLIDE_LEN = 60;
  const finishSpeeds = Array.from({ length: n }, (_, i) => {
    const fin = sim.finish[i];
    const span = 0.025;
    const t1 = Math.max(span, Math.min(1, fin - 0.0005));
    const t0 = Math.max(0, t1 - span);
    const v = (progressAt(sim, i, t1) - progressAt(sim, i, t0)) / Math.max(1e-4, t1 - t0);
    return clamp(v, 0.7, 1.5) * fieldLength;
  });
  const isArc = race.id === 'arc';
  const isDubai = race.id === 'dubai';
  const isFinal = race.id === 'grand-prix' || race.id === 'sokyu-dirt';
  const isDirt = race.surface === 'ダート';
  let W = 0, H = 0, dpr = 1;
  let frozenViewLens = MIN_VIEW_LENS;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nw = Math.max(1, Math.round(rect.width));
    const nh = Math.max(1, Math.round(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    if (nw !== W || nh !== H || canvas.width !== Math.round(nw * dpr) || canvas.height !== Math.round(nh * dpr)) {
      W = nw; H = nh;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
  }

  function metrics() {
    const horizonY = H * 0.36;
    const trackTop = H * 0.43;
    const trackBottom = H * 0.96;
    const laneTop = H * 0.47;
    const laneBottom = H * 0.91;
    const baseScale = H / 680;
    return { horizonY, trackTop, trackBottom, laneTop, laneBottom, baseScale };
  }

  function laneY(lane, m) {
    return m.laneTop + (lane / Math.max(1, n - 1)) * (m.laneBottom - m.laneTop);
  }

  function horseScale(lane, m) {
    return m.baseScale * (0.64 + lane * 0.05);
  }

  // -------------------------------------------------------------------------
  // Screen-space speed & finish effects
  // -------------------------------------------------------------------------
  function drawSpeedLines(time, intensity, boost) {
    if (intensity <= 0.02) return;
    const total = 10 + Math.round(intensity * 20);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < total; i++) {
      const seed = i * 7.13;
      const speed = 720 + hash01(seed + 2) * 1150;
      const y = i % 5 === 0
        ? H * (0.75 + hash01(seed + 3) * 0.16)
        : H * (0.02 + hash01(seed + 4) * 0.31);
      const len = (34 + hash01(seed + 5) * 140) * (0.5 + intensity * 0.95);
      const span = W + len * 2;
      const x = W + len - ((time * speed * (0.7 + intensity * 0.6) + hash01(seed + 6) * span) % span);
      const alpha = (0.055 + hash01(seed + 7) * 0.095) * (0.5 + intensity * 0.8) * (boost > 0.1 ? 1.25 : 1);
      ctx.strokeStyle = boost > 0.1 && i % 3 === 0
        ? `rgba(255,224,154,${alpha * 1.35})`
        : `rgba(255,250,235,${alpha})`;
      ctx.lineWidth = 1 + hash01(seed + 8) * 1.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (hash01(seed + 9) - 0.5) * 2.4);
      ctx.stroke();
    }
    ctx.restore();
  }


  function drawForeground(camera, m, time, intensity) {
    // Fast-moving foreground silhouettes below the track for a sense of speed.
    if (isDirt) {
      for (let i = 0; i < 64; i++) {
        const seed = i * 3.71 + 5.2;
        const wx = hash01(seed) * 5600;
        const x = wx - camera * 1.34;
        if (x < -40 || x > W + 40) continue;
        const y = H * (0.925 + hash01(seed + 1) * 0.068);
        const r = 1.6 + hash01(seed + 2) * 3.8;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,226,186,.12)' : 'rgba(22,13,8,.45)';
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.8, r * 0.62, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 76; i++) {
        const seed = i * 4.17 + 2.6;
        const wx = hash01(seed) * 5600;
        const x = wx - camera * 1.34;
        if (x < -30 || x > W + 30) continue;
        const y = H * (0.938 + hash01(seed + 1) * 0.056);
        const h = (10 + hash01(seed + 2) * 26) * (0.7 + intensity * 0.45);
        const sway = Math.sin(time * 7 + i * 1.7) * 3 + (hash01(seed + 3) - 0.5) * 8;
        ctx.strokeStyle = i % 5 === 0 ? 'rgba(14,42,28,.62)' : 'rgba(10,32,22,.78)';
        ctx.lineWidth = 1.6 + hash01(seed + 4) * 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y + 8);
        ctx.quadraticCurveTo(x + sway * 0.4, y - h * 0.45, x + sway, y - h);
        ctx.stroke();
      }
    }
  }

  // -------------------------------------------------------------------------
  // Sky & background
  // -------------------------------------------------------------------------
  function drawSky(time, m) {
    const g = ctx.createLinearGradient(0, 0, 0, m.horizonY + H * 0.08);
    g.addColorStop(0, pal.skyTop);
    g.addColorStop(0.55, pal.skyMid);
    g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, m.horizonY + H * 0.1);

    if (pal.stars) {
      for (let i = 0; i < 46; i++) {
        const x = hash01(i * 3.1) * W;
        const y = hash01(i * 7.7 + 2) * m.horizonY * 0.62;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 1.7 + i * 2.3));
        ctx.fillStyle = `rgba(255,244,214,${0.55 * tw})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.7 + hash01(i * 1.3) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const sx = W * pal.sunX;
    const sy = H * pal.sunY;
    const sr = Math.min(W, H) * pal.sunR;
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 4.6);
    glow.addColorStop(0, pal.sunGlow);
    glow.addColorStop(0.45, pal.sunGlow.replace(/[\d.]+\)$/, '0.18)'));
    glow.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, m.horizonY + H * 0.1);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    for (let i = 0; i < 6; i++) {
      const speed = 0.004 + (i % 3) * 0.0015;
      const cx = ((i * 0.21 + 0.08 + time * speed) % 1.25 - 0.12) * W;
      const cy = H * (0.07 + (i % 4) * 0.045);
      const cw = W * (0.07 + (i % 3) * 0.025);
      const ch = H * 0.018;
      ctx.fillStyle = pal.cloud;
      ctx.globalAlpha = pal.cloudAlpha * (0.55 + (i % 3) * 0.15);
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.55, cy + ch * 0.25, cw * 0.7, ch * 0.8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.5, cy + ch * 0.3, cw * 0.55, ch * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // A few birds
    ctx.strokeStyle = pal.stars ? 'rgba(255,230,200,.35)' : 'rgba(30,50,45,.35)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 0.27 + 0.15 + time * 0.008) % 1.1) * W;
      const by = H * (0.12 + (i % 3) * 0.04) + Math.sin(time * 0.8 + i) * 4;
      const s = 4 + (i % 2) * 2;
      ctx.beginPath();
      ctx.moveTo(bx - s, by);
      ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.6, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.6, bx + s, by);
      ctx.stroke();
    }
  }

  function drawHills(camera, m) {
    const drawLayer = (offset, baseY, amp, freq, phase, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-40, m.horizonY + H * 0.08);
      for (let x = -40; x <= W + 40; x += 16) {
        const wx = x + offset;
        const y = baseY - Math.sin(wx * freq + phase) * amp - Math.sin(wx * freq * 2.3 + phase * 1.7) * amp * 0.35;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W + 40, m.horizonY + H * 0.1);
      ctx.lineTo(-40, m.horizonY + H * 0.1);
      ctx.closePath();
      ctx.fill();
    };
    drawLayer(camera * 0.05, m.horizonY + H * 0.005, H * 0.05, 0.0022, 0.8, pal.hillFar);
    drawLayer(camera * 0.1, m.horizonY + H * 0.03, H * 0.032, 0.0034, 2.1, pal.hillNear);

    if (isArc) {
      // Eiffel Tower silhouette on the Paris skyline
      const ex = W * 0.19 - camera * 0.025;
      const baseY = m.horizonY + H * 0.035;
      const eh = H * 0.3;
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = '#2c2b4a';
      ctx.beginPath();
      ctx.moveTo(ex - eh * 0.17, baseY);
      ctx.quadraticCurveTo(ex - eh * 0.08, baseY - eh * 0.34, ex - eh * 0.035, baseY - eh * 0.55);
      ctx.lineTo(ex - eh * 0.018, baseY - eh * 0.82);
      ctx.lineTo(ex, baseY - eh);
      ctx.lineTo(ex + eh * 0.018, baseY - eh * 0.82);
      ctx.lineTo(ex + eh * 0.035, baseY - eh * 0.55);
      ctx.quadraticCurveTo(ex + eh * 0.08, baseY - eh * 0.34, ex + eh * 0.17, baseY);
      ctx.lineTo(ex + eh * 0.105, baseY);
      ctx.quadraticCurveTo(ex + eh * 0.06, baseY - eh * 0.24, ex + eh * 0.025, baseY - eh * 0.37);
      ctx.lineTo(ex + eh * 0.018, baseY - eh * 0.55);
      ctx.lineTo(ex - eh * 0.018, baseY - eh * 0.55);
      ctx.lineTo(ex - eh * 0.025, baseY - eh * 0.37);
      ctx.quadraticCurveTo(ex - eh * 0.06, baseY - eh * 0.24, ex - eh * 0.105, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(ex - eh * 0.08, baseY - eh * 0.37, eh * 0.16, eh * 0.022);
      ctx.fillRect(ex - eh * 0.048, baseY - eh * 0.57, eh * 0.096, eh * 0.018);
      ctx.fillRect(ex - eh * 0.022, baseY - eh * 0.83, eh * 0.044, eh * 0.014);
      ctx.restore();
    }

    if (isDubai) {
      // Dubai skyline: Burj Khalifa spire and surrounding towers in the desert dusk
      const bx = W * 0.77 - camera * 0.022;
      const baseY = m.horizonY + H * 0.038;
      const bh = H * 0.36;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = '#221a34';
      // Neighbouring towers
      const towers = [
        [-0.2, 0.34, 0.05], [-0.14, 0.5, 0.042], [-0.085, 0.38, 0.036],
        [0.07, 0.46, 0.04], [0.13, 0.6, 0.045], [0.2, 0.36, 0.05], [0.27, 0.28, 0.04],
      ];
      for (const [ox, th, tw] of towers) {
        const tx = bx + ox * bh;
        const twp = tw * bh;
        const top = baseY - th * bh;
        ctx.fillRect(tx - twp / 2, top, twp, baseY - top);
        ctx.fillRect(tx - twp * 0.18, top - bh * 0.05, twp * 0.36, bh * 0.05);
      }
      // Burj Khalifa silhouette
      ctx.beginPath();
      ctx.moveTo(bx - bh * 0.05, baseY);
      ctx.lineTo(bx - bh * 0.042, baseY - bh * 0.2);
      ctx.lineTo(bx - bh * 0.03, baseY - bh * 0.3);
      ctx.lineTo(bx - bh * 0.022, baseY - bh * 0.48);
      ctx.lineTo(bx - bh * 0.014, baseY - bh * 0.56);
      ctx.lineTo(bx - bh * 0.009, baseY - bh * 0.72);
      ctx.lineTo(bx - bh * 0.004, baseY - bh * 0.8);
      ctx.lineTo(bx, baseY - bh);
      ctx.lineTo(bx + bh * 0.004, baseY - bh * 0.8);
      ctx.lineTo(bx + bh * 0.009, baseY - bh * 0.72);
      ctx.lineTo(bx + bh * 0.014, baseY - bh * 0.56);
      ctx.lineTo(bx + bh * 0.022, baseY - bh * 0.48);
      ctx.lineTo(bx + bh * 0.03, baseY - bh * 0.3);
      ctx.lineTo(bx + bh * 0.042, baseY - bh * 0.2);
      ctx.lineTo(bx + bh * 0.05, baseY);
      ctx.closePath();
      ctx.fill();
      // Warm lit windows on the skyline
      ctx.fillStyle = 'rgba(255,214,140,.72)';
      for (let i = 0; i < 26; i++) {
        const wx = bx - bh * 0.24 + hash01(i * 5.7 + 1) * bh * 0.5;
        const wy = baseY - bh * (0.06 + hash01(i * 3.3 + 4) * 0.42);
        if (Math.abs(wx - bx) < bh * 0.03 && wy < baseY - bh * 0.2) continue;
        ctx.fillRect(wx, wy, Math.max(1, bh * 0.006), Math.max(1.5, bh * 0.012));
      }
      ctx.restore();
    }
  }

  function drawTree(x, y, size, color, light) {
    ctx.fillStyle = '#3a2c22';
    ctx.fillRect(x - size * 0.06, y - size * 0.35, size * 0.12, size * 0.4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.62, size * 0.34, 0, Math.PI * 2);
    ctx.arc(x - size * 0.26, y - size * 0.45, size * 0.26, 0, Math.PI * 2);
    ctx.arc(x + size * 0.27, y - size * 0.46, size * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x - size * 0.1, y - size * 0.72, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawPalm(x, y, size, color, light) {
    const topX = x + size * 0.05;
    const topY = y - size * 0.82;
    ctx.strokeStyle = '#6b4f35';
    ctx.lineWidth = Math.max(2, size * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + size * 0.09, y - size * 0.44, topX, topY);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 1.05 + (i / 7) * Math.PI * 1.1;
      const len = size * (0.42 + (i % 2) * 0.08);
      const ex = topX + Math.cos(a) * len;
      const ey = topY + Math.sin(a) * len * 0.62 + size * 0.18;
      ctx.strokeStyle = i % 2 ? color : light;
      ctx.lineWidth = Math.max(1.6, size * 0.055);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * len * 0.6, topY + Math.sin(a) * len * 0.25 - size * 0.08, ex, ey);
      ctx.stroke();
    }
  }

  function drawGrandstand(camera, m, time, tau, phase, excitement = 0) {
    const gx = 1500 - camera * 0.94;
    const gw = 1500;
    const topY = m.horizonY - H * 0.075;
    const bottomY = m.trackTop - H * 0.035;
    if (gx > W + 100 || gx + gw < -100) return;
    const gh = bottomY - topY;

    // Main body
    ctx.fillStyle = pal.grandstandDark;
    ctx.fillRect(gx, topY + gh * 0.22, gw, gh * 0.78);
    // Roof
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(gx - 18, topY + gh * 0.24);
    ctx.lineTo(gx + 22, topY);
    ctx.lineTo(gx + gw - 22, topY);
    ctx.lineTo(gx + gw + 18, topY + gh * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.fillRect(gx - 18, topY + gh * 0.22, gw + 36, gh * 0.035);

    // Roof supports
    ctx.strokeStyle = pal.grandstand;
    ctx.lineWidth = Math.max(2, H * 0.005);
    for (let x = gx + 60; x < gx + gw; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, topY + gh * 0.24);
      ctx.lineTo(x, bottomY);
      ctx.stroke();
    }

    // Crowd rows
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = topY + gh * (0.34 + r * 0.105);
      for (let c = 0; c < 72; c++) {
        const x = gx + 28 + c * ((gw - 56) / 71) + (r % 2) * 6;
        const seed = r * 97 + c * 13;
        const col = pal.crowd[Math.floor(hash01(seed) * pal.crowd.length)];
        const jump = excitement > 0.45
          ? Math.max(0, Math.sin(time * (5.4 + (c % 5) * 0.45) + c * 0.65 + r * 0.8)) * (1.2 + excitement * 2.4)
          : 0;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.82 + Math.min(0.14, excitement * 0.1);
        ctx.beginPath();
        ctx.arc(x, y - jump + Math.sin(time * 2 + seed) * 0.8, Math.max(1.2, H * 0.0032), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Camera flashes in the crowd near the finish
    if (tau > 0.72 || phase === 'finished' || excitement > 0.75) {
      const flashes = phase === 'finished' ? 30 : 10 + Math.round(excitement * 14);
      for (let i = 0; i < flashes; i++) {
        const seed = Math.floor(time * 14) * 31 + i * 17;
        if (hash01(seed) > 0.55) continue;
        const x = gx + 40 + hash01(seed + 1) * (gw - 80);
        const y = topY + gh * (0.32 + hash01(seed + 2) * 0.5);
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.2, H * 0.004), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.beginPath();
        ctx.arc(x, y, Math.max(3, H * 0.012), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Signage
    ctx.fillStyle = 'rgba(12,32,26,.85)';
    const signW = Math.min(300, gw * 0.25);
    roundRect(ctx, gx + gw * 0.5 - signW / 2, topY + gh * 0.26, signW, gh * 0.12, 4);
    ctx.fill();
    ctx.fillStyle = pal.sun;
    ctx.font = `700 ${Math.max(9, H * 0.022)}px "Barlow Condensed", "Zen Kaku Gothic New", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const venueSign = isArc
      ? 'LONGCHAMP'
      : isDubai
        ? 'MEYDAN'
        : race.id === 'sokyu-dirt'
          ? 'SOKYU DIRT GP'
          : isFinal
            ? 'SOKYU GRAND PRIX'
            : isDirt
              ? 'SOKYU DIRT COURSE'
              : 'SOKYU RACECOURSE';
    ctx.fillText(venueSign, gx + gw * 0.5, topY + gh * 0.32);

    // French tricolour flags for the Etoile Grand Prix
    if (isArc) {
      for (let i = 0; i < 5; i++) {
        const fx = gx + 150 + i * 300;
        const fy = topY - H * 0.02;
        ctx.strokeStyle = '#f4efe2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - H * 0.075);
        ctx.stroke();
        const fw = H * 0.038, fh = H * 0.026;
        const top = fy - H * 0.075;
        ctx.save();
        ctx.translate(fx, top);
        ctx.transform(1, Math.sin(time * 5.2 + i) * 0.06, Math.sin(time * 4.1 + i * 1.3) * 0.12, 1, 0, 0);
        ctx.fillStyle = '#2f4fa8'; ctx.fillRect(0, 0, fw, fh);
        ctx.fillStyle = '#f6f2e8'; ctx.fillRect(fw, 0, fw, fh);
        ctx.fillStyle = '#d3312b'; ctx.fillRect(fw * 2, 0, fw, fh);
        ctx.restore();
      }
    }

    // UAE flags for the Arabian World Cup
    if (isDubai) {
      for (let i = 0; i < 5; i++) {
        const fx = gx + 150 + i * 300;
        const fy = topY - H * 0.02;
        ctx.strokeStyle = '#f4efe2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - H * 0.075);
        ctx.stroke();
        const fw = H * 0.04, fh = H * 0.027;
        const top = fy - H * 0.075;
        ctx.save();
        ctx.translate(fx, top);
        ctx.transform(1, Math.sin(time * 5.2 + i) * 0.06, Math.sin(time * 4.1 + i * 1.3) * 0.12, 1, 0, 0);
        ctx.fillStyle = '#00732f'; ctx.fillRect(0, 0, fw, fh / 3);
        ctx.fillStyle = '#f6f2e8'; ctx.fillRect(0, fh / 3, fw, fh / 3);
        ctx.fillStyle = '#151515'; ctx.fillRect(0, (fh * 2) / 3, fw, fh / 3);
        ctx.fillStyle = '#c8102e'; ctx.fillRect(0, 0, fw * 0.28, fh);
        ctx.restore();
      }
    }
  }

  function drawFloodlights(camera, m) {
    const positions = [1250, 1850, 2450, 3050, 3650, 4250, 4850, 5450];
    for (const wx of positions) {
      const x = wx - camera * 0.94;
      if (x < -80 || x > W + 80) continue;
      const baseY = m.trackTop - H * 0.03;
      const topY = H * 0.085;
      ctx.strokeStyle = 'rgba(25,35,35,.75)';
      ctx.lineWidth = Math.max(2, H * 0.005);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, topY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(25,35,35,.85)';
      roundRect(ctx, x - H * 0.035, topY - H * 0.012, H * 0.07, H * 0.026, 3);
      ctx.fill();
      if (pal.floodlight > 0.3) {
        const glow = ctx.createRadialGradient(x, topY, 2, x, topY, H * 0.12);
        glow.addColorStop(0, `rgba(255,240,200,${0.55 * pal.floodlight})`);
        glow.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, topY, H * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(255,244,214,${0.55 + pal.floodlight * 0.4})`;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(x + i * H * 0.018, topY, Math.max(1.5, H * 0.0045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawInfield(camera, m, time, tau, phase, excitement = 0) {
    const g = ctx.createLinearGradient(0, m.horizonY, 0, m.trackTop);
    g.addColorStop(0, pal.infieldTop);
    g.addColorStop(1, pal.infieldBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, m.horizonY - 2, W, m.trackTop - m.horizonY + 4);

    // Trees (palm trees on the desert Dubai infield)
    const treePositions = [120, 430, 760, 1080, 1320, 3050, 3320, 3600, 3960, 4320, 4680, 5040, 5400];
    for (let i = 0; i < treePositions.length; i++) {
      const x = treePositions[i] - camera * 0.9;
      if (x < -120 || x > W + 120) continue;
      const size = H * (0.085 + (i % 3) * 0.018);
      if (isDubai) drawPalm(x, m.trackTop - H * 0.035, size * 1.15, pal.tree, pal.treeLight);
      else drawTree(x, m.trackTop - H * 0.035, size, pal.tree, pal.treeLight);
    }

    drawGrandstand(camera, m, time, tau, phase, excitement);
    drawFloodlights(camera, m);

    // Ad boards along the rail
    const labels = isArc
      ? ['ETOILE GRAND PRIX', 'LONGCHAMP', 'FRANCE', 'PRIX']
      : isDubai
        ? ['アラビアンワールドカップ', 'ARABIAN WORLD CUP', 'MEYDAN', 'DUBAI RACING CLUB', 'UAE']
        : isDirt
          ? ['蒼穹ダート', 'SOKYU DIRT', 'GRAND PRIX', 'SAND', 'DIRT RACING']
          : ['蒼穹杯', 'SKY TURF', 'GRAND PRIX', 'TURF', 'SOKYU'];
    const boardColors = isArc
      ? [['#1f3a7a', '#f6f2e8'], ['#f6f2e8', '#1f3a7a'], ['#b3202a', '#f6f2e8'], ['#1c2b4a', '#e7b84b']]
      : isDubai
        ? [['#c8102e', '#fff8e6'], ['#00732f', '#fff8e6'], ['#161616', '#e7b84b'], ['#f6f2e8', '#1c1c1c'], ['#8a5a20', '#fff6dd']]
        : [['#123c2f', '#f4efe2'], ['#f4efe2', '#123c2f'], ['#b3202a', '#f4efe2'], ['#1b2a5c', '#e7b84b'], ['#123c2f', '#e7b84b']];
    const boardH = Math.max(14, H * 0.038);
    const boardY = m.trackTop - boardH - H * 0.012;
    for (let i = 0; i < 19; i++) {
      const wx = -260 + i * 340;
      const x = wx - camera;
      if (x > W + 180 || x + 280 < -20) continue;
      const [bg, fg] = boardColors[i % boardColors.length];
      ctx.fillStyle = bg;
      roundRect(ctx, x, boardY, 280, boardH, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = `700 ${Math.max(8, boardH * 0.58)}px "Barlow Condensed", "Zen Kaku Gothic New", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i % labels.length], x + 140, boardY + boardH * 0.54);
    }

    // Hedge
    ctx.fillStyle = shade(pal.infieldBottom, -0.18);
    ctx.fillRect(0, m.trackTop - H * 0.022, W, H * 0.026);
    ctx.fillStyle = pal.treeLight;
    for (let x = -((camera * 0.98) % 26); x < W + 26; x += 26) {
      ctx.beginPath();
      ctx.arc(x, m.trackTop - H * 0.022, H * 0.011, Math.PI, 0);
      ctx.fill();
    }
  }

  // -------------------------------------------------------------------------
  // Track
  // -------------------------------------------------------------------------
  function drawTrack(camera, m) {
    if (isDirt) {
      const g = ctx.createLinearGradient(0, m.trackTop, 0, m.trackBottom);
      g.addColorStop(0, shade(pal.dirtTop, 0.18));
      g.addColorStop(0.5, pal.dirtTop);
      g.addColorStop(1, shade(pal.dirtBottom, -0.04));
      ctx.fillStyle = g;
      ctx.fillRect(0, m.trackTop, W, m.trackBottom - m.trackTop);

      // Rake lines and subtle track bands
      ctx.strokeStyle = 'rgba(255,242,216,.075)';
      ctx.lineWidth = 1;
      const bandGap = Math.max(9, H * 0.024);
      for (let y = m.trackTop + bandGap * 0.8; y < m.trackBottom; y += bandGap) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + Math.sin(camera * 0.002 + y) * 1.2);
        ctx.stroke();
      }
      // Clods and pebbles scrolling with the camera
      for (let i = 0; i < 270; i++) {
        const wx = hash01(i * 4.7 + 1.3) * 5600;
        const x = wx - camera;
        if (x < -8 || x > W + 8) continue;
        const y = m.trackTop + hash01(i * 8.9 + 2.7) * (m.trackBottom - m.trackTop);
        const rw = 1.5 + hash01(i * 2.1) * 3.5;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,236,204,.16)' : 'rgba(48,28,16,.18)';
        ctx.fillRect(x, y, rw, Math.max(1, rw * 0.45));
      }
      // Shaded strip near the inside rail
      const inner = ctx.createLinearGradient(0, m.trackTop, 0, m.trackTop + H * 0.07);
      inner.addColorStop(0, 'rgba(40,22,12,.2)');
      inner.addColorStop(1, 'rgba(40,22,12,0)');
      ctx.fillStyle = inner;
      ctx.fillRect(0, m.trackTop, W, H * 0.07);
    } else {
      const g = ctx.createLinearGradient(0, m.trackTop, 0, m.trackBottom);
      g.addColorStop(0, pal.turfTop);
      g.addColorStop(0.55, pal.turfMid);
      g.addColorStop(1, pal.turfBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, m.trackTop, W, m.trackBottom - m.trackTop);

      // Mowing stripes
      const stripeW = 150;
      const offset = -((camera % (stripeW * 2)) + stripeW * 2) % (stripeW * 2);
      for (let x = offset - stripeW * 2; x < W + stripeW * 2; x += stripeW * 2) {
        ctx.fillStyle = 'rgba(255,255,255,.045)';
        ctx.fillRect(x, m.trackTop, stripeW, m.trackBottom - m.trackTop);
        ctx.fillStyle = 'rgba(0,0,0,.035)';
        ctx.fillRect(x + stripeW, m.trackTop, stripeW, m.trackBottom - m.trackTop);
      }

      // Subtle grass flecks
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      for (let i = 0; i < 112; i++) {
        const wx = hash01(i * 5.3) * 5600;
        const x = wx - camera;
        if (x < -10 || x > W + 10) continue;
        const y = m.trackTop + hash01(i * 9.1 + 3) * (m.trackBottom - m.trackTop);
        ctx.fillRect(x, y, 2 + hash01(i) * 3, 1);
      }
    }

    // Rail
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.lineWidth = Math.max(4, H * 0.012);
    ctx.beginPath();
    ctx.moveTo(0, m.trackTop + H * 0.012);
    ctx.lineTo(W, m.trackTop + H * 0.012);
    ctx.stroke();
    ctx.strokeStyle = pal.rail;
    ctx.lineWidth = Math.max(2.5, H * 0.007);
    ctx.beginPath();
    ctx.moveTo(0, m.trackTop);
    ctx.lineTo(W, m.trackTop);
    ctx.stroke();
    const postGap = 170;
    for (let x = -((camera % postGap) + postGap) % postGap; x < W + postGap; x += postGap) {
      ctx.strokeStyle = pal.rail;
      ctx.lineWidth = Math.max(2, H * 0.005);
      ctx.beginPath();
      ctx.moveTo(x, m.trackTop);
      ctx.lineTo(x, m.trackTop + H * 0.022);
      ctx.stroke();
    }

    // Dirt / foreground strip
    const dg = ctx.createLinearGradient(0, m.trackBottom, 0, H);
    dg.addColorStop(0, isDirt ? shade(pal.dirtBottom, -0.22) : pal.dirtTop);
    dg.addColorStop(1, isDirt ? shade(pal.dirtBottom, -0.48) : pal.dirtBottom);
    ctx.fillStyle = dg;
    ctx.fillRect(0, m.trackBottom, W, H - m.trackBottom);
    ctx.strokeStyle = pal.rail;
    ctx.lineWidth = Math.max(2, H * 0.005);
    ctx.beginPath();
    ctx.moveTo(0, m.trackBottom + H * 0.008);
    ctx.lineTo(W, m.trackBottom + H * 0.008);
    ctx.stroke();
    // Foreground hedge silhouette
    ctx.fillStyle = isDirt ? 'rgba(28,16,8,.84)' : 'rgba(10,28,22,.82)';
    ctx.fillRect(0, H * 0.985, W, H * 0.015);
  }

  function drawFinishPost(fx, m, tau, time) {
    if (fx < -120 || fx > W + 120) return;
    const lineW = Math.max(10, W * 0.012);
    if (tau > 0.86) {
      const glow = 0.55 + 0.35 * Math.sin((time || 0) * 9);
      const gy = m.trackTop - H * 0.12;
      const gr = ctx.createRadialGradient(fx, gy, 4, fx, gy, H * 0.22);
      gr.addColorStop(0, `rgba(255,224,154,${0.36 * glow})`);
      gr.addColorStop(1, 'rgba(255,224,154,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(fx - H * 0.26, gy - H * 0.24, H * 0.52, H * 0.48);
    }
    // Checkered line on the turf
    const rows = 14;
    const rowH = (m.trackBottom - m.trackTop) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(250,248,240,.92)' : 'rgba(18,35,28,.85)';
        ctx.fillRect(fx - lineW / 2 + c * (lineW / 2), m.trackTop + r * rowH, lineW / 2, rowH + 0.5);
      }
    }
    // Post
    ctx.fillStyle = pal.rail;
    ctx.fillRect(fx - 3, m.trackTop - H * 0.105, 6, m.trackBottom - m.trackTop + H * 0.105);
    // Banner
    const bw = Math.max(86, W * 0.09);
    const bh = Math.max(22, H * 0.042);
    const bx = fx - bw / 2;
    const by = m.trackTop - H * 0.145;
    ctx.fillStyle = '#f8f5ec';
    roundRect(ctx, bx, by, bw, bh, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,35,28,.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Checker corners
    const sq = bh / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 === 0 ? '#14231d' : '#f8f5ec';
        ctx.fillRect(bx + i * sq, by + j * sq, sq, sq);
        ctx.fillRect(bx + bw - (i + 1) * sq, by + j * sq, sq, sq);
      }
    }
    ctx.fillStyle = '#14231d';
    ctx.font = `800 ${Math.max(12, bh * 0.62)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', fx, by + bh * 0.54);
  }

  function drawGateBack(gx, m) {
    if (gx < -160 || gx > W + 160) return;
    const topY = m.laneTop - H * 0.085;
    const bottomY = m.laneBottom + H * 0.035;
    ctx.fillStyle = pal.gate;
    ctx.fillRect(gx - 38, topY, 76, bottomY - topY);
    ctx.fillStyle = pal.gateLight;
    ctx.fillRect(gx - 42, topY, 84, Math.max(8, H * 0.018));
    ctx.fillRect(gx - 42, topY, 7, bottomY - topY);
    ctx.fillRect(gx + 35, topY, 7, bottomY - topY);
    // Stall dividers
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    for (let lane = 0; lane < n; lane++) {
      const y = laneY(lane, m) - H * 0.035;
      ctx.beginPath();
      ctx.moveTo(gx - 34, y);
      ctx.lineTo(gx + 34, y);
      ctx.stroke();
    }
    // START sign
    ctx.fillStyle = pal.sun;
    ctx.font = `800 ${Math.max(10, H * 0.024)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', gx, topY - H * 0.018);
  }

  function drawGateFront(gx, m, phase, elapsed) {
    if (gx < -160 || gx > W + 160) return;
    if (phase !== 'countdown' && !(phase === 'running' && elapsed < 0.55)) return;
    const open = phase === 'countdown' ? 0 : clamp(elapsed / 0.45, 0, 1);
    for (let lane = 0; lane < n; lane++) {
      const y = laneY(lane, m);
      const s = horseScale(lane, m);
      const stagger = (lane % 2) * 8 * m.baseScale;
      const doorW = 34 * s;
      const doorH = 82 * s;
      const dx = gx + stagger;
      const dy = y - 70 * s;
      ctx.save();
      ctx.translate(dx, dy + doorH);
      ctx.rotate(-open * 1.05);
      ctx.translate(-open * 26 * s, 0);
      ctx.globalAlpha = 1 - open * 0.82;
      ctx.fillStyle = pal.gate;
      roundRect(ctx, -doorW / 2, -doorH, doorW, doorH, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(-doorW / 2 + 3, -doorH + 4, doorW - 6, 3);
      // Number plate
      ctx.fillStyle = '#f8f5ec';
      roundRect(ctx, -doorW * 0.3, -doorH * 0.72, doorW * 0.6, doorH * 0.42, 3);
      ctx.fill();
      ctx.fillStyle = '#14231d';
      ctx.font = `800 ${Math.max(10, 24 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(horses[horseAtLane[lane]].num), 0, -doorH * 0.5);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Horse & jockey — Ver.1.1 Thoroughbred graphic update
  // -------------------------------------------------------------------------
  const going = resolveTrackCondition(race);
  const wetness = going === '不良' ? 1 : going === '重' ? 0.78 : going === '稍重' ? 0.38 : 0;
  const coatGradCache = new Map();

  function hashText(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rotatePoint(px, py, cx, cy, ang) {
    const dx = px - cx;
    const dy = py - cy;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c };
  }

  // Cached coat gradients: defined in local horse coordinates and reused every
  // frame so mobile browsers do not rebuild gradients for all eight runners.
  function coatGradient(coatIdx, coat, part) {
    const key = `${part}:${coatIdx}`;
    let g = coatGradCache.get(key);
    if (g) return g;
    if (part === 'body') {
      g = ctx.createLinearGradient(-62, -98, 44, -34);
      g.addColorStop(0, coat.light);
      g.addColorStop(0.34, coat.body);
      g.addColorStop(0.72, coat.body);
      g.addColorStop(1, coat.dark);
    } else {
      g = ctx.createLinearGradient(22, -138, 76, -66);
      g.addColorStop(0, coat.light);
      g.addColorStop(0.4, coat.body);
      g.addColorStop(1, coat.dark);
    }
    coatGradCache.set(key, g);
    return g;
  }

  function getMarkings(seed, coatIdx) {
    const roll = ((seed >>> 0) % 1000) / 1000;
    const variant = ((seed >>> 11) & 255) / 255;
    let face = 'none';
    if (coatIdx !== 5) {
      if (roll < 0.20) face = 'none';
      else if (roll < 0.43) face = 'star';
      else if (roll < 0.60) face = 'stripe';
      else if (roll < 0.76) face = 'blaze';
      else if (roll < 0.88) face = 'snip';
      else face = 'star';
    }
    const sock = (shift) => {
      if (coatIdx === 5) return null;
      const v = (seed >>> shift) & 15;
      if (v >= 6) return null;
      return {
        level: v < 2 ? 0.86 : v < 4 ? 0.64 : 0.44,
        jag: ((seed >>> (shift + 4)) & 7) / 7,
      };
    };
    return {
      face,
      variant,
      snip: roll > 0.90 && roll < 0.99,
      socks: { nh: sock(3), nf: sock(7), fh: sock(11), ff: sock(15) },
    };
  }

  // Two-bone IK: keeps the hoof planted on the ground through the stance phase
  // while giving front knees and hind hocks their correct folding direction.
  function solveLegIK(hipX, hipY, tx, ty, upper, lower, isFront) {
    let dx = tx - hipX;
    let dy = ty - hipY;
    let d = Math.hypot(dx, dy) || 0.001;
    const maxReach = upper + lower - 0.8;
    if (d > maxReach) {
      const k = maxReach / d;
      dx *= k;
      dy *= k;
      d = maxReach;
    }
    const baseAng = Math.atan2(dx, dy);
    const offAng = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1));
    const a1 = baseAng + (isFront ? offAng : -offAng);
    const kx = hipX + Math.sin(a1) * upper;
    const ky = hipY + Math.cos(a1) * upper;
    const a2 = Math.atan2((hipX + dx) - kx, (hipY + dy) - ky);
    return {
      a1, a2, kx, ky,
      fx: kx + Math.sin(a2) * lower,
      fy: ky + Math.cos(a2) * lower,
    };
  }

  function computeLegPose(p, cfg) {
    const { hipX, hipY, upper, lower, isFront, offset, swingAmp, foldAmp, stride, idle, idleX } = cfg;
    if (idle) {
      const spike = solveLegIK(hipX, hipY, hipX + (idleX || 0), -5.4, upper, lower, isFront);
      return {
        hipX, hipY, upper, lower, isFront, stance: 1,
        a1: spike.a1, a2: spike.a2, kx: spike.kx, ky: spike.ky, fx: spike.fx, fy: spike.fy,
      };
    }
    const t = p + offset;
    const freeA1 = (isFront ? 0.14 : -0.05) + Math.sin(t) * swingAmp;
    const flexRaw = 0.5 + 0.5 * Math.sin(t + 0.95);
    const freeA2 = freeA1 + (isFront ? -1 : 1) * flexRaw * flexRaw * foldAmp;
    let a1 = freeA1;
    let a2 = freeA2;
    let stance = 0;
    const tw = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (tw > Math.PI * 0.5 && tw < Math.PI * 1.5) {
      const q = (tw - Math.PI * 0.5) / Math.PI;
      stance = smooth(0, 0.11, q) * smooth(0, 0.11, 1 - q);
      if (stance > 0.001) {
        const tx = hipX + lerp(stride, -stride, q);
        const ty = -5.4;
        const ik = solveLegIK(hipX, hipY, tx, ty, upper, lower, isFront);
        a1 = lerp(freeA1, ik.a1, stance);
        a2 = lerp(freeA2, ik.a2, stance);
      }
    }
    const kx = hipX + Math.sin(a1) * upper;
    const ky = hipY + Math.cos(a1) * upper;
    const fx = kx + Math.sin(a2) * lower;
    const fy = ky + Math.cos(a2) * lower;
    return { hipX, hipY, upper, lower, isFront, stance, a1, a2, kx, ky, fx, fy };
  }

  function drawLeg(pose, coat, opts) {
    const { far = false, sock = null, sockColor = coat.sock, isFront = false } = opts;
    const upperW = isFront ? (far ? 8.4 : 9.8) : (far ? 10.6 : 12.2);
    const lowerW = isFront ? (far ? 5.0 : 6.1) : (far ? 5.4 : 6.6);
    const bodyColor = far ? coat.dark : coat.body;
    const outline = far ? 'rgba(12,8,6,.55)' : coat.outline;
    const { hipX, hipY, kx, ky, fx, fy, a2 } = pose;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark outline under-strokes keep legs readable over turf, dirt and night light.
    ctx.strokeStyle = outline;
    ctx.lineWidth = upperW + 2.3;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kx, ky);
    ctx.stroke();
    ctx.lineWidth = lowerW + 2.1;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    // Upper limb (forearm / gaskin)
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = upperW;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kx, ky);
    ctx.stroke();
    // Lower limb (cannon) with optional white sock.
    ctx.lineWidth = lowerW;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    if (sock) {
      const sx0 = kx + (fx - kx) * (1 - sock.level);
      const sy0 = ky + (fy - ky) * (1 - sock.level);
      const sx1 = kx + (fx - kx) * (1 - sock.level * 0.22 + sock.jag * 0.05);
      const sy1 = ky + (fy - ky) * (1 - sock.level * 0.22 + sock.jag * 0.05);
      ctx.strokeStyle = far ? shade(sockColor, -0.16) : sockColor;
      ctx.lineWidth = Math.max(3.6, lowerW - 0.5);
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
    }

    // Joints (knee / hock)
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(kx, ky, (isFront ? 3.0 : 3.3) + 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = far ? coat.dark : shade(coat.body, -0.08);
    ctx.beginPath();
    ctx.arc(kx, ky, isFront ? 3.0 : 3.3, 0, Math.PI * 2);
    ctx.fill();

    // Muscle sheen along the near-side upper limb.
    if (!far) {
      ctx.strokeStyle = coat.sheen;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hipX + 2.2, hipY + 3);
      ctx.lineTo(kx + 1.8, ky - 1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Fetlock, pastern and hoof
    const pasternX = fx + Math.sin(a2) * 2.2;
    const pasternY = fy + Math.cos(a2) * 2.2;
    ctx.strokeStyle = outline;
    ctx.lineWidth = lowerW * 0.72 + 1.8;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(pasternX, pasternY);
    ctx.stroke();
    ctx.strokeStyle = sock ? (far ? shade(sockColor, -0.16) : sockColor) : bodyColor;
    ctx.lineWidth = lowerW * 0.72;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(pasternX, pasternY);
    ctx.stroke();

    ctx.save();
    ctx.translate(pasternX, pasternY);
    ctx.rotate(-a2);
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-3.3, -0.4);
    ctx.lineTo(2.9, -0.4);
    ctx.lineTo(4.1, 2.9);
    ctx.lineTo(-3.5, 2.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = coat.hoof;
    ctx.beginPath();
    ctx.moveTo(-2.7, 0);
    ctx.lineTo(2.4, 0);
    ctx.lineTo(3.3, 2.4);
    ctx.lineTo(-2.9, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,215,.22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2.2, 0.5);
    ctx.lineTo(2.0, 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Footfall soil effects: light particle counts, no per-particle gradients.
  function drawGroundEffects(seed, p, poses, opts, layer) {
    if (!opts.running) return;
    const excitement = clamp(opts.intensity ?? 0.35, 0, 1.4);
    const boost = clamp(opts.boost || 0, 0, 1);
    const power = clamp(0.65 + excitement * 0.35 + boost * 0.25 + (opts.finalDrive ? 0.12 : 0), 0, 1.35);
    const hind = poses.nearHind.stance > 0.18 ? poses.nearHind : poses.farHind;
    const kickX = hind.fx - 4;
    const kickY = Math.min(-1, hind.fy + 4);
    ctx.save();
    ctx.lineCap = 'round';

    if (layer === 'back') {
      if (isDirt) {
        // Thin dust haze trailing behind the pack.
        const puffs = 5;
        for (let k = 0; k < puffs; k++) {
          const u = ((p * 0.17 + k / puffs) % 1);
          const drift = ((seed >>> ((k % 4) * 4)) & 7) / 7;
          const px = -46 - u * (76 + drift * 26);
          const py = -6 - u * (13 + drift * 9) + Math.sin(p * 0.7 + k * 1.3) * 2 * u;
          const r = 5 + u * (14 + 7 * Math.min(1, excitement));
          const fade = (1 - u) * (1 - u) * power;
          if (wetness > 0.55) {
            ctx.fillStyle = 'rgba(104,82,62,.34)';
            ctx.globalAlpha = fade * 0.9;
          } else {
            ctx.fillStyle = pal.dust;
            ctx.globalAlpha = fade * 1.15;
          }
          ctx.beginPath();
          ctx.ellipse(px, py, r * 1.45, r * 0.68, -0.08, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else if (isDirt) {
      // Dirt clods kicked up from the hind hooves.
      const clods = 6;
      for (let k = 0; k < clods; k++) {
        const u = ((p * 0.33 + k * 0.19) % 1);
        const drift = ((seed >>> ((k % 4) * 3 + 2)) & 7) / 7;
        const cx = kickX - u * (26 + drift * 22 + boost * 8);
        const cy = kickY - Math.sin(u * Math.PI) * (9 + drift * 11 + boost * 5) - u * u * 5;
        const size = 1.8 + drift * 1.8 + wetness * 0.8;
        ctx.fillStyle = wetness > 0.55
          ? (k % 2 ? 'rgba(54,39,27,.78)' : 'rgba(78,58,42,.72)')
          : (k % 3 === 0 ? 'rgba(58,35,18,.72)' : 'rgba(112,76,44,.7)');
        ctx.globalAlpha = (1 - u) * 0.82 * Math.min(1.1, power);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(u * 6 + k);
        ctx.fillRect(-size, -size * 0.55, size * 2, size * 1.1);
        ctx.restore();
      }
      // Wet / heavy going: muddy spray and a low splash arc.
      if (wetness > 0.05) {
        const drops = Math.round(2 + wetness * 4);
        for (let k = 0; k < drops; k++) {
          const u = ((p * 0.41 + k * 0.27) % 1);
          const dx = kickX - 5 - u * (22 + wetness * 16);
          const dy = kickY - 2 - Math.sin(u * Math.PI) * (8 + wetness * 10);
          ctx.fillStyle = wetness > 0.5 ? 'rgba(58,43,30,.62)' : 'rgba(196,216,224,.48)';
          ctx.globalAlpha = (1 - u) * (0.5 + wetness * 0.35);
          ctx.beginPath();
          ctx.arc(dx, dy, 1.1 + wetness * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = wetness > 0.5 ? 'rgba(86,64,44,.55)' : 'rgba(206,228,234,.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(kickX + 2, kickY + 3, 9 + wetness * 6, 3 + wetness * 1.8, -0.15, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      // Turf clippings kicked backward by the hooves.
      const clips = 6;
      for (let k = 0; k < clips; k++) {
        const u = ((p * 0.30 + k * 0.21) % 1);
        const drift = ((seed >>> ((k % 4) * 3)) & 7) / 7;
        const cx = kickX + drift * 8 - u * (24 + drift * 18 + boost * 8);
        const cy = kickY - Math.sin(u * Math.PI) * (8 + drift * 10 + boost * 4) - u * u * 4;
        const len = 3.2 + drift * 3.2;
        ctx.fillStyle = k % 3 === 0 ? 'rgba(118,172,86,.78)' : k % 3 === 1 ? 'rgba(76,132,64,.76)' : 'rgba(52,101,54,.72)';
        ctx.globalAlpha = (1 - u) * 0.7 * Math.min(1.1, power);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(u * 5.5 + k * 0.9);
        ctx.fillRect(-len, -0.9, len * 2, 1.8);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      // Slightly heavy to bad turf: dew / mud splash at the hoof.
      if (wetness > 0.05) {
        const drops = Math.round(2 + wetness * 4);
        for (let k = 0; k < drops; k++) {
          const u = ((p * 0.39 + k * 0.29) % 1);
          const dx = kickX - 4 - u * (18 + wetness * 14);
          const dy = kickY - 1 - Math.sin(u * Math.PI) * (8 + wetness * 9);
          ctx.fillStyle = wetness > 0.55
            ? (k % 2 ? 'rgba(70,52,34,.62)' : 'rgba(205,226,232,.5)')
            : 'rgba(210,232,236,.5)';
          ctx.globalAlpha = (1 - u) * (0.45 + wetness * 0.35);
          ctx.beginPath();
          ctx.arc(dx, dy, 1 + wetness * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = wetness > 0.55 ? 'rgba(92,72,46,.5)' : 'rgba(214,236,240,.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(kickX + 2, kickY + 3, 8 + wetness * 5, 2.5 + wetness * 1.6, -0.12, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawTail(coat, p, bob, flow) {
    const anchorX = -55;
    const anchorY = -77 + bob;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 0; k < 5; k++) {
      const w = Math.sin(p * 1.15 + k * 0.72) * (2.4 + flow * 4.2);
      const lag = k * 0.08;
      const sx = anchorX - k * 1.2;
      const sy = anchorY + k * 1.2;
      const c1x = sx - 15 - flow * 7;
      const c1y = sy - 4 - flow * 5 + w * 0.35;
      const c2x = sx - 34 - flow * 17;
      const c2y = sy + lerp(12, -flow * 11, flow) + w * 0.8 - lag * 4;
      const ex = sx - 48 - flow * 22 - k * 1.2;
      const ey = sy + lerp(40, -flow * 8, flow) + w * 1.15 + k * 2.6;
      ctx.strokeStyle = 'rgba(14,9,7,.35)';
      ctx.lineWidth = (6.4 - k * 0.95) + 2;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.stroke();
      ctx.strokeStyle = coat.mane;
      ctx.lineWidth = 6.4 - k * 0.95;
      ctx.globalAlpha = 0.96 - k * 0.08;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.stroke();
      if (k < 2) {
        ctx.strokeStyle = coat.sheen;
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.26;
        ctx.beginPath();
        ctx.moveTo(sx - 2, sy - 2);
        ctx.bezierCurveTo(c1x - 2, c1y - 2, c2x - 2, c2y - 2, ex + 3, ey - 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawMane(coat, p, bob, flow) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const beads = 8;
    for (let k = 0; k < beads; k++) {
      const u = k / (beads - 1);
      const baseX = 27 + u * 45;
      const baseY = -89 - u * 44 - 1.5 * Math.sin(u * Math.PI) + bob;
      // Crest top sits slightly left of the neck centre line.
      const bx = baseX - 2 - u * 2;
      const by = baseY - 8 - u * 2;
      const wave = Math.sin(p * 1.35 + k * 0.85) * (1.6 + flow * 3.0);
      const len = (9 + u * 5) + flow * 13;
      const tipX = bx - len * (0.45 + flow * 0.65);
      const tipY = by + lerp(12, 5, flow) + wave;
      const ctrlX = bx - len * (0.08 + flow * 0.25) + wave * 0.4;
      const ctrlY = by + lerp(8, -1, flow);
      ctx.strokeStyle = 'rgba(14,9,7,.35)';
      ctx.lineWidth = (5.0 - u * 1.5) + 1.7;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = coat.mane;
      ctx.lineWidth = 5.0 - u * 1.5;
      ctx.globalAlpha = 0.97;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }
    // Soft sheen strands over the crest
    ctx.strokeStyle = coat.sheen;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, -106 + bob);
    ctx.bezierCurveTo(42, -121 + bob, 55, -131 + bob, 67, -136 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawHeadGear(gearId, silks, coat, p) {
    const capColor = silks.cap || '#2a4a3e';
    const bodyColor = silks.body || '#2f7fd1';
    const capDark = shade(capColor, -0.35);
    ctx.lineJoin = 'round';

    if (gearId === 'hood') {
      // メンコ: fitted hood covering the ears and forehead, eye left open.
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.beginPath();
      ctx.moveTo(-25, 1);
      ctx.quadraticCurveTo(-7, 9, 11, 15);
      ctx.lineTo(8, 19);
      ctx.quadraticCurveTo(-9, 13, -26, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = capColor;
      ctx.beginPath();
      ctx.moveTo(-23, -2);
      ctx.bezierCurveTo(-25, -16, -21, -28, -15, -35);
      ctx.bezierCurveTo(-12, -39, -8, -36, -6, -31);
      ctx.bezierCurveTo(-3, -38, 2, -39, 5, -33);
      ctx.bezierCurveTo(13, -33, 21, -26, 23, -14);
      ctx.bezierCurveTo(23, -11, 20, -9, 16, -10);
      ctx.bezierCurveTo(10, -14, 2, -15, -4, -9);
      ctx.bezierCurveTo(-8, -5, -12, -1, -18, 2);
      ctx.bezierCurveTo(-21, 2, -23, 0, -23, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = capDark;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-16, -24);
      ctx.quadraticCurveTo(-7, -33, 2, -29);
      ctx.stroke();
      ctx.strokeStyle = shade(capColor, 0.25);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-19, -6);
      ctx.quadraticCurveTo(-9, -13, 4, -15);
      ctx.stroke();
      // Chin strap
      ctx.strokeStyle = '#3a2518';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.quadraticCurveTo(2, 12, 14, 19);
      ctx.stroke();
    } else if (gearId === 'blinkers') {
      // ブリンカー: eye cups and head strap.
      ctx.strokeStyle = '#2a1d15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-17, -14);
      ctx.quadraticCurveTo(-2, -19, 10, -15);
      ctx.stroke();
      ctx.fillStyle = '#241b16';
      ctx.beginPath();
      ctx.ellipse(3, -11, 9.4, 8.6, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = shade(capColor, -0.15);
      ctx.beginPath();
      ctx.ellipse(3, -11, 6.4, 5.6, -0.18, 0, Math.PI * 2);
      ctx.fill();
      // Forward opening leaves the front of the eye visible.
      ctx.fillStyle = 'rgba(12,9,8,.88)';
      ctx.beginPath();
      ctx.ellipse(10.5, -10.5, 3.2, 4.6, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath();
      ctx.arc(11.2, -11.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(2.5, -12, 5.2, Math.PI * 1.05, Math.PI * 1.65);
      ctx.stroke();
      // Lower strap
      ctx.strokeStyle = '#2a1d15';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.quadraticCurveTo(6, 8, 13, 15);
      ctx.stroke();
    } else if (gearId === 'cheekpieces') {
      // チークピーシーズ: leather discs on the cheek straps behind the eye.
      ctx.fillStyle = '#2a211b';
      ctx.beginPath();
      ctx.ellipse(-1.5, 2.5, 6.4, 9.2, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e7ddc8';
      ctx.beginPath();
      ctx.ellipse(-1.5, 2.5, 3.6, 6.2, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,45,32,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3.6, -1.2);
      ctx.quadraticCurveTo(0.4, 4.4, -1.2, 8.2);
      ctx.stroke();
      ctx.strokeStyle = '#2a211b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9, 5);
      ctx.quadraticCurveTo(0, 10, 9, 15);
      ctx.stroke();
      ctx.fillStyle = capColor;
      ctx.beginPath();
      ctx.arc(-1.5, 2.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (gearId === 'shadowroll') {
      // シャドーロール: thick fleece roll over the nose bridge.
      ctx.strokeStyle = '#2a1d15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 6);
      ctx.quadraticCurveTo(6, 8, 17, 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,30,22,.28)';
      ctx.beginPath();
      ctx.ellipse(27.5, 12.5, 15, 6.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#efe8d9';
      ctx.beginPath();
      ctx.moveTo(15, -2);
      ctx.bezierCurveTo(22, -5, 32, -2, 41, 5);
      ctx.bezierCurveTo(43, 8, 42, 12, 38, 13);
      ctx.bezierCurveTo(30, 8, 22, 5, 15, 4);
      ctx.bezierCurveTo(13, 2, 13, 0, 15, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#675c4c';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(28, 1, 37, 7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,108,90,.55)';
      ctx.lineWidth = 0.9;
      for (let k = 0; k < 4; k++) {
        const fx = 19 + k * 4.5;
        const fy = 3 + k * 1.3;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 2.2);
        ctx.lineTo(fx + 1.8, fy + 1.6);
        ctx.stroke();
      }
    }
  }

  function drawHead(horse, coat, marks, silks, gearId, coatIdx, bob, p, flow) {
    // Ears sit behind the head silhouette.
    const earPath = (a, b, c, d, e, f) => {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo(c, d, e, f);
      ctx.closePath();
    };
    ctx.fillStyle = coat.body;
    ctx.strokeStyle = coat.outline;
    ctx.lineWidth = 1.4;
    earPath(-14, -16, -24, -35, -3, -19);
    ctx.fill();
    ctx.stroke();
    earPath(-2, -18, 3, -39, 10, -15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.55;
    earPath(-12, -18, -19, -31, -5, -19);
    ctx.fill();
    earPath(0, -20, 3, -33, 7, -17);
    ctx.fill();
    ctx.globalAlpha = 1;

    const headPath = () => {
      ctx.beginPath();
      ctx.moveTo(-19, -6);
      ctx.bezierCurveTo(-15, -17, -3, -22, 9, -17);
      ctx.bezierCurveTo(16, -14, 20, -8, 22, -1);
      ctx.bezierCurveTo(28, 4, 36, 8, 43, 12);
      ctx.bezierCurveTo(46, 15, 46, 20, 42, 23);
      ctx.bezierCurveTo(36, 27, 27, 25, 20, 21);
      ctx.bezierCurveTo(12, 18, 4, 15, -4, 11);
      ctx.bezierCurveTo(-12, 8, -19, 3, -20, -2);
      ctx.closePath();
    };
    // Refined Thoroughbred head with a clean jaw line and tapered muzzle.
    ctx.fillStyle = coat.body;
    headPath();
    ctx.fill();
    // Forehead / cheek plane highlight
    ctx.save();
    headPath();
    ctx.clip();
    ctx.fillStyle = coat.light;
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.ellipse(0, -12, 17, 9, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.moveTo(-19, 2);
    ctx.bezierCurveTo(-6, 12, 12, 20, 28, 24);
    ctx.lineTo(38, 27);
    ctx.bezierCurveTo(22, 31, 4, 21, -21, 6);
    ctx.closePath();
    ctx.fill();
    // White face markings (流星 / 鼻白), deterministic per horse identity.
    ctx.fillStyle = coatIdx === 5 ? 'rgba(255,255,255,.55)' : '#f4efe4';
    ctx.globalAlpha = 0.94;
    const v = marks.variant;
    if (marks.face === 'star') {
      ctx.beginPath();
      ctx.ellipse(1.5 + v * 2, -14.5, 3.4 + v * 2.2, 2.8 + v * 1.2, -0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (marks.face === 'stripe') {
      ctx.beginPath();
      ctx.moveTo(-1, -19);
      ctx.quadraticCurveTo(5 + v * 2, -11, 13, -3);
      ctx.quadraticCurveTo(15, 0, 13, 2);
      ctx.quadraticCurveTo(5, -5, -3 + v * 2, -15);
      ctx.closePath();
      ctx.fill();
    } else if (marks.face === 'blaze') {
      ctx.beginPath();
      ctx.moveTo(-4, -19);
      ctx.bezierCurveTo(3, -17, 8, -11, 13, -5);
      ctx.bezierCurveTo(20, 1, 28, 8, 36, 13);
      ctx.bezierCurveTo(33, 15, 29, 15, 25, 13);
      ctx.bezierCurveTo(16, 8, 8, 1, 0, -6);
      ctx.bezierCurveTo(-5, -11, -7, -15, -4, -19);
      ctx.closePath();
      ctx.fill();
    } else if (marks.face === 'snip') {
      ctx.beginPath();
      ctx.ellipse(38, 17.5, 3.4 + v * 1.8, 2.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    if (marks.snip && marks.face !== 'snip' && marks.face !== 'blaze') {
      ctx.beginPath();
      ctx.ellipse(39, 18, 2.8 + v, 2.1, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    // Muzzle (soft, rounded)
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = coat.muzzle || coat.dark;
    ctx.beginPath();
    ctx.moveTo(26, 14);
    ctx.bezierCurveTo(33, 9, 43, 11, 46, 16);
    ctx.bezierCurveTo(48, 20, 44, 25, 36, 25);
    ctx.bezierCurveTo(29, 25, 24, 20, 26, 14);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // Nostril flare with breathing rhythm
    const flare = 1 + 0.12 * Math.sin(p * 2);
    ctx.fillStyle = '#18110d';
    ctx.beginPath();
    ctx.ellipse(39.5, 17, 2.4 * flare, 1.35 * flare, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,235,220,.25)';
    ctx.beginPath();
    ctx.arc(38.8, 16.3, 0.8, 0, Math.PI * 2);
    ctx.fill();
    // Mouth / chin line
    ctx.strokeStyle = coat.dark;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(29, 23);
    ctx.quadraticCurveTo(35, 22.5, 41, 23.5);
    ctx.stroke();
    ctx.restore();

    // Head outline after clipped shading and markings.
    ctx.strokeStyle = coat.outline;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.85;
    headPath();
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Alert dark eye with a highlight
    ctx.fillStyle = '#15120f';
    ctx.beginPath();
    ctx.moveTo(5, -10.5);
    ctx.quadraticCurveTo(9.5, -14, 15, -10.5);
    ctx.quadraticCurveTo(12, -6.2, 7.2, -7.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eee8d9';
    ctx.beginPath();
    ctx.arc(10.8, -10.4, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(4.5, -13);
    ctx.quadraticCurveTo(10, -16, 16, -12.5);
    ctx.stroke();

    // Cheek plane / facial crest line
    ctx.strokeStyle = coat.dark;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(4, 8, 17, 12);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Bridle: brow band, cheek strap, noseband, bit ring
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const leather = '#3a2518';
    const leatherHi = '#73543a';
    ctx.strokeStyle = leather;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-17, -12);
    ctx.quadraticCurveTo(-10, 3, 8, 14);
    ctx.quadraticCurveTo(18, 17, 29, 14);
    ctx.moveTo(-15, -15);
    ctx.quadraticCurveTo(0, -18, 11, -14);
    ctx.moveTo(12, 1);
    ctx.bezierCurveTo(21, -1, 31, 4, 38, 11);
    ctx.moveTo(-10, 5);
    ctx.quadraticCurveTo(-2, 13, 8, 17);
    ctx.stroke();
    ctx.strokeStyle = leatherHi;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(-15, -11);
    ctx.quadraticCurveTo(-8, 3, 8, 13);
    ctx.moveTo(-13, -15);
    ctx.quadraticCurveTo(0, -17, 10, -14);
    ctx.moveTo(14, 2);
    ctx.bezierCurveTo(22, 1, 31, 5, 37, 11);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Reins attach at the bit ring
    ctx.strokeStyle = '#c9c4b6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(29, 14, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2b1c13';
    ctx.beginPath();
    ctx.arc(29, 14, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Flowing forelock over the forehead
    ctx.strokeStyle = coat.mane;
    ctx.lineWidth = 3.4;
    const ffWave = Math.sin(p * 1.25) * (1 + flow * 1.6);
    ctx.beginPath();
    ctx.moveTo(1, -24);
    ctx.bezierCurveTo(-4 - flow * 3, -30, -10 - flow * 4, -27 + ffWave, -10 - flow * 7, -18 + ffWave * 0.5);
    ctx.stroke();

    // Gear tied to the existing 馬具 system (safe fallback to normal bridle).
    drawHeadGear(gearId, silks, coat, p);
  }

  function drawNeck(coat, coatIdx, bob, p, flow) {
    const neckPath = () => {
      ctx.beginPath();
      ctx.moveTo(24, -88 + bob);
      ctx.bezierCurveTo(34, -108 + bob, 48, -124 + bob, 66, -134 + bob);
      ctx.bezierCurveTo(74, -138 + bob, 80, -135 + bob, 82, -128 + bob);
      ctx.bezierCurveTo(78, -116 + bob, 70, -102 + bob, 62, -88 + bob);
      ctx.bezierCurveTo(56, -76 + bob, 48, -68 + bob, 40, -64 + bob);
      ctx.bezierCurveTo(34, -70 + bob, 26, -80 + bob, 24, -88 + bob);
      ctx.closePath();
    };
    ctx.fillStyle = coatGradient(coatIdx, coat, 'neck');
    neckPath();
    ctx.fill();
    ctx.save();
    neckPath();
    ctx.clip();
    // Shaded throat / underside
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(58, -84 + bob);
    ctx.bezierCurveTo(68, -99 + bob, 76, -115 + bob, 82, -127 + bob);
    ctx.lineTo(75, -128 + bob);
    ctx.bezierCurveTo(67, -110 + bob, 58, -94 + bob, 48, -76 + bob);
    ctx.closePath();
    ctx.fill();
    // Crest highlight
    ctx.strokeStyle = coat.sheen;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, -102 + bob);
    ctx.bezierCurveTo(42, -117 + bob, 54, -128 + bob, 68, -134 + bob);
    ctx.stroke();
    // Muscle line along the neck
    ctx.strokeStyle = coat.dark;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(41, -88 + bob);
    ctx.bezierCurveTo(50, -102 + bob, 60, -115 + bob, 72, -123 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = coat.outline;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.8;
    neckPath();
    ctx.stroke();
    ctx.globalAlpha = 1;
    void p;
    void flow;
  }

  function drawBody(coat, coatIdx, seed, bob) {
    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(27, -90 + bob);
      ctx.bezierCurveTo(9, -93 + bob, -13, -92 + bob, -34, -89 + bob);
      ctx.bezierCurveTo(-48, -88 + bob, -60, -82 + bob, -65, -70 + bob);
      ctx.bezierCurveTo(-69, -60 + bob, -64, -49 + bob, -54, -44 + bob);
      ctx.bezierCurveTo(-47, -40 + bob, -39, -39 + bob, -31, -40 + bob);
      ctx.bezierCurveTo(-18, -38 + bob, 2, -37 + bob, 20, -39 + bob);
      ctx.bezierCurveTo(34, -40 + bob, 44, -43 + bob, 50, -49 + bob);
      ctx.bezierCurveTo(58, -55 + bob, 62, -66 + bob, 58, -75 + bob);
      ctx.bezierCurveTo(55, -83 + bob, 44, -90 + bob, 27, -90 + bob);
      ctx.closePath();
    };
    ctx.fillStyle = coatGradient(coatIdx, coat, 'body');
    bodyPath();
    ctx.fill();
    ctx.save();
    bodyPath();
    ctx.clip();
    // Belly & flank shading
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.moveTo(-56, -48 + bob);
    ctx.bezierCurveTo(-38, -35 + bob, -8, -32 + bob, 20, -35 + bob);
    ctx.bezierCurveTo(36, -36 + bob, 50, -43 + bob, 58, -52 + bob);
    ctx.lineTo(58, -66 + bob);
    ctx.bezierCurveTo(46, -49 + bob, 24, -44 + bob, 0, -44 + bob);
    ctx.bezierCurveTo(-24, -44 + bob, -42, -47 + bob, -56, -54 + bob);
    ctx.closePath();
    ctx.fill();
    // Shoulder & haunch muscle shadows
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.moveTo(38, -86 + bob);
    ctx.bezierCurveTo(48, -78 + bob, 52, -62 + bob, 48, -48 + bob);
    ctx.bezierCurveTo(42, -54 + bob, 36, -70 + bob, 31, -82 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-50, -82 + bob);
    ctx.bezierCurveTo(-62, -72 + bob, -62, -56 + bob, -52, -45 + bob);
    ctx.bezierCurveTo(-48, -58 + bob, -44, -72 + bob, -38, -82 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Back / croup sheen and specular highlight (cached palette colors only)
    ctx.fillStyle = coat.light;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.moveTo(-52, -86 + bob);
    ctx.bezierCurveTo(-34, -92 + bob, -12, -93 + bob, 12, -90 + bob);
    ctx.bezierCurveTo(28, -88 + bob, 38, -84 + bob, 48, -78 + bob);
    ctx.bezierCurveTo(32, -85 + bob, 10, -85 + bob, -12, -84 + bob);
    ctx.bezierCurveTo(-28, -83 + bob, -42, -82 + bob, -52, -86 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = coat.sheen;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-50, -82 + bob);
    ctx.bezierCurveTo(-34, -89 + bob, -12, -91 + bob, 8, -89 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-52, -70 + bob, 14, Math.PI * 0.75, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(42, -78 + bob, 12, Math.PI * 1.15, Math.PI * 1.68);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle coat dapples (stronger on grey coats)
    const dappleAlpha = coat.dapple ? 0.26 : 0.12;
    ctx.fillStyle = coat.light;
    for (let i = 0; i < 6; i++) {
      const dx = -36 + i * 11.5 + (((seed >>> (i * 3 + 1)) & 7) - 3) * 1.2;
      const dy = -70 - (i % 3) * 5 + bob + (((seed >>> (i * 4 + 2)) & 3) - 1.5);
      ctx.globalAlpha = dappleAlpha * (0.7 + ((seed >>> (i + 5)) & 3) * 0.1);
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2 + (i % 2) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Fine muscle definition lines
    ctx.strokeStyle = coat.dark;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-44, -60 + bob);
    ctx.quadraticCurveTo(-52, -53 + bob, -48, -45 + bob);
    ctx.moveTo(34, -78 + bob);
    ctx.quadraticCurveTo(42, -66 + bob, 40, -54 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    // Clear contour for visibility against all backgrounds
    ctx.strokeStyle = coat.outline;
    ctx.lineWidth = 1.7;
    ctx.globalAlpha = 0.82;
    bodyPath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawTack(silks, horse, bob) {
    // Girth strap wrapping the barrel
    ctx.fillStyle = '#4a2f1e';
    ctx.strokeStyle = '#2a1a11';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-7, -86 + bob);
    ctx.bezierCurveTo(0, -70 + bob, 4, -54 + bob, 6, -41 + bob);
    ctx.lineTo(13, -42 + bob);
    ctx.bezierCurveTo(11, -56 + bob, 7, -72 + bob, 2, -88 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9a45c';
    roundRect(ctx, 4.5, -56 + bob, 7, 5, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(7, -54 + bob, 2, 2);

    // Number cloth (ゼッケン) — keep the number large and uncluttered.
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    roundRect(ctx, -17.5, -85.5 + bob, 35, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#f8f5ec';
    roundRect(ctx, -19, -87 + bob, 35, 28, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,25,20,.32)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = silks.body || '#2f7fd1';
    ctx.fillRect(-15, -63.5 + bob, 27, 3.2);
    ctx.fillStyle = 'rgba(15,25,20,.08)';
    ctx.fillRect(-18, -87 + bob, 33, 4);
    ctx.fillStyle = '#14231d';
    ctx.font = '900 22px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(horse.num ?? ''), -1.5, -72 + bob);

    // Saddle pad
    ctx.fillStyle = '#2b211a';
    roundRect(ctx, -20, -97 + bob, 44, 16, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(231,184,75,.78)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Leather saddle flap and seat with sheen
    ctx.fillStyle = '#5d3c25';
    ctx.strokeStyle = '#2f1c10';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -95 + bob);
    ctx.bezierCurveTo(-6, -101 + bob, 7, -100 + bob, 16, -93 + bob);
    ctx.bezierCurveTo(19, -85 + bob, 12, -78 + bob, 2, -78 + bob);
    ctx.bezierCurveTo(-8, -78 + bob, -14, -85 + bob, -14, -95 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,180,.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, -93 + bob);
    ctx.quadraticCurveTo(2, -98 + bob, 12, -92 + bob);
    ctx.stroke();
    // Saddle stitching
    ctx.strokeStyle = 'rgba(240,220,180,.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-10, -83 + bob);
    ctx.quadraticCurveTo(2, -80 + bob, 12, -84 + bob);
    ctx.stroke();
    // Stirrup leather (iron drawn after the jockey boot)
    ctx.strokeStyle = '#3a2518';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(1, -84 + bob);
    ctx.quadraticCurveTo(10, -74 + bob, 19, -63 + bob);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,225,180,.22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(2, -84 + bob);
    ctx.quadraticCurveTo(11, -74 + bob, 20, -63 + bob);
    ctx.stroke();
  }

  function drawJockey(horse, silks, coat, p, bob, opts, bitPoint) {
    const boost = clamp(opts.boost || 0, 0, 1);
    const finalDrive = !!opts.finalDrive;
    const whipping = !!opts.whipping;
    const exhausted = !!opts.exhausted;
    const drivePower = clamp((finalDrive ? 0.72 : 0) + boost * 0.45 + (whipping ? 0.18 : 0), 0, 1.15);
    const wave = Math.sin(p);
    const wave2 = Math.sin(p + Math.PI * 0.5);
    const bodyColor = silks.body || '#2f7fd1';
    const sleeveColor = silks.sleeve || '#f6f1e4';
    const capColor = silks.cap || '#e7b84b';
    const farSleeve = shade(sleeveColor, -0.16);
    const skin = '#f0d9c2';
    const hipX = -2;
    const hipY = -91 + bob;
    const shX = 23 + drivePower * 3.0 * wave - (exhausted ? 1.5 : 0);
    const shY = -111.5 + bob + drivePower * 2.4 * wave2 - (exhausted ? 1.8 : 0);
    const headX = shX + 10.5 + drivePower * 0.8 * wave;
    const headY = shY - 9.5 + drivePower * 1.0 * wave2;

    const limb = (x1, y1, x2, y2, x3, y3, color, width) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15,20,16,.36)';
      ctx.lineWidth = width + 1.9;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    };

    // Far-side jockey leg (slightly shaded)
    limb(hipX + 4, hipY + 2, 8, -83 + bob, 12, -73 + bob, '#d9d4c8', 7.2);
    limb(12, -73 + bob, 14.5, -66 + bob, 19, -61.5 + bob, '#171514', 6.0);

    // ---- Far arm / whip -------------------------------------------------
    const whipCycle = ((p / (Math.PI * 2)) % 3.2);
    const whipSwing = whipping && whipCycle < 0.52
      ? Math.sin((whipCycle / 0.52) * Math.PI)
      : 0;
    if (whipping) {
      const elbowX = shX - 10 - whipSwing * 2;
      const elbowY = shY - 5 + whipSwing * 4;
      const handX = shX - 5 + whipSwing * 7;
      const handY = shY - 19 + whipSwing * 9;
      limb(shX - 2, shY - 1, elbowX, elbowY, handX, handY, farSleeve, 7.2);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Whip arc
      const tipX = handX - 15 - whipSwing * 26;
      const tipY = handY - 23 + whipSwing * 50;
      const ctrlX = handX - 17 - whipSwing * 11;
      const ctrlY = handY - 14 + whipSwing * 21;
      if (whipSwing > 0.12 && whipSwing < 0.96) {
        ctx.strokeStyle = 'rgba(255,240,205,.24)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(handX - 10, handY - 23);
        ctx.quadraticCurveTo(ctrlX - 8, ctrlY - 12, tipX, tipY);
        ctx.stroke();
      }
      ctx.strokeStyle = '#2a1c14';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(handX + 2, handY + 1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
      // Whip handle and tip
      ctx.strokeStyle = '#4a2f1e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(handX + 2, handY + 1);
      ctx.lineTo(handX - 4, handY - 5);
      ctx.stroke();
      ctx.fillStyle = '#e7b84b';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const elbowX = shX + 4 + drivePower * 1.5 * wave;
      const elbowY = shY + 1 + drivePower * 1.2 * wave2;
      const handX = shX + 21 + drivePower * 3 * wave;
      const handY = shY + 8 + drivePower * 2.2 * wave2;
      limb(shX - 2, shY + 1, elbowX, elbowY, handX, handY, farSleeve, 7.0);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- Torso in the silks colours and pattern -------------------------
    const torsoPath = () => {
      ctx.beginPath();
      ctx.moveTo(hipX - 9, hipY + 2);
      ctx.bezierCurveTo(hipX - 6, hipY - 10, shX - 14, shY - 6, shX - 6, shY - 6);
      ctx.bezierCurveTo(shX + 2, shY - 5, shX + 8, shY + 1, shX + 6, shY + 7);
      ctx.bezierCurveTo(shX - 2, shY + 11, hipX + 4, hipY + 13, hipX - 9, hipY + 2);
      ctx.closePath();
    };
    ctx.fillStyle = bodyColor;
    torsoPath();
    ctx.fill();
    ctx.save();
    torsoPath();
    ctx.clip();
    ctx.fillStyle = sleeveColor;
    if (silks.pattern === 'stripes') {
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(hipX - 10 + i * 8.5, shY - 20, 4.5, hipY - shY + 38);
      }
    } else if (silks.pattern === 'hoops') {
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(hipX - 19, hipY - 5 - i * 8, 64, 3.8);
      }
    } else if (silks.pattern === 'sash') {
      ctx.beginPath();
      ctx.moveTo(hipX - 8, hipY + 7);
      ctx.lineTo(shX - 8, shY - 6);
      ctx.lineTo(shX + 1, shY - 5);
      ctx.lineTo(hipX + 3, hipY + 12);
      ctx.closePath();
      ctx.fill();
    } else if (silks.pattern === 'diamonds') {
      const diamond = (cx, cy, r) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.8, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.8, cy);
        ctx.closePath();
        ctx.fill();
      };
      diamond(hipX + 4, hipY - 4, 4.8);
      diamond(hipX + 13, hipY - 11, 4.8);
      diamond(shX - 5, shY + 1, 4.6);
      diamond(shX - 12, shY - 6, 4.2);
    } else if (silks.pattern === 'check') {
      const sq = 7.4;
      ctx.fillRect(hipX - 4, hipY - 4, sq, sq);
      ctx.fillRect(hipX + 4, hipY - 12, sq, sq);
      ctx.fillRect(hipX - 4, hipY - 20, sq, sq);
      ctx.fillRect(hipX + 10, hipY - 8, sq, sq);
      ctx.fillRect(hipX + 10, hipY - 24, sq, sq);
      ctx.fillRect(hipX - 4, hipY - 34, sq, sq);
    }
    // Cloth shading and directional highlight
    ctx.fillStyle = shade(bodyColor, -0.22);
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(hipX - 9, hipY + 2);
    ctx.bezierCurveTo(hipX - 1, hipY + 9, shX - 4, shY + 9, shX + 6, shY + 7);
    ctx.lineTo(shX + 2, shY + 12);
    ctx.bezierCurveTo(hipX + 2, hipY + 16, hipX - 9, hipY + 7, hipX - 12, hipY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = shade(bodyColor, 0.34);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(hipX - 4, hipY - 9);
    ctx.bezierCurveTo(hipX + 2, hipY - 15, shX - 12, shY - 3, shX - 4, shY - 4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = 'rgba(15,25,20,.4)';
    ctx.lineWidth = 1.4;
    torsoPath();
    ctx.stroke();
    // Tail of the silk / lower back fold
    ctx.strokeStyle = 'rgba(15,25,20,.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(hipX + 1, hipY - 3);
    ctx.quadraticCurveTo(hipX + 8, hipY - 2, hipX + 10, hipY + 4);
    ctx.stroke();

    // ---- Near jockey leg: white breeches, tall glossy boot, stirrup -----
    const kneeX = 11 + drivePower * 0.8 * wave;
    const kneeY = -82.5 + bob;
    const bootTopX = 15;
    const bootTopY = -72 + bob;
    const ankleX = 19;
    const ankleY = -64.5 + bob;
    const toeX = 24.5;
    const toeY = -61.5 + bob;
    limb(hipX - 1, hipY, kneeX, kneeY, bootTopX, bootTopY, '#f4f1e8', 8.2);
    ctx.strokeStyle = 'rgba(140,128,112,.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hipX + 2, hipY + 3);
    ctx.lineTo(kneeX + 1, kneeY + 2);
    ctx.stroke();
    limb(bootTopX, bootTopY, ankleX, ankleY, toeX, toeY, '#1c1a18', 6.6);
    // Boot gloss & cuff
    ctx.strokeStyle = 'rgba(255,255,255,.38)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bootTopX + 2.2, bootTopY + 1);
    ctx.lineTo(ankleX + 1.8, ankleY - 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(ankleX + 2, ankleY - 2);
    ctx.lineTo(toeX - 1.5, toeY - 0.6);
    ctx.stroke();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bootTopX - 2.5, bootTopY + 0.5);
    ctx.lineTo(bootTopX + 3, bootTopY - 0.5);
    ctx.stroke();
    // Stirrup iron around the boot toe
    ctx.save();
    ctx.translate(22.5, -62.5 + bob);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(-4, 3.2);
    ctx.quadraticCurveTo(0, 6.5, 4, 3.2);
    ctx.lineTo(4, -6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, 3.6);
    ctx.lineTo(6, 3.6);
    ctx.stroke();
    ctx.restore();

    // ---- Head, face, helmet with gloss, goggles -------------------------
    // Neck / collar
    ctx.strokeStyle = skin;
    ctx.lineWidth = 5.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shX + 4, shY + 2);
    ctx.lineTo(headX - 1, headY + 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(15,20,16,.32)';
    ctx.lineWidth = 7.2;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(shX + 4, shY + 2);
    ctx.lineTo(headX - 1, headY + 4);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Face
    ctx.save();
    ctx.translate(headX + 5.8, headY + 2.6);
    ctx.rotate(-0.24);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.9, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,22,.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,35,22,.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1.2, 2.6);
    ctx.quadraticCurveTo(3.2, 3.2, 4.6, 2.1);
    ctx.stroke();
    // Goggles
    ctx.fillStyle = '#1c1a18';
    ctx.beginPath();
    ctx.ellipse(1.7, -1.4, 3.9, 2.7, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.ellipse(1.2, -2.2, 1.25, 0.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Goggle strap back to helmet
    ctx.strokeStyle = '#1c1a18';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(headX + 4, headY + 2);
    ctx.quadraticCurveTo(headX - 2, headY - 1, headX - 6, headY - 4);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.ellipse(headX, headY - 3.8, 9.9, 9.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,25,20,.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = shade(capColor, -0.28);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(headX + 1.2, headY - 0.4, 8.0, 5.5, 0.12, 0.1, Math.PI - 0.15);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Glossy highlight arc
    ctx.strokeStyle = 'rgba(255,255,255,.58)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(headX - 0.6, headY - 4.5, 6.8, Math.PI * 1.06, Math.PI * 1.62);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.ellipse(headX - 4.6, headY - 8.2, 1.8, 1.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Visor
    ctx.fillStyle = 'rgba(15,25,20,.62)';
    ctx.beginPath();
    ctx.moveTo(headX + 5, headY - 8.4);
    ctx.quadraticCurveTo(headX + 15, headY - 6.2, headX + 16.5, headY - 2.6);
    ctx.lineTo(headX + 8.6, headY - 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(headX + 6, headY - 7.6);
    ctx.quadraticCurveTo(headX + 13.5, headY - 5.8, headX + 15, headY - 3);
    ctx.stroke();

    // ---- Near arm holding the reins -------------------------------------
    const nearElbowX = shX + 12 + drivePower * 2.5 * wave;
    const nearElbowY = shY + 1 + drivePower * 1.4 * wave2;
    const nearHandX = shX + 25 + drivePower * 3.2 * wave;
    const nearHandY = shY + 8 + drivePower * 2.2 * wave2;
    limb(shX + 2, shY + 2, nearElbowX, nearElbowY, nearHandX, nearHandY, sleeveColor, 7.7);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(nearHandX, nearHandY, 3.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,22,.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath();
    ctx.arc(nearHandX - 1.2, nearHandY - 1.2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Reins connecting the jockey's hands to the bit
    if (bitPoint) {
      const sag = 5.5 - drivePower * 3 + Math.sin(p) * 1.1;
      ctx.strokeStyle = '#2a1c14';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(nearHandX, nearHandY);
      ctx.quadraticCurveTo((nearHandX + bitPoint.x) * 0.5, (nearHandY + bitPoint.y) * 0.5 + sag, bitPoint.x, bitPoint.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nearHandX - 2, nearHandY + 2);
      ctx.quadraticCurveTo((nearHandX + bitPoint.x) * 0.5, (nearHandY + bitPoint.y) * 0.5 + sag + 2.2, bitPoint.x + 1, bitPoint.y + 1.6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(205,170,120,.35)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(nearHandX, nearHandY - 0.6);
      ctx.quadraticCurveTo((nearHandX + bitPoint.x) * 0.5, (nearHandY + bitPoint.y) * 0.5 + sag - 0.6, bitPoint.x, bitPoint.y - 0.6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    void horse;
    void coat;
  }

  function drawHorse(horse, x, y, s, phase, opts) {
    const coatIdx = Math.abs(Math.floor(horse.coat ?? 0)) % COATS.length;
    const coat = COATS[coatIdx] || COATS[0];
    const silks = horse && horse.silks && typeof horse.silks === 'object'
      ? horse.silks
      : { body: '#2f7fd1', sleeve: '#f6f1e4', cap: '#e7b84b', pattern: 'none' };
    const identity = `${horse.id ?? ''}|${horse.seed ?? ''}|${horse.name ?? ''}|${horse.num ?? ''}|${coatIdx}`;
    const seed = hashText(identity);
    const marks = getMarkings(seed, coatIdx);
    const gearId = isValidGearId(horse.gearId) ? String(horse.gearId) : 'none';
    const p = phase;
    const running = !!opts.running;
    const boost = clamp(opts.boost || 0, 0, 1);
    const exhaust = !!opts.exhausted;
    const excitement = clamp(opts.intensity ?? 0.35, 0, 1.4);
    const finalDrive = !!opts.finalDrive;
    const whipping = !!opts.whipping;
    const drivePower = clamp((finalDrive ? 0.72 : 0) + boost * 0.45 + (whipping ? 0.18 : 0), 0, 1.15);
    const bob = running ? Math.sin(p - 1.15) * 2.15 : Math.sin(p * 0.5) * 0.45;
    const flow = running
      ? clamp(0.42 + excitement * 0.32 + boost * 0.35 + (finalDrive ? 0.12 : 0) - (exhaust ? 0.18 : 0), 0.18, 1.05)
      : 0.1;

    // Shadow and player ring
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.26)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (opts.isPlayer) {
      const ring = exhaust ? '224,96,63' : boost > 0 ? '255,224,154' : '231,184,75';
      const pulse = boost > 0 ? 1 + Math.sin(phase * 2.2) * 0.05 : 1;
      ctx.strokeStyle = `rgba(${ring},.92)`;
      ctx.lineWidth = Math.max(2, (boost > 0 ? 4 : 3) * s);
      ctx.beginPath();
      ctx.ellipse(0, 0, 70 * s * pulse, 11 * s * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${ring},${boost > 0 ? 0.42 : 0.28})`;
      ctx.lineWidth = Math.max(4, (boost > 0 ? 11 : 8) * s);
      ctx.beginPath();
      ctx.ellipse(0, 0, 70 * s * pulse, 11 * s * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Surging golden aura and speed trails
    if (boost > 0) {
      const aura = ctx.createRadialGradient(-18, -66, 8, -18, -66, 148);
      aura.addColorStop(0, `rgba(255,224,154,${0.26 * boost})`);
      aura.addColorStop(1, 'rgba(255,224,154,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(-24, -64, 156, 88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        const fl = ((phase * 0.3 + k * 0.19) % 1);
        const len = 70 + hash01(k * 3.7) * 120;
        const yOff = -112 + k * 17 + Math.sin(phase + k) * 4;
        ctx.strokeStyle = `rgba(255,230,170,${(0.18 + 0.32 * (1 - fl)) * boost})`;
        ctx.lineWidth = 2.6 - (k % 2) * 0.9;
        ctx.beginPath();
        ctx.moveTo(-74 - fl * 26, yOff);
        ctx.lineTo(-74 - fl * 26 - len, yOff + 5 - fl * 5);
        ctx.stroke();
      }
      ctx.rotate(-0.028 * boost);
    }

    // Leg poses: one transverse-gallop stride with IK stance and folded recovery.
    const gaitAmp = running
      ? 1 + (finalDrive ? 0.05 : 0) + boost * 0.04 - (exhaust ? 0.08 : 0)
      : 0;
    const hindUpper = 29.5;
    const hindLower = 28.5;
    const frontUpper = 28.5;
    const frontLower = 27.5;
    const poseFH = computeLegPose(p, {
      hipX: -33, hipY: -56 + bob, upper: hindUpper, lower: hindLower,
      isFront: false, offset: 0.55, swingAmp: 0.58 * gaitAmp, foldAmp: 0.95 * Math.max(0.4, gaitAmp),
      stride: 22, idle: !running, idleX: -3,
    });
    const poseNH = computeLegPose(p, {
      hipX: -37, hipY: -56 + bob, upper: hindUpper, lower: hindLower,
      isFront: false, offset: 0, swingAmp: 0.58 * gaitAmp, foldAmp: 0.98 * Math.max(0.4, gaitAmp),
      stride: 22, idle: !running, idleX: 1,
    });
    const poseFF = computeLegPose(p, {
      hipX: 41, hipY: -57.5 + bob, upper: frontUpper, lower: frontLower,
      isFront: true, offset: 2.85, swingAmp: 0.62 * gaitAmp, foldAmp: 1.02 * Math.max(0.4, gaitAmp),
      stride: 20, idle: !running, idleX: 1,
    });
    const poseNF = computeLegPose(p, {
      hipX: 45, hipY: -57.5 + bob, upper: frontUpper, lower: frontLower,
      isFront: true, offset: 2.35, swingAmp: 0.62 * gaitAmp, foldAmp: 1.04 * Math.max(0.4, gaitAmp),
      stride: 20, idle: !running, idleX: 4,
    });
    const poses = { fh: poseFH, nh: poseNH, ff: poseFF, nf: poseNF, farHind: poseFH, nearHind: poseNH, nearFront: poseNF };
    const effectOpts = {
      running, intensity: excitement, boost, finalDrive,
    };
    drawGroundEffects(seed, p, poses, effectOpts, 'back');

    // Tail flows back with speed and rhythm
    drawTail(coat, p, bob, flow);

    // Far legs
    drawLeg(poseFH, coat, { far: true, sock: marks.socks.fh, sockColor: '#cdc8bd', isFront: false });
    drawLeg(poseFF, coat, { far: true, sock: marks.socks.ff, sockColor: '#cdc8bd', isFront: true });
    // Near legs (body overlaps the upper leg base for a clean silhouette)
    drawLeg(poseNH, coat, { far: false, sock: marks.socks.nh, isFront: false });
    drawLeg(poseNF, coat, { far: false, sock: marks.socks.nf, isFront: true });

    // Neck, head, mane and gear in one coherent gallop transform
    const neckPitch = (running ? Math.sin(p - 0.25) * 0.038 : 0.004)
      + Math.sin(p * 0.5) * 0.004
      + (finalDrive ? 0.09 : 0)
      + boost * 0.03
      + (exhaust ? 0.035 : 0);
    const headAngle = -0.14 + (running ? Math.sin(p + 0.45) * 0.025 : 0) + (finalDrive ? -0.03 : 0);
    const neckPivotX = 34;
    const neckPivotY = -84 + bob;
    let bitPoint = null;
    ctx.save();
    ctx.translate(neckPivotX, neckPivotY);
    ctx.rotate(neckPitch);
    ctx.translate(-neckPivotX, -neckPivotY);
    drawNeck(coat, coatIdx, bob, p, flow);
    ctx.save();
    ctx.translate(82, -116 + bob);
    ctx.rotate(headAngle);
    drawHead(horse, coat, marks, silks, gearId, coatIdx, bob, p, flow);
    const bitLocalX = 29;
    const bitLocalY = 14;
    const hc = Math.cos(headAngle);
    const hs = Math.sin(headAngle);
    const headGX = 82 + bitLocalX * hc - bitLocalY * hs;
    const headGY = -116 + bob + bitLocalX * hs + bitLocalY * hc;
    bitPoint = rotatePoint(headGX, headGY, neckPivotX, neckPivotY, neckPitch);
    ctx.restore();
    drawMane(coat, p, bob, flow);
    ctx.restore();

    // Body silhouette, coat gradient, sheen and belly shading
    drawBody(coat, coatIdx, seed, bob);

    // Tack: girth, saddle pad, saddle, number cloth
    drawTack(silks, horse, bob);

    // Jockey: monkey-crouch form, silks, boots, helmet, whip and reins
    drawJockey(horse, silks, coat, p, bob, opts, bitPoint);

    // Foreground kicked clippings / clods / splashes
    drawGroundEffects(seed, p, poses, effectOpts, 'front');

    // Player marker
    if (opts.isPlayer) {
      const my = -162 + Math.sin(p * 1.4) * 4;
      ctx.fillStyle = '#f2c75c';
      ctx.strokeStyle = 'rgba(15,25,20,.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, my);
      ctx.lineTo(42, my - 11);
      ctx.lineTo(54, my);
      ctx.lineTo(42, my + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14231d';
      ctx.font = '800 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YOU', 42, my - 3);
    }

    void drivePower;
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Confetti & vignette
  // -------------------------------------------------------------------------
  function drawConfetti(finishTimer, m) {
    if (finishTimer <= 0) return;
    const colors = ['#f2c75c', '#f8f5ec', '#d94f35', '#3d9f7a', '#7cc4e8', '#e88aa8'];
    const count = 150;
    for (let i = 0; i < count; i++) {
      const seed = i * 17.3;
      const delay = hash01(seed) * 0.9;
      const t = finishTimer - delay;
      if (t < 0) continue;
      const x = hash01(seed + 1) * W + Math.sin(t * 2 + i) * 28;
      const y = -24 + t * (H * 0.34 + hash01(seed + 2) * H * 0.28);
      if (y > H + 24) continue;
      const rot = t * (2 + hash01(seed + 3) * 4.5) + i;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.92;
      if (i % 3 === 0) {
        ctx.fillRect(-3.5, -7, 7, 14);
      } else if (i % 7 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-5, -2.5, 10, 5);
      }
      ctx.restore();
    }
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.52, Math.min(W, H) * 0.35, W * 0.5, H * 0.52, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4,14,11,.42)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Bottom gradient for console legibility
    const bg = ctx.createLinearGradient(0, H * 0.82, 0, H);
    bg.addColorStop(0, 'rgba(4,14,11,0)');
    bg.addColorStop(1, 'rgba(4,14,11,.35)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, H * 0.82, W, H * 0.18);
  }

  // -------------------------------------------------------------------------
  // Main render
  // -------------------------------------------------------------------------
  function render(view) {
    resize();
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const m = metrics();
    const phase = view.phase;
    const tau = view.tau || 0;
    const time = view.time || 0;
    const boost = clamp(view.boost || 0, 0, 1);
    const late = smooth(0.42, 0.96, tau);
    const finishEase = phase === 'finished' ? clamp(1 - (view.finishTimer || 0) / 1.4, 0, 1) : 0;
    const excitement = clamp(
      late * 0.7 + boost * 0.5 + finishEase * 0.9 + (phase === 'running' ? 0.08 : 0),
      0, 1.4,
    );

    // Compute horse positions in lengths. The horizontal scale is much wider
    // than the old world camera: the field fills the stage from the leader on
    // the right (about 82%) to the trailer on the left (about 14%). Past the
    // finish line runners keep their momentum and glide out to the right with
    // an exponential deceleration instead of clamping at the line.
    const positions = [];
    const finishTimes = new Array(n);
    let firstFinTau = Infinity;
    let firstFinIdx = -1;
    for (let i = 0; i < n; i++) {
      const fin = view.finishOf ? view.finishOf(i) : sim.finish[i];
      finishTimes[i] = fin;
      if (Number.isFinite(fin) && fin < firstFinTau) {
        firstFinTau = fin;
        firstFinIdx = i;
      }
    }
    // From the leader's finish onward everyone uses the same glide curve.
    const sharedStartTau = firstFinTau;
    const postSpeed = firstFinIdx >= 0 ? finishSpeeds[firstFinIdx] : fieldLength;
    const postTau = Number.isFinite(sharedStartTau) ? Math.max(0, tau - sharedStartTau) : 0;
    const glide = postTau > 0
      ? POST_GLIDE_LEN * (1 - Math.exp(-(postSpeed / POST_GLIDE_LEN) * postTau))
      : 0;
    let maxDLen = 0;
    let minDLen = Infinity;
    for (let i = 0; i < n; i++) {
      const p = view.progressOf ? view.progressOf(i, tau) : progressAt(sim, i, tau);
      let dLen;
      if (Number.isFinite(sharedStartTau) && tau > sharedStartTau) {
        // Freeze the gaps at the leader's finish moment and advance the whole
        // field together on the shared glide curve.
        const anchorP = view.postAnchors
          ? view.postAnchors[i]
          : (view.progressOf
            ? view.progressOf(i, sharedStartTau)
            : progressAt(sim, i, sharedStartTau));
        dLen = anchorP * fieldLength + glide;
      } else {
        dLen = p * fieldLength;
      }
      positions.push({ p, dLen, screenX: 0 });
      if (dLen > maxDLen) maxDLen = dLen;
      if (dLen < minDLen) minDLen = dLen;
    }
    const spreadLen = Math.max(0, maxDLen - minDLen);
    if (phase === 'running' && spreadLen > 0.5) {
      frozenViewLens = Math.max(MIN_VIEW_LENS, spreadLen);
    }
    const viewLens = Math.max(
      MIN_VIEW_LENS,
      spreadLen,
      phase === 'finished' ? frozenViewLens : 0,
    );
    const pxPerLen = (W * FIELD_SPAN) / viewLens;
    // The camera tracks the leader on the course without any end stop: the
    // finish post and all scenery stay in one continuous background scroll.
    const cameraD = maxDLen;
    const worldPxPerLen = TRACK_LEN / Math.max(1, fieldLength);
    const camera = Math.max(0, cameraD * worldPxPerLen);
    const launch = phase === 'countdown' ? 0 : smooth(0, 0.11, view.tau || 0);
    // Once the race is over, ease the leader slightly left on screen so the
    // run-out has room on the right instead of clipping at the frame edge.
    const finishSlide = phase === 'finished' ? smooth(0, 0.45, view.finishTimer || 0) : 0;
    const leaderScreenX = W * lerp(lerp(0.16, LEADER_SCREEN, launch), 0.72, finishSlide);
    for (const pos of positions) {
      pos.screenX = leaderScreenX + (pos.dLen - cameraD) * pxPerLen;
    }
    // Finish board position is purely the course goal (100% point) minus the
    // current camera position, so it enters from beyond the right edge before
    // the line and keeps flowing left through the run-out.
    const cameraWorldX = camera - leaderScreenX;
    const finishX = TRACK_LEN - cameraWorldX;
    const gateX = -cameraWorldX;

    // Cinematic zoom, boost zoom and impact shake
    const focusX = clamp(leaderScreenX, W * 0.12, W * 0.86);
    const focusY = lerp(m.laneTop, m.laneBottom, 0.5);
    let zoom = 1 + late * 0.05 + boost * 0.05;
    if (phase === 'countdown') zoom = 1;
    const gateShake = phase === 'running' ? clamp(1 - (view.elapsed || 0) / 0.55, 0, 1) * 3.5 : 0;
    const shakeMag = boost * 1.8 + gateShake;
    if (shakeMag > 0.01) zoom = Math.max(zoom, 1 + (shakeMag / Math.min(W, H)) * 2.4);
    const shakeX = (Math.sin(time * 57.1) + Math.sin(time * 91.7 + 1.3) * 0.5) * shakeMag * 0.55;
    const shakeY = (Math.cos(time * 48.3) + Math.sin(time * 77.9 + 0.7) * 0.5) * shakeMag * 0.45;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    ctx.translate(focusX, focusY);
    ctx.scale(zoom, zoom);
    ctx.translate(-focusX, -focusY);

    drawSky(time, m);
    drawHills(camera, m);
    drawInfield(camera, m, time, tau, phase, excitement);
    drawTrack(camera, m);
    drawFinishPost(finishX, m, tau, time);
    drawGateBack(gateX, m);

    // Horses, inside rail to outside lane
    for (const lane of laneOrder) {
      const i = horseAtLane[lane];
      const horse = horses[i];
      const y = laneY(lane, m);
      const s = horseScale(lane, m);
      const stagger = (lane % 2) * 8 * m.baseScale;
      const x = positions[i].screenX + stagger;
      if (x < -240 || x > W + 240) continue;
      const gallopPhase = view.gallopTime * Math.PI * 2 * 3.1 + lane * 1.17;
      const running = phase === 'running' || phase === 'finished';
      const isPlayer = i === playerIdx;
      const remainingM = race.distance * (1 - positions[i].p);
      const finalDrive = remainingM <= 400 && remainingM >= -30;
      let competing = false;
      if (finalDrive) {
        const myProgress = positions[i].p;
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const gap = Math.abs(myProgress - positions[j].p);
          if (gap * race.distance <= 8) {
            competing = true;
            break;
          }
        }
      }
      const spurt = finalDrive && (boost > 0 || (isPlayer ? false : excitement >= 0.72));
      const shouldWhip = finalDrive && (spurt || competing);
      const fullCycle = (gallopPhase / (Math.PI * 2));
      const whipping = shouldWhip && (Math.floor(fullCycle) % 3 !== 1);
      drawHorse(horse, x, y, s, gallopPhase, {
        isPlayer,
        running,
        boost: isPlayer ? boost : 0,
        exhausted: isPlayer && !!view.exhausted,
        intensity: excitement,
        finalDrive,
        whipping,
      });
    }

    drawGateFront(gateX, m, phase, view.elapsed || 0);
    drawForeground(camera, m, time, excitement);
    ctx.restore();

    // Screen-space post effects
    drawSpeedLines(time, clamp(late * 0.62 + boost * 0.72, 0, 1), boost);
    drawVignette();
    const confettiEnabled = !!view.confettiEnabled;
    const confettiStartTau = Number.isFinite(view.confettiStartTau) ? view.confettiStartTau : Infinity;
    const confettiTimer = confettiEnabled && tau >= confettiStartTau
      ? Math.max(0, tau - confettiStartTau) * (34 / 1.12)
      : 0;
    drawConfetti(confettiTimer, m);
  }

  return { render, resize };
}
