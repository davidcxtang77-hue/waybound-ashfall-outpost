// 16x16 pixel icons for skills, items and UI tools, drawn in code and exposed as data URLs.
import { dataURL } from '../render/sprite.js';
import { Painter } from '../render/pixel.js';

const P = new Painter();
const OUT = '#0b0910';

function outline(g) {
  const d = g.getImageData(0, 0, 16, 16).data;
  const a = (x, y) => (x < 0 || y < 0 || x > 15 || y > 15 ? 0 : d[(y * 16 + x) * 4 + 3]);
  g.fillStyle = OUT;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) g.fillRect(x, y, 1, 1);
}

const DRAW = {
  saber(p) {
    p.line(3, 12, 12, 3, '#7a3a14', 2);
    p.line(4, 11, 12, 3, '#ffa53e', 2);
    p.line(5, 12, 12, 5, '#d8ffe0', 1);
    p.line(6, 11, 12, 6, '#ffffff', 1);
    p.rect(2, 12, 3, 3, '#3a3c44');
    p.rect(2, 12, 3, 1, '#9a9aa4');
    p.rect(4, 11, 1, 1, '#c8ccd4');
    p.px(2, 14, '#1a1c22');
    p.px(12, 2, '#fff2d8');
  },
  cyclone(p) {
    p.ring(8, 8, 6, 6, '#7a3a14');
    p.ring(8, 8, 5, 5, '#ffa53e');
    p.ring(8, 8, 3, 3, '#ffe0a8');
    p.arc(8, 8, 6, 6, -1.1, 0.4, '#fff2d8');
    p.arc(8, 8, 6, 6, 1.9, 3.4, '#fff2d8');
    p.line(8, 2, 13, 7, '#ffffff');
    p.line(2, 8, 7, 13, '#fff2d8');
    p.rect(7, 7, 2, 2, '#9a9aa4');
    p.px(7, 7, '#e8eef6');
  },
  surge(p) {
    p.rect(6, 1, 4, 13, '#3a7ab8');
    p.rect(6, 2, 4, 12, '#7fc8ff');
    p.rect(7, 1, 2, 13, '#ffffff');
    p.rect(5, 4, 1, 6, '#bfe6ff');
    p.rect(10, 4, 1, 6, '#bfe6ff');
    p.ell(8, 14, 6, 1, '#4a9ae0');
    p.ell(8, 14, 4, 1, '#bfe6ff');
    p.px(7, 13, '#ffffff'); p.px(9, 13, '#ffffff');
  },
  blaster(p) {
    p.rect(2, 5, 11, 4, '#24262c');
    p.rect(3, 6, 9, 2, '#3a3c44');
    p.rect(3, 6, 9, 1, '#7a808c');
    p.rect(4, 9, 3, 4, '#5a4632');
    p.rect(4, 9, 1, 4, '#8a6e4c');
    p.rect(12, 6, 2, 2, '#ff9a4a');
    p.px(13, 6, '#fff0b0');
    p.rect(5, 7, 2, 1, '#c8ccd4');
  },
  flame(p) {
    p.ell(9, 9, 5, 4, '#8a2a10');
    p.ell(9, 9, 4, 4, '#e8581e');
    p.ell(9, 10, 3, 3, '#ffb84a');
    p.ell(10, 8, 1, 2, '#fff0b0');
    p.px(8, 4, '#ff7a2a'); p.px(10, 3, '#ffb84a');
    p.rect(1, 8, 3, 4, '#b9bec8');
    p.rect(1, 8, 3, 1, '#e8eef6');
    p.px(4, 10, '#ff9a4a');
  },
  birds(p) {
    for (const [x, y] of [[2, 4], [7, 2], [11, 5], [4, 9], [10, 9]]) {
      p.rect(x, y, 2, 1, '#e8e8f0');
      p.px(x - 1, y + 1, '#ff9a4a');
      p.px(x + 2, y, '#9aa0aa');
    }
    p.rect(1, 13, 14, 2, '#5a606c');
    p.rect(1, 13, 14, 1, '#b9bec8');
  },
  push(p) {
    p.ell(4, 8, 2, 3, '#6f9550');
    p.ell(4, 7, 1, 2, '#8fb56a');
    p.px(5, 7, '#d8ffd0');
    p.arc(7, 8, 3, 4, -0.9, 0.9, '#5aa8e0');
    p.arc(7, 8, 4, 5, -0.9, 0.9, '#8fd3ff');
    p.arc(7, 8, 6, 6, -0.8, 0.8, '#cfeeff');
    p.arc(7, 8, 8, 7, -0.7, 0.7, '#ffffff');
  },
  hold(p) {
    p.ring(8, 8, 6, 6, '#4a9ae0');
    p.ring(8, 8, 5, 5, '#8fd3ff');
    p.arc(8, 8, 5, 5, -2.4, -0.6, '#e8f8ff');
    p.rect(5, 4, 6, 8, '#d8d4c8');
    p.rect(5, 4, 6, 2, '#ecebe6');
    p.rect(6, 6, 1, 2, '#141418'); p.rect(9, 6, 1, 2, '#141418');
    p.rect(5, 11, 6, 1, '#8a8678');
  },
  slam(p) {
    p.rect(3, 2, 10, 7, '#5a4030');
    p.rect(4, 3, 8, 5, '#8a6a4a');
    p.rect(4, 3, 8, 1, '#b08a5a');
    p.line(4, 3, 11, 7, '#6e5236');
    p.line(11, 3, 4, 7, '#6e5236');
    p.ell(8, 13, 6, 2, '#d8481e');
    p.ell(8, 13, 4, 1, '#ffb84a');
    p.px(8, 12, '#fff0b0');
    p.px(3, 10, '#ff9a4a'); p.px(12, 10, '#ff9a4a');
  },
  fullCircle(p) {
    p.ring(8, 8, 6, 6, '#7a3a14'); p.ring(8, 8, 5, 5, '#ffa53e'); p.ring(8, 8, 3, 3, '#ffe0a8');
    p.arc(8, 8, 6, 6, -0.6, 1.2, '#ffffff'); p.rect(7, 7, 2, 2, '#9a9aa4'); p.px(12, 3, '#fff2d8');
  },
  deflection(p) {
    p.rect(4, 2, 8, 10, '#2c3038'); p.rect(5, 3, 6, 8, '#5a8ab0'); p.rect(6, 3, 1, 8, '#8fd3ff');
    p.line(2, 12, 13, 3, '#8fd3ff'); p.px(13, 3, '#ffffff'); p.px(11, 5, '#e8f8ff');
  },
  forcePull(p) {
    p.ell(8, 8, 2, 2, '#d8ffd0'); p.px(7, 7, '#ffffff');
    for (const [x, y] of [[2, 3], [13, 3], [2, 13], [13, 13]]) { p.line(x, y, 8 - Math.sign(x - 8) * 2, 8 - Math.sign(y - 8) * 2, '#5aa8e0'); p.px(x, y, '#cfeeff'); }
  },
  momentum(p) {
    p.line(2, 12, 6, 5, '#d8c8a8', 2); p.line(6, 13, 10, 6, '#a89878'); p.ring(10, 6, 4, 4, '#ffa53e'); p.px(10, 6, '#fff2d8'); p.px(2, 12, '#fff0d0');
  },
  doubleSurge(p) {
    p.rect(3, 2, 3, 12, '#3a7ab8'); p.rect(4, 2, 1, 12, '#ffffff'); p.rect(10, 2, 3, 12, '#3a7ab8'); p.rect(11, 2, 1, 12, '#ffffff'); p.ell(8, 14, 6, 1, '#7fc8ff');
  },
  serenity(p) {
    p.ell(8, 8, 5, 5, '#7a3a14'); p.ell(8, 8, 4, 4, '#ffa53e'); p.ell(8, 8, 2, 2, '#fff2d8'); p.px(4, 3, '#ffffff'); p.px(12, 12, '#ffe0a8');
  },
  piercing(p) {
    p.rect(2, 7, 10, 2, '#3a3c44'); p.px(12, 7, '#ff9a4a'); p.px(13, 8, '#fff0b0'); p.ring(6, 8, 2, 4, '#8fd3ff'); p.ring(10, 8, 2, 4, '#8fd3ff');
  },
  fanHammer(p) {
    for (const [x, y] of [[3, 4], [7, 2], [12, 4]]) { p.line(8, 12, x, y, '#e8e8f0'); p.px(x, y, '#ff9a4a'); }
    p.rect(6, 11, 4, 3, '#3a3c44'); p.rect(6, 11, 4, 1, '#7a808c');
  },
  napalm(p) {
    p.ell(8, 6, 4, 4, '#e8581e'); p.ell(8, 7, 2, 2, '#ffb84a'); p.ell(8, 13, 6, 2, '#d8481e'); p.ell(8, 13, 4, 1, '#ff9a3a'); p.px(8, 1, '#ff7a2a');
  },
  jetDive(p) {
    p.rect(5, 1, 6, 7, '#9aa0aa'); p.rect(5, 1, 6, 1, '#c8ccd4'); p.ell(6, 10, 1, 2, '#ffb050'); p.ell(10, 10, 1, 2, '#ffb050');
    p.ell(8, 14, 5, 2, '#ff7a2a'); p.ell(8, 14, 3, 1, '#ffd870');
  },
  swarm(p) {
    for (const [x, y] of [[2, 3], [7, 2], [12, 3], [4, 7], [10, 7], [8, 11]]) { p.rect(x, y, 2, 1, '#e8e8f0'); p.px(x - 1, y + 1, '#ff9a4a'); }
  },
  smokescreen(p) {
    p.ell(6, 9, 4, 4, '#8a847c'); p.ell(10, 8, 4, 4, '#a8a29a'); p.ell(8, 6, 3, 3, '#c8c2ba'); p.ell(5, 7, 2, 2, '#b4aea6');
    p.ell(6, 9, 2, 2, '#6a6258'); p.px(9, 5, '#e8e2da'); p.ell(11, 13, 3, 1, '#ff9a3a'); p.px(11, 13, '#ffd870'); p.px(3, 6, '#d8d2ca'); p.px(13, 5, '#7a746c');
  },
  chainPush(p) {
    p.ell(3, 8, 2, 3, '#6f9550'); p.arc(5, 8, 2, 3, -0.9, 0.9, '#8fd3ff'); p.arc(9, 8, 2, 3, -0.9, 0.9, '#8fd3ff'); p.arc(13, 8, 2, 3, -0.9, 0.9, '#cfeeff'); p.arc(7, 8, 4, 5, -0.8, 0.8, '#5aa8e0');
  },
  tempest(p) {
    p.ring(8, 8, 6, 6, '#4a9ae0'); p.ring(8, 8, 4, 4, '#8fd3ff'); p.line(8, 2, 6, 8, '#ffffff', 2); p.line(6, 8, 10, 8, '#ffffff', 2); p.line(10, 8, 8, 14, '#ffffff', 2);
  },
  crush(p) {
    p.ring(8, 8, 6, 6, '#4a9ae0'); p.ring(8, 8, 5, 5, '#8fd3ff'); p.rect(3, 3, 3, 3, '#d8d4c8'); p.rect(10, 3, 3, 3, '#d8d4c8'); p.rect(3, 10, 3, 3, '#d8d4c8'); p.rect(10, 10, 3, 3, '#d8d4c8'); p.px(8, 8, '#ffffff');
  },
  stillness(p) {
    p.ring(8, 8, 6, 6, '#bfe6ff'); p.ring(8, 8, 3, 3, '#8fd3ff');
    for (const [x1, y1, x2, y2] of [[8, 1, 8, 15], [1, 8, 15, 8], [3, 3, 13, 13], [13, 3, 3, 13]]) p.line(x1, y1, x2, y2, '#e8f8ff');
  },
  rockfall(p) {
    for (const [x, y, r] of [[5, 3, 2], [11, 5, 2], [8, 10, 3]]) { p.ell(x, y, r, r, '#6a665e'); p.ell(x - 1, y - 1, r - 1, r - 1, '#9a968e'); }
    p.ell(8, 15, 5, 1, '#ff8a3a');
  },
  wildfire(p) {
    p.ell(8, 12, 6, 3, '#d8481e'); p.ell(8, 12, 4, 2, '#ff9a3a'); p.ell(5, 7, 2, 3, '#ff7a2a'); p.ell(10, 6, 2, 3, '#ffb84a'); p.px(8, 4, '#ffe27a'); p.px(7, 8, '#fff0b0');
  },
  detonator(p) {
    p.ell(8, 9, 5, 5, '#5a5e68');
    p.rect(6, 3, 4, 2, '#3a3c44');
    p.px(8, 9, '#ff4a3a');
  },
  shieldT(p) {
    p.rect(4, 2, 8, 12, '#2c3038');
    p.rect(5, 3, 6, 10, '#5a8ab0');
    p.rect(7, 3, 2, 10, '#8fd3ff');
  },
  mark(p) {
    p.ring(8, 8, 6, 6, '#59e07a');
    p.vline(8, 1, 14, '#59e07a');
    p.hline(1, 14, 8, '#59e07a');
  },
  drone(p) {
    p.ell(8, 8, 4, 3, '#9aa0aa');
    p.rect(1, 6, 4, 1, '#6a6e78');
    p.rect(11, 6, 4, 1, '#6a6e78');
    p.px(8, 8, '#ff4a3a');
  },
  cryo(p) {
    p.ell(8, 9, 5, 5, '#8fe0ff');
    p.vline(8, 3, 14, '#ffffff');
    p.hline(3, 13, 9, '#ffffff');
  },
  dodge(p) {
    p.line(2, 12, 7, 4, '#d8c8a8', 2);
    p.line(6, 13, 11, 5, '#a89878', 1);
    p.line(10, 13, 14, 6, '#786848', 1);
  },
  jetpack(p) {
    p.rect(5, 2, 6, 9, '#9aa0aa');
    p.rect(5, 2, 6, 1, '#c8ccd4');
    p.ell(6, 13, 1, 2, '#ffb050');
    p.ell(10, 13, 1, 2, '#ffb050');
  },
  bacta(p) {
    p.rect(5, 2, 6, 2, '#c8ccd4');
    p.rect(4, 4, 8, 10, '#2a3a44');
    p.rect(5, 6, 6, 7, '#4fe0c0');
    p.rect(6, 7, 1, 4, '#c8fff0');
  },
  bactaEmpty(p) {
    p.rect(5, 2, 6, 2, '#6a6e78');
    p.rect(4, 4, 8, 10, '#1a2228');
    p.rect(5, 12, 6, 1, '#2a6a5a');
  },
  journal(p) {
    p.rect(3, 2, 10, 12, '#5a3a2a');
    p.rect(4, 3, 8, 10, '#d8c8a0');
    for (let y = 5; y < 12; y += 2) p.hline(5, 10, y, '#8a7a5a');
  },
  character(p) {
    p.ell(8, 5, 3, 3, '#d8c8a8');
    p.rect(4, 9, 8, 5, '#d8c8a8');
    p.rect(5, 10, 6, 4, '#a8987a');
  },
  skills(p) {
    p.ring(8, 8, 6, 6, '#e9bd70');
    p.rect(7, 3, 2, 10, '#e9bd70');
    p.rect(3, 7, 10, 2, '#e9bd70');
    p.rect(6, 6, 4, 4, '#ffe8bc');
  },
  bag(p) {
    p.rect(3, 5, 10, 9, '#8a6038');
    p.rect(3, 5, 10, 2, '#a87848');
    p.rect(6, 2, 4, 3, '#5a3a22');
    p.rect(7, 8, 2, 2, '#e9bd70');
  },
  menu(p) {
    for (const y of [4, 8, 12]) p.rect(3, y - 1, 10, 2, '#e9dcc8');
  },
  map(p) {
    p.rect(2, 3, 12, 10, '#c8b48a');
    p.vline(5, 3, 12, '#8a7a5a');
    p.vline(10, 3, 12, '#8a7a5a');
    p.px(7, 7, '#c0392b', 2);
  },
  sound(p) {
    p.rect(2, 6, 3, 4, '#e9dcc8');
    p.line(5, 6, 8, 3, '#e9dcc8');
    p.line(5, 9, 8, 12, '#e9dcc8');
    p.vline(8, 3, 12, '#e9dcc8');
    p.arc(9, 8, 3, 3, -0.9, 0.9, '#e9dcc8');
    p.arc(9, 8, 5, 5, -0.9, 0.9, '#a89878');
  },
  mute(p) {
    DRAW.sound(p);
    p.line(2, 2, 13, 13, '#ff6a5a');
  },
  lock(p) {
    p.rect(3, 7, 10, 8, '#c8a050');
    p.ring(8, 6, 3, 4, '#c8a050');
    p.rect(7, 10, 2, 3, '#3a2a18');
  },
  credits(p) {
    p.ell(8, 9, 5, 4, '#c89a3a');
    p.ell(8, 8, 5, 4, '#ffd76a');
    p.rect(6, 7, 4, 1, '#a8782a');
  },
  shard(p) {
    p.ell(8, 8, 3, 6, '#b9bec8');
    p.vline(7, 3, 12, '#e8eef6');
  },
  die(p) {
    p.rect(3, 3, 10, 10, '#e8dcc0');
    p.rect(3, 12, 10, 1, '#a89878');
    for (const [x, y] of [[5, 5], [10, 5], [7, 8], [5, 10], [10, 10]]) p.rect(x, y, 2, 1, '#3a2418');
  },
  weapon(p, v) {
    if (v === 'din') return DRAW.blaster(p);
    if (v === 'grogu') return DRAW.orb(p);
    DRAW.saber(p);
  },
  orb(p) {
    p.ell(8, 8, 5, 5, '#c8ccd4');
    p.ell(7, 7, 2, 2, '#ffffff');
  },
  armor(p) {
    p.rect(3, 3, 10, 11, '#b9bec8');
    p.rect(3, 3, 10, 2, '#e8eef6');
    p.rect(7, 5, 2, 9, '#8a94a4');
  },
  helm(p) {
    p.rect(3, 2, 10, 12, '#b9bec8');
    p.rect(3, 2, 10, 2, '#e8eef6');
    p.rect(4, 6, 8, 2, '#0d0f16');
    p.rect(7, 6, 2, 6, '#0d0f16');
  },
  ring(p) {
    p.ring(8, 9, 4, 4, '#e9bd70');
    p.ring(8, 9, 3, 3, '#a8842a');
    p.ell(8, 4, 2, 2, '#8fd3ff');
  },
  companion(p) {
    p.ell(8, 9, 5, 5, '#c9b48a');
    p.px(6, 8, '#141418');
    p.px(10, 8, '#141418');
    p.line(3, 3, 5, 6, '#c9b48a');
    p.line(13, 3, 11, 6, '#c9b48a');
  },
  might(p) {
    DRAW.saber(p);
  },
  vitality(p) {
    p.rect(6, 2, 4, 12, '#d2475a');
    p.rect(2, 6, 12, 4, '#d2475a');
    p.rect(7, 3, 2, 10, '#ff8a9a');
  },
  focus(p) {
    p.ell(8, 8, 4, 6, '#8fd3ff');
    p.vline(7, 3, 12, '#cfeeff');
  },
  close(p) {
    p.line(3, 3, 12, 12, '#e9dcc8', 2);
    p.line(12, 3, 3, 12, '#e9dcc8', 2);
  },
};

export function icon(name, variant = '') {
  const f = DRAW[name] || DRAW.orb;
  return dataURL('icon:' + name + ':' + variant, 16, 16, (g) => {
    P.use(g);
    f(P, variant);
    outline(g);
  });
}
