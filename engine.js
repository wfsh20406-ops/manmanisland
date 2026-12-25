'use strict';
/* ===== 小工具 ===== */
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* ===== 彎曲的地平線：改寫 three 的頂點投影片段 =====
   室內場景放在 x>150，那裡不彎曲；陰影貼圖用原本沒彎的投影。 */
const BEND = 0.0085;
const ORIG_PROJECT = THREE.ShaderChunk.project_vertex;
for (const k of ['depth', 'distanceRGBA']) THREE.ShaderLib[k].vertexShader = THREE.ShaderLib[k].vertexShader.replace('#include <project_vertex>', ORIG_PROJECT);
const BEND_GLSL = `
float bendDrop(vec3 wp){
  mat3 R=mat3(viewMatrix); vec3 cp=-(transpose(R)*viewMatrix[3].xyz);
  if(cp.x>150.) return 0.;
  vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  float tt=mix(9.,cp.y/max(.05,-f.y),smoothstep(.1,.2,-f.y)); float d=wp.z-(cp.z+f.z*tt), e=wp.x-(cp.x+f.x*tt);
  return ${BEND.toFixed(5)}*d*d+${(BEND * .22).toFixed(5)}*e*e;
}`;
const PROJECT_BENT = `
vec4 bwp=vec4(transformed,1.0);
#ifdef USE_INSTANCING
  bwp=instanceMatrix*bwp;
#endif
bwp=modelMatrix*bwp;
bwp.y-=bendDrop(bwp.xyz);
vec4 mvPosition=viewMatrix*bwp;
gl_Position=projectionMatrix*mvPosition;`;
for (const k of ['lambert', 'basic', 'points']) {
  THREE.ShaderLib[k].vertexShader = THREE.ShaderLib[k].vertexShader.replace('void main() {', BEND_GLSL + '\nvoid main() {').replace('#include <project_vertex>', PROJECT_BENT);
}
// CPU 端同樣的彎曲，用來把 3D 位置換成螢幕座標
const _cf = V3();
function bendY(cam, x, z) { if (cam.position.x > 150) return 0; cam.getWorldDirection(_cf); const t = lerp(9, cam.position.y / Math.max(.05, -_cf.y), sstep(.1, .2, -_cf.y)); const d = z - (cam.position.z + _cf.z * t), e = x - (cam.position.x + _cf.x * t); return BEND * d * d + BEND * .22 * e * e; }

/* ===== 讀取烘焙好的模型 ===== */
const ASSET = window.ASSETS;
const BIN = (() => { const s = atob(ASSET.bin), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ASSET.bin = null; return u.buffer; })();
const S2L = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
function decodeGeo(m) {
  const n = m.n, P = new Uint16Array(BIN, m.p, n * 3), N = new Int8Array(BIN, m.o, n * 3), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = m.mn[k] + P[i] / 65535 * (m.mx[k] - m.mn[k]); nor[i] = N[i] / 127; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(BIN, m.x, m.i), 1));
  if (m.c !== undefined) { const C = new Uint8Array(BIN, m.c, n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) col[i] = S2L[C[i]]; g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  return g;
}
const geoCache = {};
// 取得道具幾何：底部貼地、水平置中、套用縮放
function propGeo(name, scale = 1, keep = false) {
  const key = name + '|' + scale + keep; if (geoCache[key]) return geoCache[key];
  const g = decodeGeo(ASSET.props[name]), m = ASSET.props[name];
  if (!keep) g.translate(-(m.mn[0] + m.mx[0]) / 2, -m.mn[1], -(m.mn[2] + m.mx[2]) / 2);
  g.scale(scale, scale, scale); return geoCache[key] = g;
}

/* ===== 用基本形狀組模型 ===== */
const _col = new THREE.Color();
const lin = hex => { _col.set(hex); return [S2L[Math.round(_col.r * 255)], S2L[Math.round(_col.g * 255)], S2L[Math.round(_col.b * 255)]]; };
class Shape {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  add(geo, color, o = {}) {
    const m = new THREE.Matrix4().compose(V3(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), V3(...(o.s || [1, 1, 1])));
    const g = geo.clone().applyMatrix4(m), P = g.attributes.position, N = g.attributes.normal, b = this.pos.length / 3, sh = o.shade === undefined ? .16 : o.shade;
    const c = color ? lin(color) : null, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) {
      this.pos.push(P.getX(i), P.getY(i), P.getZ(i)); this.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      const f = 1 - sh + sh * N.getY(i); if (c) this.col.push(c[0] * f, c[1] * f, c[2] * f); else this.col.push(C.getX(i), C.getY(i), C.getZ(i));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(g.index.getX(i) + b); else for (let i = 0; i < P.count; i++) this.idx.push(i + b);
    return this;
  }
  // 小零件自動用較少的面；Shape.lod<1 時整體再精簡（場景裡大量重複的東西用）
  ball(rx, ry, rz, x, y, z, c, o = {}) { const r = Math.max(rx, ry, rz), k = (r < .05 ? .55 : r < .13 ? .72 : 1) * Shape.lod, sg = Math.max(5, Math.round((o.seg || 14) * k)), rg = Math.max(4, Math.round((o.ring || 10) * k)); return this.add(ballGeo(sg, rg), c, { p: [x, y, z], s: [rx, ry, rz], ...o }); }
  cyl(r1, r2, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 10), c, { p: [x, y, z], ...o }); }
  box(w, h, d, x, y, z, c, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), c, { p: [x, y, z], ...o }); }
  tor(r, t, x, y, z, c, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 6, o.seg || 18, o.arc || Math.PI * 2), c, { p: [x, y, z], ...o }); }
  prop(name, s, o = {}) { return this.add(propGeo(name, s), null, o); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); return g; }
}

Shape.lod = 1;
const ballCache = {}, ballGeo = (a, b) => ballCache[a + '_' + b] || (ballCache[a + '_' + b] = new THREE.SphereGeometry(1, a, b));
const low = f => { Shape.lod = .5; const g = f(); Shape.lod = 1; return g; };

/* ===== 共用材質 ===== */
const U = { time: { value: 0 }, snow: { value: 0 }, wind: { value: 1 }, cut: { value: new THREE.Vector4(0, 10, 640, 380) } }; // cut：鏡頭與主角之間的遮擋物要挖洞（半徑, 主角距離, 畫面中心）
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const MAT2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const outdoor = (o, sway) => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uSnow = U.snow; s.uniforms.uTime = U.time; s.uniforms.uWind = U.wind; s.uniforms.uCut = U.cut;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCut;').replace('#include <clipping_planes_fragment>', `
      if(uCut.x>0.&&vViewPosition.z<uCut.y-1.1){ float r=length((gl_FragCoord.xy-uCut.zw)/uCut.w)/uCut.x; float a=smoothstep(.55,1.,r)*.86+.0+smoothstep(uCut.y-1.5,uCut.y-1.1,vViewPosition.z); vec2 q=mod(floor(gl_FragCoord.xy),4.); float d=mod(q.x*5.+q.y*7.+floor(q.y/2.)*3.,16.)/16.; if(r<1.&&a<=d+.02) discard; }`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSnow,uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vColor.rgb=mix(vColor.rgb,vec3(.86,.92,1.),smoothstep(.45,.8,objectNormal.y)*uSnow);
      ${sway ? `{ vec4 ip=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        ip=instanceMatrix*ip;
        #endif
        float h=max(0.,position.y); transformed.x+=sin(uTime*1.7+ip.x*.6+ip.z*.4)*${sway}*h*uWind; }` : ''}`);
  };
  m.customProgramCacheKey = () => 'out' + (sway || 0); return m;
};
const MAT_OUT = outdoor({}), MAT_TREE = outdoor({}, '.012'), MAT_GRASS = outdoor({ side: THREE.DoubleSide }, '.16');
const GLOW_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

/* ===== 角色：KayKit 骨架＋可換色服裝＋自製動物頭 ===== */
const BONES = ASSET.bones.map(b => ({ ...b, n: b.n.replace(/\.(l|r)$/, (_, s) => s.toUpperCase()) }));
const CLIPS = {};
for (const [k, c] of Object.entries(ASSET.clips)) {
  const T = Float32Array.from({ length: c.n }, (_, i) => c.d * i / (c.n - 1)), Q = new Int16Array(BIN, c.q, c.n * BONES.length * 4), H = new Float32Array(BIN, c.h, c.n * 3), tr = [];
  BONES.forEach((b, bi) => { const v = new Float32Array(c.n * 4); for (let i = 0; i < c.n; i++)for (let j = 0; j < 4; j++)v[i * 4 + j] = Q[(i * BONES.length + bi) * 4 + j] / 32767; tr.push(new THREE.QuaternionKeyframeTrack(b.n + '.quaternion', T, v)); });
  tr.push(new THREE.VectorKeyframeTrack('hips.position', T, H)); CLIPS[k] = new THREE.AnimationClip(k, c.d, tr);
}
function partGeo(name, pal) {
  const m = ASSET.parts[name], g = decodeGeo(m), n = m.n, K = new Uint8Array(BIN, m.k, n), L = new Uint8Array(BIN, m.l, n), col = new Float32Array(n * 3), P = {};
  for (const [c, h] of Object.entries(m.pal)) P[c] = lin(pal && pal[c] ? pal[c] : '#' + h);
  for (let i = 0; i < n; i++) { const c = P[K[i]], f = Math.pow(L[i] / 128, 1.5); for (let j = 0; j < 3; j++)col[i * 3 + j] = Math.min(1, c[j] * f); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(BIN, m.j, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(BIN, m.w, n * 4), 4, true));
  return g;
}
const shade = (hex, f) => { _col.set(hex); const h = {}; _col.getHSL(h); _col.setHSL(h.h, clamp(h.s * (f < 1 ? 1.05 : .95)), clamp(h.l * f)); return '#' + _col.getHexString(); };
// 服裝：把「主色、配色、皮膚」對應到貼圖色格
const OUTFIT = {
  Mage: { n: '長外套', f: (c, a, s) => ({ 8: c, 9: c, 15: shade(c, .62), 3: a, 4: a, 16: '#ffffff', 5: shade(a, .75), 18: a, 19: '#8a5a41', 23: s }) },
  Rogue: { n: '短斗篷裝', f: (c, a, s) => ({ 8: c, 9: a, 5: shade(a, .8), 6: '#8a5a41', 15: '#7a5240', 21: s, 19: '#a06a4b', 3: '#e8eef0', 0: s }) },
  Barbarian: { n: '背帶工裝', f: (c, a, s) => ({ 8: c, 9: c, 6: a, 7: shade(a, .75), 10: '#ffffff', 15: shade(a, .7), 23: s, 19: '#7b5a48', 3: '#e8d9a0' }) },
};
function eyesGeo(o = {}) {
  const s = new Shape(), dx = o.dx || .19, y = o.y || .36, z = o.z || .445, c = o.c || '#2b2230', k = o.k || 1;
  for (const q of [-1, 1]) { s.ball(.066 * k, .098 * k, .035, 0 + q * dx, y, z, c, { shade: .05, r: [0, q * .32, 0] }); s.ball(.024 * k, .032 * k, .014, q * dx - .018 + q * .008, y + .042 * k, z + .03, '#ffffff', { shade: 0 }); s.ball(.012 * k, .014 * k, .01, q * dx + .022, y - .03 * k, z + .031, '#ffffff', { shade: 0 }); }
  return s.geo();
}
// 座標相對於頭骨：頭中心約 (0,.42,0)，半徑約 .5
const HEADS = {
  base(s, c, belly) { s.ball(.56, .49, .5, 0, .42, 0, c, { seg: 24, ring: 16 }); s.ball(.5, .33, .46, 0, .27, .03, c, { seg: 20, ring: 12 }); if (belly) s.ball(.27, .19, .2, 0, .235, .36, belly, { seg: 16 }); },
  nose(s, c = '#3a2a2a', y = .315, z = .56, r = 1) { s.ball(.055 * r, .04 * r, .035, 0, y, z, c, { shade: .05 }); },
  mouth(s, y = .2, z = .545, c = '#5a3a38') { for (const q of [-1, 1]) s.add(new THREE.TorusGeometry(.045, .011, 5, 8, Math.PI), c, { p: [q * .045, y + .03, z], r: [0, 0, Math.PI], shade: 0 }); },
  blush(s, c = '#ff9c94', x = .335, y = .23, z = .375) { for (const q of [-1, 1]) s.ball(.075, .045, .03, q * x, y, z, c, { shade: 0, r: [0, q * .75, 0] }); },
  ear(s, c, inn, x, y, h, w, tilt, z = 0) { for (const q of [-1, 1]) { s.add(new THREE.ConeGeometry(1, 1, 12), c, { p: [q * x, y, z], r: [0, 0, -q * tilt], s: [w, h, w * .55] }); s.add(new THREE.ConeGeometry(1, 1, 12), inn, { p: [q * (x - .005), y - h * .06, z + w * .28], r: [0, 0, -q * tilt], s: [w * .6, h * .72, w * .35], shade: .04 }); } },
  round(s, c, inn, x, y, r, z = 0) { for (const q of [-1, 1]) { s.ball(r, r, r * .55, q * x, y, z, c); s.ball(r * .6, r * .6, r * .4, q * x, y - .01, z + r * .28, inn, { shade: .04 }); } },
  otter(s) { const c = '#8d6448', b = '#f6e3c8'; HEADS.base(s, c, b); s.ball(.21, .15, .13, 0, .27, .45, b); HEADS.round(s, c, '#c98f74', .46, .66, .115); HEADS.nose(s, '#3a2525', .345, .575, 1.25); HEADS.mouth(s, .215, .57); HEADS.blush(s, '#e88f76'); },
  turtle(s) { const c = '#9cc26a'; HEADS.base(s, c); s.ball(.3, .16, .22, 0, .2, .33, '#c9df97'); for (const q of [-1, 1]) { s.tor(.125, .017, q * .19, .37, .5, '#7a4a2a', { r: [0, q * .3, 0], shade: 0 }); s.ball(.016, .016, .012, q * .035, .29, .565, '#4a6a34', { shade: 0 }); s.ball(.17, .05, .06, q * .19, .565, .405, '#f4f1e6', { r: [0, q * .35, -q * .12] }); } s.box(.13, .02, .02, 0, .385, .535, '#7a4a2a', { shade: 0 }); HEADS.mouth(s, .17, .55, '#4a6a34'); HEADS.blush(s, '#f2b27a'); },
  shiba(s) { const c = '#e99a4c', b = '#fff3e2'; HEADS.base(s, c, b); for (const q of [-1, 1]) { s.ball(.2, .19, .14, q * .29, .2, .3, b); s.ball(.055, .035, .03, q * .19, .53, .42, b, { shade: .02 }); } s.ball(.14, .1, .12, 0, .26, .47, b); HEADS.ear(s, c, '#ffd9bd', .33, .9, .3, .17, .22); HEADS.nose(s, '#33262a', .33, .58); HEADS.mouth(s, .215, .575); HEADS.blush(s); },
  cat(s) { const c = '#d8a765', d = '#7c5230', b = '#fff4e0'; HEADS.base(s, c, b); for (const q of [-1, 1]) { s.ball(.1, .075, .07, q * .075, .245, .49, b); s.ball(.028, .15, .03, q * .1, .68, .355, d, { r: [-.7, 0, q * .08], shade: .05 }); s.ball(.03, .1, .03, q * .5, .42, .16, d, { r: [0, 0, q * 1.35], shade: .05 }); s.ball(.03, .08, .03, q * .5, .31, .19, d, { r: [0, 0, q * 1.35], shade: .05 }); s.ball(.03, .11, .03, q * .19, .53, .43, b, { r: [0, 0, 1.45 * q], shade: 0 }); } HEADS.ear(s, c, '#ffc2b0', .34, .88, .27, .19, .28); HEADS.nose(s, '#e0736e', .31, .545, .8); HEADS.mouth(s, .205, .55); HEADS.blush(s); },
  bear(s) { const c = '#3c3a45', b = '#d9b48c'; HEADS.base(s, c); s.ball(.2, .15, .16, 0, .25, .42, b); HEADS.round(s, c, '#7a6a72', .39, .8, .165); HEADS.nose(s, '#211d25', .32, .575, 1.3); HEADS.mouth(s, .195, .565); HEADS.blush(s, '#c9696c'); },
  rabbit(s) { const c = '#fbeef0', p = '#ffb3c0'; HEADS.base(s, c); s.ball(.13, .09, .1, 0, .25, .45, '#ffffff'); for (const q of [-1, 1]) { s.ball(.115, .4, .075, q * .2, 1.15, -.02, c, { r: [.08, 0, -q * .16] }); s.ball(.065, .31, .05, q * .2, 1.13, .035, p, { r: [.08, 0, -q * .16], shade: .04 }); } HEADS.nose(s, '#f2788c', .3, .545, .8); HEADS.mouth(s, .195, .54); HEADS.blush(s, '#ffa5b5'); },
  deer(s) { const c = '#b9794a', b = '#fdeedb'; HEADS.base(s, c); s.ball(.18, .15, .2, 0, .25, .42, b); for (const q of [-1, 1]) { s.ball(.2, .085, .06, q * .57, .66, -.02, c, { r: [0, 0, q * .35] }); s.ball(.13, .05, .05, q * .57, .655, .025, '#f4c9ad', { r: [0, 0, q * .35], shade: .04 }); const a = '#7d5a3e'; s.cyl(.028, .042, .36, q * .2, 1.0, -.04, a, { r: [0, 0, -q * .3] }); s.cyl(.02, .03, .22, q * .17, 1.18, -.04, a, { r: [0, 0, q * .45] }); s.cyl(.02, .03, .24, q * .315, 1.24, -.04, a, { r: [0, 0, -q * .35] }); s.ball(.034, .034, .034, q * .255, 1.165, -.04, a); for (const [x, y] of [[.13, .74], [.29, .72], [.23, .84]]) s.ball(.035, .035, .025, q * x, y + .0, .5 * Math.sqrt(Math.max(.02, 1 - (x / .56) ** 2 - ((y - .42) / .49) ** 2)) - .008, b, { shade: 0 }); } HEADS.nose(s, '#3a2a2e', .32, .6, 1.1); HEADS.mouth(s, .19, .59); HEADS.blush(s, '#f08f78'); },
  penguin(s) { const c = '#3d5a80', b = '#ffffff'; HEADS.base(s, c); for (const q of [-1, 1]) s.ball(.25, .24, .2, q * .16, .33, .31, b, { shade: .06 }); s.ball(.26, .16, .2, 0, .2, .3, b, { shade: .06 }); s.add(new THREE.ConeGeometry(.1, .22, 10), '#ffa53d', { p: [0, .255, .57], r: [Math.PI / 2, 0, 0], s: [1.2, 1, .75] }); s.ball(.05, .12, .05, -.03, .93, -.02, c, { r: [0, 0, .5] }); s.ball(.04, .1, .04, .05, .92, -.02, c, { r: [0, 0, -.5] }); HEADS.blush(s, '#ffa39a', .345, .23, .39); },
  fox(s) { const c = '#e0693a', b = '#fff6ea'; HEADS.base(s, c); for (const q of [-1, 1]) s.ball(.25, .17, .16, q * .27, .18, .27, b, { r: [0, 0, q * .3] }); s.ball(.12, .1, .19, 0, .25, .46, b); HEADS.ear(s, c, '#fff0e0', .33, .95, .36, .19, .2); for (const q of [-1, 1]) s.add(new THREE.ConeGeometry(1, 1, 12), '#4a2f33', { p: [q * .354, 1.065, 0], r: [0, 0, -q * .2], s: [.075, .14, .05] }); HEADS.nose(s, '#33262a', .305, .645); HEADS.mouth(s, .19, .575); HEADS.blush(s, '#ff8f7a'); },
  frog(s) { const c = '#6cc06a', b = '#e6f5c4'; HEADS.base(s, c); s.ball(.42, .17, .3, 0, .2, .24, b); for (const q of [-1, 1]) { s.ball(.175, .175, .165, q * .27, .8, .16, c); s.ball(.125, .13, .06, q * .28, .81, .285, '#ffffff', { shade: .03, r: [0, q * .2, 0] }); s.ball(.014, .014, .01, q * .05, .36, .505, '#3f7d40', { shade: 0 }); } s.add(new THREE.TorusGeometry(.22, .013, 5, 16, Math.PI), '#3f7d40', { p: [0, .29, .515], r: [0.12, 0, Math.PI], s: [1, .45, 1], shade: 0 }); HEADS.blush(s, '#ff9f8a', .36, .33, .36); },
};
Object.assign(HEADS, {
  sheep(s) { const c = '#f2d3b8', w = '#fffaf2'; HEADS.base(s, c); s.ball(.16, .11, .13, 0, .24, .42, '#fbe6d3'); for (const [x, y, z, r] of [[0, .88, .05, .27], [.26, .82, .06, .23], [-.26, .82, .06, .23], [.46, .62, -.06, .2], [-.46, .62, -.06, .2], [0, .78, -.3, .32], [.33, .55, -.33, .29], [-.33, .55, -.33, .29], [0, .4, -.42, .28], [.13, .93, .2, .16], [-.14, .92, .2, .16]]) s.ball(r, r * .92, r, x, y, z, w); for (const q of [-1, 1]) { s.ball(.2, .075, .07, q * .62, .42, .02, c, { r: [0, 0, -q * .45] }); s.ball(.12, .04, .05, q * .62, .415, .06, '#f3b6a6', { r: [0, 0, -q * .45], shade: .04 }); } HEADS.nose(s, '#e58e86', .3, .55, .85); HEADS.mouth(s, .2, .545); HEADS.blush(s, '#ff9f98'); },
  panda(s) { const c = '#fdfbf6', k = '#3b3944'; HEADS.base(s, c); HEADS.round(s, k, '#5a5663', .4, .82, .165); for (const q of [-1, 1]) s.ball(.15, .19, .1, q * .22, .37, .375, k, { r: [0, q * .35, q * .35] }); s.ball(.14, .1, .1, 0, .235, .44, '#ffffff'); HEADS.nose(s, '#2a2730', .29, .545, 1.05); HEADS.mouth(s, .185, .54); HEADS.blush(s, '#ffa9a0', .36, .17, .36); },
  tiger(s) { const c = '#f5a13a', b = '#fff5e6', d = '#4a3328'; HEADS.base(s, c); for (const q of [-1, 1]) { s.ball(.2, .17, .14, q * .28, .19, .29, b); s.ball(.1, .08, .08, q * .075, .24, .48, b); s.ball(.17, .03, .03, q * .44, .47, .27, d, { r: [0, q * .95, -q * .2], shade: .05 }); s.ball(.14, .028, .03, q * .5, .35, .2, d, { r: [0, q * 1.1, 0], shade: .05 }); s.ball(.03, .1, .03, q * .19, .73, .33, d, { r: [-.75, 0, q * .35], shade: .05 }); s.ball(.05, .03, .03, q * .19, .53, .43, b, { shade: .02 }); } s.ball(.03, .14, .03, 0, .75, .345, d, { r: [-.75, 0, 0], shade: .05 }); HEADS.round(s, c, '#fff0dc', .4, .84, .15); HEADS.nose(s, '#e57368', .315, .555); HEADS.mouth(s, .205, .555); HEADS.blush(s); },
  koala(s) { const c = '#a7b1bd'; HEADS.base(s, c); s.ball(.2, .13, .12, 0, .2, .41, '#eef1f3'); HEADS.round(s, c, '#f7e4e6', .54, .74, .25); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.ball(.07, .07, .06, q * (.5 + i * .075), .56 + (i % 2) * .05, .02, '#e8ecef'); s.ball(.095, .14, .08, 0, .33, .5, '#3d3f4c'); HEADS.mouth(s, .15, .525); HEADS.blush(s, '#f5a3a0'); },
  platypus(s) { const c = '#6f5a86', b = '#ffb84a'; HEADS.base(s, c); s.ball(.31, .06, .3, 0, .27, .56, b, { seg: 18 }); s.ball(.28, .045, .26, 0, .2, .53, shade(b, .86), { seg: 18 }); for (const q of [-1, 1]) { s.ball(.02, .015, .02, q * .06, .325, .68, '#a86a1f', { shade: 0 }); s.ball(.13, .1, .05, q * .26, .6, .37, '#8d78a6', { r: [0, q * .4, 0] }); } for (const q of [-1, 0, 1]) s.ball(.03, .1, .03, q * .05, .94, -.02, c, { r: [0, 0, -q * .5] }); HEADS.blush(s, '#ff9fae', .36, .3, .37); },
});
const EYES = { panda: { y: .385, z: .465, c: '#16151b', k: .82 }, koala: { dx: .235, y: .42 }, platypus: { y: .46, z: .43 }, frog: { dx: .285, y: .815, z: .345, k: .72 }, penguin: { y: .37, z: .485 }, bear: { c: '#1b1820', y: .385, z: .455 }, turtle: { z: .47, k: .8 }, rabbit: { c: '#5a2f42' } };
function tailGeo(kind) {
  const s = new Shape();
  if (kind === 'shiba') { s.tor(.12, .075, 0, .12, -.34, '#e99a4c', { r: [0, Math.PI / 2, 0], arc: 5 }); }
  else if (kind === 'cat') { s.ball(.07, .07, .2, 0, .02, -.42, '#d8a765', { r: [.5, 0, 0] }); s.ball(.065, .17, .065, 0, .2, -.6, '#d8a765', { r: [-.25, 0, 0] }); s.ball(.067, .06, .067, 0, .36, -.63, '#7c5230'); }
  else if (kind === 'fox') { s.ball(.14, .13, .28, 0, .05, -.5, '#e0693a', { r: [.45, 0, 0] }); s.ball(.1, .1, .14, 0, .18, -.72, '#fff6ea', { r: [.45, 0, 0] }); }
  else if (kind === 'rabbit') s.ball(.13, .13, .12, 0, .02, -.36, '#ffffff');
  else if (kind === 'bear') s.ball(.09, .09, .08, 0, .02, -.36, '#3c3a45');
  else if (kind === 'deer') s.ball(.08, .1, .09, 0, .06, -.36, '#fdeedb');
  else if (kind === 'otter') s.ball(.1, .07, .34, 0, -.1, -.5, '#8d6448', { r: [-.35, 0, 0] });
  else if (kind === 'sheep') s.ball(.12, .12, .11, 0, .04, -.36, '#fffaf2');
  else if (kind === 'panda') s.ball(.1, .1, .09, 0, .02, -.36, '#fdfbf6');
  else if (kind === 'tiger') { for (let i = 0; i < 6; i++) s.ball(.06, .06, .08, 0, .02 + i * i * .012, -.36 - i * .07, i % 2 ? '#4a3328' : '#f5a13a'); }
  else if (kind === 'platypus') s.ball(.17, .05, .28, 0, -.05, -.5, '#5d4a73', { r: [-.3, 0, 0] });
  else if (kind === 'penguin') s.ball(.12, .05, .14, 0, 0, -.36, '#3d5a80', { r: [-.3, 0, 0] });
  else return null; return s.geo();
}
const FUR = { sheep: '#f2d3b8', panda: '#3b3944', tiger: '#f5a13a', koala: '#a7b1bd', platypus: '#6f5a86', otter: '#8d6448', turtle: '#9cc26a', shiba: '#e99a4c', cat: '#d8a765', bear: '#3c3a45', rabbit: '#fbeef0', deer: '#b9794a', penguin: '#3d5a80', fox: '#e0693a', frog: '#6cc06a' };
class Actor {
  constructor(o) {
    this.o = o; this.root = new THREE.Group(); this.rig = new THREE.Group(); this.root.add(this.rig); this.scale = o.scale || .56; this.rig.scale.setScalar(this.scale);
    this.b = {}; const bones = BONES.map(b => { const x = new THREE.Bone(); x.name = b.n; x.position.set(...b.t); x.quaternion.set(...b.r); x.scale.set(...b.s); this.b[b.n] = x; return x; });
    BONES.forEach((b, i) => b.p < 0 ? this.rig.add(bones[i]) : bones[b.p].add(bones[i]));
    this.sk = new THREE.Skeleton(bones, BONES.map(b => new THREE.Matrix4().fromArray(b.i)));
    this.mixer = new THREE.AnimationMixer(this.rig); this.acts = {}; this.parts = []; this.dress(o); this.tool = null; this.blink = rand(1, 4);
    this.play('idle', { fade: 0 });
  }
  skin(name, pal) { const m = new THREE.SkinnedMesh(partGeo(name, pal), MAT); m.castShadow = true; m.frustumCulled = false; this.rig.add(m); m.bind(this.sk, new THREE.Matrix4()); this.parts.push(m); return m; }
  attach(geo, bone, mat = MAT) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.frustumCulled = false; this.b[bone].add(m); this.parts.push(m); return m; }
  dress(o) {
    for (const p of this.parts) { p.parent.remove(p); p.geometry.dispose(); } this.parts = []; this.o = o;
    const skin = o.animal ? (o.paw || FUR[o.animal]) : o.skin; this.skin(o.body + '_body', OUTFIT[o.body].f(o.color, o.accent, skin));
    if (o.animal) {
      const s = new Shape(); HEADS[o.animal](s); this.attach(s.geo(), 'head'); this.eyes = this.attach(eyesGeo(EYES[o.animal]), 'head'); this.eyeY = (EYES[o.animal] || {}).y || .36;
      const t = tailGeo(o.animal); if (t) this.tail = this.attach(t, 'hips');
      if (o.animal === 'turtle') { const q = new Shape(); q.ball(.43, .5, .26, 0, .05, -.3, '#6f8a45', { seg: 18 }); q.ball(.36, .42, .24, 0, .06, -.37, '#8aa656', { seg: 6, ring: 5 }); this.attach(q.geo(), 'chest'); }
      if (o.scarf) { const q = new Shape(); q.tor(.3, .085, 0, .3, .02, o.scarf, { r: [Math.PI / 2, 0, 0], s: [1, 1, .9] }); q.box(.13, .3, .05, .16, .12, .33, o.scarf, { r: [-.1, 0, .1] }); this.attach(q.geo(), 'chest'); }
    } else {
      const hc = o.hairColor, pal = { 0: o.skin, 1: hc, 9: hc }; this.skin(o.hair + '_head', pal);
      const s = new Shape(); HEADS.blush(s, '#ff9486', .315, .2, .385); s.ball(.03, .022, .03, 0, .285, .478, shade(o.skin, .9), { shade: .05 }); s.add(new THREE.TorusGeometry(.055, .012, 5, 10, Math.PI), '#9a4b40', { p: [0, .205, .468], r: [0, 0, Math.PI], shade: 0 }); this.attach(s.geo(), 'head');
      this.eyes = this.attach(eyesGeo({ y: .345, z: .43, k: 1.02 }), 'head'); this.eyeY = .345;
      const w = this.wear(o.acc, o.hair === 'Knight' ? .1 : 0); if (w) this.attach(w, 'head');
    }
    this.eyes.castShadow = false;
  }
  wear(k, dy) {
    const s = new Shape();
    if (k === 'hat') { s.cyl(.78, .8, .035, 0, .74 + dy, -.02, '#f1cf82', { seg: 26, r: [-.1, 0, 0] }); s.ball(.53, .4, .53, 0, .74 + dy, -.02, '#f6dc9a', { seg: 22 }); s.cyl(.545, .555, .1, 0, .8 + dy, -.03, '#e8695a', { seg: 24, r: [-.1, 0, 0] }); }
    else if (k === 'flower') { for (let i = 0; i < 5; i++) { const a = i * 1.257; s.ball(.075, .075, .03, .37 + Math.sin(a) * .085, .72 + dy * .5 + Math.cos(a) * .085, .3, '#ffffff', { r: [0, .7, 0], shade: .1 }); } s.ball(.05, .05, .04, .385, .72 + dy * .5, .325, '#ffc933'); }
    else if (k === 'glass') { for (const q of [-1, 1]) { s.tor(.13, .018, q * .19, .345, .475, '#3b4a6b', { r: [0, q * .25, 0], shade: 0 }); s.cyl(.012, .012, .32, q * .42, .36, .28, '#3b4a6b', { r: [1.3, 0, q * .3] }); } s.box(.12, .02, .02, 0, .36, .51, '#3b4a6b', { shade: 0 }); }
    else if (k === 'ears') { for (const q of [-1, 1]) { s.ball(.15, .15, .08, q * .33, .87 + dy, 0, '#a9744f'); s.ball(.09, .09, .06, q * .33, .865 + dy, .045, '#f0b8a0', { shade: .04 }); } s.tor(.5, .028, 0, .42, 0, '#a9744f', { arc: Math.PI, s: [1, 1.02 + dy, 1] }); }
    else if (k === 'santa') { s.tor(.46, .085, 0, .7 + dy, -.02, '#ffffff', { r: [Math.PI / 2 - .1, 0, 0], seg: 20 }); s.ball(.45, .3, .45, 0, .74 + dy, -.02, '#e2463b', { seg: 18 }); s.add(new THREE.ConeGeometry(.33, .62, 14), '#e2463b', { p: [.13, 1.13 + dy, -.07], r: [-.12, 0, -.42] }); s.ball(.105, .105, .105, .29, 1.41 + dy, -.11, '#ffffff'); }
    else if (k === 'party') { s.add(new THREE.ConeGeometry(.27, .62, 16), '#ff6f8f', { p: [0, 1.12 + dy, -.02] }); for (let i = 0; i < 3; i++) s.tor(.21 - i * .065, .018, 0, .95 + i * .15 + dy, -.02, '#ffe05a', { r: [Math.PI / 2, 0, 0], seg: 14 }); s.ball(.085, .085, .085, 0, 1.45 + dy, -.02, '#ffffff'); }
    else if (k === 'bow') { for (const q of [-1, 1]) s.ball(.17, .115, .06, q * .15, .96 + dy, .1, '#ff6f8f', { r: [0, 0, q * .35] }); s.ball(.055, .06, .06, 0, .95 + dy, .115, '#e84f73'); }
    else if (k === 'phones') { s.tor(.53, .035, 0, .42, 0, '#3f5fa8', { arc: Math.PI, s: [1, 1.05 + dy, 1] }); for (const q of [-1, 1]) { s.cyl(.17, .17, .1, q * .55, .4, 0, '#3f5fa8', { r: [0, 0, Math.PI / 2], seg: 14 }); s.cyl(.12, .12, .03, q * .61, .4, 0, '#ffcb3d', { r: [0, 0, Math.PI / 2], seg: 14 }); } }
    else if (k === 'bamboo') { s.add(new THREE.ConeGeometry(.85, .5, 22), '#dcb469', { p: [0, 1.0 + dy, -.02] }); s.add(new THREE.ConeGeometry(.3, .18, 16), '#c79a4d', { p: [0, 1.18 + dy, -.02] }); }
    else if (k === 'crown') { s.cyl(.4, .38, .16, 0, .86 + dy, 0, '#ffcb3d', { seg: 18 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52; s.add(new THREE.ConeGeometry(.09, .22, 6), '#ffcb3d', { p: [Math.sin(a) * .36, 1.02 + dy, Math.cos(a) * .36] }); s.ball(.045, .045, .045, Math.sin(a) * .36, 1.14 + dy, Math.cos(a) * .36, i % 2 ? '#ff6f52' : '#5fd0c0'); } }
    else return null; return s.geo();
  }
  play(n, o = {}) {
    if (this.cur === n && !o.force) { if (o.speed) this.acts[n].timeScale = o.speed; return this.acts[n]; }
    const a = this.acts[n] || (this.acts[n] = this.mixer.clipAction(CLIPS[n])), p = this.acts[this.cur], f = o.fade === undefined ? .16 : o.fade;
    this.seq = (this.seq || 0) + 1; this.once = !!o.once; a.reset(); a.timeScale = o.speed || 1; a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!o.once; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (p && p !== a) { if (f) a.crossFadeFrom(p, f, false); else p.stop(); } this.cur = n; return a;
  }
  // 離場時把模型與骨架貼圖一起釋放，不然每換一次島就會多佔一份記憶體
  dispose() { if (this.root.parent) this.root.parent.remove(this.root); for (const p of this.parts) p.geometry.dispose(); this.parts = []; this.sk.dispose(); this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.rig); }
  hold(geo, o = {}) { if (this.tool) { this.tool.parent.remove(this.tool); this.tool = null; } if (!geo) return; const m = this.tool = new THREE.Mesh(geo, MAT2); m.castShadow = true; m.frustumCulled = false; m.position.set(...(o.p || [0, 0, 0])); m.rotation.set(...(o.r || [0, 0, 0])); m.scale.setScalar(o.s || 1); this.b[o.bone || 'handslotR'].add(m); return m; }
  update(dt) {
    this.mixer.update(dt); this.blink -= dt; const c = this.blink < 0 ? (this.blink < -.13 ? (this.blink = rand(1.8, 5), 1) : .08) : 1;
    this.eyes.scale.y = this.shut ? .1 : c; this.eyes.position.y = this.eyeY * (1 - this.eyes.scale.y);
    if (this.tail && this.o.animal !== 'otter') this.tail.rotation.y = Math.sin(U.time.value * (this.happy ? 14 : 3) + this.blink) * (this.happy ? .35 : .12);
  }
}

/* ===== 物品圖示：直接拍 3D 模型 ===== */
const Icons = {
  cache: {}, init() {
    const r = this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(112, 112, false); r.outputEncoding = THREE.sRGBEncoding; r.setClearColor(0, 0);
    this.s = new THREE.Scene(); this.s.add(new THREE.HemisphereLight(0xffffff, 0xb9c9b0, .95)); const d = new THREE.DirectionalLight(0xffffff, .75); d.position.set(498, 6, 5); d.target.position.set(500, 0, 0); this.s.add(d, d.target); this.cam = new THREE.PerspectiveCamera(24, 1, .01, 200);
  },
  q: new Map(), BLANK: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  // 圖示在背景一張一張產生，好了再補進畫面
  flush(ms = 5) { if (!this.q.size) return; const t = performance.now(); for (const [k, f] of this.q) { this.q.delete(k); const u = f(); for (const e of document.querySelectorAll(`img[data-ic="${k}"]`)) { e.src = u; e.removeAttribute('data-ic'); } if (performance.now() - t > ms) break; } },
  of(key, make, az = .55, el = .5) {
    if (this.cache[key]) return this.cache[key]; if (!this.r) this.init();
    const g = make(), m = new THREE.Mesh(g, MAT2); m.position.x = 500; this.s.add(m); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V3()), R = g.boundingBox.getSize(V3()).length() / 2 || 1; c.x += 500;
    const dir = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); this.cam.position.copy(c).addScaledVector(dir, R * 4.55); this.cam.near = R * .5; this.cam.far = R * 12; this.cam.updateProjectionMatrix(); this.cam.lookAt(c); this.r.render(this.s, this.cam); this.s.remove(m);
    return this.cache[key] = this.r.domElement.toDataURL();
  }
};

/* ===== 聲音：全部用 WebAudio 即時合成 ===== */
const Sound = {
  music: .5, sfx: .7, init() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.music * .5; this.e = c.createGain(); this.e.gain.value = this.sfx;
    const comp = c.createDynamicsCompressor(); this.m.connect(comp); this.e.connect(comp); comp.connect(c.destination);
    const d = c.createDelay(1); d.delayTime.value = .31; const fb = c.createGain(); fb.gain.value = .27; const lp = c.createBiquadFilter(); lp.frequency.value = 2100; this.echo = c.createGain(); this.echo.gain.value = .3; this.echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.m);
    const n = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), x = n.getChannelData(0); let b = 0; for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; x[i] = w * .5 + b * 4; }
    const loop = (f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = f; bp.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(bp); bp.connect(g); g.connect(this.e); s.start(); return { g, bp }; };
    this.sea = loop(480, .4); this.rainS = loop(2600, .2); this.next = c.currentTime + .2; this.step = 0;
  },
  vol() { if (!this.c) return; this.m.gain.value = this.music * .5; this.e.gain.value = this.sfx; },
  tone(f, t, d, v, type = 'sine', out, slide) { const c = this.c; if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out || this.e); if (out === this.m) g.connect(this.echo); o.start(t); o.stop(t + d + .05); },
  noise(t, d, v, f, type = 'bandpass', out) { const c = this.c; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = .9; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out || this.e); s.start(t, Math.random()); s.stop(t + d + .02); },
  fx(n) {
    if (!this.c) return; const t = this.c.currentTime, T = (f, a, d, v, ty, sl) => this.tone(f, t + a, d, v, ty, null, sl), N = (a, d, v, f, ty) => this.noise(t + a, d, v, f, ty);
    ({
      pop: () => { T(520, 0, .1, .22, 'sine', 980); }, step: () => N(0, .05, .05, rand(700, 1100)), sand: () => N(0, .08, .05, rand(2200, 3000)), wood: () => T(rand(170, 210), 0, .06, .1, 'triangle', 120),
      ui: () => T(660, 0, .07, .1, 'triangle'), back: () => T(440, 0, .08, .1, 'triangle', 330), coin: () => { T(988, 0, .08, .12, 'square'); T(1319, .07, .22, .1, 'square'); },
      shake: () => { for (let i = 0; i < 4; i++)N(i * .07, .09, .16, 2600 + i * 300); }, chop: () => { N(0, .07, .4, 900); T(180, 0, .1, .4, 'triangle', 90); }, rock: () => { T(1500, 0, .09, .16, 'triangle', 900); N(0, .06, .35, 3200); }, dig: () => { N(0, .16, .35, 620); N(.08, .12, .2, 1500); },
      swish: () => N(0, .16, .22, 1700), cast: () => { N(0, .22, .16, 1500); }, plop: () => { T(420, 0, .12, .28, 'sine', 130); N(.02, .16, .16, 1200); }, nib: () => T(300, 0, .06, .16, 'sine', 200), bite: () => { T(260, 0, .22, .4, 'sine', 80); N(0, .28, .35, 900); T(1200, .02, .14, .14, 'square'); }, splash: () => { N(0, .5, .4, 1300); N(.1, .4, .25, 2600); }, camera: () => { N(0, .05, .4, 4200); N(.09, .07, .3, 2600); }, meteor: () => [1568, 2093, 2637, 3136].forEach((f, i) => T(f, i * .07, .8, .06, 'sine')), chirp: () => { T(1700, 0, .07, .1, 'sine', 2300); T(1900, .1, .08, .1, 'sine', 2500); }, sizzle: () => { for (let i = 0; i < 6; i++) N(i * .13, .16, .13, 5200 + rand(-900, 900)); }, page: () => N(0, .12, .16, 3400), water: () => { for (let i = 0; i < 5; i++)N(i * .1, .12, .12, 2400 + rand(0, 900)); },
      win: () => [523, 659, 784, 1047].forEach((f, i) => T(f, i * .09, .35, .15, 'triangle')), big: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { T(f, i * .1, .6, .13, 'triangle'); T(f / 2, i * .1, .5, .07, 'sine'); }), sad: () => [392, 349, 294].forEach((f, i) => T(f, i * .13, .26, .13, 'triangle')), heart: () => [784, 988, 1175].forEach((f, i) => T(f, i * .07, .24, .11, 'sine')), door: () => { T(220, 0, .09, .2, 'triangle', 160); T(330, .14, .2, .13, 'triangle'); }, place: () => { T(230, 0, .1, .3, 'triangle', 140); N(0, .05, .15, 900); }, boom: () => { N(0, .7, .4, 420, 'lowpass'); T(90, 0, .5, .4, 'sine', 40); }
    }[n] || (() => { }))();
  },
  voice(p) { if (this.c) this.tone(p * rand(.9, 1.15), this.c.currentTime, .06, .09, 'triangle', null, p * rand(.8, 1.25)); },
  // 音樂：依時段換速度與和弦，旋律隨機但限制在和弦音裡
  tick(hour, inside, title) {
    if (!this.c || this.music <= 0) { if (this.c) this.next = this.c.currentTime + .1; return; } const c = this.c, day = hour >= 7 && hour < 17, eve = hour >= 17 && hour < 21, beat = 60 / (title ? 92 : day ? 100 : eve ? 84 : 66) / 2;
    const prog = day ? [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11], [4, 7, 11, 14], [5, 9, 12, 16], [7, 11, 14, 17]] : eve ? [[5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12], [0, 4, 7, 11]] : [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [4, 7, 11, 14]];
    if (this.next < c.currentTime - 1) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .25) {
      const s = this.step++, i = s % 8, ch = prog[Math.floor(s / 8) % prog.length], t = this.next + (i % 2 ? beat * .12 : 0), base = 261.63 * (inside ? .94 : 1), hz = n => base * Math.pow(2, n / 12);
      if (i === 0 || (i === 3 && day) || i === 6) this.tone(hz(ch[i === 6 ? 2 : 0] - 24), t, .5, .3, 'sine', this.m);
      if (day ? [0, 3, 4, 6].includes(i) : [0, 4].includes(i)) for (const n of ch.slice(1)) this.tone(hz(n - (n > 11 ? 12 : 0)), t + rand(0, .012), day ? .28 : .9, .05, 'triangle', this.m);
      if (day && i % 2) this.noise(t, .04, .022, 7000, 'highpass', this.m); if (this.bells && i % 2 === 0) { this.noise(t, .07, .03, 9000, 'highpass', this.m); this.tone(hz(36 + (i % 4 ? 7 : 12)), t, .16, .014, 'sine', this.m); }
      if (this.phr === undefined || s % 32 === 0) this.phr = Array.from({ length: 16 }, () => Math.random() < (day ? .52 : .32) ? Math.floor(rand(0, 5)) : -1);
      const m = this.phr[s % 16]; if (m >= 0) { const n = [...ch, ch[0] + 12][m]; this.tone(hz(n + (n < 7 ? 12 : 0)), t, day ? .42 : .95, .1, 'sine', this.m); this.tone(hz(n + (n < 7 ? 24 : 12)), t, .12, .022, 'triangle', this.m); }
      this.next += beat;
    }
  }
};
