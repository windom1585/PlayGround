// 蒼穹のターフ — canvas race renderer
// A hand-drawn, side-on turf race: sky, grandstand, rail, gate, eight horses and jockeys.
// Rendering behavior is unchanged; this comment is for the publish check.

import { progressAt, clamp, lerp, smooth } from './engine.js';
import { shade } from './silk.js';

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

const COATS = [
  { body: '#8a4b2a', dark: '#5a2f1b', light: '#b06a3f', mane: '#2a1a12' },
  { body: '#a85a2a', dark: '#6e3718', light: '#c97a45', mane: '#4a2412' },
  { body: '#5a3524', dark: '#352015', light: '#7d4d35', mane: '#1c120c' },
  { body: '#a9adb2', dark: '#6f747a', light: '#c9cdd2', mane: '#4a4d52' },
  { body: '#3a2f2a', dark: '#1f1815', light: '#5a4a42', mane: '#120e0c' },
  { body: '#e2ddd2', dark: '#b3ada0', light: '#f5f2ea', mane: '#8a8378' },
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
  // Horse & jockey
  // -------------------------------------------------------------------------
  function drawLeg(hipX, hipY, upper, lower, a1, a2, color, width, hoofColor) {
    const kx = hipX + Math.sin(a1) * upper;
    const ky = hipY + Math.cos(a1) * upper;
    const fx = kx + Math.sin(a2) * lower;
    const fy = ky + Math.cos(a2) * lower;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.strokeStyle = hoofColor;
    ctx.lineWidth = width * 0.95;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.sin(a2) * 3.2, fy + Math.cos(a2) * 3.2);
    ctx.stroke();
  }

  function drawHorse(horse, x, y, s, phase, opts) {
    const coat = COATS[(horse.coat ?? 0) % COATS.length];
    const silks = horse.silks;
    const bob = Math.sin(phase * 2) * 2.0;
    const p = phase;
    const boost = clamp(opts.boost || 0, 0, 1);
    const exhaust = !!opts.exhausted;
    const excitement = clamp(opts.intensity ?? 0.35, 0, 1.4);
    const finalDrive = !!opts.finalDrive;
    const whipping = !!opts.whipping;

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
        const flow = ((phase * 0.3 + k * 0.19) % 1);
        const len = 70 + hash01(k * 3.7) * 120;
        const yOff = -112 + k * 17 + Math.sin(phase + k) * 4;
        ctx.strokeStyle = `rgba(255,230,170,${(0.18 + 0.32 * (1 - flow)) * boost})`;
        ctx.lineWidth = 2.6 - (k % 2) * 0.9;
        ctx.beginPath();
        ctx.moveTo(-74 - flow * 26, yOff);
        ctx.lineTo(-74 - flow * 26 - len, yOff + 5 - flow * 5);
        ctx.stroke();
      }
      ctx.rotate(-0.032 * boost);
    }

    // Dust puffs, dirt clods and turf clippings
    if (opts.running) {
      const puffs = isDirt ? 7 : 5;
      for (let k = 0; k < puffs; k++) {
        const dp = ((phase * 0.22 + k * (0.62 / puffs)) % 1);
        ctx.fillStyle = pal.dust;
        ctx.globalAlpha = (1 - dp) * (isDirt ? 0.9 : 0.55) * (0.65 + excitement * 0.45);
        ctx.beginPath();
        const dr = (isDirt ? 7 : 4) + dp * (isDirt ? 20 : 10);
        ctx.arc(-70 - dp * (isDirt ? 88 : 54), -4 - dp * (isDirt ? 26 : 14), dr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (isDirt) {
        for (let k = 0; k < 8; k++) {
          const cp = ((phase * 0.41 + k * 0.23) % 1);
          const cx = -52 - cp * 104;
          const cy = -8 - Math.sin(cp * Math.PI) * (18 + (k % 3) * 7);
          ctx.fillStyle = k % 3 === 0 ? 'rgba(58,35,18,.72)' : 'rgba(112,76,44,.7)';
          ctx.globalAlpha = (1 - cp) * 0.8;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(cp * 6 + k);
          ctx.fillRect(-2.4, -1.4, 4.8, 2.8);
          ctx.restore();
        }
      } else {
        for (let k = 0; k < 5; k++) {
          const cp = ((phase * 0.33 + k * 0.29) % 1);
          ctx.fillStyle = 'rgba(88,146,72,.72)';
          ctx.globalAlpha = (1 - cp) * 0.65;
          ctx.fillRect(-42 - cp * 64, -4 - Math.sin(cp * Math.PI) * 13, 4, 1.8);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Legs (far pair first)
    const hipY = -58 + bob;
    const swing = 0.62;
    const bend = 0.58;
    const farHindA1 = swing * 0.9 * Math.sin(p + Math.PI + 0.35);
    const farHindA2 = farHindA1 - bend * (0.5 + 0.5 * Math.sin(p + Math.PI + 1.3));
    const farFrontA1 = swing * Math.sin(p + Math.PI + 0.2);
    const farFrontA2 = farFrontA1 - bend * (0.5 + 0.5 * Math.sin(p + Math.PI + 1.2));
    drawLeg(-34, hipY, 29, 29, farHindA1, farHindA2, coat.dark, 10, '#1c1512');
    drawLeg(40, hipY, 29, 29, farFrontA1, farFrontA2, coat.dark, 9.5, '#1c1512');

    // Tail
    const tw = Math.sin(p * 0.8) * 5;
    ctx.strokeStyle = coat.mane;
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.lineWidth = 7 - k * 1.5;
      ctx.globalAlpha = 0.95 - k * 0.12;
      ctx.beginPath();
      ctx.moveTo(-56, -76 + bob);
      ctx.bezierCurveTo(-76, -86 + bob + tw * (0.4 + k * 0.2), -92, -70 + bob + tw, -102 - k * 2, -52 + bob + tw * 0.6 + k * 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Near hind leg
    const hindA1 = swing * 0.9 * Math.sin(p + 0.35);
    const hindA2 = hindA1 - bend * (0.5 + 0.5 * Math.sin(p + 1.3));
    drawLeg(-38, hipY, 29, 29, hindA1, hindA2, coat.body, 11, '#1c1512');

    // Body
    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.moveTo(-58, -68 + bob);
    ctx.bezierCurveTo(-52, -90 + bob, -20, -95 + bob, 8, -91 + bob);
    ctx.bezierCurveTo(30, -89 + bob, 48, -84 + bob, 58, -70 + bob);
    ctx.bezierCurveTo(64, -58 + bob, 54, -44 + bob, 36, -42 + bob);
    ctx.bezierCurveTo(10, -38 + bob, -20, -40 + bob, -40, -46 + bob);
    ctx.bezierCurveTo(-58, -52 + bob, -64, -60 + bob, -58, -68 + bob);
    ctx.closePath();
    ctx.fill();

    // Belly shading
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(-40, -48 + bob);
    ctx.bezierCurveTo(-18, -40 + bob, 12, -38 + bob, 36, -43 + bob);
    ctx.bezierCurveTo(50, -46 + bob, 58, -54 + bob, 58, -62 + bob);
    ctx.bezierCurveTo(48, -52 + bob, 30, -48 + bob, 8, -48 + bob);
    ctx.bezierCurveTo(-14, -48 + bob, -30, -50 + bob, -40, -48 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Back highlight
    ctx.strokeStyle = coat.light;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -82 + bob);
    ctx.bezierCurveTo(-22, -90 + bob, 6, -90 + bob, 28, -85 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Dapples
    ctx.fillStyle = coat.light;
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-38 + i * 13, -68 + (i % 2) * 7 + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Neck — rotate the neck and head around the shoulder during galloping
    const neckRhythm = Math.sin(p) * (finalDrive ? 1.7 : 1.1);
    const neckLift = finalDrive ? -5.5 : 0;
    const neckReach = finalDrive ? 8 : Math.sin(p * 0.5) * 1.2;
    ctx.save();
    ctx.translate(34, -84 + bob);
    ctx.rotate(-neckRhythm * 0.006 - (finalDrive ? 0.22 : 0));
    ctx.translate(-34, 84 - bob);
    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.moveTo(34 + neckReach * 0.15, -84 + bob);
    ctx.bezierCurveTo(43 + neckReach * 0.35, -103 + bob + neckLift * 0.45,
      54 + neckReach * 0.65 + neckRhythm, -119 + bob + neckLift,
      69 + neckReach + neckRhythm, -130 + bob + neckLift);
    ctx.bezierCurveTo(77 + neckReach + neckRhythm, -126 + bob + neckLift * 0.75,
      84 + neckReach, -119 + bob + neckLift * 0.45,
      88 + neckReach * 0.7, -111 + bob + neckLift * 0.25);
    ctx.bezierCurveTo(75 + neckReach * 0.45, -99 + bob, 67, -83 + bob, 56, -68 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Neck underside shade
    ctx.save();
    ctx.translate(34, -84 + bob);
    ctx.rotate(-neckRhythm * 0.006 - (finalDrive ? 0.22 : 0));
    ctx.translate(-34, 84 - bob);
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.moveTo(56, -70 + bob);
    ctx.bezierCurveTo(65, -84 + bob, 72, -98 + bob, 88, -111 + bob);
    ctx.lineTo(80, -108 + bob);
    ctx.bezierCurveTo(67, -94 + bob, 59, -82 + bob, 50, -70 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;

    // Thoroughbred head, fixed-size and fixed-shape throughout the race
    ctx.save();
    ctx.translate(82, -116 + bob);
    ctx.rotate(-0.18 - neckRhythm * 0.008 - (finalDrive ? 0.22 : 0));
    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.bezierCurveTo(-16, -16, -5, -20, 8, -16);
    ctx.bezierCurveTo(16, -13, 18, -7, 20, 0);
    ctx.bezierCurveTo(25, 7, 32, 10, 39, 13);
    ctx.bezierCurveTo(43, 16, 40, 23, 31, 24);
    ctx.bezierCurveTo(21, 24, 13, 20, 7, 16);
    ctx.bezierCurveTo(-1, 12, -10, 11, -16, 7);
    ctx.bezierCurveTo(-21, 4, -22, -1, -20, -6);
    ctx.closePath();
    ctx.fill();

    // Fine, rounded muzzle
    ctx.fillStyle = coat.dark;
    ctx.beginPath();
    ctx.moveTo(24, 12);
    ctx.bezierCurveTo(31, 8, 40, 10, 44, 16);
    ctx.bezierCurveTo(45, 21, 40, 25, 33, 24);
    ctx.bezierCurveTo(27, 23, 23, 18, 24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d0c1ad';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(39, 18, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Two forward-pointing, sharply triangular ears
    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-16, -31);
    ctx.lineTo(-3, -19);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, -18);
    ctx.lineTo(4, -34);
    ctx.lineTo(9, -15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = coat.dark;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(-12, -18); ctx.lineTo(-14, -27); ctx.lineTo(-6, -19); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(3, -29); ctx.lineTo(6, -17); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;

    // Small alert eye
    ctx.fillStyle = '#15120f';
    ctx.beginPath();
    ctx.moveTo(7, -10);
    ctx.quadraticCurveTo(11, -12, 15, -9);
    ctx.quadraticCurveTo(12, -6, 8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eee8d9';
    ctx.beginPath(); ctx.arc(10.5, -9.2, 0.65, 0, Math.PI * 2); ctx.fill();

    // Nostril and cheek plane
    ctx.fillStyle = '#18110d';
    ctx.beginPath(); ctx.ellipse(39, 16, 2.2, 1.25, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = coat.dark;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(5, 1); ctx.quadraticCurveTo(16, 8, 25, 10);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Bridle: cheek strap, noseband, brow band and fine curb
    ctx.strokeStyle = '#3a2518';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -14); ctx.quadraticCurveTo(-7, 3, 7, 16);
    ctx.moveTo(8, -12); ctx.quadraticCurveTo(20, -2, 28, 10);
    ctx.moveTo(-16, 1); ctx.quadraticCurveTo(6, 7, 29, 12);
    ctx.stroke();
    ctx.strokeStyle = '#17130f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(27, 12); ctx.lineTo(31, 20);
    ctx.stroke();
    ctx.restore();

    // Mane following the raised neck edge
    ctx.strokeStyle = coat.mane;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 0; k < 6; k++) {
      const mw = Math.sin(p * 0.9 + k * 0.75) * 2.5;
      ctx.lineWidth = 5.2 - k * 0.55;
      ctx.beginPath();
      ctx.moveTo(36 + k * 5.2, -88 - k * 6.3 + bob);
      ctx.bezierCurveTo(31 + k * 4 + mw, -96 - k * 6 + bob, 29 + k * 4 + mw, -104 - k * 5 + bob, 38 + k * 3.8 + mw, -112 - k * 4 + bob);
      ctx.stroke();
    }
    // Forelock
    ctx.strokeStyle = coat.mane;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(70, -132 + bob);
    ctx.bezierCurveTo(72, -138 + bob, 82 + tw * 0.35, -139 + bob, 84 + tw * 0.5, -126 + bob);
    ctx.stroke();

    // Near front leg
    const frontA1 = swing * Math.sin(p + 0.2);
    const frontA2 = frontA1 - bend * (0.5 + 0.5 * Math.sin(p + 1.2));
    drawLeg(44, hipY, 29, 29, frontA1, frontA2, coat.body, 10.5, '#1c1512');

    // Saddle pad
    ctx.fillStyle = '#3a2a20';
    roundRect(ctx, -18, -95 + bob, 42, 13, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(231,184,75,.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Number cloth
    ctx.fillStyle = '#f8f5ec';
    roundRect(ctx, -14, -88 + bob, 32, 27, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,25,20,.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = silks.body;
    ctx.fillRect(-10, -65 + bob, 24, 3.5);
    ctx.fillStyle = '#14231d';
    ctx.font = '900 21px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(horse.num), 2, -74 + bob);

    // Jockey
    const drive = finalDrive ? 1 : 0;
    const driveWave = Math.sin(p);
    const jHipX = -2;
    const jHipY = -93 + bob;
    const jShoulderX = 26 + drive * 4 * driveWave;
    const jShoulderY = -119 + bob + drive * 4 * Math.sin(p + Math.PI * 0.5);

    // Far arm. Normal running uses a low pair of hands on the reins; only
    // whipping horses raise the far arm for a few-strides-down action.
    const nearHandX = 49 + drive * 5 * driveWave;
    const nearHandY = -104 + bob + drive * 3 * driveWave;
    ctx.strokeStyle = silks.sleeve;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(jShoulderX - 4, jShoulderY + 1);
    if (whipping) {
      const rise = -1 - 0.55 * Math.sin(p);
      ctx.lineTo(18 + rise * 8, -132 + bob + drive * 2);
      ctx.lineTo(10 + rise * 5, -143 + bob);
    } else if (finalDrive) {
      ctx.lineTo(29 + 3 * driveWave, -113 + bob);
      ctx.lineTo(nearHandX - 3, nearHandY - 1);
    } else {
      ctx.lineTo(20, -111 + bob);
      ctx.lineTo(31, -107 + bob);
    }
    ctx.stroke();

    ctx.strokeStyle = '#f0d9c2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (whipping) {
      ctx.moveTo(13, -140 + bob);
      ctx.lineTo(10, -143 + bob);
    } else if (finalDrive) {
      ctx.moveTo(nearHandX - 5, nearHandY);
      ctx.lineTo(nearHandX - 1, nearHandY);
    } else {
      ctx.moveTo(28, -108 + bob);
      ctx.lineTo(32, -107 + bob);
    }
    ctx.stroke();

    if (whipping) {
      // The whip is kept down after the strike; it rises briefly, then sweeps
      // forward and down once per several complete gallop cycles.
      const whipPhase = ((phase / (Math.PI * 2)) % 3.2);
      const strike = whipPhase < 0.48;
      const whipBaseX = strike ? 10 - Math.sin(whipPhase / 0.48 * Math.PI) * 12 : 10;
      const whipBaseY = strike ? -143 + bob + Math.sin(whipPhase / 0.48 * Math.PI) * 16 : -143 + bob;
      ctx.strokeStyle = '#2a1c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(whipBaseX, whipBaseY);
      ctx.lineTo(whipBaseX - 18 - (strike ? 18 : 0), whipBaseY + (strike ? 22 : 10));
      ctx.stroke();
    }

    // Legs (white breeches, black boots)
    ctx.strokeStyle = '#f4f1e8';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(jHipX, jHipY);
    ctx.lineTo(16, -82 + bob);
    ctx.stroke();
    ctx.strokeStyle = '#1c1a18';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(16, -82 + bob);
    ctx.lineTo(23, -64 + bob);
    ctx.stroke();
    // Stirrup
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(24, -62 + bob, 4, 0, Math.PI * 2);
    ctx.stroke();

    // Torso
    const torsoPath = () => {
      ctx.beginPath();
      ctx.moveTo(jHipX - 8, jHipY + 2);
      ctx.lineTo(jShoulderX - 6, jShoulderY - 4);
      ctx.lineTo(jShoulderX + 8, jShoulderY + 6);
      ctx.lineTo(jHipX + 10, jHipY + 10);
      ctx.closePath();
    };
    ctx.fillStyle = silks.body;
    torsoPath();
    ctx.fill();
    // Pattern on torso
    ctx.save();
    torsoPath();
    ctx.clip();
    ctx.fillStyle = silks.sleeve;
    if (silks.pattern === 'stripes') {
      for (let i = 0; i < 4; i++) ctx.fillRect(jHipX - 4 + i * 9, jShoulderY - 10, 4, 50);
    } else if (silks.pattern === 'hoops') {
      for (let i = 0; i < 4; i++) ctx.fillRect(jHipX - 14, jHipY - 2 - i * 9, 50, 4);
    } else if (silks.pattern === 'sash') {
      ctx.beginPath();
      ctx.moveTo(jHipX - 8, jHipY + 8);
      ctx.lineTo(jShoulderX - 2, jShoulderY - 8);
      ctx.lineTo(jShoulderX + 8, jShoulderY - 2);
      ctx.lineTo(jHipX + 2, jHipY + 14);
      ctx.closePath();
      ctx.fill();
    } else if (silks.pattern === 'diamonds') {
      ctx.beginPath();
      ctx.moveTo(4, -108 + bob); ctx.lineTo(9, -101 + bob); ctx.lineTo(4, -94 + bob); ctx.lineTo(-1, -101 + bob); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18, -116 + bob); ctx.lineTo(23, -109 + bob); ctx.lineTo(18, -102 + bob); ctx.lineTo(13, -109 + bob); ctx.closePath(); ctx.fill();
    } else if (silks.pattern === 'check') {
      ctx.fillRect(jHipX - 4, jHipY - 4, 9, 9);
      ctx.fillRect(jHipX + 10, jHipY - 16, 9, 9);
      ctx.fillRect(jHipX + 2, jHipY - 28, 9, 9);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(15,25,20,.35)';
    ctx.lineWidth = 1.4;
    torsoPath();
    ctx.stroke();

    // Near arm holding reins
    ctx.strokeStyle = silks.sleeve;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(jShoulderX + 2, jShoulderY + 2);
    ctx.lineTo(38 + drive * 4 * driveWave, -108 + bob + drive * 3 * driveWave);
    ctx.lineTo(nearHandX - 1, nearHandY);
    ctx.stroke();
    ctx.fillStyle = '#f0d9c2';
    ctx.beginPath();
    ctx.arc(nearHandX, nearHandY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = silks.cap;
    ctx.beginPath();
    ctx.arc(34, -131 + bob, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,25,20,.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Visor
    ctx.fillStyle = 'rgba(15,25,20,.55)';
    ctx.beginPath();
    ctx.moveTo(40, -135 + bob);
    ctx.quadraticCurveTo(51, -133 + bob, 52, -127 + bob);
    ctx.lineTo(42, -125 + bob);
    ctx.closePath();
    ctx.fill();
    // Face & goggles
    ctx.fillStyle = '#f0d9c2';
    ctx.beginPath();
    ctx.ellipse(41, -123 + bob, 6, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1a18';
    ctx.beginPath();
    ctx.ellipse(44, -126 + bob, 4, 2.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    ctx.beginPath();
    ctx.arc(43, -127 + bob, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Reins — connect the jockey's hand to the bridle bit
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 1.35;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(nearHandX, nearHandY);
    ctx.quadraticCurveTo(65, -99 + bob, 82, -108 + bob);
    ctx.quadraticCurveTo(96, -111 + bob, 110, -101 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(nearHandX - 3, nearHandY + 2);
    ctx.quadraticCurveTo(67, -96 + bob, 84, -102 + bob);
    ctx.quadraticCurveTo(101, -104 + bob, 114, -95 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Player marker
    if (opts.isPlayer) {
      const my = -168 + Math.sin(p * 1.4) * 4;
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
