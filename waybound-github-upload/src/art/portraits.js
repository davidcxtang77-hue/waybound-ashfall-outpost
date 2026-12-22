// Hero portraits: full figures for the character sheet, and hand-placed 24x24 busts for the HUD
// identity plate and lobby cards.
import { makeCanvas, Painter, shade } from '../render/pixel.js';
import { drawHero } from './heroSprites.js';
import { HEROES } from '../data/heroes.js';

const P = new Painter();
let buf = null;

function figure(hue, t, gear) {
  buf ??= makeCanvas(48, 48);
  buf.clearRect(0, 0, 48, 48);
  drawHero(buf, hue, 24, 44, { t, face: 1, walk: -1, swing: 0, cast: 0, hit: 0 }, gear);
  return buf.canvas;
}

function medallion(g, cx, R, theme, t) {
  P.use(g);
  P.ell(cx, cx, R, R, '#3a3244');
  P.ell(cx, cx, R * 0.93, R * 0.93, '#2b2536');
  P.ell(cx, cx, R * 0.82, R * 0.82, '#1f1a28');
  P.ell(cx, cx, R * 0.68, R * 0.68, '#171320');
  P.glow(cx, cx * 0.8, R * 0.9, theme, 0.3 + 0.06 * Math.sin(t * 2));
}

// Full figure in a medallion (character sheet).
export function drawPortrait(canvas, hue, t = 0, gear = {}) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const s = Math.max(1, Math.floor(canvas.width / 40));
  const cx = canvas.width / 2;
  medallion(g, cx, cx, HEROES[hue].theme, t);
  P.shadow(cx, cx + 17 * s, 8 * s, 2 * s, 0.5);
  g.drawImage(figure(hue, t, gear), 0, 0, 48, 48, cx - 24 * s, cx + 20 * s - 44 * s, 48 * s, 48 * s);
}

// Bust inside a medallion (lobby cards and saved-character rows).
export function drawMedallion(canvas, hue, t = 0) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2;
  medallion(g, cx, cx, HEROES[hue].theme, t);
  const s = Math.max(1, Math.floor((canvas.width * 0.8) / 24));
  g.save();
  g.beginPath();
  g.arc(cx, cx, cx * 0.82, 0, Math.PI * 2);
  g.clip();
  g.drawImage(bust(hue, t), cx - 12 * s, canvas.height - 24 * s - Math.round(canvas.height * 0.06), 24 * s, 24 * s);
  g.restore();
}

// Head-and-shoulders for the HUD identity plate.
export function drawBust(canvas, hue, t = 0) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bust(hue, t), 0, 0, canvas.width, canvas.height);
}

// ---------- 24x24 busts ------------------------------------------------------------------
let bustBuf = null;
function bust(hue, t) {
  bustBuf ??= makeCanvas(24, 24);
  bustBuf.clearRect(0, 0, 24, 24);
  P.use(bustBuf);
  BUSTS[hue](t);
  return bustBuf.canvas;
}

const BUSTS = [
  // Kael: white swept hair, scar, red scarf, brass pauldron.
  (t) => {
    const skin = '#f0c49c', skinD = '#c98d68', hair = '#ece6da', hairD = '#9f9ab2';
    P.rect(2, 18, 20, 6, '#5b4336');
    P.rect(2, 18, 6, 6, '#3b2b24');
    P.rect(11, 19, 3, 5, '#dccfb4');
    P.rect(3, 15, 4, 6, '#7d1d18'); // scarf tail
    P.rect(9, 12, 6, 4, skinD); // neck
    P.rect(6, 15, 12, 4, '#c8392b');
    P.rect(9, 15, 6, 1, '#f0704f');
    P.rect(6, 18, 12, 1, '#7d1d18');
    P.rect(15, 16, 8, 4, '#e2b354');
    P.rect(15, 16, 8, 1, '#fff0b0');
    P.rect(15, 19, 8, 1, '#93652a');
    P.px(17, 17, '#93652a'), P.px(20, 17, '#93652a');
    P.rect(7, 5, 10, 9, skin);
    P.rect(8, 14, 8, 1, skin);
    P.rect(7, 11, 2, 3, skinD);
    P.rect(7, 8, 2, 3, skinD); // ear
    P.rect(17, 9, 1, 3, skin); // nose
    P.px(17, 11, skinD);
    P.rect(9, 8, 3, 1, hairD), P.rect(13, 8, 3, 1, hairD);
    const blink = Math.sin(t * 0.8) > 0.985;
    if (blink) P.rect(10, 10, 2, 1, '#1c1624'), P.rect(14, 10, 2, 1, '#1c1624');
    else {
      P.rect(10, 9, 2, 2, '#1c1624'), P.rect(14, 9, 2, 2, '#1c1624');
      P.px(11, 9, '#e8e0ff'), P.px(15, 9, '#e8e0ff');
    }
    P.rect(13, 12, 3, 1, skinD);
    P.px(11, 7, '#c06a5a'), P.px(10, 8, '#c06a5a'), P.px(9, 9, '#d07a6a'); // scar
    P.rect(5, 2, 13, 4, hair);
    P.rect(4, 4, 4, 8, hair);
    P.rect(4, 6, 1, 6, hairD);
    P.rect(5, 11, 2, 1, hairD);
    P.rect(14, 5, 4, 2, hair);
    P.rect(17, 7, 1, 1, hair);
    P.px(6, 1, hair), P.px(9, 0, hair), P.px(9, 1, hair), P.px(13, 1, hairD), P.px(16, 1, hair), P.px(18, 3, hair), P.px(3, 5, hair), P.px(2, 6, hairD);
    P.rect(7, 2, 7, 1, '#ffffff');
  },
  // Vessa: wide hat with goggles, teal bandana, auburn ponytail, brass tank.
  (t) => {
    const skin = '#d99c74', skinD = '#a8704e';
    P.rect(1, 9, 4, 11, '#cf9c42');
    P.rect(1, 9, 1, 11, '#8a6224');
    P.rect(3, 10, 1, 9, '#f8dc90');
    P.rect(1, 13, 4, 1, '#8a6224'), P.rect(1, 17, 4, 1, '#8a6224');
    P.rect(2, 18, 20, 6, '#8c6c4a');
    P.rect(2, 18, 6, 6, '#5c4530');
    P.rect(10, 19, 5, 5, '#36495c');
    P.rect(10, 19, 5, 1, '#4e6680');
    P.line(6, 18, 12, 23, '#2a1d14');
    P.px(8, 20, '#f8dc90'), P.px(10, 22, '#f8dc90');
    P.rect(6, 16, 12, 3, '#b08c62');
    P.rect(5, 10, 3, 8, '#b45a2a');
    P.rect(5, 13, 1, 5, '#7a3618');
    P.rect(10, 13, 5, 4, skinD);
    P.rect(8, 7, 9, 8, skin);
    P.rect(8, 9, 2, 3, skinD);
    P.rect(17, 10, 1, 2, skin);
    const blink = Math.sin(t * 0.7 + 1) > 0.985;
    P.rect(11, 10, 2, blink ? 1 : 2, '#1a1418');
    P.rect(14, 10, 2, blink ? 1 : 2, '#1a1418');
    if (!blink) P.px(12, 10, '#f4ead8'), P.px(15, 10, '#f4ead8');
    P.rect(11, 9, 2, 1, '#7a3618'), P.rect(14, 9, 2, 1, '#7a3618');
    P.rect(8, 12, 10, 5, '#2f7672');
    P.rect(8, 16, 10, 1, '#1d4f4c');
    P.rect(12, 13, 4, 1, '#4a9a94');
    P.rect(6, 13, 2, 2, '#1d4f4c');
    P.rect(7, 2, 11, 4, '#3d2c24');
    P.rect(9, 1, 7, 1, '#3d2c24');
    P.rect(9, 2, 6, 1, '#5e4434');
    P.rect(7, 5, 11, 1, '#d3963a');
    P.rect(9, 3, 3, 2, '#6fd0d8'), P.rect(13, 3, 3, 2, '#6fd0d8');
    P.px(9, 3, '#e8ffff'), P.px(13, 3, '#e8ffff');
    P.rect(12, 3, 1, 1, '#2a2a30');
    P.rect(2, 6, 21, 2, '#3d2c24');
    P.rect(3, 6, 19, 1, '#5e4434');
    P.px(1, 5, '#3d2c24'), P.px(23, 5, '#5e4434');
    P.rect(8, 8, 9, 1, skinD);
  },
  // Wren: deep hood, glowing eyes, crystal light.
  (t) => {
    const cloak = '#3f4f86', cloakD = '#28325e', cloakL = '#6178b8';
    P.rect(3, 17, 18, 7, cloak);
    P.rect(3, 17, 5, 7, cloakD);
    P.rect(16, 18, 2, 6, cloakL);
    P.rect(11, 19, 3, 2, '#e0bf62');
    P.rect(3, 23, 18, 1, '#e0bf62');
    P.rect(5, 4, 14, 14, cloak);
    P.rect(6, 3, 12, 1, cloak);
    P.rect(8, 2, 8, 1, cloakL);
    P.rect(5, 5, 2, 12, cloakD);
    P.rect(17, 5, 2, 11, cloakL);
    const tip = Math.round(Math.sin(t * 2.4));
    P.rect(3, 2 + tip, 3, 4, cloak);
    P.rect(2, 1 + tip, 2, 2, cloakD);
    P.px(1, 0 + tip, '#e0bf62');
    P.rect(9, 8, 8, 8, '#110d1c');
    P.px(9, 8, cloak), P.px(16, 8, cloak), P.px(9, 15, cloak), P.px(16, 15, cloak);
    const blink = Math.sin(t * 0.9) > 0.985;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    if (!blink) {
      P.rect(11, 11, 2, 2, '#aef6ff'), P.rect(14, 11, 2, 2, '#aef6ff');
      P.px(11, 11, '#ffffff'), P.px(14, 11, '#ffffff');
      P.glow(13.5, 12, 6, '#7fe8ff', 0.35 + pulse * 0.2);
    }
    P.rect(20, 6, 2, 8, '#8fe8ff');
    P.rect(19, 8, 4, 3, '#8fe8ff');
    P.rect(20, 6, 1, 8, '#e8ffff');
    P.rect(20, 14, 2, 10, '#7a5434');
    P.glow(21, 10, 7, '#8fd3ff', 0.4 + pulse * 0.3);
    P.px(19, 3 - Math.round(pulse * 2), shade('#8fe8ff', 0.4));
  },
];
