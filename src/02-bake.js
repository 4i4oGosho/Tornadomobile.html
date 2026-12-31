/* ==================== 02 bake: surfaces drawn once by the graphics chip at the start ==================== */
/* One stack of 512 x 512 tiles. Red and green: tilt of the surface. Blue: light or dark (.5 = as painted). Alpha: roughness, or the outline of leaves and grass.
   MT: which tile a surface uses (0 = none). TXS: metres that one tile covers */
const MT = { plaster: 1, siding: 2, shingle: 3, brick: 4, planks: 5, tin: 6, concrete: 7, asphalt: 8, soil: 9, thatch: 10, gravel: 11, bark: 12, leaves: 13, tuft: 14, rock: 15, wheat: 16 };
const TXS = [1, 2.4, 1.6, 1.8, 1.6, 1.5, 2.0, 2.6, 1.9, 2.6, 1.7, 1.7, 1.2, 1, 1, 4, 1];
const BAKE = `varying vec2 q;uniform int uL;
float hh(vec2 p,float n){p=mod(p,n);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h22(vec2 p,float n){p=mod(p,n);return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec4 n4(vec2 u){return texture2D(tN,u);}
/* distance to the nearest and second nearest point, and the number of the nearest */
vec3 cel(vec2 u,float n){vec2 p=u*n,i=floor(p),f=p-i;vec3 r=vec3(9.,9.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=h22(i+g,n);float d=length(g+o-f);if(d<r.x)r=vec3(d,r.x,hh(i+g+7.,n));else if(d<r.y)r.y=d;}return r;}
/* straws lying across each other */
vec2 straw(vec2 u,float n,float w,float len){vec2 p=u*n,i=floor(p),f=p-i;vec2 r=vec2(0.,.3);for(int y=-2;y<3;y++)for(int x=-2;x<3;x++)for(int k=0;k<2;k++){vec2 g=vec2(float(x),float(y)),o=h22(i+g+float(k)*17.,n);float a=hh(i+g+float(k)*31.+3.,n)*6.283,z=hh(i+g+float(k)*13.+5.,n);vec2 d=f-g-o,t=vec2(cos(a),sin(a));float s=dot(d,t),c=abs(dot(d,vec2(-t.y,t.x))+s*s*.12);float e=(1.-smoothstep(w*.4,w,c))*(1.-smoothstep(len*.7,len,abs(s)));if(e>.02&&z>r.x)r=vec2(z*e+.0001,.25+.75*z*(1.-.4*c/w));}return r;}
/* x height, y light, z roughness or outline */
vec3 surf(vec2 u){float f=n4(u*2.).g,g=n4(u*5.).r,m=n4(u).r,a=n4(u*2.).a;
 if(uL==1)return vec3(f*.25+g*.2,.5+(m-.5)*.22+(f-.5)*.10,.8);
 if(uL==2){float r=u.y*8.,i=floor(r),k=fract(r),s=fract(u.x*1.+hh(vec2(i,3.),8.));float j=1.-smoothstep(.0,.004,abs(s-.5)),gr=n4(vec2(u.x*1.,u.y*14.)).g;
  return vec3((1.-k)*.9+gr*.10-j*.5,(.52+.10*(hh(vec2(i,floor(s*2.)),8.)-.5)+(gr-.5)*.20)*(1.-.55*smoothstep(.90,1.,k))*(1.-j*.4)-.10*smoothstep(.55,.8,m)*k,.65);}
 if(uL==3){float r=u.y*8.,i=floor(r),k=fract(r),x=u.x*8.+.5*mod(i,2.)+.2*hh(vec2(i,1.),8.),c=floor(x),e=abs(fract(x)-.5)*2.,h=hh(vec2(c,i),8.);float gap=smoothstep(.93,.99,e);
  return vec3((1.-k)*.8+h*.25-gap*.6+f*.2,(.38+.30*h+(a-.5)*.22+(g-.5)*.12)*(1.-.5*smoothstep(.86,1.,k))*(1.-gap*.6),.85);}
 if(uL==4){float r=u.y*24.,i=floor(r),x=u.x*8.+.5*mod(i,2.),c=floor(x);vec2 k=abs(vec2(fract(x),fract(r))-.5)*2.;float mo=max(smoothstep(.92,.965,k.x),smoothstep(.76,.88,k.y)),h=hh(vec2(mod(c,8.),i),24.);
  return vec3((1.-mo)*.7+f*.35,mix(.34+.34*h+(g-.5)*.25,.72+(f-.5)*.2,mo),.9);}
 if(uL==5){float r=u.x*8.,i=floor(r),k=abs(fract(r)-.5)*2.,h=hh(vec2(i,2.),8.);float gr=n4(vec2(u.x*9.+h,u.y*1.+h)).g,g2=n4(vec2(u.x*16.+h*3.,u.y*1.)).r,gap=smoothstep(.90,.97,k);
  return vec3(gr*.5+(1.-gap)*.7,(.36+.24*h+(gr-.5)*.55+(g2-.5)*.25)*(1.-gap*.65),.85);}
 if(uL==6){float w=.5+.5*cos(u.x*6.2832*14.),ru=smoothstep(.58,.80,n4(vec2(u.x*3.,u.y)).r*.6+m*.5);return vec3(w*2.6,.50+(f-.5)*.12-.20*ru+.05*w,.42+.4*ru);}
 if(uL==7){float p=smoothstep(.12,.05,cel(u,26.).x);return vec3(f*.30-p*.5,.5+(m-.5)*.30+(f-.5)*.18-p*.15+(a-.5)*.06,.85);}
 if(uL==8){vec3 c=cel(u,46.),d=cel(u+.37,90.);float s=smoothstep(.62,.2,c.x);return vec3(s*.55+smoothstep(.6,.2,d.x)*.3,.30+.34*c.z*s+.16*d.z+(g-.5)*.25,.9);}
 if(uL==9){vec3 c=cel(u+(n4(u*2.).rg-.5)*.06,13.),d=cel(u,38.);return vec3(smoothstep(.8,.1,c.x)*.9*c.z+smoothstep(.7,.1,d.x)*.45+f*.4,.40+(c.z-.5)*.20+(d.z-.5)*.18+(g-.5)*.4,1.);}
 if(uL==10){vec2 s=straw(u,15.,.085,1.25),t=straw(u+.31,24.,.10,1.1);vec2 r=s.x>.25?s:t*vec2(.6,.72);return vec3(r.x*1.1,.12+r.y*.60+(g-.5)*.22,1.);}
 if(uL==11){vec3 c=cel(u,20.),d=cel(u+.21,48.);float e=smoothstep(.0,.16,c.y-c.x);float k=step(.35,c.z);return vec3(mix(smoothstep(.7,.1,d.x)*.5,e*(1.-c.x*.8)*1.5,k),mix(.34+.3*d.z,.32+.42*c.z,k*e)+(f-.5)*.12,.9);}
 if(uL==12){float w=n4(vec2(u.x*2.,u.y)).r*.13,r=abs(fract((u.x+w)*9.)-.5)*2.,b=n4(vec2(u.x*6.,u.y*1.+.3)).g;float cr=smoothstep(.35,.05,r+b*.3-.1);return vec3(1.2-cr*1.4+b*.7,.55-.33*cr+(b-.5)*.45,1.);}
 if(uL==15){vec3 c=cel(u+(n4(u).rg-.5)*.2,6.);float e=smoothstep(.0,.14,c.y-c.x);return vec3(f*.8+e*.5+m,.42+(m-.5)*.5+(f-.5)*.35-.2*(1.-e),1.);}
 return vec3(.5);}
/* a twig full of leaves */
vec4 leafs(vec2 u){vec4 o=vec4(.5,.5,.3,0.);for(int i=0;i<120;i++){float k=float(i);vec2 r=h22(vec2(k,1.),997.),e=h22(vec2(k,5.),997.);float R=sqrt(r.x)*.43,A=r.y*6.283;vec2 c=vec2(.5)+vec2(cos(A),sin(A))*R;float a=A+(e.x-.5)*2.4;vec2 d=u-c,t=vec2(cos(a),sin(a));float L=.052+.030*e.y,x=dot(d,t)/L,y=dot(d,vec2(-t.y,t.x))/L;if(abs(x)>1.)continue;float w=.50*(1.-x*x)*(1.-.35*x);if(abs(y)<w){float v=abs(y)/w;o=vec4(.5+y*.55,.5+x*.2,(.26+.50*e.x*(.4+.6*k/120.))*(1.-.35*(1.-smoothstep(.0,.12,abs(y)))*.8)*(.8+.3*v),1.);}}return o;}
/* grass seen from the side: blades from the lower edge */
vec4 blades(vec2 u,float ears){vec4 o=vec4(.5,.5,.35,0.);for(int i=0;i<54;i++){float k=float(i)+ears*70.;vec2 r=h22(vec2(k,2.),997.),e=h22(vec2(k,8.),997.);float hgtt=mix(.42+.55*e.x,.66+.24*e.x,ears),y=u.y/hgtt;if(y>1.)continue;float x0=.10+.80*r.x,le=(e.y-.5)*mix(.42,.16,ears),xc=x0+le*y*y,w=mix(.0125,.0065,ears)*(1.-y*mix(.92,.2,ears))*(.7+.6*r.y);
  float sh=(.20+.62*y)*(.62+.6*r.y);if(ears>.5&&y>.70){float t=(y-.70)/.30;w=.019*sqrt(max(sin(3.1416*min(t*1.02,1.)),0.))*(.86+.14*sin(t*42.));sh=(.55+.35*r.y)*(.85+.25*sin(t*42.));}
  float d=(u.x-xc)/max(w,1e-4);if(abs(d)<1.)o=vec4(.5+d*.35,.5,sh*(1.-.25*d*d),1.);}return o;}
void main(){if(uL==13){gl_FragColor=leafs(q);return;}if(uL==14){gl_FragColor=blades(q,0.);return;}if(uL==16){gl_FragColor=blades(q,1.);return;}
 float e=1./512.;vec3 s=surf(q);float x=surf(q+vec2(e,0.)).x,y=surf(q+vec2(0.,e)).x;vec2 n=clamp((vec2(s.x)-vec2(x,y))*2.2,-1.,1.);gl_FragColor=vec4(n*.5+.5,clamp(s.y,0.,1.),s.z);}`;
let mtRT = null;
function bakeAll() {
  const n = Object.keys(MT).length, uL = { value: 1 }, m = mat(POSTV, BAKE, { depthTest: false, depthWrite: false, blending: T3.NoBlending }, { uL });
  if (!mtRT) { mtRT = new T3.WebGLArrayRenderTarget(512, 512, n); mtRT.depthBuffer = false; const t = mtRT.texture; t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); }
  POST.mesh.material = m; for (let i = 0; i < n; i++) { uL.value = i + 1; ren.setRenderTarget(mtRT, i); ren.render(POST.scene, POST.cam); } ren.setRenderTarget(null);
  const g = ren.getContext(), t = ren.properties.get(mtRT.texture).__webglTexture; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.generateMipmap(g.TEXTURE_2D_ARRAY); g.bindTexture(g.TEXTURE_2D_ARRAY, null); ren.resetState();
  allMats.splice(allMats.indexOf(m), 1); m.dispose(); U.tMt.value = mtRT.texture;
}
