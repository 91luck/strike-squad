/**
 * Painted foes: whole creatures cut from the concept atlas (art3d/ai_foes.py → assets/painted/foes.webp + .json), drawn
 * with simple motion instead of a skeleton: a rocking hop while walking, a breath while still, a hover and a wing beat for
 * the flyers. Until the atlas has loaded `drawPainted` returns false and the old drawing is used.
 */

type Ctx = CanvasRenderingContext2D;

interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** size in game px */
  ww: number;
  wh: number;
  /** which way it faces in the picture */
  right: boolean;
  fly: boolean;
  /** game px of the baked ink line around the figure (the feet sit this far above the picture's bottom) */
  pad?: number;
}

const metas = import.meta.glob<Record<string, Frame>>('../assets/painted/foes.json', {
  eager: true,
  import: 'default',
});
const urls = import.meta.glob<string>('../assets/painted/foes.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const meta = Object.values(metas)[0] ?? {};
let img: HTMLImageElement | null = null;
let ready = false;

function load(): void {
  if (img || typeof Image === 'undefined') return;
  const url = Object.values(urls)[0];
  if (!url) return;
  img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    ready = true;
  };
  img.src = url;
}

/** The foe kinds that have a painting. */
export const PAINTED = new Set<string>(Object.keys(meta));

/** Starts loading the atlas (the renderer asks when a level begins). */
export function preloadPainted(): void {
  load();
}

/**
 * Draws foe `kind` standing (feet) at (x, y) facing `f` (+1 right, -1 left). `moving` makes it hop; `flash` is the hit flash.
 * Returns false while the atlas is not there yet.
 */
export function drawPainted(
  ctx: Ctx,
  kind: string,
  x: number,
  y: number,
  f: number,
  nowMs: number,
  id: number,
  moving: boolean,
  flash: boolean,
): boolean {
  load();
  const fr = meta[kind];
  if (!fr || !ready || !img) return false;
  const t = nowMs / 1000;
  const k = fr.wh / fr.h;
  let lift = 0;
  let rock = 0;
  let sy = 1;
  if (fr.fly) {
    lift = Math.sin(t * 5 + id) * 3 + 6;
    sy = 1 + Math.sin(t * 16 + id) * 0.05;
    rock = Math.sin(t * 5 + id) * 0.04;
  } else if (moving) {
    lift = Math.abs(Math.sin(t * 11 + id)) * 2.2;
    // a stride rock, leaning a little into the walk
    rock = Math.sin(t * 11 + id) * 0.05 + 0.04;
  } else {
    sy = 1 + Math.sin(t * 2.4 + id) * 0.018;
  }
  // a hit: squashed and knocked back for the flash
  let sx = 1;
  if (flash) {
    sx = 1.07;
    sy *= 0.93;
    rock -= 0.08;
  }
  // a soft shadow on the ground (smaller and fainter the higher a flyer hovers)
  const sw = fr.ww * (fr.fly ? 0.32 : 0.42);
  ctx.save();
  ctx.globalAlpha = fr.fly ? 0.18 : 0.32;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(
    Math.round(x),
    Math.round(y) + 1,
    sw * (1 - lift * 0.02),
    Math.max(1.5, sw * 0.18),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - lift + (fr.pad ?? 0)));
  ctx.rotate(rock * f);
  ctx.scale((fr.right ? f : -f) * sx, sy);
  if (flash) ctx.filter = 'brightness(2.2)';
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, fr.x, fr.y, fr.w, fr.h, (-fr.w * k) / 2, -fr.h * k, fr.w * k, fr.h * k);
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
  return true;
}

/*
 * Frame-animated foes (art3d/ai_anim.py → assets/painted/anim/<kind>.webp + .json): real walk, attack, hit and death
 * frames from a one-character sprite sheet. A kind with a sheet uses these instead of the single painting above.
 */

export type Clip = 'idle' | 'walk' | 'attack' | 'hit' | 'death';

interface AnimMeta {
  ss: number;
  right: boolean;
  /** x, y, w, h in the atlas, then the body's x and the feet's y within the frame */
  frames: [number, number, number, number, number, number][];
  /** a sheet may have only some clips (a walk alone): the others fall back to the walk, or the old drawing */
  clips: Partial<Record<Clip, { f: number[]; fps: number }>>;
}

const animMetas = import.meta.glob<AnimMeta>('../assets/painted/anim/*.json', {
  eager: true,
  import: 'default',
});
const animUrls = import.meta.glob<string>('../assets/painted/anim/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const base = (p: string): string => p.slice(p.lastIndexOf('/') + 1).replace(/\.\w+$/, '');
const anims = new Map<string, { meta: AnimMeta; url: string; img?: HTMLImageElement; ready: boolean }>();
for (const [p, meta] of Object.entries(animMetas)) {
  const url = Object.entries(animUrls).find(([q]) => base(q) === base(p))?.[1];
  if (url) anims.set(base(p), { meta, url, ready: false });
}

/** The foe kinds that have frame animation. */
export const ANIMATED = new Set<string>(anims.keys());

function loadAnim(kind: string): ReturnType<typeof anims.get> {
  const a = anims.get(kind);
  if (!a || a.img || typeof Image === 'undefined') return a;
  a.img = new Image();
  a.img.decoding = 'async';
  a.img.onload = () => {
    a.ready = true;
  };
  a.img.src = a.url;
  return a;
}

export function preloadAnimated(): void {
  for (const k of anims.keys()) loadAnim(k);
}

/** How long a clip takes once through, in seconds. */
export function hasClip(kind: string, clip: Clip): boolean {
  return !!anims.get(kind)?.meta.clips[clip];
}

export function clipSeconds(kind: string, clip: Clip): number {
  const c = anims.get(kind)?.meta.clips[clip];
  return c ? c.f.length / c.fps : 0;
}

/**
 * Draws foe `kind` (feet at x, y, facing f) at `sec` seconds into `clip`; a looping clip wraps, the others stop on their
 * last frame. Returns false until the frames have loaded (the caller then draws the old way).
 */
export function drawAnimated(
  ctx: Ctx,
  kind: string,
  x: number,
  y: number,
  f: number,
  clip: Clip,
  sec: number,
  loop: boolean,
  flash: boolean,
  alpha = 1,
): boolean {
  const a = loadAnim(kind);
  if (!a || !a.ready || !a.img) return false;
  const c = a.meta.clips[clip] ?? a.meta.clips.walk ?? a.meta.clips.idle;
  if (!c) return false;
  let i = Math.floor(Math.max(0, sec) * c.fps);
  i = loop ? i % c.f.length : Math.min(i, c.f.length - 1);
  const fr = a.meta.frames[c.f[i] ?? 0];
  if (!fr) return false;
  const [fx, fy, fw, fh, ax, ay] = fr;
  const k = 1 / a.meta.ss;
  if (clip !== 'death') {
    const sw = 13;
    ctx.save();
    ctx.globalAlpha = 0.32 * alpha;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) + 1, sw, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(a.meta.right ? f : -f, 1);
  if (flash) ctx.filter = 'brightness(2.2)';
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(a.img, fx, fy, fw, fh, -ax * k, -ay * k, fw * k, fh * k);
  ctx.imageSmoothingEnabled = smooth;
  ctx.restore();
  return true;
}
