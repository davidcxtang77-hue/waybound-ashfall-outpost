// Draws a figure into a scratch buffer, then stamps it onto the target with a 1px dark outline.
// Optionally mirrors it (figures are authored facing right). Lights requested while drawing are
// deferred and painted on top, so glows stay soft instead of being outlined.
import { makeCanvas, paint } from './pixel.js';

const S = 128, AX = 64, AY = 96; // buffer size and the feet anchor inside it
let buf = null, sil = null;
const OFFSETS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// tint: [color, alpha] washes the whole sprite (hit flash, unknown silhouettes).
export function outlined(ctx, x, y, flip, draw, color = '#0b0810', tint = null) {
  buf ??= makeCanvas(S, S);
  sil ??= makeCanvas(S, S);
  buf.setTransform(1, 0, 0, 1, 0, 0);
  buf.globalAlpha = 1;
  buf.globalCompositeOperation = 'source-over';
  buf.clearRect(0, 0, S, S);
  const glows = [];
  const prevDefer = paint.defer;
  paint.defer = glows;
  try {
    draw(buf, AX, AY);
  } finally {
    paint.defer = prevDefer;
  }
  buf.globalAlpha = 1;
  if (tint) {
    buf.globalCompositeOperation = 'source-atop';
    buf.globalAlpha = tint[1];
    buf.fillStyle = tint[0];
    buf.fillRect(0, 0, S, S);
    buf.globalAlpha = 1;
    buf.globalCompositeOperation = 'source-over';
  }
  sil.globalCompositeOperation = 'copy';
  sil.drawImage(buf.canvas, 0, 0);
  sil.globalCompositeOperation = 'source-in';
  sil.fillStyle = color;
  sil.fillRect(0, 0, S, S);
  sil.globalCompositeOperation = 'source-over';

  x = Math.round(x);
  y = Math.round(y);
  const ox = x - AX, oy = y - AY;
  ctx.save();
  if (flip) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }
  for (const [dx, dy] of OFFSETS) ctx.drawImage(sil.canvas, ox + dx, oy + dy);
  ctx.drawImage(buf.canvas, ox, oy);
  ctx.restore();
  paint.use(ctx);
  const baseA = ctx.globalAlpha;
  if (tint && tint[1] >= 1) return; // silhouettes carry no lights
  for (const d of glows) {
    if (d[0] === 'px') {
      const [, gx, gy, c, a] = d;
      ctx.globalAlpha = a * baseA;
      paint.px(flip ? x - (Math.round(gx) - AX) - 1 : ox + gx, oy + gy, c);
      ctx.globalAlpha = baseA;
    } else {
      const [gx, gy, r, c, a] = d;
      paint.glow(flip ? x - (gx - AX) : ox + gx, oy + gy, r, c, a * (baseA ? 1 : 0));
    }
  }
}
