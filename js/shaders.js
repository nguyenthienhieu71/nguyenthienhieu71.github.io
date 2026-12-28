// The places the page falls through, each one a fragment shader.
// They share the same stars, the same noise and the same two toys:
// the pointer is a small mass that bends the light behind it, and a click sends out a gravitational wave.

import { FIELD } from './seedfield.js';
import { SLIT } from './quanta.js';

export const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

export const HEAD = `
precision highp float;
uniform vec2 uRes;      // canvas size, pixels
uniform float uT;       // seconds
uniform float uP;       // how far through this scene, 0..1
uniform float uA;       // opacity while two scenes overlap
uniform vec2 uC;        // where the subject sits, in units of the shorter side from the middle
uniform float uZoom;    // smaller on phones
uniform vec2 uM;        // pointer, same units
uniform float uMass;    // 0 when the pointer is away
uniform vec3 uWave;     // x, y, age of the last click
uniform float uGulp;    // the black hole has just eaten someone
uniform vec3 uIris;     // x, y, radius of the opening this scene is seen through
uniform float uMouth;   // how wide the far end of the wormhole looks

float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

vec2 bend(vec2 uv){
  vec2 d=uv-uM;float r2=dot(d,d);
  uv-=d*uMass*.0042/(r2+.006);
  vec2 w=uv-uWave.xy;float r=length(w)+1e-4,a=uWave.z;
  float ring=exp(-pow((r-a*.95)*9.,2.))*exp(-a*1.7);
  return uv+w/r*sin((r-a*.95)*42.)*ring*.035;
}
vec3 stars(vec2 p,float dens){
  vec3 c=vec3(0);
  for(int k=0;k<3;k++){
    float fk=float(k);vec2 q=p*(9.+fk*13.)+fk*17.3;vec2 i=floor(q),f=fract(q)-.5;
    float h=h21(i+fk*7.1);
    if(h>1.-dens){
      vec2 o=vec2(h21(i+3.1),h21(i+8.7))-.5;
      float s=length(f-o*.36),b=.55+.45*sin(uT*(.6+h*2.)+h*60.);
      vec3 tint=mix(vec3(1.,.78,.6),vec3(.7,.85,1.),h21(i+1.7));
      c+=tint*b*(smoothstep(.09-.015*fk,0.,s)+.12*smoothstep(.31,0.,s))*(1.-fk*.2);
    }
  }
  return c;
}
uniform vec3 uCut;      // the part of this scene that the next one will cover completely
vec2 frame(){return (gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);}
bool hidden(){return uCut.z<8.&&length(frame()-uCut.xy)<uCut.z*.84-.006;}
void put(vec3 c){
  float m=uA;c=max(c,0.);
  if(uIris.z<8.){                                   // a torn edge, burning where it opens
    vec2 d=frame()-uIris.xy;float r=length(d),a=atan(d.y,d.x),z=uIris.z;
    float e=r+z*.09*(vn(vec2(a*2.5+9.,uT*.8))+vn(vec2(-a*2.5+9.,uT*.8))-1.)*smoothstep(1.6,.2,z);
    m*=smoothstep(z,z*.94-.004,e);
    float k=exp(-abs(e-z)*(16./(.12+z)))*smoothstep(0.,.05,z)*smoothstep(2.,.9,z);
    gl_FragColor=vec4(c*m+mix(vec3(.5,.8,1.),vec3(1.),k)*k*k*.85*uA,m);return;
  }
  gl_FragColor=vec4(c*m,m);
}
`;

// Light really is traced around the hole: every ray is bent step by step by a mass of radius 1.
export const BLACKHOLE = HEAD + `
vec3 disk(vec2 q,float r,vec3 rd){
  float a=atan(q.y,q.x),sp=2.6/pow(r,1.5);
  // two copies of the swirl, out of phase, so it never winds itself up
  float f1=fract(uT*.07),f2=fract(uT*.07+.5);
  float n1=fbm(vec2(r*2.3,0.)+3.*vec2(cos(a+sp*f1*14.),sin(a+sp*f1*14.)));
  float n2=fbm(vec2(r*2.3,9.)+3.*vec2(cos(a+sp*f2*14.),sin(a+sp*f2*14.)));
  float n=mix(n1,n2,abs(f1*2.-1.));
  n=mix(n,floor(n*7.+.5)/7.,.55);                  // inked, in flat steps
  float rings=.72+.28*sin(r*9.+n*5.);
  float edge=smoothstep(2.5,3.1,r)*smoothstep(9.2,5.2,r);
  vec2 v=vec2(-q.y,q.x)/r;                         // the side coming at you is brighter
  float dop=1.+.62*dot(v,-rd.xz);dop=dop*dop*dop;
  float heat=pow(3./r,1.7);
  vec3 c=mix(vec3(.42,.05,.12),vec3(1.,.36,.07),smoothstep(.12,.5,heat));
  c=mix(c,vec3(1.,.84,.56),smoothstep(.45,1.05,heat*(.6+n*.7)));
  return c*edge*rings*(.25+n*1.5)*dop*(1.+uGulp*2.2);
}
void main(){
  if(hidden()){gl_FragColor=vec4(0.);return;}
  vec2 uv=bend(frame())-uC;uv/=uZoom;
  float dist=mix(17.,1.7,pow(uP,.88));
  float el=mix(.17,.42,uP)+.035*sin(uT*.21);
  uv*=rot(-.32+uP*.9+.05*sin(uT*.16));
  vec3 ro=dist*vec3(0.,sin(el),-cos(el));
  vec3 f=normalize(-ro),s=normalize(cross(vec3(0,1,0),f)),u=cross(f,s);
  vec3 rd=normalize(f*1.25+uv.x*s+uv.y*u),p=ro,d=rd;
  vec3 L=cross(p,d);float h2=dot(L,L);
  vec3 col=vec3(0);float through=1.;bool gone=false;
  for(int i=0;i<110;i++){
    float r=length(p);
    if(r<1.){gone=true;break;}
    if(r>21.&&dot(p,d)>0.)break;
    float st=clamp(r*.11,.04,1.4);
    vec3 a=-1.5*h2*p/(r*r*r*r*r);
    vec3 dn=d+a*st,pn=p+dn*st;
    if(p.y*pn.y<0.){
      vec3 x=mix(p,pn,p.y/(p.y-pn.y));float xr=length(x.xz);
      if(xr>2.4&&xr<9.3){vec3 k=disk(x.xz,xr,normalize(dn));col+=k*through;through*=1.-clamp(max(k.r,k.g)*.75,0.,.86);}
    }
    p=pn;d=dn;
  }
  if(!gone){
    d=normalize(d);
    vec2 sky=vec2(atan(d.x,d.z)*1.2,d.y*1.6);
    float neb=fbm(sky*1.7+4.);
    vec3 bg=stars(sky,.13)*1.1+mix(vec3(.012,.008,.03),vec3(.16,.045,.10),smoothstep(.45,.95,neb))+vec3(.02,.03,.08)*fbm(sky*3.);
    col+=bg*through*smoothstep(1.02,.75,uP);
  }
  col=col/(1.+col*.34);
  put(col*smoothstep(1.,.86,uP));
}`;

// Scrolling is what carries you down the throat.
export const WORMHOLE = HEAD + `
void main(){
  if(hidden()){gl_FragColor=vec4(0.);return;}
  vec2 uv=bend(frame());
  vec2 c0=.10*vec2(sin(uP*9.+uT*.11),cos(uP*7.+uT*.09))+uM*.05;
  uv-=c0;uv*=1./uZoom;
  float r=length(uv)+1e-4,z=.32/r;
  uv+=.05*z*vec2(sin(z*.7+uP*20.),cos(z*.6-uP*16.))*smoothstep(.02,.5,r);
  r=length(uv)+1e-4;z=.32/r;
  float a=atan(uv.y,uv.x),depth=z+uP*34.+uT*.55;
  float tw=a+depth*.22;
  vec2 ring=vec2(cos(tw),sin(tw));
  float n=fbm(ring*2.4+vec2(depth*.9,-depth*.5));
  float w=fbm(ring*5.+vec2(-depth*.4,depth*1.7)+n*2.);
  float flat_=floor(n*8.)/8.;
  float hue=.5+.5*sin(depth*.35+a);
  vec3 ca=mix(vec3(.05,.16,.42),vec3(.24,.10,.52),hue);
  vec3 cb=mix(vec3(.35,.86,1.),vec3(.74,.50,1.),hue);
  vec3 col=ca*(.25+flat_*1.1);
  float vein=smoothstep(.055,.0,abs(w-.5));                    // thin bright filaments
  col+=cb*vein*.62;
  float hoop=smoothstep(.93,1.,sin(depth*3.2+n*3.));           // the grid of bent space
  float spoke=smoothstep(.985,1.,abs(cos(tw*6.)));
  col+=cb*(hoop*.24+spoke*.14);
  col*=smoothstep(.02,.42,r)*(1.-smoothstep(.55,1.35,r)*.45);
  // the way out, always a little closer
  float mouth=uMouth;
  vec3 out_=stars(uv*2.3/mouth*.12+3.,.3)*1.2+vec3(.62,.84,1.)*exp(-r*r/(mouth*mouth)*.8)*.9;
  col=mix(col,out_,smoothstep(mouth*1.25,mouth*.8,r));
  col+=vec3(.45,.75,1.)*mouth*.05/(abs(r-mouth)+.012);
  put(col);
}`;

// A pulsar: twenty kilometres across, field lines you could hang washing on, and two beams that sweep past.
export const NEUTRON = HEAD + `
uniform vec4 uPair;     // how far a second star has joined, their separation, the angle of the orbit, the aftermath
vec3 crust(vec2 p,float R,float turn){
  float r=length(p),z=sqrt(max(0.,1.-r*r/(R*R)));float g=fbm(p/R*5.+vec2(turn,3.));
  return (mix(vec3(.12,.42,1.25),vec3(.95,1.35,1.9),z*.75+(g-.5)*.9))*(.82+.18*floor(g*6.)/6.);
}
float field(vec2 q,vec2 ax){
  float r=length(q),c=dot(q,ax)/r,s2=max(1.-c*c,.0008);
  float L=log(r/s2)*2.4;float w=abs(fract(L-uT*.05)-.5);
  return smoothstep(.055,.0,.5-w)*smoothstep(.1,.45,s2);
}
void main(){
  vec2 uv=bend(frame());
  vec2 bg=uv;uv-=uC;uv/=uZoom*mix(.86,1.22,uP);
  // two dead stars losing height as they stir space itself
  float pr=uPair.x;vec2 mid=uv,far2=vec2(9.);float er=length(mid)+1e-4,wv=0.,amp=0.;
  if(pr>0.){
    vec2 orb=uPair.y*.5*vec2(cos(uPair.z),sin(uPair.z)*.6);orb*=rot(.3);
    float pull=.28*smoothstep(.36,.14,uPair.y)*smoothstep(0.,.1,uPair.y);vec2 ln=normalize(orb+1e-5);
    uv-=orb*pr;far2=mid+orb*(2.-pr);
    uv-=ln*dot(uv,ln)*pull;far2-=ln*dot(far2,ln)*pull;
    amp=pr*min(1.,.17/(uPair.y+.08))*(1.-smoothstep(0.,.25,uPair.w));
    wv=cos(2.*(atan(mid.y,mid.x)-uPair.z)+er*8./(uPair.y+.16));
    bg+=mid/er*wv*amp*.045*smoothstep(.06,.3,er);
  }
  float R=.115,r=length(uv)+1e-4;
  float ph=uT*1.7;                                   // one turn in under four seconds: gentle on the eyes
  vec3 ax3=vec3(sin(.62)*cos(ph),cos(.62),sin(.62)*sin(ph));
  ax3.xy*=rot(.38);
  vec2 ax=normalize(ax3.xy);float flatn=length(ax3.xy),toward=ax3.z;
  vec2 lens=bg-(uv/r)*.012*smoothstep(1.2,.1,r)/(r+.05);
  float neb=fbm(lens*2.1+vec2(2.,uT*.01));
  vec3 col=stars(lens*1.1+9.,.15)+mix(vec3(.008,.014,.05),vec3(.05,.10,.30),smoothstep(.35,.9,neb));
  float shell=fbm(uv*3.+vec2(0.,uT*.03));            // what is left of the star that died here
  float sr=abs(r-.98-(shell-.5)*.5);
  col+=mix(vec3(.55,.12,.32),vec3(.18,.42,.9),shell)*exp(-sr*sr*16.)*.42*floor(shell*7.+.5)/5.;
  float fl=field(uv,ax);
  col+=(1.-pr)*vec3(.32,.58,1.)*fl*.5*exp(-r*1.7)*smoothstep(R,R*1.6,r);
  // beams
  float al=dot(uv,ax),ac=abs(dot(uv,vec2(-ax.y,ax.x)));
  float wid=.012+abs(al)*.115;
  float beam=exp(-ac*ac/(wid*wid))*exp(-r*.62/max(flatn,.35));
  float core=exp(-ac*ac/(wid*wid*.09))*exp(-r*1.1);
  float near=al*toward>0.?1.25:.6;
  float streak=.72+.28*sin(abs(al)*46.-uT*9.);
  col+=(vec3(.30,.56,1.)*beam*.85+vec3(.9,.96,1.)*core*.75)*near*streak*smoothstep(R*.7,R*1.2,r)*(1.-pr);
  // the star
  float z=sqrt(max(0.,1.-r*r/(R*R)));vec3 n=vec3(uv/R,z);
  float cap=pow(max(dot(n,ax3),0.),7.)+pow(max(dot(n,-ax3),0.),7.);
  float g=fbm(n.xy*5.+vec2(uT*.4,0.));
  vec3 face=mix(vec3(.12,.42,1.25),vec3(.95,1.35,1.9),z*.75+(g-.5)*.9)+vec3(1.4)*cap;
  face*=.82+.18*floor(g*6.)/6.;
  col=mix(col,face,smoothstep(R,R*.965,r));
  col+=vec3(.42,.66,1.)*.020/(r-R*.62+.02)*step(R*.9,r);
  col+=vec3(.55,.75,1.)*pow(abs(toward),9.)*.10*exp(-r*1.3)*(1.-pr);
  if(pr>0.){
    // crests of the wave, winding outward
    float crest=pow(.5+.5*wv,7.);
    col+=mix(vec3(.30,.50,1.),vec3(.75,.88,1.),crest)*crest*amp*.55*exp(-er*1.1)*smoothstep(.14,.34,er);
    float r2=length(far2)+1e-4;
    col=mix(col,crust(far2,R*.94,uT*.3)*vec3(.95,.92,1.05),smoothstep(R*.94,R*.905,r2));
    col+=vec3(.52,.62,1.)*.020/(r2-R*.58+.02)*step(R*.85,r2);
    // and what is thrown out: the gold in every ring came from a night like this
    float w=uPair.w;
    if(w>0.){
      float n=fbm(mid*4.+vec2(w*2.,uT*.05)),front=er-w*1.7;
      col+=vec3(.7,.86,1.)*exp(-front*front*150.)*(1.-w)*.6;
      float body=er/(.10+w*.85)+(n-.5)*.9;
      col+=mix(vec3(1.,.42,.12),vec3(1.,.84,.50),smoothstep(.35,.75,n))*exp(-body*body*1.6)*smoothstep(0.,.12,w)*(1.-w*w)*.72;
    }
  }
  put(col);
}`;

// Everything, from one point. uP runs from the last dark moment to a young sky full of galaxies.
export const BIGBANG = HEAD + `
uniform float uAge;     // how long you have stood still while space kept growing
void main(){
  vec2 uv=bend(frame());vec2 q=(uv-uC)/uZoom;
  float r=length(q)+1e-4,a=atan(q.y,q.x);
  float boom=smoothstep(.16,.62,uP),old=smoothstep(.45,1.,uP);
  vec3 col=vec3(0);
  // before: a point that cannot sit still
  float shake=1.+.35*sin(uT*9.)*sin(uT*5.3);
  float pre=smoothstep(.0,.05,uP)*(1.-smoothstep(.16,.24,uP));
  col+=vec3(1.,.86,.66)*pre*(.0016+.004*smoothstep(.08,.2,uP))*shake/(r*r+.0006);
  float rays=pow(vn(vec2(a*9.,uT*.7)),3.);
  col+=vec3(1.,.55,.28)*pre*rays*.05/(r+.03)*smoothstep(.08,.2,uP);
  if(boom>0.){
    float R=pow(boom,.75)*2.3;                       // the front
    vec2 dir=q/r;
    float x=r/R;
    float n=fbm(dir*3.1+vec2(log(r+.05)*1.6-uT*.03-boom*1.5,boom*2.));
    float m=fbm(q*2.6/(.35+boom)+n*2.2+uT*.02);
    float stepn=mix(m,floor(m*8.+.5)/8.,.6);
    float fil=smoothstep(.09,.0,abs(m-.5));
    vec3 hot=mix(vec3(1.,.52,.20),vec3(1.,.93,.78),stepn);
    vec3 mid=mix(vec3(.55,.09,.26),vec3(1.,.50,.30),stepn);
    vec3 cool=mix(vec3(.045,.025,.11),vec3(.46,.13,.34),smoothstep(.32,.85,stepn));
    vec3 k=mix(hot,mid,smoothstep(.15,.6,boom));k=mix(k,cool,old);
    k+=mix(vec3(1.,.8,.5),vec3(1.,.52,.42),old)*fil*mix(.9,.30,old);
    float inside=smoothstep(1.05,.9,x+(n-.5)*.35);
    float front=exp(-pow((x-1.)*7.,2.))*(1.-old);
    col=mix(col,k,inside);
    col+=vec3(1.,.82,.58)*front*1.1;
    col+=stars(q*(1.9-boom*.7)+5.,.20)*old*1.15;
    // young galaxies
    float grown=1.+uAge*1.3,red=uAge*smoothstep(.1,1.1,r);vec2 g=q*(3.4-boom*1.3)/grown+2.;vec2 id=floor(g),f=(fract(g)-.5)*grown;float h=h21(id+4.);
    if(h>.72){f-=(vec2(h21(id),h21(id+2.))-.5)*.4*grown;f*=rot(h*40.);f.y*=2.2+h*2.;
      float gr=length(f),ga=atan(f.y,f.x);
      col+=mix(mix(vec3(1.,.75,.5),vec3(.7,.8,1.),h21(id+9.)),vec3(1.05,.20,.10),red)*(1.-red*.35)*old*(exp(-gr*26.)*1.3+exp(-gr*9.)*.35*(.5+.5*sin(ga*2.+log(gr+.01)*5.+uT*.12)));}
    col+=vec3(1.,.70,.42)*mix(.5,.075,old)*boom/(r+.12);
  }
  float flash=smoothstep(.17,.25,uP)*(1.-smoothstep(.27,.46,uP));
  col=mix(col,vec3(1.,.95,.86),flash*.74*smoothstep(2.2,.0,r-uP*4.+.6));
  put(col/(1.+max(col-.7,0.)*.4));
}`;

// The oldest light there is: the moment the fog cleared, when everywhere was almost, but not quite, the same.
export const FIRSTLIGHT = HEAD + FIELD + `
uniform vec2 uSeed;     // decided by the throw
void main(){
  vec2 q=(bend(frame())-uC)/uZoom;
  float d=lumps(q+uSeed)/1.12,big=d;
  // finer grain that later smooths away
  d+=(fbm(q*17.+3.+uSeed)-.47)*2.6+(fbm(q*41.+9.+uSeed)-.47)*1.1;
  float seen=smoothstep(.04,.34,uP),x=.5+d*.23*mix(.12,1.,seen);
  x=mix(x,floor(x*11.+.5)/11.,.5);
  vec3 c=mix(vec3(.05,.10,.42),vec3(.16,.42,.86),smoothstep(.05,.32,x));
  c=mix(c,vec3(.98,.93,.80),smoothstep(.30,.52,x));
  c=mix(c,vec3(1.,.55,.16),smoothstep(.54,.72,x));
  c=mix(c,vec3(.62,.10,.07),smoothstep(.76,.98,x));
  c=mix(vec3(1.,.90,.74)*1.05,c*.80,seen);           // still glowing hot when it is let go
  // the dark ages: only the denser specks keep any warmth
  float night=smoothstep(.42,.66,uP);
  c=mix(c,vec3(1.,.50,.18)*smoothstep(.5,2.2,big)*.8,night);
  c*=1.-.35*smoothstep(.4,1.3,length(frame()));
  put(c);
}`;

// A die of black glass with a small universe in it. Before it lands it is every throw at once.
export const DICE = HEAD + `
uniform mat3 uR,uV;uniform vec3 uPos,uEye;
uniform vec4 uAct;      // glass, the other possibilities, table, slits
uniform vec3 uHit;      // age and force of the last knock, and how close the camera is
uniform float uPeek;
uniform vec2 uCrack;    // how badly cracked, and how long since it gave way (-1: it has not)
float pips(vec2 p,float n){                          // distance to the nearest spot
  float d=9.;const float a=.24;
  if(mod(n,2.)>.5)d=length(p);
  if(n>1.5)d=min(d,min(length(p-a),length(p+a)));
  if(n>3.5)d=min(d,min(length(p-vec2(a,-a)),length(p-vec2(-a,a))));
  if(n>5.5)d=min(d,min(length(p-vec2(a,0.)),length(p+vec2(a,0.))));
  return d;
}
float spot(vec3 p){
  vec3 q=abs(p);
  if(q.y>=q.x&&q.y>=q.z)return pips(p.xz,p.y>0.?1.:6.);
  if(q.x>=q.z)return pips(p.yz,p.x>0.?2.:5.);
  return pips(p.xy,p.z>0.?3.:4.);
}
float solid(vec3 p){
  vec3 q=abs(p),w=q-.405;float d=length(max(w,0.))+min(max(w.x,max(w.y,w.z)),0.)-.095;
  float m=max(q.x,max(q.y,q.z));
  return max(d,.095-length(vec2(spot(p),m-.525)));
}
vec3 around(vec3 d){                                 // what there is to reflect
  vec3 c=mix(vec3(.015,.012,.04),vec3(.10,.05,.20),smoothstep(-.6,.9,d.y));
  c+=vec3(1.,.62,.30)*2.6*smoothstep(.10,.0,abs(d.y-.42-.25*d.x))*smoothstep(-.2,.7,d.x-d.z*.3);
  c+=vec3(.30,.55,1.)*2.2*smoothstep(.14,.0,abs(d.x+.62+.2*d.y))*smoothstep(-.5,.5,d.y+.2);
  c+=vec3(.85,.40,1.)*.9*pow(max(dot(d,normalize(vec3(.2,-.5,.8))),0.),6.);
  return c+stars(vec2(atan(d.x,d.z)*1.3,d.y*1.7),.16)*.8;
}
vec3 inside(vec3 p,vec3 d){                          // the galaxy it carries
  vec3 iv=1./(d+sign(d)*1e-4),far=(sign(d)*.47-p)*iv;float t=max(min(far.x,min(far.y,far.z)),0.);
  vec3 c=vec3(0);float st=t/9.;
  for(int i=0;i<9;i++){
    vec3 q=p+d*st*(float(i)+h21(gl_FragCoord.xy+float(i)));q.yz*=rot(.6);q.xy*=rot(.35);
    float r=length(q.xz),a=atan(q.z,q.x),arm=.5+.5*cos(2.*a+log(r+.03)*5.5-uT*.7);
    float thick=exp(-abs(q.y)*(16.+r*20.))*smoothstep(.5,.12,r);
    c+=(mix(vec3(1.,.72,.40),mix(vec3(.85,.28,.60),vec3(.32,.50,1.),smoothstep(.12,.42,r)),smoothstep(.02,.16,r))*thick*(.12+arm*arm*1.25)
       +vec3(1.,.80,.52)*exp(-dot(q,q)*210.)*1.5)*st*4.6;
  }
  vec3 e=p+d*t;float s=spot(e);
  c+=vec3(1.,.62,.30)*(exp(-s*s*260.)*.26);           // spots on the far side, through the glass
  vec3 k=abs(e);float mn=k.x+k.y+k.z-max(k.x,max(k.y,k.z))-min(k.x,min(k.y,k.z));
  return c+vec3(.45,.55,1.)*exp(-(.47-mn)*34.)*.38;
}
#if defined(CRACKS)||defined(BURST)
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h13(p),h13(p+17.1),h13(p+41.7));}
#endif
#ifdef CRACKS
vec3 cracks(vec3 p){                                 // light, getting out
  vec3 q=p*3.1+7.,i=floor(q),f=fract(q);float a=9.,b=9.,id=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z)),o=g+h33(i+g)-f;float d=dot(o,o);if(d<a){b=a;a=d;id=h13(i+g+3.);}else if(d<b)b=d;}
  float e=sqrt(b)-sqrt(a),m=smoothstep(0.,.3,uCrack.x*1.35-id);
  return (vec3(1.,.80,.50)*exp(-e*70.)*3.2+vec3(1.,.42,.14)*exp(-e*11.)*.55*uCrack.x)*m*(.8+.2*sin(uT*7.+id*9.));
}
#endif
#ifdef BURST
vec4 piece(vec3 p,float e,out vec3 was){             // one of 27, on its way out
  float s=1./3.,S=s*(1.+e);vec3 id=clamp(floor(p/S+.5),-1.,1.),l=p-id*S,h=h33(id+5.),w=S*.5-l*sign(l);
  w+=9.*step(.5,abs(id))*step(0.,l*id);
  float wall=min(w.x,min(w.y,w.z));l-=(h-.5)*.16*e*s;
  float k=min(e,1.6);l.xy*=rot((h.x-.5)*3.*k+uCrack.y*(h.y-.5)*.35);l.yz*=rot((h.z-.5)*3.*k+uCrack.y*(h.x-.5)*.35);
  was=l+id*s;vec3 b=abs(l)-s*.5+.003;float d=max(max(b.x,max(b.y,b.z)),dot(l,normalize(h-.5))-.085);
  if(d<.12)d=max(d,solid(was));
  if(dot(id,id)<.5)d=9.;                             // the middle one was never glass
  return vec4(d,wall,0.,0.);
}
vec4 burst(vec3 ro,vec3 rd,out float glow){
  vec3 o=(ro-uPos)*uR,d=rd*uR,was;float e=1.5*(1.-exp(-uCrack.y*1.6))+uCrack.y*.03,B=.92*(1.+e),b=dot(o,d),cc=dot(o,o)-b*b,h=B*B-cc;
  glow=1./(cc*60.+.16);
  if(h<0.)return vec4(0);
  h=sqrt(h);float t=max(-b-h,0.),end=-b+h,near=9.,tn=t,cover=1.,px=.62/min(uRes.x,uRes.y)/uZoom;bool hit=false;
  for(int i=0;i<76;i++){vec4 s=piece(o+d*t,e,was);if(s.x<.0011){hit=true;break;}if(s.x/max(t,.01)<near){near=s.x/max(t,.01);tn=t;}t+=min(s.x,max(s.y,0.)+.012);if(t>end)break;}
  if(!hit){cover=1.-near/px;if(cover<=0.)return vec4(0);t=tn;}
  if(t<-b)glow*=1.-.75*cover;
  vec3 p=o+d*t,w2;vec3 n=vec3(0);
  for(int i=0;i<4;i++){vec3 k=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);n+=k*piece(p+k*.0015,e,w2).x;}
  n=normalize(n);
  n=normalize(n+(vec3(vn(was.yz*31.),vn(was.zx*31.+5.),vn(was.xy*31.+9.))-.5)*.30*smoothstep(.492,.47,max(abs(was.x),max(abs(was.y),abs(was.z)))));
  float m=max(abs(was.x),max(abs(was.y),abs(was.z))),fr=.06+.94*pow(1.-max(dot(n,-d),0.),4.),raw=smoothstep(.492,.47,m)*step(.105,spot(was)+step(m,.40));
  float lit=pow(max(dot(n,normalize(-p)),0.),2.)/(.22+dot(p,p)*2.6);
  vec3 c=around(uR*reflect(d,n))*(fr*1.4+.16)+vec3(1.,.56,.24)*lit*.34+vec3(.012,.008,.03);
  vec3 thru=refract(d,n,.68);c+=inside(was*.9,thru)*.8;
  c+=vec3(1.,.74,.45)*pow(max(dot(reflect(d,n),normalize(-p)),0.),14.)*.8;
  c=mix(c,c.bgr*vec3(.7,.75,1.1),raw*.75);
  c+=raw*vec3(1.,.38,.12)*(.012+1.6*exp(-uCrack.y*.9));
  if(spot(was)<.10&&m>.38)c+=vec3(1.,.62,.30)*exp(-pow((spot(was)-.093)*60.,2.))*.9;
  return vec4(c,cover);
}
vec4 die(vec3 ro,vec3 rd,bool plain){return vec4(0);}
#else
vec4 die(vec3 ro,vec3 rd,bool plain){
  vec3 o=(ro-uPos)*uR,d=rd*uR;float b=dot(o,d),h=b*b-dot(o,o)+.76;
  if(h<0.)return vec4(0);
  float t=max(-b-sqrt(h),0.),end=-b+sqrt(h),near=9.,tn=t,cover=1.,px=.62/min(uRes.x,uRes.y)/uZoom;bool hit=false;
  for(int i=0;i<60;i++){float s=solid(o+d*t);if(s<.0007){hit=true;break;}if(s/t<near){near=s/t;tn=t;}t+=s*.92;if(t>end)break;}
  if(!hit){cover=1.-near/px;if(cover<=0.)return vec4(0);t=tn;}   // a soft pixel at the rim
  vec3 p=o+d*t,n=vec3(0);
  for(int i=0;i<4;i++){vec3 e=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);n+=e*solid(p+e*.0012);}
  n=normalize(n);
  float fr=.045+.955*pow(1.-max(dot(n,-d),0.),5.),s=spot(p),m=max(abs(p.x),max(abs(p.y),abs(p.z)));
  vec3 c=around(uR*reflect(d,n))*fr;
  if(m<.4925&&s<.093){                               // a well, with one star at the bottom of it
    float w=s/.093;c*=.25;
    c+=vec3(1.,.55,.22)*(smoothstep(.72,1.,w)*.9*(1.-smoothstep(.55,.95,uHit.z)*.8)+exp(-w*w*30.)*.8*(1.-uHit.z*.55)+exp(-w*w*900.)*3.);
#ifdef CRACKS
    c+=cracks(p);
#endif
    return vec4(c,cover);
  }
#ifdef CRACKS
  c+=cracks(p);
#endif
  if(!plain){
    vec3 r1=refract(d,n,.70),r2=refract(d,n,.665),r3=refract(d,n,.63);
    vec3 v=inside(p,r2);
    c+=(v+vec3(around(uR*r1).r,around(uR*r2).g,around(uR*r3).b)*.13)*(1.-fr);
    c+=vec3(1.,.66,.36)*exp(-max(s-.093,0.)*46.)*.42;
  }else c+=inside(p,refract(d,n,.665))*.7;
  return vec4(c,cover);
}
#endif
void main(){
  if(hidden()){gl_FragColor=vec4(0.);return;}
  vec2 sc=(bend(frame())-uC)/uZoom;vec3 col=vec3(0);
  vec3 rd=normalize(uV*vec3(sc,1.5)),ro=uEye;
  float neb=fbm(rd.xy*2.4+vec2(uT*.01,4.));
  col=stars(rd.xy*1.5+2.,.12)*.8+mix(vec3(.004,.004,.012),vec3(.07,.03,.14),smoothstep(.4,.95,neb));
  if(uAct.z>.002&&rd.y<0.){                          // a table made of nothing but ripples
    float t=(-1.05-ro.y)/rd.y;vec3 p=ro+rd*t;float r=length(p.xz-uPos.xz);
    float wave=0.,ag=uHit.x;
    float front=(r-.3-ag*2.6);wave=sin(front*26.)*exp(-front*front*5.)*uHit.y*exp(-ag*1.1);
    float calm=sin(length(p.xz-vec2(1.4,.6))*17.-uT*1.6)+sin(length(p.xz+vec2(1.2,-.5))*17.-uT*1.6);
    vec3 n=normalize(vec3(p.x*(wave*.30+calm*.006)/max(r,.2),1.,p.z*(wave*.30+calm*.006)/max(r,.2)));
    vec3 rr=reflect(rd,n);
    vec3 c=around(rr)*.12*exp(-r*.25);
    vec4 k=die(p+vec3(0.,.002,0.),rr,true);c+=k.rgb*k.a*.55*exp(-max(uPos.y+.6,0.)*.5);
    c+=mix(vec3(.30,.40,1.),vec3(1.,.62,.32),smoothstep(0.,1.,wave))*max(wave,0.)*1.5;
    c+=vec3(.25,.30,.75)*pow(max(calm*.5,0.),5.)*.20*exp(-r*.55);
    c*=1.-.75*exp(-r*r*5.)*smoothstep(.5,0.,uPos.y+.55);
    col=mix(col,c,uAct.z*exp(-max(t-5.,0.)*.12));
  }
#if !defined(CRACKS)&&!defined(BURST)
  if(uAct.y>.002){                                   // every way it could still fall
    for(int i=0;i<6;i++){
      float k=float(i),w=uT*(.23+.05*k)+k*1.7;
      vec3 o=(ro-uPos-.10*uAct.y*vec3(sin(w*1.3+k),cos(w*1.1),sin(w)))*uR,d=rd*uR;
      mat2 a=rot(w+k),b=rot(w*.7+k*2.1);o.xy*=a;d.xy*=a;o.yz*=b;d.yz*=b;
      float big=.5*(1.05+.09*k);vec3 iv=1./(d+sign(d)*1e-5),A=(-sign(d)*big-o)*iv,B=(sign(d)*big-o)*iv;
      float t0=max(A.x,max(A.y,A.z)),t1=min(B.x,min(B.y,B.z));
      if(t0<t1&&t0>0.){
        vec3 q=abs(o+d*t0)/big,z=abs(o+d*t1)/big;
        float e0=q.x+q.y+q.z-1.-min(q.x,min(q.y,q.z)),e1=z.x+z.y+z.z-1.-min(z.x,min(z.y,z.z));
        vec3 hue=.5+.5*cos(6.283*(k/6.+vec3(.0,.33,.67))+uT*.3);
        float fl=.35+.65*pow(.5+.5*sin(uT*1.3+k*2.4),2.);
        float s=spot((o+d*t0)/(big*2.));
        col+=hue*uAct.y*fl*(exp(-(1.-e0)*46.)*.85+exp(-(1.-e1)*46.)*.35+smoothstep(.10,.08,s)*.10);
      }
    }
  }
#endif
#ifndef BURST
  if(uAct.x>.002){vec4 k=die(ro,rd,false);col=mix(col,k.rgb,k.a*uAct.x);}
#else
  if(uAct.x>.002){
    float g,a=uCrack.y;vec4 k=burst(ro,rd,g);col=mix(col,k.rgb,k.a*uAct.x);
    float ring=exp(-pow((length(sc)-a*1.3)*8.,2.))*exp(-a*1.6);
    col+=uAct.x*(vec3(1.,.72,.42)*g*(.32+1.4*exp(-a*1.3))+vec3(1.,.86,.66)*exp(-a*4.5)*2.2+vec3(.6,.7,1.)*ring*.9);
  }
#endif
#if !defined(CRACKS)&&!defined(BURST)
  if(uAct.w>.002){                                   // one wave, two openings
    float a=HALF,top=TOP,line=LINE,k=KAY;vec3 c=vec3(0);
    float r1=length(sc-vec2(a,top)),r2=length(sc-vec2(-a,top)),drop=(top-sc.y)/(top-line);
    float w1=cos(k*r1-uT*9.),w2=cos(k*r2-uT*9.);
    if(sc.y<top&&sc.y>line){
      float env=exp(-pow(sc.x/(.05+WIDE*drop),2.))*(.35+.65/(1.+drop*2.));
      float fan=pow(cos(k*(r1-r2)*.5),2.),both=.5+.25*(w1+w2);
      vec3 calm=mix(vec3(.10,.22,.85),vec3(.55,.90,1.),both*fan)*(fan*(.25+1.1*both*both));
      float g1=exp(-pow((sc.x-a-.055*drop)/(.02+.075*drop),2.)),g2=exp(-pow((sc.x+a+.055*drop)/(.02+.075*drop),2.));
      vec3 split=vec3(.52,.38,1.)*g1*(.35+.5*(w1*.5+.5))+vec3(1.,.52,.22)*g2*(.35+.5*(w2*.5+.5));
      c+=mix(calm*env,split*.8,uPeek);
    }
    if(sc.y>=top)c+=vec3(.16,.34,.95)*(.5+.5*cos(k*(top-sc.y)*1.+uT*-9.))*exp(-pow(sc.x/.30,2.))*smoothstep(top+.16,top,sc.y)*.7;
    float gap=min(abs(sc.x-a),abs(sc.x+a)),wall=smoothstep(.006,.0025,abs(sc.y-top))*smoothstep(.62,.5,abs(sc.x));
    c+=vec3(.75,.85,1.)*wall*smoothstep(.012,.016,gap)*.9;
    c+=vec3(.6,.85,1.)*.0016/(min(r1,r2)*min(r1,r2)+.0016)*.8;
    c+=vec3(.40,.62,1.)*smoothstep(.004,.001,abs(sc.y-line))*smoothstep(.62,.45,abs(sc.x))*.5;
    // someone is watching
    float eye=min(abs(r1-.045),abs(r2-.045));c+=vec3(1.,.72,.42)*smoothstep(.006,.001,eye)*uPeek;
    col=mix(col,col*.35+c,uAct.w);
  }
#endif
  put(col/(1.+max(col-.8,0.)*.45));
}`.replace(/HALF|TOP|LINE|KAY|WIDE/g, (m) => ({ HALF: SLIT.half, TOP: SLIT.top, LINE: SLIT.line, KAY: SLIT.k, WIDE: SLIT.wide })[m].toFixed(4));
