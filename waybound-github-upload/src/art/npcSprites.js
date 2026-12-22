// Ruun's Rest townsfolk, ~28px tall, authored facing right, each with a readable silhouette and
// a small idle animation. drawTownsfolk mirrors and outlines them.
import { paint as P, shade } from '../render/pixel.js';
import { outlined } from '../render/outline.js';
import { gait } from './heroSprites.js';

const EYE = '#1a1214';

// Legs + torso block; returns anchors. c: { leg, boot, shirt, w }
function person(x, y, pose, c) {
  const { bob } = gait(pose);
  const w = c.w || 9, half = w >> 1;
  const hip = y - 8 + bob, top = hip - (c.torsoH || 9);
  for (const [lx, col] of [[x - 3, shade(c.leg, -0.25)], [x, c.leg]]) {
    P.rect(lx, hip, 3, y - 3 - hip, col);
    P.rect(lx, y - 3, 4, 3, c.boot);
    P.rect(lx, y - 3, 4, 1, shade(c.boot, 0.25));
  }
  P.rect(x - half, top, w, hip - top + 1, c.shirt);
  P.rect(x - half, top, 2, hip - top + 1, shade(c.shirt, -0.28));
  P.rect(x + half, top + 1, 1, hip - top - 1, shade(c.shirt, 0.2));
  return { hip, top, half, bob };
}

function face(x, hy, skin) {
  const d = shade(skin, -0.22);
  P.rect(x - 3, hy, 7, 7, skin);
  P.rect(x - 3, hy, 2, 7, d);
  P.px(x - 2, hy + 3, shade(skin, -0.35)); // ear
  P.rect(x + 4, hy + 3, 1, 2, skin); // nose
  P.px(x + 2, hy + 3, EYE);
  P.px(x + 3, hy + 6, d);
}

const BUILDERS = {
  // Smith: bald, big beard, leather apron. He works at a bench: slow raise of the hammer, a
  // snappy blow on the breastplate lying there, sparks on the hit, then a beat of rest.
  armorer(x, y, pose) {
    const t = pose.t, skin = '#d8a07c';
    const a = person(x, y, pose, { leg: '#3a3036', boot: '#241a14', shirt: '#8a4a32', w: 11, torsoH: 9 });
    P.rect(x - a.half - 1, a.top + 1, 2, 7, skin); // back arm, bare
    P.rect(x - 3, a.top + 2, 7, a.hip - a.top + 3, '#4a3022'); // apron
    P.rect(x - 3, a.top + 2, 7, 1, '#6a4a34');
    P.rect(x + 2, a.top + 3, 1, a.hip - a.top, '#3a2418');
    P.rect(x - 5, a.hip - 1, 11, 2, '#2a1a10');
    P.px(x - 3, a.hip, '#c8a050');
    const hy = a.top - 7;
    face(x, hy, skin);
    P.rect(x - 2, hy, 5, 1, shade(skin, 0.2)); // shine on the scalp
    P.rect(x - 3, hy + 1, 7, 1, '#a8322a'); // headband
    P.rect(x - 4, hy + 2, 2, 1, '#a8322a');
    P.rect(x - 1, hy + 4, 6, 4, '#6a3a1e'); // beard
    P.rect(x - 1, hy + 8, 5, 2, '#6a3a1e');
    P.rect(x, hy + 10, 3, 1, '#4a2614');
    P.px(x + 3, hy + 5, '#8a5230');
    P.px(x + 2, hy + 3, EYE);

    // ---- strike cycle: lift 0 = hammer resting on the plate, 1 = raised high ---------------
    const ph = (t * 1.05 + 0.25) % 1;
    let lift;
    if (ph < 0.1) lift = (ph / 0.1) * 0.12; // small rebound
    else if (ph < 0.5) { const k = (ph - 0.1) / 0.4; lift = 0.12 + 0.88 * k * k * (3 - 2 * k); } // raise
    else if (ph < 0.6) lift = 1; // held up
    else if (ph < 0.68) { const k = (ph - 0.6) / 0.08; lift = 1 - k * k; } // the blow
    else lift = 0; // resting on the plate
    const hitT = ph >= 0.68 ? ph - 0.68 : -1; // time since the blow landed
    const jolt = hitT >= 0 && hitT < 0.1 ? 1 : 0; // the plate rocks under the blow

    // ---- workbench ---------------------------------------------------------------------------
    const bx0 = x + 7, bx1 = x + 31, bt = y - 16;
    P.shadow(x + 19, y + 1, 14, 2.5, 0.45);
    P.rect(x + 10, bt + 4, 3, y - bt - 4, '#4a3220'); P.rect(x + 10, bt + 4, 1, y - bt - 4, '#6a4a30');
    P.rect(x + 26, bt + 4, 3, y - bt - 4, '#3e2a1a'); P.rect(x + 26, bt + 4, 1, y - bt - 4, '#5a3e26');
    P.rect(x + 12, y - 6, 15, 2, '#4a3220'); P.rect(x + 12, y - 6, 15, 1, '#6a4a30');
    P.rect(x + 13, y - 4, 4, 4, '#6a4428'); P.rect(x + 13, y - 4, 4, 1, '#3a2a1a'); P.px(x + 13, y - 4, '#4a7a9a'); P.px(x + 14, y - 4, '#6a9aba'); // oil pot on the shelf
    // plank top with an iron-bound front edge
    P.rect(bx0, bt, bx1 - bx0, 4, '#7a5634');
    P.hline(bx0, bx1 - 1, bt, '#b08852');
    P.hline(bx0, bx1 - 1, bt + 1, '#8a6440');
    P.hline(bx0, bx1 - 1, bt + 3, '#33221a');
    P.hline(bx0 + 1, bx1 - 2, bt + 2, '#6a4a2c');
    for (const rx of [bx0 + 2, bx1 - 3]) P.px(rx, bt + 2, '#c8ccd8');

    // ---- the breastplate on the bench --------------------------------------------------------
    const pc = x + 15, py = bt - 9 + jolt;
    const ROWS = [[-3, 3], [-5, 5], [-5, 5], [-5, 5], [-5, 4], [-4, 4], [-4, 3], [-3, 3], [-3, 2]];
    for (let r = 0; r < ROWS.length; r++) {
      const [l, rr] = ROWS[r], yy = py + r;
      for (let dx = l; dx <= rr; dx++) {
        let c = '#7c8698';
        if (dx <= l + 1) c = '#b4c0d2'; // lit left bevel
        else if (dx >= rr - 1) c = '#4e5666'; // shaded right bevel
        else if (dx === 0) c = '#98a4b8'; // central ridge
        if (r === 0) c = dx < 0 ? '#d0d8e6' : '#98a4b8';
        if (r === ROWS.length - 1) c = '#3e4654';
        if (hitT >= 0 && hitT < 0.12 && Math.abs(dx - 1) <= 2 && r <= 3) c = '#fff4d0'; // flash where the hammer lands
        P.px(pc + dx, yy, c);
      }
    }
    P.rect(pc - 1, py, 3, 1, '#3e4654'); // neck opening
    P.px(pc - 4, py + 1, '#e2b354'); P.px(pc + 4, py + 1, '#e2b354'); // brass rivets
    P.px(pc - 3, py + 6, '#e2b354'); P.px(pc + 3, py + 6, '#e2b354');
    P.rect(pc - 1, py + 4, 3, 3, '#c9963e'); P.px(pc, py + 5, '#ffe08a'); // sun crest
    P.rect(pc - 3, py + 8, 7, 1, '#8a6232'); // waist lip
    // a helmet waiting beside it
    P.ell(bx1 - 6, bt - 3, 3, 3, '#6e7888'); P.ell(bx1 - 7, bt - 4, 1.6, 1.6, '#b4c0d2');
    P.rect(bx1 - 9, bt - 2, 7, 1, '#3e4654'); P.px(bx1 - 6, bt - 6, '#c9963e');

    // ---- hammer arm --------------------------------------------------------------------------
    const sx = x + a.half - 1, sy = a.top + 2;
    const hx = x + 9 - 2 * lift, hy2 = a.top - 1 - 6 * lift;
    const Hdx = x + 14 - 4 * lift, Hdy = a.top - 7 - 6 * lift;
    P.line(sx, sy, hx, hy2, skin, 2);
    P.rect(Math.round((sx + hx) / 2) + 1, Math.round((sy + hy2) / 2), 2, 2, '#6a4a34'); // leather bracer
    P.line(hx + 1, hy2, Hdx, Hdy, '#6c4628', 2); // haft
    P.px(hx + 1 + Math.round((Hdx - hx) * 0.3), hy2 + Math.round((Hdy - hy2) * 0.3), '#9a7048');
    P.rect(Hdx - 2, Hdy - 1, 5, 3, '#5a5e6a'); // hammer head
    P.rect(Hdx - 2, Hdy - 1, 5, 1, '#a6acb8');
    P.px(Hdx + 2, Hdy + 1, '#3a3e48');
    P.px(Hdx - 2, Hdy, '#d8dce6');
    P.rect(hx, hy2, 2, 2, skin); // gripping hand

    // ---- sparks where the hammer lands --------------------------------------------------------
    if (hitT >= 0 && hitT < 0.16) {
      const k = hitT / 0.16;
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI * (0.08 + 0.84 * (i / 4));
        const r = 3 + k * 7;
        P.px(Hdx + Math.cos(ang) * r, Hdy + 1 + Math.sin(ang) * r * 0.8, i % 2 ? '#ffd870' : '#ff9a3a');
      }
      P.px(Hdx, Hdy + 1, '#fff6d8');
      P.glow(Hdx, Hdy + 1, 9, '#ffb050', 0.75 * (1 - k));
    }
  },
  // Herbalist medic: long pale coat, green headscarf, satchel, glowing vial.
  medic(x, y, pose) {
    const t = pose.t, skin = '#c8906a';
    const a = person(x, y, pose, { leg: '#4a4a52', boot: '#2a2420', shirt: '#dcd8cc', w: 9, torsoH: 10 });
    P.rect(x - a.half, a.hip, 9, 4, '#dcd8cc'); // coat skirt
    P.rect(x - a.half, a.hip, 2, 4, '#b4b0a4');
    P.rect(x - a.half, a.hip + 3, 9, 1, '#a8a498');
    P.rect(x + 1, a.top + 1, 1, a.hip - a.top + 3, '#b4b0a4'); // coat seam
    P.line(x - 3, a.top, x + 3, a.hip - 1, '#5a7a4a'); // sash
    P.rect(x - a.half - 2, a.hip - 3, 4, 4, '#7a5a3a'); // satchel
    P.rect(x - a.half - 2, a.hip - 3, 4, 1, '#9a7a52');
    P.px(x - a.half - 1, a.hip - 4, '#5a9a4a'), P.px(x - a.half, a.hip - 5, '#7aba5a'); // herbs
    P.rect(x - a.half, a.top + 1, 2, 7, '#b4b0a4');
    const hy = a.top - 7;
    face(x, hy, skin);
    P.rect(x - 4, hy - 1, 8, 3, '#5a8a52'); // headscarf
    P.rect(x - 4, hy + 2, 2, 5, '#5a8a52');
    P.rect(x - 5, hy + 5, 2, 3, '#3e6a3a');
    P.rect(x - 3, hy - 1, 6, 1, '#7aaa6a');
    P.rect(x + 1, hy + 3, 3, 1, '#4a6a8a'); // round spectacles
    P.px(x + 1, hy + 3, '#bfe0ff');
    const lift = Math.round(Math.sin(t * 1.4) * 1);
    const hx = x + a.half + 1, hy2 = a.top + 3 + lift;
    P.line(x + a.half - 1, a.top + 2, hx, hy2, '#dcd8cc', 2);
    P.rect(hx + 1, hy2 - 4, 2, 4, '#9cf28f');
    P.rect(hx + 1, hy2 - 5, 2, 1, '#8a6a4a');
    P.lit(hx + 1, hy2 - 3, '#e8ffd8');
    P.glow(hx + 2, hy2 - 2, 6, '#7ae86a', 0.45 + 0.15 * Math.sin(t * 3));
    P.rect(hx, hy2, 2, 2, skin);
  },
  // Trader: turban with a gem, red vest, enormous pack with a rolled rug and pots.
  trader(x, y, pose) {
    const skin = '#b88464';
    const a = person(x, y, pose, { leg: '#6a4a2c', boot: '#3a2a1c', shirt: '#e0d0aa', w: 9, torsoH: 9 });
    // pack
    const px0 = x - a.half - 6, py0 = a.top - 5;
    P.rect(px0, py0, 6, 15, '#7a5636');
    P.rect(px0, py0, 1, 15, '#5a3e26');
    P.rect(px0 + 1, py0 + 1, 4, 1, '#9a7448');
    P.rect(px0 - 1, py0 + 5, 8, 1, '#3a2a1c');
    P.rect(px0 - 1, py0 + 10, 8, 1, '#3a2a1c');
    P.rect(px0 - 2, py0 - 3, 10, 3, '#a83a2a'); // rolled rug
    P.rect(px0 - 2, py0 - 3, 10, 1, '#d8603a');
    P.px(px0 - 2, py0 - 2, '#e8c070'), P.px(px0 + 7, py0 - 2, '#e8c070');
    P.ell(px0 + 2, py0 + 13, 2, 2, '#b8643a'); // pot
    P.px(px0 + 4, py0 + 7, '#c8ccd8'); // ladle
    P.rect(x - a.half, a.top, 3, a.hip - a.top, '#8a3a2a'); // vest
    P.rect(x + 2, a.top, 3, a.hip - a.top, '#8a3a2a');
    P.rect(x + 2, a.top, 1, a.hip - a.top, '#a8503a');
    P.px(x + 3, a.top + 3, '#e8c070'), P.px(x + 3, a.top + 6, '#e8c070');
    P.rect(x - a.half, a.hip - 1, 9, 2, '#c8a040'); // sash
    P.px(x + 4, a.hip + 1, '#c8a040');
    const hy = a.top - 7;
    face(x, hy, skin);
    P.rect(x, hy + 5, 5, 1, '#3a2418'); // mustache
    P.px(x + 4, hy + 6, '#3a2418');
    P.rect(x - 4, hy - 3, 9, 4, '#e8d8b0'); // turban
    P.rect(x - 3, hy - 4, 6, 1, '#e8d8b0');
    P.rect(x - 4, hy - 1, 9, 1, '#c8b488');
    P.rect(x - 2, hy - 3, 4, 1, '#fff4d8');
    P.rect(x + 1, hy - 2, 2, 2, '#c83a3a');
    P.lit(x + 1, hy - 2, '#ff9a8a');
    const wave = Math.max(0, Math.sin(pose.t * 1.3)) * 0.9;
    const ang = 0.9 - wave * 2;
    const hx = x + a.half - 1 + Math.round(Math.cos(ang) * 5), hy2 = a.top + 3 + Math.round(Math.sin(ang) * 5);
    P.line(x + a.half - 1, a.top + 2, hx, hy2, '#e0d0aa', 2);
    P.rect(hx, hy2, 2, 2, skin);
    P.px(hx + 1, hy2 - 1, '#ffd76a'); // coin
  },
  // Innkeeper: round belly, apron, towel on the shoulder, frothy mug.
  cantina(x, y, pose) {
    const t = pose.t, skin = '#e0a888';
    const a = person(x, y, pose, { leg: '#3a2c2a', boot: '#221a16', shirt: '#7a3a3a', w: 11, torsoH: 9 });
    P.ell(x + 1, a.hip - 3, 6, 4, '#7a3a3a'); // belly
    P.rect(x - 3, a.top + 3, 8, a.hip - a.top + 2, '#e8dcc0'); // apron
    P.ell(x + 1, a.hip - 3, 4, 3, '#e8dcc0');
    P.rect(x - 3, a.top + 3, 1, a.hip - a.top + 2, '#c8bca0');
    P.rect(x - a.half, a.hip - 1, 11, 1, '#b8a888');
    P.rect(x - a.half - 1, a.top - 1, 4, 5, '#d8c8a0'); // towel
    P.px(x - a.half - 1, a.top + 4, '#b8a880');
    P.rect(x - a.half, a.top + 1, 2, 7, '#5a2a2a');
    const hy = a.top - 7;
    face(x, hy, skin);
    P.px(x + 4, hy + 4, '#d07a6a'); // ruddy nose
    P.rect(x - 1, hy + 5, 6, 1, '#8a5a2a'); // mustache
    P.px(x - 1, hy + 6, '#8a5a2a'), P.px(x + 4, hy + 6, '#8a5a2a');
    P.rect(x - 3, hy - 1, 7, 2, '#8a5a2a'); // hair
    P.rect(x - 4, hy, 2, 4, '#8a5a2a');
    const sip = Math.sin(t * 0.8) > 0.92;
    const hx = x + a.half, hy2 = sip ? a.top - 1 : a.top + 4;
    P.line(x + a.half - 1, a.top + 2, hx, hy2, '#7a3a3a', 2);
    P.rect(hx + 1, hy2 - 4, 4, 5, '#c8a050');
    P.rect(hx + 1, hy2 - 4, 4, 1, '#fff8e8');
    P.px(hx + 2, hy2 - 5, '#fff8e8');
    P.rect(hx + 5, hy2 - 3, 1, 3, '#a8803a');
    P.rect(hx + 1, hy2 - 2, 1, 3, '#e8c070');
    P.rect(hx, hy2, 2, 2, skin);
  },
  // Crystal tuner: tall violet robe, silver hair, a crystal turning in the air before them.
  tuner(x, y, pose) {
    const t = pose.t, skin = '#e0b898', robe = '#4a3e6a', robeD = '#2e2648', robeL = '#6e5e9a';
    const { bob } = gait(pose);
    const top = y - 18 + bob;
    P.rect(x - 5, y - 4, 11, 4, robe);
    P.rect(x - 4, top + 6, 9, y - 4 - top - 6, robe);
    P.rect(x - 4, top, 9, 7, robe);
    P.rect(x - 5, y - 4, 2, 4, robeD), P.rect(x - 4, top, 2, y - 4 - top, robeD);
    P.rect(x + 4, top + 1, 1, y - 3 - top, robeL);
    P.rect(x - 5, y - 1, 11, 1, '#c8a84a');
    P.rect(x, top + 2, 1, y - 3 - top, '#c8a84a');
    P.rect(x - 4, top + 8, 9, 1, '#c8a84a');
    const hy = top - 7;
    face(x, hy, skin);
    P.rect(x - 4, hy - 1, 8, 3, '#e0e0ea'); // silver hair under the hood
    P.rect(x - 4, hy + 2, 2, 6, '#e0e0ea');
    P.rect(x - 5, hy - 2, 9, 2, '#3a3058'); // hood rim
    P.rect(x - 6, hy, 2, 8, '#3a3058');
    P.rect(x - 3, hy - 3, 6, 1, '#3a3058');
    P.px(x + 2, hy + 3, '#8a6ad8');
    // hands raised toward the crystal
    P.line(x + 3, top + 3, x + 7, top + 1, robe, 2);
    P.rect(x + 7, top + 1, 2, 2, skin);
    const fy = top - 5 + Math.round(Math.sin(t * 2) * 1.5), fx = x + 9;
    const spin = Math.sin(t * 3);
    const w = Math.max(1, Math.round(Math.abs(spin) * 2));
    P.rect(fx - w + 1, fy - 3, w * 2, 7, '#c9a6ff');
    P.rect(fx, fy - 4, 1, 9, '#c9a6ff');
    P.rect(fx, fy - 3, 1, 7, '#f4e8ff');
    P.glow(fx, fy, 9, '#a87aff', 0.5 + 0.15 * Math.sin(t * 4));
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.7 + i / 2) % 1;
      P.lit(fx + Math.round(Math.cos(t * 2 + i * 3) * 5), fy - Math.round(ph * 6), '#e8d8ff');
    }
  },
  // Archivist: old scholar, white beard to the belt, dusk robe, an open book whose page flips.
  archivist(x, y, pose) {
    const t = pose.t, skin = '#d8b090', robe = '#4e4c58', robeD = '#34323c';
    const { bob } = gait(pose);
    const top = y - 17 + bob;
    P.rect(x - 5, y - 3, 11, 3, robe);
    P.rect(x - 4, top, 9, y - 3 - top, robe);
    P.rect(x - 5, y - 3, 2, 3, robeD), P.rect(x - 4, top, 2, y - 3 - top, robeD);
    P.rect(x - 5, y - 1, 11, 1, '#b8943c');
    P.rect(x + 4, top + 1, 1, y - 2 - top, '#6a6876');
    P.rect(x - 3, top + 3, 1, 1, '#b8943c');
    const hy = top - 7;
    face(x, hy, skin);
    P.rect(x - 3, hy - 1, 7, 2, '#f0f0f0'); // hair
    P.rect(x - 4, hy, 2, 6, '#f0f0f0');
    P.rect(x - 1, hy + 5, 6, 3, '#f4f4f4'); // beard
    P.rect(x, hy + 8, 4, 4, '#f4f4f4');
    P.rect(x + 1, hy + 12, 2, 2, '#e0e0e0');
    P.px(x + 3, hy + 9, '#c8c8d0');
    P.rect(x + 1, hy + 3, 3, 1, '#c8a040'); // spectacles
    P.lit(x + 3, hy + 3, '#fff8d0');
    // open book held at chest height
    const bx = x + 4, by = top + 5;
    P.line(x + 2, top + 3, bx, by + 1, robe, 2);
    P.rect(bx - 1, by - 1, 8, 5, '#5a2a22');
    P.rect(bx, by - 1, 3, 4, '#f0e6cc'), P.rect(bx + 4, by - 1, 3, 4, '#e0d4b4');
    P.px(bx + 1, by, '#8a7a5a'), P.px(bx + 5, by + 1, '#8a7a5a');
    if (Math.sin(t * 0.9) > 0.85) P.rect(bx + 3, by - 3, 1, 4, '#fff8e0');
    P.rect(bx - 1, by + 3, 2, 2, skin);
  },
};

export function drawTownsfolk(ctx, x, y, pose, look) {
  const draw = BUILDERS[look] || BUILDERS.trader;
  outlined(ctx, x, y, pose.face < 0, (g, bx, by) => {
    P.use(g);
    draw(bx, by, { ...pose, face: 1 });
  });
}
