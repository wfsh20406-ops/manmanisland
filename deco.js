'use strict';
/* ===== 佈置小島：鋪路與搬房子 ===== */
const PAVE = [[2, '泥土路', '#d9b27a'], [3, '石磚', '#b9bfc4'], [4, '紅磚', '#c9694c'], [5, '木棧板', '#c08a56'], [6, '白石板', '#eee6d6'], [7, '黃磚', '#e9b94a'], [1, '草地', '#7cc65a'], [0, '還原', '']];
const PAVEMAX = 1600;
const tileK = (x, z) => x + ',' + z;
/* 每一格是 0/1，用雙線性內插變成圓滑的邊界，再併進小徑的距離場 */
const tileOcc = (T, x, z, ok) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = t => t * t * (3 - 2 * t), a = s(u), b = s(v), q = (p, r) => ok(T[tileK(i + p, j + r)] || 0) ? 1 : 0; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
const tileField = (x, z, v, dirt) => { const T = TR.tiles; if (!T) return v; const d = tileOcc(T, x, z, dirt), g = tileOcc(T, x, z, t => t === 1), w = (vnoise(x * 1.7, z * 1.7) - .5) * .2; if (d > 0) v = Math.max(v, (d - .5) * 1.5 + w); if (g > 0) v = Math.min(v, (.5 - g) * 1.6 + w); return v; };

const Deco = {
  on: false, mode: 'pave', brush: 3, undo: [], mats: {}, m: [],
  /* ----- 位置：居民的房子、自己的家可以搬 ----- */
  init(scene) { this.base = {}; for (const k of ['home', 'well', 'gaze', 'play', 'bell', 'spa']) this.base[k] = [B[k].x, B[k].z]; PLOTS.forEach((p, i) => this.base['p' + i] = [p.x, p.z]); this.g = new THREE.Group(); World.out.add(this.g); },
  ref: k => k[0] === 'p' && k !== 'play' ? PLOTS[+k.slice(1)] : B[k],
  layout(S) { const L = S && S.lay || {}; for (const k in this.base) { const p = L[k] || this.base[k], r = this.ref(k); r.x = p[0]; r.z = p[1]; } },
  // 換成某座島的樣子（自己的、朋友的都走這裡）
  use(S) { this.layout(S); HOME.tiles = S && S.tiles && Object.keys(S.tiles).length ? S.tiles : null; const k = JSON.stringify(HOME.tiles); if (k !== this.key) { this.key = k; this.tex(); this.mesh(); UI.mapImg = null; } },
  tex(x0 = -40, z0 = -32, x1 = 40, z1 = 32) {
    const t = World.homeTex && World.homeTex.path; if (!t) return; const d = t.image.data, W = 512, H = 410, tr = TR; TR = HOME; const i0 = clamp(Math.floor((x0 + RX / 2) / RX * W), 0, W - 1), i1 = clamp(Math.ceil((x1 + RX / 2) / RX * W), 0, W - 1), j0 = clamp(Math.floor((z0 + RZ / 2) / RZ * H), 0, H - 1), j1 = clamp(Math.ceil((z1 + RZ / 2) / RZ * H), 0, H - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) / W * RX - RX / 2, z = (j + .5) / H * RZ - RZ / 2; d[(j * W + i) * 4] = clamp(.5 + pathV(x, z) * .4) * 255; } TR = tr; t.needsUpdate = true;
  },
  mat(k) {
    if (this.mats[k]) return this.mats[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = rng(k * 7 + 3), f = (col, a, b, w, h, r = 5) => { x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); }, v = (h, s) => shade(h, 1 + (R() - .5) * s);
    if (k === 3) { x.fillStyle = '#8e969c'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const o = j % 2 * 32; for (const q of [0]) f(v('#c3c9cd', .16), i * 64 + o + 3 + q, j * 64 + 3, 58, 58, 12); } for (let j = 1; j < 4; j += 2) f(v('#c3c9cd', .1), 3 * 64 + 35, j * 64 + 3, 58, 58, 12); }
    else if (k === 4 || k === 7) { const a = k === 4 ? '#c9694c' : '#eebf52', b = k === 4 ? '#96452f' : '#b98a2c'; x.fillStyle = b; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) f(v(a, .2), i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28, 4); }
    else if (k === 5) { x.fillStyle = '#7d5433'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) { f(v('#c9945f', .16), -8, j * 32 + 1.5, 272, 29, 3); x.fillStyle = '#6b4529'; for (const q of [20, 236]) { x.beginPath(); x.arc(q, j * 32 + 16, 2.6, 0, 7); x.fill(); } } }
    else { x.fillStyle = '#b3a892'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) f(v('#e2d9c6', .06), i * 128 + 3, j * 128 + 3, 122, 122, 9); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const mk = (m, o) => { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = o; return m; }; return this.mats[k] = [mk(new THREE.MeshLambertMaterial({ map: t }), -3), mk(new THREE.MeshLambertMaterial({ color: new THREE.Color({ 3: '#7f878d', 4: '#8a3f2b', 5: '#6f4a2d', 6: '#b5aa94', 7: '#a87c26' }[k]).convertSRGBToLinear() }), -2)];
  },
  // 鋪面模型：外側的角磨圓，邊緣留一圈深色
  mesh() {
    for (const m of this.m) { this.g.remove(m); m.geometry.dispose(); } this.m = []; const T = HOME.tiles; if (!T) return; const by = {}; for (const k in T) if (T[k] > 2) (by[T[k]] || (by[T[k]] = [])).push(k.split(',').map(Number)); const on = (x, z) => (T[tileK(x, z)] || 0) > 2;
    for (const k in by) for (const [li, ins, y] of [[1, 0, .012], [0, .055, .02]]) {
      const P = [], N = [], U = [], I = []; for (const [x, z] of by[k]) {
        const h = heightAt(x, z) + y, e = on(x + 1, z), w = on(x - 1, z), n = on(x, z - 1), s = on(x, z + 1), same = (a, b) => T[tileK(a, b)] === +k, q = (nb, sm) => .5 - (nb ? 0 : ins), X1 = q(e), X0 = q(w), Z1 = q(s), Z0 = q(n), r = .24, pts = []; for (const [sx, sz, a, b, ang] of [[1, 1, e, s, 0], [-1, 1, w, s, 1], [-1, -1, w, n, 2], [1, -1, e, n, 3]]) { const cx = sx > 0 ? X1 : -X0, cz = sz > 0 ? Z1 : -Z0; if (a || b) pts.push([cx, cz]); else for (let i = 0; i <= 4; i++) { const t = (ang + i / 4) * Math.PI / 2; pts.push([cx - sx * r + Math.cos(t) * r, cz - sz * r + Math.sin(t) * r]); } }
        const o = P.length / 3; P.push(x, h, z); N.push(0, 1, 0); U.push(x / 2, z / 2); for (const [a, b] of pts) { P.push(x + a, h, z + b); N.push(0, 1, 0); U.push((x + a) / 2, (z + b) / 2); } for (let i = 0; i < pts.length; i++) I.push(o, o + 1 + (i + 1) % pts.length, o + 1 + i);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat(+k)[li]); m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); this.m.push(m);
    }
  },
  can(x, z) { if (Math.abs(x) > 36 || Math.abs(z) > 28) return false; for (const [a, b] of [[0, 0], [.45, 0], [-.45, 0], [0, .45], [0, -.45]]) { if (F0(x + a, z + b) < .12 || Math.abs(F1(x + a, z + b)) < .22) return false; } return rampAt(x, z) === null && bridgeAt(x, z) === null; },
  put(x, z) { const S = Game.S, k = tileK(x, z), o = S.tiles[k] || 0, b = this.brush; if (o === b || !this.can(x, z)) return false; if (b && !o && Object.keys(S.tiles).length >= PAVEMAX) { UI.toast(`最多可以鋪 ${PAVEMAX} 格。`, null, 'pmax'); return false; } this.st[k] === undefined && (this.st[k] = o); if (b) S.tiles[k] = b; else delete S.tiles[k]; return true; },
  redo(L) { HOME.tiles = Game.S.tiles; let a = 99, b = 99, c = -99, d = -99; for (const k of L) { const [x, z] = k.split(',').map(Number); a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } this.tex(a - 1.4, b - 1.4, c + 1.4, d + 1.4); this.mesh(); this.key = JSON.stringify(HOME.tiles); UI.mapImg = null; Save.touch(); },

  /* ----- 佈置模式 ----- */
  open(mode) {
    if (Net.own) return UI.toast('這是別人的島，回自己的島再佈置吧。'); if (Trip.on) return UI.toast('先回到本島再佈置吧。'); if (Game.zone !== 'out') return UI.toast('先走到外面吧。'); if (Game.busy || Player.fish || Game.place || Contest.on) return; if (!Game.S.house) return UI.toast('先有自己的房子，再來佈置小島吧。'); UI.hide(); Player.stand(); Tap.stop(); Chat.close();
    this.on = true; this.x = Player.pos.x; this.z = Player.pos.z; this.undo = []; this.sel = null; document.body.classList.add('deco'); $('deco').hidden = false; this.tab(mode || 'pave'); Sound.fx('ui'); if (!this.cur) { this.cur = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false })); this.cur.renderOrder = 5; Main.scene.add(this.cur); }
  },
  close() { if (!this.on) return; this.cancel(); this.on = false; this.cur.visible = false; document.body.classList.remove('deco'); $('deco').hidden = true; Draw.tufts(); Game.refreshAll(); if (blocked(Player.pos.x, Player.pos.z, Player.pos)) Player.pos.set(PLAZA[0], 0, PLAZA[1] + 1); Main.snap = true; Save.now(true); UI.quest(); UI.act(); Sound.fx('win'); },
  tab(m) { this.cancel(); this.mode = m; this.paint(); },
  paint() {
    const p = this.mode === 'pave', n = Object.keys(Game.S.tiles).length; for (const b of $('dc-tab').children) b.setAttribute('aria-pressed', b.dataset.m === this.mode); $('dc-tip').textContent = p ? '單指畫路，兩指移動畫面' : this.sel ? '點地面決定新位置' : '點一棟房子，再點新的位置';
    $('dc-b').innerHTML = p ? PAVE.map(([k, t, c]) => `<button data-b="${k}" aria-pressed="${this.brush === k}"><i style="background:${c || 'repeating-linear-gradient(45deg,#fff 0 6px,#e85d43 6px 9px)'}"></i>${t}</button>`).join('') : this.sel ? `<span class="mv">${this.name(this.sel)}・搬家費 3,000</span><button data-b="no">換一棟</button><button data-b="ok" class="go" ${this.ok ? '' : 'disabled'}>搬到這裡</button>` : '<span class="mv">自己的家、居民的房子、水井、涼亭、遊樂場、鐘樓和溫泉都能搬。</span>'; $('dc-un').hidden = !p || !this.undo.length;
  },
  name(k) { const S = Game.S; return k === 'home' ? '我家' : k[0] === 'p' && k !== 'play' ? NPC[S.villagers[+k.slice(1)]].n + '的家' : { well: '水井', gaze: '涼亭', play: '遊樂場', bell: '鐘樓', spa: '溫泉' }[k]; },
  list() { const S = Game.S; return ['home', ...S.villagers.map((v, i) => 'p' + i), ...['well', 'gaze', 'play', 'bell', 'spa'].filter(k => S.works[k])]; },
  tap(b) {
    Sound.fx('ui'); if (this.mode === 'pave') this.brush = +b; else if (b === 'no') this.cancel(); else if (b === 'ok') return this.move(); this.paint();
  },
  // 手指／滑鼠
  down(sx, sy) { this.st = {}; this.lp = null; if (this.mode === 'pave') this.drag(sx, sy); },
  hit(sx, sy) { let p = null; const y = Player.pos.y; for (const h of [0, HI]) { Player.pos.y = h; const q = Tap.ground(sx, sy); if (q) { p = q; if (Math.abs(q.y - h) < .3) break; } } Player.pos.y = y; return p; },
  drag(sx, sy) {
    if (this.mode !== 'pave' || !this.st) return; const p = this.hit(sx, sy); if (!p) return; const x = Math.round(p.x), z = Math.round(p.z), L = []; const add = (a, b) => { if (this.put(a, b)) L.push(tileK(a, b)); }; if (this.lp) { const n = Math.max(Math.abs(x - this.lp[0]), Math.abs(z - this.lp[1])); for (let i = 1; i <= n; i++) add(Math.round(lerp(this.lp[0], x, i / n)), Math.round(lerp(this.lp[1], z, i / n))); } else add(x, z); this.lp = [x, z]; this.at(x, z, this.can(x, z)); if (L.length) { this.redo(L); Sound.fx(this.brush > 2 ? 'place' : 'dig'); }
  },
  up(sx, sy, tap) { if (this.mode === 'pave') { if (this.st && Object.keys(this.st).length) { this.undo.push(this.st); if (this.undo.length > 30) this.undo.shift(); this.paint(); } this.st = null; return; } if (tap) this.pick(sx, sy); },
  stop() { if (this.st && this.mode === 'pave') { const s = this.st; this.st = null; const L = Object.keys(s); if (L.length && L.length < 3) { for (const k of L) s[k] ? Game.S.tiles[k] = s[k] : delete Game.S.tiles[k]; this.redo(L); } else if (L.length) this.undo.push(s); } this.st = null; }, // 第二根手指放上來：剛剛那一點不算
  back() { const s = this.undo.pop(); if (!s) return; for (const k in s) s[k] ? Game.S.tiles[k] = s[k] : delete Game.S.tiles[k]; this.redo(Object.keys(s)); Sound.fx('back'); this.paint(); },
  at(x, z, ok) { const c = this.cur; c.visible = true; c.scale.set(1, 1, 1); c.position.set(x, Math.max(WL, heightAt(x, z)) + .05, z); c.material.color.set(ok ? 0xffffff : 0xff5a4a); },
  pan(dx, dy) { const k = this.d / innerHeight * 1.15; this.x = clamp(this.x - dx * k, -34, 34); this.z = clamp(this.z - dy * k * 1.05, -26, 28); },

  /* ----- 搬房子 ----- */
  pick(sx, sy) {
    const p = this.hit(sx, sy); if (!p) return; if (!this.sel) { let b = null, d = 3.2; for (const k of this.list()) { const r = this.ref(k), s = Main.screen(V3(r.x, heightAt(r.x, r.z) + 1.2, r.z)), q = Math.min(Math.hypot(r.x - p.x, r.z - p.z), Math.hypot(s.x - sx, s.y - sy) / 34); if (q < d) { d = q; b = k; } } if (!b) return Sound.fx('back'); this.sel = b; const r = this.ref(b); this.nx = r.x; this.nz = r.z; Sound.fx('pop'); if (!this.ghost) { this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: .42, depthWrite: false })); this.ghost.renderOrder = 6; Main.scene.add(this.ghost); } } else { this.nx = Math.round(p.x * 2) / 2; this.nz = Math.round(p.z * 2) / 2; Sound.fx('step'); }
    const r = this.ref(this.sel); this.why = this.bad(); this.ok = !this.why; this.ghost.visible = true; this.ghost.position.set(this.nx, heightAt(this.nx, this.nz) + .02, this.nz); this.ghost.scale.set(r.w, 2.1, r.d); this.ghost.material.color.set(this.ok ? 0x3ddc97 : 0xff5a4a); if (this.why && (this.nx !== r.x || this.nz !== r.z)) UI.toast(this.why, null, 'mv' + this.why); this.paint();
  },
  bad() {
    const k = this.sel, r = this.ref(k), x = this.nx, z = this.nz, w = r.w / 2, d = r.d / 2, S = Game.S; if (x === r.x && z === r.z) return '先點一個新的位置。'; const hi = F1(x, z) > 0; for (let a = -w; a <= w + .01; a += w / 3) for (let b = -d; b <= d + 1.3; b += d / 3) { const X = x + a, Z = z + b; if (F0(X, Z) < .45 || Math.abs(F1(X, Z)) < .5 || F1(X, Z) > 0 !== hi) return '這裡的地不夠平。'; if (rampAt(X, Z) !== null || bridgeAt(X, Z) !== null) return '會擋到樓梯或橋。'; }
    if (Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 4.6 + w * .6) return '離廣場太近了。'; if (Math.abs(x - DOCK.x) < w + 1.4 && z > DOCK.z0 - 4.5) return '會擋到碼頭。'; const hits = (q, m) => Math.abs(x - q.x) < w + q.w / 2 + .35 && z - d < q.z + q.d / 2 + m && z + d + 1.2 > q.z - q.d / 2; for (const n of ['shop', 'museum', 'home', 'mill', 'light', 'well', 'gaze', 'play', 'bell', 'spa']) if (n !== k && (['shop', 'museum', 'home'].includes(n) || S.works[n] || ['mill', 'light'].includes(n)) && hits(B[n], 1.3)) return '離別的建築太近了。'; for (let i = 0; i < PLOTS.length; i++) if ('p' + i !== k && hits(PLOTS[i], 1.2)) return i < S.villagers.length ? '離別的房子太近了。' : '這裡是留給新居民的建地。';
    for (const o of S.objs) { const c = centerOf(o); if (Math.abs(c[0] - x) < w + .7 && c[1] > z - d - .6 && c[1] < z + d + 1.1 && !['weed', 'item', 'dig', 'bottle'].includes(o.k) && !(o.k === 'furn' && ITEM[o.id].o.flat)) return '先把這塊地上的樹和東西清空。'; } if (S.coins < 3000) return '搬家費要 3,000 貝幣，還差一點。'; return '';
  },
  move() { const S = Game.S, k = this.sel, r = this.ref(k); this.why = this.bad(); if (this.why) return UI.toast(this.why); S.coins -= 3000; S.lay[k] = [this.nx, this.nz]; this.layout(S); for (const o of [...S.objs]) { const c = centerOf(o); if (Math.abs(c[0] - r.x) < r.w / 2 + .6 && Math.abs(c[1] - r.z) < r.d / 2 + .8) { if (o.k === 'furn') addItem(o.id); take(o); } } const nm = this.name(k); this.cancel(); World.structures(S); Game.refreshAll(); spawnNPCs(); Folk.m = null; UI.mapImg = null; Sound.fx('boom'); for (let i = 0; i < 26; i++) FXP.add(r.x + rand(-r.w / 2, r.w / 2), heightAt(r.x, r.z) + .2, r.z + rand(-r.d / 2, r.d / 2), { vx: rand(-1, 1), vz: rand(-1, 1), vy: rand(.6, 1.8), s: .2, d: .9, c: '#fff6e0' }); after(.25, () => Sound.fx('big')); UI.toast(`${nm}搬好了！`); UI.hud(); stat('move'); Save.touch(); this.paint(); },
  cancel() { this.sel = null; this.ok = false; if (this.ghost) this.ghost.visible = false; if (this.on) this.paint(); },
  update(dt) { if (!this.on) return; const I = Game.input, l = Math.hypot(I.x, I.z); if (l > .1) { this.x = clamp(this.x + I.x * dt * 12, -34, 34); this.z = clamp(this.z + I.z * dt * 12, -26, 28); } },
  wire() { $('dc-b').onclick = e => { const b = e.target.closest('[data-b]'); if (b && !b.disabled) this.tap(b.dataset.b); }; $('dc-tab').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { Sound.fx('ui'); this.tab(b.dataset.m); } }; $('dc-un').onclick = () => this.back(); $('dc-ok').onclick = () => this.close(); },
};
const cleanTiles = T => { const r = {}; let n = 0; if (T && typeof T === 'object') for (const k of Object.keys(T).slice(0, PAVEMAX)) { const m = /^(-?\d{1,2}),(-?\d{1,2})$/.exec(k), v = T[k]; if (m && Number.isInteger(v) && v >= 1 && v <= 7 && Math.abs(+m[1]) <= 36 && Math.abs(+m[2]) <= 28 && n++ < PAVEMAX) r[+m[1] + ',' + +m[2]] = v; } return r; };
const cleanLay = L => { const r = {}; if (L && typeof L === 'object') for (const k of Object.keys(Deco.base)) { const p = L[k]; if (Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) && typeof p[0] === 'number' && typeof p[1] === 'number') { const x = clamp(p[0], -36, 36), z = clamp(p[1], -28, 28); if (F0(x, z) > .2) r[k] = [x, z]; } } return r; };
