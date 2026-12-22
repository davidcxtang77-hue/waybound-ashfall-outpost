// Cached canvases drawn once from code, plus data-URL export for <img> icons and CSS textures.
import { makeCanvas } from './pixel.js';

const drawn = new Map();
export function baked(key, w, h, fn) {
  let c = drawn.get(key);
  if (c) return c;
  const g = makeCanvas(w, h);
  fn(g);
  c = g.canvas;
  drawn.set(key, c);
  return c;
}

const urls = new Map();
export function dataURL(key, w, h, fn) {
  let u = urls.get(key);
  if (u) return u;
  u = baked(key, w, h, fn).toDataURL();
  urls.set(key, u);
  return u;
}
