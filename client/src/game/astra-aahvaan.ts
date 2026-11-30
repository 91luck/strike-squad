import type { PowerKind } from '@strikesquad/shared';
import { CINE_COLOR } from './astra-cine';
import { drawImpact } from './astra-impact';
import { baanTrail, divyaBaan, flight, miniYantra } from './astra-baan';

/**
 * Astra aahvaan: how an astra is called, on the field, by the small soldier you are playing. No close shot, no
 * blank screen, no text.
 *
 *   1. sandhan  (0 – 0.55 s)  the bow comes up to the sky and the string is drawn; the astra's divya baan forms on it
 *                              (astra-baan.ts), its element wrapped round it (flames, water, wind, lightning, a
 *                              serpent, feathers, a disc, sun rays, a void, mirror shards), a small mandala turning at
 *                              its head and light streaming in, a ring of light at the soldier's feet
 *   2. prayog   (0.55 – 0.95) loosed, the arrow climbs into the sky on a comet trail shedding its element
 *   3. sahasra  (0.95 – 1.6)  at the top it bursts in a mandala of light and the one becomes a thousand: a storm of
 *                              the element comes down across the enemy (fire comets, rain arrows, serpents,
 *                              lightning, discs, golden feathers, sun rays, mirror shards, a whirlwind, falling stars)
 *   4. prahaar  (1.25 – 2.35) where it lands: a dome of light, pillars, the ground glowing, and it fades
 *
 * Your own call is full size and gives a soft flash at the burst and the strike; a squadmate's is smaller. The game
 * never waits for it: the astra's real effect (sim) has already started underneath.
 */

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export type ShowKind = PowerKind | 'param';

/** The string drawn and the astra gathered in the arrow (seconds). */
const INVOKE = 0.55;
/** The arrow at the top of its climb, where it bursts. */
const RELEASE = 0.95;
/** The storm and the strike were timed for a burst at 0.6 s; they run this much later now. */
const SHIFT = RELEASE - 0.6;
const DUR = 2.0 + SHIFT;
/** The bow is raised this far above level (radians) to send the arrow into the sky. */
export const AIM = 0.8;
/** When the arrow bursts in the sky (ms after the call): the astra's creature rises then (astra-cine.ts). */
export const BURST_MS = RELEASE * 1000;

interface Show {
  kind: ShowKind;
  x: number;
  y: number;
  f: 1 | -1;
  born: number;
  mine: boolean;
  /** the caller's hero (the close shot draws them) */
  hero: number;
  /** shakes already given: release, impact */
  shook: number;
  seed: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const ease = (t: number): number => 1 - (1 - t) ** 3;
/** 0 → 1 over [a, b] */
const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
/** up over [a, b], held, down over [c, d] */
const window4 = (t: number, a: number, b: number, c: number, d: number): number =>
  Math.min(span(t, a, b), 1 - span(t, c, d));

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

export class AstraShow {
  private list: Show[] = [];

  play(kind: ShowKind, x: number, y: number, f: 1 | -1, nowMs: number, mine: boolean, hero = 0): void {
    if (this.list.length > 4) this.list.shift();
    this.list.push({
      kind,
      x,
      y,
      f,
      born: nowMs,
      mine,
      hero,
      shook: 0,
      seed: (Math.floor(x) * 31 + nowMs) | 0,
    });
  }

  /** Seconds since the call.  */
  private static fieldT(c: Show, nowMs: number): number {
    return (nowMs - c.born) / 1000;
  }

  clear(): void {
    this.list = [];
  }

  get active(): boolean {
    return this.list.length > 0;
  }

  /** How hard to shake now (release, then impact), once each, for your own call. */
  takeShake(nowMs: number): number {
    let s = 0;
    for (const c of this.list) {
      if (!c.mine) continue;
      const t = AstraShow.fieldT(c, nowMs);
      if (c.shook === 0 && t >= INVOKE) {
        c.shook = 1;
        s = Math.max(s, 6);
      }
      if (c.shook === 1 && t >= 0.95 + SHIFT) {
        c.shook = 2;
        s = Math.max(s, 20);
      }
      if (c.shook === 2 && t >= 1.2 + SHIFT) {
        c.shook = 3;
        s = Math.max(s, 8);
      }
    }
    return s;
  }

  /** World space, over the fighters (the caller has the camera transform on). */
  drawWorld(
    ctx: Ctx,
    nowMs: number,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    hq: boolean,
  ): void {
    void camX;
    void viewW;
    void viewH;
    this.list = this.list.filter((c) => AstraShow.fieldT(c, nowMs) < DUR);
    for (const c of this.list) {
      const t = AstraShow.fieldT(c, nowMs);
      if (t < 0) continue;
      const col = CINE_COLOR[c.kind];
      const k = c.mine ? 1 : 0.75;
      const secs = nowMs / 1000;
      const aim = { x: c.f * Math.cos(AIM), y: -Math.sin(AIM) };
      // the bow in the soldier's hands (astra-art.ts drawBow): the nock comes back as the string is drawn
      const bowX = c.x + c.f * 13;
      const bowY = c.y - 25;
      const draw = ease(span(t, 0, INVOKE * 0.8));
      const pull = 4 + 13 * draw;
      const nock = { x: bowX - aim.x * pull, y: bowY - aim.y * pull };
      const len = (34 + 30 * draw) * k;
      const sky = { x: c.x + c.f * 210 * k, y: Math.max(camY + 120, c.y - 250 * k) };
      const ctrl = { x: nock.x + aim.x * 200 * k, y: nock.y + aim.y * 200 * k - 30 };
      ctx.save();

      // 1. sandhan: the divya baan appears on the string and the astra gathers in it
      if (t < INVOKE + 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        // a ring of light on the ground at the soldier's feet, no darkened world
        const g = span(t, 0, 0.2);
        ctx.globalAlpha = 0.7 * g;
        ctx.strokeStyle = col.glow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y - 1, (26 + 14 * draw) * k, (6 + 3 * draw) * k, 0, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
        glow(ctx, c.x, c.y - 4, 46 * k, col.glow, 0.45 * g);
        // light streaming into the arrowhead
        const tip = { x: nock.x + aim.x * len, y: nock.y + aim.y * len };
        const r = rng(c.seed);
        const n = hq ? 26 : 14;
        for (let i = 0; i < n; i++) {
          const a0 = r() * TAU;
          const d0 = (50 + r() * 70) * k;
          const lag = r() * 0.25;
          const u = ease(span(t, lag, lag + 0.28));
          if (u <= 0 || u >= 1) continue;
          const a = a0 + u * 2.2;
          ctx.globalAlpha = Math.sin(u * Math.PI);
          ctx.fillStyle = i % 3 ? col.glow : col.core;
          ctx.beginPath();
          ctx.arc(
            tip.x + Math.cos(a) * d0 * (1 - u),
            tip.y + Math.sin(a) * d0 * (1 - u) * 0.8,
            1.5 + (1 - u) * 1.5,
            0,
            TAU,
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        miniYantra(
          ctx,
          tip.x + aim.x * 6,
          tip.y + aim.y * 6,
          (10 + 18 * draw) * k,
          0.85 * g,
          col.core,
          col.glow,
          secs,
        );
        ctx.globalCompositeOperation = 'source-over';
        divyaBaan(
          ctx,
          c.kind,
          nock.x,
          nock.y,
          Math.atan2(aim.y, aim.x),
          len,
          draw,
          col.core,
          col.glow,
          secs,
          c.seed,
        );
      }

      // 2. prayog: loosed, it climbs into the sky on a comet trail of its element
      if (t >= INVOKE && t < RELEASE + 0.35) {
        const u = ease(span(t, INVOKE, RELEASE));
        const fade = 1 - span(t, RELEASE, RELEASE + 0.35);
        baanTrail(ctx, c.kind, nock, ctrl, sky, u, fade, k, col.core, col.glow, secs, c.seed);
        if (t < RELEASE) {
          const q = flight(nock, ctrl, sky, u);
          const back = { x: q.x - Math.cos(q.ang) * len, y: q.y - Math.sin(q.ang) * len };
          divyaBaan(ctx, c.kind, back.x, back.y, q.ang, len, 1, col.core, col.glow, secs, c.seed);
        }
        // the snap of the string: a small ring of light at the bow
        const snap = span(t, INVOKE, INVOKE + 0.2);
        if (snap < 1) {
          ctx.globalCompositeOperation = 'lighter';
          ring(ctx, bowX, bowY, (8 + 40 * snap) * k, col.core, 1 - snap, 2);
          glow(ctx, bowX, bowY, 40 * k, col.glow, 1 - snap);
        }
      }

      // 3. sahasra: at the top of its climb it bursts, and the one becomes a thousand over the field
      ctx.globalCompositeOperation = 'lighter';
      const ts = t - SHIFT; // the storm and the strike keep their own clock, after the climb
      const land = { x: c.x + c.f * 330 * k, y: c.y };
      if (t >= RELEASE - 0.05) {
        const burst = window4(t, RELEASE - 0.05, RELEASE + 0.04, RELEASE + 0.15, RELEASE + 0.5);
        glow(ctx, sky.x, sky.y, 150 * k, col.core, burst);
        const o = ease(span(t, RELEASE, RELEASE + 0.45));
        ring(ctx, sky.x, sky.y, 20 + 170 * o * k, col.glow, burst, 4);
        ring(ctx, sky.x, sky.y, 10 + 110 * o * k, col.core, burst * 0.8, 2);
        // rays thrown out of the burst
        ctx.globalAlpha = burst * 0.8;
        ctx.strokeStyle = col.core;
        ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + c.seed;
          const r0 = 20 + 60 * o;
          const r1 = r0 + (40 + (i % 3) * 30) * k * (0.4 + o);
          ctx.beginPath();
          ctx.moveTo(sky.x + Math.cos(a) * r0, sky.y + Math.sin(a) * r0);
          ctx.lineTo(sky.x + Math.cos(a) * r1, sky.y + Math.sin(a) * r1);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        miniYantra(ctx, sky.x, sky.y, (30 + 90 * o) * k, burst, col.core, col.glow, secs);
        this.storm(ctx, c, ts, k, sky, land, col.core, col.glow, nowMs, hq, camY);
      }

      // 4. prahaar: the dome of light where it lands, and the blow itself (astra-impact.ts)
      const hit = span(ts, 0.9, DUR - SHIFT);
      drawImpact(
        ctx,
        c.kind,
        land.x,
        land.y,
        span(ts, 0.92, DUR - SHIFT),
        k,
        col.core,
        col.glow,
        c.seed + 11,
        nowMs,
        hq,
        camY,
      );
      ctx.globalCompositeOperation = 'lighter';
      if (hit > 0 && hit < 1) {
        const a = 1 - hit;
        const R = (60 + 230 * ease(hit)) * k;
        glow(ctx, land.x, land.y - 20, R * 1.1, col.glow, a * 0.85);
        ring(ctx, land.x, land.y - 10, R, col.core, a, 5 * a + 1);
        ring(ctx, land.x, land.y - 10, R * 0.62, col.glow, a * 0.8, 3);
        // pillars rising from the ground
        const r = rng(c.seed + 7);
        for (let i = 0; i < 7; i++) {
          const px = land.x + (r() - 0.5) * R * 1.6;
          const ph = (120 + r() * 160) * k * Math.sin(Math.min(1, hit * 2.2) * Math.PI);
          const pw = 8 + r() * 10;
          const g = ctx.createLinearGradient(0, land.y, 0, land.y - ph);
          g.addColorStop(0, col.core);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = a * 0.75;
          ctx.fillStyle = g;
          ctx.fillRect(px - pw / 2, land.y - ph, pw, ph);
        }
        ctx.globalAlpha = 1;
        // the ground glowing along the strike
        const g = ctx.createLinearGradient(land.x - R * 1.4, 0, land.x + R * 1.4, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, col.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = a * 0.6;
        ctx.fillStyle = g;
        ctx.fillRect(land.x - R * 1.4, land.y - 6, R * 2.8, 12);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  /**
   * Screen space, your own call only: no bars, no close shot, no blank screen. Just a quick soft flash of the
   * astra's light when the sky bursts and when it strikes (none with reduced motion).
   */
  drawScreen(ctx: Ctx, nowMs: number, W: number, H: number, reduce: boolean): void {
    if (reduce) return;
    for (const c of this.list) {
      if (!c.mine) continue;
      const t = AstraShow.fieldT(c, nowMs);
      const col = CINE_COLOR[c.kind];
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const burst = window4(t, RELEASE - 0.02, RELEASE + 0.03, RELEASE + 0.06, RELEASE + 0.22) * 0.18;
      const strike = window4(t - SHIFT, 0.92, 0.97, 1.0, 1.3) * 0.22;
      const a = Math.max(burst, strike);
      if (a > 0.01) {
        ctx.globalAlpha = a;
        ctx.fillStyle = burst > strike ? col.core : col.glow;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ pieces

  private storm(
    ctx: Ctx,
    c: Show,
    t: number,
    k: number,
    sky: { x: number; y: number },
    land: { x: number; y: number },
    core: string,
    glowC: string,
    nowMs: number,
    hq: boolean,
    camY: number,
  ): void {
    const r = rng(c.seed + 3);
    const N = Math.round((hq ? 64 : 30) * (c.mine ? 1 : 0.5));
    const spread = 300 * k;
    // the element's cloud or sun over the field
    const top = Math.max(camY + 20, sky.y - 30);
    const cloud = window4(t, RELEASE, RELEASE + 0.15, 1.2, 1.6);
    if (c.kind === 'jal' || c.kind === 'vidyut') {
      for (let i = 0; i < 6; i++) {
        const cx = land.x + (i - 2.5) * 70 * k;
        glow(ctx, cx, top + Math.sin(i * 2.1) * 10, 80 * k, c.kind === 'jal' ? '#1e3a5f' : '#334155', cloud);
      }
    }
    if (c.kind === 'tej' || c.kind === 'param') glow(ctx, sky.x, top + 20, 110 * k, core, cloud);
    if (c.kind === 'singularity') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = cloud;
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.arc(land.x, land.y - 120 * k, 34 * k, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      ring(ctx, land.x, land.y - 120 * k, 44 * k, glowC, cloud, 4);
    }
    for (let i = 0; i < N; i++) {
      const delay = RELEASE + (i / N) * 0.5 + r() * 0.06;
      const fly = 0.28 + r() * 0.1;
      const u = span(t, delay, delay + fly);
      const tx = land.x + (r() - 0.5) * spread * 2;
      const ty = land.y - r() * 6;
      // from the burst in the sky (or the cloud above the target for rain and lightning)
      const fromCloud = c.kind === 'jal' || c.kind === 'vidyut';
      const sx = fromCloud ? tx + (r() - 0.5) * 40 : sky.x + (r() - 0.5) * 50;
      const sy = fromCloud ? top : sky.y + (r() - 0.5) * 30;
      const after = t - (delay + fly);
      if (u <= 0) continue;
      if (u >= 1) {
        // a spark where it struck
        if (after < 0.18) glow(ctx, tx, ty - 6, 26 * k, core, 1 - after / 0.18);
        continue;
      }
      const e = c.kind === 'singularity' ? u * u : ease(u);
      let px = sx + (tx - sx) * e;
      let py = sy + (ty - sy) * e;
      const dx = tx - sx;
      const dy = ty - sy;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      switch (c.kind) {
        case 'naga': {
          // a serpent of light weaving down
          ctx.strokeStyle = i % 2 ? core : glowC;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let s = 0; s <= 8; s++) {
            const q = Math.max(0, e - s * 0.025);
            const w = Math.sin(q * 18 + i + nowMs / 90) * 9;
            const qx = sx + dx * q - ny * w;
            const qy = sy + dy * q + nx * w;
            if (s) ctx.lineTo(qx, qy);
            else ctx.moveTo(qx, qy);
          }
          ctx.stroke();
          glow(ctx, px, py, 10, core, 1);
          break;
        }
        case 'vidyut': {
          if (r() < 0.35) break;
          ctx.strokeStyle = i % 2 ? core : glowC;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          const steps = 6;
          for (let s = 1; s <= steps; s++) {
            const q = (s / steps) * Math.min(1, e * 1.6);
            ctx.lineTo(sx + dx * q + (s < steps ? (r() - 0.5) * 26 : 0), sy + dy * q);
          }
          ctx.stroke();
          px = sx + dx * Math.min(1, e * 1.6);
          py = sy + dy * Math.min(1, e * 1.6);
          glow(ctx, px, py, 18, core, 1);
          break;
        }
        case 'chakram': {
          const rad = 7 + (i % 3);
          ctx.strokeStyle = core;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, TAU);
          ctx.stroke();
          const sp = nowMs / 40 + i;
          ctx.beginPath();
          for (let s = 0; s < 4; s++) {
            const q = sp + (s / 4) * TAU;
            ctx.moveTo(px, py);
            ctx.lineTo(px + Math.cos(q) * rad * 1.5, py + Math.sin(q) * rad * 1.5);
          }
          ctx.stroke();
          glow(ctx, px, py, 16, glowC, 0.8);
          break;
        }
        case 'vayu': {
          ctx.strokeStyle = core;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let s = 0; s < 14; s++) {
            const q = s / 14;
            const ang = q * 9 + nowMs / 120 + i;
            const rr = 4 + q * 14;
            const qx = px + Math.cos(ang) * rr - nx * q * 30;
            const qy = py + Math.sin(ang) * rr * 0.5 - ny * q * 30;
            if (s) ctx.lineTo(qx, qy);
            else ctx.moveTo(qx, qy);
          }
          ctx.stroke();
          break;
        }
        case 'maya': {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(nowMs / 150 + i);
          ctx.fillStyle = i % 2 ? core : glowC;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(5, 6);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
        case 'tej':
        case 'param': {
          // a ray of the sun striking down
          const tail = Math.max(0, e - 0.5);
          beam(ctx, sx + dx * tail, sy + dy * tail, px, py, 4, core, glowC, 1);
          break;
        }
        default: {
          // a shaft of light, an arrow of the element: fire comets for agni, golden feathers for the eagle,
          // starlight for the void
          const L = c.kind === 'agni' ? 64 : c.kind === 'singularity' ? 24 : 50;
          const w = c.kind === 'agni' ? 6.5 : 3.5;
          beam(ctx, px - nx * L, py - ny * L, px, py, w, core, glowC, 1);
          glow(ctx, px, py, c.kind === 'agni' ? 26 : 14, c.kind === 'agni' ? '#ff7a1a' : glowC, 0.9);
          if (c.kind === 'shyen') {
            ctx.strokeStyle = glowC;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px - nx * L, py - ny * L);
            ctx.lineTo(px - nx * (L + 8) - ny * 6, py - ny * (L + 8) + nx * 6);
            ctx.moveTo(px - nx * L, py - ny * L);
            ctx.lineTo(px - nx * (L + 8) + ny * 6, py - ny * (L + 8) - nx * 6);
            ctx.stroke();
          }
          break;
        }
      }
    }
  }
}

function ring(ctx: Ctx, x: number, y: number, r: number, color: string, a: number, w: number): void {
  if (a <= 0.01 || r <= 0) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A shaft of light from (x0,y0) to its head at (x1,y1). */
function beam(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  core: string,
  glowC: string,
  a: number,
): void {
  if (a <= 0.01) return;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.7, glowC);
  g.addColorStop(1, core);
  ctx.globalAlpha = Math.min(1, a);
  ctx.strokeStyle = g;
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 2.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = core;
  ctx.lineWidth = Math.max(1, w * 0.6);
  ctx.beginPath();
  ctx.moveTo(x0 + (x1 - x0) * 0.5, y0 + (y1 - y0) * 0.5);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
