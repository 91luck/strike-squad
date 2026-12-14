/** Presentation-only combat choreography. No simulation, hitbox or network changes. */
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export function strikeChoreography(phase: number, key = 'h0'): { aim: number; lean: number; dip: number; reach: number } {
  const t = clamp(phase);
  // Gather high, accelerate through the strike, and ease into the recovery pose.
  // Variations are presentation only, and all begin/end in the same neutral stance.
  const styles: Record<string, [number, number, number, number]> = {
    h0: [.25, .65, 78, 65], h1: [.19, .54, 56, 42], h2: [.35, .70, 91, 78],
    h3: [.16, .52, 48, 82], h4: [.31, .68, 64, 56], h5: [.22, .61, 83, 51],
    h6: [.24, .66, 70, 48], h7: [.32, .72, 85, 65],
  };
  const [windEnd, cutEnd, high, low] = styles[key] ?? styles.h0!;
  const wind = smooth(t / windEnd);
  const cut = smooth((t - windEnd) / (cutEnd - windEnd));
  const settle = smooth((t - cutEnd) / (1 - cutEnd));
  return { aim: high * wind - (high + low) * cut + low * settle, lean: -9 * wind + 26 * cut - 17 * settle,
    dip: .06 * Math.sin(t * Math.PI), reach: .11 * cut * (1 - settle) };
}
export function drawStrikeRibbon(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, phase: number, color: string, style = 0): void {
  const t = clamp(phase);
  if (t < .19 || t > .93) return;
  const p = clamp((t - .19) / .74);
  const a = -1.9 + p * 2.85;
  const radii = [36,30,43,32,38,40,34,45];
  const radius = radii[style % radii.length] ?? 36;
  const inner = radius - (style === 2 || style === 7 ? 15 : 10);
  const arc = Math.min(1.25, p * 3.6);
  const alpha = Math.sin(p * Math.PI);
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  // Tapered ribbon with an ivory cutting edge rather than a uniform neon circle.
  ctx.globalAlpha *= alpha * .72;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(2, 0, radius, a - arc, a);
  ctx.quadraticCurveTo(2 + (inner - 3) * Math.cos(a + .10), (inner - 3) * Math.sin(a + .10), 2 + inner * Math.cos(a), inner * Math.sin(a));
  ctx.arc(2, 0, inner, a, a - arc, true); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff5db'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(2, 0, radius - 1, a - arc * .85, a); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const ang = a - i * .21; const r = radius + 1 + i * 2;
    ctx.globalAlpha = alpha * (1 - i / 6) * .7;
    ctx.fillStyle = i % 2 ? color : '#fff0c3';
    ctx.beginPath(); ctx.ellipse(2 + Math.cos(ang) * r, Math.sin(ang) * r, 1.7, .8, ang, 0, TAU); ctx.fill();
  }
  // Character-specific secondary edges: a double cut for Veilblade, a fine electric fork
  // for the Artificer, and a broad crushing arc for the two heavier warriors.
  ctx.globalAlpha = alpha * .45;
  ctx.lineWidth = style === 2 || style === 7 ? 2.6 : .9;
  ctx.strokeStyle = color;
  if (style === 3 || style === 5 || style === 6) {
    ctx.beginPath(); ctx.arc(2, 0, inner - 3, a - arc * .95, a - .12); ctx.stroke();
  } else if (style === 4) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const theta = a - arc * i / 7;
      const rr = radius + (i % 2 === 0 ? 3 : -3);
      const xx = 2 + Math.cos(theta) * rr, yy = Math.sin(theta) * rr;
      if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  } else if (style === 2 || style === 7) {
    ctx.beginPath(); ctx.arc(2, 0, radius + 5, a - arc * .7, a); ctx.stroke();
  }
  ctx.restore();
}
const MOTIFS: Record<string, number> = { agni: 0, jal: 1, vayu: 2, singularity: 3, naga: 4, shyen: 5, chakram: 6, vidyut: 7, tej: 8, maya: 9 };
/** Compact distinct power signatures; confined around the pickup, never over an enemy tell. */
export function drawPowerSignature(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, hi: string, lo: string, nowMs: number): void {
  const k = MOTIFS[kind] ?? 0;
  const t = nowMs / 1200;
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = lo; ctx.lineWidth = .8; ctx.globalAlpha *= .6;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 16, 0, 0, TAU); ctx.stroke();
  const count = [5, 4, 3, 4, 5, 3, 8, 5, 8, 6][k] ?? 5;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + t * (k === 3 ? -2 : 1);
    ctx.save(); ctx.rotate(a); ctx.translate(18 + Math.sin(t * 3 + i) * 1.5, 0);
    ctx.fillStyle = hi; ctx.strokeStyle = hi; ctx.lineWidth = 1.1; ctx.beginPath();
    switch (k) {
      case 0: ctx.moveTo(-2, 2); ctx.quadraticCurveTo(-5, -1, 2, -6); ctx.quadraticCurveTo(0, -1, 3, 1); ctx.quadraticCurveTo(0, 4, -2, 2); ctx.fill(); break;
      case 1: ctx.ellipse(0, 0, 2, 3.8, .65, 0, TAU); ctx.stroke(); break;
      case 2: ctx.moveTo(-4, 2); ctx.quadraticCurveTo(0, -4, 4, -2); ctx.stroke(); break;
      case 3: ctx.arc(0, 0, 2.8, 0, Math.PI * 1.5); ctx.stroke(); break;
      case 4: ctx.moveTo(-3, 2); ctx.quadraticCurveTo(5, 1, 0, -2); ctx.quadraticCurveTo(-3, -4, 3, -5); ctx.stroke(); break;
      case 5: ctx.moveTo(-4, 3); ctx.lineTo(1, -4); ctx.lineTo(0, 0); ctx.lineTo(4, -2); ctx.stroke(); break;
      case 6: ctx.moveTo(4, 0); ctx.lineTo(-1, -2); ctx.lineTo(-1, 2); ctx.closePath(); ctx.fill(); break;
      case 7: ctx.moveTo(-3, -4); ctx.lineTo(1, -1); ctx.lineTo(-2, 1); ctx.lineTo(3, 5); ctx.stroke(); break;
      case 8: ctx.moveTo(0, -4); ctx.lineTo(2, 0); ctx.lineTo(0, 4); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill(); break;
      default: ctx.ellipse(0, 0, 3, 1.4, Math.PI / 4, 0, TAU); ctx.stroke(); break;
    }
    ctx.restore();
  }
  ctx.restore();
}
/** Brief threat accent on an existing enemy attack animation, not a new telegraph. */
export function drawEnemyStrike(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, facing: number, phase: number): void {
  const color = kind === 'gadadhar' || kind === 'pehlwan' ? '#ffab65' : kind === 'dancer' ? '#d7a0ff' : '#f58c88';
  drawStrikeRibbon(ctx, x, y - 22, facing, phase, color);
}
