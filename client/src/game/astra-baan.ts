import type { PowerKind } from '@strikesquad/shared';

/**
 * The divya baan: the astra's own arrow, drawn on the soldier's bow in the field (no close shot, no blank screen).
 *
 *   divyaBaan   the arrow itself: a long shaft, a leaf-shaped blazing head, fletching, and the astra's element
 *               wrapped round it (flames licking along it, a spiral of water, wind ribbons, crackling lightning,
 *               a serpent coiled on it, golden feathers, a turning disc, sun rays, a void, mirror shards)
 *   baanTrail   the comet trail it leaves as it climbs into the sky, shedding its element
 *   miniYantra  a small turning mandala at the arrowhead while the string is drawn
 *   lotus       a lotus of light, seen side on, opening in the direction of flight (the paramastra's arrow)
 *
 * World coordinates, additive light, paths and gradients only; `t` is seconds (for flicker), `seed` keeps each
 * call's randomness steady from frame to frame.
 */

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export type BaanKind = PowerKind | 'param';

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a: number): void {
  if (r <= 0 || a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/**
 * The arrow, nock at (x, y), pointing along `ang`, `len` px long. `power` 0..1 is how much of the astra has gathered
 * in it (the element grows with it). Draws in the current composite mode for the body, additive for the light.
 */
export function divyaBaan(
  ctx: Ctx,
  kind: BaanKind,
  x: number,
  y: number,
  ang: number,
  len: number,
  power: number,
  core: string,
  glowC: string,
  t: number,
  seed: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const p = Math.max(0, Math.min(1, power));
  const head = len;

  // the element round the shaft, behind the arrow's body
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, head * 0.55, 0, len * 0.6 * (0.5 + p), glowC, 0.25 + 0.3 * p);
  aura(ctx, kind, len, p, core, glowC, t, seed);

  // the body: dark outline, then gold shaft
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1a0f08';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(head - 8, 0);
  ctx.stroke();
  ctx.strokeStyle = '#d4a12a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, -0.5);
  ctx.lineTo(head - 10, -0.5);
  ctx.stroke();
  // gold bands on the shaft
  ctx.fillStyle = '#fde68a';
  for (const b of [0.22, 0.62]) ctx.fillRect(head * b - 1.5, -2.5, 3, 5);
  // fletching: three swept feathers in the astra's colour
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#1a0f08';
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(-7, s * 9);
    ctx.lineTo(13, s * 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glowC;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-4, s * 7);
    ctx.lineTo(11, s * 2);
    ctx.closePath();
    ctx.fill();
  }
  // the head: a leaf blade with a ridge, white hot at the point
  ctx.fillStyle = '#1a0f08';
  ctx.beginPath();
  ctx.moveTo(head + 12, 0);
  ctx.quadraticCurveTo(head, -9, head - 10, -4);
  ctx.lineTo(head - 10, 4);
  ctx.quadraticCurveTo(head, 9, head + 12, 0);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(head + 9, 0);
  ctx.quadraticCurveTo(head, -6.5, head - 8, -2.5);
  ctx.lineTo(head - 8, 2.5);
  ctx.quadraticCurveTo(head, 6.5, head + 9, 0);
  ctx.fill();
  ctx.strokeStyle = glowC;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(head - 8, 0);
  ctx.lineTo(head + 8, 0);
  ctx.stroke();

  // the light at the point
  ctx.globalCompositeOperation = 'lighter';
  const flick = 0.85 + 0.15 * Math.sin(t * 31 + seed);
  glow(ctx, head + 6, 0, (6 + 10 * p) * flick, '#ffffff', 0.8);
  glow(ctx, head + 6, 0, (14 + 22 * p) * flick, glowC, 0.45 * (0.4 + p));
  // a four-point star glint
  if (p > 0.2) {
    const s = (8 + 22 * p) * flick;
    ctx.globalAlpha = Math.min(1, p);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(head + 6 - s, 0);
    ctx.lineTo(head + 6, -1.6);
    ctx.lineTo(head + 6 + s, 0);
    ctx.lineTo(head + 6, 1.6);
    ctx.closePath();
    ctx.moveTo(head + 6, -s * 0.7);
    ctx.lineTo(head + 7.6, 0);
    ctx.lineTo(head + 6, s * 0.7);
    ctx.lineTo(head + 4.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The element wrapped round the arrow (arrow space: shaft along +x from 0 to len). Additive. */
function aura(
  ctx: Ctx,
  kind: BaanKind,
  len: number,
  p: number,
  core: string,
  glowC: string,
  t: number,
  seed: number,
): void {
  if (p <= 0.02) return;
  const r = rng(seed + 17);
  switch (kind) {
    case 'agni': {
      // flame tongues licking back along the shaft
      for (let i = 0; i < 9; i++) {
        const u = (i / 9 + t * 1.6 + r() * 0.1) % 1;
        const x = len + 6 - u * (len + 16);
        const h = (6 + 14 * (1 - u)) * p * (0.7 + 0.3 * Math.sin(t * 20 + i * 2));
        const side = i % 2 ? -1 : 1;
        ctx.globalAlpha = (1 - u) * 0.9;
        ctx.fillStyle = i % 3 ? '#ff7a1a' : '#ffd166';
        ctx.beginPath();
        ctx.moveTo(x + 6, 0);
        ctx.quadraticCurveTo(x, side * h, x - 10, side * h * 0.4);
        ctx.quadraticCurveTo(x - 2, 0, x + 6, 0);
        ctx.fill();
      }
      break;
    }
    case 'jal': {
      // a double helix of water spiralling up the shaft
      for (let h = 0; h < 2; h++)
        for (let i = 0; i < 14; i++) {
          const u = i / 14;
          const a = u * TAU * 2 + t * 9 + h * Math.PI;
          const x = u * (len + 8);
          const y = Math.sin(a) * 7 * p;
          ctx.globalAlpha = (0.4 + 0.6 * (Math.cos(a) * 0.5 + 0.5)) * p;
          ctx.fillStyle = i % 2 ? '#7dd3fc' : '#e0f7ff';
          ctx.beginPath();
          ctx.arc(x, y, 1.6 + Math.cos(a) * 0.8 + 0.6, 0, TAU);
          ctx.fill();
        }
      break;
    }
    case 'vayu':
    case 'shyen': {
      // wind ribbons streaming back (golden for the eagle)
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        const ph = t * 14 + i * 1.3;
        ctx.globalAlpha = 0.7 * p;
        ctx.strokeStyle = kind === 'shyen' ? (i % 2 ? '#fcd34d' : '#fff7d6') : i % 2 ? '#e2e8f0' : '#ffffff';
        ctx.beginPath();
        for (let j = 0; j <= 12; j++) {
          const x = len + 8 - j * ((len + 30) / 12);
          const y = Math.sin(ph - j * 0.7) * (3 + j * 0.9) * p * (i % 2 ? 1 : -1);
          if (j) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      if (kind === 'shyen') {
        // a pair of golden wings opening off the fletching
        for (const s of [-1, 1]) {
          ctx.globalAlpha = 0.8 * p;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.quadraticCurveTo(-4, s * 26 * p, -18, s * 30 * p);
          ctx.quadraticCurveTo(-2, s * 12 * p, 14, 0);
          ctx.fill();
        }
      }
      break;
    }
    case 'vidyut': {
      // lightning crackling along the shaft, flickering every frame
      const f = Math.floor(t * 30);
      const q = rng(seed + f);
      ctx.lineWidth = 1.5;
      for (let b = 0; b < 3; b++) {
        ctx.globalAlpha = 0.9 * p;
        ctx.strokeStyle = b ? '#67e8f9' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(len + 8, 0);
        for (let j = 1; j <= 7; j++) ctx.lineTo(len + 8 - j * ((len + 20) / 7), (q() - 0.5) * 18 * p);
        ctx.stroke();
      }
      break;
    }
    case 'naga': {
      // a green serpent coiled up the shaft, its head at the point
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#4ade80';
      ctx.globalAlpha = 0.9 * p;
      ctx.beginPath();
      for (let j = 0; j <= 24; j++) {
        const u = j / 24;
        const x = u * len;
        const y = Math.sin(u * TAU * 2.5 + t * 6) * 6 * p;
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.ellipse(len - 4, Math.sin(TAU * 2.5 + t * 6) * 6 * p - 5, 5 * p, 3.5 * p, 0, 0, TAU);
      ctx.fill();
      break;
    }
    case 'chakram': {
      // a golden disc turning at the point
      const R = 14 * p;
      ctx.save();
      ctx.translate(len + 4, 0);
      ctx.rotate(t * 18);
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3);
        ctx.lineTo(Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'singularity': {
      // a dark star at the point with light swirling into it
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 5;
        const d = (8 + ((i * 7) % 11)) * p;
        ctx.globalAlpha = 0.8 * p;
        ctx.fillStyle = i % 2 ? '#c4b5fd' : '#8b5cf6';
        ctx.fillRect(len + 6 + Math.cos(a) * d - 1, Math.sin(a) * d - 1, 2, 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = p;
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.arc(len + 6, 0, 5 * p, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      break;
    }
    case 'maya': {
      // mirror shards orbiting the arrow
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + t * 3;
        const x = len * 0.5 + Math.cos(a) * len * 0.55;
        const y = Math.sin(a) * 14 * p;
        ctx.globalAlpha = 0.85 * p;
        ctx.fillStyle = i % 2 ? '#f5d0fe' : '#c084fc';
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x - 3, y);
        ctx.fill();
      }
      break;
    }
    default: {
      // tej and the paramastra: sun rays turning round the point
      ctx.save();
      ctx.translate(len + 6, 0);
      ctx.rotate(t * 1.5);
      ctx.globalAlpha = 0.6 * p;
      ctx.fillStyle = core;
      for (let i = 0; i < 12; i++) {
        ctx.rotate(TAU / 12);
        ctx.beginPath();
        ctx.moveTo(4, -1.5);
        ctx.lineTo(10 + 26 * p * (i % 2 ? 0.6 : 1), 0);
        ctx.lineTo(4, 1.5);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  void glowC;
}

/** A point on the flight from `a` (the bow) to `b` (the sky), bowed upward through `c`. */
export function flight(
  a: { x: number; y: number },
  c: { x: number; y: number },
  b: { x: number; y: number },
  u: number,
): { x: number; y: number; ang: number } {
  const v = 1 - u;
  const x = v * v * a.x + 2 * v * u * c.x + u * u * b.x;
  const y = v * v * a.y + 2 * v * u * c.y + u * u * b.y;
  const dx = 2 * v * (c.x - a.x) + 2 * u * (b.x - c.x);
  const dy = 2 * v * (c.y - a.y) + 2 * u * (b.y - c.y);
  return { x, y, ang: Math.atan2(dy, dx) };
}

/**
 * The comet trail behind the arrow in flight, `u` its progress 0..1 along the flight, shedding the astra's element
 * (embers, droplets, wind streaks, sparks, feathers). Additive.
 */
export function baanTrail(
  ctx: Ctx,
  kind: BaanKind,
  a: { x: number; y: number },
  c: { x: number; y: number },
  b: { x: number; y: number },
  u: number,
  fade: number,
  k: number,
  core: string,
  glowC: string,
  t: number,
  seed: number,
): void {
  if (fade <= 0.01 || u <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const tail = Math.max(0, u - 0.55);
  const M = 18;
  // the ribbon: wide and soft, then a bright core
  for (const [w, col, al] of [
    [22 * k, glowC, 0.35],
    [10 * k, glowC, 0.7],
    [4 * k, core, 1],
  ] as const) {
    for (let j = 0; j < M; j++) {
      const u0 = tail + ((u - tail) * j) / M;
      const u1 = tail + ((u - tail) * (j + 1)) / M;
      const p0 = flight(a, c, b, u0);
      const p1 = flight(a, c, b, u1);
      const f = (j + 1) / M;
      ctx.globalAlpha = al * f * fade;
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(0.5, w * f);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }
  // what the arrow sheds as it climbs
  const r = rng(seed + 29);
  const N = 40;
  for (let i = 0; i < N; i++) {
    const at = r(); // where along the flight it was shed
    const side = r() - 0.5;
    const sz = 1 + r() * 2.5;
    if (at > u) continue;
    const age = (u - at) * 2.2; // 0 fresh .. 1 gone
    if (age > 1) continue;
    const q = flight(a, c, b, at);
    const nx = -Math.sin(q.ang);
    const ny = Math.cos(q.ang);
    let x = q.x + nx * side * 16 * k;
    let y = q.y + ny * side * 16 * k;
    ctx.globalAlpha = (1 - age) * fade;
    switch (kind) {
      case 'agni':
        y -= age * 30; // embers rise
        x += side * age * 20;
        ctx.fillStyle = i % 3 ? '#ff9a3c' : '#ffe08a';
        ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        break;
      case 'jal':
        y += age * age * 60; // droplets fall
        ctx.fillStyle = i % 2 ? '#7dd3fc' : '#e0f7ff';
        ctx.beginPath();
        ctx.ellipse(x, y, sz * 0.7, sz * 1.3, 0, 0, TAU);
        ctx.fill();
        break;
      case 'vayu':
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 4 + age * 14, t * 6 + i, t * 6 + i + 2.2);
        ctx.stroke();
        break;
      case 'vidyut': {
        ctx.strokeStyle = i % 2 ? '#67e8f9' : '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + side * 10, y + 5);
        ctx.lineTo(x - side * 4, y + 11);
        ctx.stroke();
        break;
      }
      case 'shyen':
        y += age * 26;
        ctx.fillStyle = '#fcd34d';
        ctx.beginPath();
        ctx.ellipse(x, y, sz * 2.4, sz * 0.8, t * 3 + i, 0, TAU);
        ctx.fill();
        break;
      default:
        ctx.fillStyle = i % 3 ? glowC : core;
        ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
  }
  ctx.restore();
}

/** A small mandala turning at the arrowhead while the string is drawn. Additive. */
export function miniYantra(
  ctx: Ctx,
  x: number,
  y: number,
  R: number,
  a: number,
  core: string,
  glowC: string,
  t: number,
): void {
  if (a <= 0.01 || R <= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.globalAlpha = a;
  ctx.strokeStyle = core;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = glowC;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.72, 0, TAU);
  ctx.stroke();
  // petals turning one way, ticks the other
  ctx.save();
  ctx.rotate(t * 1.8);
  ctx.fillStyle = glowC;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath();
    ctx.moveTo(R * 0.2, 0);
    ctx.quadraticCurveTo(R * 0.46, -R * 0.16, R * 0.7, 0);
    ctx.quadraticCurveTo(R * 0.46, R * 0.16, R * 0.2, 0);
    ctx.fill();
  }
  ctx.restore();
  ctx.rotate(-t * 2.4);
  ctx.fillStyle = core;
  for (let i = 0; i < 16; i++) {
    ctx.rotate(TAU / 16);
    ctx.fillRect(R - 1, -1, i % 2 ? 4 : 7, 2);
  }
  ctx.restore();
}

/**
 * A lotus of light seen side on, its base at (x, y), opening along `ang` (the way the arrow flies). `open` 0..1.
 * Three rings of petals (pink outside, cream inside), a gold heart and a halo. Additive glow, solid petals.
 */
export function lotus(
  ctx: Ctx,
  x: number,
  y: number,
  R: number,
  ang: number,
  open: number,
  a: number,
  t: number,
): void {
  if (a <= 0.01 || R <= 1) return;
  const o = Math.max(0, Math.min(1, open));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, R * 0.5, 0, R * 2.2, 'rgba(255,200,230,0.9)', 0.55 * a);
  glow(ctx, R * 0.4, 0, R * 1.1, 'rgba(255,236,170,1)', 0.7 * a);
  ctx.globalCompositeOperation = 'source-over';
  const layers: [number, number, string, string][] = [
    // spread (radians either side), length, fill, edge
    [1.25, 1.0, '#f472b6', '#9d174d'],
    [0.85, 0.92, '#f9a8d4', '#be185d'],
    [0.45, 0.8, '#fff1f2', '#f472b6'],
  ];
  for (const [spread, L, fill, edge] of layers) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1)) * 2 - 1; // -1..1 across the fan
      const pa = s * spread * o + Math.sin(t * 2 + i) * 0.02;
      const len = R * L * (0.75 + 0.25 * (1 - Math.abs(s))) * (0.4 + 0.6 * o);
      const w = R * 0.2 * (1 - Math.abs(s) * 0.4);
      ctx.save();
      ctx.rotate(pa);
      ctx.globalAlpha = a;
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -w * 1.15, len + 2, 0);
      ctx.quadraticCurveTo(len * 0.5, w * 1.15, 0, 0);
      ctx.fill();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(len * 0.5, -w, len, 0);
      ctx.quadraticCurveTo(len * 0.5, w, 1, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  // the gold heart and its seeds of light
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(R * 0.18, 0, R * 0.16, R * 0.26 * (0.5 + 0.5 * o), 0, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {
    const pa = (i / 9 - 0.5) * 1.6 * o;
    const d = R * (1.05 + 0.25 * Math.sin(t * 4 + i));
    ctx.fillStyle = '#fff7d6';
    ctx.fillRect(Math.cos(pa) * d - 1, Math.sin(pa) * d - 1, 2, 2);
  }
  ctx.restore();
}
