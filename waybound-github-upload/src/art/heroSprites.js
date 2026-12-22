// The three playable heroes, drawn procedurally at full detail (~28px tall) and normally facing
// right; drawHero mirrors them and adds the outline. Pose: { t, face, walk (0..1 | -1), swing,
// cast, hit, aim, view }. `view` is 'front' or 'back' for the straight-on views used by the
// up/down dodges (Kael and Vessa); when absent the sprite is drawn in profile.
//   0 Kael  – ashwarden duelist: ember blade, red scarf, brass pauldron.
//   1 Vessa – frontier gunslinger: wide hat, duster, brass fuel tank and long rifle.
//   2 Wren  – hooded ashling mystic: indigo cloak, crystal staff, glowing eyes.
import { paint as P, shade } from '../render/pixel.js';
import { outlined } from '../render/outline.js';

const TAU = Math.PI * 2;

// Walk cycle phase and the body's vertical bob.
export function gait(pose) {
  const walking = pose.walk >= 0;
  const sw = walking ? Math.sin(pose.walk * TAU) : 0;
  const bob = walking ? (Math.abs(sw) > 0.55 ? 0 : -1) : Math.sin(pose.t * 2.2) > 0.75 ? -1 : 0;
  return { walking, sw, bob };
}

// Two legs with boots; returns the hip line and idle bob.
function legs(x, y, pose, c, legH = 9) {
  const { walking, sw, bob } = gait(pose);
  const stride = Math.round(sw * 2.4);
  const hipY = y - legH + bob;
  leg(x - 3 - stride, hipY, y - (walking && sw < -0.3 ? 1 : 0), c.legD, shade(c.legD, -0.25), c.bootD, c.bootD);
  leg(x + stride, hipY, y - (walking && sw > 0.3 ? 1 : 0), c.leg, c.legD, c.boot, c.bootL);
  return { hipY, bob, stride, walking, sw };
}

function leg(lx, top, fy, col, colD, boot, bootL) {
  P.rect(lx, top, 3, fy - 3 - top, col);
  P.rect(lx, top, 1, fy - 3 - top, colD);
  P.rect(lx, fy - 3, 4, 3, boot);
  P.rect(lx, fy - 3, 4, 1, bootL);
  P.rect(lx, fy - 1, 4, 1, shade(boot, -0.35));
}

// Arm as a 2px line from shoulder to hand, with a hand block.
function arm(sx, sy, hx, hy, sleeve, hand) {
  P.line(sx, sy, hx, hy, sleeve, 2);
  P.rect(hx, hy, 2, 2, hand);
}

// ---------- Kael ------------------------------------------------------------------------
const KAEL = {
  skin: '#f0c49c', skinD: '#c98d68', hair: '#ece6da', hairD: '#9f9ab2', eye: '#1c1624',
  coat: '#5b4336', coatD: '#3b2b24', coatL: '#80614a', shirt: '#dccfb4',
  scarf: '#c8392b', scarfD: '#7d1d18', scarfL: '#f0704f',
  brass: '#e2b354', brassD: '#93652a', brassL: '#fff0b0',
  leg: '#3c3644', legD: '#28232f', boot: '#30221c', bootD: '#21170f', bootL: '#5a4232', belt: '#24170f',
};
const KAEL_STEEL = { coat: '#56637a', coatD: '#373f52', coatL: '#8494ae' };

function drawKael(g, x, y, pose, gear = {}) {
  if (pose.view === 'back') return drawKaelBack(g, x, y, pose, gear);
  if (pose.view === 'front') return drawKaelFront(g, x, y, pose, gear);
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...KAEL, ...KAEL_STEEL } : KAEL;
  const t = pose.t;
  const walking = pose.walk >= 0;
  const flow = walking ? 2 : 0;
  // torso box: 9 wide, top = hip - 9
  const preHip = y - 9 + gait(pose).bob;
  const w1 = Math.round(Math.sin(t * 5) * 1), w2 = Math.round(Math.sin(t * 5 - 1.2) * 1.4);
  // scarf tail streaming back
  P.line(x - 3, preHip - 9, x - 6 - flow, preHip - 5 + w1, C.scarfD, 2);
  P.line(x - 6 - flow, preHip - 5 + w1, x - 9 - flow * 2, preHip - 1 + w2, C.scarf, 2);
  P.px(x - 10 - flow * 2, preHip + w2, C.scarfL);
  // back arm
  const swinging = pose.swing > 0;
  if (!swinging) P.rect(x - 5, preHip - 7, 2, 6, C.coatD), P.rect(x - 5, preHip - 1, 2, 2, C.skinD);
  const L = legs(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  // coat tails
  P.rect(x - 5 - (walking ? 1 : 0), hip - 1, 4, 6 + (walking ? 0 : 1), C.coatD);
  P.rect(x + 1, hip - 1, 3, 4, C.coat);
  P.px(x + 3, hip + 3, C.coatD);
  // torso
  P.rect(x - 4, top, 9, 10, C.coat);
  P.rect(x - 4, top, 2, 10, C.coatD);
  P.rect(x + 4, top + 2, 1, 6, C.coatL);
  P.rect(x + 1, top + 1, 2, 4, C.shirt);
  P.px(x + 1, top + 4, shade(C.shirt, -0.2));
  P.line(x - 3, top + 2, x + 3, hip - 2, C.belt);
  P.rect(x - 4, hip - 1, 9, 2, C.belt);
  P.rect(x + 1, hip - 1, 2, 2, C.brass);
  P.px(x + 1, hip - 1, C.brassL);
  // scarf wrap
  P.rect(x - 3, top - 2, 7, 3, C.scarf);
  P.rect(x - 1, top - 2, 4, 1, C.scarfL);
  P.rect(x - 3, top, 7, 1, C.scarfD);
  // head
  const hy = top - 9;
  P.rect(x - 3, hy + 2, 7, 6, C.skin);
  P.rect(x - 2, hy + 8, 5, 1, C.skinD);
  P.rect(x + 4, hy + 4, 1, 2, C.skin); // nose
  P.rect(x - 2, hy + 4, 1, 2, C.skinD); // ear
  P.rect(x + 1, hy + 3, 3, 1, C.hairD); // brow
  P.rect(x + 2, hy + 4, 1, 2, C.eye);
  P.px(x + 3, hy + 7, C.skinD); // mouth
  // hair: swept back, spiky
  P.rect(x - 4, hy, 8, 3, C.hair);
  P.rect(x - 5, hy + 2, 4, 4, C.hair);
  P.rect(x - 5, hy + 3, 1, 3, C.hairD);
  P.rect(x - 4, hy + 6, 2, 1, C.hairD);
  P.rect(x + 1, hy + 2, 3, 1, C.hair);
  P.px(x + 4, hy + 1, C.hair);
  P.px(x - 3, hy - 1, C.hair);
  P.px(x, hy - 1, C.hair);
  P.px(x + 2, hy - 1, C.hairD);
  P.px(x - 6, hy + 1, C.hair);
  P.rect(x - 3, hy, 5, 1, shade(C.hair, 0.4));
  // pauldron (front shoulder)
  P.rect(x + 1, top - 1, 5, 3, C.brass);
  P.rect(x + 1, top - 1, 5, 1, C.brassL);
  P.rect(x + 1, top + 1, 5, 1, C.brassD);
  P.px(x + 3, top, C.brassD);
  // blade
  const ember = gear.weapon?.tier === 3 ? '#ffe27a' : '#ffa53e';
  const base = pose.aim ?? 0;
  let ang;
  if (swinging) ang = base - 1.9 + (1 - pose.swing) * 3.8;
  else if (pose.cast > 0) ang = -Math.PI / 2 - 0.2;
  else ang = -0.78 + Math.sin(t * 2) * 0.05; // ready guard, blade tipped up and forward
  const sx = x + 3, sy = top + 2;
  const hx = sx + Math.round(Math.cos(ang) * 4), hy2 = sy + 2 + Math.round(Math.sin(ang) * 3);
  arm(sx, sy, hx, hy2, C.coat, C.skin);
  const cx = Math.cos(ang), cy = Math.sin(ang), nx = -cy, ny = cx;
  P.line(hx + 1 - cx * 3, hy2 + 1 - cy * 3, hx + 1, hy2 + 1, '#3a2a22', 2); // grip
  P.line(hx + 1 + nx * 3, hy2 + 1 + ny * 3, hx + 1 - nx * 3, hy2 + 1 - ny * 3, C.brass); // guard
  const BL = 14;
  const ex = hx + 1 + cx * BL, ey = hy2 + 1 + cy * BL;
  P.line(hx + 1 + cx * 2, hy2 + 1 + cy * 2, ex, ey, '#d9dfe8', 2);
  P.line(hx + 1 + cx * 2 + Math.round(nx), hy2 + 1 + cy * 2 + Math.round(ny), ex, ey, ember);
  P.px(ex, ey, '#ffffff');
  const castGlow = pose.cast > 0 && !swinging;
  P.glow(hx + cx * BL * 0.6, hy2 + cy * BL * 0.6, castGlow ? 14 : 9, castGlow ? '#bfe6ff' : ember, swinging ? 0.55 : castGlow ? 0.6 : 0.25);
  if (swinging) {
    // Layered arc trail: wide ember sweep, bright inner core, thin outer wisp.
    const a0 = base - 1.9, k = pose.swing;
    g.globalAlpha = 0.22 + 0.4 * k;
    P.arc(sx, sy + 2, 17, 12, a0, ang, ember, 2);
    g.globalAlpha = 0.35 + 0.55 * k;
    P.arc(sx, sy + 2, 15, 10, a0 + 0.55, ang, '#fff2c8', 1);
    g.globalAlpha = 0.4 * k;
    P.arc(sx, sy + 2, 20, 14, a0 + 1.1, ang, ember, 1);
    g.globalAlpha = 1;
    // embers shaken loose from the leading edge of the blade
    for (let i = 1; i <= 3; i++) P.lit(ex - Math.round(cx * i * 3) + (i & 1), ey - Math.round(cy * i * 3) - (i & 1), i === 1 ? '#fff2c8' : ember);
    P.lit(ex, ey, '#ffffff');
  } else if (castGlow) {
    // Sunfall: blade raised, light gathering along its length
    for (let i = 2; i < BL; i += 2) P.lit(hx + 1 + cx * i + (i % 4 ? 1 : -1), hy2 + 1 + cy * i, i % 4 ? '#bfe6ff' : '#ffffff');
    P.glow(ex, ey, 8, '#bfe6ff', 0.5 + 0.3 * Math.sin(t * 18));
  }
}

// ---------- Front / back views (for up/down dodges) ---------------------------------------------
// Two legs seen from the front or back, side by side, with a small stepping offset.
function legsFront(x, y, pose, c, legH = 9) {
  const { walking, sw, bob } = gait(pose);
  const step = walking ? Math.round(sw * 1.5) : 0;
  const hipY = y - legH + bob;
  leg(x - 4, hipY, y - (step < 0 ? 1 : 0), c.legD, shade(c.legD, -0.25), c.bootD, c.bootD);
  leg(x + 1, hipY, y - (step > 0 ? 1 : 0), c.leg, c.legD, c.boot, c.bootL);
  return { hipY, bob, walking };
}

// A sword arm + blade from (sx0, sy0) at angle `ang`; shared by the front/back views.
function kaelBladeInHand(sx0, sy0, ang, C, ember) {
  const hx = sx0 + Math.round(Math.cos(ang) * 3), hy2 = sy0 + 1 + Math.round(Math.sin(ang) * 3) - 1;
  arm(sx0, sy0, hx, hy2, C.coat, C.skin);
  const cx = Math.cos(ang), cy = Math.sin(ang), nx = -cy, ny = cx;
  P.line(hx + 1 - cx * 3, hy2 + 1 - cy * 3, hx + 1, hy2 + 1, '#3a2a22', 2); // grip
  P.line(hx + 1 + nx * 3, hy2 + 1 + ny * 3, hx + 1 - nx * 3, hy2 + 1 - ny * 3, C.brass); // guard
  const BL = 14;
  const ex = hx + 1 + cx * BL, ey = hy2 + 1 + cy * BL;
  P.line(hx + 1 + cx * 2, hy2 + 1 + cy * 2, ex, ey, '#d9dfe8', 2);
  P.line(hx + 1 + cx * 2 + Math.round(nx), hy2 + 1 + cy * 2 + Math.round(ny), ex, ey, ember);
  P.px(ex, ey, '#ffffff');
  P.glow(hx + cx * BL * 0.6, hy2 + cy * BL * 0.6, 9, ember, 0.3);
}

// Kael seen from behind: hair, scarf tails, twin pauldrons, sword up on his right side.
function drawKaelBack(g, x, y, pose, gear = {}) {
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...KAEL, ...KAEL_STEEL } : KAEL;
  const t = pose.t;
  const L = legsFront(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  // scarf tails streaming down his back
  const w1 = Math.round(Math.sin(t * 5) * 1), w2 = Math.round(Math.sin(t * 5 - 1.2) * 1.4);
  P.line(x + 2, top - 1, x + 4 + w1, top + 5, C.scarfD, 2);
  P.line(x + 4 + w1, top + 5, x + 5 + w2, top + 10, C.scarf, 2);
  P.px(x + 6 + w2, top + 11, C.scarfL);
  // coat tails with a split up the middle
  P.rect(x - 5, hip - 1, 4, 7, C.coatD);
  P.rect(x + 1, hip - 1, 4, 7, C.coatD);
  P.px(x - 5, hip + 5, C.coat); P.px(x + 4, hip + 5, C.coat);
  // back of the torso
  P.rect(x - 4, top, 9, 10, C.coat);
  P.rect(x - 4, top, 2, 10, C.coatD);
  P.rect(x + 3, top + 1, 2, 8, C.coatL);
  P.rect(x, top + 2, 1, 6, C.coatD);
  // belt with the clasp at the back
  P.rect(x - 4, hip - 1, 9, 2, C.belt);
  P.rect(x, hip - 1, 1, 2, C.brass);
  // scarf wrap around the neck
  P.rect(x - 3, top - 2, 7, 3, C.scarf);
  P.rect(x - 1, top - 2, 4, 1, C.scarfL);
  P.rect(x - 3, top, 7, 1, C.scarfD);
  // back of the head: all hair
  const hy = top - 9;
  P.rect(x - 3, hy + 2, 7, 6, C.hair);
  P.rect(x - 4, hy + 3, 2, 5, C.hair);
  P.rect(x - 4, hy + 6, 3, 1, C.hairD);
  P.rect(x + 2, hy + 6, 2, 1, C.hairD);
  P.rect(x - 4, hy, 8, 3, C.hair);
  P.rect(x - 3, hy, 6, 1, shade(C.hair, 0.4));
  P.px(x - 5, hy + 2, C.hair); P.px(x - 3, hy - 1, C.hair); P.px(x, hy - 1, C.hair); P.px(x + 2, hy - 1, C.hairD); P.px(x + 4, hy + 1, C.hairD);
  P.rect(x - 1, hy + 4, 1, 3, C.hairD); P.rect(x + 1, hy + 5, 1, 2, C.hairD);
  // pauldrons on both shoulders
  for (const sx of [x - 5, x + 1]) {
    P.rect(sx, top - 1, 4, 3, C.brass);
    P.rect(sx, top - 1, 4, 1, C.brassL);
    P.rect(sx, top + 1, 4, 1, C.brassD);
  }
  P.px(x - 3, top, C.brassD); P.px(x + 3, top, C.brassD);
  // off arm on the viewer's left
  P.rect(x - 6, top + 2, 2, 5, C.coatD);
  P.rect(x - 6, top + 7, 2, 2, C.skinD);
  // sword in his right hand (viewer's right when seen from behind)
  const sw = pose.swing > 0 ? pose.swing : 0;
  const ang = sw > 0 ? -0.4 - (1 - sw) * 1.6 : -0.78 + Math.sin(t * 2) * 0.05;
  const ember = gear.weapon?.tier === 3 ? '#ffe27a' : '#ffa53e';
  kaelBladeInHand(x + 3, top + 1, ang, C, ember);
}

// Kael facing the screen: face, open coat over the cream shirt, sword up on his right (viewer's left).
function drawKaelFront(g, x, y, pose, gear = {}) {
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...KAEL, ...KAEL_STEEL } : KAEL;
  const t = pose.t;
  const L = legsFront(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  // coat tails flare behind the legs
  P.rect(x - 6, hip - 1, 3, 6, C.coatD);
  P.rect(x + 3, hip - 1, 3, 6, C.coatD);
  // torso: coat open over the shirt
  P.rect(x - 4, top, 9, 10, C.coat);
  P.rect(x - 4, top, 1, 10, C.coatD);
  P.rect(x + 3, top, 1, 10, C.coatL);
  P.rect(x - 1, top + 1, 3, 7, C.shirt);
  P.px(x, top + 4, shade(C.shirt, -0.2));
  P.line(x - 1, top, x, top + 4, C.coatD); P.line(x + 1, top, x, top + 4, C.coatD); // lapels
  // belt with brass buckle
  P.rect(x - 4, hip - 1, 9, 2, C.belt);
  P.rect(x - 1, hip - 1, 3, 2, C.brass); P.px(x, hip - 1, C.brassL);
  // scarf wrap
  P.rect(x - 3, top - 2, 7, 3, C.scarf);
  P.rect(x - 1, top - 2, 3, 1, C.scarfL);
  P.rect(x - 3, top, 7, 1, C.scarfD);
  P.px(x + 3, top - 1, C.scarf); P.px(x + 4, top, C.scarfD);
  // head with face
  const hy = top - 9;
  P.rect(x - 3, hy + 2, 7, 6, C.skin);
  P.rect(x - 2, hy + 8, 5, 1, C.skinD);
  P.rect(x - 3, hy + 4, 1, 2, C.skinD); P.rect(x + 3, hy + 4, 1, 2, C.skinD);
  P.rect(x - 2, hy + 3, 2, 1, C.hairD); P.rect(x + 1, hy + 3, 2, 1, C.hairD);
  P.rect(x - 2, hy + 4, 1, 2, C.eye); P.rect(x + 2, hy + 4, 1, 2, C.eye);
  P.px(x - 1, hy + 7, C.skinD); P.px(x, hy + 7, C.skinD); P.px(x + 1, hy + 7, C.skinD);
  // hair: swept back with fringe
  P.rect(x - 4, hy, 8, 3, C.hair);
  P.rect(x - 5, hy + 1, 2, 5, C.hair);
  P.rect(x + 4, hy + 1, 2, 5, C.hair);
  P.rect(x - 5, hy + 4, 1, 3, C.hairD); P.rect(x + 4, hy + 4, 1, 3, C.hairD);
  P.rect(x - 3, hy, 6, 1, shade(C.hair, 0.4));
  P.px(x - 2, hy + 2, C.hair); P.px(x + 1, hy + 2, C.hair); P.px(x, hy + 1, C.hairD);
  P.px(x - 3, hy - 1, C.hair); P.px(x, hy - 1, C.hair); P.px(x + 2, hy - 1, C.hairD);
  // single pauldron on his sword shoulder (viewer's left)
  P.rect(x - 6, top - 1, 5, 3, C.brass);
  P.rect(x - 6, top - 1, 5, 1, C.brassL);
  P.rect(x - 6, top + 1, 5, 1, C.brassD);
  P.px(x - 4, top, C.brassD);
  // off arm on the viewer's right
  P.rect(x + 4, top + 2, 2, 5, C.coat);
  P.rect(x + 4, top + 7, 2, 2, C.skin);
  // sword in his right hand (viewer's left), tipped up and out
  const sw = pose.swing > 0 ? pose.swing : 0;
  const ang = sw > 0 ? Math.PI + 0.4 + (1 - sw) * 1.6 : Math.PI + 0.78 - Math.sin(t * 2) * 0.05;
  const ember = gear.weapon?.tier === 3 ? '#ffe27a' : '#ffa53e';
  kaelBladeInHand(x - 3, top + 1, ang, C, ember);
}

// ---------- Vessa -----------------------------------------------------------------------
const VESSA = {
  skin: '#d99c74', skinD: '#a8704e', eye: '#1a1418', hair: '#b45a2a', hairD: '#7a3618',
  hat: '#3d2c24', hatL: '#5e4434', band: '#d3963a',
  coat: '#8c6c4a', coatD: '#5c4530', coatL: '#b08c62', vest: '#36495c', vestL: '#4e6680',
  mask: '#2f7672', maskD: '#1d4f4c',
  brass: '#cf9c42', brassD: '#8a6224', brassL: '#f8dc90',
  leg: '#433c48', legD: '#2c2732', boot: '#2e221a', bootD: '#1e160f', bootL: '#55402e', belt: '#2a1d14',
};

function drawVessa(g, x, y, pose, gear = {}) {
  if (pose.view === 'back') return drawVessaBack(g, x, y, pose, gear);
  if (pose.view === 'front') return drawVessaFront(g, x, y, pose, gear);
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...VESSA, coat: '#6a7480', coatD: '#454c56', coatL: '#97a2ae' } : VESSA;
  const t = pose.t;
  const walking = pose.walk >= 0;
  const flow = walking ? 2 : 0;
  const preHip = y - 9 + gait(pose).bob;
  // ponytail and duster tail behind
  const w = Math.round(Math.sin(t * 4) * 1);
  P.rect(x - 6 - flow, preHip - 14 + w, 2, 4, C.hair);
  P.px(x - 7 - flow, preHip - 10 + w, C.hairD);
  // fuel tank on the back
  P.rect(x - 8, preHip - 9, 4, 9, C.brass);
  P.rect(x - 8, preHip - 9, 1, 9, C.brassD);
  P.rect(x - 6, preHip - 8, 1, 7, C.brassL);
  P.rect(x - 8, preHip - 6, 4, 1, C.brassD);
  P.rect(x - 8, preHip - 3, 4, 1, C.brassD);
  P.rect(x - 7, preHip - 10, 2, 1, '#55504a');
  P.rect(x - 7, preHip, 2, 1, '#2a2a30');
  P.glow(x - 6, preHip + 2, 3 + Math.round(Math.sin(t * 13)), '#ff9a3a', 0.6);
  const L = legs(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  // duster: long back flap, short front flap
  P.rect(x - 5 - flow, hip - 2, 5, 9 - (walking ? 1 : 0), C.coatD);
  P.px(x - 5 - flow, hip + 6, shade(C.coatD, -0.3));
  P.rect(x + 1, hip - 1, 4, 5, C.coat);
  P.rect(x + 4, hip, 1, 4, C.coatL);
  // torso
  P.rect(x - 4, top, 9, 10, C.coat);
  P.rect(x - 4, top, 2, 10, C.coatD);
  P.rect(x, top + 1, 3, 8, C.vest);
  P.rect(x, top + 1, 3, 1, C.vestL);
  P.rect(x + 4, top + 1, 1, 7, C.coatL);
  // bandolier
  P.line(x - 3, top, x + 3, hip - 2, C.belt);
  for (let i = 0; i < 3; i++) P.px(x - 2 + i * 2, top + 1 + i * 2, C.brassL);
  P.rect(x - 4, hip - 1, 9, 2, C.belt);
  P.rect(x + 2, hip - 1, 2, 2, C.brass);
  // collar
  P.rect(x - 3, top - 1, 6, 2, C.coatL);
  // head
  const hy = top - 8;
  P.rect(x - 2, hy + 2, 6, 6, C.skin);
  P.rect(x - 3, hy + 3, 2, 4, C.hair);
  P.rect(x - 2, hy + 3, 1, 1, C.skinD);
  P.rect(x + 2, hy + 4, 1, 1, C.eye);
  P.px(x + 3, hy + 4, '#f4ead8');
  // bandana over nose and mouth
  P.rect(x - 1, hy + 5, 6, 3, C.mask);
  P.rect(x - 1, hy + 7, 6, 1, C.maskD);
  P.px(x - 2, hy + 6, C.maskD);
  P.px(x - 3, hy + 7, C.mask);
  // wide-brim hat
  P.rect(x - 3, hy - 2, 7, 4, C.hat);
  P.rect(x - 2, hy - 3, 5, 1, C.hat);
  P.rect(x - 2, hy - 2, 4, 1, C.hatL);
  P.px(x, hy - 2, C.hat);
  P.rect(x - 3, hy + 1, 7, 1, C.band);
  P.rect(x - 6, hy + 2, 13, 1, C.hatL);
  P.rect(x - 6, hy + 2, 3, 1, C.hat);
  P.px(x + 7, hy + 1, C.hatL);
  P.px(x - 7, hy + 1, C.hat);
  P.rect(x - 1, hy + 3, 5, 1, C.skinD); // brim shadow
  // rifle
  const aim = pose.aim ?? 0;
  const aiming = pose.swing > 0 || pose.cast > 0;
  const dir = aiming ? aim : 0.55;
  const sx = x + 2, sy = top + 2;
  const kick = pose.swing > 0 ? pose.swing : 0; // 1 → 0 over the shot
  const recoil = kick > 0.55 ? -2 : kick > 0.25 ? -1 : 0;
  const hx = sx + Math.round(Math.cos(dir) * (4 + recoil)), hy2 = sy + 1 + Math.round(Math.sin(dir) * 3) - (kick > 0.55 ? 1 : 0);
  const cx = Math.cos(dir), cy = Math.sin(dir);
  P.line(hx - cx * 5, hy2 - cy * 5 + 1, hx, hy2 + 1, '#6c4628', 2); // stock
  P.line(hx, hy2, hx + cx * 6, hy2 + cy * 6, '#2a2a32', 2); // body
  P.line(hx + cx * 6, hy2 + cy * 6, hx + cx * 11, hy2 + cy * 11, '#4a4a56', 1); // barrel
  P.px(hx + cx * 4, hy2 + cy * 4 - 1, C.brass);
  P.px(hx + cx * 8, hy2 + cy * 8, C.brassL);
  arm(sx, sy, hx, hy2, C.coat, '#3a2a20');
  if (aiming) arm(x - 2, sy + 1, hx + Math.round(cx * 4), hy2 + Math.round(cy * 4), C.coatD, '#3a2a20');
  if (pose.swing > 0.75) {
    // muzzle star + flash cone
    const mx = hx + cx * 13, my = hy2 + cy * 13;
    P.rect(mx - 1, my - 1, 3, 3, '#fff1c0');
    P.lit(mx, my, '#ffffff');
    P.line(mx, my, mx + cx * 6, my + cy * 6, '#ffe0a0', 2);
    P.line(mx + 1, my - 1, mx + cx * 4 + 3, my + cy * 4 - 2, '#ffb050', 1);
    P.line(mx - 1, my + 1, mx + cx * 4 - 3, my + cy * 4 + 2, '#ffb050', 1);
    P.glow(mx, my, 11, '#ffa04a', 0.95);
    // ejected casing tumbling back
    P.lit(mx - cx * 9 + 1, my - 5, '#f8dc90');
    P.lit(mx - cx * 10, my - 4, '#cf9c42');
  } else if (pose.swing > 0 && pose.swing <= 0.75 && pose.swing > 0.4) {
    // smoke wisp after the shot
    P.lit(hx + cx * 13, hy2 + cy * 13 - 2, '#b8b0a8');
  }
}

// Vessa from behind (dodge up): ponytail under the hat, fuel tank front and centre on her back,
// duster split at the hem, rifle at her right side.
function drawVessaBack(g, x, y, pose, gear = {}) {
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...VESSA, coat: '#6a7480', coatD: '#454c56', coatL: '#97a2ae' } : VESSA;
  const t = pose.t;
  const L = legsFront(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  const sway = Math.round(Math.sin(t * 6) * 1);
  // duster back: one panel with a vent split at the hem
  P.rect(x - 5, hip - 2, 11, 8, C.coat);
  P.rect(x - 5, hip - 2, 2, 8, C.coatD);
  P.rect(x + 4, hip - 2, 1, 8, C.coatL);
  P.rect(x - 6, hip + 2, 1, 4, C.coatD); P.px(x - 6, hip + 6, C.coat);
  P.rect(x + 5, hip + 2, 1, 4, C.coat); P.px(x + 6, hip + 6, C.coatL);
  P.rect(x, hip + 3, 1, 4, C.coatD); // vent
  // shoulders and upper back
  P.rect(x - 5, top, 11, 8, C.coat);
  P.rect(x - 5, top, 1, 8, C.coatD);
  P.rect(x + 5, top + 1, 1, 6, C.coatL);
  // belt with the buckle at the back
  P.rect(x - 5, hip - 1, 11, 2, C.belt);
  P.rect(x - 1, hip - 1, 3, 2, C.brass);
  P.px(x, hip - 1, C.brassL);
  // fuel-tank harness straps crossing the back
  P.line(x - 4, top, x - 3, hip - 2, C.belt);
  P.line(x + 4, top, x + 3, hip - 2, C.belt);
  // the brass fuel tank
  P.rect(x - 3, top + 1, 6, 9, C.brass);
  P.rect(x - 3, top + 1, 1, 9, C.brassD);
  P.rect(x + 2, top + 1, 1, 9, C.brassD);
  P.rect(x - 1, top + 2, 2, 7, C.brassL);
  P.rect(x - 3, top + 3, 6, 1, C.brassD);
  P.rect(x - 3, top + 7, 6, 1, C.brassD);
  P.rect(x - 2, top - 1, 4, 2, '#55504a'); // filler cap
  P.rect(x - 2, top - 1, 4, 1, '#8a847c');
  // exhaust nozzle at the base of the tank, glowing hot
  P.rect(x - 2, hip, 4, 2, '#2a2a30');
  P.rect(x - 1, hip + 1, 2, 1, '#ffd870');
  P.glow(x, hip + 2, 4 + Math.round(Math.sin(t * 13)), '#ff9a3a', 0.75);
  // collar
  P.rect(x - 3, top - 1, 6, 2, C.coatL);
  P.rect(x - 3, top, 6, 1, C.coatD);
  // arms; the rifle sits in her right hand on the viewer's right
  P.rect(x - 6, top + 1, 2, 6, C.coatD);
  P.rect(x - 6, top + 7, 2, 2, '#3a2a20');
  P.rect(x + 4, top + 1, 2, 6, C.coat);
  P.line(x + 5, top + 4, x + 6, hip + 2, '#6c4628', 2); // stock
  P.line(x + 5, top + 7, x + 7, hip + 4, '#2a2a32', 2); // body
  P.line(x + 7, hip + 3, x + 8, hip + 9 + sway, '#4a4a56', 1); // barrel
  P.px(x + 6, hip + 5, C.brassL);
  P.rect(x + 4, top + 7, 2, 2, '#3a2a20');
  // back of the head: hair, ears, ponytail hanging over the collar
  const hy = top - 8;
  P.rect(x - 3, hy + 3, 7, 5, C.hair);
  P.rect(x - 3, hy + 5, 1, 3, C.hairD);
  P.rect(x + 2, hy + 4, 1, 4, C.hairD);
  P.px(x - 4, hy + 6, C.skinD); P.px(x + 4, hy + 6, C.skinD);
  P.rect(x + 1, hy + 6, 2, 4, C.hair);
  P.rect(x + 2, hy + 8, 1, 4, C.hair);
  P.px(x + 2 + sway, hy + 12, C.hairD);
  P.rect(x + 1, hy + 5, 2, 1, C.hairD); // tie
  // wide-brim hat
  P.rect(x - 4, hy - 2, 9, 4, C.hat);
  P.rect(x - 3, hy - 3, 7, 1, C.hat);
  P.rect(x - 3, hy - 2, 5, 1, C.hatL);
  P.rect(x - 4, hy, 9, 1, C.band);
  P.px(x, hy - 1, C.brass);
  P.rect(x - 6, hy + 2, 13, 1, C.hatL);
  P.rect(x - 7, hy + 3, 15, 1, C.hat);
  P.px(x - 7, hy + 2, C.hatL); P.px(x + 7, hy + 2, C.hatL);
  P.px(x - 6, hy + 3, C.hatL); P.px(x + 6, hy + 3, C.hatL);
  P.rect(x - 3, hy + 4, 7, 1, C.hairD); // brim shadow
}

// Vessa facing the screen (dodge down): eyes over the teal bandana under the hat brim, open duster
// over the navy vest, bandolier across the chest, rifle low in her right hand (viewer's left).
function drawVessaFront(g, x, y, pose, gear = {}) {
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...VESSA, coat: '#6a7480', coatD: '#454c56', coatL: '#97a2ae' } : VESSA;
  const t = pose.t;
  const L = legsFront(x, y, pose, C);
  const hip = L.hipY, top = hip - 9;
  // duster skirt panels either side, open at the front to show the legs
  P.rect(x - 6, hip - 2, 3, 7, C.coatD);
  P.rect(x + 4, hip - 2, 3, 7, C.coatD);
  P.rect(x + 6, hip, 1, 5, C.coat);
  P.px(x - 6, hip + 5, C.coat); P.px(x + 6, hip + 5, C.coatL);
  // torso: duster open over the vest
  P.rect(x - 4, top, 9, 10, C.coat);
  P.rect(x - 4, top, 1, 10, C.coatD);
  P.rect(x + 4, top + 1, 1, 9, C.coatL);
  P.rect(x - 2, top + 1, 5, 8, C.vest);
  P.rect(x - 2, top + 1, 5, 1, C.vestL);
  P.px(x, top + 3, C.brassL); P.px(x, top + 5, C.brassL); P.px(x, top + 7, C.brass);
  P.line(x - 3, top, x - 2, top + 4, C.coatL); // lapels
  P.line(x + 3, top, x + 2, top + 4, C.coatL);
  // bandolier from her right shoulder down to her left hip
  P.line(x - 3, top, x + 3, hip - 2, C.belt);
  for (let i = 0; i < 3; i++) P.px(x - 2 + i * 2, top + 1 + i * 2, C.brassL);
  // belt and buckle
  P.rect(x - 4, hip - 1, 9, 2, C.belt);
  P.rect(x - 1, hip - 1, 3, 2, C.brass);
  P.px(x, hip - 1, C.brassL);
  // collar
  P.rect(x - 3, top - 1, 7, 2, C.coatL);
  P.rect(x - 2, top, 5, 1, C.coatD);
  // off arm (viewer's right)
  P.rect(x + 4, top + 2, 2, 6, C.coat);
  P.rect(x + 4, top + 8, 2, 2, '#3a2a20');
  // head
  const hy = top - 8;
  P.rect(x - 3, hy + 4, 7, 5, C.skin);
  P.rect(x - 3, hy + 4, 1, 3, C.hair); P.rect(x + 3, hy + 4, 1, 3, C.hair);
  P.px(x - 4, hy + 6, C.skinD); P.px(x + 4, hy + 6, C.skinD);
  P.rect(x - 2, hy + 5, 1, 2, C.eye); P.rect(x + 2, hy + 5, 1, 2, C.eye);
  P.px(x - 2, hy + 5, '#f4ead8'); P.px(x + 2, hy + 5, '#f4ead8');
  P.px(x - 1, hy + 4, C.skinD); P.px(x + 1, hy + 4, C.skinD);
  // bandana over nose and mouth, knotted at her right cheek
  P.rect(x - 3, hy + 7, 7, 3, C.mask);
  P.rect(x - 3, hy + 9, 7, 1, C.maskD);
  P.px(x - 1, hy + 8, C.maskD); P.px(x + 1, hy + 8, C.maskD);
  P.px(x - 4, hy + 8, C.maskD); P.px(x - 5, hy + 9, C.mask);
  // wide-brim hat: crown, band, brim, shadow across the brow
  P.rect(x - 4, hy - 2, 9, 4, C.hat);
  P.rect(x - 3, hy - 3, 7, 1, C.hat);
  P.rect(x - 3, hy - 2, 5, 1, C.hatL);
  P.rect(x - 4, hy, 9, 1, C.band);
  P.px(x, hy - 1, C.brass);
  P.rect(x - 6, hy + 2, 13, 1, C.hatL);
  P.rect(x - 7, hy + 3, 15, 1, C.hat);
  P.px(x - 7, hy + 2, C.hatL); P.px(x + 7, hy + 2, C.hatL);
  P.px(x - 6, hy + 3, C.hatL); P.px(x + 6, hy + 3, C.hatL);
  P.rect(x - 3, hy + 4, 7, 1, C.skinD); // brim shadow on the brow
  // rifle held low in her right hand (viewer's left), muzzle down
  const b = Math.round(Math.sin(t * 5) * 0.6);
  P.line(x - 4, top + 3, x - 5, top + 8, '#6c4628', 2); // stock
  P.line(x - 5, top + 8, x - 7, hip, '#2a2a32', 2); // body
  P.line(x - 7, hip - 1, x - 8, hip + 5 - b, '#4a4a56', 1); // barrel
  P.px(x - 6, hip - 2, C.brassL);
  P.rect(x - 5, top + 8, 2, 2, '#3a2a20'); // hand
}

// ---------- Wren ------------------------------------------------------------------------
const WREN = {
  cloak: '#3f4f86', cloakD: '#28325e', cloakL: '#6178b8', trim: '#e0bf62', trimD: '#9a7a32',
  void: '#110d1c', eye: '#aef6ff', boot: '#3a2c24', wood: '#7a5434', woodD: '#4e3420',
  crystal: '#8fe8ff', crystalL: '#e8ffff', crystalD: '#3a8ab8',
};

function drawWren(g, x, y, pose, gear = {}) {
  P.use(g);
  const C = gear.armor?.tier >= 2 ? { ...WREN, cloak: '#5a3f80', cloakD: '#3a2858', cloakL: '#8a68b8' } : WREN;
  const t = pose.t;
  const walking = pose.walk >= 0;
  const casting = pose.cast > 0 || pose.swing > 0;
  const hover = casting ? Math.round(-2 - Math.sin(t * 10)) : Math.round(Math.sin(t * 1.6) * 0.5);
  const sw = walking ? Math.sin(pose.walk * TAU) : 0;
  const by = y + hover + (walking && Math.abs(sw) < 0.5 ? -1 : 0);
  // feet peeking out
  const s = Math.round(sw * 1.5);
  P.rect(x - 2 - s, y - 2, 3, 2, shade(C.boot, -0.2));
  P.rect(x + 1 + s, y - 2, 3, 2, C.boot);
  // bell-shaped cloak
  const flare = walking ? Math.round(Math.sin(t * 8)) : 0;
  P.rect(x - 5 - flare, by - 4, 11 + flare, 3, C.cloak);
  P.rect(x - 4, by - 8, 9, 4, C.cloak);
  P.rect(x - 3, by - 11, 7, 3, C.cloak);
  P.rect(x - 5 - flare, by - 4, 2, 3, C.cloakD);
  P.rect(x - 4, by - 8, 2, 4, C.cloakD);
  P.rect(x + 3, by - 9, 1, 6, C.cloakL);
  P.rect(x - 5 - flare, by - 2, 11 + flare, 1, C.trim);
  P.px(x - 2, by - 2, C.trimD);
  P.px(x + 2, by - 2, C.trimD);
  // sash and clasp
  P.rect(x - 3, by - 7, 7, 1, C.trimD);
  P.rect(x, by - 8, 2, 2, C.trim);
  // hood with a drooping tip
  const hy = by - 19;
  P.rect(x - 4, hy + 2, 9, 7, C.cloak);
  P.rect(x - 3, hy + 1, 7, 1, C.cloak);
  P.rect(x - 2, hy, 4, 1, C.cloakL);
  P.rect(x - 5, hy + 3, 1, 5, C.cloakD);
  P.rect(x - 4, hy + 2, 1, 6, C.cloakD);
  const tip = Math.round(Math.sin(t * 2.4));
  P.rect(x - 6, hy - 1 + tip, 3, 3, C.cloak);
  P.px(x - 7, hy - 2 + tip, C.cloakD);
  P.px(x - 8, hy - 2 + tip, C.trim);
  P.rect(x - 3, hy + 1, 6, 1, shade(C.cloakL, 0.2));
  // face hollow with glowing eyes
  P.rect(x, hy + 3, 5, 5, C.void);
  P.px(x - 1, hy + 4, C.void);
  const blink = Math.sin(t * 0.9) > 0.985;
  if (!blink) {
    P.rect(x + 1, hy + 5, 1, casting ? 1 : 2, C.eye);
    P.rect(x + 3, hy + 5, 1, casting ? 1 : 2, C.eye);
    P.glow(x + 2.5, hy + 5.5, 4, '#7fe8ff', casting ? 0.8 : 0.4);
  }
  P.rect(x + 4, hy + 3, 1, 5, C.cloakL);
  // staff, taller than its bearer
  const aim = pose.aim ?? 0;
  let topX = x + 6, topY = by - 24, baseX = x + 6, baseY = y - 1;
  if (casting) {
    topX = x + 4 + Math.round(Math.cos(aim) * 9);
    topY = by - 13 + Math.round(Math.sin(aim) * 7) - 6;
    baseX = x + 3 - Math.round(Math.cos(aim) * 3);
    baseY = by - 2;
  }
  P.line(baseX, baseY, topX, topY + 3, C.woodD, 1);
  P.line(baseX + 1, baseY, topX + 1, topY + 3, C.wood, 1);
  P.rect(x + 3, by - 10, 3, 2, C.cloakL); // mitten on the staff
  P.rect(topX - 1, topY + 2, 4, 1, C.trim);
  // crystal (diamond)
  const fl = Math.round(Math.sin(t * 3) * 0.6);
  const cy = topY - 1 + fl;
  P.rect(topX, cy - 3, 2, 7, C.crystal);
  P.rect(topX - 1, cy - 1, 4, 3, C.crystal);
  P.rect(topX, cy - 3, 1, 7, C.crystalL);
  P.px(topX + 1, cy + 3, C.crystalD);
  P.px(topX + 2, cy + 1, C.crystalD);
  P.glow(topX + 1, cy, casting ? 14 : 8, '#8fd3ff', casting ? 0.75 + 0.25 * Math.sin(t * 20) : 0.35);
  if (casting) {
    // arcane ring flaring at the feet and sparks drawn toward the crystal
    const rr = 11 + Math.round(pose.cast * 4);
    P.arc(x, y - 2, rr, rr * 0.42, 0, Math.PI * 2, '#8fd3ff', 1);
    P.arc(x, y - 2, rr - 3, (rr - 3) * 0.42, 0, Math.PI * 2, '#e0f6ff', 1);
    P.glow(x, y - 2, rr + 4, '#6fc8ff', 0.35);
    for (let i = 0; i < 4; i++) {
      const ph = (t * 3 + i / 4) % 1;
      const sx2 = x + Math.round(Math.cos(i * 1.7 + t) * (14 - ph * 10)), sy2 = y - 4 - Math.round(ph * (y - 4 - cy));
      P.lit(topX + 1 + (sx2 - topX - 1) * (1 - ph) * 0.3 + (sx2 - x) * 0.4, cy + (sy2 - cy) * (1 - ph), i & 1 ? '#bff4ff' : '#8fd3ff');
    }
  }
  // drifting motes
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.6 + i / 3) % 1;
    P.lit(topX + Math.round(Math.sin(t * 2 + i * 2) * 4), cy - 3 - Math.round(ph * 8), ph < 0.7 ? '#bff4ff' : '#5aa8d8');
  }
}

const DRAW = [drawKael, drawVessa, drawWren];

// Mirrors for facing left and adds the outline; aim is mirrored with the sprite.
export function drawHero(ctx, hue, x, y, pose, gear = {}, tint = null) {
  const flip = pose.face < 0;
  const p = flip ? { ...pose, face: 1, aim: pose.aim == null ? undefined : Math.PI - pose.aim } : pose;
  outlined(ctx, x, y, flip, (g, bx, by) => DRAW[hue](g, bx, by, p, gear), '#0b0810', tint);
}

export const HERO_DRAW = [0, 1, 2].map((i) => (ctx, x, y, pose, gear, tint) => drawHero(ctx, i, x, y, pose, gear, tint));
