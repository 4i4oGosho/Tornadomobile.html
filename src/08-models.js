/* ==================== 08 models: geometry builder and props, all made in code ==================== */
/* Vertex data: colour (linear) and aux = (gloss, light group, bend or rotor height, paint mask).
   Light groups: 1 window, 2 head lamp, 3 tail lamp, 4 amber beacon, 5 red tower light, 6 neon, 7 brake/indicator */
const box = (a, b, c) => new T3.BoxGeometry(a, b, c);
const cyl = (a, b, h, s = 8, open) => new T3.CylinderGeometry(a, b, h, s, 1, !!open);
const sph = (r, s = 10, t = 7, ...o) => new T3.SphereGeometry(r, s, t, ...o);
const ico = (r, d = 1) => new T3.IcosahedronGeometry(r, d);
const lathe = (pts, s = 16) => new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), s);
/* box with cut edges: catches the light much better than a plain one */
function cbox(w, h, d, c = .04) {
  const x = w / 2 - c, y = h / 2 - c, s = new T3.Shape(); s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  return new T3.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -d / 2 + c);
}
/* side profile given as [z, y] points, pushed out along x */
function prof(pts, width, bevel = .04, curve = 10) {
  const s = new T3.Shape(); let first = true;
  for (const p of pts) {
    if (p.length > 2) { if (!s.curves.length) s.lineTo(p[0] + p[2] * cos(p[3]), p[1] + p[2] * sin(p[3])); s.absarc(p[0], p[1], p[2], p[3], p[4], p[5]); }   // [cz, cy, radius, from, to, clockwise]; without the line three.js forgets the very first point
    else if (first) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]);
    first = false;
  }
  return new T3.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: curve }).translate(0, 0, -width / 2 + bevel).rotateY(-Math.PI / 2);
}
/* frustum: bottom w1 x d1, top w2 x d2, top shifted by dz */
function taper(w1, d1, w2, d2, h, dz = 0) {
  const g = new T3.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (t ? w2 : w1), t ? h : 0, p.getZ(i) * (t ? d2 : d1) + (t ? dz : 0)); }
  return g;
}
/* bar between two points */
function beam(a, b, w = .05, d = w, round = 0) {
  const A = new V3(...a), B = new V3(...b), l = A.distanceTo(B), g = round ? cyl(w, w, l, round) : box(w, l, d);
  const q = new T3.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
  return g.applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}
function gable(w, h, l, over = 0) { const s = new T3.Shape([new T3.Vector2(-w / 2 - over, 0), new T3.Vector2(w / 2 + over, 0), new T3.Vector2(0, h)]); return new T3.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2); }
function poly(pts, l) { const s = new T3.Shape(pts.map(p => new T3.Vector2(...p))); return new T3.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2); }
/* lumpy ball for foliage and rocks */
function lump(r, d, amp, seed, sy = 1) {
  const g = ico(r, d), p = g.attributes.position, n = gradNoise2(16, seed);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * (n(x * 1.7 / r + 3 + z * .9 / r, y * 1.7 / r + 5 - z * .6 / r) * 1.4); p.setXYZ(i, x * k, y * k * sy, z * k); }
  return g;
}

/* part list -> one geometry. part = [geometry, colour, position?, rotation?, options?]
   options: g gloss, e light group, f bend (number or function), p paint mask, s smooth shading, k colour multiplier by height */
function mk(parts, o = {}) {
  const P = [], N = [], C = [], A = [], m = new M4(), q = new T3.Quaternion(), one = new V3(1, 1, 1);
  for (const [g0, col, pos = [0, 0, 0], rot = [0, 0, 0], op = {}] of parts) {
    let g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (op.s && !g.attributes.normal) g.computeVertexNormals();
    if (op.s && g0.index === null) { /* icosahedra come faceted: use the direction from the centre */ const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = hyp(p.getX(i), p.getY(i), p.getZ(i)) || 1; n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } }
    g.applyMatrix4(m.compose(new V3(...pos), q.setFromEuler(new T3.Euler(...rot)), one));
    if (!op.s) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = lin(col), mul = op.m || 1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i));
      const ao = (o.ao === 0 ? 1 : lerp(1 - (o.ao || .32), 1, smooth(0, o.aoH || 1.4, y))) * mul;
      C.push(c.r * ao, c.g * ao, c.b * ao);
      A.push(op.g || 0, op.e || 0, typeof op.f === 'function' ? op.f(x, y, z) : op.f || 0, op.p || 0);
    }
  }
  const G = new T3.BufferGeometry();
  G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
  G.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); G.setAttribute('aux', new T3.Float32BufferAttribute(A, 4));
  return G;
}

/* ---------- material for every solid object ---------- */
const OBJ_V = `
attribute vec3 color;attribute vec4 aux;uniform vec3 uPaint;varying vec3 w,n,c,lp;varying vec3 ge;
/* world position with rotors, wind and suction applied */
vec3 place(mat4 m,out float tint){vec3 p=position;
 if(aux.z<-.5){float a=uT*(1.1+uTs.y*.9)*(aux.z<-30.?.55:2.2);vec2 q=vec2(p.x,p.y+aux.z);p.xy=rot(a)*q-vec2(0.,aux.z);}
 vec4 P=m*vec4(p,1.);tint=h2(floor(m[3].xz*.7)+3.);
 if(aux.z>0.){vec2 tt=uTor.xz-P.xz;float td=length(tt)+.1;tt/=td;float pl=uTs.y*uTs.z*clamp(uTs.x*5./td,0.,1.8);
  float gu=texture2D(tN,P.xz*.004-uWind.xy*uT*.05).r;float fl=sin(uT*(3.+tint*2.)+P.x*.7+P.y*.5)*.16+sin(uT*7.+P.z*1.3)*.07;
  P.xz+=(uWind.xy*uWind.z*(gu*.9+fl)+(tt*.75+vec2(-tt.y,tt.x)*.5)*pl*(.75+fl))*aux.z;}
 return P.xyz;}
`;
const OBJ_F = `uniform float uEm[8];varying vec3 w,n,c,lp,ge;
void main(){vec3 N=normalize(n),v=w-uEye;float D=length(v);v/=D;if(dot(N,v)>0.&&!gl_FrontFacing)N=-N;vec3 al=c;
 if(ge.z>.5){                                                          /* leaves: ragged outline, clumps of light and shade */
  vec2 q=vec2(lp.x+lp.z*.8,lp.y*1.1+lp.z*.45);float a=texture2D(tN,q*.17).g*.5+texture2D(tN,q.yx*.41+.3).b*.5;
  float f=abs(dot(N,v));if(D<170.&&a<.62-f*1.5)discard;
  al*=.45+1.25*a;N=normalize(N+(vec3(a,texture2D(tN,q*.23).r,a)-.5)*1.3);}
 float sh=shadow(w+N*.06);vec3 l=light(N,w,sh);vec3 o=al*l;
 if(ge.z>.5)o+=al*uSunC*pow(max(dot(v,uSunD),0.),3.)*.35*sh;
 if(ge.x>0.){vec3 r=reflect(v,N);float f=.05+.95*pow(1.-max(dot(-v,N),0.),5.);
  vec3 sk=mix(horizon(r),mix(uCloA,uCloB,.4),smoothstep(.05,.55,r.y));sk=mix(uAmbD*.35,sk,smoothstep(-.12,.06,r.y));
  o=mix(o,sk,clamp(f*ge.x*1.3+.08*max(ge.x-.6,0.),0.,.9))+uSunC*pow(max(dot(r,uSunD),0.),60.)*ge.x*.9*sh+uFl*.25*ge.x*max(r.y,0.);}
 if(ge.y>.5)o+=c*uEm[int(ge.y+.5)];
 gl_FragColor=vec4(grade(fogit(o,w,uFog)),1.);}`;
const EM = [0, .35, 2.2, .9, 1, 1, 2.2, 0];                            // default brightness per light group
let objMat, depthMat;
function objMaterial(extra) {
  return mat(OBJ_V + `void main(){mat4 m=modelMatrix;vec3 pc=uPaint;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 pc=instanceColor;
#endif
 float t;w=place(m,t);n=mat3(m)*normal;c=mix(color,color*pc,aux.w)*(aux.y>.5?1.:.86+.28*t);ge=vec3(aux.xy,step(.004,aux.z));lp=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    OBJ_F, { side: T3.DoubleSide }, { uPaint: { value: new V3(1, 1, 1) }, uEm: { value: EM.slice() }, ...extra });
}
const depthMaterial = () => { const m = mat(OBJ_V.replace(/varying[^;]*;/g, '') + `void main(){mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
 float t;gl_Position=projectionMatrix*viewMatrix*vec4(place(m,t),1.);}`, `void main(){gl_FragColor=vec4(1.);}`, { side: T3.DoubleSide }, { uPaint: { value: new V3(1, 1, 1) } }); m.colorWrite = false; return m; };

/* ---------- props ---------- */
const WOOD = '#5a4836', WHITE = '#e9e4d6', GLASS = '#1d2a30', WIN = '#ffd28a';
const flexY = (k, y0) => (x, y) => Math.max(0, y - y0) * k;
const win = (w, h, p, ry = 0, lit = 0) => [[box(w + .24, h + .24, .12), WHITE, p, [0, ry, 0]], [box(w, h, .16), lit ? WIN : GLASS, p, [0, ry, 0], lit ? { e: 1, g: .5 } : { g: .9 }], [box(.06, h, .2), WHITE, p, [0, ry, 0]]];

const PROPS = {
  /* foliage */
  oak: () => mk([[cyl(.2, .42, 3.4, 7), '#4b3a2b', [0, 1.6, 0]], [beam([0, 2.6, 0], [1.2, 4.4, .3], .22, .22), '#4b3a2b'], [beam([0, 2.8, 0], [-1.1, 4.5, -.5], .2, .2), '#4b3a2b'],
    [lump(2.5, 2, .35, 1, .82), '#3b4c28', [0, 5.6, 0], [0, 0, 0], { f: flexY(.10, 1.5) }], [lump(1.9, 2, .35, 2, .85), '#465a2e', [1.7, 4.9, .6], [0, 1, 0], { f: flexY(.10, 1.5) }], [lump(1.8, 2, .35, 3, .85), '#334422', [-1.7, 5, -.6], [0, 2, 0], { f: flexY(.10, 1.5) }], [lump(1.5, 2, .35, 4, .9), '#4f6434', [.2, 7.1, .4], [0, 3, 0], { f: flexY(.10, 1.5) }], [lump(1.4, 1, .3, 5, .8), '#2f4020', [.3, 4.6, -1.6], [0, 0, 0], { f: flexY(.10, 1.5) }]], { aoH: 6, ao: .5 }),
  oakFar: () => mk([[cyl(.24, .4, 3.4, 4), '#4b3a2b', [0, 1.6, 0]], [lump(3.1, 1, .3, 1, .82), '#3b4c28', [0, 5.5, 0], [0, 0, 0], { f: flexY(.08, 1.5) }], [ico(1.9, 0), '#465a2e', [1.3, 5.6, .4], [0, 0, 0], { f: flexY(.08, 1.5) }]], { aoH: 6, ao: .5 }),
  poplar: () => mk([[cyl(.12, .3, 4, 6), '#6a5a48', [0, 2, 0]], ...[[1.5, 4.2, '#40552a'], [1.75, 6.2, '#4a602f'], [1.45, 8.3, '#526836'], [.95, 10.2, '#5b723c']].map(([r, y, c], i) => [lump(r, 2, .3, 11 + i, 1.15), c, [(i % 2 - .5) * .4, y, (i % 3 - 1) * .3], [0, i, 0], { f: flexY(.13, 2) }])], { aoH: 8, ao: .5 }),
  poplarFar: () => mk([[cyl(.14, .3, 4, 4), '#6a5a48', [0, 2, 0]], [lump(1.7, 1, .25, 11, 2.6), '#475d2e', [0, 6.9, 0], [0, 0, 0], { f: flexY(.10, 2) }]], { aoH: 8, ao: .5 }),
  bush: () => mk([[lump(1.1, 1, .4, 21, .75), '#414f28', [0, .6, 0], [0, 0, 0], { f: flexY(.12, 0) }], [lump(.8, 1, .4, 22, .8), '#4d5e2f', [.9, .5, .3], [0, 0, 0], { f: flexY(.12, 0) }], [lump(.7, 1, .4, 23, .8), '#384623', [-.7, .45, -.4], [0, 0, 0], { f: flexY(.12, 0) }]], { ao: .5, aoH: 1.2 }),
  dead: () => mk([[cyl(.14, .32, 4.4, 6), '#5c5146', [0, 2.2, 0]], [beam([0, 3, 0], [1.6, 5.6, .4], .14), '#5c5146'], [beam([0, 3.6, 0], [-1.4, 5.8, -.6], .12), '#5c5146'], [beam([0, 4.2, 0], [.3, 6.8, .8], .1), '#5c5146'], [beam([1, 4.6, .2], [2.4, 5.2, 1], .07), '#5c5146'], [beam([-.9, 5, -.4], [-1.2, 6.6, .3], .07), '#5c5146']]),

  /* farm */
  house: () => mk([[box(9.4, 5.2, 7.4), '#ffffff', [0, 2.9, 0], [0, 0, 0], { p: 1 }], [box(9.7, .6, 7.7), '#77706a', [0, .15, 0]], [gable(8.4, 3.2, 10.4), '#4d3b36', [0, 5.4, 0], [0, Math.PI / 2, 0]], [gable(7.4, 2.85, 9.42), '#ffffff', [0, 5.45, 0], [0, Math.PI / 2, 0], { p: 1 }],
    [box(1.1, 3, 1.1), '#8a5a48', [2.6, 8.1, -1.4]], [box(1.3, .25, 1.3), '#6e463a', [2.6, 9.6, -1.4]],
    /* porch */ [box(9.4, .3, 2.4), '#8d8578', [0, .3, 4.7]], [box(9.8, .18, 2.8), '#574640', [0, 3.05, 4.8], [.12, 0, 0]], ...[-4.4, -1.6, 1.6, 4.4].map(x => [box(.18, 2.6, .18), WHITE, [x, 1.7, 5.7]]), ...[-3, 3].map(x => [box(2.7, .1, .08), WHITE, [x, 1.2, 5.7]]),
    [box(1.1, 2.3, .16), '#5d3b28', [0, 1.6, 3.74]], ...win(1.1, 1.4, [-2.9, 1.95, 3.72], 0, 1), ...win(1.1, 1.4, [2.9, 1.95, 3.72], 0, 0), ...win(1, 1.3, [-2.9, 4.35, 3.72]), ...win(1, 1.3, [0, 4.35, 3.72], 0, 1), ...win(1, 1.3, [2.9, 4.35, 3.72]),
    ...win(1, 1.3, [4.72, 2, 1.4], Math.PI / 2, 1), ...win(1, 1.3, [4.72, 2, -1.6], Math.PI / 2), ...win(1, 1.3, [-4.72, 2, 1.4], Math.PI / 2), ...win(1, 1.3, [-4.72, 4.3, 0], Math.PI / 2, 1), ...win(1, 1.3, [4.72, 4.3, 0], Math.PI / 2), ...win(1.2, 1.3, [-1.8, 2, -3.72], 0, 1), ...win(1.2, 1.3, [1.8, 2, -3.72])], { aoH: 3 }),
  ranch: () => mk([[box(13, 3, 6.6), '#ffffff', [0, 1.7, 0], [0, 0, 0], { p: 1 }], [gable(7.8, 1.9, 14.2), '#5b514a', [0, 3.2, 0], [0, Math.PI / 2, 0]], [box(4.4, 2.6, 5.4), '#ffffff', [7.8, 1.5, .6], [0, 0, 0], { p: 1 }], [gable(6.4, 1.6, 5), '#5b514a', [7.9, 2.8, .6], [0, Math.PI / 2, 0]], [box(3.2, 2.1, .14), '#b8b2a6', [7.8, 1.25, 3.34]],
    [box(1, 2.1, .14), '#6a4430', [-.6, 1.25, 3.34]], ...win(2, 1.2, [-3.6, 1.9, 3.32], 0, 1), ...win(1.2, 1.2, [2.6, 1.9, 3.32]), ...win(1.2, 1, [-6.52, 1.9, 0], Math.PI / 2, 1), [box(.9, 1.6, .9), '#8a5a48', [-3, 4.7, -.8]]], { aoH: 3 }),
  barn: () => { const gam = (w, h, o) => [[-w / 2 - o, 0], [w / 2 + o, 0], [w / 2 - w * .16 + o * .6, h * .62], [0, h + o * .5], [-w / 2 + w * .16 - o * .6, h * .62]]; return mk([[box(10, 5, 16), '#ffffff', [0, 2.5, 0], [0, 0, 0], { p: 1 }], [poly(gam(10, 5, 0), 16.02), '#ffffff', [0, 4.98, 0], [0, 0, 0], { p: 1 }], [poly(gam(10, 5, .55), 17.2), '#6a7072', [0, 5.08, 0]], [poly(gam(9.6, 4.8, 0), 17.24), '#ffffff', [0, 5, 0], [0, 0, 0], { p: 1, m: .9 }],
    ...[8.08, -8.08].flatMap(z => [[box(4.4, 4.2, .16), '#ffffff', [0, 2.1, z], [0, 0, 0], { p: 1, m: .72 }], [box(4.7, .26, .24), WHITE, [0, 4.25, z]], [box(.26, 4.2, .24), WHITE, [2.25, 2.1, z]], [box(.26, 4.2, .24), WHITE, [-2.25, 2.1, z]], [box(.22, 5.9, .22), WHITE, [0, 2.1, z], [0, 0, .82]], [box(.22, 5.9, .22), WHITE, [0, 2.1, z], [0, 0, -.82]]]),
    [box(1.7, 1.9, .16), '#2a1c18', [0, 7.2, 8.66]], [box(2, .2, .24), WHITE, [0, 8.2, 8.68]], [box(.2, 2, .24), WHITE, [.95, 7.2, 8.68]], [box(.2, 2, .24), WHITE, [-.95, 7.2, 8.68]],
    ...[-5, 0, 5].flatMap(z => [5.04, -5.04].map(x => [box(.12, 1.1, 1.3), '#201a18', [x, 2.8, z], [0, 0, 0], { g: .4 }])), [box(1.2, 1.2, 1.2), WHITE, [0, 10.4, 0]], [taper(1.7, 1.7, .1, .1, 1), '#6a7072', [0, 11, 0]]], { aoH: 4 }); },
  silo: () => mk([[cyl(2.4, 2.4, 13, 16), '#b4bcb9', [0, 6.5, 0], [0, 0, 0], { s: 1, g: .25 }], [sph(2.42, 16, 6, 0, TAU, 0, 1.57), '#8d9a99', [0, 13, 0], [0, 0, 0], { s: 1, g: .5 }], ...[1.6, 3.8, 6, 8.2, 10.4, 12.6].map(y => [cyl(2.46, 2.46, .16, 16), '#7f8a89', [0, y, 0], [0, 0, 0], { s: 1 }]), [box(.7, 13, .25), '#8d9a99', [0, 6.5, 2.42]]], { aoH: 4 }),
  bin: () => mk([[cyl(3.1, 3.1, 5.4, 18), '#a9b2b0', [0, 2.7, 0], [0, 0, 0], { s: 1, g: .45 }], [cyl(.5, 3.3, 1.7, 18), '#919c9b', [0, 6.2, 0], [0, 0, 0], { g: .4 }], [cyl(.5, .5, .4, 8), '#7f8a89', [0, 7.2, 0]], ...[.9, 1.8, 2.7, 3.6, 4.5].map(y => [cyl(3.14, 3.14, .07, 18), '#838e8d', [0, y, 0]]), [box(.9, 1.7, .2), '#6c7675', [0, 1, 3.08]]], { aoH: 3 }),
  windmill: () => { const L = []; for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) L.push([beam([x * 1.3, 0, z * 1.3], [x * .25, 9.6, z * .25], .1), '#9aa19d']); for (let i = 0; i < 4; i++) { const y = 1.5 + i * 2.2, r = 1.3 - y * .109; for (const [a, b] of [[[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]], [[1, -1], [1, 1]]]) { L.push([beam([a[0] * r, y, a[1] * r], [b[0] * r, y, b[1] * r], .06), '#8d9490']); L.push([beam([a[0] * r, y, a[1] * r], [b[0] * (r - .23), y + 2.1, b[1] * (r - .23)], .04), '#8d9490']); } }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; L.push([box(.34, 1.25, .04).rotateY(.5).translate(0, 1.05, 0).rotateZ(a), i % 7 ? '#c2c8c3' : '#b0523a', [0, 10, .75], [0, 0, 0], { f: -10 }]); }
    L.push([lathe([[1.62, 0], [1.68, .02]], 20).rotateX(Math.PI / 2), '#a8afab', [0, 10, .75], [0, 0, 0], { f: -10 }], [cyl(.16, .16, .5, 8).rotateX(Math.PI / 2), '#6c7371', [0, 10, .6]], [box(.06, .9, 1.5), '#b0523a', [0, 10, -1.5]], [box(.08, .08, 1.6), '#6c7371', [0, 10, -.4]], [cyl(1.1, 1.1, .7, 14), '#7f8987', [2.8, .35, .4]], [cyl(1, 1, .04, 14), '#2c444a', [2.8, .66, .4], [0, 0, 0], { g: 1 }]); return mk(L); },
  bale: () => mk([[cyl(1.1, 1.1, 1.5, 16), '#c19a47', [0, 1.05, 0], [0, 0, Math.PI / 2], { s: 0 }], [cyl(1.12, 1.12, .1, 16), '#94712f', [.4, 1.05, 0], [0, 0, Math.PI / 2]], [cyl(1.12, 1.12, .1, 16), '#94712f', [-.4, 1.05, 0], [0, 0, Math.PI / 2]], [cyl(.55, .55, 1.53, 10), '#a5802f', [0, 1.05, 0], [0, 0, Math.PI / 2]]]),
  fence: () => mk([...[-5, -2.5, 0, 2.5].map(z => [box(.12, 1.3, .12), '#77695a', [0, .62, z]]), ...[.45, .8, 1.15].map(y => [box(.035, .035, 10), '#a7aca8', [0, y, 0]])]),
  rail: () => mk([...[-5, -2.5, 0, 2.5].map(z => [box(.16, 1.35, .16), '#8f7f6b', [0, .62, z]]), ...[.5, 1.05].map(y => [box(.07, .15, 10), '#a08f78', [0, y, 0]])]),
  cow: () => { const b = '#2a2320', w = '#e8e2d6'; return mk([[cbox(.72, .78, 1.75, .14), w, [0, 1.12, 0]], [cbox(.75, .5, .7, .12), b, [0, 1.3, .35]], [cbox(.74, .55, .5, .12), b, [0, 1.15, -.6]], [cbox(.36, .42, .62, .08), b, [0, 1.42, 1.12], [.25, 0, 0]], [box(.3, .24, .2), '#c99a8c', [0, 1.27, 1.42], [.25, 0, 0]], [box(.18, .5, .08), w, [0, 1.46, 1.40], [.25, 0, 0]], [box(.62, .1, .1), b, [0, 1.6, .98]], ...[[.24, .62], [-.24, .62], [.24, -.66], [-.24, -.66]].map(([x, z]) => [box(.17, .85, .19), z > 0 ? w : b, [x, .42, z]]), [box(.06, .75, .06), b, [0, 1.1, -.92], [.15, 0, 0]], [cbox(.34, .2, .36, .05), '#d9a79a', [0, .72, -.42]]], { aoH: 1.2 }); },
  tractor: () => mk([[cbox(1, .8, 1.9, .08), '#3f7a35', [0, 1.35, .9], [0, 0, 0], { g: .4 }], [cbox(1.2, .5, 1.5, .06), '#3f7a35', [0, 1.1, -.6], [0, 0, 0], { g: .4 }], [taper(1.35, 1.35, 1.2, 1.1, 1.3), GLASS, [0, 1.4, -.65], [0, 0, 0], { g: .9 }], [cbox(1.5, .14, 1.4, .04), '#3f7a35', [0, 2.75, -.65]], [cyl(.06, .06, 1, 6), '#2a2f30', [.3, 2.2, 1.2]], ...[1, -1].flatMap(s => [[cyl(.95, .95, .5, 16), '#1b1d1e', [s * .95, .95, -.75], [0, 0, Math.PI / 2]], [cyl(.5, .5, .53, 10), '#e0b52a', [s * .95, .95, -.75], [0, 0, Math.PI / 2]], [cyl(.5, .5, .34, 14), '#1b1d1e', [s * .75, .5, 1.45], [0, 0, Math.PI / 2]], [cyl(.26, .26, .37, 10), '#e0b52a', [s * .75, .5, 1.45], [0, 0, Math.PI / 2]]])]),

  /* roadside */
  pole: () => mk([[cyl(.13, .19, 9.6, 7), WOOD, [0, 4.8, 0]], [box(2.7, .16, .14), WOOD, [0, 8.8, .1]], [box(1.9, .14, .12), WOOD, [0, 7.9, .1]], ...[-1.2, 1.2, .4].map(x => [cyl(.05, .07, .22, 5), '#c4d0cc', [x, 9, .1], [0, 0, 0], { g: .6 }]), [beam([.9, 8.75, .1], [.05, 8.2, .1], .06), WOOD], [beam([-.9, 8.75, .1], [-.05, 8.2, .1], .06), WOOD], [cyl(.27, .27, .85, 9), '#79837f', [.42, 7.2, 0], [0, 0, 0], { s: 1, g: .3 }]]),
  poleFar: () => mk([[cyl(.15, .19, 9.6, 4), WOOD, [0, 4.8, 0]], [box(2.7, .16, .14), WOOD, [0, 8.8, .1]], [box(.5, .85, .5), '#79837f', [.42, 7.2, 0]]]),
  mailbox: () => mk([[box(.1, 1.1, .1), WOOD, [0, .5, 0]], [cbox(.24, .26, .52, .06), '#9aa3a1', [0, 1.18, .08], [0, 0, 0], { g: .5 }], [box(.03, .2, .08), '#c23a22', [.14, 1.36, 0]]]),
  watertower: () => mk([...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => [beam([x * 3.1, 0, z * 3.1], [x * 2.1, 15, z * 2.1], .24, .24, 6), '#b7c0bd']), ...[5, 10].flatMap(y => { const r = 3.1 - y / 15; return [[beam([r, y, r], [-r, y, r], .1), '#a4adaa'], [beam([-r, y, r], [-r, y, -r], .1), '#a4adaa'], [beam([-r, y, -r], [r, y, -r], .1), '#a4adaa'], [beam([r, y, -r], [r, y, r], .1), '#a4adaa']]; }), [cyl(.4, .4, 15, 8), '#a4adaa', [0, 7.5, 0]],
    [lathe([[.4, 14], [2.6, 14.6], [3.9, 16], [4.1, 17.6], [4.1, 19.4], [3.4, 21], [1.8, 22], [.05, 22.5]], 22), '#ffffff', [0, 0, 0], [0, 0, 0], { s: 1, p: 1, g: .35 }], [cyl(4.16, 4.16, .9, 22), '#a83c28', [0, 18.4, 0], [0, 0, 0], { s: 1 }], [sph(.16, 6, 5), '#ff2a1a', [0, 22.8, 0], [0, 0, 0], { e: 5 }]], { aoH: 6 }),
  church: () => mk([[box(7, 5, 13), WHITE, [0, 2.5, 0]], [gable(8, 3.6, 14), '#5a5450', [0, 4.9, 0]], [gable(7, 3.15, 13.04), WHITE, [0, 4.92, 0]], [box(3, 9, 3), WHITE, [0, 4.5, 6.6]], [box(3.3, .3, 3.3), '#d8d2c4', [0, 9, 6.6]], [box(2, 2, 2), WHITE, [0, 10, 6.6]], [box(1.2, 1.3, 2.1), '#3a3430', [0, 10, 6.6]], [taper(2.6, 2.6, .05, .05, 5.4), '#5a5450', [0, 11, 6.6]], [box(.1, 1.1, .1), '#d9b54a', [0, 16.8, 6.6]], [box(.6, .1, .1), '#d9b54a', [0, 17, 6.6]], [box(1.5, 2.6, .14), '#6a3a26', [0, 1.4, 8.12]], ...[-4, -.8, 2.4].flatMap(z => [3.52, -3.52].map(x => [box(.12, 2.4, .9), WIN, [x, 2.9, z], [0, 0, 0], { e: 1, g: .5 }]))], { aoH: 4 }),
  diner: () => mk([[cbox(12, 3.6, 6.4, .3), '#c9d0cd', [0, 1.95, 0], [0, 0, 0], { g: .6 }], [box(12.1, .4, 6.5), '#b3372a', [0, 1.1, 0]], [box(11, 1.3, .1), WIN, [0, 2.2, 3.22], [0, 0, 0], { e: 1, g: .8 }], ...[-3.6, -1.2, 1.2, 3.6].map(x => [box(.14, 1.4, .16), '#aab2af', [x, 2.2, 3.23]]), [box(1.2, 2.2, .14), '#7d2a20', [0, 1.4, 3.24]], [box(12.6, .3, 7), '#7f8886', [0, 3.9, 0]], [box(.3, 7, .3), '#7f8886', [7.4, 3.5, 3]], [cbox(3.4, 1.9, .5, .15), '#b3372a', [7.4, 7.2, 3], [0, 0, 0], { g: .4 }], [box(2.9, .26, .56), '#ffe9b0', [7.4, 7.6, 3], [0, 0, 0], { e: 6 }], [box(2.1, .26, .56), '#ffb43a', [7.4, 6.9, 3], [0, 0, 0], { e: 6 }]], { aoH: 3 }),
  gas: () => mk([[box(8, 3.4, 5.4), '#ddd8ca', [0, 1.7, -7]], [box(8.4, .5, 5.8), '#3d6f86', [0, 3.5, -7]], [box(5, 1.8, .1), WIN, [-1, 1.7, -4.28], [0, 0, 0], { e: 1, g: .8 }], [box(1.1, 2.2, .12), GLASS, [2.7, 1.2, -4.28], [0, 0, 0], { g: .8 }], [cbox(10, .7, 6.4, .12), '#e8e4d8', [0, 5, 0]], [box(10.1, .3, 6.5), '#3d6f86', [0, 5.05, 0]], [box(8.6, .06, 5), '#fff3d0', [0, 4.63, 0], [0, 0, 0], { e: 6, m: .5 }], ...[-3, 3].flatMap(x => [[box(.4, 4.7, .4), '#c9c4b6', [x, 2.35, 0]], [cbox(.8, 1.5, .6, .08), '#b3372a', [x, .95, 1.1]], [box(.6, .4, .64), '#e9efe9', [x, 1.4, 1.1], [0, 0, 0], { e: 1 }], [box(1.4, .2, 3.4), '#8f8a80', [x, .1, 0]]])], { aoH: 3 }),
  shop: () => mk([[box(8, 5.2, 9), '#ffffff', [0, 2.6, 0], [0, 0, 0], { p: 1 }], [box(8.2, 1.3, .3), '#ffffff', [0, 5.7, 4.5], [0, 0, 0], { p: 1, m: .8 }], [box(8.4, .2, .5), '#5a5450', [0, 6.4, 4.5]], [box(7.4, .12, 1.7), '#8c3b2e', [0, 3.2, 5.3], [.2, 0, 0]], [box(2.7, 1.7, .1), WIN, [-2.1, 1.6, 4.52], [0, 0, 0], { e: 1, g: .8 }], [box(2.7, 1.7, .1), GLASS, [2.1, 1.6, 4.52], [0, 0, 0], { g: .9 }], [box(1, 2.2, .1), '#4b3326', [0, 1.2, 4.52]], ...win(1.1, 1.2, [-2, 4.4, 4.52]), ...win(1.1, 1.2, [2, 4.4, 4.52], 0, 1)], { aoH: 3 }),
  siren: () => mk([[cyl(.12, .17, 9, 7), '#8d9694', [0, 4.5, 0]], [cbox(.5, .5, .5, .08), '#c8a424', [0, 9.1, 0]], [cyl(.55, .2, .9, 10).rotateX(Math.PI / 2), '#d8b22c', [0, 9.5, .5]], [cyl(.2, .55, .9, 10).rotateX(Math.PI / 2), '#d8b22c', [0, 9.5, -.5]], [sph(.1, 6, 5), '#ff2a1a', [0, 9.95, 0], [0, 0, 0], { e: 5 }]]),
  turbine: () => { const h = 62, L = [[cyl(1, 1.9, h, 14), '#e2e5e2', [0, h / 2, 0], [0, 0, 0], { s: 1, g: .15 }], [cbox(2.6, 2.7, 7, .5), '#dfe3e0', [0, h + .8, -1]], [sph(1.5, 10, 8), '#d4d9d6', [0, h + .8, 3], [0, 0, 0], { s: 1, f: -(h + .8) }], [sph(.3, 6, 5), '#ff2a1a', [0, h + 2.5, -3], [0, 0, 0], { e: 5 }]]; for (let i = 0; i < 3; i++) { const g = taper(1.9, .5, .5, .12, 30, 0); g.translate(.5, 1, 0).rotateZ(i * TAU / 3); L.push([g, '#e9ebe8', [0, h + .8, 3.2], [0, 0, 0], { f: -(h + .8) }]); } return mk(L, { aoH: 20 }); },
  elevator: () => mk([...[-6.4, 0, 6.4].flatMap(x => [3.3, -3.3].map(z => [cyl(3.3, 3.3, 26, 14), '#c9c3b4', [x, 13, z], [0, 0, 0], { s: 1 }])), [box(18, 5, 6), '#beb8a8', [0, 28.4, 0]], [box(5, 7, 6.4), '#cbc5b6', [-6, 31, 0]], [box(3, 1.4, .2), GLASS, [-6, 32.6, 3.22], [0, 0, 0], { g: .8 }], [box(6, 5, 9), '#8d9694', [13, 2.5, 0]], [box(3.6, 3.8, .2), '#4e5654', [13, 2, 4.52]], [beam([13, 5, 0], [7, 27, 0], .7), '#8d9694'], [sph(.35, 6, 5), '#ff2a1a', [-6, 35, 0], [0, 0, 0], { e: 5 }]], { aoH: 10 }),
  rubble: () => { const r = rngOf(77), L = [[cyl(4.2, 5.2, .5, 9), '#5f5348', [0, .1, 0]]]; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 5; L.push([box(.25 + r() * .5, .08 + r() * .1, 1.2 + r() * 2.6), pick2(r, ['#8a7a66', '#a3978a', '#6b5a48', '#7c4335', '#c9c2b2']), [cos(a) * d, .35 + r() * .9 * (1 - d / 6), sin(a) * d], [(r() - .5) * .9, r() * 3, (r() - .5) * .9]]); } for (let i = 0; i < 3; i++) L.push([box(.16, 2.4 + r() * 1.6, .16), '#8a7a66', [(r() - .5) * 5, 1, (r() - .5) * 5], [(r() - .5) * .5, 0, (r() - .5) * .5]]); return mk(L); }
};
const pick2 = (r, a) => a[r() * a.length | 0];
