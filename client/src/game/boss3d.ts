/**
 * The saga bosses' rendered parts (Blender, art3d/boss_rig.py → art3d/pack_boss.py): one atlas per boss,
 * `assets/bosses3d/<boss>.webp` + `.json`. A part is drawn by its pivot at a world point; arms (and the mace) are
 * modelled hanging straight down from the pivot and are turned and stretched to reach a given point, so a boss's
 * draw code keeps computing the same shoulder and hand positions its 2D drawing used and the attacks read as before.
 *
 * Loading is lazy (the first request starts it) and never blocks: until the atlas has arrived, `bossReady` is false
 * and the draw code falls back to its 2D drawing.
 */

type Ctx = CanvasRenderingContext2D;

interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
  /** pivot in atlas pixels from the part's top-left */
  ax: number;
  ay: number;
  /** modelled length in world px (arms, maces) */
  len?: number;
}
/** A boss cut into pieces (art3d rig build): where each piece hangs, and the order they are drawn in. */
interface Rig {
  /** atlas px from the hips (the torso's pivot) down to the feet */
  ground: number;
  /** each piece's pivot: on the torso (`at` from the hips) or on another piece (`on`, `at` in that piece's frame) */
  joints: Record<string, { at: [number, number]; on?: string }>;
  order: string[];
}
interface Meta {
  ss: number;
  parts: Record<string, Part>;
  rig?: Rig;
}

const metas = import.meta.glob<Meta>('../assets/bosses3d/*.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('../assets/bosses3d/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const atlases = new Map<string, { img: HTMLImageElement; ready: boolean; meta: Meta }>();

function atlas(boss: string): { img: HTMLImageElement; ready: boolean; meta: Meta } | undefined {
  let a = atlases.get(boss);
  if (a) return a;
  const meta = metas[`../assets/bosses3d/${boss}.json`];
  const url = urls[`../assets/bosses3d/${boss}.webp`];
  if (!meta || !url || typeof Image === 'undefined') return undefined;
  const img = new Image();
  img.decoding = 'async';
  a = { img, ready: false, meta };
  const entry = a;
  img.onload = () => {
    entry.ready = true;
  };
  img.src = url;
  atlases.set(boss, a);
  return a;
}

/** True once the boss's rendered parts can be drawn (and starts loading them the first time it is asked). */
export function bossReady(boss: string): boolean {
  return atlas(boss)?.ready ?? false;
}

/** How tall the boss's painting stands in the world (px), for the camera; 0 if it has none. */
export function bossDrawnHeight(boss: string): number {
  const m = metas[`../assets/bosses3d/${boss}.json`];
  if (!m) return 0;
  let h = 0;
  for (const k of ['body', 'frame', 'gate'] as const) {
    const p = m.parts[k];
    if (p) h = Math.max(h, p.ay / m.ss);
  }
  return h;
}

/** Whether a rendered atlas exists for this boss at all. */
export function hasBoss3d(boss: string): boolean {
  return `../assets/bosses3d/${boss}.json` in metas;
}

/**
 * Draws `part` with its pivot at world (x, y): turned by `angle` (radians, clockwise), mirrored when `flip`, and
 * stretched along its length by `stretch`.
 */
export function drawPart(
  ctx: Ctx,
  boss: string,
  part: string,
  x: number,
  y: number,
  angle = 0,
  flip = false,
  stretch = 1,
): void {
  const a = atlas(boss);
  const p = a?.meta.parts[part];
  if (!a?.ready || !p) return;
  if (motion && motion.boss === boss && PUPPET.has(part) && !angle && stretch === 1) {
    if (a.meta.rig) rig(ctx, a.img, a.meta, x, y, motion);
    else puppet(ctx, a.img, p, a.meta.ss, x, y, flip, motion);
    return;
  }
  const k = 1 / a.meta.ss;
  ctx.save();
  // the bosses' hit flash (a brightness filter) is made for flat colours; on lit 3D it would bleach the figure white
  if (ctx.filter.startsWith('brightness')) ctx.filter = 'brightness(1.25)';
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.scale(flip ? -k : k, k * stretch);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(a.img, p.x, p.y, p.w, p.h, -p.ax, -p.ay, p.w, p.h);
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
}

/**
 * Draws a limb part (modelled hanging straight down from its pivot) from (sx, sy) reaching to (hx, hy): turned to
 * point there and stretched to the distance.
 */
export function drawLimb(
  ctx: Ctx,
  boss: string,
  part: string,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  flip = false,
): void {
  const a = atlas(boss);
  const p = a?.meta.parts[part];
  if (!p) return;
  const dx = hx - sx;
  const dy = hy - sy;
  const L = Math.hypot(dx, dy);
  drawPart(ctx, boss, part, sx, sy, Math.atan2(-dx, dy), flip, p.len ? L / p.len : 1);
}

/** The boss's rendered face (for the story comms), or undefined until loaded / where there is none. */
export function bossFace(
  boss: string,
): { img: HTMLImageElement; x: number; y: number; w: number; h: number } | undefined {
  const a = atlas(boss);
  const p = a?.meta.parts.face;
  if (!a?.ready || !p) return undefined;
  return { img: a.img, x: p.x, y: p.y, w: p.w, h: p.h };
}

// ------------------------------------------------------------------ the living painting

/**
 * How a painted boss is moving this frame, set by the renderer round its draw (setBossMotion). The painting is one
 * picture, so it is bent like a puppet: cut into thin rows, each row shifted and scaled on its own.
 *
 *   stride / phase  legs scissor apart and together as it walks (the rows below the hips, split down the middle)
 *   lean            the body bends from the feet, more at the head: back in the wind-up, through in the blow (world
 *                   px at the top of the head, + toward world right)
 *   crouch          sinks before a leap or a blow and springs back
 *   recoil          a hit pushes the upper body back (world px, + toward world right)
 *   breath          the chest swells and falls; idle sway on top
 */
export interface BossMotion {
  boss: string;
  t: number;
  phase: number;
  stride: number;
  lean: number;
  crouch: number;
  recoil: number;
  /** which way it faces (+1 right) */
  face: number;
  /** the attack: -1..0 drawing back through the wind-up, then 0..1 through the blow (0 at rest) */
  swing: number;
}

let motion: BossMotion | null = null;
const PUPPET = new Set(['body', 'frame']);

export function setBossMotion(m: BossMotion | null): void {
  motion = m;
}

const ROWS = 30;
/** Rows below this share of the height (from the feet) are legs. */
const HIP = 0.44;

function puppet(
  ctx: Ctx,
  img: HTMLImageElement,
  p: Part,
  ss: number,
  x: number,
  y: number,
  flip: boolean,
  m: BossMotion,
): void {
  const k = 1 / ss;
  const sgn = flip ? -1 : 1;
  ctx.save();
  if (ctx.filter.startsWith('brightness')) ctx.filter = 'brightness(1.25)';
  ctx.translate(x, y);
  ctx.scale(flip ? -k : k, k);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  // world px → atlas px, mirrored with the painting
  const toLocal = (wx: number): number => (wx * ss) / sgn;
  const breath = Math.sin(m.t * 2.3);
  const sway = Math.sin(m.t * 1.3) * 3.5;
  // the whole figure sinks in a crouch and breathes a little in height
  const sy = 1 - 0.12 * m.crouch + 0.014 * breath;
  const rh = p.h / ROWS;
  const hipPx = p.ay * HIP;
  for (let r = 0; r < ROWS; r++) {
    const top = r * rh;
    const mid = top + rh / 2;
    const v = Math.max(0, Math.min(1, (p.ay - mid) / p.ay)); // 0 at the feet, 1 at the head
    const bend = v ** 1.6;
    const off = toLocal((m.lean + sway) * bend + m.recoil * v * v);
    // the chest swells with the breath
    const chest = Math.exp(-(((v - 0.66) / 0.16) ** 2));
    const sx = 1 + (0.045 * breath + 0.05 * m.crouch) * chest;
    const dy = (top - p.ay) * sy;
    const dh = rh * sy + 1;
    if (p.ay - mid < hipPx && m.stride > 0.01) {
      // legs: left and right of the middle, swinging opposite ways, the foot that swings forward lifted
      const leg = 1 - (p.ay - mid) / hipPx; // 1 at the feet, 0 at the hips
      const swing = Math.sin(m.phase) * m.stride * 16 * ss * leg;
      const lift = Math.max(0, Math.cos(m.phase)) * m.stride * 7 * ss * leg * leg;
      const lift2 = Math.max(0, -Math.cos(m.phase)) * m.stride * 7 * ss * leg * leg;
      const half = p.ax;
      ctx.drawImage(img, p.x, p.y + top, half, rh, -p.ax + off + swing, dy - lift, half, dh);
      ctx.drawImage(img, p.x + half, p.y + top, p.w - half, rh, off - swing, dy - lift2, p.w - half, dh);
    } else {
      const w = p.w * sx;
      ctx.drawImage(img, p.x, p.y + top, p.w, rh, -p.ax * sx + off, dy, w, dh);
    }
  }
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
}

// ------------------------------------------------------------------ the rigged boss

/**
 * A boss built from its pieces (head, body, arms, legs, cloak, tail, weapon): each piece turns about its own joint.
 * Legs stride as it walks, the weapon arm is raised in the wind-up and brought through in the blow, the other arm
 * and the head follow, the body leans and sinks, the cloak and tail trail. Pieces face right; mirrored to face left.
 */
/** Where each rigged boss's head was drawn last (in the coordinates it was drawn in), for things worn on it. */
const headAt = new Map<string, { x: number; y: number }>();
export function rigHead(boss: string): { x: number; y: number } | undefined {
  return headAt.get(boss);
}

function rig(ctx: Ctx, img: HTMLImageElement, meta: Meta, x: number, y: number, m: BossMotion): void {
  const R = meta.rig as Rig;
  const P = meta.parts;
  const k = 1 / meta.ss;
  const t = m.t;
  const walk = Math.sin(m.phase);
  const breath = Math.sin(t * 2.3);
  // the weapon arm: hangs, rises back over the shoulder in the wind-up, comes through in the blow
  const sw = m.swing;
  // (clockwise is +: the arm hanging down at 0 swings back and up to about +2.3, then over the top and down in front
  // to about +6, a turn later)
  const ease = (u: number): number => 1 - (1 - u) ** 3;
  const armF = sw < 0 ? 0.1 - 2.2 * sw : sw > 0 ? 2.3 + 3.9 * ease(Math.min(1, sw * 1.3)) : 0.1;
  const lean = Math.max(-0.35, Math.min(0.35, m.lean / 160));
  const ang: Record<string, number> = {
    rig_torso: lean * 0.6 + (sw < 0 ? 0.1 * sw : sw > 0 ? 0.12 * (1 - sw) : 0) + Math.sin(t * 1.3) * 0.015,
    rig_head: Math.sin(t * 1.7) * 0.05 - lean * 0.3,
    rig_armF: armF + Math.sin(t * 1.9) * 0.05 - walk * m.stride * 0.25,
    rig_armB: 0.05 + Math.sin(t * 1.9 + 1) * 0.06 + walk * m.stride * 0.3 - sw * 0.25,
    rig_legF: walk * m.stride * 0.42 - m.crouch * 0.18,
    rig_legB: -walk * m.stride * 0.42 + m.crouch * 0.18,
    rig_cloak: -0.04 - Math.abs(walk) * m.stride * 0.08 + Math.sin(t * 1.4) * 0.03,
    rig_tail: Math.sin(t * 2.1) * 0.12 + walk * m.stride * 0.1,
    rig_sword: -0.35,
    rig_shield: 0,
  };
  // the hips sink in a crouch and bob as it walks
  const bob = -Math.abs(walk) * m.stride * 4 + m.crouch * 10 + breath * 0.8;
  const placed = new Map<string, { x: number; y: number; a: number }>();
  const place = (name: string): { x: number; y: number; a: number } => {
    const got = placed.get(name);
    if (got) return got;
    let out: { x: number; y: number; a: number };
    if (name === 'rig_torso') out = { x: 0, y: -R.ground + bob * meta.ss, a: ang.rig_torso ?? 0 };
    else {
      const j = R.joints[name];
      const base = place(j?.on ?? 'rig_torso');
      const [ax, ay] = j?.at ?? [0, 0];
      const c = Math.cos(base.a);
      const s = Math.sin(base.a);
      out = {
        x: base.x + ax * c - ay * s,
        y: base.y + ax * s + ay * c,
        a: (j?.on ? base.a : 0) + (ang[name] ?? 0) + (j?.on ? 0 : base.a * 0.5),
      };
    }
    placed.set(name, out);
    return out;
  };
  ctx.save();
  if (ctx.filter.startsWith('brightness')) ctx.filter = 'brightness(1.25)';
  ctx.translate(x + m.recoil, y);
  ctx.scale((m.face < 0 ? -1 : 1) * k, k);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  for (const name of R.order) {
    const p = P[name];
    if (!p) continue;
    const q = place(name);
    if (name === 'rig_head')
      headAt.set(m.boss, { x: x + m.recoil + (m.face < 0 ? -1 : 1) * q.x * k, y: y + q.y * k });
    ctx.save();
    ctx.translate(q.x, q.y);
    if (q.a) ctx.rotate(q.a);
    ctx.drawImage(img, p.x, p.y, p.w, p.h, -p.ax, -p.ay, p.w, p.h);
    ctx.restore();
  }
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
}
