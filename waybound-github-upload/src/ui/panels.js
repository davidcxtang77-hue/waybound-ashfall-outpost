// All modal panels ("books"). Each builder fills an <article> wrapped in a backdrop.
import { el, button, esc, fmt } from './dom.js';
import { icon } from '../art/icons.js';
import { HEROES, SKILL_LEVELS, SKILL_MAX_RANK, ATTRIBUTES } from '../data/heroes.js';
import { ENEMIES, BESTIARY_ORDER, DIFFICULTIES } from '../data/enemies.js';
import { REGIONS, TACTICS, regionFor } from '../data/regions.js';
import { SLOTS, SLOT_NAMES, TIERS, TIER_COLORS, STATS, BAG_SIZE, rating, statText, temper, temperCost, salvageValue, sellValue, makeItem, MODS, REAGENTS, RECIPES } from '../data/items.js';
import { statPoints, skillPoints, derive, xpToNext, logEvent } from '../sim/hero.js';
import { ACTIONS, keyLabel, rebind, setAzerty } from '../core/keybinds.js';
import { MAIN, relays, BOUNTIES } from '../data/quests.js';
import { COMPANIONS } from '../data/companions.js';
import { NPC_LINES } from '../data/town.js';
import { exportHero } from '../core/save.js';
import { drawPortrait } from '../art/portraits.js';
import { drawTrooper } from '../art/figures.js';
import { Fishing } from './fishing.js';
import { Cantina } from './cantina.js';
import { Assay } from './assay.js';

const PAUSING = new Set(['menu', 'settings', 'controls', 'map', 'gate', 'beacon']);

export class Panels {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this.bagSort = 'newest';
    this.bagSearch = '';
    this.selected = null;
    this.skillSel = 0;
    this.journalTab = 'quests';
    this.settingsTab = 'adventure';
    this.brew = [];
  }

  get h() {
    return this.game.hero;
  }

  pauses(name) {
    return PAUSING.has(name);
  }

  closing(name, refreshing = false) {
    this.mini?.stop();
    this.mini = null;
    if (name === 'inventory' && !refreshing) for (const it of this.h.items) delete it.fresh;
    if (name === 'controls') this.game.input.capture = null;
  }

  tick(name, dt) {
    this.mini?.tick(dt);
    if (name === 'yard') {
      const o = this.root?.querySelector('.dps');
      if (o) o.textContent = `${this.game.yard.dps} damage/s · best ${this.game.yard.best}`;
    }
    const c = this.root?.querySelector('canvas.heroPortrait');
    if (c) drawPortrait(c, this.h.hue, this.game.world.time, this.h.gear);
    const cr = this.root?.querySelector('canvas.crestFace');
    if (cr) drawPortrait(cr, this.h.hue, this.game.world.time, this.h.gear);
  }

  handleKey(name, a) {
    if (!name) return false;
    if (a === 'e' && this.mini?.action) {
      this.mini.action();
      return true;
    }
    return false;
  }

  build(name) {
    const fn = this['b_' + name];
    if (!fn) return null;
    const wrap = el('div', 'backdrop ' + name);
    wrap.addEventListener('pointerdown', (e) => e.target === wrap && this.ui.close());
    const art = el('article', name);
    art.setAttribute('role', 'dialog');
    art.tabIndex = -1;
    this.root = art;
    fn.call(this, art);
    wrap.append(art);
    return wrap;
  }

  header(art, title, sub) {
    const h = el('header', '', `<h2>${esc(title)}</h2>`);
    h.append(button('closeBook', `<img class="icon" src="${icon('close')}" alt="">`, () => this.ui.close(), { 'aria-label': 'Close' }));
    art.append(h);
    if (sub) art.append(el('p', 'lead', esc(sub)));
  }

  ribbonHeader(art, title) {
    const head = el('header', 'ribbonHead');
    head.append(el('div', 'ribbon', `<h2>${esc(title)}</h2>`));
    head.append(button('closeBook', `<img class="icon" src="${icon('close')}" alt="">`, () => this.ui.close(), { 'aria-label': 'Close' }));
    art.append(head);
  }

  feedback(text) {
    let f = this.root.querySelector('.feedback');
    if (!f) this.root.append((f = el('p', 'feedback')));
    f.textContent = text;
  }

  refresh() {
    this.ui.refreshPanel();
  }

  // ---- menu / settings / controls ---------------------------------------------------------
  b_menu(art) {
    this.header(art, 'Menu');
    const g = this.game;
    art.append(
      button('', 'Resume', () => this.ui.close()),
      button('', 'Settings', () => this.ui.open('settings')),
      button('', 'Controls', () => this.ui.open('controls')),
      button('', 'Export character', () => exportHero(this.h)),
      button('', 'Save and return to character select', () => g.exitToLobby()),
      el('p', 'lobbyNote', 'Progress is saved on this device'),
    );
  }

  b_settings(art) {
    this.header(art, 'Settings');
    const g = this.game, s = g.settings;
    const tabs = el('div', 'optionTabs');
    for (const [id, label] of [['adventure', 'Adventure'], ['display', 'Display'], ['audio', 'Audio']])
      tabs.append(button(this.settingsTab === id ? 'chosen' : '', label, () => ((this.settingsTab = id), this.refresh()), { 'aria-pressed': String(this.settingsTab === id) }));
    art.append(tabs);
    const page = el('div', 'optionPages');
    const bar = (label, opts, get, set) => {
      const row = el('div', 'optionBar', `<span>${label}</span>`);
      opts.forEach((o, i) => row.append(button(get() === i ? 'chosen' : '', o, () => (set(i), g.saveSettings(), this.refresh()), { 'aria-pressed': String(get() === i) })));
      page.append(row);
    };
    const latch = (label, key) => bar(label, ['Off', 'On'], () => (s[key] ? 1 : 0), (i) => (s[key] = !!i));
    if (this.settingsTab === 'adventure') {
      latch('Auto tonic', 'autoPotion');
      bar('Drink at', ['20%', '30%', '50%'], () => [0.2, 0.3, 0.5].indexOf(s.autoPotionAt), (i) => (s.autoPotionAt = [0.2, 0.3, 0.5][i]));
      latch('Auto pickup gear', 'autoPickup');
      latch('Auto equip upgrades', 'autoEquip');
      latch('Auto salvage commons', 'autoSalvage');
      latch('Camera shake', 'shake');
      latch('Low-life heartbeat', 'heartbeat');
    } else if (this.settingsTab === 'display') {
      bar('Camera', ['Wide', 'Normal', 'Close'], () => s.zoom, (i) => ((s.zoom = i), g.resize()));
      bar('Font', ['Retro', 'Smooth'], () => (s.smoothFont ? 1 : 0), (i) => ((s.smoothFont = !!i), this.ui.layout()));
      bar('UI size', ['Compact', 'Auto', 'Large'], () => s.uiSize, (i) => ((s.uiSize = i), this.ui.layout()));
      bar('Town weather', ['Cycle', 'Noon', 'Night', 'Rain'], () => ['cycle', 'noon', 'night', 'rain'].indexOf(s.weather), (i) => (s.weather = ['cycle', 'noon', 'night', 'rain'][i]));
    } else {
      const mix = el('div', 'soundChamber');
      for (const [k, label, sub, sample] of [['master', 'Master', '', 'click'], ['music', 'Music', 'Cantina strings', 'level'], ['effects', 'Combat', 'Blaster and saber', 'blaster'], ['ambient', 'Ambience', 'Desert wind', 'jet'], ['ui', 'Interface', 'Holo panels', 'coin']]) {
        const row = el('label', 'mixStrip', `<span>${label}<small>${sub}</small></span>`);
        const r = el('input');
        Object.assign(r, { type: 'range', min: 0, max: 100, value: Math.round(s.volume[k] * 100) });
        const out = el('output', 'mixPercent', r.value + '%');
        r.addEventListener('input', () => {
          s.volume[k] = r.value / 100;
          out.textContent = r.value + '%';
          g.audio.apply();
        });
        r.addEventListener('change', () => (g.saveSettings(), g.audio.play(sample)));
        row.append(r, out);
        mix.append(row);
      }
      page.append(mix);
      latch('Mute all', 'muted');
    }
    art.append(page, button('back', 'Back', () => this.ui.open('menu')));
  }

  b_controls(art) {
    this.header(art, 'Controls', 'Click a binding, then press a key. Esc cancels.');
    const g = this.game, s = g.settings;
    const grid = el('div', 'bindings');
    for (const [a, label] of ACTIONS) {
      const b = button('binding', `<kbd>${keyLabel(s.keys, a)}</kbd><span>${esc(label)}</span>`, () => {
        b.querySelector('kbd').textContent = '…';
        g.input.capture = (k) => {
          if (k !== 'escape') {
            rebind(s, a, k);
            g.saveSettings();
            this.ui.refreshStatic();
          }
          this.refresh();
        };
      });
      grid.append(b);
    }
    art.append(grid);
    const row = el('div', 'bookActions');
    row.append(
      button('', 'Reset to WASD', () => (setAzerty(s, false), g.saveSettings(), this.ui.refreshStatic(), this.refresh())),
      button('', 'Use ZQSD', () => (setAzerty(s, true), g.saveSettings(), this.ui.refreshStatic(), this.refresh())),
    );
    art.append(row, el('p', 'legend', 'Mouse: click to walk, click a trooper to attack. Tab cycles targets. Gamepad: stick moves, A attack, X/Y skills, B dodge.'));
  }

  // ---- gate / beacon --------------------------------------------------------------------------
  b_gate(art, title = 'The Cinder Gate') {
    const h = this.h;
    this.header(art, title, 'Descend into the garrison vaults beneath the outpost.');
    this.gateDepth = Math.max(1, Math.min(this.gateDepth ?? h.depth, h.depthMax));
    const d = this.gateDepth;
    const reg = regionFor(d);
    const seals = el('div', 'regionChoices');
    REGIONS.forEach((r, i) => {
      const b = button('regionSeal' + (reg.id === i ? ' chosen' : '') + (h.relays[i] ? ' cleared' : ''), `<i style="background:${r.accent}"></i><span>${esc(r.title)}</span>`, () => ((this.gateDepth = i + 1), this.refresh()));
      b.disabled = h.depthMax <= i;
      seals.append(b);
    });
    art.append(seals, el('p', 'lead', `${esc(reg.title)} · Depth ${d}`), el('p', 'legend', `Commander: ${esc(reg.boss)} · ${reg.minions.map((m) => ENEMIES[m].name).join(', ')}`));
    const step = el('div', 'pageNav');
    const earlier = button('', 'Earlier', () => ((this.gateDepth = d - 1), this.refresh()));
    const deeper = button('', 'Deeper', () => ((this.gateDepth = d + 1), this.refresh()));
    earlier.disabled = d <= 1;
    deeper.disabled = d >= h.depthMax;
    step.append(earlier, el('span', 'counter', `Depth ${d} of ${h.depthMax}`), deeper);
    const diff = el('div', 'optionBar', '<span>Difficulty</span>');
    DIFFICULTIES.forEach((df, i) => {
      const b = button(h.difficulty === i ? 'chosen' : '', df.name, () => ((h.difficulty = i), this.refresh()), { 'aria-pressed': String(h.difficulty === i), title: df.summary });
      b.disabled = i > h.diffMax;
      diff.append(b);
    });
    art.append(step, diff, el('p', 'legend', DIFFICULTIES[h.difficulty].summary));
    art.append(button('lobbyPrimary', `Enter depth ${d}`, () => this.game.enterDungeon(d)), el('p', 'lobbyNote', 'You keep your gear and credits if you fall.'));
  }

  b_beacon(art) {
    this.b_gate(art, 'Nav Beacon');
  }

  // ---- inventory ------------------------------------------------------------------------------
  b_inventory(art) {
    const g = this.game, h = this.h, def = HEROES[h.hue];
    this.ribbonHeader(art, 'Inventory');
    const cols = el('div', 'vaultColumns');
    const worn = el('div', 'equipmentSide');
    const fig = el('canvas', 'heroPortrait');
    fig.width = fig.height = 90;
    const grid = el('div', 'wornGrid');
    for (const slot of SLOTS) {
      const it = h.gear[slot];
      const b = this.tile(it, slot, () => ((this.selected = it ? { where: 'gear', slot } : null), this.refresh()));
      b.classList.add('equippedSlot');
      if (this.selected?.where === 'gear' && this.selected.slot === slot) b.setAttribute('aria-pressed', 'true');
      grid.append(b);
    }
    worn.append(fig, grid, el('p', 'pouch', `<img class="icon" src="${icon('credits')}" alt="">${fmt(h.gold)} <img class="icon" src="${icon('shard')}" alt="">${h.shards} <img class="icon" src="${icon('bacta')}" alt="">${h.potions}/${h.potionMax}`));
    const lines = el('div', 'statGrid');
    const st = g.stats;
    for (const [k, v] of [['Damage', st.power], ['Defense', st.armor], ['Life', st.vitality], [def.resource, st.focus], ['Critical', st.critical + '%'], ['Speed', '+' + st.speed + '%'], ['Life on kill', st.drain], ['Gold found', '+' + st.fortune + '%']])
      lines.append(el('span', 'statLine', `<small>${k}</small><b>${v}</b>`));
    worn.append(lines);
    const bag = el('div', 'satchelSide');
    const tools = el('div', 'packTools');
    const search = el('input', 'search');
    search.placeholder = 'Search bag';
    search.value = this.bagSearch;
    const bagGrid = el('div', 'packGridShell');
    search.addEventListener('input', () => ((this.bagSearch = search.value), this.renderBag(bagGrid)));
    tools.append(search, button('', 'Sort: ' + this.bagSort, () => ((this.bagSort = { newest: 'rating', rating: 'slot', slot: 'newest' }[this.bagSort]), this.refresh())));
    this.renderBag(bagGrid);
    const acts = el('div', 'vaultActions');
    acts.append(
      button('', 'Equip best', () => {
        let n = 0;
        for (const slot of SLOTS) {
          const best = h.items.filter((i) => i.slot === slot).sort((a, b) => rating(b) - rating(a))[0];
          if (best && rating(best) > rating(h.gear[slot])) this.equip(best), n++;
        }
        this.selected = null;
        this.refresh();
        if (!n) this.feedback('Best gear already equipped');
      }),
      button('', 'Sell extras', () => {
        let total = 0, n = 0;
        h.items = h.items.filter((i) => {
          if (i.locked || rating(i) >= rating(h.gear[i.slot])) return true;
          total += sellValue(i);
          n++;
          return false;
        });
        h.gold += total;
        g.audio.play('coin');
        this.selected = null;
        this.refresh();
        this.feedback(n ? `Sold ${n} extras for ${total} credits` : 'No extras to sell');
      }),
    );
    bag.append(tools, bagGrid, el('p', 'packCount', `${h.items.length}/${BAG_SIZE}`), acts);
    cols.append(worn, bag);
    art.append(cols, this.inspector());
  }

  renderBag(host) {
    const h = this.h;
    host.replaceChildren();
    const grid = el('div', 'equipmentGrid');
    let items = h.items.slice();
    const q = this.bagSearch.trim().toLowerCase();
    if (q) items = items.filter((i) => i.name.toLowerCase().includes(q) || TIERS[i.tier].toLowerCase().includes(q) || SLOT_NAMES[i.slot].toLowerCase().includes(q));
    if (this.bagSort === 'rating') items.sort((a, b) => rating(b) - rating(a));
    if (this.bagSort === 'slot') items.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.tier - a.tier);
    for (const it of items) {
      const b = this.tile(it, it.slot, () => ((this.selected = { where: 'bag', id: it.id }), this.refresh()));
      if (rating(it) > rating(h.gear[it.slot])) b.append(el('i', 'upgradePip'));
      if (it.fresh) b.classList.add('pickedUp');
      if (this.selected?.id === it.id) b.setAttribute('aria-pressed', 'true');
      grid.append(b);
    }
    if (!q) for (let i = items.length; i < BAG_SIZE; i++) grid.append(el('div', 'gearTile emptySlot'));
    if (!items.length && q) host.append(el('p', 'emptyBag', 'No matching gear'));
    else if (!h.items.length) host.append(el('p', 'emptyBag', 'Loot from the Hollow will appear here.'));
    host.append(grid);
  }

  tile(it, slot, fn) {
    const b = button('gearTile' + (it ? ' quality' + it.tier : ' emptySlot'), '', fn);
    const variant = slot === 'weapon' ? HEROES[this.h.hue].id : '';
    b.innerHTML = `<img class="icon" src="${icon(slot, variant)}" alt="">` + (it?.rank ? `<i class="temperPip">+${it.rank}</i>` : '') + (it?.mod ? `<i class="inlayPip" style="background:${MODS[it.mod].color}"></i>` : '') + (it?.locked ? '<i class="lockPip"></i>' : '');
    b.style.setProperty('--shine', it ? TIER_COLORS[it.tier] : '#4a4048');
    b.title = it ? it.name : SLOT_NAMES[slot];
    b.setAttribute('aria-label', it ? `${it.name}, ${TIERS[it.tier]} ${SLOT_NAMES[slot]}` : `Empty ${SLOT_NAMES[slot]}`);
    return b;
  }

  selectedItem() {
    const s = this.selected, h = this.h;
    if (!s) return null;
    if (s.where === 'gear') return h.gear[s.slot];
    return h.items.find((i) => i.id === s.id) || null;
  }

  inspector() {
    const g = this.game, h = this.h;
    const it = this.selectedItem();
    const box = el('div', 'inspect');
    if (!it) {
      box.append(el('p', 'inspectHint', 'Select gear to inspect'));
      return box;
    }
    box.append(this.itemCard(it));
    const acts = el('div', 'gearActions');
    if (this.selected.where === 'bag') {
      acts.append(button('', 'Equip', () => (this.equip(it), (this.selected = { where: 'gear', slot: it.slot }), this.refresh())));
      acts.append(button('', it.locked ? 'Unlock' : 'Lock', () => ((it.locked = !it.locked), this.refresh())));
      acts.append(button('', `Sell for ${sellValue(it)}`, () => {
        if (it.locked) return this.feedback('Unlock to sell');
        h.items = h.items.filter((i) => i !== it);
        h.gold += sellValue(it);
        g.audio.play('coin');
        this.selected = null;
        this.refresh();
      }));
    } else if (it.slot !== 'weapon') {
      acts.append(button('', 'Unequip', () => {
        if (h.items.length >= BAG_SIZE) return this.feedback('Bag full');
        h.gear[it.slot] = null;
        h.items.unshift(it);
        g.refreshStats();
        this.selected = null;
        this.refresh();
      }));
    }
    box.append(acts);
    return box;
  }

  itemCard(it) {
    const h = this.h;
    const cur = h.gear[it.slot];
    const card = el('div', 'appraisal');
    card.innerHTML = `<strong style="color:${TIER_COLORS[it.tier]}">${esc(it.name)}${it.rank ? ' +' + it.rank : ''}</strong><small>${TIERS[it.tier]} ${SLOT_NAMES[it.slot]} · Depth ${it.depth} · Rating ${rating(it)}${it.blessed ? ' · Blessed' : ''}</small>`;
    const ul = el('ul', 'statLines');
    for (const [k, v] of Object.entries(it.stats)) ul.append(el('li', '', esc(statText(k, Math.round(v * (it.blessed ? 1.2 : 1))))));
    if (it.mod) ul.append(el('li', 'positive', `${MODS[it.mod].name} · pair: ${MODS[it.mod].pair}`));
    card.append(ul);
    if (cur !== it) {
      const a = derive(h), b = derive({ ...h, gear: { ...h.gear, [it.slot]: it } });
      const ch = el('ul', 'changes');
      for (const k of Object.keys(STATS)) {
        const d = Math.round((b[k] || 0) - (a[k] || 0));
        if (d) ch.append(el('li', d > 0 ? 'positive' : 'negative', `${d > 0 ? '+' : '−'}${Math.abs(d)}${STATS[k][1]} ${STATS[k][0]}`));
      }
      if (!ch.children.length) ch.append(el('li', '', 'No change to attributes'));
      card.append(el('small', 'peekNote', 'If equipped'), ch);
    }
    return card;
  }

  equip(it) {
    const h = this.h;
    const old = h.gear[it.slot];
    h.items = h.items.filter((i) => i !== it);
    h.gear[it.slot] = it;
    delete it.fresh;
    if (old) h.items.unshift(old);
    this.game.refreshStats();
    this.game.audio.play('pickup');
  }

  // ---- character ------------------------------------------------------------------------------
  b_character(art) {
    const g = this.game, h = this.h, st = g.stats, def = HEROES[h.hue];
    this.header(art, h.name);
    const top = el('div', 'profileHeading');
    const fig = el('canvas', 'heroPortrait');
    fig.width = fig.height = 90;
    top.append(fig, el('div', '', `<strong>Level ${h.level} ${esc(def.name)}</strong><small>${esc(def.role)}</small><small>${fmt(h.xp)} / ${fmt(xpToNext(h.level))} XP</small>`));
    art.append(top);
    const pts = statPoints(h);
    art.append(el('p', 'lead', pts ? `${pts} attribute point${pts > 1 ? 's' : ''} to spend` : 'All attribute points spent'));
    const attrs = el('div', 'attributes');
    ATTRIBUTES.forEach(([name, ic, effect], i) => {
      const row = el('div', 'attribute', `<img class="icon" src="${icon(ic)}" alt=""><span class="rankName">${name} <b>${h.talents[i]}</b><small>${effect}</small></span>`);
      if (g.scene === 'town' && h.talents[i] > 0) row.append(button('commitRank', '−', () => (h.talents[i]--, g.refreshStats(), this.refresh()), { 'aria-label': 'Refund one rank of ' + name }));
      const b = button('commitRank', '+', () => {
        if (statPoints(h) <= 0) return;
        h.talents[i]++;
        g.refreshStats();
        g.audio.play('click');
        this.refresh();
      }, { 'aria-label': 'Increase ' + name });
      b.disabled = !pts;
      row.append(b);
      attrs.append(row);
    });
    art.append(attrs);
    const lines = el('div', 'statGrid');
    for (const [k, v] of [['Damage', st.power], ['Life', st.vitality], ['Defense', st.armor], [def.resource, st.focus], ['Regen', st.regen.toFixed(1) + '/s'], ['Attack time', st.weaponDelay.toFixed(2) + 's'], ['Critical', st.critical + '%'], ['Speed', '+' + st.speed + '%'], ['Life on kill', st.drain], ['Credits found', '+' + st.fortune + '%']])
      lines.append(el('span', 'statLine', `<small>${k}</small><b>${v}</b>`));
    art.append(lines);
    const pairs = Object.keys(st.pairs);
    if (pairs.length) art.append(el('p', 'positive', 'Crystal pairs: ' + pairs.map((k) => MODS[k].pair).join(', ')));
    if (g.scene !== 'town') art.append(el('p', 'legend', 'Refund attribute points in town.'));
  }

  // ---- skills ---------------------------------------------------------------------------------
  b_skills(art) {
    const g = this.game, h = this.h, def = HEROES[h.hue], st = g.stats;
    this.ribbonHeader(art, 'Skill tree');
    const kp = skillPoints(h);
    const top = el('div', 'treeTop');
    top.append(el('span', 'treePoints', `<i class="gem"></i><b>${kp} skill point${kp === 1 ? '' : 's'}</b><small>${kp ? 'Spend them on the branches' : 'First at level 2 · one point each level'}</small>`));
    const resetBtn = button('treeReset', 'Reset skills', () => {
      if (g.scene !== 'town') return this.feedback('Refund skills in town');
      h.ranks = [1, 0, 0];
      h.upgrades = {};
      h.keystone = null;
      g.refreshStats();
      this.ui.refreshStatic();
      this.refresh();
      this.feedback('All skill points refunded');
    });
    resetBtn.disabled = !h.ranks[1] && !h.ranks[2] && !Object.keys(h.upgrades).length && !h.keystone;
    top.append(resetBtn);
    art.append(top);
    const main = el('div', 'treeMain');
    const crest = el('div', 'treeCrest');
    const portrait = el('canvas', 'crestFace');
    portrait.width = portrait.height = 96;
    crest.append(portrait, el('strong', 'crestName', esc(def.short)), el('small', 'crestRole', esc(def.role)));
    main.append(crest);
    const board = el('div', 'treeBoard');
    board.append(el('div', 'treeLabels', '<span>Branch</span><span>Skill</span><span>Upgrade</span><span>Keystone</span>'));
    const spend = (fn) => {
      if (skillPoints(h) <= 0) return this.feedback('Need a skill point');
      fn();
      g.audio.play('level');
      g.refreshStats();
      this.ui.refreshStatic();
      this.refresh();
    };
    def.skills.forEach(([name, ic], i) => {
      const br = def.branches[i];
      const row = el('div', 'treeBranch');
      row.append(el('span', 'branchName', esc(br.name)));
      const lvl = SKILL_LEVELS[i], rank = h.ranks[i], locked = h.level < lvl;
      row.append(button('skillNode' + (rank ? ' learned' : locked ? ' lockedSkill' : ' availableSkill') + (this.skillSel === i ? ' picked' : ''),
        `<span class="skillOrb"><img class="icon" src="${icon(ic)}" alt=""><kbd>${['F', 'Q', 'R'][i]}</kbd></span><span class="nodeName">${esc(name)}</span><span class="nodeRank">${locked ? 'Lv ' + lvl + ' required' : `Rank ${rank}/${SKILL_MAX_RANK}`}</span>`,
        () => ((this.skillSel = i), this.refresh()), { 'aria-pressed': String(this.skillSel === i) }));
      const [upId, upName, upText] = br.upgrade, [ksId, ksName, ksText] = br.keystone;
      row.append(button('plaqueNode' + (h.upgrades[upId] ? ' learned' : rank < 1 ? ' lockedSkill' : ' availableSkill'),
        `<span class="plaqueIcon"><img class="icon" src="${icon(upId)}" alt=""></span><span class="nodeName">${esc(upName)}</span><small>${esc(upText)}</small>`, () => {
        if (h.upgrades[upId]) return;
        if (rank < 1) return this.feedback(`Learn ${name} first`);
        spend(() => (h.upgrades[upId] = true));
      }));
      row.append(button('plaqueNode keystone' + (h.keystone === ksId ? ' learned' : h.upgrades[upId] ? ' availableSkill' : ' lockedSkill'),
        `<span class="plaqueIcon"><img class="icon" src="${icon(ksId)}" alt=""></span><span class="nodeName">${esc(ksName)}</span><small>${esc(ksText)}</small>`, () => {
        if (h.keystone === ksId) return;
        if (!h.upgrades[upId]) return this.feedback(`Learn ${upName} first`);
        if (h.keystone) {
          if (g.scene !== 'town') return this.feedback('Swap keystones in town');
          h.keystone = ksId; // swapping is free
          g.refreshStats();
          return this.refresh();
        }
        spend(() => (h.keystone = ksId));
      }));
      board.append(row);
    });
    main.append(board);
    const i = this.skillSel;
    const [name, ic, detail] = def.skills[i];
    const detailEl = el('aside', 'treeDetail');
    detailEl.style.setProperty('--tint', def.theme);
    detailEl.append(el('div', 'detailArt', `<img class="icon" src="${icon(ic)}" alt="">`));
    detailEl.append(el('div', 'detailHead', `<kbd>${['F', 'Q', 'R'][i]}</kbd> <b>${esc(def.resource)}</b> · Rank ${h.ranks[i]}/${SKILL_MAX_RANK}`));
    detailEl.append(el('strong', 'detailName', esc(name)));
    detailEl.append(el('p', 'detailDesc', esc(detail)));
    detailEl.append(el('div', 'detailDelta', `Damage <b>+${h.ranks[i] * 15}%</b> <span>→</span> <b class="positive">+${(h.ranks[i] + 1) * 15}%</b>`));
    detailEl.append(el('small', 'detailMeta', `${i ? `Cost ${st.cost[i]} ${def.resource.toLowerCase()} · ` : ''}Cooldown ${st.cooldowns[i].toFixed(2)}s`));
    const acts = el('div', 'treeActions');
    const b = button('lobbyPrimary', h.ranks[i] ? `Advance to rank ${h.ranks[i] + 1}` : 'Learn', () => spend(() => h.ranks[i]++));
    b.disabled = h.level < SKILL_LEVELS[i] || h.ranks[i] >= SKILL_MAX_RANK || kp <= 0;
    if (b.disabled) b.textContent = h.level < SKILL_LEVELS[i] ? `Unlocks at level ${SKILL_LEVELS[i]}` : h.ranks[i] >= SKILL_MAX_RANK ? 'Mastered' : 'Need a skill point';
    acts.append(b);
    detailEl.append(acts);
    main.append(detailEl);
    art.append(main);
    // discipline cards summarising each branch
    const spec = el('div', 'treeSpec');
    spec.append(el('div', 'specTitle', 'Disciplines'));
    const cards = el('div', 'specCards');
    def.branches.forEach((br, k) => {
      cards.append(el('div', 'specCard' + (this.skillSel === k ? ' chosen' : ''), `<img class="icon" src="${icon(def.skills[k][1])}" alt=""><span><b>${esc(br.name)}</b><small>${esc(br.upgrade[1])} · ${esc(br.keystone[1])}</small></span>`));
    });
    spec.append(cards);
    art.append(spec);
    if (h.tactics.length) {
      art.append(el('div', 'lobbyRule', 'Commander tactics (X)'));
      for (const k of h.tactics) {
        const T = TACTICS[k];
        art.append(button('lobbyRow pickEcho' + (h.tactic === k ? ' chosen' : ''), `<img class="icon" src="${icon(T.icon)}" alt=""><span><b>${esc(T.name)}</b><small>${esc(T.detail)}</small></span>`, () => ((h.tactic = k), this.ui.refreshStatic(), this.refresh())));
      }
    }
  }

  // ---- journal --------------------------------------------------------------------------------
  b_journal(art) {
    const g = this.game, h = this.h;
    this.header(art, 'Journal');
    const tabs = el('div', 'optionTabs');
    for (const [id, l] of [['quests', 'Quests'], ['events', 'Recent events'], ['records', 'Records']]) tabs.append(button(this.journalTab === id ? 'chosen' : '', l, () => ((this.journalTab = id), this.refresh())));
    art.append(tabs);
    if (this.journalTab === 'quests') {
      art.append(el('div', 'lobbyRule', esc(MAIN.title)), el('p', 'story', esc(MAIN.intro)));
      const ul = el('ul', 'sealStrip');
      for (const r of relays()) {
        const done = h.relays[r.depth - 1];
        ul.append(el('li', done ? 'positive' : '', `${done ? '✓' : '·'} <b>${esc(r.title)}</b> <small>Depth ${r.depth} · ${esc(r.goal)}</small>`));
      }
      art.append(ul, el('div', 'lobbyRule', 'Bounty'));
      const b = h.bounty;
      if (!b) art.append(button('', 'Take a bounty', () => this.newBounty()));
      else {
        art.append(el('p', '', `<b>${esc(b.title)}</b> · ${esc(b.detail || 'Defeat ' + ENEMIES[b.type].name + 's')} · ${b.progress}/${b.count} · ${b.reward} credits`));
        if (b.done) art.append(button('lobbyPrimary', 'Claim reward', () => {
          h.gold += b.reward;
          h.bountiesDone++;
          logEvent(h, `Bounty claimed: ${b.title}`);
          h.bounty = null;
          g.audio.play('coin');
          this.ui.dirty = true;
          this.refresh();
        }));
        else art.append(button('', 'Abandon', () => ((h.bounty = null), (this.ui.dirty = true), this.refresh())));
      }
    } else if (this.journalTab === 'events') {
      const ul = el('ul', 'events');
      for (const e of h.events.slice(0, 30)) ul.append(el('li', 'record', `<small>${new Date(e.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small> ${esc(e.text)}`));
      if (!h.events.length) ul.append(el('li', '', 'Nothing yet.'));
      art.append(ul);
    } else {
      const ul = el('div', 'statGrid');
      for (const [k, v] of [['Deepest depth', h.depthMax], ['Commanders', h.bosses], ['Troopers defeated', Object.values(h.kills).reduce((a, b) => a + b, 0)], ['Crates opened', h.opened], ['Deserters caught', h.deserters], ['Bounties claimed', h.bountiesDone], ['Fish caught', Object.values(h.fish).reduce((a, b) => a + b, 0)], ['Falls', h.deaths]])
        ul.append(el('span', 'statLine', `<small>${k}</small><b>${v}</b>`));
      art.append(ul);
    }
  }

  newBounty() {
    const h = this.h;
    const b = BOUNTIES[(h.bountiesDone * 3 + Math.floor(Math.random() * BOUNTIES.length)) % BOUNTIES.length];
    h.bounty = { ...b, reward: Math.round(b.reward * (1 + Math.floor(h.depthMax / 3) * 0.3)), progress: 0, done: false };
    this.game.audio.play('open');
    this.ui.dirty = true;
    this.refresh();
  }

  // ---- map ------------------------------------------------------------------------------------
  b_map(art) {
    const g = this.game, w = g.world, grid = w.grid;
    art.classList.add('mapPanel');
    this.header(art, g.scene === 'town' ? 'Town map' : `${w.level.region.title} · Depth ${w.level.depth}`);
    const c = el('canvas', 'bigMap');
    const k = Math.max(1, Math.floor(Math.min(560 / grid.w, 340 / grid.h)));
    c.width = grid.w * k;
    c.height = grid.h * k;
    const x = c.getContext('2d');
    x.fillStyle = '#0c0a10';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = g.scene === 'town' ? '#6a5a44' : w.level.region.stone[3];
    for (let cy = 0; cy < grid.h; cy++)
      for (let cx = 0; cx < grid.w; cx++) {
        const i = cy * grid.w + cx;
        if (grid.seen[i] && grid.walk[i]) x.fillRect(cx * k, cy * k, k, k);
      }
    const dot = (wx, wy, col, s) => {
      x.fillStyle = col;
      x.fillRect(Math.round(((wx - grid.ox) / grid.sx) * k - s / 2), Math.round(((wy - grid.oy) / grid.sy) * k - s / 2), s, s);
    };
    const links = el('div', 'mapLinks');
    for (const t of w.targets) {
      if (t.kind === 'urn' || !grid.seen[grid.at(t.x, t.y)]) continue;
      dot(t.x, t.y, t.kind === 'gate' ? '#6fd8ff' : t.kind === 'chest' ? (t.used ? '#5a4a3a' : '#ffd76a') : t.kind === 'shrine' ? '#4fe0c0' : '#e9dcc8', k * 2 + 2);
      if (g.scene === 'town') links.append(button('', esc(t.name), () => (this.ui.close(), g.walkTo(t))));
    }
    for (const e of w.enemies) if (!e.dead && e.boss && grid.seen[grid.at(e.x, e.y)]) dot(e.x, e.y, '#ff4a3a', k * 3);
    dot(w.player.x, w.player.y, '#ffffff', k * 2 + 2);
    art.append(c);
    if (g.scene === 'dungeon') {
      const gate = w.targets.find((t) => t.kind === 'gate');
      const boss = w.enemies.find((e) => e.boss && !e.dead);
      const goal = w.bossDown ? gate : boss;
      if (goal) links.append(button('', w.bossDown ? 'Walk to the gate' : 'Track the commander', () => {
        this.ui.close();
        g.walkTo(goal);
        if (!w.bossDown) w.player.pathTarget = null;
      }));
    }
    art.append(links);
  }

  // ---- bestiary / companions ------------------------------------------------------------------
  b_bestiary(art) {
    const h = this.h;
    this.header(art, 'Bestiary', 'Garrison corps logged by the Lore Archive.');
    const grid = el('div', 'specimens');
    for (const k of BESTIARY_ORDER) {
      const e = ENEMIES[k];
      const known = h.seen[k] || h.kills[k];
      const c = el('canvas', 'specimenArt');
      c.width = 32;
      c.height = 34;
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      if (!known) x.globalAlpha = 0.25;
      drawTrooper(x, 16, 32, { t: 0, face: 1, walk: -1 }, { ...e.look, size: Math.min(1, e.look.size || 1) }, known ? {} : { tint: '#000000' });
      const card = el('div', 'specimen' + (known ? '' : ' unknown'));
      card.append(c, el('div', '', known ? `<b>${esc(e.name)}</b><small>${esc(e.lore)}</small><small>Defeated ${h.kills[k] || 0} · Life ${e.life} · ${e.ranged ? 'Ranged' : e.boss ? 'Commander' : 'Melee'}</small>` : '<b>???</b><small>Not yet encountered</small>'));
      grid.append(card);
    }
    art.append(grid);
  }

  b_companions(art) {
    const g = this.game, h = this.h;
    this.header(art, 'Companions', 'Drifters at the cantina will travel with you below.');
    for (const c of COMPANIONS) {
      art.append(button('lobbyRow' + (h.companion === c.id ? ' chosen' : ''), `<img class="icon" src="${icon('companion')}" alt="" style="filter:drop-shadow(0 0 2px ${c.color})"><span><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></span>`, () => {
        if (g.scene !== 'town') return this.feedback('Change companions in town');
        h.companion = h.companion === c.id ? null : c.id;
        g.refreshStats();
        this.refresh();
      }, { 'aria-pressed': String(h.companion === c.id) }));
    }
    art.append(el('p', 'legend', h.companion ? 'Your companion joins you at the gate.' : 'Travelling alone.'));
  }

  // ---- town services ----------------------------------------------------------------------------
  npcHead(art, id, title) {
    this.header(art, title);
    const lines = NPC_LINES[id];
    if (lines) art.append(el('p', 'speaker', '“' + esc(lines[Math.floor(Math.random() * lines.length)]) + '”'));
  }

  b_armorer(art) {
    const g = this.game, h = this.h;
    this.npcHead(art, 'armorer', 'Armorer');
    art.append(el('div', 'lobbyRule', 'Temper equipment'));
    for (const slot of SLOTS) {
      const it = h.gear[slot];
      if (!it) continue;
      const cost = temperCost(it);
      art.append(button('lobbyRow', `<img class="icon" src="${icon(slot, slot === 'weapon' ? HEROES[h.hue].id : '')}" alt=""><span><b style="color:${TIER_COLORS[it.tier]}">${esc(it.name)} +${it.rank}</b><small>${it.rank >= 5 ? 'Fully tempered' : `Temper for ${cost} credits`}</small></span>`, () => {
        if (!temper(h, it)) return this.feedback(it.rank >= 5 ? 'Fully tempered' : `Need ${cost} credits`);
        g.audio.play('temper');
        g.refreshStats();
        this.refresh();
        this.feedback(`${it.name} tempered to +${it.rank}`);
      }));
    }
    const extras = h.items.filter((i) => !i.locked && rating(i) < rating(h.gear[i.slot]));
    const val = extras.reduce((a, i) => a + salvageValue(i), 0);
    const sb = button('', extras.length ? `Salvage ${extras.length} extras for ${val} shards` : 'No eligible gear to salvage', () => {
      h.items = h.items.filter((i) => !extras.includes(i));
      h.shards += val;
      g.audio.play('temper');
      this.refresh();
      this.feedback(`Salvaged ${extras.length} items`);
    });
    sb.disabled = !extras.length;
    art.append(el('div', 'lobbyRule', 'Salvage'), sb, el('p', 'pouch', `${fmt(h.gold)} credits · ${h.shards} shards`));
  }

  b_medic(art) {
    const g = this.game, h = this.h;
    this.npcHead(art, 'medic', 'Field Medic');
    const price = 6 + Math.floor(h.depthMax * 1.5);
    const need = Math.max(0, h.potionMax - h.potions);
    const buy = button('', need ? `Refill ${need} tonic for ${need * price} credits` : 'Tonic belt is full', () => {
      const n = Math.min(need, Math.floor(h.gold / price));
      if (!n) return this.feedback(`Need ${price} credits`);
      h.potions += n;
      h.gold -= n * price;
      g.audio.play('potion');
      this.refresh();
    });
    buy.disabled = !need;
    const upCost = 120 * (h.potionMax - 3);
    const up = button('', h.potionMax >= 8 ? 'Belt fully expanded' : `Expand tonic belt to ${h.potionMax + 1} for ${upCost} credits`, () => {
      if (h.gold < upCost) return this.feedback(`Need ${upCost} credits`);
      h.gold -= upCost;
      h.potionMax++;
      h.potions++;
      g.audio.play('coin');
      this.refresh();
    });
    up.disabled = h.potionMax >= 8;
    art.append(buy, up, el('div', 'lobbyRule', 'Brewing bench'));
    const reag = el('div', 'reagents');
    for (const [id, name, color] of REAGENTS) {
      const n = h.reagents[id] || 0;
      const on = this.brew.includes(id);
      const b = button('reagent' + (on ? ' chosen' : ''), `<i style="background:${color}"></i><span>${esc(name)}</span><b>${n}</b>`, () => {
        if (on) this.brew = this.brew.filter((x) => x !== id);
        else if (n > 0 && this.brew.length < 2) this.brew.push(id);
        this.refresh();
      });
      b.disabled = !n && !on;
      reag.append(b);
    }
    art.append(reag);
    const [a, bb] = this.brew;
    const rec = this.brew.length === 2 ? RECIPES.find((r) => (r.a === a && r.b === bb) || (r.a === bb && r.b === a)) : null;
    const stir = button('lobbyPrimary', rec ? `Stir · ${rec.name}` : this.brew.length === 2 ? 'No recipe for that pair' : 'Choose two ingredients', () => {
      for (const id of this.brew) h.reagents[id]--;
      this.brew = [];
      if (rec.give.potions) h.potions = Math.min(h.potionMax + 3, h.potions + rec.give.potions);
      if (rec.give.shards) h.shards += rec.give.shards;
      if (rec.give.buff) h.buff = rec.give.buff;
      g.refreshStats();
      g.audio.play('potion');
      this.refresh();
      this.feedback(`Brewed ${rec.name} · ${rec.detail}`);
    });
    stir.disabled = !rec;
    art.append(stir);
    const ul = el('ul', 'recipes');
    const nm = (id) => REAGENTS.find((x) => x[0] === id)[1];
    for (const r of RECIPES) ul.append(el('li', '', `<b>${esc(r.name)}</b> <small>${nm(r.a)} + ${nm(r.b)} · ${esc(r.detail)}</small>`));
    art.append(ul);
    if (h.buff) art.append(el('p', 'positive', `Active: ${h.buff === 'focus' ? 'Focus draught' : 'Battle stim'} (until you return to town)`));
  }

  b_trader(art) {
    const g = this.game, h = this.h;
    this.npcHead(art, 'trader', 'Frontier Trader');
    const key = Math.floor(Date.now() / 600000) + ':' + h.depthMax + ':' + h.hue;
    if (this.stockKey !== key) {
      this.stockKey = key;
      const seed = parseInt(key.replace(/\D/g, '').slice(-8), 10) || 1;
      this.stock = SLOTS.map((slot, i) => {
        const it = makeItem(Math.max(1, h.depthMax), seed * 31 + i * 7, HEROES[h.hue].id, i === 3 ? 2 : 1, slot);
        it.price = Math.round(it.cost * 3.2 + 20);
        return it;
      });
    }
    art.append(el('div', 'lobbyRule', 'Stock · refreshes every ten minutes'));
    for (const it of this.stock) {
      const b = button('lobbyRow', `<img class="icon" src="${icon(it.slot, it.slot === 'weapon' ? HEROES[h.hue].id : '')}" alt=""><span><b style="color:${TIER_COLORS[it.tier]}">${esc(it.name)}</b><small>${Object.entries(it.stats).map(([k, v]) => statText(k, v)).join(' · ')}</small></span><b class="price">${it.sold ? 'Sold' : it.price}</b>`, () => {
        if (it.sold) return;
        if (h.gold < it.price) return this.feedback(`Need ${it.price} credits`);
        if (h.items.length >= BAG_SIZE) return this.feedback('Bag full');
        h.gold -= it.price;
        it.sold = true;
        const { price, sold, ...copy } = it;
        h.items.unshift({ ...copy, stats: { ...it.stats }, id: it.id + 'b' });
        g.audio.play('coin');
        this.refresh();
      });
      b.disabled = !!it.sold;
      art.append(b);
    }
    art.append(button('', 'Sell gear from your bag', () => this.ui.open('inventory')), el('p', 'pouch', `${fmt(h.gold)} credits`));
  }

  b_stash(art) {
    const g = this.game, h = this.h;
    this.header(art, 'Cargo Stash', 'Click an item to move it between your bag and the stash.');
    const cols = el('div', 'vaultColumns');
    const side = (title, items, onPick) => {
      const s = el('div', 'satchelSide');
      s.append(el('div', 'lobbyRule', `${title} ${items.length}/${BAG_SIZE}`));
      const grid = el('div', 'equipmentGrid');
      for (const it of items) grid.append(this.tile(it, it.slot, () => (onPick(it), g.audio.play('pickup'), this.refresh())));
      for (let i = items.length; i < BAG_SIZE; i++) grid.append(el('div', 'gearTile emptySlot'));
      s.append(grid);
      return s;
    };
    cols.append(
      side('Bag', h.items, (it) => {
        if (h.stash.length >= BAG_SIZE) return this.feedback('Stash full');
        h.items = h.items.filter((x) => x !== it);
        h.stash.push(it);
      }),
      side('Stash', h.stash, (it) => {
        if (h.items.length >= BAG_SIZE) return this.feedback('Bag full');
        h.stash = h.stash.filter((x) => x !== it);
        h.items.unshift(it);
      }),
    );
    art.append(cols);
  }

  b_cantina(art) {
    this.npcHead(art, 'cantina', 'Cantina Keeper');
    this.mini = new Cantina(this.game, art, (m) => this.feedback(m));
    art.append(button('', 'Companions', () => this.ui.open('companions')));
  }

  b_tuner(art) {
    const g = this.game, h = this.h;
    this.npcHead(art, 'tuner', 'Crystal Tuner');
    art.append(el('p', 'lead', 'Slot a cell into equipped gear for 2 shards. Two matching cells unlock a pair bonus.'));
    if (!h.gear[this.tuneSlot]) this.tuneSlot = 'weapon';
    const slots = el('div', 'optionBar', '<span>Gear</span>');
    for (const s of SLOTS) {
      const b = button(this.tuneSlot === s ? 'chosen' : '', SLOT_NAMES[s], () => ((this.tuneSlot = s), this.refresh()));
      b.disabled = !h.gear[s];
      slots.append(b);
    }
    art.append(slots);
    const it = h.gear[this.tuneSlot];
    if (it) {
      art.append(this.itemCard(it));
      const grid = el('div', 'runeInfo');
      for (const [k, m] of Object.entries(MODS)) {
        grid.append(button('lobbyRow' + (it.mod === k ? ' chosen' : ''), `<i class="sigil" style="background:${m.color}"></i><span><b>${esc(m.name)}</b><small>Pair: ${esc(m.pair)} · ${esc(m.detail)}</small></span>`, () => {
          if (it.mod === k) return;
          if (h.shards < 2) return this.feedback('Need 2 shards');
          h.shards -= 2;
          it.mod = k;
          g.refreshStats();
          g.audio.play('temper');
          this.refresh();
        }));
      }
      art.append(grid);
      const cost = 10 + it.depth * 2;
      const bless = button('', it.blessed ? 'Already blessed' : `Bless for ${cost} shards (+20% stats)`, () => {
        if (h.shards < cost) return this.feedback(`Need ${cost} shards`);
        h.shards -= cost;
        it.blessed = true;
        g.refreshStats();
        g.audio.play('unseal');
        this.refresh();
        this.feedback('Blessing applied');
      });
      bless.disabled = it.blessed;
      art.append(bless);
    }
    art.append(el('p', 'pouch', `${h.shards} shards`), button('', 'Weigh crystals', () => this.ui.open('assay')));
  }

  b_assay(art) {
    this.header(art, 'Crystal Assay');
    this.mini = new Assay(this.game, art, (m) => this.feedback(m));
  }

  b_archive(art) {
    const h = this.h;
    this.npcHead(art, 'archive', 'Lore Archive');
    REGIONS.forEach((r, i) => {
      const known = h.depthMax > i;
      art.append(el('div', 'lobbyRow', `<i class="sigil" style="background:${known ? r.accent : '#333'}"></i><span><b>${known ? esc(r.title) : 'Unknown facility'}</b><small>${known ? `Commander ${esc(r.boss)} · ${h.relays[i] ? 'Relay destroyed' : 'Relay active'}` : 'Reach depth ' + (i + 1)}</small></span>`));
    });
    art.append(button('', 'Open bestiary', () => this.ui.open('bestiary')));
  }

  b_pier(art) {
    this.header(art, 'Landing Pier', 'Cast a line into the river. Reel in when the float dips (E or the button).');
    this.mini = new Fishing(this.game, art, (m) => this.feedback(m));
  }

  b_yard(art) {
    this.header(art, 'Training Yard', 'Practice on the droid to the west. Damage per second is measured over five seconds.');
    art.append(el('p', 'lead dps', `${this.game.yard.dps} damage/s · best ${this.game.yard.best}`), button('', 'Practice', () => this.ui.close()));
  }
}
