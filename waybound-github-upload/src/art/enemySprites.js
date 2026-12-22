// Ashfall garrison soldiers, drawn at the same detail as the heroes (~28px tall at size 1) and
// authored facing right; drawSoldier mirrors and outlines them. A look is
// { armor, trim, helm, weapon, size, pack, jetpack, cape, shield, pauldron, cloth }.
// Armour is iron plate shaded from `armor`; `trim` colours the tabard, plume and eye glints.
import { paint as P, shade } from '../render/pixel.js';
import { outlined } from '../render/outline.js';
import { gait } from './heroSprites.js';

const DARK = '#120e14';
const GOLD = '#e0b050', GOLD_L = '#fff0b0';
const WOOD = '#6c4628', IRON = '#3a3c46', IRON_L = '#6a6e7c';

function palette(L) {
  const A = L.armor, T = L.trim, cloth = L.cloth || '#2e2a32';
  return {
    A, AL: shade(A, 0.3), AD: shade(A, -0.3), AK: shade(A, -0.55),
    T, TL: shade(T, 0.25), TD: shade(T, -0.35),
    cloth, clothD: shade(cloth, -0.3), boot: '#2a1e18', bootL: '#4a3628',
    eye: L.eye || mixEye(T),
  };
}
const mixEye = (t) => (t === '#1b1c22' || t === '#2a2c34' ? '#ff6a3a' : shade(t, 0.45));

// ---------- helmets ----------------------------------------------------------------------
// (x = head centre, hy = helmet top, w = width, h = height); faces right.
const HELMS = {
  // open kettle helm with a visor slit and a brim
  storm(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l, hy + 1, w, h - 1, C.A);
    P.rect(l + 1, hy, w - 2, 1, C.A);
    P.rect(l, hy + 1, 2, h - 1, C.AD);
    P.rect(l + 2, hy + 1, w - 4, 1, C.AL);
    P.rect(x, hy + 3, (w >> 1) + 1, 2, DARK);
    P.px(x + 2, hy + 3, C.eye);
    P.lit(x + 2, hy + 3, C.eye);
    P.rect(l - 1, hy + 2, w + 2, 1, C.AL);
    P.rect(l + 1, hy + h - 1, w - 2, 1, C.AK);
    P.px(x - 1, hy - 1, C.AD);
  },
  // cloth hood with a face wrap
  scout(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l - 2, hy + 2, 3, 4, C.TD); // tail
    P.rect(l, hy, w, h, C.T);
    P.rect(l, hy, 2, h, C.TD);
    P.rect(l + 2, hy, w - 3, 1, C.TL);
    P.rect(x - 1, hy + 2, (w >> 1) + 2, 4, '#c8946c');
    P.rect(x - 1, hy + 4, (w >> 1) + 2, 3, C.A);
    P.rect(x + 1, hy + 3, 2, 1, DARK);
    P.lit(x + 2, hy + 3, '#ffe2a0');
  },
  // sallet with a long neck guard and a coloured stripe
  shore(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l - 2, hy + 3, 4, h - 3, C.AD);
    HELMS.storm(x, hy, w, h, C);
    P.rect(l + 1, hy + 1, w - 2, 1, C.T);
  },
  // closed great helm with a cross slit and rivets
  heavy(x, hy, w, h, C) {
    const l = x - (w >> 1) - 1, W = w + 2;
    P.rect(l, hy, W, h + 1, C.A);
    P.rect(l, hy, 2, h + 1, C.AD);
    P.rect(l + 2, hy, W - 3, 1, C.AL);
    P.rect(l + 2, hy + 3, W - 2, 1, DARK);
    P.rect(x + 2, hy + 3, 1, 4, DARK);
    P.lit(x + 3, hy + 3, C.eye);
    P.px(l + 1, hy + h - 1, C.AL), P.px(l + W - 2, hy + h - 1, C.AL);
    P.rect(l, hy + h, W, 1, C.AK);
  },
  // gas mask with round goggles and a filter snout
  flame(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l, hy, w, h, C.A);
    P.rect(l, hy, 2, h, C.AD);
    P.rect(l + 2, hy, w - 3, 1, C.AL);
    P.rect(x, hy + 2, 2, 2, C.T), P.rect(x + 3, hy + 2, 2, 2, C.T);
    P.lit(x, hy + 2, C.TL), P.lit(x + 3, hy + 2, C.TL);
    P.rect(x + 2, hy + 5, 3, 3, IRON);
    P.rect(x + 4, hy + 5, 1, 3, IRON_L);
    P.px(x + 5, hy + 6, IRON);
  },
  // black horned helm with a glowing slit
  purge(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l, hy, w, h, C.A);
    P.rect(l + 2, hy, w - 3, 1, C.AL);
    P.rect(x, hy + 3, (w >> 1) + 1, 1, C.T);
    P.lit(x + 2, hy + 3, C.TL);
    // horns curling back and up
    P.rect(l - 1, hy - 1, 2, 2, '#c8bca0'), P.px(l - 2, hy - 2, '#e8dcc0'), P.px(l - 2, hy - 3, '#e8dcc0');
    P.rect(x + 1, hy - 1, 2, 1, '#c8bca0'), P.px(x + 2, hy - 2, '#e8dcc0'), P.px(x + 1, hy - 3, '#e8dcc0');
  },
  // leather flight cap with brass goggles
  jet(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l, hy + 2, w - 1, h - 2, '#d4a07c');
    P.rect(l, hy, w, 4, '#5a3e2a');
    P.rect(l - 1, hy + 3, 3, 4, '#5a3e2a');
    P.rect(l + 1, hy, w - 3, 1, '#7a5a3e');
    P.rect(l + 2, hy + 2, w - 1, 2, GOLD);
    P.rect(x + 1, hy + 2, 2, 2, '#8fe0ff'), P.px(x + 1, hy + 2, '#ffffff');
    P.rect(x, hy + 5, 4, 2, C.A);
    P.px(x + 3, hy + 5, DARK);
  },
  // fur hood around a scarfed face
  snow(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l - 1, hy, w + 1, h + 1, '#e8e4dc');
    P.rect(l - 1, hy, 2, h + 1, '#b8b4ac');
    for (let i = 0; i < w; i += 2) P.px(l + i, hy - 1, '#f4f0e8');
    P.rect(x, hy + 2, (w >> 1) + 1, 3, '#c8946c');
    P.rect(x + 1, hy + 3, 2, 1, DARK);
    P.lit(x + 2, hy + 3, '#bfeaff');
    P.rect(x - 1, hy + 5, (w >> 1) + 2, 3, C.T);
  },
  // officer: crested helm with a sweeping plume
  officer(x, hy, w, h, C) {
    HELMS.storm(x, hy, w, h, C);
    const l = x - (w >> 1);
    P.rect(l + 1, hy - 2, w - 2, 2, GOLD);
    P.rect(l + 2, hy - 2, w - 4, 1, GOLD_L);
    P.rect(l - 1, hy - 4, w - 1, 2, C.T);
    P.rect(l - 4, hy - 3, 4, 2, C.T);
    P.rect(l - 6, hy - 1, 3, 2, C.TD);
    P.rect(l, hy - 4, w - 3, 1, C.TL);
  },
  // wraith helm: black, skull-browed, twin glowing eyes
  death(x, hy, w, h, C) {
    const l = x - (w >> 1);
    P.rect(l, hy, w, h, C.A);
    P.rect(l + 2, hy, w - 3, 1, C.AL);
    P.rect(x, hy + 3, 2, 2, DARK), P.rect(x + 3, hy + 3, 2, 2, DARK);
    P.lit(x + 1, hy + 3, C.T), P.lit(x + 4, hy + 3, C.T);
    P.glow(x + 2.5, hy + 4, 5, C.T, 0.55);
    P.rect(x + 1, hy + 6, 4, 1, C.AK);
  },
};

// ---------- weapons ----------------------------------------------------------------------
function longGun(hx, hy, dir, len, C, wide = 2) {
  const cx = Math.cos(dir), cy = Math.sin(dir);
  P.line(hx - cx * 4, hy - cy * 4 + 1, hx, hy + 1, WOOD, 2);
  P.line(hx, hy, hx + cx * (len * 0.55), hy + cy * (len * 0.55), IRON, wide);
  P.line(hx + cx * (len * 0.55), hy + cy * (len * 0.55), hx + cx * len, hy + cy * len, IRON_L, 1);
  P.px(hx + cx * 3, hy + cy * 3 - 1, GOLD);
  return [hx + cx * (len + 1), hy + cy * (len + 1)];
}

function weapon(W, hx, hy, dir, pose, C, extra, s) {
  const cx = Math.cos(dir), cy = Math.sin(dir);
  let muzzle = null;
  if (W === 'blaster') muzzle = longGun(hx, hy, dir, 7, C);
  else if (W === 'rifle') {
    muzzle = longGun(hx, hy, dir, 12, C);
    P.px(hx + cx * 5, hy + cy * 5 - 2, '#8fe0ff');
  } else if (W === 'repeater') {
    muzzle = longGun(hx, hy, dir, 11, C, 3);
    P.ell(hx + cx * 3, hy + cy * 3 + 3, 2, 2, IRON_L);
    P.px(hx + cx * 3, hy + cy * 3 + 3, GOLD);
  } else if (W === 'tube') {
    P.line(hx - cx * 4, hy - cy * 4, hx + cx * 7, hy + cy * 7, '#4e5a3e', 3);
    P.line(hx - cx * 4, hy - cy * 4 - 1, hx + cx * 7, hy + cy * 7 - 1, '#7a8a5e', 1);
    muzzle = [hx + cx * 8, hy + cy * 8];
  } else if (W === 'flamer') {
    P.line(hx, hy, hx + cx * 7, hy + cy * 7, '#5a4a3e', 2);
    P.px(hx + cx * 7, hy + cy * 7, GOLD);
    P.line(hx - 1, hy + 2, hx - 6, hy + 1, '#2a2420', 1); // hose
    muzzle = [hx + cx * 8, hy + cy * 8];
    P.lit(muzzle[0], muzzle[1], '#ffb84a');
    P.glow(muzzle[0], muzzle[1], 4, '#ff8a3a', 0.7);
  } else if (W === 'baton') {
    const ang = pose.swing > 0 ? dir - 1.5 + (1 - pose.swing) * 3 : -0.9;
    const ax = Math.cos(ang), ay = Math.sin(ang);
    P.line(hx, hy, hx + ax * 7, hy + ay * 7, '#3a3028', 2);
    P.rect(hx + ax * 7 - 1, hy + ay * 7 - 1, 3, 3, IRON_L);
    P.lit(hx + ax * 8, hy + ay * 8, '#bfe6ff');
    P.glow(hx + ax * 8, hy + ay * 8, 5, '#7fc8ff', 0.65);
    if (pose.swing > 0.3) arcTrail(hx, hy, 9, dir - 1.5, ang, '#bfe6ff', pose.swing);
  } else if (W === 'knife') {
    const ang = pose.swing > 0 ? dir - 1.2 + (1 - pose.swing) * 2.4 : 0.9;
    const ax = Math.cos(ang), ay = Math.sin(ang);
    P.line(hx, hy, hx + ax * 2, hy + ay * 2, WOOD, 1);
    P.line(hx + ax * 2, hy + ay * 2, hx + ax * 6, hy + ay * 6, '#d8dce4', 1);
    P.px(hx + ax * 6 - ay, hy + ay * 6 + ax, '#d8dce4'); // hook
    if (pose.swing > 0.3) arcTrail(hx, hy, 7, dir - 1.2, ang, '#ffffff', pose.swing);
  } else if (W === 'staff') {
    const ang = pose.swing > 0 ? dir - 1.3 + (1 - pose.swing) * 2.6 : -1.25;
    const ax = Math.cos(ang), ay = Math.sin(ang);
    P.line(hx - ax * 8, hy - ay * 8, hx + ax * 10, hy + ay * 10, '#2a2a30', 2);
    P.line(hx - ax * 8, hy - ay * 8, hx + ax * 10, hy + ay * 10, '#4a4a56', 1);
    for (const k of [10, -8]) {
      P.rect(hx + ax * k - 1, hy + ay * k - 1, 3, 3, C.T);
      P.lit(hx + ax * k, hy + ay * k, '#fff2a0');
      P.glow(hx + ax * k, hy + ay * k, 5, C.TL, 0.6);
    }
    if (pose.swing > 0.3) arcTrail(hx, hy, 12, dir - 1.3, ang, C.TL, pose.swing);
  } else if (W === 'antenna') {
    P.rect(hx, hy - 1, 3, 4, IRON);
    P.rect(hx + 1, hy, 1, 2, extra.pulse ? '#7fc8ff' : '#3a6a8a');
  } else if (W === 'sack') {
    P.ell(hx + 1, hy + 4, 3, 3, '#8a6b4a');
    P.ell(hx, hy + 3, 2, 2, '#a8845c');
    P.rect(hx, hy, 2, 2, '#5a4430');
    P.lit(hx + 2, hy + 2, '#ffd76a');
  }
  if (muzzle && pose.windup > 0 && extra.charge) P.glow(muzzle[0], muzzle[1], 3 + extra.charge * 5, extra.chargeColor || '#ff4a3a', 0.5 + extra.charge * 0.45);
  if (muzzle && pose.swing > 0.7) {
    P.lit(muzzle[0], muzzle[1], '#fff1c0');
    P.glow(muzzle[0], muzzle[1], 7, '#ffa04a', 0.8);
  }
}

function arcTrail(x, y, r, a0, a1, c, k) {
  const g = P.ctx, prev = g.globalAlpha;
  g.globalAlpha = prev * 0.6 * k;
  P.arc(x, y, r, r * 0.75, a0, a1, c, 1);
  g.globalAlpha = prev;
}

// ---------- body --------------------------------------------------------------------------
function soldier(g, x, y, pose, L, extra) {
  P.use(g);
  const s = L.size || 1;
  const R = (v) => Math.max(1, Math.round(v * s));
  const C = palette(L);
  const t = pose.t;
  if (L.jetpack && pose.flying > 0) y -= Math.round(Math.sin(pose.flying * Math.PI) * 9);
  const { walking, sw, bob } = gait(pose);
  const legH = R(9), torsoH = R(10), tw = R(9) | 1, half = tw >> 1, lw = Math.max(3, R(3));
  const hip = y - legH + bob, top = hip - torsoH;
  const stride = Math.round(sw * 2.4 * s);
  const W = L.weapon;
  const aim = pose.aim ?? 0;
  const active = pose.windup > 0 || pose.swing > 0;
  const twoHand = ['blaster', 'rifle', 'repeater', 'tube', 'flamer'].includes(W);

  // cape and back gear
  if (L.cape) {
    const flow = walking ? 2 : 0, wv = Math.round(Math.sin(t * 4));
    P.rect(x - half - 1 - flow, top + 1, half + 2, torsoH + R(5), shade(L.cape, -0.15));
    P.rect(x - half - 1 - flow, top + 1, 2, torsoH + R(5), shade(L.cape, -0.35));
    P.rect(x - half - 2 - flow, hip + R(4) + wv, 3, 1, L.cape);
  }
  if (L.pack || W === 'antenna') {
    const bx = x - half - 3;
    P.rect(bx, top + 1, 4, torsoH - 2, '#4a4036');
    P.rect(bx, top + 1, 1, torsoH - 2, '#2e2822');
    P.rect(bx + 1, top + 2, 2, 2, C.T);
    P.rect(bx, top + torsoH - 4, 4, 1, '#2e2822');
    if (W === 'antenna') {
      P.vline(bx + 1, top - R(9), top + 1, IRON_L);
      P.px(bx + 2, top - R(6), IRON_L);
      P.lit(bx + 1, top - R(9) - 1, extra.pulse ? '#7fc8ff' : '#ff5a4a');
      P.glow(bx + 1, top - R(9) - 1, 4, extra.pulse ? '#7fc8ff' : '#ff5a4a', 0.6);
    }
  }
  if (L.jetpack) {
    const bx = x - half - 4;
    P.rect(bx, top, 3, torsoH - 1, '#9aa0aa'), P.rect(bx + 3, top + 1, 2, torsoH - 3, '#7a808a');
    P.rect(bx, top, 1, torsoH - 1, '#c8ccd4');
    P.rect(bx, top + torsoH - 1, 3, 1, IRON);
    if (pose.flying > 0) {
      P.lit(bx + 1, top + torsoH, '#fff0a0');
      P.glow(bx + 1, top + torsoH + 2, 8, '#ffb050', 0.85);
    }
  }
  // back arm
  if (!(twoHand && active)) {
    const swingA = walking ? Math.round(-sw * 1.5) : 0;
    P.rect(x - half, top + 1, 2, R(7) + swingA, C.AD);
    P.rect(x - half, top + 1 + R(7) + swingA, 2, 2, C.AK);
  }
  // legs: cloth thigh, plated shin, iron boot
  const leg = (lx, fy, back) => {
    const mid = hip + Math.round((fy - hip) * 0.45);
    P.rect(lx, hip, lw, mid - hip, back ? C.clothD : C.cloth);
    P.rect(lx, mid, lw, fy - 3 - mid, back ? C.AD : C.A);
    if (!back) P.rect(lx, mid, 1, fy - 3 - mid, C.AD), P.px(lx + 1, mid, C.AL);
    P.rect(lx, fy - 3, lw + 1, 3, back ? shade(C.boot, -0.3) : C.boot);
    P.rect(lx, fy - 3, lw + 1, 1, back ? C.boot : C.bootL);
  };
  leg(x - lw - stride, y - (walking && sw < -0.3 ? 1 : 0), true);
  leg(x + stride, y - (walking && sw > 0.3 ? 1 : 0), false);
  // tabard skirt hanging below the belt
  P.rect(x - 2, hip, 5, R(4), C.T);
  P.rect(x - 2, hip, 1, R(4), C.TD);
  P.rect(x - 2, hip + R(4) - 1, 5, 1, C.TD);
  // cuirass
  P.rect(x - half, top, tw, torsoH, C.A);
  P.rect(x - half, top, 2, torsoH, C.AD);
  P.rect(x + half, top + 1, 1, torsoH - 2, C.AL);
  P.rect(x, top + 1, half - 1, 2, C.AL);
  P.rect(x - half + 2, top + torsoH - 3, tw - 2, 1, C.AD);
  // tabard over the chest with an ember chevron
  P.rect(x - 2, top + R(3), 5, torsoH - R(3), C.T);
  P.rect(x - 2, top + R(3), 1, torsoH - R(3), C.TD);
  P.rect(x + 2, top + R(3), 1, torsoH - R(3), C.TL);
  P.px(x - 1, top + R(5), GOLD), P.px(x, top + R(5) + 1, GOLD), P.px(x + 1, top + R(5), GOLD);
  P.rect(x - half, hip - 1, tw, 2, '#2a1d14');
  P.rect(x, hip - 1, 2, 2, GOLD);
  // gorget
  P.rect(x - 2, top - 1, 5, 2, C.AD);
  // head
  const hw = R(7) | 1, hh = R(8);
  const hy = top - hh + 1;
  (HELMS[L.helm] || HELMS.storm)(x, hy, hw, hh, C);
  // front pauldron
  const pc = L.pauldron || C.A;
  const pw = R(4), px0 = x + half + 1 - pw;
  P.rect(px0, top, pw, 3, pc);
  P.rect(px0, top, pw, 1, shade(pc, 0.3));
  P.rect(px0, top + 3, pw, 1, shade(pc, -0.5));
  P.rect(px0 + pw - 1, top + 1, 1, 2, shade(pc, -0.25));
  // front arm and weapon
  const rest = { blaster: 0.55, rifle: 0.5, repeater: 0.35, tube: -0.35, flamer: 0.45, sack: 1.2, antenna: 0.9 }[W] ?? 1.1;
  const dir = active ? aim : rest;
  const sx = x + half - 1, sy = top + 2;
  const reach = R(4);
  const hx = sx + Math.round(Math.cos(dir) * reach), hy2 = sy + 2 + Math.round(Math.sin(dir) * 3);
  if (W === 'tube') {
    weapon(W, hx, hy2 - 2, dir, pose, C, extra, s);
    P.line(sx, sy, hx, hy2, C.A, 2), P.rect(hx, hy2, 2, 2, C.AK);
  } else {
    weapon(W, hx, hy2, dir, pose, C, extra, s);
    P.line(sx, sy, hx, hy2, C.A, 2);
    P.rect(hx, hy2, 2, 2, C.AK);
    if (twoHand && active) {
      const fx = hx + Math.round(Math.cos(dir) * 4), fy = hy2 + Math.round(Math.sin(dir) * 4);
      P.line(x - 1, sy + 1, fx, fy, C.AD, 2);
      P.rect(fx, fy, 2, 2, C.AK);
    }
  }
  // tower shield in front
  if (L.shield) {
    const bx = x + half - 1, by = top - 1, sh = torsoH + R(5);
    P.rect(bx, by, R(4), sh, '#2c3038');
    P.rect(bx + 1, by + 1, R(4) - 1, sh - 2, C.T);
    P.rect(bx + R(4) - 1, by, 1, sh, '#6a707c');
    P.rect(bx + 1, by + 1, R(4) - 1, 1, C.TL);
    P.px(bx + 2, by + (sh >> 1), GOLD), P.px(bx + 2, by + (sh >> 1) - 1, GOLD_L);
  }
}

// Lying body for the death fade.
function fallen(g, x, y, pose, L) {
  P.use(g);
  const C = palette(L);
  const s = L.size || 1;
  const k = Math.min(1, pose.dead * 3);
  const len = Math.round(20 * s * k) + 4;
  const l = x - (len >> 1);
  P.shadow(x, y, len * 0.55, 2, 0.35);
  P.rect(l, y - 4, Math.round(len * 0.4), 3, C.A);
  P.rect(l, y - 4, Math.round(len * 0.4), 1, C.AL);
  P.rect(l - 1, y - 3, 2, 3, C.boot);
  P.rect(l + Math.round(len * 0.4), y - 5, Math.round(len * 0.35), 5, C.A);
  P.rect(l + Math.round(len * 0.4), y - 5, Math.round(len * 0.35), 1, C.AL);
  P.rect(l + Math.round(len * 0.45), y - 4, Math.round(len * 0.25), 3, C.T);
  const hx = l + Math.round(len * 0.75);
  P.rect(hx, y - 6, Math.round(6 * s), Math.round(6 * s), C.A);
  P.rect(hx + 1, y - 6, Math.round(6 * s) - 2, 1, C.AL);
  P.rect(hx + 2, y - 4, 2, 1, DARK);
  P.line(l + 4, y + 1, l + 12, y, IRON, 1);
}

export function drawSoldier(ctx, x, y, pose, look, extra = {}) {
  const flip = pose.face < 0;
  const p = flip ? { ...pose, face: 1, aim: pose.aim == null ? undefined : Math.PI - pose.aim } : pose;
  const tint = extra.flash ? ['#ffffff', 0.85] : extra.tint ? [extra.tint, 1] : null;
  // melee soldiers coil back during the wind-up, then lunge forward as they strike
  const melee = ['baton', 'knife', 'staff'].includes(look.weapon);
  if (melee && pose.dead <= 0) {
    if (pose.windup > 0) x -= Math.round(1 * (look.size || 1));
    else if (pose.swing > 0) x += Math.round(Math.sin(pose.swing * Math.PI) * 3 * (look.size || 1));
  }
  if (pose.dead > 0) {
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * Math.max(0, 1 - Math.max(0, pose.dead - 2.2));
    outlined(ctx, x, y, flip, (g, bx, by) => fallen(g, bx, by, p, look), '#0b0810', tint);
    ctx.globalAlpha = prev;
    return;
  }
  outlined(ctx, x, y, flip, (g, bx, by) => soldier(g, bx, by, p, look, extra), '#0b0810', tint);
}
