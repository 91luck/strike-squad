/** Original geometric seal, used in the hero showcase and when a super is ready. No religious icon is copied. */
export function drawRealmSeal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, angle = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.55, radius * 0.012);
  for (const scale of [0.72, 0.88, 1]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(radius * 0.75, 0);
    ctx.lineTo(radius * 0.87, -radius * 0.055);
    ctx.lineTo(radius * 1.04, 0);
    ctx.lineTo(radius * 0.87, radius * 0.055);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
