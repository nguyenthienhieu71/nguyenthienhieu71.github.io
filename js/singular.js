// The last fall, through your own eyes: across the horizon, down the hole, and into the place where the sums stop.
import { COMMON } from './thrower.js';

export const SINGULAR = COMMON + `
/* outside, seen for the last time */
vec3 outside(vec2 sc,float h){
  float r=length(sc)+1e-4,x=r/h,k=on(.0,.20);vec2 u=sc/r;float l=log(x);
  float f=fbm(vec2(l*7.-uT*.35,u.x*2.1+2.))*.6+fbm(vec2(l*19.-uT*.6,u.y*2.7))*.55;
  vec3 hot=mix(mix(vec3(1.,.84,.58),vec3(1.,.32,.08),smoothstep(0.,.9,l)),mix(vec3(.85,.93,1.),vec3(.30,.45,1.),smoothstep(0.,1.1,l)),k*.85);   // light falling in with you turns blue
  vec3 c=hot*smoothstep(.0,.14,l)*exp(-l*1.5)*(.10+f*f*2.0)*(1.-.45*k)+hot*exp(-pow(l*(22.+30.*k)-.8,2.))*1.3;
  c+=hot*pow(vn(u*9.+uT*.06),4.)*exp(-l*.5)*smoothstep(0.,.4,l)*1.1;
  c+=stars(sc*(1.+k*.6)/(1.+.4/x)+3.,.22)*(1.+k);
  return c*step(0.,l);
}
/* the way down. The whole sky you left is squeezed into one bright ring. */
vec3 ribs(vec2 d,float l,float t){
  float a=n3(vec3(d*5.5,l*1.1+t)),b=n3(vec3(d*13.+4.,l*1.9+t*1.7)),c=n3(vec3(d*2.2-3.,l*2.3+t*.6));
  return vec3(pow(1.-abs(a*2.-1.),7.),pow(1.-abs(b*2.-1.),9.),c);
}
vec3 down(vec2 sc){
  float go=on(.14,.46),r=length(sc)+1e-4,t=uT*.55+uP*26.;vec3 col=vec3(0);
  for(int i=0;i<3;i++){                              // red, green and blue do not fall quite alike
    float s=float(i)-1.,q=r*(1.+s*(.02+.05*go)),l=log(q);vec2 d=normalize(sc)*rot(l*(.55+go*.9)+uT*.07+s*.03*go);
    vec3 n=ribs(d,l,t);float v=n.x*(.35+n.z)+n.y*.45*n.z;
    vec3 w=i==0?vec3(1.,.10,.12):i==1?vec3(.10,.85,.25):vec3(.22,.20,1.);
    col+=w*v*(i==0?mix(.75,1.15,n.z):i==1?.55:mix(1.2,.8,n.z));
  }
  col*=smoothstep(.015,.30,r)*(1.1+.7*go);
  float R=mix(1.25,.46,on(.18,.44)),e=(r-R*(1.+.03*sin(atan(sc.y,sc.x)*3.+uT)))/(.018+.03*(1.-go));
  float sp=vn(normalize(sc)*26.+uT*.2)*.8+vn(normalize(sc)*70.)*.9;
  col+=(vec3(1.,.95,.88)*exp(-e*e)*(.5+sp)+pal(e*.10+.6)*exp(-abs(e)*.45)*.30*sp);
  float e2=(r-R*.62)/(.010+.01*(1.-go));col+=vec3(.7,.8,1.)*exp(-e2*e2)*.35*sp*go;
  return col;
}
/* your own two arms, falling faster at the far end */
vec4 arms(vec2 sc){
  float r=length(sc)+1e-4,l=log(r),pull=on(.18,.43),a=atan(sc.x,-sc.y);vec4 o=vec4(0);
  for(int i=0;i<2;i++){
    float s=float(i)*2.-1.,mid=s*(.80-.10*pull)+.05*sin(l*3.+uT*.9+s)+.25*pull*l*s*.4,w=.215-.05*pull,x=(a-mid)/w;
    float cuff=mix(.50,.27,pull),g=l-log(cuff);
    if(abs(x)<1.&&r<2.2){
      float edge=smoothstep(1.,.93,abs(x)),lit=sqrt(1.-x*x);vec3 c;float al=edge;
      if(g>0.){float band=smoothstep(.10,.03,abs(fract(l*(3.2-1.6*pull))-.5));
        c=mix(vec3(.20,.21,.25),vec3(.12,.12,.15),band)*(.75+.5*n3(vec3(x*5.,l*(9.-6.*pull),s)));
        if(g<.22)c=vec3(.62,.63,.70)*(1.-.5*smoothstep(.02,.0,abs(g-.11)));
      }else{                                         // glove, then fingers, then threads
        float reach=mix(1.05,2.7,pull),fin=smoothstep(-.28,-.42,g),n=4.,fx=fract((x*.5+.5)*n)*2.-1.,id=floor((x*.5+.5)*n);
        c=vec3(.56,.57,.64)*(.8+.25*n3(vec3(x*6.,l*7.,s+3.)));
        float gap=smoothstep(.96,.70,abs(fx)),len_=reach*(.86+.14*sin(id*1.9+1.));
        lit=mix(lit,sqrt(max(1.-fx*fx,0.))*.95,fin);al*=mix(1.,gap,fin)*smoothstep(-len_,-len_+.12,g);
        c=mix(c,vec3(1.,.72,.45)*1.6,smoothstep(-.7,-2.3,g));
      }
      c*=.16+1.05*lit*lit;c+=vec3(1.,.55,.28)*pow(abs(x),5.)*.55+vec3(.35,.5,1.)*pow(lit,6.)*.10;
      o=mix(o,vec4(c,1.),al);
    }
  }
  return o;
}
/* space, stretched one way and crushed the other two, and then the other way about */
float bits(vec3 p,vec3 K,out vec3 trap){
  p/=K;p=mod(p+2.,4.)-2.;float s=1.;trap=vec3(9.);
  for(int i=0;i<5;i++){
    p=abs(p);if(p.x<p.y)p.xy=p.yx;if(p.x<p.z)p.xz=p.zx;if(p.y<p.z)p.yz=p.zy;
    p.xy*=rot(.10*sin(uT*.23+float(i)));
    p=p*2.35-vec3(1.62,1.50,.62);s*=2.35;if(p.z<-.62)p.z=-1.24-p.z;
    trap=min(trap,vec3(abs(p.x),abs(p.y),dot(p,p)));
  }
  vec3 q=abs(p)-vec3(1.,.32,.32);return (length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.05)/s*min(K.x,min(K.y,K.z));
}
vec3 broken(vec2 sc){
  float w=uT*.42+uP*20.,amp=.16+.42*on(.44,.64);
  vec3 k=vec3(sin(w),sin(w+2.094),sin(w+4.189));k=k*amp+.35*amp*vec3(sin(w*2.7),sin(w*2.7+2.094),sin(w*2.7+4.189));   // always adds up to nothing: the volume goes elsewhere
  vec3 K=exp(k),ro=vec3(.0,.0,uT*.55+uP*30.)*K.z,rd=normalize(vec3(sc,.85)),tr,glow=vec3(0);
  ro.xy+=vec2(.12*sin(uT*.31),.12*cos(uT*.27));rd.xy*=rot(uT*.13+uP*5.);rd.xz*=rot(.18*sin(uT*.21)+uM.x*.4);rd.yz*=rot(-uM.y*.3);
  float t=.02+.03*h21(gl_FragCoord.xy);bool hit=false;
  for(int i=0;i<72;i++){float d=bits(ro+rd*t,K,tr);if(d<.0009*(1.+t*2.)){hit=true;break;}glow+=mix(vec3(1.,.42,.16),vec3(.30,.36,1.),smoothstep(.0,1.2,tr.y))*exp(-t*.5)*.0008/(d+.008);t+=d*.86;if(t>9.)break;}
  vec3 fog=mix(vec3(.10,.015,.12),vec3(.85,.36,.20),pow(max(1.-length(sc)*.9,0.),5.))*.42,c=fog;
  if(hit){
    vec3 p=ro+rd*t,n=vec3(0),z;for(int i=0;i<4;i++){vec3 e=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);n+=e*bits(p+e*.0012,K,z);}n=normalize(n+1e-6);
    float fr=pow(1.-max(dot(n,-rd),0.),3.),dif=.5+.5*dot(n,normalize(vec3(.3,.5,.7)));
    vec3 ink=mix(mix(vec3(.03,.32,.42),vec3(.50,.07,.46),smoothstep(.15,.8,tr.x)),vec3(1.,.50,.14),smoothstep(.9,2.4,tr.z));
    float run=pow(.5+.5*sin(p.z/K.z*3.-uT*3.+tr.x*5.),18.);
    c=ink*dif*dif*1.15+pal(dot(n,rd)*.8+tr.y*.3+uT*.03)*fr*.55+vec3(1.,.85,.6)*run*exp(-tr.y*5.)*1.5;c=mix(fog,c,exp(-t*.42));
  }
  return c*.85+glow*.22;
}
/* every moment you ever had, all at the same distance */
vec3 selves(vec2 sc){
  float r=length(sc)+1e-4,a=atan(sc.x,sc.y);vec3 col=vec3(.008,.004,.02);
  float rays=pow(.5+.5*cos(a*24.+uT*.3+log(r)*3.),14.);col+=vec3(.35,.22,.8)*rays*.10*smoothstep(0.,.6,r);
  for(int i=0;i<9;i++){
    float z=fract(float(i)/9.+uT*.035+uP*1.9),s=exp(z*4.4-3.1),odd=mod(float(i),2.),n=odd>.5?6.:8.,st=6.2832/n;
    float b=mod(a+(odd*2.-1.)*(uT*.10+z*1.6)+st*.5,st)-st*.5;vec2 q=vec2(sin(b),cos(b))*r/s;q.y-=1.04;if(abs(q.x)>.5||abs(q.y)>.5)continue;
    if(odd>.5)q=-q;                                  // half of them are falling the other way
    vec4 f=fig(q/.92);float g=f.a*(1.-fig(q/.92+vec2(.013,.010)).a)+f.a*(1.-fig(q/.92-vec2(.013,.010)).a);
    float show=smoothstep(0.,.14,z)*smoothstep(1.,.72,z);
    vec3 when=mix(vec3(.38,.55,1.),mix(vec3(1.,.80,.55),vec3(1.,.28,.20),smoothstep(.5,1.,z)),smoothstep(.1,.5,z));   // ahead is blue, behind is red
    col=mix(col,f.rgb*when*.85,f.a*show*.92);col+=when*g*show*.50;
  }
  return col+vec3(1.,.90,.75)*.010/(r*r+.012);
}
/* all of an endless plane, inside a circle, and the circle closing */
vec3 endless(vec2 sc,float R){
  vec2 z=sc/R;float r2=dot(z,z);if(r2>=.9995)return vec3(1.,.80,.55)*.006/(abs(sqrt(r2)-1.)*R+.012)*exp(-(sqrt(r2)-1.)*3.);
  vec2 m=vec2(cos(uT*.11),sin(uT*.17))*.55;           // falling through it, always at the middle of it
  float den=1.+2.*dot(m,z)+dot(m,m)*r2;z=((1.+2.*dot(m,z)+r2)*m+(1.-dot(m,m))*z)/den;z*=rot(uT*.15);
  const float P=7.;float cp=cos(3.14159/3.),sp=sin(3.14159/P),q=sqrt(cp*cp-sp*sp),D=cp/q,C=sp/q,st=6.28318/P,n=0.,near=9.;
  for(int i=0;i<18;i++){
    float a=atan(z.y,z.x);a=abs(mod(a+st*.5,st)-st*.5);z=length(z)*vec2(cos(a),sin(a));
    vec2 v=z-vec2(D,0.);float d=dot(v,v);if(d<C*C){z=vec2(D,0.)+v*C*C/d;n+=1.;}else break;
  }
  float w=1.-dot(z,z),line=abs(length(z-vec2(D,0.))-C)/w,spoke=abs(z.y)/w,core=length(z)/w,pet=abs(atan(z.y,z.x))/(st*.5);
  float tone=.5+.5*sin(n*1.7+uT*.25);vec3 hue=mix(mix(vec3(.05,.05,.30),vec3(.34,.04,.34),tone),vec3(.62,.22,.05),smoothstep(.75,1.,tone))*(.55+.45*mod(n,2.));
  vec3 c=hue*(.25+.75*exp(-core*2.2))+vec3(1.,.78,.46)*(.010/(line+.008))*.9+vec3(.45,.55,1.)*(.0035/(spoke+.006))*.6+vec3(1.,.90,.72)*exp(-core*core*900.)*1.6;
  for(int i=0;i<3;i++){float k=float(i),ro=.10+.115*k+.035*(1.-pet)*(1.+k)*cos(uT*.5+k*2.);c+=mix(vec3(1.,.62,.30),vec3(.50,.62,1.),k*.5)*.0032/(abs(core-ro)+.0035)*(.55+.45*pet);}
  c+=vec3(1.,.5,.25)*pow(1.-pet,10.)*exp(-core*5.)*.5;
  c*=.55+.75*pow(.5+.5*sin(core*9.-uT*2.2+n*1.3),2.);
  float rim=1.-r2;return c*smoothstep(0.,.05,rim)+vec3(1.,.82,.60)*exp(-rim*12.)*.8;
}
/* what stands between you and all of it: a pane of glass, for now */
vec3 shard(vec2 p){                                   // which piece, and how near its edge; it closes on itself after a full turn
  vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(float(x),float(y)),o=g+vec2(h21(vec2(i.x+g.x,mod(i.y+g.y,14.))),h21(vec2(i.x+g.x,mod(i.y+g.y,14.))+7.7))-f;float d=dot(o,o);if(d<a){b=a;a=d;id=vec2(i.x+g.x,mod(i.y+g.y,14.));}else if(d<b)b=d;}
  return vec3(sqrt(b)-sqrt(a),h21(id+1.3),h21(id+5.9));
}
void main(){
  vec2 fr=frame(),v=gl_FragCoord.xy/uRes*2.-1.;float q=on(.90,.985);
  float crack=on(.40,.64),off=on(.585,.655),glassy=1.-on(.64,.668);
  vec2 sc=(bend(fr)-uC)/uZoom;vec3 g=vec3(1.,0.,0.);float cut=0.;
  if(crack>.001&&glassy>.001){
    vec2 hub=fr-vec2(.30,.12);float R=length(hub)+1e-3;vec2 pp=vec2(log(R)*2.2+3.,atan(hub.y,hub.x)*2.2282);g=shard(pp);  // it spreads from one point
    float here=smoothstep(0.,.25,crack*2.3-R-.35*g.y);cut=here;
    sc+=(g.yz-.5)*(.05*here+off*1.4*(.3+g.y))*glassy;
  }
  vec3 c=vec3(0);
  float h=.085*exp(4.2*pow(on(-.02,.25),1.25)),in_=on(.02,.16),f3=on(.405,.465),f4=on(.615,.665),f5=on(.79,.835);
  if(f3<.998){
    float x=length(sc)/h;vec3 a=vec3(0);
    if(x>1.)a=uP<.27?outside(sc,h):vec3(0);else a=down(sc)*in_*smoothstep(1.,.80,x);
    vec4 k=arms(sc);float ar=on(.07,.14);a=mix(a,k.rgb,k.a*ar);c+=a*(1.-f3);
  }
  if(f3>.002&&f4<.998)c+=broken(sc)*f3*(1.-f4);
  if(f4>.002&&f5<.998)c+=selves(sc)*f4*(1.-f5);
  if(f5>.002)c+=endless(sc,mix(1.25,.0,pow(q,.62))+.004)*f5*(1.-on(.975,.995));
  // cracks catch the light; then the pieces go
  if(cut>0.)c=c*(1.-.35*cut*smoothstep(.05,.0,g.x)*glassy)+vec3(.85,.92,1.)*cut*glassy*(smoothstep(.035,.0,g.x)*.42+.05*g.z)*(1.-off*.5);
  // the rim of the helmet, a breath on the glass, and you, very faintly, looking back
  float rim=pow(pow(abs(v.x),2.8)+pow(abs(v.y+.03),2.8),.357)*(1.-.30*off),wear=1.-off;
  if(wear>.001){
    vec3 e=vec3(.018,.018,.026)+vec3(1.,.62,.34)*.35*exp(-pow((rim-1.0)*34.,2.))+vec3(.4,.55,1.)*.20*exp(-pow((rim-1.075)*26.,2.))*(.5+.5*v.y);
    float mist=smoothstep(.62,1.05,rim)*(.5+.5*sin(uT*1.25))*smoothstep(.35,-.8,v.y);
    c+=vec3(.55,.65,.85)*mist*.06*wear*(1.-in_*.3)+vec3(1.,.7,.45)*.05*exp(-pow((rim-.93)*16.,2.))*wear;
    c=mix(c,e,smoothstep(.965,.985,rim)*wear);
  }
  float r=length(fr-uC);c+=vec3(1.,.86,.66)*q*.0016/(r*r+.0006);
  put(c/(1.+max(c-.8,0.)*.5));
}`;
