'use strict';
/* ===== 連線：玩家互連（P2P），客人搭船來玩 ===== */
const SITE = 'https://wfsh20406-ops.github.io/manmanisland/'; // 連線版的網址（Claude 版的選單會指過去）
const hasOwn = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
const cleanName = (s, n, d) => (typeof s === 'string' ? s : '').replace(/[<>&"'`\\\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) || d;
const cleanText = (s, n) => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanLook = l => { const o = {}; for (const k in Look.D) { const v = Look.D[k].map(q => Array.isArray(q) ? q[0] : q); o[k] = l && v.includes(l[k]) ? l[k] : v[0]; } return o; };
/* 別人傳來的資料一律當成不可信：只留認得的欄位和數值 */
const int = (v, a, b, d = 0) => Math.round(num(v, a, b, d));
function cleanObj(o, inn) {
  if (!o || typeof o !== 'object') return null; const R = inn ? 6 : 40, x = int(o.x, -R, R, NaN), z = int(o.z, -R, R, NaN), q = { k: o.k, x, z }; if (isNaN(x) || isNaN(z)) return null; const it = hasOwn(ITEM, o.id) ? ITEM[o.id] : null;
  if (o.k === 'furn') { if (!it || it.cat !== 'furn') return null; q.id = o.id; q.r = int(o.r, 0, 3); if (o.on === 0) q.on = 0; else if (o.on) q.on = 1; return q; } if (inn) return null;
  switch (o.k) {
    case 'item': if (!it) return null; q.id = o.id; return q;
    case 'dig': case 'bottle': case 'gift': case 'weed': return q;
    case 'crop': if (!it || it.cat !== 'veg') return null; q.id = o.id; q.g = int(o.g, 0, 3); q.w = o.w ? 1 : 0; return q;
    case 'flower': { const [a, b] = String(o.id).split('_'); if (!hasOwn(FKIND, a) || !hasOwn(FCOL, b)) return null; q.id = a + '_' + b; q.g = int(o.g, 0, 2); q.w = o.w ? 1 : 0; return q; }
    case 'rock': q.h = int(o.h, 0, 9); return q;
    case 'tree': if (!['oak', 'pine', 'fruit', 'palm'].includes(o.t)) return null; q.t = o.t; if (o.t === 'fruit' || o.t === 'palm') q.f = it0(o.f); q.g = int(o.g, 0, 3); q.b = int(o.b, -99, 1e6); q.c = int(o.c, 0, 9); q.stump = o.stump ? 1 : 0; return q;
  } return null;
}
const it0 = f => hasOwn(ITEM, f) && ITEM[f].cat === 'fruit' ? f : 'pingguo';
const flags = (o, ok) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 300)) if (hasOwn(ok, k) && o[k]) r[k] = 1; return r; };
function cleanIsle(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.objs)) return null;
  return { objs: d.objs.slice(0, 1600).map(o => cleanObj(o)).filter(Boolean), room: (Array.isArray(d.room) ? d.room : []).slice(0, 200).map(o => cleanObj(o, true)).filter(Boolean), works: flags(d.works, WORKS), villagers: [...new Set(Array.isArray(d.villagers) ? d.villagers : [])].filter(v => hasOwn(CHAT, v) && hasOwn(NPC, v)).slice(0, PLOTS.length), house: int(d.house, 0, HOUSES.length - 1), island: cleanName(d.island, 10, '小島'), fruit: it0(d.fruit), donate: flags(d.donate, ITEM), tiles: cleanTiles(d.tiles), lay: cleanLay(d.lay), wall: int(d.wall, 0, PAPER.length - 1), floor: int(d.floor, 0, FLOOR.length - 1) };
}

/* 探險島的內容 */
const TTREE = ['oak', 'pine', 'fruit', 'palm', 'palm2', 'oakV', 'oakP', 'bamboo', 'cactus', 'dead', 'crystal'], TROCK = ['', 'sand', 'lava', 'crystal', 'ice'];
const cleanTrip = o => { if (!o || typeof o !== 'object') return null; if (o.k === 'tree') { const x = int(o.x, -40, 40, NaN), z = int(o.z, -40, 40, NaN); if (isNaN(x) || isNaN(z) || !TTREE.includes(o.t)) return null; return { k: 'tree', t: o.t, f: o.f === undefined ? undefined : it0(o.f), x, z, g: 3, b: o.f ? -9 : 0 }; } const q = cleanObj(o); if (q && o.k === 'rock') q.v = TROCK.includes(o.v) ? o.v : ''; return q && q.k !== 'furn' ? q : null; };
function cleanLand(d) {
  if (!d || !hasOwn(BIOME, d.k) || !Array.isArray(d.objs) || !d.poi || typeof d.poi !== 'object') return null; const pt = (p, r, e) => p && typeof p === 'object' ? { x: num(p.x, -30, 30), z: num(p.z, -30, 30), r, ...e } : undefined, P = {}, q = d.poi; if (q.gold) P.gold = pt(q.gold, 1.2, { done: q.gold.done ? 1 : 0 }); if (q.puz) P.puz = pt(q.puz, 3.6, { lv: 0, done: q.puz.done ? 1 : 0 }); if (q.camp && hasOwn(NPC, q.camp.id)) P.camp = pt(q.camp, 3.2, { id: q.camp.id }); if (Array.isArray(q.cols)) P.cols = q.cols.slice(0, 12).map(c => [num(c && c[0], -30, 30), num(c && c[1], -30, 30)]); if (Array.isArray(q.arch)) P.arch = [num(q.arch[0], -30, 30), num(q.arch[1], -30, 30)];
  return { k: d.k, seed: int(d.seed, 0, 2e9), wx: hasOwn(WNAME, d.wx) ? d.wx : 'sun', objs: d.objs.slice(0, 500).map(cleanTrip).filter(Boolean), poi: P };
}

/* ----- 其他玩家的分身 ----- */
const ZONES = ['out', 'in', 'mus', 'trip', 'sea'], SEAT = [[.38, 1.05], [-.4, -.35], [.42, -.45]];
class Peer {
  constructor(id, uid) { this.id = id; this.uid = uid; this.n = '？'; this.host = false; this.pos = V3(DOCK.x, .1, DOCK.z0 + 3); this.dir = 0; this.zone = 'out'; this.b = []; this.seq = -1; this.last = 0; this.gifts = []; this.tag = Net.tag(''); }
  look(l) { const s = JSON.stringify(l); if (s === this.ls) return; this.ls = s; if (this.a) this.a.dress(lookSpec(l)); else { this.a = new Actor(lookSpec(l)); World.scene.add(this.a.root); this.a.root.visible = false; } }
  // 收到位置：存起來晚一點點播放，網路忽快忽慢也不會抖
  got(m) {
    if (!Array.isArray(m)) return; const t = performance.now(), s = { t, x: num(m[0], -500, 500), y: num(m[1], -3, 20), z: num(m[2], -60, 60), d: num(m[3], -1e4, 1e4) }, zone = ZONES[int(m[5], 0, 4)], L = this.b[this.b.length - 1]; if (zone !== this.zone || L && Math.hypot(L.x - s.x, L.z - s.z) > 7) { this.b = []; this.zone = zone; this.pos.set(s.x, s.y, s.z); this.dir = s.d; } else if (L && t - L.t > 260) this.b.push({ ...L, t: t - 125 }); this.b.push(s); if (this.b.length > 20) this.b.shift();
    if (!this.a) return; const clip = hasOwn(CLIPS, m[4]) ? m[4] : 'idle', seq = int(m[6], 0, 1e9), sp = num(m[7], .3, 3, 1); if (clip !== this.a.cur || seq !== this.seq) { this.a.play(clip, { force: seq !== this.seq && !!m[8], once: !!m[8], speed: sp }); this.seq = seq; } const T = hasOwn(TOOL, m[9]) ? m[9] : ''; if (T !== this.tool) { this.tool = T; this.a.hold(T ? tg(T) : null); } this.a.shut = !!m[10];
  }
  update(dt) {
    if (Trip.st && this.zone === 'sea' && this.a) { const bt = Trip.boat.position, s = SEAT[this.si || 0]; this.pos.set(s[0], bt.y - .22, bt.z + s[1]); this.vis = true; this.a.root.visible = true; if (this.a.cur !== 'sit') this.a.play('sit', { fade: 0 }); this.a.root.position.copy(this.pos); this.a.root.rotation.y = Math.PI + .4; this.a.update(dt); Net.put(this.tag, this.pos, true); return; }
    const b = this.b, rt = performance.now() - 170; while (b.length > 2 && b[1].t <= rt) b.shift(); if (b.length) { const p = b[0], q = b[1] || p, k = q === p ? 1 : clamp((rt - p.t) / (q.t - p.t)); this.pos.set(lerp(p.x, q.x, k), lerp(p.y, q.y, k), lerp(p.z, q.z, k)); this.dir += angDiff(this.dir, p.d + angDiff(p.d, q.d) * k) * Math.min(1, dt * 14); }
    if (!this.a) return; const v = this.vis = this.zone === Net.zone() && this.zone !== 'sea' && Math.hypot(this.pos.x - Player.pos.x, this.pos.z - Player.pos.z) < 30; this.a.root.visible = v; if (v) { this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.dir; this.a.update(dt); } Net.put(this.tag, this.pos, v);
  }
  dispose() { if (this.a) this.a.dispose(); this.tag.e.remove(); }
}

const Net = {
  VER: 2, tripD: null, stale: 0, room: null, host: false, st: 'off', code: '', own: null, isle: null, peers: new Map(), ban: new Set(), pend: new Map(), seen: new Set(), pending: '', note: '',
  zone: () => Trip.st ? 'sea' : Trip.on ? 'trip' : Game.zone, crew() { return this.list().filter(p => p.zone === 'trip' || p.zone === 'sea'); },
  can: () => typeof P2P !== 'undefined' && !!window.RTCPeerConnection && !(window.claude && window.claude.use),
  code6() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint32Array(6)); return [...r].map(v => A[v % A.length]).join(''); },
  norm: s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6),
  link() { return location.origin + location.pathname + '#room=' + this.code; },
  list() { return [...this.peers.values()].filter(p => p.a); },
  /* ----- 開房／加入／結束 ----- */
  start(host, code) {
    if (!this.can() || Game.mode !== 'play') return; if (this.room) this.close(); if (Trip.on) { this.note = '出海探險時不能連線，先回到本島吧。'; return this.draw(); } if (Contest.on) { this.note = '比賽還在進行，比完再連線吧。'; return this.draw(); }
    this.host = host; this.code = code; this.st = host ? 'open' : 'join'; this.note = ''; this.t0 = performance.now(); this.hid = null; this.sent = ''; this.env = ''; this.ls = JSON.stringify(Game.S.look); this.me = this.me || this.tag('me'); const r = this.room = P2P.joinRoom({ appId: 'manmanisland.wfsh', password: 'isle-' + code, maxUsers: 4, ...(window.P2P_CFG || {}) }, 'isle-' + code), A = this.A = {}; for (const k of ['hi', 'isle', 'env', 'p', 'say', 'gift', 'ack', 'bye', 'sail', 'land', 'tev']) { A[k] = r.makeAction(k); A[k].onMessage((d, c) => { if (this.room !== r) return; try { this['on_' + k](d, c.peerId, c.userId); } catch (e) { console.warn('net', k, e); } }); }
    this.uid = ''; r.getSelf().then(s => { this.uid = s.userId; }, () => { }); r.onPeerJoin(c => { if (this.room !== r) return; if (c.userId === this.uid) { if (!host) { this.close(true); this.note = '這座島開在同一個瀏覽器，兩邊會共用存檔。請換另一台裝置，或用無痕視窗。'; this.draw(); } return; } if (this.host && this.ban.has(c.userId)) return this.send('bye', 'kick', c.peerId); this.hello(c.peerId); if (this.host) { this.send('isle', this.pack(), c.peerId); this.send('env', this.envNow(), c.peerId); if (this.tripD) { this.send('sail', { k: this.tripD.k, seed: this.tripD.seed, late: 1 }, c.peerId); if (this.tripD.data) this.send('land', this.tripD.data, c.peerId); } } this.seq = null; });
    r.onPeerLeave(c => { if (this.room === r) this.gone(c.peerId); }); r.onError(e => { if (this.room === r) this.err(e); }); this.draw(); UI.act(); this.chip();
  },
  send(k, d, to) { const a = this.A && this.A[k]; if (a) a.send(d, to ? { target: to } : undefined).catch(() => { }); },
  hello(to) { const S = this.own || Game.S; this.send('hi', { v: this.VER, n: S.name, l: S.look, h: this.host ? 1 : 0, i: S.island }, to); },
  err(e) {
    const c = e && e.code; if (c === 'room-full' && !this.host && this.st === 'join') { this.close(); this.note = '這座島客滿了，最多 4 個人一起玩。'; } else if (c === 'peer-connect-failed' && this.st !== 'in') this.note = '找到對方了，但兩邊的網路接不起來。換個網路（例如改用 Wi‑Fi）再試一次。'; else if (c === 'relay-failed' && !this.peers.size) this.note = '連不到配對服務，請檢查網路。'; else return; this.draw();
  },
  close(silent) { const r = this.room; if (!r) return; if (this.host && !silent) this.send('bye', 'end'); this.room = null; this.A = null; for (const [g, p] of this.pend) this.refund(g, p); for (const p of this.peers.values()) p.dispose(); this.peers.clear(); this.st = 'off'; this.host = false; this.code = ''; this.tripD = null; setTimeout(() => { try { r.leave(); } catch (e) { } }, silent ? 0 : 250); if (this.me) { this.me.e.remove(); this.me = null; } Chat.close(); this.chip(); UI.act(); },
  // 立刻放棄連線並換回自己的島（換存檔、回標題時用）
  abort() { this.close(true); this.go = null; if (this.own) { if (Trip.on) Trip.abort(); this.swapBack(); } },
  /* ----- 訊息 ----- */
  on_hi(d, id, uid) {
    if (!d || typeof d !== 'object' || uid === this.uid) return; if (d.v !== this.VER) { if (this.host) { this.send('bye', 'ver', id); return UI.toast(`${cleanName(d.n, 8, '朋友')}的遊戲版本不同，請他重新整理頁面`, null, 'ver' + uid); } if (d.h && this.st === 'join') { this.close(true); this.note = '兩邊的遊戲版本不同，請都重新整理頁面再試。'; this.draw(); } return; }
    if (this.host && this.ban.has(uid)) return; let p = this.peers.get(id); const first = !p; if (first) { if (this.peers.size >= 6) return; p = new Peer(id, uid); this.peers.set(id, p); } p.n = cleanName(d.n, 8, '小島民'); p.host = !!d.h && !this.host; p.isle = cleanName(d.i, 10, '小島'); p.look(cleanLook(d.l)); p.tag.b.textContent = p.n; if (first) { if (this.host || this.own) { UI.toast(this.host ? `${p.n}來玩了！` : `${p.n}也在這裡！`); Sound.fx('win'); } this.seq = null; } this.chip(); this.draw();
  },
  on_isle(d, id, uid) { if (this.host) return; const p = this.peers.get(id); if (!p || !p.host || this.hid && this.hid !== uid) return; const s = cleanIsle(d); if (!s) return; if (this.own) return this.refresh(s); if (this.st !== 'join') return; this.hid = uid; this.isle = s; this.st = 'in'; this.hostN = p.n; this.go = 'in'; this.draw(); },
  on_env(d, id, uid) { if (this.host || !d) return; const p = this.peers.get(id); if (!p || !p.host || this.hid && this.hid !== uid) return; if (hasOwn(WNAME, d.w)) this.wx = d.w; const t = num(d.t, 1e12, 1e13, 0); if (t) { this.off = t + new Date(t).getTimezoneOffset() * 6e4 - Date.now(); if (this.isle) this.isle.off = this.off; } },
  on_p(d, id) { const p = this.peers.get(id); if (p) p.got(d); },
  on_say(d, id) { const p = this.peers.get(id), t = performance.now(); if (!p || !d || t - p.last < 350) return; p.last = t; const s = cleanText(d.t, 60); if (!s) return; this.bubble(p.tag, s); Sound.fx('pop'); if (!p.vis || !p.tag.on || UI.panel) UI.toast(`${p.n}：${s}`); },
  on_gift(d, id) {
    const p = this.peers.get(id); if (!p || !d || !hasOwn(ITEM, d.id) || typeof d.g !== 'string' || d.g.length > 24) return; const t = performance.now(); p.gifts = p.gifts.filter(q => t - q < 6e4); if (this.seen.has(d.g)) return this.send('ack', d.g, id); if (p.gifts.length > 40) return; p.gifts.push(t); this.seen.add(d.g); const n = int(d.n, 1, 10, 1); addItem(d.id, n); this.send('ack', d.g, id); Sound.fx('heart'); UI.toast(`${p.n}送你${n > 1 ? ` ${n} 個` : ''}「${ITEM[d.id].n}」！`); UI.got(d.id, n); if (p.vis) FXP.burst(Player.pos.x, Player.pos.y + 1.6, Player.pos.z, 10, { c: '#ff8fa0', v: .7, up: 1.2, g: -.3, s: .07, d: 1.2 }); Save.now(false); if (UI.panel === 'bag') UI.render();
  },
  on_ack(d) { const q = this.pend.get(d); if (!q) return; this.pend.delete(d); UI.toast(`${q.n}收到「${ITEM[q.id].n}」了`); Sound.fx('coin'); Save.now(false); },
  on_bye(d, id, uid) { const p = this.peers.get(id); if (this.host || p && !p.host || !p && this.st !== 'join') return; if (this.hid && uid !== this.hid) return; this.leave(d === 'ver' ? '兩邊的遊戲版本不同，請重新整理頁面再試。' : d === 'kick' ? '主人結束了這次拜訪。' : '主人結束招待，下次再來玩！'); },
  gone(id) { const p = this.peers.get(id); if (!p) return; for (const [g, q] of this.pend) if (q.to === id) this.refund(g, q); p.dispose(); this.peers.delete(id); if (p.host && this.own && p.uid === this.hid) { this.lost = performance.now(); UI.toast('主人的連線中斷了，等他回來……'); } else if (this.host || this.own) UI.toast(`${p.n}離開了`); this.chip(); this.draw(); },
  /* ----- 一起出海：主人決定去哪，東西各拿各的，寶藏和機關大家一起找 ----- */
  tripStart(n) { if (!this.room || !this.host) return; this.tripD = { k: n.k, seed: n.seed, data: null }; this.send('sail', { k: n.k, seed: n.seed }); },
  tripLand() { if (!this.room || !this.host || !this.tripD) return; this.tripD.data = this.landNow(); this.send('land', this.tripD.data); },
  landNow() { const P = Trip.poi, q = {}; for (const k of ['gold', 'puz', 'camp']) if (P[k]) q[k] = { x: P[k].x, z: P[k].z, id: P[k].id, done: P[k].done ? 1 : 0 }; if (P.cols) q.cols = P.cols; if (P.arch) q.arch = P.arch; return JSON.parse(JSON.stringify({ k: Trip.key, seed: Trip.tr.seed, wx: Trip.wx, objs: Game.S.objs, poi: q }, (k, v) => k[0] === '_' ? undefined : v)); },
  tripEnd() { if (this.room && this.host && this.tripD) { this.tripD = null; this.send('tev', { t: 'back' }); } },
  tripEv(t, x, z) { if (!this.room || !this.tripD) return; if (this.host && this.tripD.data && this.tripD.data.poi[t]) this.tripD.data.poi[t].done = 1; this.send('tev', { t, x: +x.toFixed(2), z: +z.toFixed(2) }); },
  isHost(id, uid) { const p = this.peers.get(id); return !this.host && p && p.host && (!this.hid || this.hid === uid); },
  on_sail(d, id, uid) { if (!this.isHost(id, uid) || !d || !hasOwn(BIOME, d.k)) return; this.tripD = { k: d.k, seed: int(d.seed, 0, 2e9), data: null }; if (this.own && !d.late) this.go = 'ask'; else if (this.own || d.late) UI.toast(`${this.hostN || '主人'}正在${BIOME[d.k].n}探險，到碼頭可以去找他`); },
  on_land(d, id, uid) { if (!this.isHost(id, uid)) return; const s = cleanLand(d); if (s) this.tripD = { k: s.k, seed: s.seed, data: s }; },
  on_tev(d, id, uid) {
    const p = this.peers.get(id); if (!p || !d) return; if (d.t === 'back') { if (!this.isHost(id, uid)) return; this.tripD = null; if (Trip.on) this.go = 'back'; return; } if (!['gold', 'puz'].includes(d.t) || !this.tripD) return; if (this.tripD.data && this.tripD.data.poi[d.t]) this.tripD.data.poi[d.t].done = 1; if (!Trip.on || Trip.st || !Trip.poi) return; const q = Trip.poi[d.t]; if (!q || q.done) return; q.done = 1; if (d.t === 'puz') { q.on = 0; q.play = 0; } const x = num(d.x, q.x - 2.5, q.x + 2.5, q.x), z = num(d.z, q.z - 2.5, q.z + 2.5, q.z); Trip.chestAt(x, z, d.t); Trip.chip(); UI.toast(d.t === 'gold' ? `${p.n}挖到寶藏了！大家都有一份，看地圖上的寶箱` : `${p.n}解開機關了！大家都有一份，看地圖上的寶箱`);
  },
  async ask() { const D = this.tripD; if (!D || !this.own) return; const r = await UI.say(null, `${this.hostN || '主人'}要出海去${BIOME[D.k].n}，一起去嗎？`, ['出發！', '我留在島上']); if (!r) this.sail(); },
  sail() { const D = this.tripD; if (!D || !this.own || Trip.on) return UI.toast('船已經回來了。'); if (Game.zone !== 'out') { Game.zone = 'out'; World.out.visible = true; Room.g.visible = Museum.g.visible = false; } Player.stand(); if (Player.fish) Fishes.end(); Trip.next = { k: D.k, seed: D.seed, wait: 1 }; Main.fade(() => Trip.sail(() => Main.fade(() => Trip.land()))); },
  async tripTalk(npc) { if (npc.id === 'he') { const r = await UI.say(npc, `${this.hostN || '主人'}說要走的時候，我會叫大家。想先回去也可以，我多跑一趟。`, ['先回主人的島', '再逛一下']); if (!r) Trip.back(); return; } return UI.say(npc, npc.id === 'aga' ? '哎呀，今天客人真多！行李箱我只開給船東看，下次換你自己出海再來找我。' : [`哇，你們是一起來的？真好，${npc.n.cry}。`, pick(CHAT[npc.id])]); },
  refund(g, q) { this.pend.delete(g); addItem(q.id, q.c); UI.toast(`「${ITEM[q.id].n}」沒送到，已退回背包`); },
  kick(id) { const p = this.peers.get(id); if (!p || !this.host) return; this.ban.add(p.uid); this.send('bye', 'kick', id); UI.toast(`已請${p.n}離開`); p.dispose(); this.peers.delete(id); this.chip(); this.draw(); },
  gift(p, id, c) { if (!this.peers.has(p.id) || have(id) < c) return; addItem(id, -c); const g = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); this.pend.set(g, { id, c, to: p.id, n: p.n, t: performance.now() }); this.send('gift', { id, n: c, g }, p.id); stat('pgift'); if (!Game.busy && !Player.seat) act('interact', null, .3, () => { }, .9, { speed: 1.4 }); },
  /* ----- 小島資料 ----- */
  pack() { const S = Game.S, o = {}; for (const k of ['objs', 'room', 'works', 'villagers', 'house', 'island', 'fruit', 'wall', 'floor', 'tiles', 'lay']) o[k] = S[k]; if (Trip.on) o.objs = Trip.home; o.donate = {}; for (const k in S.donate) o.donate[k] = 1; return JSON.parse(JSON.stringify(o, (k, v) => k[0] === '_' ? undefined : v)); },
  envNow() { const d = now(); return { w: Trip.on ? this.hw || 'sun' : this.hw = Game.weather, t: d.getTime() - d.getTimezoneOffset() * 6e4 }; },
  // 進入別人的島：島上的東西看主人的，背包、貝幣、圖鑑都還是自己的
  enter() {
    const own = Game.S, s = this.isle; UI.hide(); Player.stand(); Save.now(true); if (Player.fish) Fishes.end(); this.own = own; s.off = this.off || own.off; Game.S = new Proxy(own, { get: (t, k) => hasOwn(s, k) ? s[k] : t[k], set: (t, k, v) => { if (hasOwn(s, k)) s[k] = v; else t[k] = v; return true; } }); this.view(); UI.toast(`歡迎來到${s.island}！`, 'win'); if (this.hostN) UI.toast(`這裡是${this.hostN}的小島`); this.draw(); this.chip();
  },
  view() { Game.zone = 'out'; World.out.visible = true; Room.g.visible = Museum.g.visible = false; Player.seat = Player.fish = Player.star = null; Game.busy = false; Game.close = 0; Game.show && World.scene.remove(Game.show.m); Game.show = null; Player.a.hold(null); Player.a.shut = false; Player.a.play('idle', { fade: 0 }); Trip.clearLife(); Folk.leave(); Game.weather = weather(); Deco.use(Game.S); World.structures(Game.S); occupy(); Game.refreshAll(); Draw.tufts(); spawnNPCs(); Player.pos.set(DOCK.x + .2, .1, DOCK.z0 + 4.6); Player.dir = Math.PI; Pet.set(); Pet.pos.copy(Player.pos); World.dirty = true; Main.snap = true; UI.co = undefined; UI.hud(); UI.quest(); UI.act(); },
  refresh(s) { if (Trip.on) { for (const k in s) if (k === 'objs') Trip.home = s.objs; else this.isle[k] = s[k]; this.stale = 1; return; } const o = this.isle, tl = JSON.stringify([o.tiles, o.lay]) !== JSON.stringify([s.tiles, s.lay]), big = ['works', 'villagers', 'house'].some(k => JSON.stringify(o[k]) !== JSON.stringify(s[k])), rm = JSON.stringify([o.wall, o.floor, o.house]) !== JSON.stringify([s.wall, s.floor, s.house]), dn = Object.keys(o.donate).length !== Object.keys(s.donate).length, off = o.off; for (const k in s) o[k] = s[k]; o.off = off; if (tl) { Deco.use(Game.S); Draw.tufts(); } if (big || tl) { World.structures(Game.S); spawnNPCs(); } Game.refreshAll(); if (rm && Game.zone === 'in') Room.build(); if (dn && Game.zone === 'mus') Museum.build(); World.dirty = true; },
  swapBack() { Game.S = this.own; this.own = this.isle = null; this.lost = 0; },
  leave(msg) { this.close(true); if (this.own) { this.go = 'out'; this.bye = msg; } else { this.go = null; this.note = msg || ''; } this.draw(); },
  home() { if (Trip.on) Trip.abort(); this.stale = 0; this.swapBack(); this.view(); newDay(); if (!Game.S.hi && Game.S.q === 0) Player.pos.set(-2, 0, 6); Save.now(true); UI.toast(this.bye || `回到${Game.S.island}了`); this.bye = ''; this.chip(); if (!Game.S.hi && Game.S.q === 0) after(1.2, () => Main.intro()); },
  /* ----- 每一格 ----- */
  update(dt) {
    if (Game.mode !== 'play') return; if (this.go && !this.gt && (!Game.busy || this.go === 'out' && Trip.st) && $('dlg').hidden && $('card').hidden && !Photo.on && !Game.place && (this.go === 'back' ? Trip.on && !Trip.st : this.go === 'out' || !Trip.on)) { const g = this.go; this.go = null; if (g === 'in' && !this.room) return; if (g === 'ask') { if (UI.panel) UI.hide(); this.ask(); return; } if (g === 'back') { if (UI.panel) UI.hide(); UI.toast('主人說該回家囉！'); Trip.back(); return; } if (UI.panel) UI.hide(); this.gt = 1; Main.fade(() => { this.gt = 0; if (g === 'in') { if (this.isle && this.room && !this.own) this.enter(); } else if (this.own) this.home(); }); }
    if (!this.room) return; const t = performance.now(), P = Player; for (const p of this.peers.values()) p.update(dt); let si = 0; for (const p of [...this.peers.values()].sort((a, b) => a.uid < b.uid ? -1 : 1)) p.si = si++ % 3; if (this.me) this.put(this.me, P.pos, true);
    if (t - (this.pt || 0) > 115 && P.a && this.peers.size) { const a = P.a, m = [+P.pos.x.toFixed(2), +P.pos.y.toFixed(2), +P.pos.z.toFixed(2), +(P.dir % 6.28319).toFixed(2), a.cur, ZONES.indexOf(this.zone()), a.seq || 0, +(a.acts[a.cur].timeScale || 1).toFixed(2), a.once ? 1 : 0, a.tool && a.tool.geometry.userData.tool || '', a.shut ? 1 : 0], s = m.join(); if (s !== this.seq || t - this.ht > 2500) { this.seq = s; this.ht = t; this.pt = t; this.send('p', m); } }
    if (t - (this.ct || 0) > 1400) { this.ct = t; const S = this.own || Game.S, l = JSON.stringify(S.look); if (l !== this.ls) { this.ls = l; this.hello(); } for (const [g, q] of this.pend) if (t - q.t > 15000) this.refund(g, q); if (this.host && this.peers.size) { const d = this.pack(), s = JSON.stringify(d), e = Game.weather + '|' + Math.round((Game.S.off || 0) / 6e4) + '|' + Math.floor(t / 3e4); if (s !== this.sent) { if (this.sent) this.send('isle', d); this.sent = s; } if (e !== this.env) { this.env = e; this.send('env', this.envNow()); } }
      if (this.st === 'join' && t - this.t0 > 25000 && !this.note) { this.note = '還沒找到這座島。請確認房號，也請主人把遊戲開在畫面上。'; this.draw(); } if (this.lost && this.own) { if (this.list().some(p => p.host)) this.lost = 0; else if (t - this.lost > 25000) { this.lost = 0; this.leave('主人的連線斷了，先送你回自己的島。'); } } }
  },
  /* ----- 眼前的玩家、作客時能做的事 ----- */
  near(P) { let b = null, d = 1.4; for (const p of this.peers.values()) { if (!p.vis) continue; const q = Math.hypot(p.pos.x - P.x, p.pos.z - P.z), g = Math.abs(angDiff(Player.dir, Math.atan2(p.pos.x - P.x, p.pos.z - P.z))); if (q < d && (g < .95 || q < .6)) { d = q; b = p; } } return b; },
  acts(p) { return [{ n: '送禮', f: () => { Player.face(p.pos.x, p.pos.z); UI.show('pgift', p); } }, { n: '打招呼', f: () => { Player.face(p.pos.x, p.pos.z); Chat.quick(0); } }]; },
  // 客人只能坐、躺、看，不會動到主人的東西
  act(o, y) { if (o.k !== 'furn') return []; const f = ITEM[o.id], c = centerOf(o), ox = Game.zone === 'in' ? 200 : 0; if (!f.o.seat && !f.o.bed) return []; return [{ n: f.o.bed ? '躺下' : '坐下', at: [c[0] + ox, (ox ? 0 : y) + (f.o.seat || .7) + .7, c[1]], f: () => Player.sit(o) }]; },
  async talk(npc) {
    const I = this.isle.island, id = npc.id; if (id === 'he') { const D = this.tripD, c = D ? [`去${BIOME[D.k].n}找${this.hostN}`, '回我的島', '再待一下'] : ['回我的島', '再待一下'], r = await UI.say(npc, D ? `${this.hostN}正在${BIOME[D.k].n}探險，要我載你過去嗎？` : '玩得開心嗎？要回去的話，船隨時可以開。', c); if (D && r === 0) this.sail(); else if (r === (D ? 1 : 0)) this.leave(); return; }
    if (id === 'gui') { const r = await UI.say(npc, ['嗯……是客人啊。', `這裡收著${I}的寶貝……慢慢看。`], ['進去參觀', '再見']); if (!r) after(.1, () => Museum.enter()); return; }
    if (id === 'tao') return UI.say(npc, pick([[`歡迎來到${I}！有客人來，我連海鷗都不追了。`], [`你是從別的島來的吧？${I}的夕陽很有名喔。`, '好吧，是我自己覺得很有名。']])); if (id === 'aga') return UI.say(npc, '我們好像在別的島見過？我的行李箱只開給島主看，抱歉啦。');
    return UI.say(npc, pick([[`你是客人嗎？歡迎歡迎，${npc.n.cry}！`], pick(CHAT[id]), [`我住在${I}，每天都很開心，${npc.n.cry}。`]]));
  },
  /* ----- 名牌與泡泡 ----- */
  tag(n) { const e = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); e.className = 'ntag' + (n === 'me' ? ' me' : ''); s.hidden = true; e.append(s, b); b.textContent = n === 'me' ? '' : n; e.style.display = 'none'; $('names').append(e); return { e, b, s, on: false }; },
  put(t, pos, v) { if (v) { const q = Main.screen(V3(pos.x, pos.y + 1.72, pos.z)); v = q.x > -40 && q.x < innerWidth + 40 && q.y > 0 && q.y < innerHeight + 30; if (v) t.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; } if (v !== t.on) { t.on = v; t.e.style.display = v ? '' : 'none'; } },
  bubble(t, s) { t.s.textContent = s; t.s.hidden = false; t.s.classList.remove('in'); void t.s.offsetWidth; t.s.classList.add('in'); clearTimeout(t.tm); t.tm = setTimeout(() => { t.s.hidden = true; }, 3200 + s.length * 110); },
  chip() { const e = $('net'), on = !!this.room, n = this.list().length + 1; e.hidden = !on; $('b-chat').hidden = !(on && n > 1); if (on) e.textContent = this.host ? n > 1 ? `開放中　${n} 人` : `房號 ${this.code}` : this.own ? `在${this.isle.island}作客　${n} 人` : '正在找小島……'; document.body.classList.toggle('visit', !!this.own); },
  draw() { if (UI.panel === 'net') UI.render(); },
  pins() { return this.list().filter(p => p.zone === (Trip.on ? 'trip' : 'out')).map(p => [p.pos.x, p.pos.z, '#7a56b8', p.n]); },
  mapP(e) { const S = Game.S; UI.head(S.island, `${this.hostN}的小島`); UI.tabs([], ''); e.innerHTML = '<canvas id="mapc" width="720" height="560" aria-label="小島地圖"></canvas><p class="note" style="text-align:center">點地圖上的位置，就會自動走過去。</p>'; if (!UI.mapImg) UI.mapImg = UI.paint([[150, 214, 116], [181, 142, 104], [124, 196, 96], [226, 196, 146], [247, 225, 176]]); UI.mapDraw([[B.shop.x, B.shop.z, '#0f7f86', '商店'], [B.museum.x, B.museum.z, '#0f7f86', '博物館'], [B.home.x, B.home.z, '#e85d43', '島主的家'], [DOCK.x, DOCK.z0 + 2.5, '#0f7f86', '碼頭'], ...S.villagers.map((v, i) => [PLOTS[i].x, PLOTS[i].z, '#5a6d74', NPC[v].n]), ...this.pins()]); UI.mapTap(e); },
  // 從邀請連結打開：先進遊戲，再問要不要出發
  boot() { const f = () => { const m = location.hash.match(/room=([A-Za-z0-9]{6})/); if (!m || !this.can()) return; this.pending = this.norm(m[1]); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } if (Game.mode === 'play' && !this.room) this.invited(); }; f(); addEventListener('hashchange', f); addEventListener('pagehide', () => { if (this.room && this.host) this.send('bye', 'end'); }); },
  invited() { UI.show('net'); if (UI.panel === 'net') UI.onhide = () => { if (!this.room && !Game.S.hi && Game.S.q === 0) after(.6, () => Main.intro()); }; },
};

/* ----- 聊天列 ----- */
const Chat = {
  Q: [['嗨！', 'cheer'], ['哈哈哈', 'jump'], ['謝謝！', 'raise'], ['過來這邊', 'interact'], ['好漂亮', 'cheer'], ['我先走囉', 'raise']],
  init() { $('b-chat').insertAdjacentHTML('afterbegin', svg('chat')); $('b-chat').onclick = e => { e.currentTarget.blur(); this.on ? this.close() : this.open(); }; $('chq').innerHTML = this.Q.map((q, i) => `<button type="button" data-q="${i}">${q[0]}</button>`).join('') + '<button type="button" data-q="sit">坐下</button>'; $('chq').onclick = e => { const b = e.target.closest('[data-q]'); if (b) b.dataset.q === 'sit' ? this.sit() : this.quick(+b.dataset.q); }; $('chf').onsubmit = e => { e.preventDefault(); this.say($('chi').value); $('chi').value = ''; }; $('chi').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') this.close(); }; $('chx').innerHTML = svg('close'); $('chx').onclick = () => this.close(); const v = window.visualViewport; if (v) { const f = () => { $('chat').style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'; }; v.addEventListener('resize', f); v.addEventListener('scroll', f); } $('net').onclick = e => { e.currentTarget.blur(); UI.show('net'); }; },
  open() { if (!Net.room || UI.open) return; this.on = true; $('chat').hidden = false; document.body.classList.add('chatting'); Sound.fx('ui'); if (matchMedia('(pointer:fine)').matches) $('chi').focus(); },
  close() { if (!this.on) return; this.on = false; $('chi').blur(); $('chat').hidden = true; document.body.classList.remove('chatting'); },
  say(s, clip) { s = cleanText(s, 60); const t = performance.now(); if (!s || !Net.room || t - (this.t || 0) < 400) return; this.t = t; Net.send('say', { t: s }); if (Net.me) Net.bubble(Net.me, s); Sound.fx('pop'); if (clip && !Game.busy && !Player.seat && !Player.fish && !UI.open && !Game.place && !Photo.on) act(clip, null, .1, () => { }, 1.15); },
  quick(i) { this.say(...this.Q[i]); },
  sit() { if (Game.busy || Player.seat || Player.fish || UI.open || Game.place) return; Player.back = Player.pos.clone(); Player.seat = { id: 'f_yizi', fake: 1 }; Player.a.hold(null); Player.a.play('sitfloor'); Sound.fx('place'); },
};

/* ----- 存檔搬家：壓縮成一段文字，或存成檔案 ----- */
const Move = {
  b64: u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); },
  async pipe(u, S) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer()); },
  async code() { const j = Save.pack(), u = new TextEncoder().encode(j); if (typeof CompressionStream === 'undefined') return 'MMD0.' + this.b64(u); return 'MMD1.' + this.b64(await this.pipe(u, new CompressionStream('gzip'))); },
  async read(t) {
    t = String(t || '').trim(); let j; if (t[0] === '{') j = t; else { const m = t.replace(/\s+/g, '').match(/MMD([01])\.([A-Za-z0-9+/=]+)/); if (!m) throw 0; let u = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)); if (m[1] === '1') u = await this.pipe(u, new DecompressionStream('gzip')); j = new TextDecoder().decode(u); }
    const S = JSON.parse(j); if (!S || typeof S !== 'object' || !Array.isArray(S.objs) || !S.bag || typeof S.bag !== 'object' || !S.stat || !Array.isArray(S.villagers) || !Array.isArray(S.room) || !S.look) throw 0;
    S.name = cleanName(S.name, 8, '小島民'); S.island = cleanName(S.island, 10, '慢慢島'); S.look = cleanLook(S.look); S.objs = S.objs.map(o => cleanObj(o)).filter(Boolean); S.room = S.room.map(o => cleanObj(o, true)).filter(Boolean); for (const k in S.bag) if (!hasOwn(ITEM, k)) delete S.bag[k]; else S.bag[k] = int(S.bag[k], 1, 99999, 1); S.villagers = S.villagers.filter(v => hasOwn(NPC, v) && hasOwn(CHAT, v)); S.coins = int(S.coins, 0, 1e9); S.house = int(S.house, 0, HOUSES.length - 1); S.off = num(S.off, -1e12, 1e12); S.pos = Array.isArray(S.pos) ? [num(S.pos[0], -40, 40), num(S.pos[1], -30, 40)] : [-2, 6]; S.id = typeof S.id === 'string' ? cleanName(S.id, 24, 'x') : Math.random().toString(36).slice(2); S.ts = Date.now(); return S;
  },
  async file(name, blob) { const D = window.claude && window.claude.use && await window.claude.use('downloads'); if (D) return D.save({ filename: name, data: blob }); if (window.claude && window.claude.use) throw 0; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); },
  async copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } },
};

IC.chat = '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>'; IC.net = '<circle cx="8.500" cy="8.500" r="3.200"/><path d="M2.500 19c.4-3.600 2.800-5.400 6-5.400s5.600 1.800 6 5.400z"/><circle cx="16.800" cy="9.500" r="2.500"/><path d="M16.500 13.900c2.800-.1 4.700 1.500 5 4.600h-3.700"/>'; IC.box = '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>';
Object.assign(UI, {
  netP(e) {
    this.tabs([], ''); const N = Net, note = N.note ? `<p class="hotp">${esc(N.note)}</p>` : ''; e.onclick = ev => { const b = ev.target.closest('[data-n]'); if (b) this.netDo(b.dataset.n, b); };
    if (!N.can()) { this.head('和朋友連線', ''); e.innerHTML = window.claude && window.claude.use ? `<p>這裡是單機版。和朋友連線要用網站版，朋友不用帳號，點網址就能玩。</p>${SITE ? `<div class="row"><a class="btn go" href="${SITE}" target="_blank" rel="noopener">打開網站版</a></div>` : '<p class="note">網站版準備中。</p>'}<h3>把現在的島帶過去</h3><p>先按下面的按鈕複製存檔碼，再到網站版的標題畫面按「匯入存檔」貼上。</p><div class="row"><button data-n="move">複製或匯入存檔</button></div>` : '<p>這個瀏覽器不支援玩家互連。請用新版的 Chrome、Safari、Edge 或 Firefox。</p>'; return; }
    if (N.st === 'off') { this.head('和朋友連線', '最多 4 個人一起玩'); e.innerHTML = `${note}<h3>邀朋友來我的島</h3><p>開放之後會拿到一組房號，把邀請連結傳給朋友就可以。</p><div class="row"><button class="go" data-n="open">開放我的島</button></div><h3>去朋友的島</h3><form id="nf"><label for="nc">朋友的房號</label><div class="row"><input id="nc" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6 個英文或數字" value="${esc(N.pending || '')}"><button class="go">出發</button></div></form><p class="note">連線時，雙方的裝置會直接相連，對方可能看得到你的網路位址。請只把房號給認識的人。</p>`; $('nf').onsubmit = ev => { ev.preventDefault(); const c = Net.norm($('nc').value); if (c.length !== 6) return this.toast('房號是 6 個英文或數字。'); Net.pending = ''; Net.start(false, c); }; return; }
    const L = N.list(), ppl = `<h3>在這座島上</h3><div class="ppl2"><div><b></b><small>你</small></div>${L.map(p => `<div><b></b><small>${p.host ? '島主' : '客人'}</small>${N.host ? `<button data-n="kick" data-id="${esc(p.id)}">請他離開</button>` : ''}</div>`).join('')}</div>`, names = () => { const S = N.own || Game.S, b = e.querySelectorAll('.ppl2 b'); [S.name, ...L.map(p => p.n)].forEach((n, i) => { if (b[i]) b[i].textContent = n; }); };
    if (N.host) { this.head('我的島開放中', L.length ? `${L.length + 1} 個人` : '等朋友過來'); e.innerHTML = `${note}<p class="rc"><small>房號</small><b>${N.code}</b></p><div class="row"><button class="go" data-n="share">傳邀請連結</button><button data-n="copy">複製房號</button></div><p class="note">客人可以逛、釣魚、抓蟲、聊天、送禮，不會動到你的東西。你去找大河出海，大家可以一起去。請把遊戲留在畫面上，切到別的 App 太久會斷線。</p>${L.length ? ppl : ''}<div class="row"><button class="warn" data-n="end">結束招待</button></div>`; return names(); }
    if (N.own) { this.head(`在${N.isle.island}作客`, `島主：${N.hostN || ''}`); e.innerHTML = `${note}${ppl}<div class="row"><button data-n="back">回我的島</button></div>`; return names(); }
    this.head('正在前往朋友的島', `房號 ${N.code}`); e.innerHTML = `${note}<p>${N.st === 'in' ? '找到了，準備上岸！' : '正在找這座島，通常要幾秒到半分鐘。'}</p><div class="row"><button data-n="stop">取消</button></div>`;
  },
  async netDo(k, b) {
    Sound.fx('ui'); if (k === 'open') Net.start(true, Net.code6()); else if (k === 'end') { Net.close(); this.hide(); this.toast('招待結束，島又安靜下來了。'); } else if (k === 'back') { this.hide(); Net.leave(); } else if (k === 'stop') { Net.close(true); Net.go = null; Net.note = ''; this.render(); } else if (k === 'kick') { if (!b.dataset.y) { b.dataset.y = 1; b.textContent = '確定？'; return; } Net.kick(b.dataset.id); } else if (k === 'move') this.show('move');
    else if (k === 'copy') this.toast(await Move.copy(Net.code) ? '房號複製好了' : `房號是 ${Net.code}`); else if (k === 'share') { const u = Net.link(), t = `來我的小島「${Game.S.island}」玩！房號 ${Net.code}`; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '慢慢島', text: t, url: u }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } this.toast(await Move.copy(t + '\n' + u) ? '邀請連結複製好了，貼給朋友吧' : `房號是 ${Net.code}`); }
  },
  pgiftP(e) {
    const p = this.arg; if (!p || !Net.peers.has(p.id)) { this.head('送禮', ''); this.tabs([], ''); e.innerHTML = '<p class="empty">對方已經離開了。</p>'; e.onclick = null; return; } const S = Game.S; this.head(`送什麼給${p.n}？`, ''); this.tabs([], ''); const L = Object.keys(S.bag).filter(id => ITEM[id]).sort((a, b) => ITEM[a].cat < ITEM[b].cat ? -1 : ITEM[a].cat > ITEM[b].cat ? 1 : 0);
    this.grid(e, L.length ? `<div class="grid">${L.map(id => this.cell(id, { n: S.bag[id] > 1 ? S.bag[id] : '' })).join('')}</div>` : '<p class="empty">背包空空的，先去找點東西吧。</p>', id => { const i = ITEM[id], h = have(id); this.head(`送${i.n}`, `持有 ${h}`); e.innerHTML = `<div class="one"><img ${ic(id)} alt=""><p>${i.t}</p><div class="row">${[1, 5, 10].filter(c => c === 1 || h >= c).map(c => `<button class="go" data-c="${c}">送 ${c} 個</button>`).join('')}<button data-c="0">返回</button></div></div>`; e.onclick = ev => { const b = ev.target.closest('[data-c]'); if (!b) return; const c = +b.dataset.c; if (c) { this.hide(); Net.gift(p, id, c); } else { Sound.fx('back'); this.render(); } }; });
  },
  moveP(e) {
    const play = Game.mode === 'play'; this.head('搬家與備份', ''); this.tabs([], ''); e.innerHTML = `${play ? '<h3>帶走這座島</h3><p>存檔碼是一長串文字，貼到另一邊就能接著玩。</p><div class="row"><button class="go" data-v="copy">複製存檔碼</button><button data-v="file">存成檔案</button></div><textarea id="mv-o" readonly hidden rows="3" aria-label="存檔碼"></textarea>' : ''}<h3>匯入存檔</h3><textarea id="mv-i" rows="4" placeholder="把存檔碼貼在這裡" aria-label="貼上存檔碼"></textarea><input id="mv-f" type="file" accept=".txt,.json,text/plain,application/json" hidden><div class="row"><button data-v="pick">選擇檔案</button><button class="go" data-v="load">匯入</button></div>${play || Main.saved ? '<p class="note">匯入之後，這裡原本的島會被取代。想留著的話，先把它的存檔碼存起來。</p>' : ''}`;
    $('mv-f').onchange = async ev => { const f = ev.target.files[0]; if (f && f.size < 3e6) { $('mv-i').value = await f.text(); this.toast('檔案讀好了，按「匯入」就會載入。'); } };
    e.onclick = async ev => {
      const b = ev.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; Sound.init(); Sound.fx('ui'); if (v === 'pick') return $('mv-f').click();
      if (v === 'load') { let S; try { S = await Move.read($('mv-i').value); } catch (x) { Sound.fx('sad'); return this.toast('這不是完整的存檔碼，請整段重新複製。'); } if (Net.room || Net.own) return this.toast('先離開連線，再匯入存檔。'); if (Trip.on) return this.toast('先回到本島，再匯入存檔。'); if ((play || Main.saved) && !b.dataset.y) { b.dataset.y = 1; b.textContent = `換成「${S.island}」？再按一次`; return; } Save.conflict = null; this.hide(); Main.saved = S; Main.load(S); return; }
      const c = await Move.code(); if (v === 'copy') { if (await Move.copy(c)) return this.toast('存檔碼複製好了'); const o = $('mv-o'); o.hidden = false; o.value = c; o.focus(); o.select(); return this.toast('請長按文字框，全選後複製。'); } try { await Move.file(`manmandao_${Date.now()}.txt`, new Blob([c], { type: 'text/plain' })); this.toast('存檔檔案存好了'); } catch (x) { this.toast('這裡不能下載檔案，請改用複製存檔碼。'); }
    };
  },
});
