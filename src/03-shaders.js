/* ==================== 03 shaders: shared uniforms and GLSL used by every material ==================== */
const lin = c => { const k = new T3.Color(c); return k.convertSRGBToLinear(); };        // '#hex' -> linear
const linV = (c, m = 1) => { const k = lin(c); return new V3(k.r * m, k.g * m, k.b * m); };
const v4s = n => Array.from({ length: n }, () => new T3.Vector4());
const CLOUD_H = 420;                                                                      // height of the cloud base

const U = {
  uT: { value: 0 }, uEye: { value: new V3() }, uRes: { value: new T3.Vector2(1, 1) }, uExp: { value: 1 },
  uSunD: { value: new V3(-.8, .2, .54).normalize() }, uSunH: { value: new T3.Vector2(-.83, .55) }, uSunC: { value: new V3(1, 1, 1) },
  uAmbU: { value: new V3() }, uAmbD: { value: new V3() }, uHzC: { value: new V3() }, uHzW: { value: new V3() }, uZen: { value: new V3() },
  uCloA: { value: new V3() }, uCloB: { value: new V3() }, uCoreC: { value: new V3() }, uDirt: { value: new V3() }, uDust: { value: new V3() },
  uTor: { value: new V3(0, 0, 300) }, uTs: { value: new T3.Vector4(20, 1, 1, 0) },         // radius, strength, grow, rope
  uFl: { value: 0 }, uFlP: { value: new T3.Vector2() }, uFog: { value: 640 }, uNight: { value: 0 }, uWet: { value: 0 }, uBow: { value: 0 }, uFair: { value: 0 },
  uCore: { value: new T3.Vector4(0, 0, 200, 0) },                                         // rain core: x, z, radius, strength
  uHl: { value: new T3.Vector4(1, 1, 0, 0) },                                             // hills, ditches, coast, spare
  uLp: { value: new V3() }, uLd: { value: new V3(0, 0, 1) }, uLi: { value: 0 },            // head lamps
  uWind: { value: new T3.Vector4(1, 0, .4, 0) }, uSkyline: { value: 0 },
  tN: { value: null }, tN3: { value: null }, tF: { value: null }, tS: { value: null }, tM: { value: null },
  tEnv: { value: null }, tMt: { value: null }, tSh: { value: null }, uShM: { value: new M4() }, uShS: { value: 1024 },
  uF0: { value: v4s(8) }, uF1: { value: v4s(8) }, uG0: { value: v4s(8) }, uG1: { value: v4s(8) }, uG2: { value: v4s(8) }
};

const GL = `
uniform float uT,uExp,uFl,uFog,uNight,uWet,uLi,uBow,uFair,uShS,uSkyline;
uniform vec2 uRes,uSunH,uFlP;
uniform vec3 uEye,uSunD,uSunC,uAmbU,uAmbD,uHzC,uHzW,uZen,uCloA,uCloB,uCoreC,uDirt,uDust,uTor,uLp,uLd;
uniform vec4 uTs,uCore,uHl,uWind;
uniform mat4 uShM;
uniform highp sampler2D tN,tF,tS,tM,tSh;uniform sampler2D tEnv;uniform highp sampler2DArray tMt;
float sq(float x){return x*x;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* the road grid is bent a little so that roads sweep instead of running dead straight */
vec2 warp(vec2 p){return p+vec2(26.*sin(p.y*.00546+.7)+9.*sin(p.y*.0153+2.1),26.*sin(p.x*.00571+4.)+9.*sin(p.x*.0147+1.3));}
float md(float v,float m){return abs(mod(v+m*.5,m)-m*.5);}
float hills(vec2 p){return uHl.x*(3.2*sin(p.x*.011)*cos(p.y*.009)+1.8*sin(p.x*.017+p.y*.013)+.6*sin(p.x*.043+1.)*sin(p.y*.039));}
/* distance to the nearest paved road (x) and dirt road (y) */
vec2 roads(vec2 w){float c=uHl.z,s=step(w.x,-12.)*c*900.,k=step(w.x,-150.)*c*900.;
 return vec2(min(md(w.x,400.)+k,md(w.y,400.)+s),min(md(w.x-200.,400.)+k,md(w.y-200.,400.)+s));}
float hgt(vec2 p){vec2 w=warp(p),r=roads(w);float f=1.-smoothstep(120.,210.,distance(p,uEye.xz));
 float h=hills(p)+f*(.3*(1.-smoothstep(6.,10.,r.x))-uHl.y*.75*smoothstep(7.,10.5,r.x)*(1.-smoothstep(11.5,16.,r.x))*smoothstep(3.5,6.5,r.y));
 return mix(h,mix(h*.35+.9,-5.,1.-smoothstep(-92.+14.*sin(w.y*.021),-26.,w.x)),uHl.z*(1.-smoothstep(-26.,-10.,w.x)));}
vec3 horizon(vec3 d){float s=dot(normalize(d.xz+vec2(1e-4,0.)),uSunH),g=smoothstep(-.35,1.,s);
 return mix(uHzC,uHzW,g*g*g)+uFl*vec3(.07,.085,.115);}
/* how much rain lies between two points */
float coreT(vec2 a,vec2 b){vec2 d=b-a;float l=length(d)+1e-3;d/=l;vec2 c=uCore.xy-a;float t=dot(c,d),p=c.x*d.y-c.y*d.x,r=uCore.z;
 return exp(-p*p/(r*r))*(smoothstep(-r,r,l-t)-smoothstep(-r,r,-t))*uCore.w;}
vec3 fogit(vec3 c,vec3 w,float far){vec3 d=w-uEye;float l=length(d);c=mix(horizon(d),c,exp(-(l*l)/(far*far)));
 return mix(c,uCoreC+uFl*vec3(.10,.12,.15),1.-exp(-coreT(uEye.xz,w.xz)*2.4));}
float shadow(vec3 w){
#ifdef SHADOWS
 vec3 s=(uShM*vec4(w,1.)).xyz;vec2 q=abs(s.xy-.5)*2.;float e=max(q.x,q.y);if(e>1.||s.z>1.)return 1.;
 vec2 t=s.xy*uShS-.5,f=fract(t);t=(floor(t)+.5)/uShS;float o=1./uShS,z=s.z-.0016;
#ifdef SOFT
 float k=0.,an=h2(w.xz*37.+w.y*11.)*6.2832;vec2 r1=vec2(cos(an),sin(an));for(int i=0;i<9;i++){float q=(float(i)+.5)/9.;k+=step(z-.0004,texture2D(tSh,s.xy+r1*sqrt(q)*1.9*o).r);r1=mat2(-.7374,.6755,-.6755,-.7374)*r1;}
 return mix(k/9.,1.,smoothstep(.8,1.,e));
#else
 float a=step(z,texture2D(tSh,t).r),b=step(z,texture2D(tSh,t+vec2(o,0.)).r),c=step(z,texture2D(tSh,t+vec2(0.,o)).r),d=step(z,texture2D(tSh,t+o).r);
 return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),1.,smoothstep(.8,1.,e));
#endif
#else
 return 1.;
#endif
}
vec3 light(vec3 N,vec3 w,float sh){
 float td=distance(w.xz,uTor.xz),dk=mix(1.,mix(.55,1.,smoothstep(40.,560.,td)),uTs.y);
 vec3 l=mix(uAmbD,uAmbU,N.y*.5+.5)*dk+uSunC*(max(dot(N,uSunD),0.)*sh*mix(dk,1.,.4));
 vec3 f=normalize(vec3(uFlP.x,300.,uFlP.y)-w);l+=uFl*vec3(.62,.72,.95)*(.3+.7*max(dot(N,f),0.));
 vec3 h=w-uLp;float hl=length(h)+.01;h/=hl;
 l+=uLi*vec3(1.,.86,.62)*smoothstep(.82,.985,dot(h,uLd))*(.25+.75*max(dot(N,-h),0.))/(1.+hl*hl*.0035);
 return l;}
/* light squeezed into 0..1, so that it fits any buffer and edges stay smooth; the film curve comes later, in 12-post */
vec3 enc(vec3 c){c=max(c,0.);return sqrt(c/(1.+max(c.r,max(c.g,c.b))));}
vec3 dec(vec3 e){e=clamp(e,0.,1.);e*=e;return e/max(1.-max(e.r,max(e.g,e.b)),.012);}
vec3 tone(vec3 c){return enc(c);}
vec4 mtl(vec2 u,float k){return texture(tMt,vec3(u,k-1.));}
/* pictures made for a screen (television, radar) turned back into light */
vec3 scr(vec3 c){return enc(pow(max(c,0.),vec3(2.2))*1.15/uExp);}
/* the sky in a direction, sharp (0) to blurred (6) */
vec3 envs(vec3 v,float lod){
#ifdef LITE
 return mix(uAmbD*.35,mix(horizon(v),mix(uCloA,uCloB,.4),smoothstep(.05,.55,v.y)),smoothstep(-.12,.06,v.y));
#endif
 return dec(textureLod(tEnv,vec2(atan(v.x,v.z)*.159155+.5,asin(clamp(v.y,-1.,1.))*.318310+.5),lod).rgb);}
/* the surface of standing water and wet asphalt */
vec3 mirr(vec3 w,float D){vec4 a=texture2D(tN,w.xz*1.7),b=texture2D(tN,w.xz*.19+uT*.004);float pu=smoothstep(.50,.62,texture2D(tN,w.xz*.0031).g+texture2D(tN,w.xz*.027).r*.35-.12)*uWet;
 vec2 g=(a.rg-.5)*.055*(1.-pu)+(b.rg-.5)*.03;return normalize(vec3(g.x,1.,g.y)*vec3(exp(-D/90.),1.,exp(-D/90.)));}
vec3 grade(vec3 c){return enc(c)+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.0035;}
`;
/* the grade() helper reads gl_FragCoord, which only exists in fragment shaders */
const GLV = GL.replace(/vec3 grade[\s\S]*$/, '');
const DEFS = {};                                                     // shared #defines, set by the quality tier
const allMats = [];
function mat(vs, fs, o = {}, extra) {
  const m = new T3.ShaderMaterial({ uniforms: extra ? { ...U, ...extra } : U, vertexShader: GLV + vs, fragmentShader: GL + fs, ...o });
  m.defines = { ...DEFS, ...(o.defines || {}) }; allMats.push(m); return m;
}

/* the same terrain on the CPU: keep in step with the GLSL above */
const HL = U.uHl.value;
const warpU = z => 26 * sin(z * .00546 + .7) + 9 * sin(z * .0153 + 2.1);
const warpV = x => 26 * sin(x * .00571 + 4) + 9 * sin(x * .0147 + 1.3);
const md = (v, m) => abs((((v + m * .5) % m) + m) % m - m * .5);
function unwarp(u, v) { let x = u - warpU(v), z = v - warpV(u); for (let i = 0; i < 7; i++) { const nx = u - warpU(z); z = v - warpV(x); x = nx; } return [x, z]; }
/* heading of a road that runs along z (or along x) at this place */
const roadHeadingZ = z => Math.atan2(-(26 * .00546 * cos(z * .00546 + .7) + 9 * .0153 * cos(z * .0153 + 2.1)), 1);
const roadHeadingX = x => Math.atan2(1, -(26 * .00571 * cos(x * .00571 + 4) + 9 * .0147 * cos(x * .0147 + 1.3)));
function roadDist(u, v) {
  const c = HL.z, s = u <= -12 ? c * 900 : 0, k = u <= -150 ? c * 900 : 0;
  return [md(u, 400) + k, md(v, 400) + s, md(u - 200, 400) + k, md(v - 200, 400) + s];
}
const hills = (x, z) => HL.x * (3.2 * sin(x * .011) * cos(z * .009) + 1.8 * sin(x * .017 + z * .013) + .6 * sin(x * .043 + 1) * sin(z * .039));
function height(x, z) {
  const u = x + warpU(z), v = z + warpV(x), r = roadDist(u, v), m = Math.min(r[0], r[1]), d = Math.min(r[2], r[3]);
  const h = hills(x, z) + .3 * (1 - smooth(6, 10, m)) - HL.y * .75 * smooth(7, 10.5, m) * (1 - smooth(11.5, 16, m)) * smooth(3.5, 6.5, d);
  if (!HL.z) return h;
  const k = 1 - smooth(-26, -10, u); if (!k) return h;
  const sea = -92 + 14 * sin(v * .021);
  return lerp(h, lerp(h * .35 + .9, -5, 1 - smooth(sea, -26, u)), k);
}
