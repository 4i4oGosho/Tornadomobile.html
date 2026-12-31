/* ==================== 06 tornado: ray-marched volume, debris, dust ==================== */
/* Shape of each kind: base and top radius factors, profile power, flare, sway, spin, sub-vortices, dust, opacity.
   The radius on the ground (tor.r) drives gameplay; the shape only changes the look. */
const KINDS = {
  cone:   { name: 'Cone',         r0: .80, r1: 3.1, pw: 1.5, flare: 1.6, sway: 14, spin: 1.5, multi: 0, dust: 1.0, dens: 1.0 },
  rope:   { name: 'Rope',         r0: .85, r1: 1.7, pw: 1.8, flare: 2.4, sway: 44, spin: 2.4, multi: 0, dust: .9,  dens: 1.25 },
  pipe:   { name: 'Stovepipe',    r0: 1.0, r1: 1.5, pw: 2.2, flare: 1.5, sway: 10, spin: 1.7, multi: 0, dust: 1.1, dens: 1.1 },
  wedge:  { name: 'Wedge',        r0: 1.0, r1: 2.1, pw: 1.0, flare: .9,  sway: 6,  spin: .8,  multi: 0, dust: 1.3, dens: 1.2 },
  multi:  { name: 'Multi-vortex', r0: 1.0, r1: 2.4, pw: 1.3, flare: 1.3, sway: 8,  spin: 1.2, multi: 1, dust: 1.2, dens: 1.0 },
  land:   { name: 'Landspout',    r0: 1.0, r1: 1.9, pw: 2.0, flare: 1.4, sway: 26, spin: 2.0, multi: 0, dust: 1.6, dens: 1.0 },
  spout:  { name: 'Waterspout',   r0: .70, r1: 2.0, pw: 2.6, flare: 2.6, sway: 24, spin: 2.2, multi: 0, dust: 1.1, dens: 1.2 }
};
const TU = {
  uSh: { value: new T3.Vector4(.8, 3.1, 1.5, 1.6) },                  // r0, r1, power, flare (in radii)
  uSw: { value: new T3.Vector4(14, 0, 0, 1.5) },                      // sway, lean x, lean z, spin phase
  uMu: { value: 0 }, uDn: { value: 1 }, uDu: { value: new T3.Vector2(60, 40) },   // multi-vortex, density, dust radius and height
  uCx: { value: new V3() }, uCy: { value: new V3() }, uCf: { value: new V3() }, tV: { value: null }, uFar: { value: 1150 }
};
const TOP = CLOUD_H - 40;                                             // height of the funnel above the ground
/* sideways offset of the funnel axis at height h (0..1); the CPU version is used for photo framing */
const axisAt = (h, t) => {
  const s = TU.uSw.value, k = h * (1.25 - h);
  return [(sin(h * 3.1 + t * .35) - sin(t * .35)) * s.x * k * 1.7 + sin(h * 9 - t * .6) * s.x * k * .35 + s.y * h * h, (cos(h * 2.6 + t * .27) - cos(t * .27)) * s.x * k * 1.7 + s.z * h * h];
};

let volRT, volScene, volCam, volMat, volMesh, volStepDef = 24;
function makeTornado() {
  volScene = new T3.Scene(); volCam = new T3.Camera();
  const tri = new T3.BufferGeometry(); tri.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  volRT = new T3.WebGLRenderTarget(4, 4, { depthBuffer: false, stencilBuffer: false, magFilter: T3.LinearFilter, minFilter: T3.LinearFilter });
  TU.tV.value = volRT.texture;
  volMat = mat(`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    `varying vec2 q;uniform highp sampler3D tN3;uniform vec4 uSh,uSw;uniform vec3 uCx,uCy,uCf;uniform vec2 uDu;uniform float uMu,uDn,uFar;
const float H=${TOP}.;
vec2 axis(float h){float k=h*(1.25-h);return vec2((sin(h*3.1+uT*.35)-sin(uT*.35))*uSw.x*k*1.7+sin(h*9.-uT*.6)*uSw.x*k*.35+uSw.y*h*h,(cos(h*2.6+uT*.27)-cos(uT*.27))*uSw.x*k*1.7+uSw.z*h*h);}
float rad(float h){return uTs.x*(uSh.x+(uSh.y-uSh.x)*pow(h,uSh.z)+uSh.w*pow(h,9.))+pow(h,7.)*26.;}
float bnd(float h){return max(rad(h)*1.42+6.,(uDu.x*1.5)*(1.-smoothstep(.0,1.,h*H/(uDu.y*2.4)))*step(.01,uDu.x));}
/* x = opacity, y = share of dust, z = noise for shading, w = side light */
vec4 dens(vec3 p){float y=p.y-uTor.y,h=clamp(y/H,0.,1.);vec2 c=p.xz-uTor.xz-axis(h);float d=length(c)+.01,rr=rad(h);
 float an=uSw.w-h*4.5;vec2 u=rot(an)*c;
 vec3 a=texture(tN3,vec3(u.x/(d+rr*.35)*.42,h*2.3-uT*.05,u.y/(d+rr*.35)*.42)+vec3(0.,d/(rr+8.)*.22,0.)).rgb;
 vec3 b=texture(tN3,vec3(u.x*.0105,y*.0105-uT*.10,u.y*.0105)).rgb;
 float n=a.r*.50+b.g*.28+b.r*.22,e;
 if(uMu>.5){float m=9.;for(int i=0;i<4;i++){float fi=float(i)*1.5708+uSw.w*.62-h*2.2;vec2 o=vec2(cos(fi),sin(fi))*rr*(.60-.16*h);float r2=rr*(.30+.24*h+.05*sin(fi*3.+uT));m=min(m,length(c-o)/r2);}
  e=(1.-m)*1.1+(n-.5)*1.5;float core=(1.-d/rr)*.9+(n-.5)*1.6-.62*(1.-smoothstep(.12,.55,h));e=max(e,core);}
 else e=(rr-d)/(rr*.26+2.5)+(n-.5)*(1.25+.9*h);
 float f=smoothstep(.02,.55,e);
 f*=mix(1.,smoothstep(.10,.62,d/rr),.8*(1.-uMu));                   /* the eye is hollow */
 float g=1.-uTs.z;f*=smoothstep(g-.02,g+.16,h+(n-.5)*.14)*(1.-smoothstep(.93,1.,h));
 /* dust and debris thrown up around the base */
 float dr=uDu.x,dh=uDu.y,q0=y/dh;float ring=(1.-smoothstep(.25,1.,d/dr))*exp(-q0*q0*.9)*(.55+.75*smoothstep(0.,.45,d/dr));
 vec2 v=rot(uSw.w*.55)*c;float n2=texture(tN3,vec3(v.x*.012,y*.014-uT*.07,v.y*.012)).r*.6+texture(tN3,vec3(v.x*.034,y*.03-uT*.16,v.y*.034)).g*.4;
 float du=smoothstep(.34,.92,ring+(n2-.5)*1.7*step(.002,ring))*smoothstep(-2.,2.,y);
 float o=f*uDn+du*.50;return vec4(o,(du*.50+f*(1.-smoothstep(.0,.13,h))*.45)/(o+1e-3),mix(n,n2,step(f,du)),dot(c/d,uSunH));}
void main(){vec3 ro=uEye,rd=normalize(uCf+uCx*q.x+uCy*q.y);gl_FragColor=vec4(0.);
 vec2 o=ro.xz-uTor.xz;float A=max(dot(rd.xz,rd.xz),1e-5),B=dot(o,rd.xz);float tc=max(-B/A,0.);
 float hc=clamp((ro.y+rd.y*tc-uTor.y)/H,0.,1.);vec2 c=axis(hc);o-=c;B=dot(o,rd.xz);tc=max(-B/A,0.);hc=(ro.y+rd.y*tc-uTor.y)/H;
 float Rm=rad(1.)*1.42;float h1=clamp(hc+abs(rd.y)/sqrt(A)*Rm/H*step(0.,rd.y),0.,1.);hc=clamp(hc,0.,1.);
 float sw=length(axis(h1)-c)*.8,Rb=max(bnd(hc),bnd(h1))+sw;
 float C=dot(o,o)-Rb*Rb,ds=B*B-A*C;if(ds<=0.)return;ds=sqrt(ds);float t0=max((-B-ds)/A,0.),t1=(-B+ds)/A;
 if(rd.y<-1e-4)t1=min(t1,(uTor.y-2.-ro.y)/rd.y);if(rd.y>1e-4)t1=min(t1,(uTor.y+H-ro.y)/rd.y);if(t1<=t0)return;
 float N=float(STEPS),st=(t1-t0)/N,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 L=vec3(0.);float T=1.;vec3 hz=horizon(rd);float bk=smoothstep(-.1,.95,dot(normalize(rd.xz+vec2(1e-4,0.)),uSunH));
 for(int i=0;i<STEPS;i++){float t=t0+(float(i)+j)*st;vec3 p=ro+rd*t;vec4 k=dens(p);if(k.x<.004)continue;
  float a=1.-exp(-k.x*st*.13);float h=(p.y-uTor.y)/H;
  float s=k.w*.5+.5,oc=1.;
#ifdef LIT
  {float R=rad(clamp(h,0.,1.));vec3 q1=p+vec3(uSunD.x,max(uSunD.y,.12),uSunD.z)*(R*.30+4.);vec3 q2=p+vec3(uSunD.x,.2,uSunD.z)*(R*.85+9.);oc=exp(-(dens(q1).x*1.5+dens(q2).x*1.3));}
  float li=(.16+.95*k.z)*oc*(.30+.70*s);
#else
  float li=pow(s,3.)*(.25+1.3*k.z*k.z)*(1.-.40*k.x);
#endif
  float cr0=smoothstep(.30,.72,k.z);
  vec3 cl=mix(uCloA*1.1,uCloB*1.25,.06+.94*cr0*cr0)*mix(1.10,.55,h)*mix(1.,.40,bk)*(.55+.45*oc)+uSunC*(li*mix(.46,.30,h)+.12*bk*bk*sq(1.-min(k.x,1.)));
  vec3 du=uDust*(.42+1.05*k.z)*(uAmbU*1.35+uSunC*(.12+.62*li));
  vec3 c3=mix(cl,du,clamp(k.y,0.,1.));
  c3+=uFl*vec3(.55,.68,1.)*(.10+.75*k.z)*(.35+.65*smoothstep(-.6,.9,dot(normalize(uFlP-uTor.xz+.01),normalize(p.xz-uTor.xz+.01))));
  c3=mix(hz,c3,exp(-t*t/(uFar*uFar)));
  L+=T*a*c3;T*=1.-a;if(T<.02)break;}
 float al=1.-T;if(al<.004)return;vec3 col=L/al;
 float cr=1.-exp(-coreT(ro.xz,uTor.xz)*2.4);col=mix(col,uCoreC+uFl*vec3(.10,.12,.15),cr);
 gl_FragColor=vec4(tone(col)*al,al);}`,
    { depthTest: false, depthWrite: false, blending: T3.NoBlending, defines: { STEPS: volStepDef } }, { ...TU, tN3: U.tN3 });
  const m = new T3.Mesh(tri, volMat); m.frustumCulled = false; volScene.add(m);

  /* full-screen composite placed at the depth of the funnel, so nearer things cover it */
  volMesh = new T3.Mesh(tri, mat(
    `uniform float uDz;void main(){vec4 c=projectionMatrix*vec4(0.,0.,-uDz,1.);gl_Position=vec4(position.xy,clamp(c.z/c.w,-.999,.999),1.);}`,
    `uniform sampler2D tV;uniform vec2 uVt;void main(){vec2 q=gl_FragCoord.xy/uRes;vec4 c=texture2D(tV,q+uVt*vec2(.5,1.))+texture2D(tV,q+uVt*vec2(-1.,.5))+texture2D(tV,q+uVt*vec2(-.5,-1.))+texture2D(tV,q+uVt*vec2(1.,-.5));c*=.25;if(c.a<.003)discard;gl_FragColor=c+vec4((fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.004*c.a);}`,
    { transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor }, { ...TU, uDz: TU.uDz = { value: 300 }, uVt: TU.uVt = { value: new T3.Vector2(.01, .01) } }));
  volMesh.frustumCulled = false; volMesh.renderOrder = 65; scene.add(volMesh);
}
const _f = new V3, _r = new V3, _u = new V3;
/* draw the volume into its small buffer; call before the main pass */
function renderVolume() {
  cam.matrixWorld.extractBasis(_r, _u, _f); _f.negate();
  const th = Math.tan(cam.fov * Math.PI / 360);
  TU.uCf.value.copy(_f); if (cam.view && cam.view.enabled) TU.uCf.value.addScaledVector(_u, -2 * cam.view.offsetY / H * th); TU.uCx.value.copy(_r).multiplyScalar(th * cam.aspect); TU.uCy.value.copy(_u).multiplyScalar(th);
  const T = U.uTor.value, dz = (T.x - cam.position.x) * _f.x + (T.y + 30 - cam.position.y) * _f.y + (T.z - cam.position.z) * _f.z;
  TU.uDz.value = Math.max(dz - U.uTs.value.x * .5, 1.5);
  volMesh.visible = U.uTs.value.z > .01;
  if (!volMesh.visible) return;
  ren.setRenderTarget(volRT); ren.render(volScene, volCam); ren.setRenderTarget(null);
}
