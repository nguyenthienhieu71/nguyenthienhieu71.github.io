// Someone, between the blast and the first light, in a space of N dimensions.
// Nothing here is drawn as a figure. It is a lattice in up to twelve dimensions, and the picture is the thin
// three-dimensional slice of it that eyes can hold: sheets come out of nowhere, pass, and never repeat.
import { TOOLS, AXES } from './worlds.js';

export const PRESENCE = TOOLS + AXES + `
uniform sampler2D uInk;   // the letters, and how near one is
vec3 K[12];float W[12];float F[12];float NN;
vec3 film(float t){return .5+.5*cos(6.2831*(t*vec3(1.,1.12,1.28)+vec3(.02,.20,.42)));}   // a soap bubble's colours
/* the light it stands in, and the clouds under it */
vec3 heaven(vec3 ro,vec3 rd,vec2 sc,float D){
  float r=length(sc)*D/6.,l=length(sc)+1e-4;vec2 u=sc/l;
  float day=on(.30,.62);
  vec3 c=mix(vec3(.010,.009,.030),vec3(.040,.026,.085),day)*(.6+.8*exp(-abs(rd.y)*3.));
  float ray=pow(vn(u*4.+uT*.03),2.)*.8+pow(vn(u*11.-uT*.045),3.)*.9+pow(vn(vec2(abs(u.x)*23.,u.y*23.)+uT*.02),5.);
  c+=mix(vec3(1.,.58,.26),vec3(1.,.82,.58),day)*(ray*.42*exp(-r*.75)+.16*exp(-r*1.6)+.030/(r*r+.09));
  c+=vec3(1.,.86,.66)*(.0035/(abs(sc.x)+.0035))*exp(-abs(sc.y)*.9)*(.35+.35*on(.02,.2));   // one line, from the bottom of everything to the top
  c+=sky(rd,.12)*(1.-.6*day);
  if(rd.y<-.004){
    float t=(-2.55-ro.y)/rd.y;vec2 p=(ro+rd*t).xz;float f=fbm(p*.42+vec2(uT*.03,0.)),g=fbm(p*1.3+f*2.-uT*.04);
    float far=length(p),lit=exp(-far*.16);float cl=smoothstep(.30,.95,f*.65+g*.5);
    vec3 s=mix(vec3(.010,.012,.045),vec3(1.,.66,.42),lit*(.06+cl*cl*1.25))+vec3(.16,.20,.60)*cl*.13;
    s+=vec3(1.,.80,.56)*exp(-abs(p.x)*2.2)*lit*(.25+g*.5);                               // the line again, lying on the clouds
    c=mix(c,s,smoothstep(.0,.05,-rd.y)*exp(-max(t-6.,0.)*.030));
  }
  return c;
}
vec2 ink(vec2 q){vec2 a=abs(q)/uFx.zw;return a.x<.995&&a.y<.995?texture2D(uInk,vec2(.5+.5*q.x/uFx.z,.5-.5*q.y/uFx.w)).rg*smoothstep(.995,.90,a.x)*smoothstep(.995,.80,a.y):vec2(0);}
/* the same words again and again, each time one step further along a direction you cannot point in */
vec3 said(vec2 f,float w){
  vec3 c=vec3(0);vec2 o=f-vec2(0.,uFx.y);float deep=smoothstep(.10,.55,w),gone=smoothstep(.90,1.,w);
  for(int i=0;i<16;i++){
    float z=fract(float(i)/16.-uT*.035-gone*1.5),s=exp((1.75-z*4.2)*deep)*(1.+gone*2.),a=(z-.42)*(1.5+1.1*sin(uT*.13)+uM.x*2.)*deep;
    vec2 q=o+(z-.42)*deep*vec2(.10*sin(uT*.31)+uM.x*.25,.08*cos(uT*.23)+uM.y*.25);q*=rot(a);q/=s;
    q+=.012*z*sin(q.yx*(14.+z*20.)+uT)*deep;
    vec2 t=ink(q);float line=smoothstep(.05,.5,t.r)*smoothstep(1.,.5,t.r),show=smoothstep(.02,.16,z)*smoothstep(1.,.62,z);
    c+=film(z*1.3+q.x*.35+uT*.03)*(line*.95+t.r*.16+t.g*t.g*.05)*show*(1.-z*.45);
  }
  float calm=smoothstep(uFx.w-.12,uFx.w-.04,o.y)*smoothstep(uFx.w+.42,uFx.w+.26,o.y)*smoothstep(.72,.42,abs(o.x));   // quiet behind the sentence
  return c*smoothstep(.08,.30,w)*(1.-gone)*(1.-.78*calm);
}
/* how high the lattice is here, and which way is up */
vec4 lattice(vec3 p){
  float v=0.;vec3 g=vec3(0);
  for(int j=0;j<12;j++){float a=dot(p,K[j])+F[j];v+=W[j]*cos(a);g-=W[j]*sin(a)*K[j];}
  return vec4(g,v)/sqrt(NN);
}
void main(){
  vec2 sc=(bend(frame())-uC)/uZoom;float l1=length(sc);
  NN=dims(uP);float w=uFx.x,rv=smoothstep(.05,.38,w)*(1.-smoothstep(.90,1.,w));vec2 fz=bend(frame());
  if(w>0.){NN=mix(NN,4.,rv);vec2 gz=vec2(ink(fz-vec2(-.012,uFx.y)).g-ink(fz-vec2(.012,uFx.y)).g,ink(fz-vec2(0.,uFx.y-.012)).g-ink(fz-vec2(0.,uFx.y+.012)).g);sc-=gz*.22*rv;}   // space leans toward what is written
  for(int j=0;j<12;j++){
    float k=float(j);W[j]=clamp(NN-k,0.,1.);K[j]=axis(k,NN,uT,uM.x)*sqrt(NN)*mix(1.65,2.45,on(.22,.60));
    F[j]=uT*(.16+.045*mod(k*5.,7.))*(mod(k,2.)*2.-1.)+k*1.7+uM.y*sin(k*2.1)*1.6+uP*9.*sin(k*1.3+.4);   // moving through the directions you do not have
  }
  float in_=on(.24,.46),out_=on(.665,.80),D=mix(mix(8.2,4.6,on(-.02,.30)),.4,in_);
  vec3 ro=vec3(0.,mix(-1.1,0.,in_),-D),rd=normalize(vec3(sc,mix(1.5,1.05,in_)));rd.yz*=rot(atan(ro.y/max(D,1.)));
  vec3 c=heaven(ro,rd,sc,max(D,3.))*(1.-.97*on(.27,.45));
  float ground=rd.y<-.004?(-2.55-ro.y)/rd.y:1e3;ground=mix(ground,1e3,on(.27,.40));
  rd.xy*=rot(in_*(uT*.045+uP*2.4));rd.xz*=rot(in_*(.5*sin(uT*.07)+uM.x*.3));
  // it has no surface of its own: the place where there is more room than there should be
  float B=mix(mix(.5,1.75,on(.0,.22)),9.,in_);B=mix(B,.0,out_);B=max(B,rv*8.);
  float b=dot(ro,rd),h=b*b-dot(ro,ro)+(B+.6)*(B+.6),left=1.;vec3 s=vec3(0);
  if(h>0.&&B>.01){
    h=sqrt(h);float t=max(-b-h,.10),end=min(min(-b+h,ground),t+mix(5.2,6.6,in_)),st=(end-t)/62.,t0=t;
    vec4 f=lattice(ro+rd*t);float was=f.w*1.55+.5;vec4 g=f;
    if(st>0.)for(int i=0;i<62;i++){
      t+=st;g=lattice(ro+rd*t);float now=g.w*1.55+.5,lo=floor(min(was,now)),hi=floor(max(was,now));
      if(hi>lo){                                     // crossed a sheet
        float x=clamp((hi-was)/(now-was),0.,1.),tt=t-st*(1.-x);vec3 p=ro+rd*tt,n=normalize(mix(f.xyz,g.xyz,x)+1e-5);
        float ed=smoothstep(0.,.55,B-length(p)+.35*g.w)*smoothstep(.10,.9,tt)*smoothstep(1.,.72,(t-t0)/max(end-t0,.01));
        float cs=abs(dot(n,rd)),fr=pow(1.-cs,3.),lv=hi;vec3 r=reflect(rd,n);
        vec3 tint=mix(film(cs*.9+lv*.27+tt*.05+uT*.02),vec3(1.,.72,.40),.30)*vec3(1.06,.70,1.12)+vec3(.03,.0,.07);
        float key=pow(max(dot(r,normalize(vec3(.35,.8,.45))),0.),26.)*1.6+smoothstep(.10,0.,abs(r.x-.25*r.y))*.32;
        float heart=smoothstep(1.5,2.6,lv);          // where every direction agrees at once
        float wire=(smoothstep(.07,.0,abs(fract(dot(p,K[2])*.95+F[2]*.3)-.5))+smoothstep(.07,.0,abs(fract(dot(p,K[1])*.95+F[1]*.3)-.5)))*.42*on(.12,.45);
        float al=clamp(.045+.80*fr+heart*.55+wire*.12,0.,.94)*ed;
        vec3 k=tint*(.05+1.15*fr)+vec3(1.,.93,.82)*key+vec3(1.,.70,.36)*heart*(.25+.9*cs*cs)+tint*wire;
        k*=.35+.9*exp(-tt*.35);
        s+=left*al*k*1.45+left*ed*vec3(1.,.95,.88)*key*.10;left*=1.-al;if(left<.02)break;
      }
      was=now;f=g;
    }
  }
  c=c*left+s;
  if(w>0.){float near=ink(fz-vec2(0.,uFx.y)).g;c*=mix(1.,.40,rv)*(1.-.72*near*rv);c+=said(fz,w)*(1.-.80*smoothstep(.0,.6,near)*smoothstep(.2,.4,w));}
  c+=vec3(1.,.72,.42)*.010/(l1*l1+.05)*(1.-in_*.6);                                       // a centre, everywhere you look for one
  float lum=on(.885,.985),front=lum*2.1-l1*(1.+.10*(vn(sc/(l1+1e-3)*6.+uT*.1)-.5));       // let there be
  c+=vec3(1.,.66,.34)*exp(-abs(min(front,0.))*5.)*lum*.8;c=mix(c,mix(vec3(1.5,.98,.52),vec3(1.7,1.55,1.30),smoothstep(0.,.7,front)),smoothstep(-.02,.16,front));
  put(c/(1.+max(c-.8,0.)*.5));
}`;
