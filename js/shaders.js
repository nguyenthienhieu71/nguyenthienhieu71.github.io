// The four places the page falls through, each one a fragment shader.
// They share the same stars, the same noise and the same two toys:
// the pointer is a small mass that bends the light behind it, and a click sends out a gravitational wave.

export const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const HEAD = `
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
vec2 frame(){return (gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);}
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
float field(vec2 q,vec2 ax){
  float r=length(q),c=dot(q,ax)/r,s2=max(1.-c*c,.0008);
  float L=log(r/s2)*2.4;float w=abs(fract(L-uT*.05)-.5);
  return smoothstep(.055,.0,.5-w)*smoothstep(.1,.45,s2);
}
void main(){
  vec2 uv=bend(frame());
  vec2 bg=uv;uv-=uC;uv/=uZoom*mix(.86,1.22,uP);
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
  col+=vec3(.32,.58,1.)*fl*.5*exp(-r*1.7)*smoothstep(R,R*1.6,r);
  // beams
  float al=dot(uv,ax),ac=abs(dot(uv,vec2(-ax.y,ax.x)));
  float wid=.012+abs(al)*.115;
  float beam=exp(-ac*ac/(wid*wid))*exp(-r*.62/max(flatn,.35));
  float core=exp(-ac*ac/(wid*wid*.09))*exp(-r*1.1);
  float near=al*toward>0.?1.25:.6;
  float streak=.72+.28*sin(abs(al)*46.-uT*9.);
  col+=(vec3(.30,.56,1.)*beam*.85+vec3(.9,.96,1.)*core*.75)*near*streak*smoothstep(R*.7,R*1.2,r);
  // the star
  float z=sqrt(max(0.,1.-r*r/(R*R)));vec3 n=vec3(uv/R,z);
  float cap=pow(max(dot(n,ax3),0.),7.)+pow(max(dot(n,-ax3),0.),7.);
  float g=fbm(n.xy*5.+vec2(uT*.4,0.));
  vec3 face=mix(vec3(.12,.42,1.25),vec3(.95,1.35,1.9),z*.75+(g-.5)*.9)+vec3(1.4)*cap;
  face*=.82+.18*floor(g*6.)/6.;
  col=mix(col,face,smoothstep(R,R*.965,r));
  col+=vec3(.42,.66,1.)*.020/(r-R*.62+.02)*step(R*.9,r);
  col+=vec3(.55,.75,1.)*pow(abs(toward),9.)*.10*exp(-r*1.3);
  put(col);
}`;

// Everything, from one point. uP runs from the last dark moment to a young sky full of galaxies.
export const BIGBANG = HEAD + `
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
    vec2 g=q*(3.4-boom*1.3)+2.;vec2 id=floor(g),f=fract(g)-.5;float h=h21(id+4.);
    if(h>.72){f-=(vec2(h21(id),h21(id+2.))-.5)*.4;f*=rot(h*40.);f.y*=2.2+h*2.;
      float gr=length(f),ga=atan(f.y,f.x);
      col+=mix(vec3(1.,.75,.5),vec3(.7,.8,1.),h21(id+9.))*old*(exp(-gr*26.)*1.3+exp(-gr*9.)*.35*(.5+.5*sin(ga*2.+log(gr+.01)*5.+uT*.12)));}
    col+=vec3(1.,.70,.42)*mix(.5,.075,old)*boom/(r+.12);
  }
  float flash=smoothstep(.17,.25,uP)*(1.-smoothstep(.27,.46,uP));
  col=mix(col,vec3(1.,.95,.86),flash*.74*smoothstep(2.2,.0,r-uP*4.+.6));
  put(col/(1.+max(col-.7,0.)*.4));
}`;
