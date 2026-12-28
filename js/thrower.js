// What is left when the die has had enough: five scenes, each one the outside of the one before,
// until the outermost turns out to be the innermost.
import { TOOLS } from './worlds.js';

export const COMMON = TOOLS + `
uniform sampler2D uFig;
vec3 dir3(float s){float z=h21(vec2(s,1.7))*2.-1.,a=h21(vec2(s,9.1))*6.2831,q=sqrt(1.-z*z);return vec3(q*cos(a),z,q*sin(a));}
vec4 fig(vec2 q){vec2 a=abs(q);return a.x<.498&&a.y<.498?texture2D(uFig,vec2(.5+q.x,.5-q.y)):vec4(0);}

float pip(vec2 p,float n){
  float d=9.;const float a=.24;
  if(mod(n,2.)>.5)d=length(p);
  if(n>1.5)d=min(d,min(length(p-a),length(p+a)));
  if(n>3.5)d=min(d,min(length(p-vec2(a,-a)),length(p-vec2(-a,a))));
  if(n>5.5)d=min(d,min(length(p-vec2(a,0.)),length(p+vec2(a,0.))));
  return d;
}
float dots(vec3 p){vec3 q=abs(p);
  if(q.y>=q.x&&q.y>=q.z)return pip(p.xz,p.y>0.?1.:6.);
  if(q.x>=q.z)return pip(p.yz,p.x>0.?2.:5.);
  return pip(p.xy,p.z>0.?3.:4.);}
`;

// two programs rather than one, so that both are ready in half the time
export const OUTWARD = COMMON + `
/* 1. a galaxy that used to be inside, and the glass that used to be around it */
vec3 galaxy(vec3 ro,vec3 rd){
  float a0=(-.34-ro.y)/rd.y,a1=(.34-ro.y)/rd.y,t0=max(min(a0,a1),.05),t1=min(max(a0,a1),9.);
  if(t1<=t0)return vec3(0);
  float st=(t1-t0)/38.,t=t0+st*h21(gl_FragCoord.xy+fract(uT)),tr=1.;vec3 c=vec3(0);
  for(int i=0;i<38;i++){
    vec3 p=ro+rd*t;float r=length(p.xz);
    if(r<3.1){
      float a=atan(p.z,p.x),w=2.*a+log(r+.06)*5.2-uT*.10,arm=pow(.5+.5*cos(w),2.2),lane=pow(.5+.5*cos(w+.9),6.);
      vec3 q=vec3(p.xz*rot(uT*.05),p.y*3.);float n=n3(q*4.2),m=n3(q*11.+7.);
      float disc=exp(-abs(p.y)*(13.+r*4.))*exp(-r*1.05)*smoothstep(3.1,2.2,r),d=disc*(.10+arm*(.35+1.5*n*n)+.5*m*m*arm);
      float bulge=exp(-dot(p*vec3(1.,1.9,1.),p*vec3(1.,1.9,1.))*13.),knot=smoothstep(.70,.90,m)*arm*disc;
      vec3 hue=mix(vec3(1.,.70,.40),mix(vec3(.62,.48,1.),vec3(.28,.52,1.),smoothstep(.8,2.2,r)),smoothstep(.15,.85,r));
      c+=tr*st*(hue*d*7.+vec3(1.,.78,.50)*bulge*2.7+vec3(1.,.22,.42)*knot*9.);
      tr*=exp(-st*disc*lane*(2.+9.*n)*1.6);
    }
    t+=st;
  }
  return c;
}
vec3 spill(vec2 sc){
  float e=mix(1.5,3.9,on(.03,.22));vec3 ro=vec3(0.,0.,-e),rd=normalize(vec3(sc,1.5));
  float px_=.52+uM.y*.35-.25*on(.05,.22),py=uT*.05+uM.x*.7;
  // shards first: whatever is behind them is seen through them
  float near=99.;vec3 glass=vec3(0),bendy=vec3(0);
  for(int i=0;i<18;i++){
    float k=float(i),sp=.5+h21(vec2(k,3.));vec3 c=dir3(k)*(.55+2.6*on(.0,.24)*sp+.03*uT*0.)*vec3(1.25,.9,.8);
    vec3 n=dir3(k+40.);n.xy*=rot(uT*(.12+.2*sp));n.yz*=rot(uT*.17*sp+k);
    float t=dot(c-ro,n)/dot(rd,n);if(t<.55||t>near)continue;
    vec3 q=ro+rd*t-c,u=normalize(cross(n,vec3(.3,1.,.2))),v=cross(n,u);vec2 s=vec2(dot(q,u),dot(q,v));
    float d=-9.;for(int j=0;j<5;j++){float a=(float(j)+.75*h21(vec2(k,float(j))))*1.2566;d=max(d,dot(s,vec2(cos(a),sin(a)))-(.10+.17*h21(vec2(float(j)+3.,k))));}
    if(d>0.)continue;
    near=t;float f=pow(1.-abs(dot(n,rd)),3.),g=pow(max(dot(reflect(rd,n),normalize(vec3(.5,.7,-.5))),0.),18.);
    float well=length(s);
    glass=vec3(.45,.55,1.)*(exp(d*70.)*1.1+f*.35)+vec3(1.,.72,.42)*(exp(d*24.)*.30+g*1.6)
      +step(.55,h21(vec2(k,77.)))*vec3(1.,.6,.25)*exp(-pow((well-.055)*70.,2.))*1.6;
    glass*=smoothstep(.55,1.1,t);bendy=n*.16;
  }
  vec3 r2=normalize(rd+bendy),r=ro;r2.yz*=rot(-px_);r2.xz*=rot(-py);r.yz*=rot(-px_);r.xz*=rot(-py);
  return sky(r2,.14)*.7+galaxy(r,r2)*(near<98.?.85:1.)+glass;
}

/* 2. dice as far as there is any far */
const float CELL=2.3;
vec3 sure(vec3 id,vec3 l){float h=h31(id+5.),k=h31(id+19.);l.xy*=rot(uT*(.25+h*.5)+h*40.);l.yz*=rot(uT*(.2+k*.4)+k*40.);return l;}
float slab(vec3 p){vec3 w=abs(p)-.40;return length(max(w,0.))+min(max(w.x,max(w.y,w.z)),0.)-.10;}
vec3 many(vec2 sc){
  float go=on(.19,.42);vec3 ro=vec3(1.15+.25*sin(uT*.13),1.15,-uT*.5-go*go*42.),rd=normalize(vec3(sc,mix(1.5,1.05,go)));
  rd.xy*=rot(.15*sin(uT*.07)+go*.9);rd.xz*=rot(uM.x*.25);rd.yz*=rot(-uM.y*.2);
  vec3 col=sky(rd,.10)*.5,glow=vec3(0);float t=.1;bool hit=false;vec3 id,l;
  for(int i=0;i<84;i++){
    vec3 p=ro+rd*t;id=floor(p/CELL);l=p-(id+.5)*CELL;
    vec3 iv=(sign(rd)*CELL*.5-l)/(rd+sign(rd)*1e-5);float wall=min(iv.x,min(iv.y,iv.z))+.004;
    float s=wall;
    if(h31(id+31.)>.30){float b=length(l)-.80;if(b>.05)s=min(wall,b);else{float d=slab(sure(id,l));if(d<.0015*t){hit=true;break;}s=min(wall,d);}
      glow+=mix(vec3(1.,.55,.25),vec3(.45,.45,1.),h31(id+3.))*.0022/(dot(l,l)+.05)*exp(-t*.06);}
    t+=s;if(t>44.)break;
  }
  if(hit){
    vec3 p=sure(id,l),d=sure(id,rd);vec3 w0=abs(p)-.40,n=normalize(max(w0,0.)*sign(p)+1e-5),r=reflect(d,n);
    float fr=.05+.95*pow(1.-max(dot(n,-d),0.),5.),s=dots(p);
    vec3 c=(vec3(.05,.03,.10)+vec3(1.,.62,.30)*2.2*smoothstep(.12,0.,abs(r.y-.4-.2*r.x))+vec3(.3,.5,1.)*1.8*smoothstep(.15,0.,abs(r.x+.6)))*fr;
    vec3 q=refract(d,n,.68);float h=h31(id+3.);
    // its own small galaxy: one flat disc is plenty at this distance
    float w=-p.y/(q.y+sign(q.y)*1e-4);vec3 g=p+q*w;float R=length(g.xz),arm=.5+.5*cos(2.*atan(g.z,g.x)+log(R+.03)*5.-uT*.8);
    vec3 hue=mix(vec3(1.,.8,.55),pal(h+.1)*.8+.15,smoothstep(.03,.25,R));
    if(w>0.)c+=hue*smoothstep(.47,.1,R)*(.12+arm*arm)*1.15;
    float cc=length(p-q*dot(p,q));c+=vec3(1.,.8,.55)*exp(-cc*cc*160.)*1.5;
    vec3 k=abs(p);float mid=k.x+k.y+k.z-max(k.x,max(k.y,k.z))-min(k.x,min(k.y,k.z));c+=mix(vec3(.5,.55,1.),hue,.4)*exp(-(.5-mid)*32.)*.55;
    if(s<.10)c=vec3(1.,.62,.30)*(smoothstep(.06,.10,s)*.9+exp(-s*s*900.)*1.8);
    col=mix(col,c,exp(-t*t*.0016));
  }
  return col+glow;
}

void main(){
  vec2 sc=look();vec3 c=vec3(0);float b=on(.205,.235);
  if(b<.998)c+=spill(sc)*(1.-b);
  if(b>.002)c+=many(sc)*b;
  finish(c);
}`;

export const THROWER = COMMON + `
/* 3. whoever is throwing them. The light behind the head is a black hole. */
vec3 nimbus(vec2 d,float hole){
  float r=length(d)+1e-4,x=r/hole;vec2 u=d/r;
  float f=fbm(vec2(x*9.,u.x*1.6+uT*.09))*.65+fbm(vec2(x*23.,u.y*2.2-uT*.12))*.5;
  vec3 hot=mix(vec3(1.,.86,.62),vec3(1.,.34,.08),smoothstep(1.,2.3,x));
  vec3 c=hot*smoothstep(1.05,1.22,x)*exp(-(x-1.2)*1.7)*(.18+f*f*2.3)*(1.-.45*u.x);
  c+=vec3(1.,.90,.72)*exp(-pow((x-1.03)*26.,2.))*1.5;
  float ray=pow(vn(u*5.+uT*.05),3.)+.6*pow(vn(u*13.-uT*.08),4.);
  c+=vec3(1.,.50,.20)*ray*exp(-x*.42)*smoothstep(1.,1.6,x)*.75;
  float thin=exp(-abs(d.y/hole)*17.)*smoothstep(4.2,.9,abs(d.x/hole));                       // the disk, edge on
  return c+vec3(1.,.74,.44)*thin*(.45+vn(vec2(d.x/hole*7.-uT*.5,3.))*1.3)*(1.-.35*u.x);
}
vec3 cube(vec2 s,float k){
  if(dot(s,s)>.80)return vec3(0);
  vec3 o=vec3(s,-2.),d=vec3(0.,0.,1.);mat2 a=rot(uT*1.1+k*2.1),b=rot(uT*.8+k);o.xz*=a;d.xz*=a;o.yz*=b;d.yz*=b;
  vec3 iv=1./(d+sign(d)*1e-4+1e-6),A=(-sign(d)*.5-o)*iv,B=(sign(d)*.5-o)*iv;float t0=max(A.x,max(A.y,A.z)),t1=min(B.x,min(B.y,B.z));
  if(t0>t1)return vec3(0);
  vec3 p=o+d*t0,q=abs(p)*2.,z=abs(o+d*t1)*2.;float e0=q.x+q.y+q.z-1.-min(q.x,min(q.y,q.z)),e1=z.x+z.y+z.z-1.-min(z.x,min(z.y,z.z));
  return vec3(.55,.60,1.)*(exp(-(1.-e0)*13.)*1.3+exp(-(1.-e1)*13.)*.35)+vec3(1.,.62,.30)*(smoothstep(.10,.075,dots(p))*1.3+exp(-dot(s,s)*22.)*.9)+vec3(.05,.03,.10);
}
vec3 giant(vec2 sc){
  float up=on(.42,.52),out_=on(.605,.645);vec2 q=sc/.984+uM*.012,h=vec2(-.01,.30);
  vec3 col=stars(sc*1.2+uM*.05,.16)*.7+vec3(.05,.025,.10)*fbm(sc*2.5+uT*.01);
  col+=nimbus(sc-h*.984-uM*.03,.235)*up*.95;
  vec4 f=fig(q);
  if(f.a>.002){
    vec2 to=normalize(h-q+1e-4);float rim=f.a*(1.-fig(q+to*.011).a)+.45*f.a*(1.-fig(q-vec2(sign(q.x)*-.012,0.)).a);
    float l=dot(f.rgb,vec3(.33));
    vec3 body=vec3(.006,.008,.022)+stars(q*3.+3.,.35)*.55+mix(vec3(.05,.07,.26),vec3(.30,.08,.30),fbm(q*5.+uT*.03))*pow(fbm(q*4.-uT*.02),2.)*1.1+vec3(.34,.46,.95)*l*l*.42;
    col=mix(col,body+vec3(1.,.62,.30)*rim*1.7,f.a*up*(1.-out_));
  }
  for(int i=0;i<8;i++){
    float k=float(i),t=fract(uT*.085+k/8.),side=mod(k,2.)<.5?1.:-1.;
    vec2 p=vec2(side>0.?.285:-.245,-.045)+vec2(side*(.05+.32*h21(vec2(k,2.)))*t,.16*t-1.25*t*t);float z=.022+.13*t*t;
    col+=cube((sc-p)/z,k)*up*smoothstep(0.,.06,t)*(1.-out_);
  }
  return col*(1.-out_*.8);
}

/* 4. and the face, which is a mirror */
vec3 visor(vec2 sc){
  float in_=on(.65,.80),D=mix(5.6,1.95,in_);vec3 ro=vec3(0.,0.,-D),rd=normalize(vec3(sc,1.5));
  vec3 col=sky(rd,.12)*.6;float b=dot(ro,rd),h=b*b-D*D+1.;
  col+=vec3(1.,.45,.18)*.05/(abs(sqrt(max(D*D-b*b,0.))-1.)*7.+.12);
  if(h>0.){
    vec3 n=ro+rd*(-b-sqrt(h)),m=n;m.xz*=rot(uM.x*.30+.10*sin(uT*.2));m.yz*=rot(-uM.y*.22);
    float v=length(vec2(m.x/.78,(m.y+.03)/.58)),fr=pow(1.-max(-dot(n,rd),0.),3.);
    vec3 key=normalize(vec3(-.6,.7,-.5));float dif=max(dot(n,key),0.);
    vec3 shell=vec3(.62,.64,.74)*(.05+dif*.85)+vec3(1.,.45,.18)*pow(max(dot(n,normalize(vec3(.9,-.25,.15))),0.),2.)*.75+vec3(.35,.5,1.)*fr*.4;
    float seam=min(abs(m.x),abs(abs(m.x)-.46));shell*=1.-.55*smoothstep(.010,.003,seam)*step(1.1,v);
    shell*=.90+.16*n3(m*22.);shell*=smoothstep(1.02,1.30,v)*.55+.45;
    vec3 band=vec3(.05,.05,.07)+vec3(1.,.8,.55)*pow(max(dot(reflect(rd,n),key),0.),10.)*1.4;
    vec3 r=reflect(rd,m);r=reflect(rd,n);vec2 s=r.xy/(1.05-r.z);
    vec3 g=stars(s*2.2+4.,.22)*.9+vec3(.09,.035,.02)*fbm(s*4.)+nimbus(s-vec2(.20,.17),.105)*1.05;
    // the one who is falling, very small, and exactly where you are
    vec2 y=(s-vec2(-.10,-.05)-.012*vec2(sin(uT*.6),cos(uT*.45)))/mix(.22,.34,in_);y*=rot(.5+.25*sin(uT*.3));vec4 f=fig(y);
    vec3 suit=f.rgb*vec3(1.05,.86,.68)*1.1+vec3(1.,.55,.25)*f.a*(1.-fig(y+vec2(.022,.018)).a)*1.8;g=mix(g,suit,f.a);
    g=g*vec3(1.12,.90,.66)+vec3(1.,.62,.28)*(.018+fr*.55);
    g*=smoothstep(1.,.86,v)*.65+.35;
    float w=.006*D;col=mix(mix(g,band,smoothstep(1.-w,1.+w,v)),shell,smoothstep(1.075,1.085+w,v))*smoothstep(0.,.02,h);
  }
  return col;
}

/* 5. the outside is the inside. Escher drew this once; it is one turn of a logarithm. */
const float TURN=1.9459;                              // log 7: seven times smaller, and the same again
vec3 forever(vec2 sc){
  float r=length(sc)+1e-5;vec2 w=vec2(log(r),atan(sc.y,sc.x));
  float k=TURN/6.2831;w=vec2(w.x+k*w.y,w.y-k*w.x);
  w.x-=uT*.20+on(.76,.97)*3.4;w.y+=uT*.03;
  w.x=mod(w.x,TURN);vec2 z=exp(w.x)*vec2(cos(w.y),sin(w.y));
  vec3 col=vec3(.006,.004,.016)+mix(vec3(.12,.04,.20),vec3(.03,.09,.26),.5+.5*sin(w.y+uT*.1))*pow(fbm(z*.9+3.),2.)*.55;
  float sc_=49.;
  for(int i=0;i<4;i++){                               // from the outermost layer in
    vec2 q=z/7.*sc_;sc_/=7.;float R=length(q);if(R>40.||R<.02)continue;
    // the die, as a window
    vec2 a=abs(q)-2.05;float d=length(max(a,0.))+min(max(a.x,a.y),0.)-.32,side=abs(d+.17)-.17;
    if(side<.0){
      vec2 u=abs(q.x)>abs(q.y)?q.yx:q;float p=length(vec2(mod(u.x+.62,1.24)-.62,abs(u.y)-2.20));
      vec3 c=vec3(.045,.03,.09)+vec3(.55,.60,1.)*(exp(side*26.)*1.15)+vec3(1.,.72,.4)*.25*pow(.5+.5*sin(q.x*1.3+q.y*2.1+uT*.7),8.);
      c=mix(c,vec3(1.,.62,.28)*(.35+1.5*exp(-p*p*320.)),smoothstep(.105,.085,p));
      col=mix(col,c,smoothstep(0.,-.02,side));
    }else col+=vec3(.45,.45,1.)*exp(-side*9.)*.16;
    // the hole, and whoever is falling into it
    if(R<2.4&&R>.5){vec2 dd=q;dd*=rot(.3);col+=nimbus(dd,.62)*.60*smoothstep(2.1,1.2,R);}
    for(int j=0;j<2;j++){
      float o=uT*.16+float(j)*3.1416;vec2 y=(q-vec2(cos(o),sin(o))*1.42)/1.15;y*=rot(o*1.0+float(j));vec4 f=fig(y);
      col=mix(col,f.rgb*1.05+vec3(1.,.55,.25)*f.a*(1.-fig(y+vec2(.02,.02)).a),f.a);
    }
  }
  return col*smoothstep(.0,.10,r)+vec3(1.,.84,.6)*.0012/(r*r+.0012);
}
void main(){
  vec2 sc=look();vec3 c=vec3(0);
  float v=on(.635,.66),e=on(.785,.815);
  if(v<.998)c+=giant(sc)*(1.-v);
  if(v>.002&&e<.998)c+=visor(sc)*v*(1.-e);
  if(e>.002)c+=forever(sc)*e;
  finish(c);
}`;

/** places for the sparks: x, y in the drawing (-.5 .. .5), how light it is there, how close to a line */
export function portrait(img, n) {
  const W = 420, c = Object.assign(document.createElement('canvas'), { width: W, height: W }), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, W, W);
  const d = g.getImageData(0, 0, W, W).data, lum = (x, y) => { const i = (y * W + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 765 * d[i + 3] / 255; }, sum = [], spots = [];
  let all = 0;
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (d[(y * W + x) * 4 + 3] < 90) continue;
    const l = lum(x, y), e = Math.min(1, 2.2 * Math.hypot(lum(x + 1, y) - lum(x - 1, y), lum(x, y + 1) - lum(x, y - 1)));
    all += .05 + l * l * .8 + e * 1.4; sum.push(all); spots.push(x, y, l, e);
  }
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n && all; i++) {
    const r = Math.random() * all; let a = 0, b = sum.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (sum[m] < r) a = m + 1; else b = m; }
    out.set([(spots[a * 4] + Math.random()) / W - .5, .5 - (spots[a * 4 + 1] + Math.random()) / W, spots[a * 4 + 2], spots[a * 4 + 3]], i * 4);
  }
  return out;
}
