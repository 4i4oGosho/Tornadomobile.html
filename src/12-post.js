/* ==================== 12 post: the picture is made in linear light first and developed like a photo afterwards ==================== */
/* Every shader writes enc(light) into one buffer. The passes here read it with dec(): shade in corners, glow, sun shafts, reflections on wet ground, focus, film curve.
   The alpha of the buffer is not opacity: 1 - alpha says how much of a mirror the ground is there (see mirr() in 03) */
const POST = { rt: null, ao: null, bl: [], sh: null, env: null, scene: null, cam: null, mesh: null, M: {}, half: false, envN: 0, fl: 0, foc: 1e4, ap: 0 };
const PU = {
  pC: { value: null }, pD: { value: null }, pB: { value: null }, pA: { value: null }, pG: { value: null }, uPx: { value: new T3.Vector2() }, uP: { value: new M4() }, uPI: { value: new M4() }, uVM: { value: new M4() }, uCW: { value: new M4() },
  uSunS: { value: new V3() }, uFoc: { value: new T3.Vector2(1e4, 0) }, uK: { value: 0 }, uSrc: { value: new T3.Vector4(0, 0, 1, 1) }
};
const POSTV = `varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const POSTF = `varying vec2 q;uniform highp sampler2D pD;uniform sampler2D pC,pB,pA,pG;uniform vec2 uPx,uFoc;uniform mat4 uP,uPI,uVM,uCW;uniform vec3 uSunS;uniform float uK;
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 vp(vec2 u,float d){vec4 p=uPI*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
float zAt(vec2 u){return vp(u,texture2D(pD,u).r).z;}
`;
function makePost() {
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  POST.scene = new T3.Scene(); POST.cam = new T3.Camera(); POST.mesh = new T3.Mesh(g); POST.mesh.frustumCulled = false; POST.scene.add(POST.mesh); POST.half = !!ren.extensions.get('EXT_color_buffer_float') || !!ren.extensions.get('EXT_color_buffer_half_float');
  const pass = (k, fs, o = {}) => { POST.M[k] = mat(POSTV, POSTF + fs, { depthTest: false, depthWrite: false, blending: T3.NoBlending, ...o }, PU); };
  /* the sky all around in one small picture: what paint, glass and water reflect, and what the shade is filled with */
  pass('env', CLOUD + SKYCOL.replace('/*ENV*/', '#define ENV 1') + `void main(){float a=(q.x-.5)*6.2832,e=(q.y-.5)*3.14159,c=cos(e);vec3 v=vec3(sin(a)*c,sin(e),cos(a)*c);
 vec3 s=skyCol(normalize(vec3(v.x,max(v.y,.004),v.z)));vec3 gr=(uAmbU*.9+uSunC*max(uSunD.y,0.)*.5)*vec3(.17,.15,.10);
 gl_FragColor=vec4(enc(mix(gr,min(s,vec3(9.)),smoothstep(-.05,.01,v.y))),1.);}`);
  pass('ao', `void main(){float d=texture2D(pD,q).r;if(d>=1.){gl_FragColor=vec4(1.);return;}vec3 p=vp(q,d);if(p.z<-150.){gl_FragColor=vec4(1.);return;}
 vec3 dx=dFdx(p),dy=dFdy(p),n=normalize(cross(dx,dy));float R=mix(.55,2.6,smoothstep(3.,40.,-p.z)),rp=min(R*uP[1][1]*.5/-p.z,.22),a0=hash(gl_FragCoord.xy)*6.2832,j=fract(a0*7.13),s=0.;
 for(int i=0;i<10;i++){float f=(float(i)+j)/10.,a=a0+float(i)*2.399963;vec2 o=vec2(cos(a),sin(a))*rp*(.06+.94*f*f);o.x*=uP[0][0]/uP[1][1];vec2 u=q+o;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
  vec3 v=vp(u,texture2D(pD,u).r)-p;float l=length(v)+1e-4;s+=max(dot(v,n)/l-.10-.004*-p.z,0.)*(1.-smoothstep(R*.6,R*1.8,l));}
 gl_FragColor=vec4(vec3(mix(clamp(1.-s*.30,0.,1.),1.,smoothstep(70.,150.,-p.z))),1.);}`, { extensions: { derivatives: true } });
  pass('aob', `void main(){float z=zAt(q),s=.01,w=.01;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 u=q+(vec2(float(i),float(j))-1.5)*uPx;float k=exp(-abs(zAt(u)-z)*4./(1.-z*.05));s+=texture2D(pA,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,.001)),1.);}`);
  pass('down0', `void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec3 c=dec(texture2D(pC,q+(vec2(float(i&1),float(i>>1))-.5)*2.*uPx).rgb);float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}gl_FragColor=vec4(enc(s/w),1.);}`);
  pass('down', `void main(){vec3 s=dec(texture2D(pC,q).rgb)*4.;for(int i=0;i<4;i++)s+=dec(texture2D(pC,q+(vec2(float(i&1),float(i>>1))-.5)*2.*uPx).rgb);gl_FragColor=vec4(enc(s/8.),1.);}`);
  pass('up', `void main(){vec3 s=vec3(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)s+=dec(texture2D(pB,q+vec2(float(i),float(j))*uPx).rgb)*float((2-abs(i))*(2-abs(j)));gl_FragColor=vec4(enc(mix(dec(texture2D(pC,q).rgb),s/16.,uK)),1.);}`);
  /* light that comes through the gap under the storm */
  pass('shaft', `void main(){vec2 d=(uSunS.xy-q)/18.*.9;float j=hash(gl_FragCoord.xy);vec3 s=vec3(0.);for(int i=0;i<18;i++){vec2 u=q+d*(float(i)+j);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;float k=step(.9999,texture2D(pD,u).r);if(k>0.)s+=min(dec(texture2D(pB,u).rgb),vec3(4.))*(1.-float(i)/18.);}
 gl_FragColor=vec4(enc(s/18.*uSunS.z),1.);}`);
  pass('final', `
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;
 v=(clamp(log2(max(v,1e-6)),-12.47393,4.026069)+12.47393)/16.5;vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
 v=pow(max(v,0.),vec3(1.30));float l=dot(v,vec3(.2126,.7152,.0722));v=max(l+(v-l)*1.32,0.);
 return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;}
#ifdef FINE
/* what stands behind a wet road is seen in it upside down */
vec3 mirrorHit(vec3 p,vec3 r,out float hit){hit=0.;float t=.25+hash(gl_FragCoord.xy)*.35,pt=0.;
 for(int i=0;i<22;i++){vec3 x=p+r*t;if(x.z>-.1)break;vec4 c=uP*vec4(x,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;
  float z=zAt(u),dz=z-x.z;if(dz>0.&&dz<.6+t*.22){float a=pt,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;vec4 e=uP*vec4(p+r*m,1.);if(zAt(e.xy/e.w*.5+.5)>(p+r*m).z)b=m;else a=m;}
   vec4 e=uP*vec4(p+r*b,1.);u=e.xy/e.w*.5+.5;vec2 g=abs(u-.5)*2.;hit=(1.-smoothstep(.82,1.,max(g.x,g.y)))*smoothstep(.10,.35,dot(uVM[1].xyz,vp(u,texture2D(pD,u).r)-p));return dec(texture2D(pC,u).rgb);}
  pt=t;t=t*1.28+.18;}
 return vec3(0.);}
#endif
void main(){vec4 s=texture2D(pC,q);vec3 c=dec(s.rgb);
#ifdef FINE
 float d=texture2D(pD,q).r;
 if(s.a<.985&&d<1.&&vp(q,d).z>-62.){vec3 p=vp(q,d),w=(uCW*vec4(p,1.)).xyz,v=normalize(w-uEye),N=mirr(w,length(w-uEye)),r=reflect(v,N);r.y=abs(r.y)+.002;float h;vec3 k=mirrorHit(p,mat3(uVM)*r,h);h*=1.-smoothstep(28.,60.,-p.z);c=max(c+(1.-s.a)*h*(k-envs(r,1.)),c*.12);}
 if(uFoc.y>0.){float z=-zAt(q),co=min(abs(1./z-1./uFoc.x)*uFoc.y,.02);if(co>.0012){vec3 a=c;float w=1.,j=hash(gl_FragCoord.xy)*6.28;for(int i=0;i<22;i++){float f=sqrt((float(i)+.5)/22.),g=float(i)*2.399963+j;vec2 u=q+vec2(cos(g)*uPx.x/uPx.y,sin(g))*f*co;float z2=-zAt(u),c2=min(abs(1./z2-1./uFoc.x)*uFoc.y,.02),k=step(f*co*.8,c2)+step(z,z2)*.3;vec3 e=dec(texture2D(pC,u).rgb);a+=e*k;w+=k;}c=a/w;}}
 float ao=texture2D(pA,q).r;c*=mix(ao,1.,clamp(dot(c,vec3(.4))-.25,0.,.75));
 c+=dec(texture2D(pG,q).rgb);
#endif
#ifdef GLOW
 vec3 b=dec(texture2D(pB,q).rgb);c=mix(c,b,.085)+max(b-1.2,0.)*.06;
#endif
 c=agx(c*uExp*1.80);vec2 e=q-.5;c*=1.-dot(e,e)*.50;
 float n=hash(gl_FragCoord.xy+fract(uT*7.)*91.);c+=(n-.5)*mix(.010,.034,uNight)*(1.-c.g*.7);
 gl_FragColor=vec4(c,1.);}`);
}
function sizePost(w, h) {
  const q = TIERS[tier], f = q.fine; for (const k of ['rt', 'ao', 'ao2', 'sh']) if (POST[k]) { if (POST[k].depthTexture) POST[k].depthTexture.dispose(); POST[k].dispose(); POST[k] = null; } for (const b of POST.bl) { b.d.dispose(); if (b.u) b.u.dispose(); } POST.bl = [];
  const type = q.half && POST.half ? T3.HalfFloatType : T3.UnsignedByteType, rt = (a, b, o = {}) => new T3.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { depthBuffer: false, stencilBuffer: false, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false, type, ...o });
  POST.rt = rt(w, h, { depthBuffer: true, samples: q.msaa }); if (f) { POST.rt.depthTexture = new T3.DepthTexture(w, h, T3.UnsignedIntType); POST.ao = rt(w / 2, h / 2, { type: T3.UnsignedByteType }); POST.ao2 = rt(w / 2, h / 2, { type: T3.UnsignedByteType }); POST.sh = rt(w / 6, h / 6); }
  if (q.glow) for (let i = 0, a = w / 4, b = h / 4; i < 5 && a > 6 && b > 6; i++, a /= 2, b /= 2) POST.bl.push({ d: rt(a, b), u: null }); for (let i = 0; i < POST.bl.length - 1; i++) POST.bl[i].u = rt(POST.bl[i].d.width, POST.bl[i].d.height);
  if (!POST.env) { POST.env = new T3.WebGLRenderTarget(256, 128, { depthBuffer: false, stencilBuffer: false, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, generateMipmaps: true, wrapS: T3.RepeatWrapping }); U.tEnv.value = POST.env.texture; POST.envN = 0; }
  const F = POST.M.final; delete F.defines.FINE; delete F.defines.GLOW; if (f) F.defines.FINE = 1; if (q.glow) F.defines.GLOW = 1; F.needsUpdate = true;
}
function pass(k, to) { POST.mesh.material = POST.M[k]; ren.setRenderTarget(to); ren.render(POST.scene, POST.cam); }
/* the reflected sky changes slowly: a few times a second is enough */
function drawEnv(now) { if (!now && POST.envN-- > 0 && abs(U.uFl.value + U.uNight.value * 2 + U.uSunC.value.x - POST.fl) < .06) return; POST.envN = 11; POST.fl = U.uFl.value + U.uNight.value * 2 + U.uSunC.value.x; pass('env', POST.env); ren.setRenderTarget(null); }
/* S into the buffer, the buffer onto the screen (or into "to") */
const _ss = new V3();
function filmed(S, to = null) {
  const R0 = POST.rt, q = TIERS[tier]; ren.setRenderTarget(R0); ren.render(S, cam);
  PU.pC.value = R0.texture; PU.pD.value = R0.depthTexture; PU.uP.value.copy(cam.projectionMatrix); PU.uPI.value.copy(cam.projectionMatrixInverse); PU.uVM.value.copy(cam.matrixWorldInverse); PU.uCW.value.copy(cam.matrixWorld);
  if (q.fine) {
    PU.uPx.value.set(1 / POST.ao.width, 1 / POST.ao.height); pass('ao', POST.ao); PU.pA.value = POST.ao.texture; pass('aob', POST.ao2); PU.pA.value = POST.ao2.texture;
  }
  const B = POST.bl; if (B.length) {
    PU.uPx.value.set(1 / R0.width, 1 / R0.height); pass('down0', B[0].d); for (let i = 1; i < B.length; i++) { PU.pC.value = B[i - 1].d.texture; PU.uPx.value.set(1 / B[i - 1].d.width, 1 / B[i - 1].d.height); pass('down', B[i].d); }
    let up = B[B.length - 1].d; PU.uK.value = .62; for (let i = B.length - 2; i >= 0; i--) { PU.pC.value = B[i].d.texture; PU.pB.value = up.texture; PU.uPx.value.set(1 / up.width, 1 / up.height); pass('up', B[i].u); up = B[i].u; }
    PU.pB.value = B[0].d.texture;
    if (q.fine) {
      _ss.copy(U.uSunD.value).multiplyScalar(1000).add(cam.position).project(cam); cam.getWorldDirection(_sv); const f = S === scene ? smooth(.0, .5, _sv.dot(U.uSunD.value)) * (1 - U.uNight.value * .8) : 0;
      PU.uSunS.value.set(_ss.x * .5 + .5, _ss.y * .5 + .5, f * .13); pass('shaft', POST.sh); PU.pG.value = POST.sh.texture;
    }
    PU.pB.value = up.texture;
  }
  PU.pC.value = R0.texture; PU.uPx.value.set(1 / R0.width, 1 / R0.height); PU.uFoc.value.set(POST.foc, POST.ap); pass('final', to); ren.setRenderTarget(null);
}
