import * as THREE from "three";

import { rooms, forms, PRESS, EMAIL } from "./content.js?v=5";

/* the eight lips, cut from the original artwork (assets/petals.webp, left to right, top to bottom) */
const LIPS = [
  { name:"gold",    angle:1.4994,  w:.8256, l:1.0319, base:.1853,  cx:-.0114, z:0, hue:"#e8a35c", deep:"#4a1d10" },
  { name:"bubble",  angle:2.33,    w:.9469, l:1.1836, base:-.0029, cx:-.03,   z:2, hue:"#ff5f78", deep:"#4b0716" },
  { name:"red",     angle:3.0268,  w:.7365, l:.9207,  base:.141,   cx:-.0464, z:0, hue:"#ff6a5e", deep:"#6d0a10" },
  { name:"leopard", angle:-2.6053, w:.7692, l:.9615,  base:.1802,  cx:-.0411, z:1, hue:"#f7a988", deep:"#5a2a1e" },
  { name:"rainbow", angle:-1.9565, w:.8864, l:1.108,  base:-.0163, cx:.0071,  z:3, hue:"#ffc07a", deep:"#22406e" },
  { name:"swirl",   angle:-.8655,  w:.7493, l:.9366,  base:.1896,  cx:.019,   z:1, hue:"#f59ab8", deep:"#4a1830" },
  { name:"purple",  angle:-.2262,  w:.5711, l:.7138,  base:.4858,  cx:.0033,  z:0, hue:"#c5a8ea", deep:"#251536" },
  { name:"mauve",   angle:.5882,   w:.8877, l:1.1096, base:-.0393, cx:-.0121, z:2, hue:"#ecb0bd", deep:"#3d1622" },
];
const lip = n => LIPS.findIndex(l => l.name === n);
const slug = p => p.slug;
const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ============================ renderer ============================ */
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: true, powerPreference: "high-performance" }); }
catch { document.body.classList.add("nogl"); }

const homeCam = new THREE.PerspectiveCamera(35, 1, .05, 80), worldCam = new THREE.PerspectiveCamera(52, 1, .05, 90);
const homeScene = new THREE.Scene(), worldScene = new THREE.Scene(), bgScene = new THREE.Scene();
const time = { value: 0 }, light = { value: new THREE.Vector3(2, 3, 9) };
const tex = { col: { value: null }, rel: { value: null } };

/* ============================ flowers ============================= */
const PETAL_VERT = /* glsl */`
attribute vec4 aA; // lip, angle, scale, layer
attribute vec4 aB; // base, cx, width, length
attribute float aSeed;
uniform sampler2D uRel; uniform float uTime,uOpen,uHole,uRise;
varying vec2 vUv,vCell; varying vec3 vP,vT,vB,vN;
void main(){
  vCell=vec2(mod(aA.x,4.),floor(aA.x/4.+.01));
  vUv=vec2((vCell.x+uv.x)/4.,1.-(vCell.y+1.-uv.y)/2.);
  vCell=uv;
  float h=texture2D(uRel,vUv).b, L=aB.w, s=uv.y*L, x=(uv.x-.5)*aB.z+aB.y;
  float open=clamp(uOpen-aA.w*.16,-.2,1.6);
  float breathe=sin(uTime*.9+aSeed*6.28)*.05;
  float a0=mix(1.38,.52,open)+breathe+uRise, k=mix(-.3,.85,open);
  k+=step(abs(k),.002)*.004;
  float a=a0-k*s;
  vec2 q=vec2(sin(a0)-sin(a),cos(a)-cos(a0))/k;
  q+=vec2(-sin(a),cos(a))*(h*.17+x*x*.35);
  vec3 p=vec3(x,q.x+aB.x+uHole,q.y+aA.w*.07);
  float r=aA.y-1.5708+sin(uTime*.5+aSeed*9.)*.02, c=cos(r), n=sin(r);
  mat3 R=mat3(c,n,0.,-n,c,0.,0.,0.,1.);
  mat3 M=mat3(modelMatrix)*R;
  vT=normalize(M*vec3(1.,0.,0.)); vB=normalize(M*vec3(0.,cos(a),sin(a))); vN=normalize(M*vec3(0.,-sin(a),cos(a)));
  vec4 w=modelMatrix*vec4(R*(p*aA.z),1.); vP=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const PETAL_FRAG = /* glsl */`
uniform sampler2D uCol,uRel; uniform vec3 uLight,uRim,uFogC; uniform vec2 uFog; uniform float uDim,uGlow,uTime;
varying vec2 vUv,vCell; varying vec3 vP,vT,vB,vN;
void main(){
  vec4 t=texture2D(uCol,vUv);
  float a=clamp((t.a-.5)/max(fwidth(t.a),.001)+.5,0.,1.);
  if(a<.02) discard;
  vec3 r=texture2D(uRel,vUv).rgb; vec2 b=r.xy*2.-1.;
  vec3 n=normalize(vT*b.x+vB*b.y+vN*sqrt(max(.06,1.-dot(b,b))));
  vec3 v=normalize(cameraPosition-vP);
  float back=gl_FrontFacing?0.:1.; if(back>.5) n=-n;
  vec3 l=normalize(uLight-vP), l2=normalize(vec3(-6.,-2.,5.)-vP*.3);
  float d=dot(n,l)*.5+.5, fr=pow(1.-max(dot(n,v),0.),3.);
  float s=pow(max(dot(n,normalize(l+v)),0.),130.)*.95+pow(max(dot(n,normalize(l2+v)),0.),60.)*.22;
  float g=dot(t.rgb,vec3(.3,.59,.11)); vec3 alb=max(mix(vec3(g),t.rgb,1.45),0.);
  vec3 c=alb*(.5+1.75*d*d)*mix(.3,1.,smoothstep(0.,.42,vCell.y));
  c=mix(c,c*.45,back);
  vec3 film=.5+.5*cos(6.28*(fr*1.3+vCell.y*.4+vec3(0.,.33,.67)));
  c+=s*vec3(1.,.95,.92)*(1.-back*.6)+fr*mix(uRim,film,.3)*(.13+uGlow*.4)+alb*fr*.9;
  c+=t.rgb*uGlow*.35;
  float f=smoothstep(uFog.x,uFog.y,distance(cameraPosition,vP));
  gl_FragColor=vec4(mix(c*uDim,uFogC,f),a);
  #include <colorspace_fragment>
}`;
const petalGeo = new THREE.PlaneGeometry(1, 1, 22, 30); petalGeo.translate(.5, .5, 0);

function makeFlower(list, { rim = "#ffb0a0", hole = 0, fog = [60, 80], fogC = "#060304" } = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = petalGeo.index; g.setAttribute("position", petalGeo.attributes.position); g.setAttribute("uv", petalGeo.attributes.uv);
  g.instanceCount = list.length;
  const A = [], B = [], S = [];
  list.forEach((p, i) => { const L = LIPS[p.k]; A.push(p.k, p.angle, p.scale ?? 1, p.layer ?? 0); B.push(p.base ?? .02, p.cx ?? 0, L.w, L.l); S.push((i * .618) % 1); });
  g.setAttribute("aA", new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute("aB", new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(S), 1));
  const m = new THREE.ShaderMaterial({ vertexShader: PETAL_VERT, fragmentShader: PETAL_FRAG, side: THREE.DoubleSide, alphaToCoverage: true,
    uniforms: { uCol: tex.col, uRel: tex.rel, uTime: time, uLight: light, uOpen: { value: 1 }, uHole: { value: hole }, uRise: { value: 0 }, uDim: { value: 1 }, uGlow: { value: 0 },
      uRim: { value: new THREE.Color(rim) }, uFog: { value: new THREE.Vector2(...fog) }, uFogC: { value: new THREE.Color(fogC) } } });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.u = m.uniforms;
  return mesh;
}
/* a bloom made from one or two kinds of lips: a wide outer ring and a tighter inner one */
function bloom(petals, opts, outer = 7, inner = 5) {
  const ks = petals.map(lip), out = [];
  for (let i = 0; i < outer; i++) out.push({ k: ks[i % ks.length], angle: i / outer * Math.PI * 2, layer: (i % 2) * .5, base: .06 });
  for (let i = 0; i < inner; i++) out.push({ k: ks[(i + 1) % ks.length], angle: (i + .5) / inner * Math.PI * 2, layer: 2 + (i % 2) * .5, scale: .6, base: .03 });
  return makeFlower(out, { rim: LIPS[ks[0]].hue, ...opts });
}
/* the original artwork, rebuilt petal by petal in its own arrangement */
const original = () => makeFlower(LIPS.map((l, k) => ({ k, angle: l.angle, base: l.base, cx: l.cx, layer: l.z })));

/* ============================ backdrop ============================ */
const bg = renderer && new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uCol: tex.col, uTime: time, uMix: { value: 0 }, uTravel: { value: 0 }, uAsp: { value: 1 }, uCell: { value: new THREE.Vector2() }, uCell2: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: /* glsl */`
  varying vec2 v; uniform sampler2D uCol; uniform float uTime,uMix,uTravel,uAsp; uniform vec2 uCell,uCell2,uP;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
  vec2 fold(vec2 p){ return abs(mod(p,2.)-1.); }
  vec3 skin(vec2 c,vec2 p){ vec2 q=vec2(.36,.36)+fold(p)*vec2(.28,.34); return textureLod(uCol,vec2((c.x+q.x)/4.,1.-(c.y+1.-q.y)/2.),3.2).rgb; }
  void main(){
    vec2 p=v*vec2(uAsp,1.)-uP*.12; float r=length(p), an=atan(p.y,p.x);
    vec3 col=vec3(.0035,.0012,.0016);
    // home: warm breath in the dark
    float m=sin(p.x*1.7+uTime*.11+sin(p.y*2.1-uTime*.07)*1.4)*sin(p.y*1.9-uTime*.09+sin(p.x*1.3)*1.2);
    col+=vec3(.04,.005,.011)*(.35+.65*smoothstep(-1.,1.,m))*exp(-r*r*.7);
    if(uMix>.001){
      // project: the inside of a petal, wrapped around you
      float z=.55/(r+.09)+uTravel;
      vec2 q=vec2(an/3.14159*3.,z);
      q+=.2*vec2(sin(z*3.1+uTime*.23),sin(an*4.+uTime*.19+z));
      q+=.09*vec2(sin(an*6.-uTime*.31),cos(z*5.+uTime*.27));
      vec3 s=mix(skin(uCell,q),skin(uCell2,q*vec2(1.,1.3)+vec2(0.,.4)),.5+.5*sin(z*1.7+an*2.));
      float fold1=.5+.5*sin(an*6.+sin(z*2.)*1.6+uTime*.1);
      s*=.3+.9*fold1*fold1; s=max(mix(vec3(dot(s,vec3(.33))),s,1.7),0.); s=s*s*.95+s*.09; s*=smoothstep(.05,1.3,r); s=s/(1.+s*1.5);
      col=mix(col,s+vec3(.004,.001,.002),uMix);
    }
    col+=(hash(v*917.+fract(uTime))-.5)*.006;
    gl_FragColor=vec4(max(col,0.),1.);
    #include <colorspace_fragment>
  }` }));
if (bg) { bg.frustumCulled = false; bgScene.add(bg); }

/* drifting droplets, in both scenes */
function droplets(n, spread, cam) {
  const p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i*3] = (Math.random() - .5) * spread[0]; p[i*3+1] = (Math.random() - .5) * spread[1]; p[i*3+2] = -Math.random() * spread[2] + spread[3]; s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aS", new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uPx: { value: 1 }, uFade: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uTime,uPx; varying float o; void main(){ vec3 p=position+vec3(sin(uTime*.12+aS*40.),cos(uTime*.1+aS*70.),0.)*.35; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(uPx*(.02+.05*aS*aS*aS)/-m.z,30.*uPx/900.); o=(.35+.65*sin(uTime*(.4+aS)+aS*50.)*.5+.3)*smoothstep(.3,2.,-m.z)*smoothstep(34.,12.,-m.z); }`,
    fragmentShader: `varying float o; uniform float uFade; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); float a=smoothstep(.5,.0,d); a=a*a+smoothstep(.12,.0,length(c+vec2(.12,.14)))*.8; gl_FragColor=vec4(vec3(1.,.78,.72)*a*o*uFade*.8,1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; cam.add(pts); return pts;
}

/* ============================== home ============================== */
const wheel = new THREE.Quaternion(), RING = 2.72;
let flowers = [], centre, dropsHome, dropsWorld;
function buildHome() {
  const list = rooms;
  flowers = list.map((p, i) => {
    const f = bloom(p.petals), a = i / list.length * Math.PI * 2 + Math.PI / 2;
    f.p = p; f.seed = i * 1.7; f.len = LIPS[lip(p.petals[0])].l; f.size = .96 * clamp(1.05 / f.len, 1, 1.4); f.hover = 0; f.dim = 1; f.spin = i;
    f.at = new THREE.Vector3(Math.cos(a) * RING, Math.sin(a) * RING, i % 2 ? -.3 : .3);
    homeScene.add(f);
    const a2 = f.tag = document.createElement("a"); a2.href = "#/" + p.slug; a2.textContent = p.tag || p.n; a2.title = ""; a2.setAttribute("aria-describedby", "hint"); f.tagOn = false;
    a2.onfocus = () => f.tagOn = true; a2.onblur = () => f.tagOn = false; $("tags").append(a2);
    return f;
  });
  centre = original(); homeScene.add(centre);
  dropsHome = droplets(240, [18, 13, 18, 6], homeScene); dropsWorld = droplets(420, [12, 9, 70, 4], worldScene);
}

/* ============================== world ============================= */
/* a room is laid out along its depth: title, sentence, then a passage every STEP with its picture opposite */
const FIRST = 14, STEP = 8, depthOf = p => FIRST + STEP * p.beats.length + 3;
let world = null, current = null;
const loader = new THREE.TextureLoader();

/* studio stills of the project's flower, used until real images are supplied */
function stills(p) {
  const L = LIPS[lip(p.petals[0])], M = LIPS[lip(p.petals[1] || p.petals[0])];
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, .8, .1, 40);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
    vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader: `varying vec2 v; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(.95,.05,distance(v,vec2(.62,.68)))),1.); }` }));
  back.frustumCulled = false; back.renderOrder = -1; sc.add(back);
  const f = bloom(p.petals), g = bloom(p.petals, {}, 6, 0), one = makeFlower([{ k: lip(p.petals[0]), angle: Math.PI / 2, base: -.5 }], { rim: L.hue });
  sc.add(f, g, one);
  const keep = light.value.clone(); light.value.set(3, 4, 6);
  const looks = [
    { show: f, eye: [0, -1.2, 4.6], open: 1, bg: [L.hue, L.deep] },
    { show: one, eye: [.5, .2, 2.7], open: .9, bg: [L.deep, "#0a0406"] },
    { show: f, eye: [1.9, .7, 2.2], open: .75, bg: [M.deep, "#080304"] },
    { show: g, eye: [0, 0, 3.1], open: .35, bg: [M.hue, L.deep] },
    { show: f, eye: [-.6, 1.5, 1.7], open: 1.1, bg: ["#12060a", "#050203"], at: [.25, .5, .2] },
    { show: g, eye: [2.6, -1.7, 3.2], open: 1.15, bg: [L.hue, M.deep] },
  ];
  const out = looks.slice(0, p.beats.length).map(o => {
    const rt = new THREE.WebGLRenderTarget(720, 900, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    f.visible = g.visible = one.visible = false; o.show.visible = true; o.show.u.uOpen.value = o.open;
    back.material.uniforms.a.value.set(o.bg[0]).multiplyScalar(.7); back.material.uniforms.b.value.set(o.bg[1]);
    cam.position.set(...o.eye); cam.lookAt(...(o.at || [0, 0, .25]));
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam);
    return { tex: rt.texture, rt, asp: .8 };
  });
  renderer.setRenderTarget(null); light.value.copy(keep);
  [f, g, one, back].forEach(kill);
  return out;
}
function kill(m) { m.geometry.dispose(); m.material.dispose(); }
const shotGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
function shot(s) {
  return new THREE.Mesh(shotGeo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide,
    uniforms: { map: { value: s.tex }, uTime: time, uV: { value: 0 }, uA: { value: 0 }, uShift: { value: 0 }, uSeed: { value: Math.random() * 9 } },
    vertexShader: `varying vec2 v; uniform float uTime,uV,uSeed; void main(){ v=uv; vec3 p=position; p.z+=-uV*(1.-4.*p.y*p.y)*.5+sin(p.x*3.+uTime*.7+uSeed)*.03+sin(p.y*4.-uTime*.6+uSeed)*.025; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float uA,uShift; void main(){ vec2 q=(v-.5)*.9+.5; q.y+=uShift*.045; gl_FragColor=vec4(texture2D(map,q).rgb,uA);
#include <colorspace_fragment>
}` }));
}
function buildWorld(p) {
  clearWorld();
  const A = LIPS[lip(p.petals[0])], ks = p.mix ? LIPS.map((_, i) => i) : p.petals.map(lip), depth = depthOf(p);
  const w = world = { rings: [], shots: [], p, sources: [], depth };
  $("track").style.height = depth * 17 + 100 + "vh";
  Array.from({ length: Math.ceil((depth - 5) / 9) }, (_, i) => 6 + i * 9).forEach((z, r) => {
    const n = 12, list = [];
    for (let i = 0; i < n; i++) list.push({ k: ks[(i + r) % ks.length], angle: (i + (r % 2) * .5) / n * Math.PI * 2, layer: (i % 2) * 1.6, scale: i % 2 ? 1.55 : 1.9 });
    const f = makeFlower(list, { rim: A.hue, hole: 1.15, fog: [7, 24], fogC: "#050203" });
    f.position.z = -z; f.z = z; f.dir = r % 2 ? 1 : -1; worldScene.add(f); w.rings.push(f);
  });
  w.sources = p.images?.length ? [] : stills(p);
  p.beats.forEach((_, i) => {
    const z = FIRST + i * STEP + 9;
    if (p.images?.length) { if (!p.images[i]) return; const t = loader.load(p.images[i], t => { m.asp = t.image.width / t.image.height; }); t.colorSpace = THREE.SRGBColorSpace; w.sources[i] = { tex: t, asp: .8 }; }
    const m = shot(w.sources[i]); m.asp = w.sources[i].asp; m.z = z; m.i = i; m.renderOrder = i ? 10 - i : 10; worldScene.add(m); w.shots.push(m);
  });
  w.next = bloom((p.slug === "commission" || p.slug === "collaborate" || p.slug === "press" ? p : nextOf(p)).petals, { fog: [8, 26], fogC: "#050203" }); w.next.position.z = -(depth + 7.2); worldScene.add(w.next);
  const cell = k => [k % 4, Math.floor(k / 4)];
  bg.material.uniforms.uCell.value.set(...cell(lip(p.petals[0]))); bg.material.uniforms.uCell2.value.set(...cell(p.mix ? lip("bubble") : ks[1] ?? ks[0]));
}
function clearWorld() {
  if (!world) return;
  for (const m of [...world.rings, ...world.shots, world.next]) { worldScene.remove(m); m.geometry === shotGeo ? m.material.dispose() : kill(m); }
  world.sources.forEach(s => s && (s.rt ? s.rt.dispose() : s.tex.dispose()));
  world = null;
}
const nextOf = p => rooms[(rooms.indexOf(p) + 1) % rooms.length];

/* ===================== moving between the two ===================== */
const dive = { v: 0, to: 0, f: null };   // 0 = home, 1 = inside a project
const scroller = $("world"), sceneBox = $("scenes");
let scenes = [];
let prog = 0, vel = 0, swap = null;

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const askButton = (p, cls = "ask") => el("button", { className: cls, type: "button", textContent: forms[p.ask].button, onclick: () => ask(p.ask, p.kind) });
function fill(p) {
  const D = depthOf(p), acts = !p.kind && p.ask, nx = nextOf(p); // rooms whose whole point is the form
  const put = (cls, a, b, ...kids) => { const s = el("section", { className: "scene " + cls }, ...kids); s.a = a / D; s.b = b / D; return s; };
  const title = p.title[1] ? [p.title[0], " ", el("em", {}, p.title[1])] : [p.title[0]];
  const h1 = el("h1", {}, ...title);
  scenes = [
    put("hero", -9, 4, el("div", {}, h1, ...(acts ? [askButton(p)] : []))),
    put("say", 6.5, 12, el("p", {}, p.line)),
    ...p.beats.map((b, i) => put("beat " + (i % 2 ? "right" : "left"), FIRST + i * STEP + .4, FIRST + i * STEP + 6.4,
      el("div", {}, el("h2", {}, b.h), el("p", {}, b.p), ...(b.to ? [el("a", { href: "#/" + b.to, className: "ask" }, "See " + rooms.find(r => r.slug === b.to).n.toLowerCase())] : [])))),
    put("end", D - 1.2, D * 9, el("div", {},
      ...(acts ? [askButton(p, "big"), el("a", { href: "#/" + nx.slug, className: "after" }, "Or carry on to " + nx.n)]
        : [el("a", { href: "#/" + nx.slug, className: "big", ariaLabel: "Next: " + nx.n }, nx.n), p.ask ? askButton(p) : el("a", { href: "#/commission", className: "ask" }, "Commission a piece")]))),
  ];
  if (p.slug === "press" && PRESS.length) scenes[1].append(el("ul", { className: "press" }, ...PRESS.map(x => el("li", {}, el("a", { href: x.url, target: "_blank", rel: "noopener" }, `${x.outlet}, “${x.title}”, ${x.year}`)))));
  sceneBox.replaceChildren(...scenes);
  document.documentElement.style.setProperty("--accent", LIPS[lip(p.petals[0])].hue);
  document.title = `${p.n} – Samsara Studio`;
}

/* ============================== forms ============================= */
let asking = null;
function ask(key, kind) {
  asking = forms[key]; toggleMenu(false);
  $("askTitle").textContent = asking.title; $("askNote").textContent = "";
  $("askFields").replaceChildren(...asking.fields.map(f => {
    const input = f.options ? el("select", {}, ...f.options.map(o => el("option", {}, o))) : f.area ? el("textarea", { rows: 4 }) : el("input", { type: f.type || "text", placeholder: f.hint || "" });
    input.id = "f-" + f.id; input.name = f.id; input.required = !!f.req; if (f.auto) input.autocomplete = f.auto; if (f.options && kind) input.value = kind;
    return el("label", { className: f.area || f.options ? "wide" : "" }, el("span", {}, f.label), input);
  }));
  $("askSend").textContent = EMAIL ? "Write the email" : "Copy message";
  $("ask").showModal();
}
$("askForm").onsubmit = async e => {
  e.preventDefault();
  const d = new FormData(e.target), body = asking.fields.map(f => d.get(f.id) && `${f.label}\n${d.get(f.id)}`).filter(Boolean).join("\n\n"), subject = `${asking.subject}: ${d.get("name")}`;
  if (EMAIL) { location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; $("askNote").textContent = `Your email app should open with the message ready. Press send there to finish. If nothing opened, write to ${EMAIL}.`; return; }
  try { await navigator.clipboard.writeText(subject + "\n\n" + body); $("askNote").textContent = "Copied. This form isn’t connected to an inbox yet, so nothing has been sent."; }
  catch { $("askNote").textContent = "This form isn’t connected to an inbox yet, so nothing has been sent."; }
};
$("askClose").onclick = () => $("ask").close();
$("ask").onclick = e => { if (e.target === $("ask")) $("ask").close(); };
function enter(p) {
  toggleMenu(false);
  if (current === p) return;
  const from = current; current = p; hot = null;
  document.body.classList.add("in-world");
  if (!renderer) { fill(p); scroller.hidden = false; scroller.scrollTop = 0; return; }
  if (from) { swap = { t: 0, p, done: false }; scroller.classList.add("off"); return; } // project to project
  fill(p); buildWorld(p); prog = 0;
  scroller.hidden = false; scroller.classList.add("off"); scroller.scrollTop = 0;
  dive.f = flowers.find(f => f.p === p) || null; dive.to = 1;
}
function leave() {
  toggleMenu(false);
  if (!current) return;
  current = null; swap = null; document.body.classList.remove("in-world"); document.title = "Samsara Studio";
  document.documentElement.style.removeProperty("--accent");
  scroller.classList.add("off"); dive.to = 0;
  if (!renderer) scroller.hidden = true;
}
function route() { const p = rooms.find(p => location.hash === "#/" + slug(p)); p ? enter(p) : leave(); }
const go = p => { location.hash = "/" + slug(p); };

/* ============================== input ============================= */
const ptr = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 }, spinV = new THREE.Vector3();
let drag = null, hot = null;
const cv = $("gl");
addEventListener("pointermove", e => {
  ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; ptr.px = e.clientX; ptr.py = e.clientY; ptr.over = e.target === cv && e.pointerType !== "touch";
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  // near the rim the drag turns the wheel, near the middle it tips it
  const cx = e.clientX - innerWidth / 2, cy = e.clientY - innerHeight / 2, r = Math.hypot(cx, cy) || 1, rim = clamp(r / (Math.min(innerWidth, innerHeight) * .5));
  spinV.set(dy * .28 * (1 - rim * .5), dx * .28 * (1 - rim * .5), -(cx * dy - cy * dx) / r * .3 * rim);
});
cv.addEventListener("pointerdown", e => { if (dive.to) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); cv.classList.add("drag"); });
const drop = e => { if (!drag) return; const d = drag; drag = null; cv.classList.remove("drag"); if (e.type === "pointerup" && d.moved < 7) { const f = pick(e.clientX, e.clientY); if (f) go(f.p); } };
cv.addEventListener("pointerup", drop); cv.addEventListener("pointercancel", drop);
cv.addEventListener("wheel", e => { e.preventDefault(); if (!dive.to) spinV.z += clamp(e.deltaY, -80, 80) * .012; }, { passive: false });
const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), Z = new THREE.Vector3(0, 0, 1);
function pick(x, y) {
  let best = null, bz = -1e9;
  for (const f of flowers) {
    if (f.dim < .5) continue;
    tmp.copy(f.position).project(homeCam); const px = (tmp.x + 1) / 2 * innerWidth, py = (1 - tmp.y) / 2 * innerHeight;
    const rad = f.scale.x * 1.02 / ((homeCam.position.z - f.position.z) * Math.tan(homeCam.fov * Math.PI / 360)) * innerHeight / 2;
    if (Math.hypot(px - x, py - y) < rad && f.position.z > bz) { best = f; bz = f.position.z; }
  }
  return best;
}
function toggleMenu(on) { document.body.classList.toggle("menu-open", on); $("menu").inert = !on; $("burger").setAttribute("aria-expanded", on); $("burger").firstElementChild.textContent = on ? "Close" : "Menu"; }
$("burger").onclick = () => toggleMenu(!document.body.classList.contains("menu-open"));
// links inside the fixed scenes would otherwise swallow the scroll
scroller.addEventListener("wheel", e => { if (e.target.closest(".scene,.back")) { e.preventDefault(); scroller.scrollTop += e.deltaY; } }, { passive: false });
addEventListener("keydown", e => {
  if ($("ask").open) return;
  if (e.key === "Escape") document.body.classList.contains("menu-open") ? toggleMenu(false) : location.hash = "";
  if (!dive.to && (e.key === "ArrowLeft" || e.key === "ArrowRight")) spinV.z += e.key === "ArrowLeft" ? 1.2 : -1.2;
});
addEventListener("hashchange", route);
for (const p of rooms) { const a = el("a", { href: "#/" + slug(p), textContent: p.n, onclick: () => toggleMenu(false) }); $("index").append(el("li", {}, a)); }

/* ============================== sound ============================= */
let audio = null;
$("sound").onclick = () => {
  if (!audio) {
    const c = new AudioContext(), out = c.createGain(), lp = c.createBiquadFilter(); out.gain.value = 0; lp.type = "lowpass"; lp.frequency.value = 420; lp.connect(out).connect(c.destination);
    [55, 82.5, 110, 138.6, 164.8, 220].forEach((f, i) => { for (const d of [-3, 4]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = i < 2 ? "sine" : "triangle"; o.frequency.value = f; o.detune.value = d; g.gain.value = .05; l.frequency.value = .03 + i * .017; lg.gain.value = .04; l.connect(lg).connect(g.gain); o.connect(g).connect(lp); o.start(); l.start(); } });
    audio = { c, out, lp, on: false };
  }
  audio.on = !audio.on; audio.c.resume(); audio.out.gain.setTargetAtTime(audio.on ? .5 : 0, audio.c.currentTime, .7);
  $("sound").textContent = audio.on ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", audio.on);
};

/* ============================== frame ============================= */
function resize() {
  const w = innerWidth, h = innerHeight, asp = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality)); renderer.setSize(w, h, false);
  homeCam.aspect = worldCam.aspect = asp;
  homeCam.position.z = Math.max(4.3, 4 / asp) / Math.tan(homeCam.fov * Math.PI / 360); homeCam.updateProjectionMatrix();
  worldCam.fov = asp < .8 ? 64 : 52; worldCam.updateProjectionMatrix();
  bg.material.uniforms.uAsp.value = asp;
  for (const d of [dropsHome, dropsWorld]) d.material.uniforms.uPx.value = h * renderer.getPixelRatio() * 1.6;
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
let born = 0, quality = 1.75, slow = 0, seen = 0;
/* drop resolution a step at a time if this machine can't hold a smooth rate */
function pace(raw) {
  if (raw > .2 || born < 1) return;
  seen++; if (raw > 1 / 48) slow++;
  if (seen < 45) return;
  if (slow > 28 && quality > 1) { quality = Math.max(1, quality - .25); resize(); }
  seen = slow = 0;
}

function stepHome(dt, t) {
  // the wheel turns by itself, takes your push, then settles back to face you
  if (!drag) { const n = tmp.set(0, 0, 1).applyQuaternion(wheel), aim = new THREE.Vector3(Math.sin(t * .17) * .16, Math.cos(t * .13) * .14, 1).normalize(); tmpQ.setFromUnitVectors(n, aim); wheel.premultiply(new THREE.Quaternion().slerp(tmpQ, 1 - Math.exp(-dt * .55))); }
  wheel.premultiply(tmpQ.setFromEuler(tmpE.set(spinV.x * dt, spinV.y * dt, spinV.z * dt)));
  spinV.multiplyScalar(Math.exp(-dt * (drag ? 9 : 1.5)));
  if (!hot) wheel.multiply(tmpQ.setFromAxisAngle(Z, dt * (calm ? 0 : .045)));
  wheel.normalize();

  const u = dive.v, cz = homeCam.position.z;
  hot = !drag && !dive.to && u < .01 && ptr.over ? pick(ptr.px, ptr.py) : !drag && !dive.to ? flowers.find(f => f.tagOn) || null : null;
  cv.classList.toggle("hot", !!hot);
  const shy = smooth(.05, .5, u);
  flowers.forEach((f, i) => {
    const grow = ease(clamp((born - .25 - i * .09) / 1.7));
    f.hover = damp(f.hover, f === hot ? 1 : 0, 6, dt); f.dim = damp(f.dim, 1, 5, dt);
    f.spin += dt * (calm ? 0 : .1 * (i % 2 ? 1 : -1)) * (1 - f.hover);
    tmp.copy(f.at).applyQuaternion(wheel);
    tmp.x += Math.cos(t * .4 + f.seed) * .06; tmp.y += Math.sin(t * .5 + f.seed) * .08; tmp.z += f.hover * .9;
    let sc = f.size * grow * (1 + f.hover * .16), open = mix(-.1, .94 + Math.sin(t * .6 + f.seed) * .07, grow) + f.hover * .2, hole = 0, spin = f.spin + (1 - grow) * 3, flat = 0;
    if (f === dive.f && u > 0) {
      // one unbroken motion: around the wheel, into the middle, then through the flower
      const e = calm ? 1 : ease(clamp(u / .7)), e2 = ease(clamp((u - .5) / .5)), a = Math.atan2(tmp.y, tmp.x) + e * Math.PI * 2, r = Math.hypot(tmp.x, tmp.y) * (1 - e) * (1 + Math.sin(e * Math.PI) * .35);
      tmp.set(Math.cos(a) * r, Math.sin(a) * r, mix(mix(tmp.z, cz - 5.2, e), cz + .25, e2));
      spin += e * Math.PI * 2 + e2 * .8; hole = e2 * 1.7; open = mix(open, 1.25, e2); sc = mix(sc, 1.15, e); flat = e;
    } else if (u > 0) { tmp.x *= 1 + shy * .9; tmp.y *= 1 + shy * .9; sc *= 1 - shy; }
    f.position.copy(tmp); f.scale.setScalar(Math.max(sc, .0001)); f.visible = sc > .002;
    f.rotation.set((-tmp.y * .17 + Math.sin(t * .5 + f.seed) * .13 - ptr.sy * .16) * (1 - flat), (tmp.x * .17 + Math.cos(t * .43 + f.seed) * .13 + ptr.sx * .16) * (1 - flat), spin);
    f.u.uOpen.value = open; f.u.uHole.value = hole; f.u.uGlow.value = f.hover; f.u.uDim.value = f.dim * mix(1, .5, smooth(.6, -2.6, tmp.z)) * (hot && f !== hot ? .72 : 1);
  });
  const cg = ease(clamp(born / 2));
  centre.position.set(ptr.sx * .08, ptr.sy * .08, -.2 - shy * 3); centre.scale.setScalar(Math.max(.0001, 1.4 * cg * (1 - shy))); centre.visible = shy < .99;
  centre.rotation.set(-ptr.sy * .3 + Math.sin(t * .4) * .08, ptr.sx * .3 + Math.cos(t * .35) * .1, Math.sin(t * .16) * .14 + (1 - cg) * -2);
  centre.u.uOpen.value = mix(0, .98 + Math.sin(t * .7) * .1, cg);
  dropsHome.material.uniforms.uFade.value = 1 - shy;
  homeCam.position.x = ptr.sx * .35; homeCam.position.y = ptr.sy * .3; homeCam.lookAt(0, 0, 0);
  if (dive.v > 0) { homeCam.position.x *= 1 - u; homeCam.position.y *= 1 - u; homeCam.lookAt(0, 0, 0); }

  // each name rests in the heart of its flower; the flower in the middle explains the one you're on
  for (const f of flowers) {
    f.updateMatrixWorld(); f.localToWorld(tmp.set(0, 0, .18)).project(homeCam);
    f.tag.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth}px,${(1 - tmp.y) / 2 * innerHeight}px) translate(-50%,-50%) scale(${1 + f.hover * .22})`;
    f.tag.style.opacity = smooth(1.8, 3, born) * (1 - smooth(0, .12, u)) * (f.tagA = damp(f.tagA ?? .85, f === hot ? 1 : hot ? 0 : .85, 7, dt)); f.tag.classList.toggle("on", f === hot);
  }
  const hint = $("hint");
  if (hot && hint.p !== hot.p) { hint.p = hot.p; hint.textContent = hot.p.hint; }
  tmp.copy(centre.position).project(homeCam); hint.style.left = (tmp.x + 1) / 2 * 100 + "%"; hint.style.top = (1 - tmp.y) / 2 * 100 + "%"; hint.classList.toggle("on", !!hot);
  centre.u.uDim.value = damp(centre.u.uDim.value, hot ? .13 : 1, 6, dt);
  $("tags").style.visibility = u > .12 ? "hidden" : "";
}

function stepWorld(dt, t) {
  const max = scroller.scrollHeight - scroller.clientHeight, goal = max > 0 && !scroller.hidden ? scroller.scrollTop / max : 0;
  const was = prog; prog = calm ? goal : damp(prog, goal, 4.2, dt); vel = damp(vel, (prog - was) / Math.max(dt, .001), 8, dt);
  const arrive = 1 - smooth(.55, 1, dive.v), asp = worldCam.aspect, narrow = asp < .8;
  let push = 0;
  if (swap) { // fly through the next flower into its world
    swap.t += dt / 1.5;
    if (!swap.done) push = ease(clamp(swap.t * 2)) * 8.4;
    if (swap.t >= .5 && !swap.done) { swap.done = true; push = 0; fill(swap.p); buildWorld(swap.p); scroller.scrollTop = 0; prog = 0; vel = 0; }
    if (swap.done && swap.t >= 1) { swap = null; scroller.classList.remove("off"); }
  }
  const settle = swap?.done ? 1 - ease(clamp(swap.t * 2 - 1)) : 0;
  const z = -prog * world.depth - push + arrive * 7 + settle * 5;
  worldCam.position.set(ptr.sx * .34 + Math.sin(prog * 13) * .16, ptr.sy * .26 + Math.cos(prog * 11) * .1, z);
  worldCam.rotation.set(ptr.sy * .05, -ptr.sx * .07, Math.sin(prog * 9) * .07 + clamp(vel, -.4, .4) * .25);
  light.value.set(ptr.sx * 4, ptr.sy * 3 + 2, z + 2.5);
  const quiet = scenes.reduce((m, s) => Math.max(m, s.classList.contains("end") ? 0 : s.o || 0), 0);
  for (const f of world.rings) {
    const d = f.z + z; // distance ahead of the camera
    f.u.uOpen.value = mix(1.12, .5, smooth(1, 13, d)) + Math.sin(t * .5 + f.z) * .05;
    f.u.uHole.value = mix(1.75, .95, smooth(0, 14, d)); f.u.uDim.value = 1 - quiet * mix(.35, .72, smooth(3, 7, d)); f.scale.setScalar(narrow ? .82 : 1.05);
    f.rotation.z = f.dir * (t * (calm ? 0 : .035) + prog * 2.4); f.visible = d > -2.5 && d < 27;
  }
  for (const m of world.shots) {
    const d = m.z + z, side = m.i % 2 ? -1 : 1, h = narrow ? 1.75 : 2.15, w = Math.min(h * m.asp, narrow ? 1.7 : 3.1);
    m.position.set(side * (narrow ? .2 : Math.min(1.7, asp * 1.02)) + Math.sin(t * .3 + m.i) * .05, (narrow ? .95 : [.1, -.12, .12, -.06][m.i % 4]) + Math.cos(t * .35 + m.i * 2) * .06, -m.z);
    m.rotation.set(0, -side * mix(.18, .5, smooth(3, 10, d)), side * .03); m.scale.set(w, w / m.asp, 1);
    const u = m.material.uniforms; u.uA.value = smooth(1.5, 2.7, d) * smooth(13, 8.5, d); u.uV.value = clamp(vel * 4, -1, 1); u.uShift.value = clamp((d - 4) / 5, -1, 1); m.visible = u.uA.value > .005;
  }
  const nd = world.depth + 7.2 + z; world.next.rotation.z = -t * .08 - push * .12; world.next.u.uOpen.value = mix(.35, 1, smooth(22, 7, nd)) + Math.sin(t * .6) * .05;
  world.next.u.uHole.value = smooth(5.5, 0, nd) * 1.7; world.next.scale.setScalar(narrow ? 1.25 : 1.55); world.next.position.y = narrow ? .55 : .5 * (1 - smooth(6.5, 2, nd)); world.next.visible = nd < 27;
  const b = bg.material.uniforms; b.uTravel.value = -z * .085; dropsWorld.material.uniforms.uFade.value = smooth(.6, .95, dive.v);

  for (const s of scenes) {
    const o = s.o = smooth(s.a - .02, s.a + .015, prog) * (1 - smooth(s.b - .015, s.b + .02, prog));
    s.style.opacity = o; s.style.transform = s.matches(".end,.beat") || calm ? "" : `scale(${1 + clamp(prog - Math.max(s.a, 0), 0, .4) * .9})`;
    s.style.visibility = o < .01 ? "hidden" : ""; s.inert = o < .5;
  }
  $("wBar").style.transform = `scaleY(${prog})`;
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(raw, .05); last = now; time.value += dt; born += Math.min(raw, .25);
  const t = time.value; pace(raw);
  ptr.sx = damp(ptr.sx, ptr.x, 3, dt); ptr.sy = damp(ptr.sy, ptr.y, 3, dt);
  if (dive.v !== dive.to) {
    dive.v = clamp(dive.v + Math.sign(dive.to - dive.v) * dt / (calm ? .5 : dive.to ? (dive.f ? 2.9 : 1.6) : 1.7));
    if (dive.v >= .86 && dive.to && !swap) scroller.classList.remove("off");
    if (dive.v === 0) { clearWorld(); scroller.hidden = true; dive.f = null; }
  }
  const b = bg.material.uniforms; b.uMix.value = smooth(.45, .85, dive.v); b.uP.value.set(ptr.sx, ptr.sy);
  renderer.clear();
  if (world) stepWorld(dt, t);
  const wl = tmpLight.copy(light.value);
  if (dive.v < 1) { stepHome(dt, t); }
  renderer.render(bgScene, homeCam);
  if (world && dive.v > .45) { light.value.copy(wl); renderer.clearDepth(); renderer.render(worldScene, worldCam); }
  if (dive.v < 1) { light.value.set(ptr.sx * 6 + 1, ptr.sy * 5 + 2.5, 7.5); renderer.clearDepth(); renderer.render(homeScene, homeCam); }
}
const tmpLight = new THREE.Vector3();

async function start() {
  if (renderer) {
    renderer.autoClear = false; renderer.setClearColor("#060304", 1);
    const [c, r] = await Promise.all([loader.loadAsync("assets/petals.webp"), loader.loadAsync("assets/petals-relief.webp")]);
    c.colorSpace = THREE.SRGBColorSpace; c.anisotropy = r.anisotropy = 8; c.premultiplyAlpha = false; tex.col.value = c; tex.rel.value = r;
    buildHome(); resize(); addEventListener("resize", resize);
  }
  route();
  if (renderer) { if (current) dive.v = .7; renderer.compile(homeScene, homeCam); requestAnimationFrame(t => { last = t; born = 0; frame(t); }); }
  document.body.classList.remove("loading");
}
start().catch(e => { console.error(e); document.body.classList.add("nogl"); document.body.classList.remove("loading"); });
