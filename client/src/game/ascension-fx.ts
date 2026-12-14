/** Boss-specific environmental accents, always behind the boss and never a damage marker. */
const TAU = Math.PI * 2;
const THEMES: Record<string, readonly [string, number]> = {
  vriksha: ['#ff9548',0], chhaya:['#8eb6ff',1], aandhi:['#bfe8ff',2], vishdhar:['#b8f591',3],
  darpan:['#c5abff',4], raakhasur:['#ff835c',0], maniyodha:['#f8d38a',5],
  suryakavach:['#ffe2a1',5], jodasur:['#e9c38b',3], saptashir:['#f9a0d7',4],
};
export function drawBossPresence(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number, phase: number, now: number): void {
  const theme = THEMES[key]; if (!theme || w <= 0 || h <= 0) return;
  const [color, motif] = theme;
  const cy = y - h * .54;
  const rx = Math.min(132, w * .74), ry = Math.min(150, h * .53);
  const intensity = phase > 1 ? .24 : .14;
  ctx.save(); ctx.translate(x, cy);
  // Use the context's transform for a soft elliptical halo, not a circular danger zone.
  ctx.save(); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0,0,.1,0,0,1);
  g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.globalAlpha = intensity; ctx.fillStyle = g; ctx.fillRect(-1,-1,2,2); ctx.restore();
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = color; ctx.fillStyle = color;
  const t = now / 1600;
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + t * (motif === 2 ? 1.6 : .48);
    const px = Math.cos(a) * rx * (.82 + .12 * Math.sin(t + i));
    const py = Math.sin(a) * ry * .76;
    ctx.globalAlpha = intensity * (.7 + .5 * Math.sin(i + t * 2));
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.beginPath();
    if (motif === 0) { ctx.moveTo(-2,4); ctx.quadraticCurveTo(-5,0,2,-8); ctx.quadraticCurveTo(0,0,4,3); ctx.closePath(); ctx.fill(); }
    else if (motif === 1) {ctx.ellipse(0,0,2.2,4,0,0,TAU);ctx.stroke();}
    else if (motif === 2) {ctx.moveTo(-6,1);ctx.quadraticCurveTo(0,-4,7,0);ctx.stroke();}
    else if (motif === 3) {ctx.moveTo(-4,2);ctx.lineTo(0,-5);ctx.lineTo(4,2);ctx.closePath();ctx.fill();}
    else {ctx.moveTo(0,-5);ctx.lineTo(3,0);ctx.lineTo(0,5);ctx.lineTo(-3,0);ctx.closePath();ctx.stroke();}
    ctx.restore();
  }
  ctx.restore();
}
