'use strict';
/* ===== 遊戲狀態與時間 ===== */
const M4 = () => new THREE.Matrix4(), DAY = 864e5;
const Game = { S: null, mode: 'title', zone: 'out', focus: V3(-2, 0, 5), t: 0, zoom: 1, timers: [], busy: false, input: { x: 0, z: 0, slow: false }, cam: null, place: null };
const after = (s, f) => Game.timers.push({ t: Game.t + s, f });
const now = () => new Date(Date.now() + (Game.S ? Game.S.off : 0));
const hourF = () => { const d = now(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
const dayN = () => { const d = now(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4 - 5 * 36e5) / DAY); };
const indoor = () => Game.zone !== 'out', zoneX = () => Game.zone === 'in' ? 200 : Game.zone === 'mus' ? 400 : 0; // 室內場景放在遠處的 x
const inHours = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;
const month = () => now().getMonth() + 1;
const winter = () => [12, 1, 2].includes(month());
function weather() { if (Trip.on) return Trip.wx; if (Net.own) return Net.wx || 'sun'; const d = dayN(), b = Math.floor(hourF() / 6), r = hash2(d * 7 + b, 4242); if (month() === 12 && now().getDate() >= 24 && now().getDate() <= 25) return b % 2 ? 'snow' : 'sun'; return r < .6 ? 'sun' : r < .76 ? 'cloud' : winter() ? 'snow' : 'rain'; }
const WNAME = { sun: '晴天', cloud: '多雲', rain: '下雨', snow: '下雪' };

function newState(o) {
  return migrate({ v: 2, fresh: 1, id: Math.random().toString(36).slice(2), name: o.name, island: o.island, look: o.look, coins: 500, loan: 0, paid: 0, house: 0, bag: {}, objs: [], room: [], caught: {}, donate: {}, rec: [...START_REC], tool: {}, villagers: ['doudou', 'mixiang'], fr: {}, req: {}, talk: {}, q: 0, works: {}, wall: 0, floor: 0, walls: [0], floors: [0], day: 0, off: 0, stat: {}, shop: [], pos: [-2, 6], ts: Date.now(), opt: { music: .5, sfx: .7, shadow: 1 }, fruit: pick(['pingguo', 'juzi', 'taozi', 'mangguo']) });
}
const addItem = (id, n = 1) => { const S = Game.S; if (n > 0 && 'zhu huo bing jing tao'.split(' ').includes(id)) Trip.learn(id); if (n > 0 && ITEM[id] && ITEM[id].cat === 'flower') (S.caught[id] || (S.caught[id] = { n: 0, m: 0 })).n++; S.bag[id] = (S.bag[id] || 0) + n; if (S.bag[id] <= 0) delete S.bag[id]; Save.touch(); };
const have = id => Game.S.bag[id] || 0;
const stat = (k, n = 1) => { const S = Game.S; S.stat[k] = (S.stat[k] || 0) + n; UI.quest(); };

/* ===== 島上物件：佔格、生成、重畫 ===== */
const Occ = { solid: new Map(), flat: new Map(), room: new Map(), roomFlat: new Map() };
const kk = (x, z) => x + ',' + z;
const dims = o => { const f = ITEM[o.id]; return o.r % 2 ? [f.d, f.w] : [f.w, f.d]; };
const cells = o => { if (o.k !== 'furn') return [[o.x, o.z]]; const [w, d] = dims(o), r = []; for (let i = 0; i < w; i++)for (let j = 0; j < d; j++)r.push([o.x + i, o.z + j]); return r; };
const centerOf = o => { if (o.k !== 'furn') return [o.x, o.z]; const [w, d] = dims(o); return [o.x + (w - 1) / 2, o.z + (d - 1) / 2]; };
function occupy() { const S = Game.S; for (const m of Object.values(Occ)) m.clear(); for (const o of S.objs) for (const c of cells(o)) (o.k === 'furn' && ITEM[o.id].o.flat ? Occ.flat : Occ.solid).set(kk(...c), o); for (const o of S.room) for (const c of cells(o)) (ITEM[o.id].o.flat ? Occ.roomFlat : Occ.room).set(kk(...c), o); }
const inBox = (x, z, pad = 0) => World.boxes.some(b => x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad);
const plotHit = (x, z, p = 1) => TR.plots.some(q => Math.abs(x - q.x) < q.w / 2 + p && Math.abs(z - q.z) < q.d / 2 + p) || Object.values(TR.builds).some(q => Math.abs(x - q.x) < q.w / 2 + p && Math.abs(z - q.z) < q.d / 2 + p);
const behind = (x, z) => [...Object.values(TR.builds), ...TR.plots].some(q => Math.abs(x - q.x) < q.w / 2 + .4 && z < q.z && z > q.z - q.d / 2 - 2.7); // 房子正後方看不到，不放東西
const onGrass = (x, z, m = .6) => F0(x, z) > m && Math.abs(F1(x, z)) > m && !TR.piers.some(p => Math.abs(x - p.x) < 1.7 && z > p.z0 - 4.5) && !Object.values(TR.ramps).some(r => Math.abs(x - r.x) < 2.2 && z > r.z - 1.6 && z < r.z + 4.6);
const onSand = (x, z) => grassF(x, z) < -.7 && grassF(x, z) > -2.7 && riverD(x, z) > 2.6 && !TR.piers.some(p => Math.abs(x - p.x) < 1.9);
function freeSpot(fn, tries = 60, pad = 0) { for (let i = 0; i < tries; i++) { const x = Math.round(rand(-33, 33)), z = Math.round(rand(-25, 26)); if (Occ.solid.has(kk(x, z)) || !fn(x, z) || plotHit(x, z, .8 + pad) || behind(x, z) || inBox(x, z, .7)) continue; if (TR.plaza && Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 4.2) continue; return [x, z]; } return null; }
function put(o) { Game.S.objs.push(o); for (const c of cells(o)) (o.k === 'furn' && ITEM[o.id].o.flat ? Occ.flat : Occ.solid).set(kk(...c), o); return o; }
function take(o) { const S = Game.S, i = S.objs.indexOf(o); if (i >= 0) S.objs.splice(i, 1); occupy(); }
function generate() {
  const S = Game.S, near = (x, z, r) => S.objs.some(o => o.k === 'tree' && Math.hypot(o.x - x, o.z - z) < r); let n = 0;
  for (let i = 0; i < 900 && n < 58; i++) { const p = freeSpot((x, z) => onGrass(x, z, 1.2) && pathF(x, z) < -1.1 && Math.hypot(x - PLAZA[0], z - PLAZA[1]) > 6.6 && riverD(x, z) > 3.7 && pondF(x, z) > 2, 1); if (!p || near(p[0], p[1], 2.7)) continue; const hill = F1(...p) > 0, r = Math.random(); const t = hill ? (r < .6 ? 'pine' : 'oak') : r < .3 ? 'fruit' : r < .42 ? 'pine' : 'oak'; put({ k: 'tree', t, f: t === 'fruit' ? S.fruit : undefined, x: p[0], z: p[1], g: 3, b: -9 }); n++; }
  for (let i = 0, m = 0; i < 300 && m < 11; i++) { const p = freeSpot(onSand, 1); if (p && !near(p[0], p[1], 3.4)) { put({ k: 'tree', t: 'palm', f: 'yezi', x: p[0], z: p[1], g: 3, b: -9 }); m++; } }
  for (let i = 0, m = 0; i < 200 && m < 6; i++) { const p = freeSpot((x, z) => onGrass(x, z, 1) && pathF(x, z) < -1, 1); if (p && !near(p[0], p[1], 1.6)) { put({ k: 'rock', x: p[0], z: p[1], h: 0 }); m++; } }
  const c = Object.keys(FKIND); for (let i = 0; i < 9; i++) { const p = freeSpot((x, z) => onGrass(x, z) && pathF(x, z) < -.5 && pathF(x, z) > -5); if (p) { const id = pick(c) + '_' + pick(['red', 'white', 'yellow']); put({ k: 'flower', id, x: p[0], z: p[1], g: 2, w: 0 }); const q = [p[0] + 1, p[1]]; if (!Occ.solid.has(kk(...q)) && onGrass(...q) && !inBox(...q, .6)) put({ k: 'flower', id, x: q[0], z: q[1], g: 2, w: 0 }); } }
  for (let i = 0; i < 40; i++) { const p = freeSpot((x, z) => onGrass(x, z) && pathF(x, z) < -.4); if (p) put({ k: 'weed', x: p[0], z: p[1] }); }
  for (const [x, z] of [[-4, 9], [0, 8], [-6, 3], [2, 5]]) if (!Occ.solid.has(kk(x, z))) put({ k: 'item', id: 'zhi', x, z });
  S.day = dayN() - 1;
}
const HO = () => Net.own ? Net.own.objs : Trip.on ? Trip.home : Game.S.objs; // 探險時，本島的東西先收在 Trip.home
const countK = (k, id) => HO().filter(o => o.k === k && (!id || o.id === id)).length;
function newDay() {
  const S = Game.S, d = dayN(); if (d === S.day || Trip.on || Net.own) return false; const passed = clamp(d - S.day, 1, 6); S.day = d;
  const wasRain = ['rain', 'snow'].includes(weather());
  for (const o of S.objs) {
    if (o.k === 'tree') { if (o.g < 3) o.g = Math.min(3, o.g + passed); o.c = 0; if (o.stump && Math.random() < .25) { o.stump = 0; o.g = 1; } }
    if (o.k === 'rock') o.h = 0;
    if (o.k === 'crop') { if (o.g < 3) { o.g = Math.min(3, o.g + (o.w || wasRain || Math.random() < .6 ? 1 : 0) + Math.max(0, passed - 1)); } o.w = 0; }
  }
  for (const o of [...S.objs]) if (o.k === 'flower') { const wet = o.w ? .42 : wasRain ? .1 : .02; if (o.g < 2) { o.g = Math.min(2, o.g + 1); o.w = 0; continue; } if (countK('flower') < 170 && Math.random() < wet) breed(o); o.w = 0; }
  const top = (k, id, max, fn, mk) => { for (let i = countK(k, id); i < max; i++) { const p = freeSpot(fn); if (p) put({ x: p[0], z: p[1], ...mk() }); } };
  S.objs = S.objs.filter(o => o.k !== 'dig' && !(o.k === 'item' && ITEM[o.id].cat === 'shell') && o.k !== 'bottle' && o.k !== 'gift'); occupy();
  top('dig', null, 4, (x, z) => onGrass(x, z) && pathF(x, z) < -.4, () => ({ k: 'dig' }));
  for (let i = 0; i < 7; i++) { const p = freeSpot(onSand); if (p) put({ k: 'item', id: Math.random() < .07 ? 'yeguang' : pick(['yinghuabei', 'wenge', 'wenge', 'baoluo', 'haixing']), x: p[0], z: p[1] }); }
  top('item', 'zhi', 12, (x, z) => onGrass(x, z), () => ({ k: 'item', id: 'zhi' }));
  { const p = freeSpot(onSand); if (p) put({ k: 'bottle', x: p[0], z: p[1] }); }
  if (S.day && countK('weed') < 60) for (let i = 0; i < 3 * passed; i++) { const p = freeSpot((x, z) => onGrass(x, z)); if (p) put({ k: 'weed', x: p[0], z: p[1] }); }
  if (month() === 12 && now().getDate() >= 24 && now().getDate() <= 26) for (const [x, z] of [[-6, 7], [-5, 8]]) if (!Occ.solid.has(kk(x, z))) put({ k: 'gift', x, z });
  Life.newDay(S, d); Week.roll(); { const b = Folk.today(); if (b) S.mail.push({ f: 'tao', t: [`今天是${NPC[b].n}的生日喔！`, '去跟他說聲生日快樂吧，他嘴巴上說沒關係，其實從早上就一直在門口晃。', '這個給你，當禮物剛剛好。'], g: 'd_cake', n: 1, r: 0 }); }
  // 居民請求與商店進貨
  S.req = {}; for (const v of S.villagers) if (Math.random() < .7) { const n = NPC[v], easy = n.like === 'fish' ? FISH.filter(f => f.w >= 6 && !f.isle) : n.like === 'bug' ? BUGS.filter(f => f.w >= 7 && !f.isle) : n.like === 'fruit' ? [ITEM[S.fruit]] : n.like === 'shell' ? SHELL.slice(0, 4) : n.like === 'veg' ? VEG : null; const it = Math.random() < .6 && easy ? pick(easy) : pick([ITEM.zhi, ITEM.mu, ITEM.shi, ITEM[S.fruit], ITEM.yezi, ITEM.wenge, ITEM.cao]); S.req[v] = { id: it.id, n: it.cat === 'mat' ? 3 + Math.floor(Math.random() * 3) : it.cat === 'fruit' || it.cat === 'veg' ? 2 : 1 }; }
  const st = stars().n, pool = FURN.filter(f => f.buy < [1600, 2600, 4500, 9e4, 9e4][st - 1] && !NOSHOP.has(f.id)), R = rng(d * 77 + 5), sh = []; while (sh.length < 6 + Math.min(2, st - 1)) { const f = pool[Math.floor(R() * pool.length)]; if (!sh.includes(f.id)) sh.push(f.id); }
  const sd = []; while (sd.length < 4) { const f = SEEDS[Math.floor(R() * SEEDS.length)]; if (!sd.includes(f.id)) sd.push(f.id); } S.shop = [...sh, ...CSEED.map(s => s.id), ...sd, ...SAPS.map(s => s.id)]; S.hot = pick([...FISH.filter(f => f.w > 4 && !f.isle), ...BUGS.filter(f => f.w > 4 && !f.isle), ...SHELL, ...FRUIT.filter(f => f.id !== 'huolong')]).id;
  occupy(); if (World.st) Game.refreshAll(); Save.touch(); return true;
}
function breed(o) {
  const S = Game.S, free = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [o.x + a, o.z + b]).filter(([x, z]) => !Occ.solid.has(kk(x, z)) && !Occ.flat.has(kk(x, z)) && onGrass(x, z, .3) && !inBox(x, z, .4) && !plotHit(x, z, .3)); if (!free.length) return;
  const [k, c] = o.id.split('_'), mates = S.objs.filter(p => p.k === 'flower' && p !== o && p.g === 2 && Math.abs(p.x - o.x) < 2 && Math.abs(p.z - o.z) < 2 && p.id.startsWith(k + '_')), m = mates.length ? pick(mates).id.split('_')[1] : null; let n = c; const pr = [c, m].sort().join('+'), r = Math.random();
  if (m) { if (pr === 'red+white' && r < .55) n = 'pink'; else if (pr === 'red+yellow' && r < .55) n = 'orange'; else if (pr === 'white+white' && r < .25) n = 'purple'; else if (pr === 'purple+purple' && r < .3) n = 'blue'; else if (r < .5) n = m; }
  const p = pick(free); put({ k: 'flower', id: k + '_' + n, x: p[0], z: p[1], g: 1, w: 0 });
}

/* ===== 評價 ===== */
function stars() {
  const S = Game.S, fl = Math.min(60, countK('flower')), f = HO().filter(o => o.k === 'furn'), fu = Math.min(80, f.filter(o => !ITEM[o.id].o.path).length * 2 + new Set(f.map(o => o.id)).size * 2), don = Object.keys(S.donate).length * 2, wk = Math.min(90, Object.keys(S.works).length * 15), fr = Math.min(50, Object.values(S.fr).reduce((a, b) => a + b, 0) / 6), wd = Math.min(40, countK('weed')), v = S.villagers.length * 4 + S.house * 5, p = Math.round(fl + fu + don + wk + fr + v - wd * .8);
  const T = [-1e9, 45, 95, 165, 245]; let n = 1; T.forEach((t, i) => { if (p >= t) n = i + 1; }); const tip = [[wd / 40, '雜草偏多，拔一拔分數馬上上升。'], [1 - fl / 60, '多種一點花，澆水會自己長新的。'], [1 - fu / 80, '在戶外多擺幾種不同的家具。'], [1 - don / 90, '捐更多魚、蟲、化石和貝殼給龜伯。'], [1 - wk / 60, '公共工程會大幅加分。'], [1 - fr / 50, '常跟居民聊天、幫忙跑腿。']].sort((a, b) => b[0] - a[0])[0][1];
  return { n, p, next: T[n] || null, prev: n > 1 ? T[n - 1] : 0, tip };
}
// 清掉下一塊建地上的東西（家具會回到背包）
function clearPlot(p) { for (const o of [...Game.S.objs]) { const [x, z] = centerOf(o); if (Math.abs(x - p.x) < p.w / 2 + .9 && Math.abs(z - p.z) < p.d / 2 + .9) { if (o.k === 'furn') addItem(o.id); take(o); } } }
function joinNext() { const S = Game.S, v = NEWCOMERS.find(x => !S.villagers.includes(x)); if (!v || S.villagers.length >= PLOTS.length) return; S.villagers.push(v); S.fr[v] = 0; clearPlot(PLOTS[S.villagers.length - 1]); if (PLOTS[S.villagers.length]) clearPlot(PLOTS[S.villagers.length]); World.rebuildHomes(); spawnNPCs(); UI.toast(`${NPC[v].n}搬到島上了！`, 'heart'); }

/* ===== 遠景用的簡化模型：把靠得很近的頂點併在一起 ===== */
function lite(g, key) {
  const K = 'lite' + key; if (geoCache[K]) return geoCache[K]; const P = g.attributes.position, C = g.attributes.color, I = g.index, n = I ? I.count : P.count; if (n / 3 < 260) return geoCache[K] = g; g.computeBoundingBox(); const sz = g.boundingBox.getSize(V3()), cell = clamp(Math.max(sz.x, sz.y, sz.z) / 17, .035, .12), id = new Map(), vs = [], idx = [], at = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.round(x / cell) + '_' + Math.round(y / cell) + '_' + Math.round(z / cell); let v = id.get(k); if (v === undefined) { v = vs.length; id.set(k, v); vs.push([0, 0, 0, 0]); } const q = vs[v]; q[0] += x; q[1] += y; q[2] += z; q[3]++; return v; }, T = [];
  for (let t = 0; t < n; t += 3) { const [a, b, c] = [0, 1, 2].map(k => I ? I.getX(t + k) : t + k), u = at(a), v = at(b), w = at(c); if (u !== v && v !== w && u !== w) T.push([u, v, w, a, b, c]); } if (T.length > n / 3 * .8) return geoCache[K] = g;
  const pos = [], nor = [], col = [], seen = new Set(), A = V3(), Bv = V3(), D = V3(), N = V3(), NN = g.attributes.normal; for (const [u, v, w, a, b, c] of T) { const k = [u, v, w].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); const p = [u, v, w].map(q => [vs[q][0] / vs[q][3], vs[q][1] / vs[q][3], vs[q][2] / vs[q][3]]); A.set(...p[0]); Bv.set(...p[1]).sub(A); D.set(...p[2]).sub(A); N.crossVectors(Bv, D); if (N.lengthSq() < 1e-9) continue; [a, b, c].forEach((q, i) => { pos.push(...p[i]); nor.push(NN.getX(q), NN.getY(q), NN.getZ(q)); col.push(C.getX(q), C.getY(q), C.getZ(q)); }); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geoCache[K] = r;
}

/* ===== 實例化繪製池 ===== */
const WHITE = new THREE.Color(1, 1, 1);
class Pool {
  constructor(parent, geo, mat, o = {}) { Object.assign(this, { parent, geo, mat, o, cap: 0, m: null }); }
  set(list) { const n = list.length; if (n > this.cap) { if (this.m) { this.parent.remove(this.m); this.m.dispose(); } this.cap = Math.ceil(n * 1.4) + 6; const m = this.m = new THREE.InstancedMesh(this.geo, this.mat, this.cap); m.frustumCulled = false; m.castShadow = this.o.cast !== false; m.receiveShadow = this.o.recv !== false; this.parent.add(m); } if (!this.m) return; list.forEach((e, i) => { this.m.setMatrixAt(i, e.m); this.m.setColorAt(i, e.c || WHITE); }); // 同一材質混用有色／無色的實例會畫錯，所以一律給顏色
    this.m.count = n; this.m.visible = n > 0; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const mat4 = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => M4().compose(V3(x, y, z), _q.clone().setFromEuler(_e.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V3(s, s, s) : V3(...s));
const Draw = {
  p: {}, pool(key, geo, mat = MAT_OUT, o, parent = World.out) { return this.p[key] || (this.p[key] = new Pool(parent, geo(), mat, o)); },
  group(pre, L) { for (const k in this.p) if (k.startsWith(pre) && !L[k]) this.p[k].set([]); },
  lists(pre, fill) { const L = {}; fill((key, geo, m, c, mat, o, parent) => { (L[key] || (L[key] = { l: [], a: [geo, mat, o, parent] })).l.push({ m, c }); return L[key].l.length - 1; }); for (const k in L) this.pool(k, ...L[k].a).set(L[k].l); this.group(pre, L); },
  treeM(o, wob = 0) { const h = hash2(o.x, o.z), y = heightAt(o.x, o.z), s = (.9 + h * .25) * [.4, .55, .78, 1][o.stump ? 3 : o.g]; return mat4(o.x, y, o.z, h * 6.28, s, 0, wob); },
  fx: 99, fz: 99, vx: 25, wide() { const c = Main.cam, d = Main.dist || 17; this.vx = Math.min(25, Math.tan(c.fov * Math.PI / 360) * c.aspect * (d * (Game.zoom > 1 ? 1.1 : 1.25) + 30) + 5); }, // 看得到的左右範圍，直式手機窄很多
  vis(o) { const F = Game.focus; return Math.abs(o.x - F.x) < this.vx && o.z - F.z < 14 && F.z - o.z < 40; }, // 只畫鏡頭附近的東西
  near() { this.wide(); this.fx = Game.focus.x; this.fz = Game.focus.z; this.trees(); this.rocks(); this.plants(); this.items(); this.furn(1); },
  tint: h => new THREE.Color().setHSL(.25, winter() && !Trip.on ? .08 : 0, 1).lerp(new THREE.Color(1.06, 1, .86), h * .6).multiplyScalar(.93 + h * .1),
  leaf(o, h) { if (Trip.on) return o.t === 'fruit' ? 'oak' : o.t; const m = month(); return o.t === 'fruit' ? 'oak' : o.t !== 'oak' ? o.t : (m === 3 || m === 4) && h < .6 ? 'oakP' : m === 10 || m === 11 ? ['oakR', 'oakO', 'oakY', 'oak'][Math.floor(h * 4)] : 'oak'; }, // 春天櫻花、秋天楓紅
  trees() {
    const F = Game.focus; this.lists('T:', add => { for (const o of Game.S.objs) if (o.k === 'tree') { o._key = null; if (!this.vis(o)) continue; if (o.stump) { add('T:stump', TREE.stump, this.treeM(o)); continue; } if (o.g === 0) { add('T:sprout', TREE.sprout, mat4(o.x, heightAt(o.x, o.z), o.z, 0, 1.2), null, MAT_GRASS); continue; } const h = hash2(o.z, o.x), g = this.leaf(o, h); o._key = 'T:' + g; o._i = add('T:' + g, () => TREE[g](), this.treeM(o), this.tint(h), MAT_TREE); if (this.hasFruit(o)) { const s = o.t === 'cactus' ? 1.1 : 1.45, a = hash2(o.x, o.z) * 6.28, y = heightAt(o.x, o.z), P = o.t === 'palm' || o.t === 'palm2' ? [] : o.t === 'cactus' ? [[.52, 1.66, .05], [-.47, 1.26, .08], [.05, 1.5, .24]] : [[.72, 1.5, .98], [-.82, 1.55, .86], [0, 2.1, 1.14]]; for (const [x, yy, z] of P) add('T:f' + o.f, () => low(() => GEO.fruit(o.f)), mat4(o.x + x, y + yy, o.z + z, a, s), null, MAT_OUT); } } });
  },
  hasFruit: o => o.f && o.g === 3 && !o.stump && dayN() - o.b >= 3,
  rocks() { this.lists('R:', add => { for (const o of Game.S.objs) if (!this.vis(o)) continue; else if (o.k === 'rock') add('R:r' + (o.v || ''), () => TREE.rockV(o.v || ''), mat4(o.x, heightAt(o.x, o.z) - .03, o.z, hash2(o.x, o.z) * 6.28, 1)); else if (o.k === 'dig') add('R:d', TREE.dig, mat4(o.x, heightAt(o.x, o.z), o.z), null, MAT, { cast: false }); else if (o.k === 'bottle') add('R:b', TREE.bottle, mat4(o.x, heightAt(o.x, o.z), o.z, 0, 1.25)); else if (o.k === 'gift') add('R:g', TREE.gift, mat4(o.x, heightAt(o.x, o.z), o.z, .3)); else if (o.k === 'crop') add('R:c' + o.id + o.g, () => low(() => GEO.crop(o.id, o.g)), mat4(o.x, heightAt(o.x, o.z), o.z, hash2(o.x, o.z) - .5, 1.05), o.w ? new THREE.Color(.8, .84, .9) : new THREE.Color(1, 1, 1)); }); },
  plants() { this.lists('P:', add => { for (const o of Game.S.objs) if (!this.vis(o)) continue; else if (o.k === 'weed') add('P:w', TREE.weed, mat4(o.x, heightAt(o.x, o.z), o.z, hash2(o.x, o.z) * 6, .8 + hash2(o.z, o.x) * .4), null, MAT_GRASS); else if (o.k === 'flower') { const [k, c] = o.id.split('_'), m = mat4(o.x, heightAt(o.x, o.z), o.z, hash2(o.x, o.z) * 1.2 - .6, [.62, .85, 1.3][o.g]); if (o.g === 0) { add('P:s', TREE.sprout, mat4(o.x, heightAt(o.x, o.z), o.z, 0, .7), null, MAT_GRASS); continue; } add('P:t' + k, () => low(() => GEO.flowerStem(k)), m, null, MAT_GRASS, { cast: false }); if (o.g === 2) { add('P:h' + k, () => low(() => GEO.flowerHead(k)), m, new THREE.Color(FCOL[c][1]).convertSRGBToLinear(), MAT_GRASS); if (k === 'cosmos' || k === 'lily') add('P:e' + k, () => low(() => GEO.flowerEye(k)), m, null, MAT_GRASS, { cast: false }); } if (o.w) add('P:drop', () => new Shape().ball(.035, .045, .035, .1, .34, .1, '#bff0ff', { shade: 0, seg: 6, ring: 5 }).ball(.03, .038, .03, -.1, .26, .13, '#bff0ff', { shade: 0, seg: 6, ring: 5 }).geo(), m, null, MAT, { cast: false }); } }); },
  items() { this.lists('I:', add => { for (const o of Game.S.objs) if (o.k === 'item' && this.vis(o)) add('I:' + o.id, () => low(() => GEO.item(o.id)), mat4(o.x, heightAt(o.x, o.z) + .02, o.z, hash2(o.x, o.z) * 6, o.id === 'zhi' ? 1.05 : 1.3), null, MAT); }); },
  furnM(o, x0 = 0) { const [x, z] = centerOf(o), f = ITEM[o.id]; return mat4(x + x0, x0 ? 0 : heightAt(x, z) + (f.o.flat ? .035 : 0), z, -o.r * Math.PI / 2); },
  far(o) { const F = Game.focus; return Math.abs(o.x - F.x) > 9.5 || F.z - o.z > 8.5 || o.z - F.z > 8; },
  furn(keep) { this.lists('F', add => { for (const o of Game.S.objs) if (o.k === 'furn' && this.vis(o)) { const far = this.far(o); add((far ? 'F~' : 'F:') + o.id, far ? () => lite(GEO.furn(o.id), o.id) : () => GEO.furn(o.id), this.furnM(o), null, MAT_OUT, { cast: !far && !ITEM[o.id].o.flat }); } }); if (!keep) World.dirty = true; },
  room() { this.lists('H:', add => { for (const o of Game.S.room) add('H:' + o.id, () => GEO.furn(o.id), this.furnM(o, 200), null, MAT, { cast: !ITEM[o.id].o.flat }, Room.g); }); World.dirty = true; },
  // 地面裝飾：草叢、小野花、碎石、睡蓮、蘆葦（跟著目前的地形重排）
  tufts() {
    const R = rng(TR.seed || 5), b = Trip.on ? Trip.b : null, dn = b ? b.tuft === undefined ? 1 : b.tuft : 1, l = [], f = [], p = [], lil = [], reed = [], cl = ['#ffffff', '#fff3a8', '#ffd0dd', '#d9ccff'].map(c => new THREE.Color(c).convertSRGBToLinear()), tc = b && dn && b.c.top !== '#74b957' ? new THREE.Color(b.c.top).convertSRGBToLinear().multiplyScalar(2.2) : null, ok = (x, z, m) => F0(x, z) > m && Math.abs(F1(x, z)) > m && pathF(x, z) < -.3 && !plotHit(x, z, -.2);
    for (let i = 0; i < 1700 && l.length < 420 * dn; i++) { const x = R() * 66 - 33, z = R() * 52 - 26; if (ok(x, z, .5)) l.push({ m: mat4(x, heightAt(x, z), z, R() * 6, .8 + R() * .7), c: tc || new THREE.Color(1, 1, 1) }); }
    if (dn >= 1) for (let i = 0; i < 340 && f.length < 210; i++) { const x = R() * 62 - 31, z = R() * 50 - 25, n = vnoise(x * .22 + 70, z * .22 + 31); if (n < .5 || !ok(x, z, .5)) continue; const c = cl[Math.floor(vnoise(x * .12, z * .12 + 60) * 5.5) % 4]; for (let j = 0; j < 3; j++) { const X = x + (R() - .5) * 1.3, Z = z + (R() - .5) * 1.1; if (ok(X, Z, .35)) f.push({ m: mat4(X, heightAt(X, Z) + .01, Z, R() * 6, .9 + R() * .8), c }); } }
    for (let i = 0; i < 700 && p.length < 90; i++) { const x = R() * 68 - 34, z = R() * 54 - 27, g = grassF(x, z), q = pathF(x, z); if (g > .4 && F0(x, z) > .3 && Math.abs(F1(x, z)) > .4 && (q > -.42 && q < -.05 || F1(x, z) < -.4 && F1(x, z) > -.9) || g < -.5 && g > -2.2 && R() < .2) p.push({ m: mat4(x, heightAt(x, z), z, R() * 6, .8 + R() * .9) }); }
    const q = TR.pond; if (q && !(b && (b.spring || b.oasis || b.snow))) for (let i = 0; i < 60; i++) { const a = R() * 6.28, r = R(), x = q.x + Math.cos(a) * q.a * .92 * r, z = q.z + Math.sin(a) * q.b * .92 * r; if (pondF(x, z) < -.7 && lil.length < 9 && !lil.some(e => Math.hypot(e.x - x, e.z - z) < 1)) lil.push({ x, z, m: mat4(x, WL + .02, z, a, 4.5 + R() * 2.5) }); }
    if (!b || dn >= 1) for (let i = 0; i < 400 && reed.length < 34; i++) { const x = R() * 60 - 30, z = R() * 50 - 24, g = F0(x, z); if (g < .06 && g > -.32 && grassF(x, z) > .6 && F1(x, z) < -.5 && bridgeAt(x, z) === null) reed.push({ m: mat4(x, -.35, z, R() * 6, 3 + R() * 2) }); }
    this.pool('G:t', TREE.tuft, MAT_GRASS, { cast: false }).set(l); this.pool('G:f', TREE.mini, MAT_GRASS, { cast: false }).set(f); this.pool('G:p', TREE.peb, MAT_OUT, { cast: false }).set(p); this.pool('G:l', () => propGeo('lily', 1)).set(lil); this.pool('G:r', () => propGeo('reed', 1), MAT_GRASS).set(reed);
  }
};
Game.refreshAll = () => { if (Main.cam) Draw.wide(); occupy(); Draw.trees(); Draw.rocks(); Draw.plants(); Draw.items(); Draw.furn(); Draw.room(); };

/* ===== 光暈（燈、窗戶） ===== */
const Glow = {
  init(scene) {
    const mk = flat => { const g = new THREE.PlaneGeometry(1, 1); if (flat) g.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: GLOW_TEX }, o: { value: 0 } }, vertexShader: `varying vec2 vUv; varying vec3 vC; attribute vec3 col; ${BEND_GLSL} void main(){ vUv=uv; vC=col; ${flat ? 'vec4 w=instanceMatrix*vec4(position,1.); w.y-=bendDrop(w.xyz); vec4 mv=viewMatrix*w;' : 'vec4 w=instanceMatrix*vec4(0.,0.,0.,1.); w.y-=bendDrop(w.xyz); vec4 mv=viewMatrix*w; mv.xy+=position.xy*length(instanceMatrix[0].xyz); mv.z+=.4;'} gl_Position=projectionMatrix*mv; }`, fragmentShader: 'varying vec2 vUv; varying vec3 vC; uniform sampler2D map; uniform float o; void main(){ gl_FragColor=vec4(vC*texture2D(map,vUv).a*o,1.); }' }); const x = new THREE.InstancedMesh(g, m, 160); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.setAttribute('col', new THREE.InstancedBufferAttribute(new Float32Array(480), 3)); x.frustumCulled = false; x.renderOrder = 5; scene.add(x); return x; };
    this.a = mk(true); this.b = mk(false); this.pl = [0, 1].map(() => { const l = new THREE.PointLight(0xffc27a, 0, 7, 1.6); scene.add(l); return l; });
  },
  rebuild() { const S = Game.S, L = this.L = []; if (Game.zone === 'in') { for (const o of S.room) { const f = ITEM[o.id].o; if (f.light && o.on !== 0) { const [x, z] = centerOf(o); L.push([200 + x, f.light, z, f.warm ? 1 : 1.2, 1]); } } } else { for (const g of World.glows) L.push([...g, 0]); for (const o of S.objs) if (o.k === 'furn') { const f = ITEM[o.id].o; if (f.light && o.on !== 0) { const [x, z] = centerOf(o); L.push([x, heightAt(x, z) + f.light, z, 1, 1]); } } if (month() === 12 && !Trip.on) L.push([-4.8, 1.7, 6.4, 1.8, 1]); }
    if (Game.zone === 'mus') { L.length = 0; for (const l of Museum.lamps) L.push(l); }
    L.length = Math.min(L.length, 150); L.forEach(([x, y, z, s], i) => { this.a.setMatrixAt(i, mat4(x, (indoor() ? 0 : heightAt(x, z)) + .05, z + (indoor() ? 0 : .2), 0, 5.2 * s)); this.b.setMatrixAt(i, mat4(x, y, z, 0, 2.1 * s)); this.a.geometry.attributes.col.setXYZ(i, .5, .32, .13); this.b.geometry.attributes.col.setXYZ(i, .62, .42, .19); }); for (const m of [this.a, this.b]) { m.count = L.length; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.col.needsUpdate = true; } },
  update(night) { const k = indoor() ? .35 + night * .4 : night, f = k * (1 + Math.sin(Game.t * 9) * .03); this.a.material.uniforms.o.value = f * .75; this.b.material.uniforms.o.value = f; const P = Player.pos, n = (this.L || []).map(l => [Math.hypot(l[0] - P.x, l[2] - P.z), l]).sort((a, b) => a[0] - b[0]); this.pl.forEach((l, i) => { const t = n[i]; if (t && k > .05 && t[0] < 14) { l.position.set(t[1][0], t[1][1] + .3, t[1][2] + .5); l.intensity = k * 1.1; } else l.intensity = 0; }); }
};

/* ===== 粒子與天氣 ===== */
const FXP = {
  l: [], init(scene) { this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 260); this.m.frustumCulled = false; this.m.setColorAt(0, new THREE.Color()); this.m.count = 0; scene.add(this.m); this.q = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false }), 90); this.q.material.opacity = .55; this.q.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vK;\nvoid main() { vK = abs(normalize(normalMatrix * normal).z);'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vK;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vK * vK * vK;'); }; this.q.frustumCulled = false; this.q.setColorAt(0, new THREE.Color()); this.q.count = 0; this.q.renderOrder = 6; scene.add(this.q); this.w = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }), 420); this.w.frustumCulled = false; scene.add(this.w); this.wp = Array.from({ length: 420 }, () => [rand(-13, 13), rand(0, 11), rand(-13, 9), rand(.7, 1.3)]); },
  add(x, y, z, o) { if (this.l.length < 255) this.l.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, s: .06, t: 0, d: .7, c: '#ffffff', ...o, col: new THREE.Color(o.c || '#ffffff').convertSRGBToLinear() }); },
  burst(x, y, z, n, o) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), v = (o.v || 1.4) * rand(.4, 1); this.add(x + rand(-1, 1) * (o.r || .1), y + rand(-1, 1) * (o.r || .1), z + rand(-1, 1) * (o.r || .1), { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(.5, 1) * (o.up || 1.6), g: o.g === undefined ? 4 : o.g, d: rand(.6, 1) * (o.d || .8), s: rand(.6, 1.2) * (o.s || .06), c: Array.isArray(o.c) ? pick(o.c) : o.c }); } },
  update(dt) {
    let i = 0, j = 0; this.l = this.l.filter(p => (p.t += dt) < p.d); for (const p of this.l) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.t / p.d, s = p.s * (k < .15 ? k / .15 : 1 - (k - .15) / .85); if (p.soft) { if (j < 90) { this.q.setMatrixAt(j, mat4(p.x, p.y, p.z, 0, Math.max(.001, s))); this.q.setColorAt(j++, p.col); } continue; } this.m.setMatrixAt(i, mat4(p.x, p.y, p.z, 0, Math.max(.001, s))); this.m.setColorAt(i++, p.col); } this.q.count = j; this.q.instanceMatrix.needsUpdate = true; if (this.q.instanceColor) this.q.instanceColor.needsUpdate = true; this.m.count = i; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
    const w = Game.weather, on = Game.zone === 'out' && !Player.star && (w === 'rain' || w === 'snow'); this.w.visible = on; if (on) { const f = Game.focus, snow = w === 'snow'; this.w.count = snow ? 260 : 420; this.wp.forEach((p, j) => { p[1] -= dt * (snow ? 1.3 : 13) * p[3]; if (snow) p[0] += Math.sin(Game.t * p[3] + j) * dt * .5; if (p[1] < -1) { p[1] = 11; p[0] = rand(-13, 13); p[2] = rand(-13, 9); } const X = ((p[0] - f.x) % 26 + 39) % 26 - 13 + f.x, Z = ((p[2] - f.z) % 22 + 33) % 22 - 13 + f.z; this.w.setMatrixAt(j, mat4(X, p[1] + f.y, Z, j, snow ? .062 * p[3] : [.014, .5, .014])); }); this.w.instanceMatrix.needsUpdate = true; }
  }
};

/* ===== 移動與碰撞 ===== */
function blocked(x, z, from, r = .28) {
  const S = Game.S; if (Game.zone === 'mus') return Museum.blocked(x - 400, z, r);
  if (Game.zone === 'in') { const n = HOUSES[S.house].room / 2; if (x < 200 - n + .25 || x > 200 + n - .25 || z < -n + .3 || z > n - .15) return true; const lx = x - 200; for (let i = Math.round(lx) - 1; i <= Math.round(lx) + 1; i++)for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++) { const o = Occ.room.get(kk(i, j)); if (o && ITEM[o.id].o.solid !== 0 && Math.abs(lx - i) < .42 + r * .7 && Math.abs(z - j) < .42 + r * .7) return true; } return false; }
  const h = heightAt(x, z); if (h < WL + .06) return true; if (Math.abs(h - heightAt(from.x, from.z)) > .42) return true;
  for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const k = heightAt(x + a, z + b); if (bridgeAt(x, z) === null && rampAt(x, z) === null && k - h > .8) return true; }
  if (bridgeAt(x, z) === null && F0(x, z) < .16 && grassF(x, z) > .3 && F1(x, z) < 0) return true;
  if (inBox(x, z, r * .8)) return true;
  for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++)for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++) { const o = Occ.solid.get(kk(i, j)); if (!o) continue; if (o.k === 'crop') { if (o.g > 1 && Math.hypot(x - i, z - j) < .12 + r) return true; } else if (o.k === 'tree') { if (o.g > 0 && Math.hypot(x - i, z - j) < .24 + r) return true; } else if (o.k === 'rock') { if (Math.hypot(x - i, z - j) < .42 + r) return true; } else if (o.k === 'gift') { if (Math.hypot(x - i, z - j) < .25 + r) return true; } else if (o.k === 'furn') { const f = ITEM[o.id].o; if (f.solid) { if (Math.hypot(x - i, z - j) < f.solid + r) return true; } else if (f.fence) { const v = o.r % 2; if (Math.abs(x - i) < (v ? .1 : .5) + r * .7 && Math.abs(z - j) < (v ? .5 : .1) + r * .7) return true; } else if (f.arch) { const w = dims(o), mid = w[0] === 3 ? [o.x + 1, o.z] : [o.x, o.z + 1]; if (i === mid[0] && j === mid[1]) continue; if (Math.hypot(x - i, z - j) < .3 + r) return true; } else if (Math.abs(x - i) < .42 + r * .7 && Math.abs(z - j) < .42 + r * .7) return true; } }
  if (!Trip.on && month() === 12 && Math.hypot(x + 4.8, z - 6.2) < .75 + r) return true;
  return false;
}
function stepMove(p, dx, dz) { let m = false; const f = { x: p.x, z: p.z }, stuck = blocked(p.x, p.z, f); if (!blocked(p.x + dx, p.z + dz, f) || stuck && !isWater(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; } if (dx && !blocked(p.x + dx, p.z, f)) { p.x += dx; m = true; } else if (dz && !blocked(p.x, p.z + dz, f)) { p.z += dz; m = true; } return m; }

/* ===== 玩家 ===== */
const TOOL = {
  rod: () => { const s = new Shape(); s.cyl(.028, .036, .55, 0, .1, 0, '#8a5a3c'); s.cyl(.01, .024, 1.5, 0, 1.1, 0, '#e2b36a'); s.cyl(.07, .07, .07, .06, .2, 0, '#e8695a', { r: [0, 0, Math.PI / 2] }); return s.geo(); },
  net: () => { const s = new Shape(); s.cyl(.028, .034, 1.35, 0, .5, 0, '#a37550'); s.tor(.33, .026, 0, 1.5, 0, '#e8695a'); s.add(new THREE.ConeGeometry(.32, .62, 14, 1, true), '#f4fbff', { p: [0, 1.5, -.3], r: [-Math.PI / 2, 0, 0], shade: .1 }); return s.geo(); },
  shovel: () => { const s = new Shape(); s.cyl(.03, .034, 1.1, 0, .4, 0, '#a37550'); s.box(.3, .4, .05, 0, 1.12, 0, '#9fb0bc'); s.add(new THREE.CylinderGeometry(.15, .15, .05, 14), '#9fb0bc', { p: [0, 1.32, 0], r: [Math.PI / 2, 0, 0] }); s.box(.24, .05, .05, 0, -.17, 0, '#e8695a'); return s.geo(); },
  axe: () => { const s = new Shape(); s.prop('axe', .95, { p: [0, -.25, 0] }); return s.geo(); },
  can: () => { const s = new Shape(); s.cyl(.2, .22, .34, 0, -.1, .12, '#4bb3a7', { seg: 14 }); s.cyl(.03, .045, .46, 0, 0, .46, '#4bb3a7', { r: [.95, 0, 0] }); s.cyl(.09, .04, .07, 0, .14, .64, '#ffd24a', { r: [.95, 0, 0] }); s.tor(.15, .026, 0, .1, .0, '#ffd24a', { r: [0, Math.PI / 2, 0] }); return s.geo(); },
};
const ROD_R = [1.85, 0, 0];
const tg = k => { const g = geoCache['tool' + k] || (geoCache['tool' + k] = TOOL[k]()); g.userData.tool = k; return g; };
const lookSpec = l => ({ hair: l.hair, hairColor: l.hc, skin: l.skin, body: l.body, color: l.color, accent: l.accent, acc: l.acc });
const Player = {
  pos: V3(-2, 0, 6), dir: 0, v: 0, init(scene) { this.a = new Actor(lookSpec(Game.S.look)); scene.add(this.a.root); const p = Game.S.pos; this.pos.set(p[0], heightAt(p[0], p[1]), p[1]); },
  update(dt) {
    const I = Game.input, a = this.a; let l = Math.hypot(I.x, I.z);
    if (l > .08) Tap.stop(); else if (Tap.path) { const t = Tap.step(dt); if (t) { l = t[2]; I.x = t[0]; I.z = t[1]; } }
    if (Game.busy || UI.open || Game.place || this.fish || this.seat || this.star || Photo.on || Deco.on) { if (l > .3 && this.seat && !UI.open && !Game.busy) this.stand(); l = 0; }
    if (l > .08) { const d = Math.atan2(I.x, I.z); this.dir += angDiff(this.dir, d) * Math.min(1, dt * 14); const run = l > .72 && !I.slow, sp = run ? 4.7 * (Life.buff('run') ? 1.25 : 1) : lerp(1.1, 2.4, clamp(l / .72)); this.v = lerp(this.v, sp, Math.min(1, dt * 10)); stepMove(this.pos, Math.sin(d) * this.v * dt, Math.cos(d) * this.v * dt); a.play(run ? 'run' : 'walk', { speed: run ? 1.15 : clamp(this.v / 1.7, .7, 1.5) }); this.run = run; this.st = (this.st || 0) + dt * this.v; if (this.st > (run ? 1.15 : .8)) { this.st = 0; const s = grassF(this.pos.x, this.pos.z) < 0 && Game.zone === 'out', w = indoor() || bridgeAt(this.pos.x, this.pos.z) !== null || rampAt(this.pos.x, this.pos.z) !== null; Sound.fx(w ? 'wood' : s ? 'sand' : 'step'); if (run && Game.zone === 'out') FXP.add(this.pos.x, this.pos.y + .06, this.pos.z, { vy: .4, s: .09, d: .4, c: s ? '#f6e6bd' : '#e6f4d0' }); } }
    else { this.v = 0; this.run = false; if (!Game.busy && !this.fish && !this.seat && !this.star && !Photo.on) a.play('idle'); }
    if (!this.seat) { const y = indoor() ? 0 : heightAt(this.pos.x, this.pos.z); this.pos.y = lerp(this.pos.y, y, Math.min(1, dt * 16)); }
    a.root.position.copy(this.pos); a.root.rotation.y = this.dir; a.update(dt);
  },
  face(x, z) { this.dir = Math.atan2(x - this.pos.x, z - this.pos.z); },
  sit(o) { const [x, z] = centerOf(o), f = ITEM[o.id], a = -o.r * Math.PI / 2, off = Game.zone === 'in' ? 200 : 0, [w] = [f.w]; const side = w > 1 ? clamp(((this.pos.x - off - x) * Math.cos(a) - (this.pos.z - z) * Math.sin(a)), -.4, .4) : 0; this.back = this.pos.clone(); const y0 = off ? 0 : heightAt(x, z); this.seat = o; this.pos.set(x + off + Math.cos(a) * side + Math.sin(a) * (f.o.bed ? 0 : .1), y0 + (f.o.bed ? .36 : f.o.seat - .3), z - Math.sin(a) * side + Math.cos(a) * (f.o.bed ? .55 : .1)); this.dir = a; this.a.hold(null); this.a.play(f.o.bed ? 'lie' : 'sit'); this.a.shut = !!f.o.bed; Sound.fx('place'); },
  stand() { if (!this.seat) return; this.pos.copy(this.back); this.seat = null; this.a.shut = false; this.a.play('idle'); },
};
// 播放一次性動作：t 秒時觸發效果，end 秒後解除鎖定
function act(clip, tool, t, fx, end, o = {}) { Game.busy = true; Player.a.hold(tool ? tg(tool) : null, o.hold); Player.a.play(clip, { once: true, force: true, speed: o.speed || 1 }); after(t, fx); after(end, () => { if (!o.keep) { Game.busy = false; Player.a.hold(null); Player.a.play('idle'); } }); }

/* ===== 居民 ===== */
const NPCS = [];
class Npc {
  constructor(id, i, at) { this.id = id; this.n = NPC[id]; this.i = i; const n = this.n; Shape.lod = .62; this.a = new Actor({ animal: n.a, body: n.body, color: n.color, accent: n.accent, scale: n.scale, scarf: n.scarf }); Shape.lod = 1; this.fixed = i < 0; const p = at ? at : id === 'he' ? [DOCK.x - .45, DOCK.z0 + 3.2] : id === 'tao' ? [B.shop.x + 1.2, B.shop.z + 2.6] : id === 'gui' ? [B.museum.x + 1.5, B.museum.z + 3.1] : id === 'aga' ? [PLAZA[0] - 2.3, PLAZA[1] - 2.2] : [PLOTS[i].x + rand(-1, 1), PLOTS[i].z + 2.6]; this.pos = V3(p[0], heightAt(...p), p[1]); this.home = p; this.dir = rand(-.6, .6); this.t = rand(1, 5); this.st = 'idle'; World.scene.add(this.a.root); const e = festival(), hat = Folk.today() === id ? 'party' : e && e.hat && id !== 'he' ? e.hat : null; if (hat) { const g = this.a.wear(hat, .1); g.scale(.92, .92, .92); this.a.attach(g, 'head'); } }
  update(dt) {
    const h = hourF(), sleep = !this.fixed && this.i > 1 && (h >= 23.5 || h < 6), P = Player.pos, d = Math.hypot(P.x - this.pos.x, P.z - this.pos.z); this.away = sleep && !this.talking; this.a.root.visible = Game.zone === 'out' && !this.away && d < 21 && Math.abs(P.x - this.pos.x) < Draw.vx + 1 || Game.mode === 'title' && !this.away; if (!this.a.root.visible) return; const cs = d < 12; if (cs !== this.cs) { this.cs = cs; for (const p of this.a.parts) if (p !== this.a.eyes) p.castShadow = cs; } if (this.mate) { this.dir += angDiff(this.dir, Math.atan2(this.mate.pos.x - this.pos.x, this.mate.pos.z - this.pos.z)) * Math.min(1, dt * 6); this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.dir; this.a.update(dt); return; }
    this.t -= dt; if (this.st === 'seat') { if (this.t < 0 && !this.talking) { this.pos.copy(this.bk); this.rest(); } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.dir; this.a.update(dt); if (this.sing && Math.random() < dt * 1.6) Life.note(this.pos); return; }
    if (this.talking) { this.dir += angDiff(this.dir, Math.atan2(P.x - this.pos.x, P.z - this.pos.z)) * Math.min(1, dt * 8); }
    else if (this.st === 'walk') { const dx = this.g[0] - this.pos.x, dz = this.g[1] - this.pos.z, l = Math.hypot(dx, dz), sp = this.n.type === '運動' ? 3.2 : 1.35; if (l < .25 || this.t < 0 || d < 1.1) this.rest(); else { this.dir += angDiff(this.dir, Math.atan2(dx, dz)) * Math.min(1, dt * 6); if (!stepMove(this.pos, dx / l * sp * dt, dz / l * sp * dt)) this.rest(); this.a.play(sp > 2 ? 'run' : 'walk', { speed: sp > 2 ? .95 : .9 }); } }
    else if (this.t < 0) { if (this.fixed) { this.t = rand(3, 7); this.a.play(pick(['idle', 'idle', 'interact']), { fade: .3 }); } else for (let i = 0; i < 8; i++) { const c = Math.random() < .45 ? PLAZA : this.home, g = [c[0] + rand(-6, 6), c[1] + rand(-4, 6)]; if (F0(...g) > .6 && !inBox(...g, .5) && Math.hypot(g[0] - this.pos.x, g[1] - this.pos.z) < 13 && Math.abs(heightAt(...g) - this.pos.y) < .3) { this.g = g; this.st = 'walk'; this.t = 12; break; } } if (this.st !== 'walk') this.t = 2; }
    if (this.st === 'idle' && !this.talking && d < 2.6) this.dir += angDiff(this.dir, Math.atan2(P.x - this.pos.x, P.z - this.pos.z)) * Math.min(1, dt * 3);
    if (this.sing && Math.random() < dt * 1.6) Life.note(this.pos); this.pos.y = lerp(this.pos.y, heightAt(this.pos.x, this.pos.z), Math.min(1, dt * 12)); this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.dir; this.a.update(dt);
  }
  // 停下來時找點事做：坐長椅、澆花、唱歌、坐地上
  rest() {
    this.st = 'idle'; this.t = rand(3, 8); this.a.hold(null); this.sing = false; const near = (f, r) => Game.S.objs.find(o => f(o) && Math.hypot(centerOf(o)[0] - this.pos.x, centerOf(o)[1] - this.pos.z) < r), r = Math.random(), h = hourF();
    if (r < .5) { const o = near(o => o.k === 'furn' && ITEM[o.id].o.seat && !NPCS.some(n => n.on === o) && Player.seat !== o, 3.2); if (o) { const [x, z] = centerOf(o), a = -o.r * Math.PI / 2; this.on = o; this.bk = this.pos.clone(); this.pos.set(x + Math.sin(a) * .1, heightAt(x, z) + ITEM[o.id].o.seat - .3, z + Math.cos(a) * .1); this.dir = a; this.st = 'seat'; this.t = rand(12, 26); this.a.play('sit', { fade: .2 }); return; } } this.on = null;
    if (r < .72) { const o = near(o => o.k === 'flower' || o.k === 'crop', 1.5); if (o) { this.dir = Math.atan2(o.x - this.pos.x, o.z - this.pos.z); this.a.hold(tg('can')); this.a.play('use', { fade: .2 }); this.t = 3; if (!o.w && Math.random() < .3) { o.w = 1; Draw.plants(); Draw.rocks(); } return; } }
    if (r > .86 && (h > 17 || h < 2 || this.n.type === '元氣')) { this.sing = true; this.a.play('cheer', { fade: .25, speed: .6 }); this.t = rand(5, 9); return; }
    this.a.play(r < .3 ? 'sitfloor' : 'idle', { fade: .25 });
  }
}
function spawnNPCs() { Folk.m = null; for (const n of NPCS) { n.gone = 1; if (n.tag) n.tag.e.remove(); n.a.dispose(); } NPCS.length = 0; if (Trip.on) { if (Trip.st || !Trip.poi) return; const p = TR.piers[0], c = Trip.poi.camp; NPCS.push(new Npc('he', -4, [p.x - .45, p.z0 + 2.6])); if (c) NPCS.push(new Npc(c.id, -5, [c.x, c.z + .3])); return; } NPCS.push(new Npc('he', -4)); NPCS.push(new Npc('tao', -1), new Npc('gui', -2)); Game.S.villagers.forEach((v, i) => NPCS.push(new Npc(v, i))); if (Life.merchant()) NPCS.push(new Npc('aga', -3)); }

/* ===== 魚影與釣魚 ===== */
const Fishes = {
  l: [], init() { const s = new Shape(); s.ball(.42, .04, .17, 0, 0, 0, '#12384a', { shade: 0 }); s.ball(.16, .04, .15, -.48, 0, 0, '#12384a', { shade: 0 }); this.g = s.geo(); this.m = new THREE.MeshBasicMaterial({ color: 0x0b3040, transparent: true, opacity: .5, depthWrite: false }); const b = new Shape(); b.ball(.075, .075, .075, 0, 0, 0, '#ffffff'); b.ball(.078, .045, .078, 0, .035, 0, '#ff5a4a'); b.cyl(.008, .008, .1, 0, .1, 0, '#ff5a4a'); this.bob = new THREE.Mesh(b.geo(), MAT); this.bob.visible = false; World.out.add(this.bob); this.line = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .016, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 12); this.line.frustumCulled = false; this.line.visible = false; World.out.add(this.line); },
  choose(z) { const h = hourF(), wet = (Game.weather === 'rain' ? .6 : 1) * (Life.buff('fish') ? .62 : 1), L = FISH.filter(f => f.z.includes(z) && inHours(h, f.h) && (!f.isle || Trip.on && f.isle === Trip.key)); let t = 0; const w = L.map(f => t += Math.pow(f.w, wet) * (f.isle ? 2.6 : 1)), r = Math.random() * t; return L[w.findIndex(x => r < x)]; },
  spawn(near) { const P = Player.pos; for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), r = near ? rand(2, 7) : rand(6, 15), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (this.ok(x, z)) { const f = this.choose(zoneOf(x, z)); if (!f) return; const s = clamp(.55 + Math.log10(f.cm[1]) * .42 - .25, .55, 1.6), m = new THREE.Mesh(this.g, this.m); m.scale.setScalar(s); m.renderOrder = 1; World.out.add(m); this.l.push({ f, m, x, z, a: rand(0, 6), t: 0, s, zone: zoneOf(x, z) }); return; } } },
  ok: (x, z) => bedAt(x, z) < WL - .38 && F0(x, z) < -.45 && F1(x, z) < 0 && bridgeAt(x, z) === null && !(Trip.on && Trip.b && Trip.b.spring && pondF(x, z) < 1),
  kill(f) { World.out.remove(f.m); this.l.splice(this.l.indexOf(f), 1); },
  update(dt) {
    const P = Player.pos, F = Player.fish; if (Game.zone === 'out') { for (const f of [...this.l]) if (Math.hypot(f.x - P.x, f.z - P.z) > 20) this.kill(f); if (this.l.length < 9 && Math.random() < dt * 3) this.spawn(); }
    for (const f of this.l) { f.t -= dt; if (F && F.f === f) { const d = Math.hypot(F.x - f.x, F.z - f.z), g = Math.atan2(-(F.z - f.z), F.x - f.x); f.a += angDiff(f.a, g) * Math.min(1, dt * 5); const want = .5 * f.s; if (d > want + .04) { const v = Math.min(1, (d - want) * 2) * 1.1; f.x += Math.cos(f.a) * v * dt; f.z -= Math.sin(f.a) * v * dt; } } else { if (f.t < 0) { f.t = rand(1.5, 4); f.go = Math.random() < .65; f.ta = f.a + rand(-1.4, 1.4); } if (f.ta !== undefined) f.a += angDiff(f.a, f.ta) * Math.min(1, dt * 2); if (f.go) { const x = f.x + Math.cos(f.a) * .5 * dt, z = f.z - Math.sin(f.a) * .5 * dt; if (this.ok(x + Math.cos(f.a) * .5, z - Math.sin(f.a) * .5)) { f.x = x; f.z = z; } else f.ta = f.a + Math.PI * .8; } } f.m.position.set(f.x, WL - .02, f.z); f.m.rotation.y = f.a + Math.sin(Game.t * 6 + f.s * 9) * .08; }
    if (F) this.fishing(dt, F);
  },
  target() { const P = Player.pos; for (const d of [2.7, 2.2, 3.2, 1.7]) for (const o of [0, .35, -.35]) { const x = P.x + Math.sin(Player.dir + o) * d, z = P.z + Math.cos(Player.dir + o) * d; if (isWater(x, z) && bedAt(x, z) < WL - .3 && F0(x, z) < -.2 && !(Trip.on && Trip.b.spring && pondF(x, z) < .3)) return [x, z]; } return null; },
  cast() { const t = this.target(); if (!t) return; Player.face(...t); const F = Player.fish = { x: t[0], z: t[1], st: 'cast', t: 0, n: 0 }; Player.a.hold(tg('rod'), { r: ROD_R }); Player.a.play('throw', { once: true, force: true, speed: 1.3 }); Sound.fx('cast'); after(.75, () => { if (Player.fish !== F) return; F.st = 'wait'; F.t = rand(1.2, 3) * (Life.buff('fish') ? .35 : 1); this.bob.visible = this.line.visible = true; Player.a.play('aim', { fade: .25 }); Sound.fx('plop'); FXP.burst(F.x, WL + .05, F.z, 7, { c: '#ffffff', v: .8, up: 1.6, s: .045, d: .5 }); if (!this.l.some(f => Math.hypot(f.x - F.x, f.z - F.z) < 5)) this.spawn(true); }); UI.act(); },
  fishing(dt, F) {
    F.t -= dt; let y = WL + .05 + Math.sin(Game.t * 2.4) * .018; F.dip = Math.max(0, (F.dip || 0) - dt * 3.2);
    if (F.st === 'wait' && F.t < 0) { let b = null, bd = 6.5; for (const f of this.l) { const d = Math.hypot(f.x - F.x, f.z - F.z); if (d < bd) { bd = d; b = f; } } if (!b) { this.spawn(true); F.t = 1; } else { F.f = b; F.st = 'come'; F.left = 1 + Math.floor(Math.random() * 4); } }
    else if (F.st === 'come') { if (Math.hypot(F.f.x - F.x, F.f.z - F.z) < .5 * F.f.s + .12) { F.st = 'nib'; F.t = rand(.5, 1.1); } }
    else if (F.st === 'nib' && F.t < 0) { if (F.left-- > 0) { F.dip = .5; Sound.fx('nib'); F.t = rand(.55, 1.4); FXP.burst(F.x, WL + .04, F.z, 2, { c: '#ffffff', v: .4, up: .6, s: .03, d: .4 }); } else { F.st = 'bite'; F.t = F.f.f.w < 2 ? .85 : F.f.f.w < 5 ? 1.05 : 1.3; Sound.fx('bite'); UI.alert('!'); UI.act(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } FXP.burst(F.x, WL + .05, F.z, 14, { c: ['#ffffff', '#c9f4ff'], v: 1.3, up: 2.4, s: .055, d: .6 }); } }
    else if (F.st === 'bite') { F.dip = 1; if (F.t < 0) { this.end(); this.kill(F.f); Sound.fx('sad'); UI.toast('魚跑掉了……浮標整個沉下去再拉！'); return; } }
    y -= F.dip * .26; this.bob.position.set(F.x, y, F.z);
    if (this.line.visible && Player.a.tool) { const tip = Player.a.tool.localToWorld(V3(0, 1.85, 0)), at = i => { const t = i / 12; return V3(lerp(tip.x, F.x, t), lerp(tip.y, y + .12, t) - Math.sin(t * Math.PI) * (F.st === 'bite' ? .02 : .34), lerp(tip.z, F.z, t)); }; for (let i = 0; i < 12; i++) { const a = at(i), b = at(i + 1), m = M4().lookAt(b, a, V3(0, 1, 0)); m.scale(V3(1, 1, a.distanceTo(b))); m.setPosition(a.add(b).multiplyScalar(.5)); this.line.setMatrixAt(i, m); } this.line.instanceMatrix.needsUpdate = true; }
  },
  pull() { const F = Player.fish; if (!F || F.st === 'cast') return; if (F.st === 'bite') { const f = F.f.f; this.kill(F.f); FXP.burst(F.x, WL + .1, F.z, 24, { c: ['#ffffff', '#c9f4ff'], v: 1.8, up: 3.4, s: .07, d: .8 }); Sound.fx('splash'); this.end(); const cm = Math.round(rand(f.cm[0], f.cm[1])); stat('fish'); getItem(f.id, cm); } else { if (F.f) { const g = F.f; this.end(); this.kill(g); UI.toast('太早拉了，魚嚇跑了。'); } else this.end(); Sound.fx('swish'); } },
  end() { Player.fish = null; this.bob.visible = this.line.visible = false; Player.a.hold(null); Player.a.play('idle'); UI.act(); }
};
// 展示獲得的東西
function getItem(id, cm) {
  const S = Game.S, i = ITEM[id], c = S.caught[id] || { n: 0, m: 0 }, first = !c.n; c.n++; const rec = cm && cm > c.m && !first; if (cm) c.m = Math.max(c.m, cm); S.caught[id] = c; addItem(id); if (i.cat === 'fish' || i.cat === 'bug') S.last = { n: i.n, c: i.cat }; Contest.add(i, cm);
  Game.busy = true; Player.dir = 0; Player.a.hold(null); Player.a.play('raise', { once: true, force: true, speed: 1.4 }); Game.close = 1; const g = GEO.item(id); g.computeBoundingSphere(); const m = new THREE.Mesh(g, MAT2), s = .42 / g.boundingSphere.radius, ce = g.boundingSphere.center; m.scale.setScalar(s); m.castShadow = true; World.scene.add(m); Game.show = { m, s, ce, r: i.cat === 'fish' ? -.35 : .2 };
  after(.35, () => { Sound.fx(i.w && i.w < 3 || id === 'jin' ? 'big' : 'win'); FXP.burst(Player.pos.x, Player.pos.y + 1.9, Player.pos.z, 16, { c: ['#ffe98a', '#ffffff', '#ffb3a0'], v: 1.5, up: 1.6, s: .05, d: .9 }); UI.gotCard(i, cm, first, rec, () => { World.scene.remove(m); Game.show = null; Game.close = 0; Game.busy = false; Player.a.play('idle'); }); });
}

/* ===== 昆蟲 ===== */
const Bugs = {
  l: [], choose(at) { const h = hourF(), L = BUGS.filter(b => b.at === at && inHours(h, b.h) && (!b.isle || Trip.on && b.isle === Trip.key) && !(winter() && !Trip.on && Math.random() < .25)); let t = 0; const w = L.map(b => t += b.w * (b.isle ? 3 : 1)), r = Math.random() * t; return L[w.findIndex(x => r < x)]; },
  spawn() {
    if (Game.weather === 'rain' && Math.random() < .7) return; const S = Game.S, P = Player.pos, near = o => { const d = Math.hypot(o.x - P.x, o.z - P.z); return d > 5 && d < 15 && Math.abs(heightAt(o.x, o.z) - P.y) < 3; }, at = pick(['air', 'air', 'tree', 'gnd', 'water', 'flower']); let x, y, z, o; if (this.l.filter(b => b.b.at === at).length >= 3) return;
    if (at === 'tree') { o = pick(S.objs.filter(o => o.k === 'tree' && o.g === 3 && !o.stump && near(o)) || []); if (!o || this.l.some(b => b.o === o)) return; const r = .3; x = o.x; z = o.z + r; y = heightAt(o.x, o.z) + .95; } else if (at === 'flower' || at === 'air' && Math.random() < .6) { o = pick(S.objs.filter(o => o.k === 'flower' && o.g === 2 && near(o)) || []); if (!o) return; x = o.x; z = o.z; y = heightAt(x, z) + (at === 'air' ? 1 : .52); } else { let ok = 0; for (let i = 0; i < 20 && !ok; i++) { const a = rand(0, 6.28), r = rand(5, 13); x = P.x + Math.cos(a) * r; z = P.z + Math.sin(a) * r; const f = F0(x, z); ok = at === 'water' ? f < .9 && f > .1 && grassF(x, z) > 1 && F1(x, z) < -.5 : f > .6 && !inBox(x, z, .5) && !Occ.solid.has(kk(Math.round(x), Math.round(z))); } if (!ok) return; y = heightAt(x, z) + (at === 'gnd' ? .02 : .85); }
    const b = this.choose(at); if (!b) return; const g = new THREE.Group(), m = b.m; let w; if (m.k === 'bf') { w = [-1, 1].map(q => { const e = new THREE.Mesh(geoCache['w' + b.id + q] || (geoCache['w' + b.id + q] = GEO.wing(m, q)), MAT2); g.add(e); return e; }); g.add(new THREE.Mesh(geoCache['b' + b.id] || (geoCache['b' + b.id] = GEO.bugBody(m)), MAT)); } else g.add(new THREE.Mesh(geoCache['g' + b.id] || (geoCache['g' + b.id] = GEO.bug(m)), MAT2)); if (m.k === 'fly') { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xe6ff6a, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.7); g.add(s); g.glow = s; }
    g.scale.setScalar(1.35); g.traverse(q => { q.castShadow = !!q.geometry && !q.isSprite; }); if (at === 'tree') g.rotation.set(-Math.PI / 2, 0, 0); World.out.add(g); this.l.push({ b, g, w, o, x, y, z, hx: x, hz: z, a: rand(0, 6), t: 0, ph: rand(0, 9) });
  },
  kill(b) { World.out.remove(b.g); const i = this.l.indexOf(b); if (i >= 0) this.l.splice(i, 1); },
  update(dt) {
    if (Game.zone !== 'out') return; const P = Player.pos; if (this.l.length < 8 && Math.random() < dt * 1.2) this.spawn();
    for (const b of [...this.l]) {
      const d = Math.hypot(b.x - P.x, b.z - P.z), g = b.g, k = b.b.m.k, fl = b.b.at === 'air' || b.b.at === 'water'; if (d > 19) { this.kill(b); continue; }
      if (!b.fly && Game.mode === 'play' && (Player.run && d < (fl ? 1.7 : 2.5) * (Life.buff('bug') ? .5 : 1) || !Player.run && Player.v > 1.9 && d < 1.0 && !fl)) { b.fly = .001; b.a = Math.atan2(b.x - P.x, b.z - P.z); if (d < 3) UI.toast('蟲子嚇跑了！輕推搖桿慢慢走過去。', null, 'bugrun'); }
      if (b.fly) { b.fly += dt; b.x += Math.sin(b.a) * dt * 4; b.z += Math.cos(b.a) * dt * 4; b.y += dt * 2.6; g.rotation.set(0, b.a, 0); if (b.fly > 2.2) { this.kill(b); continue; } }
      else if (fl) { b.t -= dt; if (b.t < 0) { b.t = rand(.6, 2.2); b.ta = Math.atan2(b.hx + rand(-2, 2) - b.x, b.hz + rand(-2, 2) - b.z); b.sp = k === 'dr' ? (Math.random() < .5 ? 0 : 2.2) : rand(.3, .9); } b.a += angDiff(b.a, b.ta) * Math.min(1, dt * 4); b.x += Math.sin(b.a) * b.sp * dt; b.z += Math.cos(b.a) * b.sp * dt; g.rotation.y = b.a; }
      else if (k === 'cr') { b.t -= dt; if (b.t < 0) { b.t = rand(1.5, 4); b.h = .4; b.a = rand(0, 6.28); g.rotation.y = b.a; } if (b.h > 0) { b.h -= dt; b.x += Math.sin(b.a) * dt * .9; b.z += Math.cos(b.a) * dt * .9; } }
      const f = b.fly || fl; if (b.w) { const s = Math.sin(Game.t * (b.b.m.moth ? 9 : 15) + b.ph) * .8 * (f ? 1 : .15) + .3; b.w[0].rotation.z = -s; b.w[1].rotation.z = s; } if (b.g.glow) b.g.glow.material.opacity = .35 + .65 * Math.max(0, Math.sin(Game.t * 2.2 + b.ph));
      g.position.set(b.x, b.y + (fl && !b.fly ? Math.sin(Game.t * 2.3 + b.ph) * .16 : 0) + (b.h > 0 ? Math.sin(b.h / .4 * Math.PI) * .3 : 0), b.z);
    }
  },
  near(r) { const P = Player.pos; let best = null, bd = r; for (const b of this.l) { if (b.fly) continue; const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(Player.dir, Math.atan2(dx, dz))); if (d < bd && (a < 1.15 || d < .7) && Math.abs(b.y - P.y) < 2.6) { bd = d; best = b; } } return best; },
  swing(b) { Player.face(b.x, b.z); act('swing', 'net', .38, () => { Sound.fx('swish'); const x = Player.pos.x + Math.sin(Player.dir) * 1.05, z = Player.pos.z + Math.cos(Player.dir) * 1.05; let hit = null, hd = 1.2; for (const q of this.l) { const d = Math.hypot(q.x - x, q.z - z); if (d < hd && !(q.fly > .35)) { hd = d; hit = q; } } if (hit) { this.kill(hit); stat('bug'); after(.35, () => getItem(hit.b.id)); } else { b.fly = b.fly || .001; b.a = Player.dir; } }, .72, { speed: 1.35, hold: { r: [.2, 0, 0] } }); }
};
