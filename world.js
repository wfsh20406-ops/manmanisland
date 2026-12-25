'use strict';
/* ===== 小島地形：用幾個距離場描述草地、河、池塘、高台 ===== */
const WL = -.5, HI = 2.1, RIVER = [[8, -8], [6.6, -3.5], [8.8, 1], [10.2, 6], [7.6, 11], [6.4, 16], [8.5, 22], [9.5, 34]];
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const polyD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++)d = Math.min(d, segD(x, z, P[i - 1], P[i])); return d; };
const RIV = (() => { const c = new THREE.CatmullRomCurve3(RIVER.map(p => V3(p[0], 0, p[1]))); return c.getPoints(46).map(p => [p.x, p.z]); })();
// 目前所在的地形。本島是 HOME，探險時會換成隨機生成的小島，底下的函式都照 TR 計算。
const HOME = { id: 'home', shape: { rx: 35, rz: 27, k: 28, ox: 7, oz: 3, amp: 5, beach: 4.4, south: 1.3 }, riv: RIV, pond: { x: -17, z: 8.5, a: 4.6, b: 3.5, k: 3.9 }, hill: { x: 1, z: -15, a: 22, b: 8.4, k: 8.4, ox: 9 }, ramps: {}, bridges: {}, piers: [], paths: [], plaza: [-2, 4], plots: [], builds: {} };
let TR = HOME;
const riverD = (x, z) => TR.riv ? polyD(x, z, TR.riv) : 99;
const pondF = (x, z) => { const p = TR.pond; return p ? (Math.hypot((x - p.x) / p.a, (z - p.z) / p.b) - 1) * p.k + (vnoise(x * .5 + 3, z * .5) - .5) * .5 : 99; };
const islandF = (x, z) => { const s = TR.shape; return (1 - Math.hypot(x / s.rx, z / s.rz)) * s.k + (vnoise(x * .11 + s.ox, z * .11 + s.oz) - .5) * s.amp; };
const grassF = (x, z) => islandF(x, z) - TR.shape.beach - sstep(5, 20, z) * TR.shape.south;
const F0 = (x, z) => Math.min(grassF(x, z), riverD(x, z) - 1.75, pondF(x, z));
const F1 = (x, z) => { const h = TR.hill; return h ? Math.min((1 - Math.hypot((x - h.x) / h.a, (z - h.z) / h.b)) * h.k + (vnoise(x * .22 + h.ox, z * .22) - .5) * 1.6, grassF(x, z) - 1.1) : -9; };
const bedAt = (x, z) => { const g = grassF(x, z), s = g > 0 ? -.07 : -.07 + g * .135 + Math.min(0, g + 5) * .12, w = Math.min(riverD(x, z) - 1.9, pondF(x, z) + .1); return Math.max(-2.6, Math.min(s, w < 1.1 ? lerp(-1.25, -.07, sstep(0, 1.1, w)) : s)); };
const edgeZ = (x, z = -14) => { while (F1(x, z) > 0 && z < 14) z += .05; return z; };
const riverX = z => { for (let i = 1; i < RIV.length; i++)if (RIV[i][1] >= z) { const a = RIV[i - 1], b = RIV[i], t = (z - a[1]) / (b[1] - a[1]); return lerp(a[0], b[0], t); } return 9; };
const shoreZ = (x, z = 6) => { while (grassF(x, z) > -1.1 && z < 40) z += .1; return z; };
const RAMPS = HOME.ramps = { ramp1: { x: -5, on: () => 1 }, ramp2: { x: 17, on: S => S.works.ramp2 } };
for (const r of Object.values(RAMPS)) r.z = edgeZ(r.x);
const BRIDGES = HOME.bridges = { bridge1: { z: 4.5, on: () => 1 }, bridge2: { z: 14.5, on: S => S.works.bridge2 } };
for (const b of Object.values(BRIDGES)) b.x = riverX(b.z);
const PLAZA = HOME.plaza, DOCK = { x: -3.5 }; DOCK.z0 = shoreZ(DOCK.x, 14); DOCK.z1 = DOCK.z0 + 8; HOME.piers.push(DOCK);
const B = HOME.builds = { // 建築：x,z 中心；w,d 佔地
  shop: { x: -11, z: -2.2, w: 5.4, d: 3.4 }, museum: { x: -21, z: -1.6, w: 4.6, d: 4.4 }, home: { x: 2.6, z: -2.6, w: 3.6, d: 3.4 }, well: { x: -7.2, z: 6.2, w: 1.7, d: 1.7 }, mill: { x: 1, z: -16, w: 3.6, d: 3 }, light: { x: 31.2, z: .2, w: 2.2, d: 2.2 }
};
const PLOTS = HOME.plots = [[-9.5, 13], [1, 12.5], [16, .5], [16.5, 10], [24, 5], [-10, -15], [14, -15], [-19.5, 15], [21.5, -7.5], [-21.5, -7.5], [7.5, -14], [-5, -16]].map(([x, z]) => ({ x, z, w: 3.6, d: 3.4 }));
const PATHS = HOME.paths = [[[-2, 4], [2.4, 1.6], [2.6, -.6]], [[-2, 4], [-7, 1.4], [-11, .6], [-16, 1.4], [-21, 1.4]], [[-2, 4], [4, 4.6], [16, 4.4], [24, 7.4]], [[16, 4.4], [16, 2.4]], [[16, 4.4], [16.5, 12.2]], [[-2, 4], [-3, 9], [-3.5, 15.5], [-9.5, 15.2]], [[-3.5, 15], [1, 14.7]], [[-2, 4], [-5, .4], [-5, RAMPS.ramp1.z + 3.2]], [[-9.5, 15.2], [-15, 17.4], [-19.5, 17.2]], [[-3.5, 15], [DOCK.x, DOCK.z0]]];
const pathV = (x, z) => tileField(x, z, pathBase(x, z), t => t === 2), pathF = (x, z) => tileField(x, z, pathBase(x, z), t => t > 1); // 畫面上的泥土路／規則上的路（含鋪面）
const pathBase = (x, z) => { let d = TR.plaza ? 3.7 - Math.hypot(x - TR.plaza[0], z - TR.plaza[1]) : -9; for (const p of TR.paths) d = Math.max(d, .82 - polyD(x, z, p)); return d + (vnoise(x * .9, z * .9) - .5) * .35; };

/* ===== marching squares：把距離場切成平滑輪廓的面＋崖壁 ===== */
function isoMesh(f, y, o) {
  const s = new Shape(), C = .5, X0 = -40, X1 = 40, Z0 = -32, Z1 = 32, nx = (X1 - X0) / C, nz = (Z1 - Z0) / C, val = new Float32Array((nx + 1) * (nz + 1)), vid = new Map();
  for (let j = 0; j <= nz; j++)for (let i = 0; i <= nx; i++)val[j * (nx + 1) + i] = f(X0 + i * C, Z0 + j * C);
  const top = lin(o.top), addV = (x, z) => { const k = Math.round(x * 512) + '_' + Math.round(z * 512); let v = vid.get(k); if (v === undefined) { v = s.pos.length / 3; vid.set(k, v); s.pos.push(x, y, z); s.nor.push(0, 1, 0); const q = .94 + vnoise(x * .16 + 40, z * .16 + 40) * .13; s.col.push(top[0] * q, top[1] * q, top[2] * q); } return v; };
  const segs = [], OFF = [[0, 0], [0, 1], [1, 1], [1, 0]];
  for (let j = 0; j < nz; j++)for (let i = 0; i < nx; i++) {
    const c = OFF.map(([a, b]) => ({ x: X0 + (i + a) * C, z: Z0 + (j + b) * C, v: val[(j + b) * (nx + 1) + i + a] })); if (c.every(q => q.v <= 0)) continue;
    const poly = []; let out = null, first = null;
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (a.v > 0) poly.push(addV(a.x, a.z)); if ((a.v > 0) !== (b.v > 0)) { const t = a.v / (a.v - b.v), p = [lerp(a.x, b.x, t), lerp(a.z, b.z, t)]; poly.push(addV(p[0], p[1])); if (a.v > 0) out = p; else if (out) { segs.push([out, p]); out = null; } else first = p; } }
    if (out && first) segs.push([out, first]);
    for (let k = 1; k < poly.length - 1; k++)s.idx.push(poly[0], poly[k], poly[k + 1]);
  }
  const N = p => { const e = .15, gx = f(p[0] - e, p[1]) - f(p[0] + e, p[1]), gz = f(p[0], p[1] - e) - f(p[0], p[1] + e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
  for (const [a, b] of segs) {
    const na = N(a), nb = N(b); let prev = null;
    for (const r of o.rings) { const cur = [], c = lin(r.c); for (const [p, n] of [[a, na], [b, nb]]) { const q = r.rough ? (vnoise(p[0] * 1.6 + r.y * 3, p[1] * 1.6 + r.y * 5) - .3) * r.rough : 0, k = r.rough ? .86 + vnoise(p[0] * 2.3, p[1] * 2.3 + r.y * 4) * .28 : 1; cur.push(s.pos.length / 3); s.pos.push(p[0] + n[0] * (r.o + q), y + r.y, p[1] + n[1] * (r.o + q)); const l = Math.hypot(1, r.ny); s.nor.push(n[0] / l, r.ny / l, n[1] / l); s.col.push(c[0] * k, c[1] * k, c[2] * k); } if (prev && !r.cut) s.idx.push(prev[0], cur[0], prev[1], prev[1], cur[0], cur[1]); prev = cur; }
  }
  return s.geo();
}

/* ===== 地面貼圖：草紋、小徑距離場、雜訊 ===== */
const RX = 80, RZ = 64;
const HOMEC = { top: '#74b957', lip: '#7dc55f', under: '#55983f', w1: '#a8784d', w2: '#96673f', w3: '#7b5638', htop: '#7fc05f', hlip: '#88cb68', hunder: '#5b9d47', c1: '#c29a73', c2: '#b98f69', c3: '#a98060', c4: '#957052', sand: '#efd5a0', wet: '#dcb880', deep: '#b9a879' };
function dataTex(w, h, fn, rep) { const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++)for (let i = 0; i < w; i++) { const v = fn(i, j); for (let k = 0; k < 4; k++)d[(j * w + i) * 4 + k] = clamp(v[k] === undefined ? 1 : v[k]) * 255; } const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; } t.needsUpdate = true; return t; }
function grassTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#f0f0f0'; x.fillRect(0, 0, 512, 512); const R = rng(11);
  for (let j = 0; j < 8; j++)for (let i = 0; i < 8; i++) { const px = i * 64 + (j % 2) * 32, py = j * 64, k = R(); x.fillStyle = k < .5 ? '#ffffff' : '#dedede'; for (const ox of [0, -512]) { x.save(); x.translate(px + ox + 32, py + 32); for (let q = 0; q < 3; q++) { x.rotate(Math.PI * 2 / 3); x.beginPath(); x.ellipse(0, -9.5, 7.5, 9, 0, 0, 7); x.fill(); } x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const World = {
  spire: [0, 5.05, 1.22],
  build(scene, S) {
    this.scene = scene; const out = this.out = new THREE.Group(); scene.add(out);
    
    this.noise = dataTex(128, 128, (i, j) => { const a = tileNoise(i / 128 * 8, j / 128 * 8, 8), b = tileNoise(i / 128 * 16 + 5, j / 128 * 16, 16), c = tileNoise(i / 128 * 4, j / 128 * 4 + 9, 4); return [a * .65 + b * .35, b, c]; }, 1);
    this.pathU = { value: null }; const tx = this.landTex(); this.homeTex = tx; this.bedTex = tx.bed; this.pathU.value = tx.path;
    const gm = this.groundMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: grassTex() });
    gm.onBeforeCompile = s => {
      s.uniforms.tPath = this.pathU; s.uniforms.tNoise = { value: this.noise }; s.uniforms.uSnow = U.snow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vUp=normal.y;').replace('#include <uv_vertex>', 'vUv=position.xz/4.5;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp; uniform sampler2D tPath,tNoise; uniform float uSnow;').replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
        vec3 g=vColor.rgb; float n=texture2D(tNoise,vW.xz/11.).r, n2=texture2D(tNoise,vW.xz/3.).g;
        if(vUp>.5){ g*=texture2D(map,vUv).rgb*1.05; vec3 pt=texture2D(tPath,vW.xz/vec2(${RX}.,${RZ}.)+.5).rgb;
          float p=(pt.r-.5)/.4, f0=(pt.g-.5)/.2, f1=(pt.b-.5)/.2, hi=step(1.,vW.y); p=mix(p,-1.,hi); float ed=mix(f0,f1,hi);
          g*=mix(vec3(1.),vec3(.88,.96,.82),smoothstep(.56,.62,n*.55+n2*.45)*.7);             // 深色草叢斑塊
          g*=1.+.10*(1.-smoothstep(.1,.75,ed));                                                 // 邊緣受光
          g*=1.-(1.-hi)*(.30*smoothstep(-1.5,-.12,f1)+.10*smoothstep(-3.2,-1.2,f1));             // 崖腳的陰影
          float e=.02; vec3 dirt=mix(vec3(.66,.47,.26),vec3(.71,.52,.30),smoothstep(.35,.65,n2));
          dirt=mix(dirt,vec3(.60,.42,.23),smoothstep(.72,.76,n)*.55);
          g=mix(g,g*.80,smoothstep(-.17-e,-.17+e,p)); g=mix(g,dirt*.86,smoothstep(-e,e,p)); g=mix(g,dirt,smoothstep(.1-e,.1+e,p));
          float th=.67-.22*uSnow-max(0.,uSnow-.8)*2.2, sn=smoothstep(th,th+.02,n)*step(.01,uSnow)*(1.-smoothstep(-.1,.0,p)*.85*step(uSnow,.95));
          g=mix(g,mix(vec3(.50,.60,.74),vec3(.70,.76,.84),smoothstep(th+.015,th+.07,n)),sn*.96);
        } else { float st=smoothstep(.45,.55,fract(vW.y*1.35+n*.5)); g*=mix(.93,1.05,st); }
        diffuseColor.rgb=g;`);
    };
    const L = this.land(HOMEC, out); this.grass = L.grass; this.hill = L.hill; this.sand = L.sand;
    this.water(); this.falls(); this.structures(S); this.sky();
  },
  // 依目前的 TR 產生小徑／水深貼圖
  landTex() {
    return { path: dataTex(512, 410, (i, j) => { const x = (i + .5) / 512 * RX - RX / 2, z = (j + .5) / 410 * RZ - RZ / 2; return [.5 + pathV(x, z) * .4, .5 + F0(x, z) * .2, .5 + F1(x, z) * .2]; }),
      bed: dataTex(260, 208, (i, j) => { const x = (i + .5) / 260 * 120 - 60, z = (j + .5) / 208 * 96 - 48; return [(bedAt(x, z) + 2.6) / 2.6, .5 + clamp(F0(x, z), -2.4, 2.4) * .2, TR.riv ? clamp(1 - riverD(x, z) / 3) * (z > -8 ? 1 : 0) : 0]; }) };
  },
  // 依目前的 TR 產生草地、高台、沙灘三個模型
  land(C, parent) {
    const gm = this.groundMat, add = (g, m, rs = true, cs = false) => { const x = new THREE.Mesh(g, m); x.receiveShadow = rs; x.castShadow = cs; x.frustumCulled = false; parent.add(x); return x; };
    const grass = add(isoMesh(F0, 0, { top: C.top, rings: [{ o: 0, y: 0, ny: 3, c: C.top }, { o: .07, y: -.05, ny: 1, c: C.lip }, { o: .09, y: -.17, ny: -.1, c: C.under }, { o: .02, y: -.171, ny: 0, c: C.w1, cut: 1 }, { o: 0, y: -.5, ny: 0, c: C.w2 }, { o: 0, y: -1.3, ny: 0, c: C.w3 }] }), gm);
    const hill = TR.hill ? add(isoMesh(F1, HI, { top: C.htop, rings: [{ o: 0, y: 0, ny: 3, c: C.htop }, { o: .1, y: -.06, ny: 1, c: C.hlip }, { o: .14, y: -.26, ny: -.1, c: C.hunder }, { o: .03, y: -.262, ny: 0, c: C.c1, cut: 1 }, { o: .06, y: -.9, ny: .1, c: C.c2, rough: .22 }, { o: .12, y: -1.5, ny: .1, c: C.c3, rough: .26 }, { o: .2, y: -HI, ny: .2, c: C.c4, rough: .1 }, { o: .2, y: -HI - 1.3, ny: 0, c: C.w3 }] }), gm, true, true) : null;
    const g = new THREE.PlaneGeometry(96, 78, 104, 84); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), a = lin(C.sand), w = lin(C.wet), d = lin(C.deep); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = bedAt(x, z); p.setY(i, y); const t = sstep(-.3, -.52, y), u = sstep(-.6, -1.6, y), q = .95 + vnoise(x * 1.3, z * 1.3) * .06 + vnoise(x * .3 + 5, z * .3) * .05; for (let k = 0; k < 3; k++)c[i * 3 + k] = lerp(lerp(a[k], w[k], t), d[k], u) * q; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    return { grass, hill, sand: add(g, this.sandMat || (this.sandMat = new THREE.MeshLambertMaterial({ vertexColors: true }))) };
  },
  useTex(t) { this.pathU.value = t.path; this.wu.tBed.value = t.bed; },
  water() {
    const u = this.wu = { t: U.time, tBed: { value: this.bedTex }, tN: { value: this.noise }, tint: { value: new THREE.Color(1, 1, 1) }, fogC: { value: new THREE.Color() }, fogN: { value: 46 }, fogF: { value: 92 }, spark: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, vertexShader: `varying vec3 vW; varying float vD; ${BEND_GLSL} void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; w.y-=bendDrop(w.xyz); vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vW; varying float vD; uniform float t,fogN,fogF,spark; uniform sampler2D tBed,tN; uniform vec3 tint,fogC;
      void main(){ vec2 q=vW.xz/vec2(120.,96.)+.5; vec4 b=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?vec4(0.,0.,0.,1.):texture2D(tBed,q); float depth=${WL.toFixed(2)}-(b.r*2.6-2.6); float riv=b.b;
        vec2 fl=vec2(0.,-t*.09)*step(.02,riv); float n=texture2D(tN,vW.xz/9.+fl+vec2(t*.012,t*.008)).r, n2=texture2D(tN,vW.xz/6.+fl*1.4-vec2(t*.015,-t*.006)).r;
        vec3 c=mix(vec3(.38,.86,.82),vec3(.10,.60,.74),smoothstep(.05,1.0,depth)); c=mix(c,vec3(.045,.40,.62),smoothstep(1.0,2.1,depth));
        float w=smoothstep(.47,.5,n*n2*2.)*(1.-smoothstep(.55,.6,n*n2*2.)); c+=vec3(.12,.14,.12)*w*(.35+.65*smoothstep(2.1,.3,depth));
        float edge=(b.g-.5)/.2; float sea=smoothstep(.02,.0,riv)*step(edge,-1.9);
        float wave=depth+ (n-.5)*.10; float a=.055+.045*sin(t*.9+n*3.); float foam=1.-smoothstep(a,a+.02,wave);
        float ph=fract(t*.085+n*.25); float band=smoothstep(.03,.0,abs(depth-(1.-ph)*.42-.06+(n2-.5)*.07))*smoothstep(0.,.25,ph)*(1.-smoothstep(.85,1.,ph)); foam=max(foam,band*.75*step(riv,.35));
        float bank=smoothstep(-.34-.12*n,-.28-.12*n,edge)*step(.2,depth); foam=max(foam,bank*.8);
        c=mix(c,vec3(.95,1.,.99),foam); c*=tint; float al=mix(.62,.93,smoothstep(0.,1.1,depth)); al=max(al,foam); al*=smoothstep(-.02,.02,depth);
        c=mix(c,fogC,smoothstep(fogN,fogF,vD)); gl_FragColor=vec4(c,al); 
        gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1.)); }`});
    const g = new THREE.PlaneGeometry(240, 200, 84, 70); g.rotateX(-Math.PI / 2); const w = this.sea = new THREE.Mesh(g, m); w.position.y = WL; w.frustumCulled = false; w.renderOrder = 2; this.scene.add(w);
  },
  falls() {
    const x = 8, z = edgeZ(8) + .32, g = new THREE.PlaneGeometry(2.7, HI + .75, 6, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + (HI + .75) / 2) / (HI + .75); p.setZ(i, (1 - v) * .55 - (v > .95 ? .6 : 0)); }
    const m = new THREE.ShaderMaterial({ uniforms: { t: U.time, tN: { value: this.noise }, tint: this.wu.tint }, transparent: true, side: THREE.DoubleSide, vertexShader: `varying vec2 vUv; ${BEND_GLSL} void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); w.y-=bendDrop(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec2 vUv; uniform float t; uniform sampler2D tN; uniform vec3 tint; void main(){ float n=texture2D(tN,vec2(vUv.x*.7,vUv.y*.35+t*.55)).r, n2=texture2D(tN,vec2(vUv.x*1.3+.4,vUv.y*.5+t*.8)).g; vec3 c=mix(vec3(.30,.76,.86),vec3(.93,1.,1.),smoothstep(.48,.56,n*.6+n2*.4)); c=mix(c,vec3(1.),smoothstep(.2+n*.12,.05,vUv.y)); float e=abs(vUv.x-.5)*2.; float a=1.-smoothstep(.82,.86,e+(n-.5)*.22); gl_FragColor=vec4(c*tint,a*.96); }` });
    const f = this.fallM = new THREE.Mesh(g, m); f.position.set(x, (HI + .75) / 2 - .62, z); f.renderOrder = 3; this.out.add(f); this.fall = V3(x, WL, z + .7);
    const s = new Shape(); for (const [dx, dy, dz, r] of [[-1.7, HI + .05, -.15, .55], [1.65, HI + .05, -.2, .6], [-1.75, -.35, .6, .5], [1.8, -.3, .7, .45], [2.3, HI, -.7, .35]]) s.add(rockGeo(dx * 7 | 0), '#a9adb0', { p: [x + dx, dy, z + dz], s: [r, r * .8, r], shade: .3 }); this.fallR = this.solidMesh(s.geo());
  },
  solidMesh(g, m = MAT_OUT, parent = this.out) { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; parent.add(x); return x; },
  structures(S) {
    if (this.st) this.out.remove(this.st); const st = this.st = new THREE.Group(); this.out.add(st); this.boxes = []; this.glows = []; this.doors = []; const box = (b, pad = 0) => this.boxes.push([b.x - b.w / 2 - pad, b.z - b.d / 2 - pad, b.x + b.w / 2 + pad, b.z + b.d / 2 + pad]);
    const all = new Shape(), put = (g, x, y, z, r = 0, k = 1) => all.add(g, null, { p: [x, y, z], r: [0, r, 0], s: [k, k, k] }); // 全部合併成一個模型，減少繪製次數
    this.fan = null;
    put(propGeo('market', 2.9), B.shop.x, 0, B.shop.z); box(B.shop); this.glows.push([B.shop.x, 1.5, B.shop.z + 1.6, 1]);
    put(propGeo('museum', 4.1), B.museum.x, 0, B.museum.z); this.doors.push({ x: B.museum.x, z: B.museum.z + B.museum.d / 2 + .5, mus: 1 }); box(B.museum); { const s = new Shape(); s.cyl(.05, .07, .9, 0, .4, 0, '#7b6a58'); s.ball(.13, .13, .13, 0, .86, 0, '#ffc933'); s.add(GEO.fish({ b: '#ffc933', v: '#ffdc6b', f: '#f0a91f', h: .8 }), null, { p: [0, 1.15, 0], r: [0, .5, 0], s: [1, 1, .7] }); put(s.geo(), B.museum.x + this.spire[0], this.spire[1], B.museum.z + this.spire[2]); } this.glows.push([B.museum.x, 1.4, B.museum.z + 2.4, 1]);
    const hy = heightAt(B.home.x, B.home.z); if (S.house === 0) { put(propGeo('tent', 3.3), B.home.x, hy, B.home.z, Math.PI / 2); } else { put(propGeo(S.house >= 3 ? 'homeB' : 'home_blue', S.house === 1 ? 4.1 : S.house === 2 ? 4.7 : S.house === 3 ? 4.1 : 4.7), B.home.x, hy, B.home.z); this.glows.push([B.home.x, hy + 1.2, B.home.z + 2, 1]); } box(B.home); this.doors.push({ x: B.home.x, z: B.home.z + B.home.d / 2 + .35, home: 1 });
    { const s = new Shape(); s.box(.09, .7, .09, 0, .35, 0, '#a37550'); s.box(.36, .26, .24, 0, .8, 0, '#ff7a59'); s.cyl(.12, .12, .36, 0, .93, 0, '#ff7a59', { r: [0, 0, Math.PI / 2] }); s.box(.05, .05, .02, 0, .82, .125, '#ffffff'); put(s.geo(), B.home.x + 2.2, heightAt(B.home.x + 2.2, B.home.z + 1.8), B.home.z + 1.8, -.2); }
    for (const [k, r] of Object.entries(RAMPS)) if (r.on(S)) { const s = new Shape(), n = 8; for (let i = 0; i < n; i++) { const h = HI * (n - i) / n; s.box(2.6, h, .52, 0, h / 2, i * .44 + .1, i % 2 ? '#c9c3b6' : '#d6d0c3', { shade: .24 }); } for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const h = HI * (1 - i / 5) + .28; s.box(.3, h, .86, q * 1.42, h / 2, i * .72 + .25, '#b3aa9a', { shade: .24 }); } put(s.geo(), r.x, 0, r.z - .15); }
    for (const b of Object.values(BRIDGES)) if (b.on(S)) { const s = new Shape(), L = 5.4, n = 15, H = t => .02 + .42 * Math.sin(Math.PI * t); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = (t - .5) * L, a = Math.atan2(H(t + .03) - H(t - .03), L * .06); s.box(L / n - .03, .11, 2.1, x, H(t), 0, i % 2 ? '#c98f5c' : '#d79d69', { r: [0, 0, a], shade: .25 }); } for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) { const t = .04 + i * .306; s.cyl(.075, .085, .8, (t - .5) * L, H(t) + .3, q * 1.0, '#9a6640'); s.ball(.095, .08, .095, (t - .5) * L, H(t) + .72, q * 1.0, '#b57c4e'); } for (let i = 0; i < 12; i++) { const t = (i + .5) / 12, a = Math.atan2(H(t + .03) - H(t - .03), L * .06); s.box(L / 12 + .02, .07, .07, (t - .5) * L, H(t) + .52, q * 1.0, '#b57c4e', { r: [0, 0, a] }); } } put(s.geo(), b.x, 0, b.z); }
    put(pierGeo(DOCK), DOCK.x, 0, 0);
    if (S.works.light) { put(lighthouseGeo(), B.light.x, heightAt(B.light.x, B.light.z), B.light.z); box(B.light); }
    S.villagers.forEach((id, i) => { const p = PLOTS[i]; if (!p) return; const n = NPC[id], y = heightAt(p.x, p.z); put(propGeo(n.home, 3.9), p.x, y, p.z); box(p); this.glows.push([p.x, y + 1.15, p.z + 1.9, 1]); const s = new Shape(); s.cyl(.04, .04, .6, 0, .3, 0, '#a37550'); s.box(.5, .3, .05, 0, .62, 0, '#fff3dc'); s.box(.38, .06, .06, 0, .66, 0, n.color); s.box(.25, .05, .06, 0, .56, 0, n.color); put(s.geo(), p.x + 2.1, y, p.z + 1.6, -.15); });
    if (S.villagers.length < PLOTS.length) { const i = S.villagers.length; const p = PLOTS[i], y = heightAt(p.x, p.z), s = new Shape(); for (const [a, b] of [[-1.6, -1.4], [1.6, -1.4], [-1.6, 1.4], [1.6, 1.4]]) { s.cyl(.05, .06, .5, a, .25, b, '#c9a06f'); } for (const q of [-1.4, 1.4]) s.box(3.2, .03, .03, 0, .4, q, '#ffffff'); for (const q of [-1.6, 1.6]) s.box(.03, .03, 2.8, q, .4, 0, '#ffffff'); s.cyl(.045, .045, .7, 0, .35, .2, '#a37550'); s.box(.8, .42, .06, 0, .75, .2, '#fff3dc'); s.box(.5, .07, .07, 0, .8, .2, '#17a398'); s.box(.32, .07, .07, 0, .67, .2, '#17a398'); put(s.geo(), p.x, y, p.z); }
    if (S.works.well) { put(propGeo('well', 2.7), B.well.x, heightAt(B.well.x, B.well.z), B.well.z, .3); box(B.well); }
    if (S.works.mill) { put(propGeo('windmill', 4.2), B.mill.x, HI, B.mill.z); const f = this.fan = this.solidMesh(propGeo('fan', 4.2, true), MAT_OUT, st); f.position.set(B.mill.x - .02, HI + 4.02, B.mill.z + 1.32); box(B.mill); this.glows.push([B.mill.x, HI + 2, B.mill.z + 2, 1.4]); }
    // 廣場布告欄
    { const s = new Shape(); for (const q of [-1, 1]) s.box(.1, 1.3, .1, q * .75, .65, 0, '#8f5f3d'); s.box(1.7, .85, .09, 0, 1.0, 0, '#c98f5c'); s.box(1.9, .1, .3, 0, 1.48, .02, '#17a398'); for (const [x, y, c, r] of [[-.5, 1.05, '#ffffff', .06], [-.08, .98, '#ffe08a', -.05], [.38, 1.08, '#ffffff', -.04], [.52, .8, '#ffc4c0', .08]]) s.box(.34, .36, .02, x, y, .06, c, { r: [0, 0, r], shade: 0 }); put(s.geo(), PLAZA[0] + 2.9, 0, PLAZA[1] - 3.2, -.35); this.boxes.push([PLAZA[0] + 2.2, PLAZA[1] - 3.5, PLAZA[0] + 3.7, PLAZA[1] - 2.8]); this.board = { x: PLAZA[0] + 2.7, z: PLAZA[1] - 2.5 }; }
    if (month() === 12) put(GEO.special('@xmas'), -4.8, 0, 6.2, .2, 2.1);
    Works.build(put, S, null, this.glows); decorate(put, this.glows); this.solidMesh(all.geo(), MAT_OUT, st);
    this.dirty = true;
  },
  rebuildHomes() { this.structures(Game.S); Game.refreshAll(); },
  sky() {
    const g = new THREE.PlaneGeometry(2, 2), m = this.skyM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, star: { value: 0 }, t: U.time, asp: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: `varying vec2 v; uniform vec3 a,b; uniform float star,t,asp; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){ vec3 c=mix(b,a,smoothstep(.72,1.,v.y)); vec2 p=vec2(v.x*asp,v.y)*46.; vec2 i=floor(p),f=fract(p)-.5; float r=h(i); float s=step(.93,r)*smoothstep(.13*r,.0,length(f-vec2(h(i+3.)-.5,h(i+7.)-.5)*.6))*(.6+.4*sin(t*2.+r*90.)); c+=s*star*vec3(1.,.97,.85); gl_FragColor=vec4(c,1.); }` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -10; this.scene.add(q); this.skyQ = q;
    this.clouds = new THREE.Group(); this.out.add(this.clouds); const cm = this.cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x8aa0b0, emissiveIntensity: .55, fog: false }); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(propGeo(i % 2 ? 'cloudA' : 'cloudB', 1.6 + hash2(i, 3) * 1.5), cm); c.position.set(-60 + i * 15 + hash2(i, 1) * 8, 0, -46 - hash2(i, 2) * 8); c.userData.h = 25 + hash2(i, 5) * 4; c.frustumCulled = false; this.clouds.add(c); }
  },
  update(dt, cam) { if (this.fan) this.fan.rotation.z += dt * .7 * U.wind.value; for (const c of this.clouds.children) { c.position.x += dt * .35; if (c.position.x > 75) c.position.x = -75; const d = c.position.z - Game.focus.z; c.position.y = BEND * d * d * .9 + 3.5 + c.userData.h * .12; } },
};
function tileNoise(x, y, p) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (q, r) => hash2(((q % p) + p) % p + p * 31, ((r % p) + p) % p + p * 17); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); }

/* ===== 碼頭、燈塔 ===== */
function pierGeo(p) {
  const s = new Shape(), n = Math.round((p.z1 - p.z0 + .7) / .36); for (let i = 0; i < n; i++) s.box(2, .1, .32, 0, .05, p.z0 - .5 + i * .36, i % 2 ? '#c98f5c' : '#d79d69', { shade: .25 }); for (const q of [-1, 1]) { for (let z = p.z0 + .6; z < p.z1; z += 2.3) { s.cyl(.1, .11, 2.2, q * .98, -.55, z, '#9a6640'); s.ball(.12, .09, .12, q * .98, .56, z, '#b57c4e'); s.tor(.125, .025, q * .98, .36, z, '#f3e6c4', { r: [Math.PI / 2, 0, 0], shade: 0 }); } }
  s.box(.09, 1.5, .09, -1.15, .7, p.z0 - .6, '#9a6640'); s.box(1.0, .36, .07, -1.15, 1.35, p.z0 - .55, '#17a398'); s.box(.6, .07, .08, -1.15, 1.35, p.z0 - .54, '#ffffff', { shade: 0 }); s.prop('barrel', 2.8, { p: [-.65, .1, p.z1 - .5] }); s.prop('crate', 2.1, { p: [.62, .1, p.z0 + 1.2], r: [0, .3, 0] }); return s.geo();
}
const lighthouseGeo = () => { const s = new Shape(); s.cyl(1.25, 1.4, .5, 0, .25, 0, '#a9adb0', { seg: 18 }); for (let i = 0; i < 6; i++) { const r = 1.0 - i * .075, h = .95; s.cyl(r - .075, r, h, 0, .5 + h / 2 + i * h, 0, i % 2 ? '#e8543f' : '#fffaf2', { seg: 20 }); } s.cyl(.85, .72, .16, 0, 6.3, 0, '#3f5b66', { seg: 20 }); s.cyl(.42, .42, .8, 0, 6.8, 0, '#fff0a8', { seg: 14, shade: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.cyl(.03, .03, .8, Math.sin(a) * .52, 6.8, Math.cos(a) * .52, '#3f5b66'); } s.add(new THREE.ConeGeometry(.75, .62, 18), '#e8543f', { p: [0, 7.5, 0] }); s.ball(.1, .1, .1, 0, 7.86, 0, '#ffcb3d'); s.box(.62, 1.05, .12, 0, .98, 1.0, '#8f5f3d'); s.ball(.31, .3, .06, 0, 1.5, 1.0, '#8f5f3d'); s.box(.3, .4, .08, 0, 3.1, .87, '#9fdcff', { shade: 0 }); return s.geo(); };

/* ===== 高度與可行走判斷 ===== */
function rampAt(x, z) { const S = Game.S; for (const r of Object.values(TR.ramps)) if (S && r.on(S) && Math.abs(x - r.x) < 1.2 && z > r.z - .5 && z < r.z + 3.55) return clamp(HI * (1 - (z - r.z + .15) / 3.5), 0, HI); return null; }
function bridgeAt(x, z) { const S = Game.S; for (const b of Object.values(TR.bridges)) if (S && b.on(S) && Math.abs(z - b.z) < .92 && Math.abs(x - b.x) < 2.7) return .07 + .42 * Math.sin(Math.PI * ((x - b.x) / 5.4 + .5)); for (const p of TR.piers) if (Math.abs(x - p.x) < .95 && z > p.z0 - .7 && z < p.z1) return .1; return null; }
function heightAt(x, z) { const r = rampAt(x, z); if (r !== null) return r; if (F1(x, z) > 0) return HI; const b = bridgeAt(x, z); if (b !== null) return b; if (F0(x, z) > -.05) return 0; return bedAt(x, z); }
const zoneOf = (x, z) => pondF(x, z) < .1 ? 'p' : TR.riv && riverD(x, z) < 1.9 && grassF(x, z) > -1.5 ? 'r' : 's';
const isWater = (x, z) => F1(x, z) <= 0 && F0(x, z) <= 0 && bedAt(x, z) < WL - .12 && bridgeAt(x, z) === null;

/* ===== 樹與植物的幾何 ===== */
const TREE = {
  LEAF: { oak: ['#3f9150', '#8ed85c'], oakP: ['#df7fa3', '#ffdbe7'], oakR: ['#a83a2c', '#f2874b'], oakO: ['#c06a24', '#ffc05a'], oakY: ['#a98a2a', '#f3e070'] },
  oakP() { return this.oak('oakP'); }, oakR() { return this.oak('oakR'); }, oakO() { return this.oak('oakO'); }, oakY() { return this.oak('oakY'); },
  oak(v = 'oak') {
    if (geoCache[v]) return geoCache[v]; const s = new Shape(), cx = 0, cy = 2.05; s.cyl(.13, .2, 1.3, 0, .65, 0, '#9a6b47', { seg: 9, shade: .3 }); s.cyl(.2, .34, .22, 0, .1, 0, '#8c603f', { seg: 9, shade: .3 }); s.cyl(.06, .09, .6, .25, 1.25, 0, '#9a6b47', { r: [0, 0, -.8] });
    const st = s.pos.length / 3; for (const [x, y, z, r, d] of [[0, 2.25, 0, .92, 2], [.55, 1.85, .25, .62, 2], [-.58, 1.9, .18, .62, 2], [.05, 1.78, .55, .6, 2], [.05, 1.85, -.5, .62, 1], [.2, 2.75, .05, .56, 2]]) s.add(new THREE.IcosahedronGeometry(1, d), '#5fb64a', { p: [x, y, z], s: [r, r * .88, r], shade: 0 });
    this.soft(s, st, cx, cy, 1.25, ...this.LEAF[v]); return geoCache[v] = s.geo();
  },
  soft(s, st, cx, cy, R, lo, hi) { const a = lin(lo), b = lin(hi); for (let i = st; i < s.pos.length / 3; i++) { const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2]; const l = Math.hypot(s.nor[i * 3], s.nor[i * 3 + 1], s.nor[i * 3 + 2]) || 1; let n = [s.nor[i * 3] / l, s.nor[i * 3 + 1] / l, s.nor[i * 3 + 2] / l]; const d = Math.hypot(x - cx, y - cy, z) || 1; n = [n[0] * .55 + (x - cx) / d * .45, n[1] * .55 + (y - cy) / d * .45, n[2] * .55 + z / d * .45]; const m = Math.hypot(...n); for (let k = 0; k < 3; k++)s.nor[i * 3 + k] = n[k] / m; const t = clamp((y - cy + R) / (2 * R) * .75 + n[1] * .25), q = clamp((d / R - .55) * 1.6); for (let k = 0; k < 3; k++)s.col[i * 3 + k] = lerp(a[k], b[k], t * t * .9 + .05) * lerp(.72, 1, q); } },
  pine() { return geoCache.pine || (geoCache.pine = (() => { const g = propGeo('pineL', .46).clone(); return g; })()); },
  palm() { return geoCache.palm || (geoCache.palm = (() => { const s = new Shape(); s.prop('palm', 2.5); const lo = lin('#4aa05a'), hi = lin('#9bdc6a'); for (let i = 0; i < s.pos.length / 3; i++) { const g = s.col[i * 3 + 1] > s.col[i * 3]; const y = s.pos[i * 3 + 1]; const t = g ? clamp((y - 2) / 1.3) : 0; for (let k = 0; k < 3; k++)s.col[i * 3 + k] = g ? lerp(lo[k], hi[k], t) : lin('#c49a6c')[k] * (1 - .25 * (Math.sin(y * 9) > 0 ? 1 : 0)); } for (const [x, z] of [[.12, .1], [-.1, .14], [.02, -.14]]) s.ball(.11, .12, .11, x, 2.62, z, '#8a5f40'); return s.geo(); })()); },
  sprout() { return geoCache.sprout || (geoCache.sprout = (() => { const s = new Shape(); s.cyl(.025, .035, .3, 0, .15, 0, '#8a5f40'); for (const [a, h] of [[0, .3], [2.1, .24], [4.2, .27]]) s.ball(.15, .025, .07, Math.cos(a) * .12, h, Math.sin(a) * .12, '#7fd067', { r: [0, -a, .35] }); s.ball(.17, .05, .17, 0, .02, 0, '#8d6448'); return s.geo(); })()); },
  stump() { return geoCache.stp || (geoCache.stp = (() => { const s = new Shape(); s.cyl(.24, .3, .3, 0, .15, 0, '#9a6b47', { seg: 11, shade: .3 }); s.cyl(.2, .2, .02, 0, .3, 0, '#eec995', { seg: 11, shade: 0 }); s.cyl(.11, .11, .024, 0, .3, 0, '#dcb07a', { seg: 11, shade: 0 }); return s.geo(); })()); },
  weed() { return geoCache.weed || (geoCache.weed = (() => { const s = new Shape(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .04 + (i % 3) * .045; s.add(new THREE.ConeGeometry(.045, .34 + (i % 3) * .08, 4), i % 2 ? '#4f9a45' : '#5fae4e', { p: [Math.cos(a) * r, .17, Math.sin(a) * r], r: [Math.sin(a) * .5, a, -Math.cos(a) * .5] }); } return s.geo(); })()); },
  tuft() { return geoCache.tuft || (geoCache.tuft = (() => { const s = new Shape(); for (let i = 0; i < 4; i++) s.add(new THREE.ConeGeometry(.028, .2, 3), i % 2 ? '#6fbd52' : '#93dc6c', { p: [(i - 1.5) * .05, .09, (i % 2) * .04], r: [0, i, -(i - 1.5) * .22], shade: .1 }); return s.geo(); })()); },
  rock() { return geoCache.rk || (geoCache.rk = (() => { const s = new Shape(); s.add(rockGeo(3), '#a9b0b8', { p: [0, .3, 0], s: [.52, .46, .46], shade: .34 }); s.add(rockGeo(8), '#9aa2ab', { p: [.38, .13, .2], s: [.22, .19, .2], shade: .34 }); return s.geo(); })()); },
  dig() { return geoCache.dg || (geoCache.dg = (() => { const s = new Shape(); s.cyl(.3, .32, .03, 0, .012, 0, '#a9774a', { seg: 14, shade: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.box(.3, .02, .045, Math.cos(a) * .13, .03, Math.sin(a) * .13, '#5e3d26', { r: [0, -a, 0], shade: 0 }); } return s.geo(); })()); },
  bottle() { return geoCache.bt || (geoCache.bt = (() => { const s = new Shape(); s.cyl(.09, .1, .26, 0, .1, 0, '#9fe0c9', { r: [0, .5, 1.4] }); s.cyl(.04, .07, .1, .19, .13, -.1, '#9fe0c9', { r: [0, .5, 1.4] }); s.cyl(.035, .035, .06, .25, .14, -.14, '#b88a5c', { r: [0, .5, 1.4] }); s.cyl(.05, .05, .18, 0, .13, .03, '#fff3dc', { r: [0, .5, 1.4], shade: 0 }); return s.geo(); })()); },
  gift() { return geoCache.gf || (geoCache.gf = (() => { const s = new Shape(); s.box(.42, .34, .42, 0, .17, 0, '#ff7a59'); s.box(.1, .35, .43, 0, .17, 0, '#fff3dc'); s.box(.43, .35, .1, 0, .17, 0, '#fff3dc'); for (const q of [-1, 1]) s.ball(.1, .06, .05, q * .08, .39, 0, '#fff3dc', { r: [0, 0, q * .5] }); return s.geo(); })()); },
};
