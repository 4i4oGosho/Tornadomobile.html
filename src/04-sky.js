/* ==================== 04 sky: storm clouds, wall cloud, rain, hail, lightning ==================== */
let ren, scene, cam;                                                  // created in start()

const CLOUD = `
/* smooth lookup: hides the texel grid when the noise is stretched over kilometres */
vec4 ts(vec2 p){p=p*256.+.5;vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(tN,(i+f-.5)/256.);}
/* cloud base: x = thickness, y = light from the low sun on its bulges */
vec2 cloud(vec2 p,out float r){
 vec2 q=p-uTor.xz;r=length(q);float a=uTs.y*2.6*exp(-r/460.)+uT*.012;mat2 m=rot(a);q=m*q;vec2 l=m*uSunH;
 float n0=ts(q*.00012+.37).r,n1=ts(q*.00031+n0*.10).r;vec2 z=q*.00070+vec2(n1,n0)*.34;float n2=ts(z).b,n4=ts(z+l*.046).b,n5=ts(z*2.7+n2*.12).r,n3=texture2D(tN,q*.0037+n1).g;
 float rings=sin(r*.043+n1*15.+n2*2.5)*smoothstep(120.,230.,r)*(1.-smoothstep(430.,900.,r))*uTs.y;
 return vec2(n1*.50+n0*.16+n2*.32+(n5-.5)*.20+n3*.10+rings*.045,(n2-n4)*1.9+(n5-.5)*.42+(n1-n0)*.35+rings*.10+(n3-.5)*.10);}
vec3 cloudCol(vec2 k,float r,float s,float up,vec2 p){
 vec3 c=mix(uCloA,uCloB,sq(smoothstep(.30,.92,k.x)));
 c*=mix(1.,.38,exp(-r*r/(380.*380.))*uTs.y);
 float w=smoothstep(-.7,1.,s);c+=uSunC*smoothstep(0.,1.25,k.y)*(.10+.90*w*w)*(1.-up*.8)*(1.-.8*exp(-r*r/(460.*460.))*uTs.y)*.30;
 float f=uFl*exp(-distance(p,uFlP)/520.);return c+vec3(.55,.68,1.)*(f*(.20+k.x*1.6)*1.3+uFl*.035);}
`;

const SKYCOL = `/*ENV*/
vec3 skyCol(vec3 v){vec2 vh=normalize(v.xz+vec2(1e-4,0.));float s=dot(vh,uSunH),up=max(v.y,0.);
 vec3 hz=horizon(v);
 float t=(${CLOUD_H}.-uEye.y)/(up+.028*exp(-up*up*55.));vec2 p=uEye.xz+v.xz*t;float r;vec2 k=cloud(p,r);
 vec3 c=cloudCol(k,r,s,up,p);
 c=mix(hz,c,exp(-t*t/(5200.*5200.)));
 /* the bright gap under the storm, on the side of the sun */
 float g=.030+.135*pow(s*.5+.5,3.),e=smoothstep(g-.03,g+.045,v.y+(k.x-.62)*.12);
 vec3 clear=mix(hz,uZen,smoothstep(0.,mix(.26,.42,uFair),v.y));
 /* fair weather: only the thick parts stay, as separate white clouds, and stars at night */
 if(uFair>0.){e*=mix(1.,smoothstep(.55,.66,k.x+.03*(texture2D(tN,p*.009).r-.5)),uFair);c=mix(c,mix(uCloB,uCloA,smoothstep(.62,.86,k.x)*.75)+uSunC*.10*sq(max(s*.5+.5,0.)),uFair*.85);
  if(uNight>.4){vec3 a=abs(v);vec2 q=(a.y>.55?v.xz/a.y:vec2(atan(v.x,v.z)*1.27,v.y*1.4))*58.,i=floor(q),j=q-i-.5;vec4 h=texture2D(tN,(i+.5)*.0137);float w=fract(h.r*91.7+h.g*37.3);clear+=vec3(.8,.9,1.1)*step(.80,w)*smoothstep(.13,.0,length(j-(h.ba-.5)*.6))*(w-.72)*2.2*smoothstep(.02,.22,v.y)*(uNight-.4)*uFair*(.8+.2*sin(uT*(2.+w*5.)+w*60.));}}
 float sd=max(dot(v,uSunD),0.);
 clear+=uSunC*(pow(sd,900.)*5.+pow(sd,60.)*.28);
 c+=uSunC*.55*e*(1.-e)*4.*pow(max(s,0.),3.)*smoothstep(0.,.05,v.y);
 c=mix(clear,c,e);
 /* rain curtain */
 float q=coreT(uEye.xz,uEye.xz+vh*3000.);if(q>.002){
  float az=atan(v.x,v.z);float sk=texture2D(tN,vec2(az*2.387+v.y*.35,v.y*.22+uT*.05)).g*.6+texture2D(tN,vec2(az*5.73+v.y*.8,v.y*.3+uT*.09)).r*.6;
  float a=(1.-exp(-q*3.4*(.35+sk)))*(1.-smoothstep(.10,.75,v.y));
  c=mix(c,uCoreC*(.75+sk*.5)+uSunC*.03*smoothstep(0.,1.,s)+uFl*vec3(.10,.12,.15),a);}
 /* rainbow: 42 degrees around the point opposite the sun */
 if(uBow>0.){float a=degrees(acos(clamp(dot(v,-uSunD),-1.,1.))),x=(a-40.4)/2.3,x2=(53.4-a)/3.2;
  vec3 b=clamp(vec3(1.-abs(x-.82)*2.6,1.-abs(x-.5)*2.6,1.-abs(x-.14)*3.),0.,1.)+.33*clamp(vec3(1.-abs(x2-.82)*2.6,1.-abs(x2-.5)*2.6,1.-abs(x2-.14)*3.),0.,1.);
  c+=b*uBow*(.10+.25*(1.-exp(-q*3.)))*(1.-smoothstep(.45,.85,v.y))*smoothstep(-.02,.06,v.y);c+=vec3(.05,.05,.045)*uBow*(1.-smoothstep(39.,41.,a));}
#ifndef ENV
 /* far skyline */
 if(v.y<.09){float az=atan(v.x,v.z)*.15915;for(int i=0;i<2;i++){float fi=float(i),f=5.+fi*9.;
   float n=texture2D(tN,vec2(az*f,.13+fi*.31)).r+.35*(texture2D(tN,vec2(az*f*7.,.7)).g-.5);
   float hh=mix(.006+.013*n,.004+.052*smoothstep(.47,.56,n)*(.75+.25*n),uSkyline)*(1.-fi*.45);
   c=mix(c,mix(c,hz,.25)*mix(.74,.50,fi),1.-smoothstep(hh-.0015,hh+.0015,v.y));}}
#endif
 return c;}
`;
function makeSky() {
  const g = new T3.SphereGeometry(1, 40, 24);
  const m = new T3.Mesh(g, mat(
    `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*10.,1.);gl_Position=p.xyww;}`,
    CLOUD + SKYCOL + `varying vec3 d;void main(){vec3 c=skyCol(normalize(d));
 gl_FragColor=vec4(grade(c),1.);}`, { side: T3.BackSide, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = 50; scene.add(m);
}

/* the lowered, rotating wall cloud that the funnel hangs from */
function makeWallCloud() {
  const rings = 26, seg = 72, P = [], I = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const r = i / rings, a = j / seg * TAU; P.push(cos(a) * r, 0, sin(a) * r); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new T3.Mesh(g, mat(
    `uniform float uWall;varying vec3 w,nn;varying float lo;
float low(vec2 q){float r=length(q);vec2 z=rot(uT*.05)*q;float n=texture2D(tN,z*.00165).b,n2=texture2D(tN,z*.0042).r;
 return uWall*(exp(-sq(r/(125.+85.*n)))*(70.+uTs.x*.6)+(n*52.+n2*20.-14.)*exp(-sq(r/250.)));}
void main(){vec2 q=position.xz*400.;lo=low(q);float e=9.;nn=vec3(low(q+vec2(e,0.))-low(q-vec2(e,0.)),-2.*e,low(q+vec2(0.,e))-low(q-vec2(0.,e)));
 w=vec3(uTor.x+q.x,${CLOUD_H}.-lo,uTor.z+q.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    CLOUD + `uniform float uWall;varying vec3 w,nn;varying float lo;void main(){vec2 q=w.xz-uTor.xz;float r0=length(q),r;vec2 k=cloud(w.xz,r);
 vec2 z=rot(uT*.05)*q;float n=ts(z*.0046).b,n2=texture2D(tN,z*.013).g;
 vec3 N=normalize(normalize(nn)+vec3(n-.5,0.,n2-.5)*.7),v=w-uEye;float d=length(v);v/=d;float s=dot(normalize(v.xz+1e-4),uSunH);
 vec3 c=cloudCol(k,r,s,max(v.y,0.),w.xz);
 float side=max(dot(N,normalize(vec3(uSunD.x,-.12,uSunD.z))),0.),a0=smoothstep(4.,60.,lo);
 vec3 b=mix(uCloA*.8,uCloB,.06+.42*n*n)*(.75+.25*smoothstep(-1.,0.,N.y))+uSunC*side*side*(.10+.45*n)*.40+vec3(.5,.62,.95)*uFl*(.10+.5*n)*exp(-distance(w.xz,uFlP)/420.);
 c=mix(horizon(v),mix(c,b,a0),exp(-d*d/(2600.*2600.)));
 float e=(1.-smoothstep(.62,.98,r0/400.))*smoothstep(2.,26.,lo+(n-.5)*26.);
 gl_FragColor=vec4(grade(c),e);}`, { transparent: true, depthWrite: false, side: T3.DoubleSide }, { uWall: U.uWall = { value: 1 } }));
  m.frustumCulled = false; m.renderOrder = 60; scene.add(m);
  return m;
}

/* falling rain: camera-facing streaks that wrap around the camera */
let rainMesh, hailMesh;
function makeRain(n) {
  const base = new T3.InstancedBufferGeometry();
  base.setAttribute('position', new T3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); base.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = R();
  base.setAttribute('sd', new T3.InstancedBufferAttribute(s, 4)); base.instanceCount = n;
  const m = new T3.Mesh(base, mat(
    `attribute vec4 sd;uniform float uRain;varying float al;varying vec2 q;
void main(){vec3 s=vec3(46.,24.,46.);vec3 v=vec3(uWind.x*uWind.z*22.,-30.-sd.w*9.,uWind.y*uWind.z*22.);
 vec3 p=mod(sd.xyz*s+v*uT-uEye,s)-s*.5+uEye;vec3 tv=v*(.018+.012*sd.w);
 vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p-tv,1.);vec4 o=mix(a,b,position.y);
 vec2 d=normalize(b.xy/min(b.z,-.1)-a.xy/min(a.z,-.1)+1e-5);float w=max(.0085,-o.z*.00115);
 o.xy+=vec2(-d.y,d.x)*position.x*w;q=position.xy;
 al=step(sd.w,uRain)*(1.-smoothstep(12.,23.,-o.z))*smoothstep(.6,2.5,-o.z);if(al<=0.)o=vec4(0.,0.,9.,1.);gl_Position=projectionMatrix*o;}`,
    `uniform float uRain;varying float al;varying vec2 q;void main(){vec3 c=tone(uHzC*2.2+uAmbU*.9+uFl*.6);gl_FragColor=vec4(c,al*.34*(1.-abs(q.x))*(1.-q.y*.75));}`,
    { transparent: true, depthWrite: false, side: T3.DoubleSide }, { uRain: U.uRain = U.uRain || { value: .5 } }));
  m.frustumCulled = false; m.renderOrder = 90; scene.add(m); return m;
}
function makeHail(n) {
  const base = new T3.InstancedBufferGeometry(), ico = new T3.IcosahedronGeometry(1, 0);
  base.setAttribute('position', ico.attributes.position); base.setAttribute('normal', ico.attributes.normal);
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = R();
  base.setAttribute('sd', new T3.InstancedBufferAttribute(s, 4)); base.instanceCount = n;
  const m = new T3.Mesh(base, mat(
    `attribute vec4 sd;uniform float uHail;varying vec3 n;varying float l;
void main(){n=normal;vec2 s=vec2(34.);vec2 c=mod(sd.xy*s-uEye.xz,s)-s*.5+uEye.xz;float T=1.15+sd.z*.5,ph=fract(uT/T+sd.w),y;
 /* fall, then two small bounces */
 float f=ph/.62;if(f<1.)y=22.*(1.-f);else{float b=(ph-.62)/.38;y=b<.6?1.5*b/.6*(1.-b/.6)*4.*(.35+sd.z):.35*(b-.6)/.4*(1.-(b-.6)/.4)*4.;c+=(sd.xy-.5)*b*3.;}
 vec3 p=vec3(c.x,hgt(c)+.04+y,c.y)+position*(.028+.05*sd.z*sd.z)*step(sd.w,uHail);l=distance(p,uEye);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `uniform float uHail;varying vec3 n;varying float l;void main(){vec3 c=(uAmbU*1.6+uSunC*.25*max(dot(n,uSunD),0.)+.08+uFl*.4);gl_FragColor=vec4(grade(c),1.);}`,
    {}, { uHail: U.uHail = U.uHail || { value: 0 } }));
  m.frustumCulled = false; scene.add(m); return m;
}

/* ---------- lightning ---------- */
const bolts = [];                                                     // pool of reusable bolt meshes
const BMAX = 150;
function makeBolts() {
  for (let k = 0; k < 3; k++) {
    const g = new T3.BufferGeometry(), n = BMAX * 4, I = [];
    for (const [a, s] of [['position', 3], ['b', 3], ['e', 3]]) { const t = new T3.BufferAttribute(new Float32Array(n * s), s); t.setUsage(T3.DynamicDrawUsage); g.setAttribute(a, t); }
    for (let i = 0; i < BMAX; i++) { const o = i * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    g.setIndex(I); g.setDrawRange(0, 0);
    const br = { value: 0 };
    const m = new T3.Mesh(g, mat(
      `attribute vec3 b,e;varying float s,wd;void main(){vec4 A=viewMatrix*vec4(position,1.),B=viewMatrix*vec4(b,1.);vec4 o=e.y<.5?A:B;
 vec2 d=normalize(B.xy/min(B.z,-1.)-A.xy/min(A.z,-1.)+1e-6);wd=e.z;float w=min(max(e.z*5.,-o.z*.0042*sqrt(e.z)),max(-o.z,2.)*.026);o.xy+=vec2(-d.y,d.x)*e.x*w+d*(.5-e.y)*w*.36;s=e.x;gl_Position=projectionMatrix*o;}`,
      `uniform float br;varying float s,wd;void main(){float a=abs(s),core=1.-smoothstep(.07,.17,a),halo=exp(-a*a*9.)*.42;vec3 c=vec3(1.,.97,1.)*core+vec3(.55,.62,1.)*halo;gl_FragColor=vec4(c*br*min(1.,wd*1.4+.25),1.);}`,
      { transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, side: T3.DoubleSide }, { br }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 62; scene.add(m);
    bolts.push({ m, br, t: 0, n: 0, x: 0, z: 0 });
  }
}
function buildBolt(B, x, z, top) {
  const g = B.m.geometry, A = g.attributes.position.array, Bb = g.attributes.b.array, E = g.attributes.e.array; let n = 0;
  const seg = (a, b, w) => { if (n >= BMAX) return; for (let i = 0; i < 4; i++) { const o = (n * 4 + i) * 3; A.set(a, o); Bb.set(b, o); E[o] = i === 0 || i === 3 ? -1 : 1; E[o + 1] = i < 2 ? 0 : 1; E[o + 2] = w; } n++; };
  const ground = height(x, z);
  const run = (p, dir, w, depth, end) => {
    let guard = 0;
    while (p[1] > end && guard++ < 60) {
      const s = 9 + R() * 15, q = [p[0] + (R() - .5) * 17 + dir[0] * s, Math.max(end, p[1] - s * dir[1]), p[2] + (R() - .5) * 17 + dir[2] * s];
      seg(p, q, w);
      if (depth < 2 && R() < (depth ? .10 : .20)) { const a = R() * TAU; run(q, [cos(a) * .85, .55 + R() * .4, sin(a) * .85], w * .42, depth + 1, Math.max(end, q[1] - 60 - R() * 120)); }
      p = q;
    }
    return p;
  };
  const hit = run([x + (R() - .5) * 90, top, z + (R() - .5) * 90], [0, 1, 0], 1, 0, ground);
  B.x = hit[0]; B.z = hit[2]; B.n = n; g.setDrawRange(0, n * 6); for (const a of ['position', 'b', 'e']) g.attributes[a].needsUpdate = true;
}
