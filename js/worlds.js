// Six ways it can go, one behind each face of the die. Every one runs through three moments (uP: 0..1)
// and ends the same way: everything drawn back into a single point.
import { HEAD } from './shaders.js';

export const TOOLS = HEAD + `
uniform vec4 uFx;       // whatever the world needs to be told
float on(float a,float b){return smoothstep(a,b,uP);}
float win(float a,float b,float c,float d){return on(a,b)*(1.-on(c,d));}
vec3 pal(float t){return .5+.5*cos(6.2831*(t+vec3(0.,.33,.67)));}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 sky(vec3 d,float dens){vec2 s=vec2(atan(d.x,d.z)*1.3,d.y*1.7);return stars(s,dens);}
vec2 look(){vec2 s=(bend(frame())-uC)/uZoom;float q=on(.92,1.);return s*(1.+q*q*5.);}
void finish(vec3 c){
  float q=on(.925,.995),r=length(frame()-uC),b=on(0.,.075);
  c*=1.-smoothstep(.55,1.,r/max(1.9*(1.-q),.001))*step(.0001,q);
  c*=smoothstep(0.,.35,b*2.2-r);
  c+=vec3(1.,.86,.66)*(q+(1.-on(.03,.08)))*.0016/(r*r+.0006);
  put(c/(1.+max(c-.8,0.)*.5));
}
`;

/* 1. Laplace's demon: a machine that has worked everything out, and the eye in the middle of it. */
const DEMON = TOOLS + `
mat3 M[5];float brk;
mat3 spin(float a,float b){float c=cos(a),s=sin(a),k=cos(b),n=sin(b);return mat3(c,s*k,s*n,-s,c*k,c*n,0.,-n,k);}
float rings(vec3 p,out float id,out float an){
  float d=length(p)-.40;id=0.;an=0.;
  for(int i=0;i<5;i++){
    float k=float(i);vec3 q=M[i]*p;float a=atan(q.z,q.x),odd=mod(k,2.);
    vec2 o=vec2(0.);
    if(brk>0.){float s=floor(a/.6283);o=(vec2(h21(vec2(s,k)),h21(vec2(k,s+9.)))-vec2(.1,.5))*brk*vec2(1.5,2.6);}
    float R=.66+.24*k+o.x,r=length(q.xz);
    float teeth=odd*.022*smoothstep(-.35,.35,sin(a*(20.+k*12.)));
    float e=max(abs(r-R)-.030-.012*k*.5-teeth,abs(q.y-o.y)-mix(.055,.022,odd));
    if(e<d){d=e;id=k+1.;an=a;}
  }
  return d;
}
vec3 brass(vec3 d){
  return vec3(.05,.03,.02)+vec3(1.,.72,.36)*2.4*smoothstep(.16,0.,abs(d.y-.45+.2*d.x))+vec3(.35,.45,1.)*1.1*smoothstep(.20,0.,abs(d.x+.7))
    +vec3(1.,.45,.15)*.5*pow(max(-d.y,0.),2.);
}
void main(){
  vec2 sc=look();float A=win(0.,.08,.36,.46),C=on(.63,.70),shown=max(A,.30+.7*C);
  brk=pow(clamp((uP-.70)/.24,0.,1.),1.5);
  for(int i=0;i<5;i++){float k=float(i),w=uT*(.16+.05*k)*(mod(k,2.)*2.-1.);M[i]=spin(w+k*1.9+brk*k,w*.8+k*1.1);}
  float dist=mix(6.4,3.7,on(.0,.32))+1.3*on(.32,.46)-1.1*on(.6,.72);
  vec3 ro=vec3(0.,.35,-dist),rd=normalize(vec3(sc,1.5));rd.yz*=rot(.085);
  vec3 col=sky(rd,.07)*.5+vec3(.020,.011,.006)*fbm(sc*3.);
  // every path there will ever be, already drawn
  float f=win(.10,.3,.70,.86);
  if(f>.01){
    vec2 q=sc*1.25+vec2(0.,uT*.012);float e=.004,v=fbm(q)+q.y*.5,gx=fbm(q+vec2(e,0.))+q.y*.5-v,gy=fbm(q+vec2(0.,e))+(q.y+e)*.5-v;
    float g=length(vec2(gx,gy))/e+.2,l=abs(fract(v*16.)-.5)/(g*16.);
    float bead=pow(.5+.5*sin((q.x*gy-q.y*gx)/e*3.+q.x*22.-uT*2.4+floor(v*16.)*2.4),24.);
    col+=vec3(1.,.66,.28)*(smoothstep(.0028,.0004,l)*.16+smoothstep(.006,.001,l)*bead*.9)*f;
  }
  float b=dot(ro,rd),h=b*b-dot(ro,ro)+4.6+brk*9.,near=length(ro-rd*b);
  float lid=mix(.86,-.2,on(.64,.69));lid=mix(lid,-.2,step(.965,fract(uT*.13)));     // it blinks
  float awake=1.-on(.64,.69);
  col+=vec3(1.,.58,.22)*(.030/(near*near+.05))*(.35+.65*awake)*shown*on(0.,.1);
  if(h>0.){
    float t=max(-b-sqrt(h),0.),end=-b+sqrt(h),id,an,d;bool hit=false;
    for(int i=0;i<84;i++){d=rings(ro+rd*t,id,an);if(d<.0012*t){hit=true;break;}t+=d*mix(.92,.55,min(brk*4.,1.));if(t>end)break;}
    if(hit){
      vec3 p=ro+rd*t;vec2 e=vec2(.0015,-.0015);float x,y;
      vec3 n=normalize(e.xyy*rings(p+e.xyy,x,y)+e.yyx*rings(p+e.yyx,x,y)+e.yxy*rings(p+e.yxy,x,y)+e.xxx*rings(p+e.xxx,x,y)),c;
      if(id<.5){
        // the eye, which is looking at you
        vec3 g=normalize(vec3((uM-uC)*1.1,-1.25)+vec3(.12*sin(uT*.7),.08*sin(uT*1.1),0.));
        float a=acos(clamp(dot(n,g),-1.,1.));vec3 s=normalize(cross(g,vec3(0,1,0))),u=cross(s,g);float th=atan(dot(n,u),dot(n,s));
        float pu=.20+.03*sin(uT*1.7)+.12*C,fib=.5*vn(vec2(th*14.,a*5.))+.5*vn(vec2(th*34.,a*9.+uT*.2));
        vec3 iris=mix(vec3(1.,.36,.06),vec3(1.,.88,.52),smoothstep(pu,.55,a)*fib*1.5)*(.35+1.7*fib);
        iris*=smoothstep(pu,pu+.03,a);
        c=mix(iris*1.5,vec3(.10,.055,.03)+vec3(.5,.13,.05)*pow(vn(vec2(th*9.,a*12.)),4.),smoothstep(.60,.66,a));
        c+=vec3(1.)*smoothstep(.10,.05,length(n.xy-vec2(-.30,.38)))*.9;
        float shut=smoothstep(lid-.02,lid+.02,abs(n.y+.05)/max(sqrt(1.-n.x*n.x*.8),.2));
        c=mix(c,vec3(.13,.07,.035)*(.5+brass(reflect(rd,n))),shut);
        c+=vec3(1.,.55,.2)*exp(-abs(abs(n.y+.05)-lid)*40.)*.5*awake;
      }else{
        float r=length(p);vec3 L=-p/r;
        vec3 metal=mix(vec3(1.,.63,.25),vec3(.95,.45,.24),mod(id,2.));
        float tick=smoothstep(.10,.05,abs(fract(an*(id*6.+18.)/6.2831*2.)-.5))*.65;
        c=metal*(max(dot(n,L),0.)*1.5/(r*r)*(.25+.75*awake)+.03);
        c+=metal*brass(reflect(rd,n))*(.35+.65*pow(1.-max(dot(n,-rd),0.),3.));
        c*=1.-tick*.75;
        c+=vec3(1.,.8,.45)*tick*pow(.5+.5*sin(an*3.-uT*2.*(mod(id,2.)*2.-1.)),18.)*1.5*awake;
        c=mix(c,vec3(.35,.22,1.)*(.3+max(dot(n,L),0.)),brk*.7);
      }
      col=mix(col,c,shown);
    }
  }
  // what it cannot know
  if(C>0.){float s=n3(vec3(sc*7.,uT*.9)),w=n3(vec3(sc*22.,uT*2.));
    col+=mix(vec3(.30,.16,1.),vec3(.95,.45,1.),w)*pow(s,3.)*w*brk*1.5*exp(-abs(length(sc)-brk*.9)*2.2);}
  finish(col);
}`;

/* 2. More directions than there is room for. */
const HYPER = TOOLS + `
void main(){
  vec2 sc=look();vec3 rd=normalize(vec3(sc,1.35));
  float B=win(.33,.41,.62,.69),C=on(.64,.72);
  vec3 col=sky(rd,.10)*.7*(1.-B)+vec3(.010,.012,.035)+vec3(.03,.05,.13)*fbm(sc*1.6+uT*.02)*(1.-B);
  if(B>.003){
    // a lattice in four dimensions, of which we only ever cross a slice
    float a=uT*.11+uM.x*.9,b=uT*.07+uM.y*.9,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    vec4 p=vec4(.55,.42,uT*.42+uP*16.,.3),d=vec4(rd,0.);
    d=vec4(ca*d.x-sa*d.w,d.y,d.z,sa*d.x+ca*d.w);d=vec4(d.x,cb*d.y-sb*d.w,d.z,sb*d.y+cb*d.w);
    d.xy*=rot(.25*sin(uT*.1));
    float t=.03+.05*h21(gl_FragCoord.xy);vec3 g=vec3(0);
    for(int i=0;i<110;i++){
      // edges in four dimensions almost never meet our slice; it is the faces that show up, as lines
      vec4 w=p+d*t,q=abs(mod(w+.8,1.6)-.8),id=floor((w+.8)/1.6);
      vec2 a1=q.x<q.y?q.xy:q.yx,b1=q.z<q.w?q.zw:q.wz;
      float lo=min(a1.x,b1.x),nx=a1.x<b1.x?min(a1.y,b1.x):min(b1.y,a1.x),m=sqrt(lo*lo+nx*nx),third=q.x+q.y+q.z+q.w-lo-nx-max(a1.y,b1.y);
      vec3 hue=a1.x<b1.x?(q.x<q.y?vec3(1.,.56,.20):vec3(.30,.62,1.)):(q.z<q.w?vec3(1.,.88,.66):vec3(.66,.30,1.));
      float along=dot(w,vec4(.9,1.1,1.3,.7)),run=pow(.5+.5*sin(along*4.+h21(id.xy+id.zw*3.1)*40.-uT*3.2),12.),f=exp(-t*.20)*smoothstep(.0,.9,t);
      float st=clamp(m*.62,.006,.4);
      g+=hue*f*st*(.00075/(m*m+.00005+.000012*t*t))*(.42+run*3.4);
      g+=vec3(1.,.94,.85)*f*st*.0014/(m*m*3.+third*third*3.+.0005);
      t+=st;if(t>15.)break;
    }
    col+=g*1.25*B;
  }
  // the place where a curled-up shape is about to be seen
  col+=vec3(.20,.16,.55)*C*exp(-dot(sc,sc)*3.)*.30;
  finish(col);
}`;

/* 3. A foam of universes. */
const FOAM = TOOLS + `
uniform vec4 uBub[13];
// each of them keeps its own laws, and the light inside has to obey them
vec3 cosmos(vec2 q,float k){
  float fold=0.;vec2 o=q;
  if(k==6.)q+=.07*vec2(sin(q.y*8.+uT*1.3),cos(q.x*7.-uT));                                  // under water
  else if(k==7.){vec2 g=vec2(q.x+q.y*.577,q.y*1.155)*3.2,i=floor(g),f=g-i;float s=step(f.x,f.y);i+=s*vec2(.33,.66)+(1.-s)*vec2(.66,.33);
    fold=h21(i+9.);q=vec2(i.x-i.y*.5,i.y*.866)/3.2;}                                            // folded, never bent
  else if(k==8.)q=(floor(q*11.)+.5)/11.;                                                    // space comes in steps
  float r=length(q),a=atan(q.y,q.x),s=fract(k*.37+.1);
  vec2 w=q*(2.+s*2.)+k*7.;float n=fbm(w+fbm(w*1.7+uT*.03)*1.6);
  vec3 A=pal(k*.17+.02),B=pal(k*.17+.42);
  vec3 c=mix(A*.10,B*.75,smoothstep(.35,.85,n));
  c+=A*smoothstep(.06,.0,abs(n-.52))*.75;
  float arm=.5+.5*cos((2.+mod(k,3.))*a+log(r+.03)*(5.+s*3.)-uT*.25);
  c+=mix(vec3(1.,.9,.75),A,.4)*exp(-r*4.2)*(.35+arm*arm*1.6)+vec3(1.,.9,.7)*exp(-r*r*70.)*1.2;
  if(k==5.){                                                                                // cast in bronze: a sun, and rings around it
    float R=length(o),b=atan(o.y,o.x)+uT*.05,d=R*9.,i=floor(d),t=fract(d);
    float sun=smoothstep(.03,.0,R-.10-.13*pow(abs(cos(b*7.)),7.)),w=smoothstep(.06,.02,abs(t-.5)-.40);
    float cut=i<2.?0.:mod(i,2.)<1.?step(.25,abs(sin(b*(12.+i*6.)+i))):step(.55,abs(sin(b*(10.+i*3.)-(t-.5)*3.*sign(sin(i*9.)))));
    float m=max(sun,w*cut*step(2.,i));return vec3(.10,.035,.02)+vec3(.95,.52,.18)*m*(.10+.20*vn(o*4.+3.)+.35*exp(-R*R*6.))+vec3(1.,.35,.1)*exp(-R*5.)*.6;
  }
  if(k==6.)c=c*vec3(.35,.8,1.)*.6+vec3(.0,.07,.12)+vec3(.35,.95,1.)*pow(max(0.,1.-abs(sin(q.x*7.+2.*vn(q*4.+uT*.3))+sin(q.y*8.+2.*vn(q*3.-uT*.25)))),5.)*.35;
  if(k==7.)return c*(.35+fold*.7)+mix(vec3(.55,.12,.05),vec3(.5,.42,.32),step(.45,fold))*(.10+.35*fold);
  if(k==8.)return floor(c*4.+.5)/4.*.85;
  if(k==9.){float l=dot(c,vec3(.3,.5,.2));return vec3(.30,.11,.42)*(1.-smoothstep(.0,.9,l))*1.25+vec3(.9,.25,.75)*smoothstep(.05,.0,abs(l-.45))*.4;}   // dark where ours is bright
  if(k==10.){float g=sin(r*34.+fbm(q*3.)*9.);c=c*vec3(1.,.5,.2)*.55+vec3(.22,.07,.02)*(.6+.4*g)+vec3(1.,.45,.08)*smoothstep(.93,1.,g)*.45;}   // grown, ring by ring
  if(k==11.)return c*vec3(.18,.16,.36)+stars(q*3.+5.,.5)*1.4+stars(q*6.,.4);
  if(k==12.){                                                                               // one more direction than there is room for
    vec3 g=vec3(.02,.01,.05);float t=uT*.11;
    for(int i=0;i<4;i++){float e=fract(float(i)*.25+t),z=exp2(e*3.-1.6);vec2 b=abs(q*rot(e*1.57+t))/z;float d=abs(max(b.x,b.y)-.5)*z;g+=pal(e+.55)*(.004/(d+.006)+.05*smoothstep(.12,.0,d))*sin(e*3.1416);}
    return g+stars(q*2.+9.,.3)*.8;
  }
  return c+stars(q*1.8+k*3.,.22);
}
vec3 film(float c,vec2 p){float t=c*1.35+.9*fbm(p*2.2+vec2(uT*.06,-uT*.04));return pal(t*1.6)*(.55+.45*pal(t*3.1+.2));}
void main(){
  vec2 sc=look();vec3 rd=normalize(vec3(sc,1.5));
  float B=on(.33,.43),C=on(.60,.72),fall=on(.80,.92);
  vec3 col=sky(rd,.10)*.6+mix(vec3(.008,.006,.022),vec3(.05,.025,.11),fbm(sc*1.5+3.))*(.6+B);
  // further off, and further, and further
  for(int L=0;L<4;L++){
    float k=float(L),z=5.+k*5.-3.*C;vec2 q=sc*z+vec2(uT*(.05+.02*k),k*3.7),i=floor(q),f=fract(q)-.5;
    float h=h21(i+k*17.),R=.18+.24*h;f+=(vec2(h21(i+3.),h21(i+7.))-.5)*(.9-2.*R)*.9;float r=length(f)/R;
    if(h>.35-.3*C&&r<1.){
      float e=sqrt(1.-r*r);vec3 in_=pal(h*3.)*(.10+.6*exp(-r*r*5.)*vn(f*14./R+h*30.));
      col=mix(col,in_+film(e,f/R+h*9.)*pow(1.-e,2.2)*1.1+vec3(1.)*smoothstep(.16,.05,length(f/R-vec2(-.4,.45)))*.6,B*(.75-.14*k));
    }
  }
  for(int n=0;n<13;n++){
    vec4 u=uBub[n];float k=float(n);if(u.w<=.001)continue;
    float b=dot(rd,u.xyz),h=b*b-dot(u.xyz,u.xyz)+u.w*u.w;
    float miss=sqrt(max(dot(u.xyz,u.xyz)-b*b,0.))/u.w;
    col+=pal(k*.17)*.05*exp(-max(miss-1.,0.)*7.)*step(1.,miss)*B;
    if(h>0.&&(b>0.)){
      float t=b-sqrt(h);bool in_=t<0.;vec3 p=in_?rd*(b+sqrt(h)):rd*t,m=(p-u.xyz)/u.w;
      float c=abs(dot(m,rd));vec2 q=m.xy/(1.+c*.9)*1.5;
      q+=.02*vec2(sin(m.y*9.+uT),cos(m.x*9.-uT*.8));
      vec3 v=cosmos(q,k);
      if(!in_){
        float fr=pow(1.-c,2.4);
        v=v*(1.-fr*.85)*.85+film(c,m.xy+k)*(fr*1.45+.07);
        vec3 l=reflect(rd,m);v+=vec3(1.)*smoothstep(.955,.985,dot(l,normalize(vec3(-.5,.7,-.5))))*.9+vec3(.6,.75,1.)*smoothstep(.93,.99,dot(l,normalize(vec3(.6,-.55,-.4))))*.35;
      }
      col=mix(col,v,smoothstep(0.,.03,h/(u.w*u.w))*B);
    }
  }
  finish(col);
}`;

/* 4. The dark forest. Somebody is always listening. */
const FOREST = TOOLS + `
vec3 woods(vec2 s){
  vec3 fog=mix(vec3(.020,.040,.066),vec3(.13,.29,.36),exp(-dot(s-vec2(.1,.16),s-vec2(.1,.16))*3.5));
  vec3 c=fog+stars(s*1.3,.12)*.7*smoothstep(-.1,.5,s.y)+vec3(.55,.8,.9)*smoothstep(.060,.052,length(s-vec2(.1,.2)))*.55;
  vec2 lamp=s-uM+uC;float light=exp(-dot(lamp,lamp)*11.);
  for(int i=0;i<9;i++){
    float k=float(i),z=1.-fract(k/9.+uT*.012+uP*.55),sc=1./(z*1.6+.10),id=floor(k/9.+uT*.012+uP*.55)*9.+k;
    float fade=smoothstep(.0,.14,z)*smoothstep(1.,.86,z);
    vec2 q=s*2.1/sc*1.5;q.x+=h21(vec2(id,3.))*20.;q.y-=(1.-z)*.0;
    float cell=floor(q.x),x=fract(q.x)-.5,h=h21(vec2(cell,id));
    float bend_=.10*sin(q.y*1.7+h*9.)+.05*vn(vec2(q.y*6.,h*40.));
    float w=(.05+.09*h)*(1.+.7*exp(-max(q.y+1.1,0.)*2.4));
    float m=smoothstep(w+.012,w,abs(x-(h-.5)*.4-bend_));
    // boughs
    for(int j=0;j<3;j++){float g=float(j),y0=-.1+g*.62+h*.5,dir=mod(g+floor(h*7.),2.)*2.-1.,len=(x-(h-.5)*.4-bend_)*dir;
      float yb=y0+len*(.75+h*.5)+.07*sin(len*13.+h*30.);m=max(m,smoothstep(.030,.012,abs(q.y-yb)+len*.035)*step(0.,len)*smoothstep(.62,.35,len));}
    float leaf=fbm(q*vec2(2.3,2.9)+id);m=max(m,smoothstep(.56,.62,leaf+(q.y-1.25)*.36));
    float bark=.4+.6*vn(vec2(q.x*26.,q.y*3.));
    vec3 body=mix(vec3(.002,.004,.007),fog*1.15,z*z*.95)+vec3(1.,.82,.55)*light*bark*(1.-z)*(1.-z)*.85;
    c=mix(c,body,m*fade);
    // eyes, until you point a light at them
    vec2 e=vec2(fract(q.x*1.)-.5,q.y+.25-(h21(vec2(cell,id+5.))-.5)*1.3);float open=step(.58,h21(vec2(cell+9.,id)))*step(.12,fract(uT*(.10+h*.08)+h*7.));
    e.x-=(h21(vec2(id,cell))-.5)*.5;e.x=abs(e.x)-.045;float o=length(e*vec2(1.,1.6));
    c+=mix(vec3(1.,.72,.25),vec3(.6,1.,.75),step(.8,h))*(smoothstep(.022,.010,o)+.0006/(o*o+.0008))*open*fade*z*smoothstep(.30,.02,light)*1.2;
  }
  return c+vec3(1.,.85,.6)*light*.05;
}
vec3 painting(vec2 p,float R){
  vec2 q=p;float ring=0.;vec3 suns=vec3(0);
  for(int i=0;i<6;i++){                              // whirlpools of paint
    float k=float(i),a=k*2.4+.6,r=.35+.42*k;vec2 o=vec2(cos(a),sin(a))*r;vec2 d=q-o;float s=.26+.10*k,g=exp(-dot(d,d)/(s*s));
    q=o+d*rot(g*(3.6-.3*k)*(mod(k,2.)*2.-1.));
    float l=length(p-o);suns+=(mix(vec3(1.,.82,.30),vec3(1.,.55,.20),fract(k*.4))*(.55+.45*sin(l*85.-uT*1.2)))*smoothstep(s*.62,s*.12,l);
  }
  float n=fbm(q*2.3+uT*.02),st=fbm(vec2(q.x*4.+n*3.,q.y*22.+n*9.)),f=floor((n*.6+st*.5)*9.)/9.;
  vec3 c=mix(vec3(.02,.05,.20),vec3(.08,.28,.62),smoothstep(.25,.5,f));c=mix(c,vec3(.45,.78,.86),smoothstep(.55,.72,f));c=mix(c,vec3(.98,.88,.55),smoothstep(.74,.86,f));
  c=c*(.65+.6*st)+suns*(.55+.6*st);
  return c;
}
void main(){
  vec2 sc=look();float A=win(0.,.08,.33,.41),B=on(.35,.42),C=on(.62,.70);
  vec3 col=vec3(0);
  if(A>.003)col+=woods(sc)*A;
  if(B>.003){
    vec3 ro=vec3(0.,0.,-3.2),rd=normalize(vec3(sc,1.5));float T=C*.98;ro.yz*=rot(T);rd.yz*=rot(T);
    vec3 c=sky(rd,.06)*.55+vec3(.004,.006,.014);
    float R=pow(clamp((uP-.66)/.25,0.,1.),1.3)*3.6;
    if(R>0.&&rd.y<0.){
      float t=-ro.y/rd.y;vec2 p=(ro+rd*t).xz;float r=length(p),e=r+.10*(vn(p*5.)-.5);
      if(t>0.){vec3 pa=painting(p,R)*exp(-max(t-3.2,0.)*.10);c=mix(c,pa,smoothstep(R,R-.05,e));c+=vec3(.8,.92,1.)*exp(-abs(e-R)*16.)*1.3*(1.-on(.88,.93));}
    }
    // one small sun that gave itself away
    float age=uFx.x,r=length(sc),alive=1.-C;
    float hit=smoothstep(3.6,3.7,age),lit=mix(1.,.10+.0*age,hit);
    c+=vec3(1.,.80,.48)*(.0022/(r*r+.0009)*lit)*alive;
    float w=r-age*.42;c+=vec3(.45,.85,1.)*(exp(-w*w*900.)*.9+exp(-abs(w)*22.)*.14*step(w,0.))*exp(-age*.55)*alive;
    if(age>2.4&&age<3.8){                            // and what came back
      float a=uFx.y;vec2 d=vec2(cos(a),sin(a));float s=(3.65-age)*1.5,al=dot(sc,d),ac=abs(dot(sc,vec2(-d.y,d.x)));
      c+=vec3(.85,.95,1.)*exp(-ac*620.)*step(s,al)*exp(-(al-s)*2.6)*2.2*step(age,3.65);
    }
    if(age>3.62){float g=age-3.62;c+=mix(vec3(1.,.95,.85),vec3(1.,.42,.16),clamp(g*.8,0.,1.))*alive*(.75*exp(-g*3.4)*exp(-r*1.1)+exp(-pow((r-g*.33)*9.,2.))*exp(-g*1.1)*(.4+fbm(sc*7.)*1.2));}
    col+=c*B;
  }
  finish(col);
}`;

/* 5. Life that chose the element below ours. */
const SILICON = TOOLS + `
float glowAt;
float shard(vec3 p,vec3 a,float L,float r){
  float h=dot(p,a);vec3 s=normalize(cross(a,vec3(.31,.9,.2))),u=cross(s,a);vec2 q=abs(vec2(dot(p,s),dot(p,u)));
  float w=r*clamp((L-h)/(r*2.6),.0,1.);
  return max(max(max(q.x*.866+q.y*.5,q.y)-w,-h),h-L)*.86;
}
vec3 fold(vec3 p){const vec3 n=vec3(-.809,.309,.5);
  p=abs(p);p-=2.*min(0.,dot(p,n))*n;p=abs(p);p-=2.*min(0.,dot(p,n))*n;p=abs(p);p-=2.*min(0.,dot(p,n))*n;return p;}
float beast(vec3 p){
  float br=.5+.5*sin(uT*.8),g=on(.28,.46);
  vec3 q=p;q.xz*=rot(uT*.10);q.xy*=rot(.3+uT*.04);
  vec3 cell=sign(q);float v=h31(cell*3.+5.);
  vec3 f=fold(q);
  float d=shard(f,normalize(vec3(.0,.526,.851)),(.92+.42*v+.05*br)*g,.155);
  vec3 q2=q;q2.xy*=rot(.7);q2.yz*=rot(.9);vec3 f2=fold(q2);
  d=min(d,shard(f2,normalize(vec3(.02,.40,.92)),(.66+.10*sin(uT*.5+v*6.))*g,.085));
  d=min(d,length(p)-.33*g);
  glowAt=length(p);return d;
}
vec3 cave(vec3 d){
  return vec3(.012,.016,.035)+vec3(.35,.85,1.)*2.2*smoothstep(.13,0.,abs(d.y-.35-.3*d.x))+vec3(1.,.36,.62)*1.6*smoothstep(.16,0.,abs(d.x+.55+.3*d.y))+vec3(.5,.35,1.)*.8*pow(max(d.z,0.),4.);
}
float tall(vec2 c){
  if(mod(c.x,7.)<.5||mod(c.y,9.)<.5)return .02;
  vec2 b=floor(c/vec2(7.,9.));float k=h21(b+2.),h=h21(c);
  float block=k>.72?.9+k:(k>.4?h*h*2.4*k+.1:.18+.10*step(.5,h));
  return block*on(.62,.76);
}
vec3 city(vec2 sc){
  vec3 ro=vec3(uT*.5+3.5,3.3,uT*1.25+uP*46.),rd=normalize(vec3(sc.x,sc.y-.30,1.25));rd.xz*=rot(.32+.10*sin(uT*.09));
  float hz=rd.y;vec3 air=mix(vec3(.10,.03,.10),vec3(.010,.012,.035),smoothstep(-.02,.45,hz));
  vec2 sun=rd.xy-vec2(-.28,.13);float sr=length(sun);
  vec3 bg=air+sky(rd,.12)*smoothstep(.02,.3,hz)+vec3(1.,.34,.14)*(smoothstep(.215,.208,sr)*(.5+.5*smoothstep(.2,.6,fbm(sun*16.+uT*.04)))+.035/(sr*sr+.06));
  if(rd.y>.12)return bg;
  vec2 c=floor(ro.xz),st=sign(rd.xz),dd=abs(1./(rd.xz+1e-5)),sd=(st*(c-ro.xz)+st*.5+.5)*dd;
  float t0=0.,t=-1.;vec3 n=vec3(0);float h=0.;
  if(rd.y<0.){float s=max((ro.y-2.2)/-rd.y-.01,0.);ro+=rd*s;c=floor(ro.xz);sd=(st*(c-ro.xz)+st*.5+.5)*dd;}
  vec2 side=vec2(1.,0.);
  for(int i=0;i<90;i++){
    h=tall(c);float ye=ro.y+rd.y*t0;
    if(ye<h){t=t0;n=vec3(-st.x*side.x,0.,-st.y*side.y);break;}
    float tn=min(sd.x,sd.y);if(ro.y+rd.y*tn<h){t=(h-ro.y)/rd.y;n=vec3(0,1,0);break;}
    t0=tn;if(sd.x<sd.y){sd.x+=dd.x;c.x+=st.x;side=vec2(1.,0.);}else{sd.y+=dd.y;c.y+=st.y;side=vec2(0.,1.);}
  }
  if(t<0.)return bg;
  vec3 p=ro+rd*t;float k=h21(c),far=exp(-t*.040);vec3 col;
  vec2 u=fract(p.xz);bool street=h<.03;
  if(n.y>.5){
    if(street){                                      // thoughts, running down the wires
      float ax=mod(c.x,7.)<.5?p.z:p.x,ac=mod(c.x,7.)<.5?u.x:u.y,ln=floor(ac*5.),sp=(mod(ln,2.)*2.-1.)*(2.4+ln*.7);
      float wire=smoothstep(.30,.12,abs(fract(ac*5.)-.5)),run=pow(fract(ax*.11-uT*sp*.11+ln*.37),12.)+.4*pow(fract(ax*.31-uT*sp*.2+ln*.7),20.);
      col=vec3(.03,.05,.08)+wire*(vec3(.05,.16,.22)+mix(vec3(.30,.95,1.),vec3(1.,.70,.30),mod(ln,2.))*run*2.6);
    }else{
      vec2 g=abs(u-.5);float rim=smoothstep(.40,.47,max(g.x,g.y));
      float tr=smoothstep(.06,.02,abs(fract(u.x*4.+k)-.5))*step(.5,h21(floor(u*4.)+c));
      col=mix(vec3(.05,.055,.075),vec3(.12,.11,.16),k)+vec3(1.,.62,.26)*tr*.35+vec3(.35,.75,1.)*rim*(.10+.7*pow(.5+.5*sin(uT*1.3-length(c-floor(ro.xz))*.7),8.));
    }
  }else{
    float y=p.y,w=abs(n.x)>.5?u.y:u.x;vec2 cellw=vec2(floor(w*6.),floor(y*9.));
    float lit=step(.62,h21(cellw+c*3.))*step(.2,fract(w*6.))*step(.35,fract(y*9.));
    col=vec3(.028,.030,.045)*(1.+max(n.x,0.))+mix(vec3(.35,.9,1.),vec3(1.,.62,.28),step(.6,k))*lit*(.35+.5*sin(uT*2.+h21(cellw+c)*30.)*step(.8,h21(cellw)));
    col+=vec3(.4,.8,1.)*smoothstep(.05,0.,h-y)*.5;
  }
  vec3 rf=reflect(rd,n);col+=vec3(1.,.34,.14)*pow(max(dot(rf,normalize(vec3(-.28,.13,1.))),0.),18.)*.8;
  return mix(air+vec3(.35,.08,.05)*exp(-sr*2.),col,far);
}
void main(){
  vec2 sc=look();float B=win(.26,.34,.60,.67),C=on(.60,.68);
  vec3 rd=normalize(vec3(sc,1.6)),ro=vec3(0.,0.,-mix(5.6,4.25,on(.28,.6)));
  vec3 col=(sky(rd,.07)*.5+vec3(.010,.016,.034)+vec3(.02,.05,.09)*fbm(sc*2.+uT*.02))*(1.-C);
  if(B>.003){
    float b=dot(ro,rd),h=b*b-dot(ro,ro)+2.3,near=length(ro-rd*b),wake=.55+.45*exp(-dot(sc-(uM-uC),sc-(uM-uC))*5.)*uMass;
    float beat=pow(.5+.5*sin(uT*1.6),6.);
    vec3 c=vec3(.25,.75,1.)*.035/(near*near+.10)*(wake+beat*.5);
    if(h>0.){
      float t=-b-sqrt(h),end=-b+sqrt(h);bool hit=false;
      for(int i=0;i<80;i++){float d=beast(ro+rd*t);if(d<.0012){hit=true;break;}t+=d*.82;if(t>end)break;}
      if(hit){
        vec3 p=ro+rd*t;vec2 e=vec2(.002,-.002);
        vec3 n=normalize(e.xyy*beast(p+e.xyy)+e.yyx*beast(p+e.yyx)+e.yxy*beast(p+e.yxy)+e.xxx*beast(p+e.xxx));
        float fr=.05+.95*pow(1.-max(dot(n,-rd),0.),5.),r=length(p);
        // light thinking its way outward through the glass
        float th=pow(.5+.5*sin(r*7.-uT*1.6),10.)+.6*pow(.5+.5*sin(r*17.-uT*2.7+n.x*3.),16.);
        vec3 inn=vec3(cave(refract(rd,n,.72)).r,cave(refract(rd,n,.68)).g,cave(refract(rd,n,.64)).b);
        vec3 body=mix(vec3(.55,.20,.95),vec3(.15,.70,1.),smoothstep(.3,1.25,r));
        c=cave(reflect(rd,n))*fr*1.3+inn*body*.65+body*(.05+th*.95*wake)+vec3(.8,.95,1.)*exp(-(r-.30)*5.)*(.35+beat*.9)*wake;
        float grain=fbm(vec2(dot(p,vec3(3.,9.,2.)),r*14.));c*=.75+.5*grain;
      }
    }
    col=mix(col,col+c,B);
  }
  if(C>.003)col+=city(sc)*C;
  finish(col);
}`;

/* 6. The vacuum itself was only resting. */
const DECAY = TOOLS + `
float hill(vec2 p){float x=p.x*.92;return .34*(x*x-1.)*(x*x-1.)-.30*x+.10*p.y*p.y*.35+.020*sin(p.x*7.+uT*1.3)*sin(p.y*6.-uT);}
vec3 land(vec2 sc,vec3 bg){
  vec3 ro=vec3(.1+.7*sin(uT*.05+.2),2.75,-4.9),tg=vec3(.05,.0,0.),f=normalize(tg-ro),s=normalize(cross(vec3(0,1,0),f)),u=cross(f,s),rd=normalize(f*1.55+sc.x*s+sc.y*u);
  float jump=on(.19,.245),x=mix(-.98,1.12,jump),gone=jump*(1.-jump)*4.;
  vec3 ball=vec3(x+.02*sin(uT*7.),0.,0.);ball.y=max(hill(vec2(x,0.)),0.)*0.+hill(vec2(x,0.))+.13;
  vec3 col=bg;float t=1.2;bool hit=false;
  for(int i=0;i<90;i++){vec3 p=ro+rd*t;float d=p.y-hill(p.xz);if(d<.002*t){hit=true;break;}t+=d*.42;if(t>11.||abs(p.y)>4.5)break;}
  float reach=smoothstep(0.,.12,uP);
  if(hit){
    vec3 p=ro+rd*t;float e=.01,h=hill(p.xz);vec3 n=normalize(vec3(h-hill(p.xz+vec2(e,0.)),e,h-hill(p.xz+vec2(0.,e))));
    vec2 g=abs(fract(p.xz*5.)-.5);float w=.010*t,ln=smoothstep(w,0.,.5-max(g.x,g.y));float iso=smoothstep(.09,.0,abs(fract(h*9.-uT*.12)-.5));
    vec3 k=mix(vec3(.10,.55,1.),vec3(1.,.30,.45),smoothstep(-.35,1.1,h));k=mix(k,vec3(1.,.80,.35),smoothstep(1.2,2.6,h));
    vec3 c=k*(.035+.10*max(dot(n,normalize(vec3(-.4,.8,-.4))),0.)+ln*.55+iso*.16)+k*pow(1.-max(dot(n,-rd),0.),3.)*.35;
    float bd=length(p-ball);c+=vec3(1.,.86,.62)*.030/(bd*bd+.02)*(1.-gone*.6);
    float edge=smoothstep(3.2,1.6,length(p.xz*vec2(1.,.9)));
    col=mix(col,c,edge*reach);
  }
  // our universe, a marble in the wrong valley; while it tunnels it is in both
  for(int j=0;j<2;j++){
    float side=float(j);vec3 o=vec3(j==0?-.98:1.12,0.,0.);o.y=hill(o.xz)+.13;float a=j==0?1.-jump:jump;
    vec3 q=o-ro;float b=dot(q,rd),d=length(q-rd*b);
    float in_=smoothstep(.125,.118,d);vec2 m=vec2(dot(ro+rd*b-o,s),dot(ro+rd*b-o,u))/.12;
    vec3 c=mix(vec3(.10,.08,.30),vec3(1.,.72,.40),exp(-dot(m,m)*2.2))+stars(m*.7+uT*.02,.4)+vec3(.55,.75,1.)*pow(clamp(dot(m,m),0.,1.),4.);
    col=mix(col,c,in_*a*reach);col+=vec3(1.,.78,.50)*.0035/(d*d+.004)*a*reach;
  }
  return col;
}
// inside, distances fold
vec4 maze(vec3 p){
  float s=1.;vec3 orb=vec3(9.);float w=uT*.05;
  p=mod(p+1.8,3.6)-1.8;p.xz*=rot(w);
  for(int i=0;i<8;i++){
    p=abs(p);if(p.x<p.y)p.xy=p.yx;if(p.x<p.z)p.xz=p.zx;if(p.y<p.z)p.yz=p.zy;
    p=p*2.05-vec3(1.18,1.02,.62+.12*sin(uT*.13));if(p.z<-.5)p.z+=1.05;
    p.xy*=rot(.10+.05*sin(uT*.09));s*=2.05;orb=min(orb,abs(p));
  }
  vec3 q=abs(p)-.9;return vec4((length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.))/s-.0006,orb);
}
vec3 beyond(vec3 rd,vec3 ro){
  float up=.5+.5*rd.y;float sun=max(rd.z,0.);vec3 bg=mix(vec3(.30,.03,.20),vec3(.02,.20,.30),smoothstep(.25,.8,up))*.8+vec3(1.,.36,.22)*pow(sun,7.)*.42+vec3(1.,.80,.50)*pow(sun,160.)*.6;
  float t=.02,gl=0.;vec4 m;bool hit=false;
  for(int i=0;i<96;i++){m=maze(ro+rd*t);if(m.x<.0011*t+.0003){hit=true;break;}gl+=exp(-m.x*34.)*.006;t+=m.x*.88;if(t>15.)break;}
  if(!hit)return bg+vec3(1.,.9,.7)*gl*.5;
  vec3 p=ro+rd*t;vec2 e=vec2(.0012,-.0012)*max(t,.4);
  vec3 n=normalize(e.xyy*maze(p+e.xyy).x+e.yyx*maze(p+e.yyx).x+e.yxy*maze(p+e.yxy).x+e.xxx*maze(p+e.xxx).x);
  float hu=fract(m.y*.8+m.z*.6+p.z*.03);vec3 ink=mix(mix(vec3(.05,.55,.62),vec3(.62,.10,.52),smoothstep(.2,.5,hu)),vec3(1.,.55,.16),smoothstep(.62,.9,hu));
  float dif=.5+.5*dot(n,normalize(vec3(-.35,.55,.6))),fr=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 c=ink*(.05+.95*dif*dif*dif)+bg*fr*1.2+vec3(.25,.95,1.)*pow(.5+.5*sin(p.z*4.-uT*2.4+m.z*9.),24.)*.55+vec3(1.,.95,.8)*pow(max(dot(reflect(rd,n),normalize(vec3(.3,.6,.7))),0.),24.)*.6;
  c+=vec3(1.,.45,.20)*smoothstep(.03,.0,m.w)*.8;
  return mix(bg,c,exp(-t*.15));
}
void main(){
  vec2 sc=look();float A=1.-on(.30,.36),k=clamp((uP-.33)/.27,0.,1.),R=.02+6.2*pow(k,2.2);
  vec3 rd=normalize(vec3(sc,1.5)),bg=sky(rd,.13)+mix(vec3(.006,.006,.018),vec3(.06,.03,.12),smoothstep(.4,.95,fbm(sc*1.7+2.)));
  vec3 col=bg;
  if(A>.003)col=mix(bg,land(sc,bg*.55),A);
  if(k>0.){
    vec3 o=vec3(.25,.12,5.);float b=dot(rd,o),h=b*b-dot(o,o)+R*R;bool in_=dot(o,o)<R*R;
    float d=length(o-rd*b);
    if(!in_)col+=vec3(1.,.55,.30)*exp(-max(d-R,0.)*(5.-3.*k))*.40*step(R,d)*smoothstep(0.,.1,k);
    if(h>0.||in_){
      float t=in_?0.:b-sqrt(h);vec3 m=(rd*max(t,0.)-o)/R;float c=in_?1.:abs(dot(m,rd));
      vec3 v=beyond(rd,vec3(1.8+.25*sin(uT*.13),1.75+.2*cos(uT*.11),uT*.22+on(.5,.95)*5.));
      if(!in_){
        // the wall: everything we know, being taken apart
        float n=n3(m*5.+uT*.5)+.5*n3(m*13.-uT*.8),bolt=smoothstep(.055,.0,abs(n-.78)),rim=pow(1.-c,2.);
        v=mix(v*(.35+.5*k),pal(c*1.1+n*.35+.05)*1.2,rim*.75);
        v+=mix(vec3(1.,.50,.20),vec3(.75,.90,1.),rim)*bolt*(.55+rim*1.6)+vec3(1.,.85,.65)*pow(1.-c,7.)*1.9;
      }
      col=mix(col,v,smoothstep(0.,.02,in_?1.:h/(R*R)));
      if(in_)col+=vec3(1.,.8,.6)*exp(-(R-length(o))*7.)*.5;
    }
  }
  finish(col);
}`;

export const WORLDS = [DEMON, HYPER, FOAM, FOREST, SILICON, DECAY];

/* The same hundred thousand sparks, cast in another six parts. */
export function lorenz(n) {
  const out = new Float32Array(n * 4); let x = .1, y = 0, z = 20; const h = .0042;
  const f = (a, b, c) => [10 * (b - a), a * (28 - c) - b, a * b - 8 / 3 * c];
  for (let i = -3000; i < n; i++) {
    const [a, b, c] = f(x, y, z), [d, e, g] = f(x + a * h / 2, y + b * h / 2, z + c * h / 2);
    x += d * h; y += e * h; z += g * h;
    if (i >= 0) out.set([x / 21, (z - 25) / 21, y / 21, i / n], i * 4);
  }
  return out;
}
// how many dimensions there are just now, and where each of their axes points once it is flattened into ours.
// The three rows are at right angles to one another in N dimensions, so this is a true projection, and turning
// one harmonic into the next is a true rotation. With N = 3 it is simply a cube.
export const AXES = `
float dims(float p){float a=clamp((p-.03)/.57,0.,1.),b=clamp((p-.68)/.11,0.,1.);b=b*b*(3.-2.*b);return mix(3.+9.*a,3.,b);}
vec3 axis(float j,float n,float t,float m){
  float th=6.2831853*j/n,q=clamp((n-3.)*.5,0.,1.),a=q*(.75*sin(t*.13+m)+.5),b=q*(.9+.5*sin(t*.09)),f=t*.21+m*2.;
  return vec3(1.41421*(cos(th)*cos(a)+cos(2.*th+f)*sin(a)),1.41421*(sin(th)*cos(a)+sin(2.*th+f)*sin(a)),cos(b)+1.41421*cos(3.*th-f)*sin(b))/sqrt(n);
}
`;
export const WORLD_V = `precision highp float;
attribute vec4 aR;attribute vec4 aX;
uniform vec2 uRes,uC,uM;uniform float uT,uP,uN,uZoom,uDot;uniform vec4 uFx,uHands,uHov,uPose;varying vec4 vC;
float on(float a,float b){return smoothstep(a,b,uP);}
float win(float a,float b,float c,float d){return on(a,b)*(1.-on(c,d));}
vec3 pal(float t){return .5+.5*cos(6.2831*(t+vec3(0.,.33,.67)));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 ball(vec2 h){float z=h.x*2.-1.,a=h.y*6.2831,q=sqrt(1.-z*z);return vec3(q*cos(a),z,q*sin(a));}
vec2 cpow(vec2 z,float n){float r=pow(max(length(z),1e-5),n),a=atan(z.y,z.x)*n;return r*vec2(cos(a),sin(a));}
vec2 cmul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
`+AXES+`void main(){
  vec3 P=vec3(0),c=vec3(0);float eye=3.2,show=0.,size=1.,big=pow(fract(aR.w*7.77),12.);
  if(uN<1.5){                                        // three equations, no luck involved
    float lost=on(.66,.88);show=win(.30,.40,.84,.92);
    P=aX.xyz*.92;P.xz*=rot(uT*.16+uM.x*.8);P.yz*=rot(-.12+uM.y*.3);
    P+=lost*lost*(ball(aR.xy)*(.25+1.5*aR.z)+.12*sin(uT*3.+aR.xyz*40.));
    float run=pow(fract(aX.w*36.-uT*.16),22.),drawn=step(aX.w,on(.31,.47)*1.01);
    c=mix(vec3(1.,.56,.18),vec3(1.,.92,.70),run)*(.16+run*3.4)*drawn;c=mix(c,vec3(.50,.28,1.)*(.25+.5*step(.7,fract(uT*(1.+aR.y)+aR.z*9.))),lost);
    size=1.+run*1.6;
  }else if(uN<2.5){
    if(uP<.45){                                      // point, line, square, cube, and the one after
      show=win(.01,.04,.33,.40);float e=floor(aR.x*31.999),ax=floor(e/8.),b=mod(e,8.);
      vec3 s=vec3(mod(b,2.),mod(floor(b/2.),2.),floor(b/4.))*2.-1.;float t=aR.y*2.-1.;
      vec4 v=ax<.5?vec4(t,s):ax<1.5?vec4(s.x,t,s.yz):ax<2.5?vec4(s.xy,t,s.z):vec4(s,t);
      vec4 g=vec4(on(.03,.07),on(.085,.125),on(.14,.18),on(.195,.25));v*=g;
      float a=uT*.45+uM.x,k=uT*.31+uM.y,f=g.w;v.xw*=rot(a*f);v.zw*=rot(k*f);v.xz*=rot(uT*.35*g.z+.5*g.z);v.yz*=rot(.42*g.z);
      float w=1.55/(2.75-v.w);P=v.xyz*w*.92;P+=(ball(aR.zw)*.006)*(1.+big*4.);
      float run=pow(fract(aR.y*1.5-uT*.4+e*.17),16.);
      c=mix(vec3(.30,.55,1.),vec3(1.,.70,.34),clamp(v.w*.5+.5,0.,1.))*(.30+run*2.4)*(.35+w*.9);if(g.x<.5)c*=.25+g.x;
    }else{                                           // six more, rolled up too small to see
      show=win(.64,.74,.93,.97);float n=5.,x=aR.x*n,y=aR.y*n,k1=floor(x),k2=floor(y);x=fract(x);y=fract(y);
      float m=aR.z<.42?1.:0.,l=aR.z>.72?1.:0.;x=mix(x,floor(x*9.+.5)/9.,m);y=mix(y,floor(y*9.+.5)/9.,l);
      float th=x*1.5708,ph=(y*2.-1.)*1.05*on(.65,.80);
      vec2 z1=vec2(cos(th)*cosh_(ph),-sin(th)*sinh_(ph)),z2=vec2(sin(th)*cosh_(ph),cos(th)*sinh_(ph));
      z1=cmul(cpow(z1,2./n),vec2(cos(6.2831*k1/n),sin(6.2831*k1/n)));z2=cmul(cpow(z2,2./n),vec2(cos(6.2831*k2/n),sin(6.2831*k2/n)));
      float a=uT*.22+uM.x*1.4;P=vec3(z1.x,z2.x,cos(a)*z1.y+sin(a)*z2.y)*.88;
      P.xz*=rot(uT*.17);P.yz*=rot(.5+uM.y*.6);
      c=pal((k1+k2*2.)*.11+y*.18+.55)*(.16+.55*max(m,l))+vec3(.9,.95,1.)*.35*pow(fract(uT*.2+x+k1*.2),30.);c*=1.35-P.z*.42;
    }
  }else if(uN<3.5){                                  // every throw comes up every way
    show=win(.01,.05,.36,.46);float grow=on(.02,.27),t=aR.y*grow,b=aR.x;P=vec3(-1.32+2.75*t,0.,0.);float amp=.46;
    for(int i=0;i<7;i++){float k=float(i);b*=2.;float s=step(1.,b);b=fract(b);s=s*2.-1.;float j=k*1.9+uT*.04;
      P.yz+=s*amp*vec2(cos(j),sin(j))*smoothstep(k,k+1.2,t*8.);amp*=.62;}
    P.yz*=rot(uT*.09+uM.x*.4);P+=ball(aR.zw)*.007*(1.+big*6.);
    float run=pow(fract(aR.y*2.-uT*.28),14.);c=mix(vec3(1.,.9,.75),pal(aR.x*.9+.05),smoothstep(.05,.45,t))*(.42+run*3.4+smoothstep(.02,.0,grow-aR.y*grow)*2.5*(1.-on(.24,.30)));size=1.15+run;
  }else if(uN<4.5){                                  // quiet lights, then a flat picture of them
    show=win(.35,.43,.90,.95);float C=on(.62,.70),front=pow(clamp((uP-.66)/.25,0.,1.),1.3)*3.6;
    float r=.10+2.3*pow(aR.z,.6);P=ball(aR.xy)*r;float flat_=smoothstep(-.05,.35,front-length(P.xz));P.y*=1.-flat_;
    P.xz*=rot(uT*.02);float d=length(P.xy),ping=exp(-pow((length(P)-uFx.x*.9)*7.,2.))*exp(-uFx.x*.4);
    P.yz=rot(C*.98)*P.yz;
    c=mix(vec3(.55,.70,1.),vec3(1.,.82,.60),fract(aR.w*9.))*(.10+.10*sin(uT*(1.+aR.x*3.)+aR.y*50.)+ping*.9+big)*step(aR.w,.35);c*=1.-flat_*.8;
  }else if(uN<5.5){                                  // the way silicon atoms like to stand
    show=win(.01,.06,.29,.36);vec3 i=floor(aR.xyz*2.999)-1.;float b=floor(fract(aR.w*13.7)*4.);
    vec3 o=b<.5?vec3(0.):b<1.5?vec3(0.,.5,.5):b<2.5?vec3(.5,0.,.5):vec3(.5,.5,0.);vec3 q=i+o,sg;
    float h=fract(aR.w*91.3),t=fract(aR.w*517.1);vec2 e=fract(vec2(aR.x,aR.y)*vec2(733.1,911.7));
    if(h<.45){q+=ball(e)*.062+step(.5,fract(aR.z*77.7))*.25;}
    else{float s=floor(fract(aR.z*413.)*4.);sg=s<.5?vec3(0.):s<1.5?vec3(0.,.5,.5):s<2.5?vec3(.5,0.,.5):vec3(.5,.5,0.);q=mix(q+.25,q+sg,t)+ball(e)*.012;}
    float r=length(q),grow=on(.02,.24)*2.9;P=(q-.35)*.80;P.xz*=rot(uT*.14+uM.x*.8);P.yz*=rot(.45+uM.y*.5);eye=mix(4.4,2.9,on(.05,.33));
    float beat=pow(.5+.5*sin(r*3.-uT*1.7),12.);
    c=(h<.45?mix(vec3(.25,.65,1.),vec3(.80,.55,1.),step(.5,fract(aR.z*77.7)))*(.75+beat*2.6):vec3(.35,.60,1.)*(.55+3.*pow(fract(t-uT*.6+aR.x*7.),18.)))*smoothstep(grow,grow-.3,r);
    c*=smoothstep(.0,.9,P.z+eye);
  }else if(uN>8.5){                                  // a cube in N dimensions: every corner, every edge
    float n=dims(uP),d=on(.69,.79),go=on(.885,.97),ax=floor(aR.y*12.),id=floor(aR.x*4095.99),t=aR.z*2.-1.;if(ax>=n)ax=mod(ax,3.);
    vec3 a0,a1,a2;float far=0.;
    for(int i=0;i<12;i++){
      float j=float(i),s=mod(id,2.)*2.-1.;id=floor(id*.5);if(abs(j-ax)<.5)s=t;
      vec3 k=axis(j,n,uT,uM.x);if(i==0)a0=k;if(i==1)a1=k;if(i==2)a2=k;
      P+=s*clamp(n-j,0.,1.)*k;far+=s*sin(j*2.4+uT*.3)*step(j,n);
    }
    P*=1.15;P+=ball(aR.xy)*.006*(1.+big*5.);show=on(.05,.18);
    float run=pow(fract(aR.z*.5-uT*.22+aR.w*5.),14.);c=mix(mix(vec3(1.,.70,.38),vec3(.62,.70,1.),.5+.5*sin(far)),pal(ax/12.+.5),.22)*(.10+run*1.5+big*.6)*mix(1.,2.6,on(.26,.46));
    eye=mix(mix(8.2,4.6,on(-.02,.30)),2.9,on(.24,.46));
    // with only three of them left, it is a thing you could hold
    float pipy=step(.52,fract(aR.w*37.7));vec2 h=fract(aR.xy*vec2(71.3,53.9));vec3 q=P/1.15;
    if(pipy>.5){
      float k=floor(fract(aR.w*913.1)*21.),f=k<.5?1.:k<2.5?2.:k<5.5?3.:k<9.5?4.:k<14.5?5.:6.,i=k-(f*(f-1.)*.5);vec2 g=vec2(0.);
      if(!(mod(f,2.)>.5&&i<.5)){float j=i-mod(f,2.),sg=mod(j,2.)<.5?1.:-1.,w=floor(j*.5);g=sg*(w<.5?vec2(1.,1.):w<1.5?vec2(1.,-1.):vec2(1.,0.))*.50;}
      g+=vec2(cos(h.x*6.2831),sin(h.x*6.2831))*.17*sqrt(h.y);vec3 u=f<1.5?vec3(g.x,1.,g.y):f<2.5?vec3(1.,g):f<3.5?vec3(g,1.):f<4.5?vec3(g,-1.):f<5.5?vec3(-1.,g):vec3(g.x,-1.,g.y);
      q=a0*u.x+a1*u.y+a2*u.z;}
    q*=.33;q.xy*=rot(uT*.30);q.yz*=rot(uT*.23+.6);P=mix(P,q,d);eye=mix(eye,2.5,d);show*=1.-on(.95,.99);
    c=mix(c,mix(vec3(.62,.66,1.),vec3(1.,.70,.36),pipy)*(.15+run*.7),d);
    // and what was shut up in it: the letters, and two swarms, wound opposite ways like charges in a chamber
    if(uFx.x>0.){
      float k=clamp(uFx.x*7.-.35-aX.z*.45-aR.w*.35,0.,1.),pick=fract(aR.w*53.31),sd=aX.w<1.?-1.:1.,close=uPose.z,bl=uPose.w,S=uHov.w;k=k*k*(3.-2.*k);
      float hv=sd<0.?uHov.x:uHov.y;vec2 hd=sd<0.?uHands.xy:uHands.zw,dir=vec2(-sd*cos(uPose.x),sin(uPose.x)),mid=hd+dir*.14*S;vec3 warm=sd<0.?vec3(1.,.62,.24):vec3(.34,.72,1.);
      vec2 f=aX.xy;float dep=0.,glint=pow(.5+.5*sin(aX.z*9.-uT*1.6+aR.w*.8),16.);vec3 lit=warm*(.04+glint*.32+big*.5)*(pick<.30?1.-.85*smoothstep(.28,.36,uFx.x)*(1.-smoothstep(.62,.70,uFx.x)):1.);
      if(pick<.30){float bk=smoothstep(0.,.35,close),ba=aR.x*6.2831+sd*uT*2.+aR.z*5.,br=S*.24*sqrt(aR.z);vec2 core=hd+dir*.05*S+vec2(cos(ba),sin(ba)*.8)*br;f=mix(f,core,bk);f+=bk*(1.-bk)*vec2(sin(aR.y*40.),cos(aR.x*50.))*.5*S;lit*=mix(1.,.55,bk);f+=.0035*vec2(sin(uT*1.7+aR.x*40.),cos(uT*1.4+aR.y*40.));}
      else if(pick<.78){                             // held near, never touching
        float a=6.2831*aR.x+sd*uT*(.22+.55*aR.y),R=(.62+.95*pow(aR.z,1.5))*S*(1.+.12*sin(uT*.8+aR.y*30.))*(1.-.25*hv),i=(aR.y-.5)*2.2;
        vec3 o=vec3(cos(a)*R*1.45,sin(a)*R*.8*cos(i),sin(a)*R*sin(i));o.xy*=rot(-sd*uPose.x);f=mid+o.xy;dep=o.z;
        lit=mix(warm,pal(aR.z*.6+uT*.05),.28)*(.24+1.5*big+.7*pow(fract(aR.x*3.-sd*uT*.2),9.)*(1.+hv*1.5)+hv*.22);size=1.1+big*.7;
      }else if(pick<.92){                            // tracks: a charge losing its speed in a magnetic field
        float id=floor(aR.x*26.),h1=fract(id*.6180),h2=fract(id*.7548),t=aR.y,life=fract(uT*.11+h1),a=sd*(t*17.+h2*6.28),R=S*(.05+.24*h2)*exp(-t*2.6);
        f=mid+S*vec2((h1-.5)*2.7,(h2-.5)*1.9)+vec2(cos(a),sin(a))*R+vec2(t*.10*sd,0.)*S;
        size=1.2;lit=warm*(.65+2.6*smoothstep(.05,0.,abs(life*1.3-t)))*step(t,life*1.3)*smoothstep(1.,.75,life);
      }else{                                         // now and then a pair finds each other
        float id=floor(aR.x*22.),t=fract(uT*.37+id*.618),n=floor(uT*.37+id*.618);vec2 h=fract(vec2(id*.7548+n*.37,id*.5698+n*.71));float a=h.x*6.28,s=aR.y<.5?-1.:1.;
        vec2 at=(uHands.xy+uHands.zw)*.5+(h-.5)*vec2(.55,.75)*(1.-close*.8),d=vec2(cos(a),sin(a));float g=max(t-.35,0.)/.65;
        f=t<.35?at+s*d*(.35-t)*.55+vec2(d.y,-d.x)*s*.02:at+d.yx*vec2(1.,-1.)*s*(g*.55-aR.z*.07*step(.02,g));
        f+=.004*(aR.zw-.5);lit=t<.35?(s<0.?vec3(1.,.62,.24):vec3(.34,.72,1.))*.8:vec3(1.,.93,1.)*(.35+4.*exp(-g*16.))*(1.-g);
      }
      vec3 L=vec3((f-uC)/uZoom/1.5*2.5,0.);L.xy*=1.+dep*.35;L.z=dep*.9;
      float way=sin(k*3.1416);vec3 o=ball(aR.xy)*(.5+aR.z);o.xy*=rot(k*5.+uT*.2);
      P=mix(P,L,k)+o*way*.75;c=mix(c,lit,k)+c*way*1.2;
      if(bl>0.){float q=pow(bl,.62);vec3 d=ball(aR.xy);P+=(d*(.5+5.*aR.z*aR.z)+vec3(d.y,-d.x,0.)*sd*1.1)*q*1.6;c=mix(c,mix(vec3(1.,.8,.6),warm,.5)*(.35+big*2.),min(1.,bl*8.))*(1.-smoothstep(.35,.7,bl));}
    }
    P+=go*go*ball(aR.xy)*5.*(.2+aR.z);
  }else if(uN>7.5){
    if(uP<.46){                                      // everything else that is falling in beside you
      show=on(.05,.14)*(1.-on(.40,.45));eye=0.;float k=fract(aR.x+uT*.05*(1.+aR.w)+uP*2.5),z=.12+9.*(1.-k)*(1.-k),a=aR.y*6.2831+z*.35+uT*.06;
      P=vec3(vec2(cos(a),sin(a))*(.22+1.5*aR.z),z);c=mix(vec3(1.,.62,.32),vec3(.50,.66,1.),step(.45,aR.w))*(.10+big*1.6)*smoothstep(0.,.15,k);
    }else if(uP<.665){                               // a ball of dust, to show which way space is being pulled
      show=on(.46,.50)*(1.-on(.61,.655));eye=3.0;float w=uT*.42+uP*20.,m=.35+.9*on(.44,.64);vec3 k=vec3(sin(w),sin(w+2.094),sin(w+4.189))*m;
      P=ball(aR.xy)*(.55+.45*pow(aR.z,.3))*exp(k)*.8;P.xy*=rot(uT*.13);c=mix(vec3(1.,.70,.36),vec3(.55,.50,1.),aR.z)*(.09+big*.9);
    }else{                                           // you, and you, and you
      show=on(.665,.70)*(1.-on(.93,.975));float n=floor(aR.y*8.),z=fract(floor(aR.w*5.)/5.+uT*.035+uP*1.9),s=exp(z*3.4-1.9),a=n*.7854+uT*.10*(mod(floor(aR.w*5.),2.)*2.-1.)+z*1.6;
      vec2 q=aX.xy*.9+vec2(0.,1.04);q*=rot(a);P=vec3(q*s*.9,0.);P=mix(P,ball(aR.xz)*1.5*sqrt(aR.y),on(.78,.86));P*=1.-.99*pow(on(.90,.975),.6);eye=1.5;
      c=mix(vec3(.45,.62,1.),vec3(1.,.72,.42),z)*(.05+aX.w*.30+aX.z*.10+big*.5)*smoothstep(0.,.15,z)*smoothstep(1.,.8,z)*(1.-.55*on(.78,.86));
    }
  }else if(uN>6.5){
    if(uP<.30){                                      // what was in the die
      show=win(.02,.08,.20,.235);eye=mix(1.5,3.9,on(.03,.22));float r=.05+2.7*pow(aR.x,.75),arm=floor(aR.y*2.)*3.1416,a=arm-log(r+.06)*2.6+uT*.05+(aR.z-.5)*(.5+.9*aR.w*aR.w);
      if(aR.w>.82)a=aR.z*6.2831;P=vec3(cos(a)*r,(fract(aR.z*37.)-.5)*.20*exp(-r*.6),sin(a)*r);
      P.xz*=rot(uT*.05+uM.x*.7);P.yz*=rot(.52+uM.y*.35-.25*on(.05,.22));
      c=mix(vec3(1.,.74,.46),vec3(.50,.68,1.),smoothstep(.1,1.4,r))*(.16+.35*pow(.5+.5*sin(uT*(1.+aR.y*2.)+aR.x*90.),4.)+big*1.4);
    }else if(uP<.72){                                // stars that turn out to be somebody
      float in_=on(.37,.50),turn=on(.60,.665),d=clamp(in_*1.7-aR.w*.7,0.,1.);d=d*d*(3.-2.*d);show=on(.37,.43)*(1.-on(.650,.685));
      vec3 far=ball(aR.xy)*(1.2+2.6*aR.z);far.xz*=rot(uT*.05+d*3.);
      P=mix(far,vec3(aX.xy*2.1,(.5-aX.z)*.22),d);P+=.010*sin(uT*(1.+aR.x)+aR.yzx*40.)*d;
      P.xz*=rot(turn*3.1416+uM.x*.10*d);P+=ball(aR.yz)*turn*turn*.35;eye=mix(3.2,.7,on(.625,.68));
      float gl=pow(fract(aR.x*5.-uT*.12+aX.y),20.);
      c=mix(vec3(.42,.62,1.),vec3(1.,.84,.62),aX.z)*(.10+aX.z*.34+aX.w*.40+gl*1.3+big*.7*(1.-d*.6));
    }else{                                           // and down the drain, round and round
      show=on(.80,.84)*(1.-on(.95,.98));eye=1.5;float k=fract(aR.x-uT*.035*(1.+aR.w)),r=exp(k*5.-3.9),a=floor(aR.y*5.)*1.2566+k*5.*.31*6.2831*.5+uT*.1+(aR.z-.5)*.35;
      P=vec3(cos(a)*r,sin(a)*r,0.);c=mix(vec3(1.,.60,.28),vec3(.55,.60,1.),step(.5,fract(aR.y*13.)))*(.16+big*1.2)*smoothstep(0.,.2,k)*smoothstep(1.,.8,k);
    }
  }else{                                             // the edge of the end of the world
    show=win(.34,.37,.56,.60);float k=clamp((uP-.33)/.27,0.,1.),R=.02+6.2*pow(k,2.2);vec3 d=ball(aR.xy);
    P=vec3(.25,.12,5.)+d*R*(1.+.06*pow(aR.z,6.)*(1.+sin(uT*4.+aR.w*50.)));eye=0.;
    c=mix(vec3(1.,.45,.16),vec3(.75,.90,1.),pow(aR.z,3.))*(.10+1.3*step(.93,fract(uT*(.6+aR.w)+aR.y*31.)));
  }
  float z=P.z+eye;vec2 pos=uC+P.xy/max(z,.05)*1.5*uZoom;float q=on(.92,1.);pos=mix(pos,uC,q*q);
  gl_Position=vec4(pos*2.*min(uRes.x,uRes.y)/uRes,0.,1.);if(z<.12)gl_Position=vec4(9.);
  gl_PointSize=clamp((1.05+big*1.8)*size*3.3/max(z,.3)*uDot,1.,11.);
  vC=vec4(c*show*.62,1.);
}`.replace('void main', 'float cosh_(float x){return .5*(exp(x)+exp(-x));}float sinh_(float x){return .5*(exp(x)-exp(-x));}\nvoid main');
