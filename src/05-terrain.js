/* ==================== 05 terrain: ground, fields, roads, grass, water, damage maps ==================== */
const CELL = 200, FN = 64;                                            // field size in metres, size of the repeating field map
let fieldType = new Uint8Array(FN * FN);
const cellAt = (cx, cz) => fieldType[(((cz % FN) + FN) % FN) * FN + (((cx % FN) + FN) % FN)];

/* choose the crop of every field for a region */
function plantFields(region, seed) {
  const d = U.tF.value.image.data, W = region.fields, sum = W.reduce((a, f) => a + f.w, 0);
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
    let q = hash2(i, j, seed) * sum, t = 0; while (t < W.length - 1 && (q -= W[t].w) > 0) t++;
    if (region.sand && i >= FN / 2) t = region.sand;                    // cells west of the shore road are beach
    const k = j * FN + i; fieldType[k] = t;
    d[k * 4] = t; d[k * 4 + 1] = hash2(i, j, seed + 5) < .5 ? 0 : 255; d[k * 4 + 2] = hash2(i, j, seed + 9) * 255; d[k * 4 + 3] = 255;
  }
  U.tF.value.needsUpdate = true;
  W.forEach((f, i) => {
    const a = lin(f.a), b = lin(f.b), t = lin(f.tip || f.a), r = lin(f.root || f.b), h = lin(f.head || f.tip || f.a);
    U.uF0.value[i].set(a.r, a.g, a.b, f.row || 2.1); U.uF1.value[i].set(b.r, b.g, b.b, f.con ?? .5);
    U.uG0.value[i].set(t.r, t.g, t.b, f.h || 0); U.uG1.value[i].set(r.r, r.g, r.b, f.cover ?? 1); U.uG2.value[i].set(h.r, h.g, h.b, f.hs || 0);
  });
}

const GROUND_N = 144;
const GROUND_STEP = 110 / (GROUND_N / 2);
let ground, water;
function makeGround() {
  const n = GROUND_N, f = i => { const q = (i / n) * 2 - 1; return Math.sign(q) * (110 * abs(q) + 1450 * abs(q) ** 4); };
  const P = [], I = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(f(i), 0, f(j));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setIndex(I);
  ground = new T3.Mesh(g, mat(
    `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y=hgt(p.xz);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    `varying vec3 w;uniform vec4 uF0[8],uF1[8],uG0[8],uG1[8];
float ln(float v,float r,float f){return 1.-smoothstep(r-f,r+f,abs(v));}
float sd(float v,float m){return mod(v+m*.5,m)-m*.5;}
void main(){vec2 p=w.xz,q=warp(p);vec3 vv=w-uEye;float D=length(vv);vv/=D;
 vec4 n1=texture2D(tN,p*.0031),n2=texture2D(tN,p*.027),n3=texture2D(tN,p*.31);
 float near=exp(-D/46.),mid=exp(-D/210.);
 vec2 cell=floor(q/200.);vec4 fd=texture2D(tF,(cell+.5)/64.);int t=int(fd.r*255.+.5);
 vec4 A=uF0[t],B=uF1[t],G=uG0[t];float dir=fd.g<.5?q.x:q.y;
 float rowf=.5+.5*sin(dir*A.w);
 vec3 c=mix(A.rgb,B.rgb,clamp(B.a*(rowf*.75*near+.25*n2.r*mid+.22*(1.-near)*(1.-mid)),0.,1.));
 c*=mix(.86,1.12,smoothstep(-.6,.6,sin(dir*.36))*mid+.5*(1.-mid));
 c*=.72+.56*n1.r+(fd.b-.5)*.22;c*=.76+.48*mix(.5,n2.g,mid);
 /* what lies on the ground: straw and turf, or bare soil between the rows */
 mat2 tw=mat2(.8,.6,-.6,.8);
#ifdef CHEAP
 vec4 g1=mtl(p/2.3,10.),g2=g1,s1=mtl(p/2.9,9.),s2=s1;
#else
 vec4 g1=mtl(p/2.3,10.),g2=mtl(tw*p/6.7,10.),s1=mtl(p/2.9,9.),s2=mtl(tw*p/7.7,9.);
#endif
 float bare=1.-smoothstep(.10,.75,rowf*(1.-B.a*.3)+(n2.g-.5)*.6-.35*step(uG1[t].a,.1));
 vec4 gm=mix(mix(g1,g2,.42),mix(s1,s2,.42),bare*mid);c*=.16+gm.b*1.75;
 c=mix(c,B.rgb*.72,near*.5*step(.05,G.a)*uG1[t].a);
 /* weedy strip between two fields */
 float eb=min(md(q.x,200.),md(q.y,200.));vec3 weed=mix(uG0[7].rgb,uF1[7].rgb,.25+.5*n2.r);
 c=mix(c,weed*(.7+.6*n3.r*near+.3*(1.-near)),1.-smoothstep(2.6,4.4,eb+(n2.g-.5)*2.));
 float rough=1.,shp=0.;vec2 r=roads(q);float wob=(n2.r-.5)*2.2;
 /* dirt road */
 float dd=r.y;
#ifdef CHEAP
 vec4 d1=s1;
#else
 vec4 d1=mix(mtl(p/2.1,9.),mtl(tw*p/2.4,11.),.35+.3*n2.r);
#endif
 vec3 dirt=uDirt*(.72+.56*n2.g)*(.30+d1.b*1.45);
 dirt*=1.-.28*(1.-smoothstep(.15,.55,abs(dd-1.15)))*mid;dirt=mix(dirt,weed*.9,(1.-smoothstep(.1,.45,dd))*.55*mid*step(.45,n2.b));
 c=mix(c,dirt,1.-smoothstep(3.1,3.9,dd+wob*.5));
 /* paved road */
 float gx=sd(q.x,400.),gz=sd(q.y,400.),cz=uHl.z;if(cz>.5){if(q.x<-12.)gz=99.;if(q.x<-150.)gx=99.;}
 float m=min(abs(gx),abs(gz)),along=abs(gx)<abs(gz)?q.y:q.x;
 vec3 verge=mix(weed*.95,uDirt*.8,.25+.25*n2.b);c=mix(c,verge*(.8+.4*n3.g),1.-smoothstep(9.,17.,m+wob));
 
#ifdef CHEAP
 vec4 v1=s1;
#else
 vec4 v1=mtl(p/1.7,11.);
#endif
 vec3 grav=mix(uDirt,vec3(.17,.165,.15),.55)*(.25+v1.b*1.7);c=mix(c,grav,1.-smoothstep(6.1,6.9,m+wob*.22));
 float rd=1.-smoothstep(4.85,5.05,m);
 vec4 n4=texture2D(tN,p*1.7),a1=mtl(p/1.3,8.),a2=a1;
#ifndef CHEAP
 a2=mtl(tw*p/4.1,8.);
#endif
 vec3 as=vec3(.052,.054,.057)*(.72+.56*n2.r)*(.25+1.5*mix(a1.b,a2.b,.35));as*=mix(1.,.80,smoothstep(.55,.62,n1.b+.25*n2.g));
 as*=1.-.22*exp(-sq((abs(m-2.45)-.85)/.35))*mid;                     /* wheel tracks */
 as=mix(as,as*.45,(1.-smoothstep(.0,.018,abs(n2.r-.5)))*near*.8);   /* cracks */
 float fw=fwidth(m)+.012,cross_=step(abs(gx),7.5)*step(abs(gz),7.5),wear=smoothstep(.24,.5,n2.r+.14)*(.8+.4*n4.a*exp(-D/14.));
 float yel=(ln(m-.14,.055,fw)+0.*along)*(1.-cross_);
 float dash=ln(m,.075,fw)*step(.5,fract(along/12.));float solid=step(.62,h2(vec2(floor(along/200.),3.)));
 yel=mix(dash,yel,solid)*(1.-cross_);
 float edge=ln(m-4.45,.075,fw)*(1.-cross_);
 float stopL=max(ln(abs(gz)-9.,.22,fw)*step(gx*sign(gz)*-1.,-.3)*step(abs(gx),4.4),ln(abs(gx)-9.,.22,fw)*step(gz*sign(gx),-.3)*step(abs(gz),4.4));
 as=mix(as,vec3(.72,.47,.07),clamp(yel,0.,1.)*wear*.9);as=mix(as,vec3(.62),clamp(edge+stopL,0.,1.)*wear*.75);
 c=mix(c,as,rd);
 /* scar left by the tornado */
 float sc=smoothstep(.22,.62,texture2D(tS,p/2048.).r+(n2.g-.5)*.35+(n1.g-.5)*.2);
 c=mix(c,uDirt*.42*(.55+.9*n2.b),sc*(1.-rd*.62));
 /* tyre marks in the crop */
 float tr=texture2D(tM,p/96.).r*(1.-smoothstep(38.,46.,max(abs(vv.x*D),abs(vv.z*D))));c*=1.-.42*tr*(1.-rd);
 /* normal: hills, plus a little grain */
 vec3 N=normalize(cross(dFdy(w),dFdx(w)));if(N.y<0.)N=-N;
#ifndef CHEAP
 {float dk=1.-smoothstep(3.1,3.9,dd+wob*.5),gk=1.-smoothstep(6.1,6.9,m+wob*.22);vec4 tm=mix(mix(mix(gm,d1,dk),v1,gk),a1,rd);vec2 tn=(tm.rg-.5)*vec2(1.7,-1.7)*mix(1.,.55,rd)*(1.-.75*uWet*rd);N=normalize(N+vec3(tn.x,0.,tn.y)*(.25+.75*mid)+vec3((n3.r-.5),0.,(n3.g-.5))*.25*near*(1.-rd));}
#endif
 float wet=uWet*(rd+(1.-rd)*.25);c*=1.-.35*wet;
 float sh=shadow(w);vec3 l=light(N,w,sh);vec3 o=c*l;
 /* wet asphalt mirrors the sky */
 float pud=smoothstep(.50,.62,n1.g+n2.r*.35-.12)*uWet;
 vec3 rf=reflect(vv,mirr(w,D));rf.y=max(abs(rf.y),.09);float fr=pow(1.-max(-vv.y,0.),4.);
 vec3 sk=min(envs(rf,1.+2.*(1.-pud)),vec3(5.))+uSunC*pow(max(dot(rf,uSunD),0.),90.)*1.4*sh;
 float mk=clamp(rd*(fr*(.05+.62*uWet)+pud*(.10+.7*fr)),0.,.9);o=mix(o,sk,mk);
 float td=distance(p,uTor.xz);o=mix(o,uDust*l*.8,(1.-smoothstep(uTs.x*.7,uTs.x*3.4,td))*.7*uTs.z);
 gl_FragColor=vec4(grade(fogit(o,w,uFog)),1.-mk*exp(-D*D/(uFog*uFog*.3)));}`, { extensions: { derivatives: true } }));
  ground.frustumCulled = false; ground.renderOrder = 40; scene.add(ground);

  /* sea, only shown on the coast */
  const wg = new T3.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2).scale(3600, 1, 3600);
  water = new T3.Mesh(wg, mat(
    `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    `varying vec3 w;void main(){vec3 v=w-uEye;float D=length(v);v/=D;vec2 p=w.xz;if(warp(p).x>-15.)discard;
 vec2 a=texture2D(tN,p*.011+uT*vec2(.010,.006)).rg-.5,b=texture2D(tN,p*.043-uT*vec2(.012,.02)).rg-.5,c=texture2D(tN,p*.17+uT*vec2(.05,.03)).rg-.5;
 float n=exp(-D/260.),td=distance(p,uTor.xz);
 vec2 g=a*.35+b*.30*(.3+.7*n)+c*.28*exp(-D/60.);vec3 N=normalize(vec3(g.x,1.,g.y));
 vec3 rf=reflect(v,N);rf.y=abs(rf.y);float fr=.03+.97*pow(1.-max(dot(-v,N),0.),5.);
 vec3 deep=vec3(.012,.036,.040)+uAmbU*.05;float dep=clamp((-.62-hgt(p))/3.,0.,1.);
 vec3 base=mix(uDirt*.35+vec3(.01,.05,.05),deep,dep)*(uAmbU*1.5+uSunC*.25);
 vec3 sk=min(envs(rf,1.5),vec3(5.));
 vec3 o=mix(base,sk,fr)+uSunC*pow(max(dot(rf,uSunD),0.),120.)*1.6;
 float fo=smoothstep(.62,.8,texture2D(tN,p*.021+a*.2).b+a.x*.4)*.35*n;                  /* white caps */
 float ed=1.-smoothstep(.0,.22,dep+.05*sin(uT*.9+p.y*.05)+b.x*.18);fo=max(fo,ed*(.5+.5*texture2D(tN,p*.13).b));
 fo=max(fo,(1.-smoothstep(uTs.x*1.2,uTs.x*4.2,td+b.x*30.))*uTs.z*.8);
 o=mix(o,vec3(.62,.68,.68)*(uAmbU*1.5+uSunC*.4),clamp(fo,0.,1.));
 gl_FragColor=vec4(grade(fogit(o,w,uFog*1.25)),1.);}`));
  water.frustumCulled = false; water.renderOrder = 41; water.position.y = -.62; water.visible = false; scene.add(water);
}

/* ---------- grass and crops: tufts that wrap around the camera, all on the GPU ---------- */
let grass = [];
/* two crossed pictures of a tuft: fifty blades for four triangles. Used from a few metres on */
function cardGeo() {
  const P = [], K = [], C = [], I = [];
  for (const a of [.4, 1.97]) { const o = P.length / 3, x = cos(a) * .62, z = sin(a) * .62; P.push(-x, 0, -z, x, 0, z, -x, 1.12, -z, x, 1.12, z); K.push(0, 3, 0, 3, 1, 3, 1, 3); C.push(0, 0, 1, 0, 0, 1, 1, 1); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const o = P.length / 3; for (let i = 0; i < 6; i++) { P.push(.12, 1, .1); K.push(1, i ? 1 : 2); C.push(i ? cos(i * TAU / 5) : 0, i ? sin(i * TAU / 5) : 0); } for (let i = 0; i < 5; i++) I.push(o, o + 1 + i, o + 1 + (i + 1) % 5);
  return { P, K, C, I };
}
function tuftGeo(blades, heads, seed) {
  /* k: height along the blade, part (0 blade, 1 flower edge, 2 flower centre); co: corner of the camera-facing head */
  const r = rngOf(seed), P = [], K = [], C = [], I = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * TAU, d = Math.sqrt(r()) * .30, x = cos(a) * d, z = sin(a) * d, f = r() * Math.PI, w = .0085 + r() * .0065, h = .55 + r() * .55, lx = (r() - .5) * .42, lz = (r() - .5) * .42, dx = cos(f) * w, dz = sin(f) * w;
    let o = P.length / 3;
    P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx * .4 - dx * .8, h * .55, z + lz * .4 - dz * .8, x + lx * .4 + dx * .8, h * .55, z + lz * .4 + dz * .8, x + lx, h, z + lz);
    for (const y of [0, 0, .55, .55, 1]) { K.push(y, 0); C.push(0, 0); }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
    if (b < heads) {                                                  // an ear or a flower on the first blades
      o = P.length / 3; for (let i = 0; i < 6; i++) { P.push(x + lx, h, z + lz); K.push(1, i ? 1 : 2); C.push(i ? cos(i * TAU / 5) : 0, i ? sin(i * TAU / 5) : 0); }
      for (let i = 0; i < 5; i++) I.push(o, o + 1 + i, o + 1 + (i + 1) % 5);
    }
  }
  return { P, K, C, I };
}
function makeGrass(q) {
  for (const g of grass) { scene.remove(g); g.geometry.dispose(); g.material.dispose(); allMats.splice(allMats.indexOf(g.material), 1); }
  grass = []; if (!q.grass) return;
  for (const [size, count, blades, heads, scale] of [[q.near, q.grass * .55 | 0, 8, 2, 1], [q.far, q.grass * .45 | 0, 0, 1, 1.5]]) {
    const { P, K, C, I } = blades ? tuftGeo(blades, heads, 7 + blades) : cardGeo(), g = new T3.InstancedBufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T3.Float32BufferAttribute(K, 2)); g.setAttribute('co', new T3.Float32BufferAttribute(C, 2)); g.setIndex(I);
    const n = count, s = new Float32Array(n * 4), side = Math.ceil(Math.sqrt(n)), r = rngOf(size | 0);
    for (let i = 0; i < n; i++) { s[i * 4] = ((i % side) + r()) / side; s[i * 4 + 1] = ((i / side | 0) + r()) / side; s[i * 4 + 2] = r(); s[i * 4 + 3] = r(); }
    g.setAttribute('sd', new T3.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new T3.Mesh(g, mat(
      `attribute vec2 k,co;attribute vec4 sd;uniform float uS,uK;uniform vec2 uFw;uniform vec3 uFt;uniform vec4 uG0[8],uG1[8],uG2[8];varying vec3 c,w,g;
void main(){g=vec3(0.);vec2 o=uEye.xz+uFw*uS*.36;vec2 b=o+uS*(fract(sd.xy-o/uS)-.5);float D=distance(b,o)/(uS*.5);
 vec4 cp=projectionMatrix*viewMatrix*vec4(b.x,uEye.y-2.,b.y,1.);if(abs(cp.x)>cp.w*1.15+3.||cp.w<-2.){gl_Position=vec4(0.,0.,9.,1.);c=vec3(0.);w=vec3(0.);return;}
 vec2 q=warp(b);vec4 fd=texture2D(tF,(floor(q/200.)+.5)/64.);int t=int(fd.r*255.+.5);vec2 r=roads(q);
 if(min(md(q.x,200.),md(q.y,200.))<3.4||r.x<15.)t=7;
 vec4 G=uG0[t],T=uG1[t],H=uG2[t];
 /* keep the roads clear, thin out with distance, flatten where the tornado went */
 float hh=G.a*(.7+.6*sd.z)*smoothstep(6.6,8.,r.x)*smoothstep(3.6,4.4,r.y)*(1.-smoothstep(.78,1.,D))*step(sd.w,T.a);
 if(k.y>2.5){hh*=smoothstep(3.,9.,length(b-uEye.xz));g=vec3(co.x*(sd.z<.5?1.:-1.),co.y*.96+.005,H.a>.01&&H.a<.09?16.:14.);}
 if(uHl.z>.5)hh*=smoothstep(-42.,-30.,q.x);
 hh*=1.-smoothstep(.2,.5,texture2D(tS,b/2048.).r);
 /* on foot: nothing tall between the camera and the walker */
 vec2 ab=uFt.xy-uEye.xz,ap=b-uEye.xz;float cl=mix(1.,.16+.84*smoothstep(.7,2.7,length(ap-ab*clamp(dot(ap,ab)/max(dot(ab,ab),.01),0.,1.))),uFt.z);hh*=cl;
 if(hh<.03){gl_Position=vec4(0.,0.,9.,1.);c=vec3(0.);w=vec3(0.);return;}
 vec2 pe=abs(b-uEye.xz);float tr=texture2D(tM,b/96.).r*(1.-smoothstep(38.,46.,max(pe.x,pe.y)));
 vec3 p=position;p.xz=rot(sd.z*6.28)*p.xz*uK*(.75+.5*sd.w)*(k.y>2.5?.55+.45*min(hh,1.2):1.);p.y*=hh;vec3 g0=vec3(b.x,hgt(b),b.y);
 /* gusts roll across the field, and air is drawn into the tornado */
 vec2 tt=uTor.xz-b;float td=length(tt)+.1;tt/=td;float pull=uTs.y*uTs.z*clamp(uTs.x*5./td,0.,1.6);
 float gu=texture2D(tN,b*.006-uWind.xy*uT*.055).r,fl=sin(uT*(5.+3.*sd.w)+sd.z*40.+b.x*.6)*.10;
 vec2 dp=(uWind.xy*uWind.z*(gu*1.25-.15+fl)+(tt*.8+vec2(-tt.y,tt.x)*.7)*pull*(.8+fl*2.))*k.x*k.x*hh*.95;
 p.xz+=dp;p.y=max((p.y-length(dp)*.42)*(1.-tr*.86),.02);vec3 P=g0+p;
 if(k.y>.5&&k.y<2.5)P+=(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*co.x*(H.a<.09?.30:1.)+vec3(0.,1.,0.)*co.y*(H.a<.09?1.7:.95))*H.a*(.7+.6*sd.z)*cl*(uK>1.2&&H.a<.09?0.:1.);
 w=P;float sh=shadow(g0+vec3(0.,.3,0.));
 vec3 tip=mix(G.rgb,mix(G.rgb*vec3(1.25,1.05,.70),vec3(dot(G.rgb,vec3(.4)))*vec3(1.25,1.1,.75),.45),sd.w*sd.w)*(.72+.42*fd.b)*(.78+.5*texture2D(tN,b*.021).g);
 c=k.y>2.5?mix(mix(T.rgb,tip,.3),tip,k.x):k.y>1.5?H.rgb*.28:k.y>.5?H.rgb:mix(T.rgb*.42,tip,k.x*(.35+.65*k.x));
 vec3 li=light(normalize(vec3(uSunD.x*.6,1.,uSunD.z*.6)),P,sh*(.45+.55*k.x));
 float back=pow(max(dot(normalize(P-uEye),uSunD),0.),4.);c=c*li*(.72+.45*gu)+c*uSunC*back*.30*k.x*sh;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      `varying vec3 c,w,g;void main(){vec3 o=c;if(g.z>.5){vec4 m=mtl(g.xy,g.z);if(m.a<.34)discard;o*=m.b*1.9;}gl_FragColor=vec4(grade(fogit(o,w,uFog)),1.);}`,
      { side: T3.DoubleSide }, { uS: { value: size }, uK: { value: scale }, uFw: U.uFw = U.uFw || { value: new T3.Vector2(0, 1) }, uFt: U.uFt = U.uFt || { value: new V3() } }));
    m.frustumCulled = false; m.renderOrder = 30; scene.add(m); grass.push(m);
  }
}

/* ---------- damage maps: the path of the tornado and tracks through the crop ---------- */
const scar = { n: 256, size: 2048, dirty: false }, tramp = { n: 256, size: 96, dirty: false };
function stampMap(M, tex, x, z, r, val) {
  const d = tex.image.data, n = M.n, k = n / M.size, cx = x * k, cz = z * k, rr = Math.max(r * k, .75), a = Math.ceil(rr);
  for (let j = -a; j <= a; j++) for (let i = -a; i <= a; i++) {
    const px = Math.floor(cx) + i, pz = Math.floor(cz) + j, q = hyp(px + .5 - cx, pz + .5 - cz) / rr; if (q > 1) continue;
    const o = (((pz % n) + n) % n) * n + (((px % n) + n) % n), v = 255 * val * (1 - q * q * .55); if (v > d[o]) { d[o] = v; M.dirty = true; }
  }
}
/* forget what lies on the far side of the wrap, so old marks do not reappear */
function sweepMap(M, tex, x, z) {
  const d = tex.image.data, n = M.n, k = n / M.size, cx = Math.floor(x * k), cz = Math.floor(z * k), h = n >> 1, b = Math.max(3, n * .03 | 0);
  for (let e = -b; e <= b; e++) {
    const col = (((cx + h + e) % n) + n) % n, row = (((cz + h + e) % n) + n) % n;
    for (let i = 0; i < n; i++) { if (d[i * n + col]) { d[i * n + col] = 0; M.dirty = true; } if (d[row * n + i]) { d[row * n + i] = 0; M.dirty = true; } }
  }
}
function clearMaps() { for (const [M, t] of [[scar, U.tS.value], [tramp, U.tM.value]]) { t.image.data.fill(0); t.needsUpdate = true; M.dirty = false; } }
