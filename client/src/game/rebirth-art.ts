/** Painted far scenery and medallions. Presentation only; never changes collision, network or timing.
 * Assets are loaded lazily, cached by URL and drawn behind the existing gameplay/telegraph layers. */
const urls = import.meta.glob<string>('../assets/rebirth/*.webp', { eager: true, query: '?url', import: 'default' });
interface Loaded { image: HTMLImageElement; ready: boolean }
const images = new Map<string, Loaded>();
function art(name: string): HTMLImageElement | undefined {
  let cached = images.get(name);
  if (!cached) {
    const url = urls[`../assets/rebirth/${name}.webp`];
    if (!url || typeof Image === 'undefined') return undefined;
    const image = new Image(); image.decoding = 'async';
    const entry = { image, ready: false };
    image.onload = () => { entry.ready = true; };
    image.src = url; images.set(name, entry); cached = entry;
  }
  return cached.ready ? cached.image : undefined;
}
export function drawRebirthBackdrop(ctx: CanvasRenderingContext2D, realm: number, w: number, h: number, camera: number, now: number, reduced: boolean): boolean {
  if (realm < 1 || realm > 10 || w <= 0 || h <= 0) return false;
  const image = art(`realm-${String(realm).padStart(2, '0')}`);
  if (!image) return false;
  const ratio = Math.max(w / image.width, h / image.height) * 1.12;
  const dw = image.width * ratio, dh = image.height * ratio;
  // Bounded parallax: never reveal empty strips even at the end of a long level.
  const sway = reduced ? .5 : .5 + Math.sin(camera / 8500) * .45;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, -(dw - w) * sway, -(dh - h) * .5, dw, dh);
  const fog = ctx.createLinearGradient(0, 0, 0, h);
  fog.addColorStop(0, 'rgba(10,14,32,.12)');
  fog.addColorStop(.53, 'rgba(12,16,31,.16)');
  fog.addColorStop(1, 'rgba(12,11,25,.75)');
  ctx.fillStyle = fog; ctx.fillRect(0, 0, w, h);
  if (!reduced) {
    // Region-specific atmospheric motion, behind terrain and all combat telegraphs.
    // A small, deterministic fixed budget keeps the extra fill cost bounded.
    const modes = ['ember','mist','wind','spore','mirror','ember','dust','gold','dust','star'] as const;
    const mode = modes[realm - 1] ?? 'dust';
    const tint = ['#ffc18b','#b4deff','#e0efff','#b4e8b1','#d9c1ff','#ff9e6b','#e5c49c','#ffe6ac','#dfc5ab','#b9c8ff'][realm - 1] ?? '#ffffff';
    ctx.fillStyle = tint; ctx.strokeStyle = tint; ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const speed = mode === 'wind' ? .062 : mode === 'mist' ? .007 : .016;
      const xx = ((i * 173.1 + now * speed - camera * .035) % w + w) % w;
      const sign = mode === 'ember' || mode === 'spore' ? -1 : 1;
      const yy = ((i * 81.7 + sign * now * .013 + Math.sin(now / 1700 + i) * 7) % h + h) % h;
      ctx.globalAlpha = .12 + .12 * (.5 + .5 * Math.sin(now / 700 + i));
      if (mode === 'wind' || mode === 'mist') {
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 7, yy - 2, xx + (mode === 'wind' ? 20 : 12), yy);ctx.stroke();
      } else if (mode === 'mirror' || mode === 'gold' || mode === 'star') {
        const sz = 1 + i % 3; ctx.beginPath(); ctx.moveTo(xx,yy-sz);ctx.lineTo(xx+sz,yy);ctx.lineTo(xx,yy+sz);ctx.lineTo(xx-sz,yy);ctx.closePath();ctx.fill();
      } else if (mode === 'spore') {
        ctx.beginPath(); ctx.ellipse(xx, yy, 1.4, 2.4, Math.sin(now/1400+i), 0, Math.PI*2);ctx.fill();
      } else {
        ctx.fillRect(xx, yy, 1 + i % 2, mode === 'ember' ? 2 + i % 3 : 1 + i % 2);
      }
    }
  }
  ctx.restore(); return true;
}
/** Painted medallion under the existing semantic power symbol, keeping all existing tells legible. */
export function drawRebirthPower(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, time: number, animated: boolean): boolean {
  const image = art(`power-${kind}`);
  if (!image) return false;
  const size = 24 + (animated ? 1.2 * Math.sin(time / 350) : 0);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha *= .72;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  ctx.restore(); return true;
}
