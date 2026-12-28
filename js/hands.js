// Two hands, one of matter and one of antimatter, and what happens when they are put together.
// Nobody has these hands: the same films that fill the space around them fold, for a while, into the shape
// of a hand. So it is drawn as the space is, sheet by sheet, and the arm goes back to being only sheets.
import { TOOLS } from './worlds.js';

export const HANDS = TOOLS + `
uniform sampler2D uInk;
uniform vec4 uHands;      // where the two palms are
uniform vec4 uHov;        // pointed at, left and right; seconds since they met; size
uniform vec4 uPose;       // tilt, how far they have turned to face each other, how close, the blast
vec2 A,T,H;float sg,S,curl;mat2 J[4];
vec3 film(float t){return .5+.5*cos(6.2831*(t*vec3(1.,1.12,1.28)+vec3(.02,.20,.42)));}
/* everything here carries its slope with it: xyz which way is out, w how far */
vec4 cap(vec3 p,vec3 b,float r,float q){float h=clamp(dot(p,b)/dot(b,b),0.,1.);vec3 o=p-b*h;float l=length(o)+1e-5;return vec4(o/l,l-mix(r,q,h));}
vec4 mn(vec4 a,vec4 b,float k){float h=clamp(.5+.5*(b.w-a.w)/k,0.,1.);vec4 m=mix(b,a,h);m.w-=k*h*(1.-h);return m;}
/* out of the world and into the hand: fingers along x, thumb along y, palm toward z */
vec3 inn(vec3 p){
  p.xy-=H;p.x*=sg;p/=S;
  p.xy=vec2(p.x*A.x+p.y*A.y,-p.x*A.y+p.y*A.x);
  p.yz=vec2(p.y*T.x+p.z*T.y,-p.y*T.y+p.z*T.x);return p;
}
vec4 hand(vec3 p){
  vec3 q=(p-vec3(-.02,0.,.10*dot(p.xy,p.xy)-.02))/vec3(.40,.29,.115);float l=length(q)+1e-4;vec4 d=vec4(normalize(q/vec3(.40,.29,.115)),(l-1.)*.115*mix(1.,2.2,clamp(l-1.,0.,1.)));
  d=mn(d,cap(p-vec3(-.28,.0,-.01),vec3(-.52,-.03,-.03),.135,.098),.20);
  d=mn(d,cap(p-vec3(-.80,-.03,-.04),vec3(-2.4,-.30,-.30),.098,.24),.12);
  vec3 th=p-vec3(-.20,.17,.05);d=mn(d,cap(th,vec3(.27,.20,.12),.105,.072),.13);
  d=mn(d,cap(th-vec3(.27,.20,.12),vec3(.25,.07,.07),.068,.054),.04);d=mn(d,cap(th-vec3(.52,.27,.19),vec3(.20,.0,.02),.054,.026),.03);
  if(p.x>-.35)for(int i=0;i<4;i++){
    float k=float(i),L=k<.5?1.02:k<1.5?1.12:k<2.5?1.03:.80,r=k>2.5?.050:.058;
    vec3 u=p-vec3(k<.5?.30:k<1.5?.34:k<2.5?.31:.24,.215-k*.142,.02);u.xy*=J[i];
    float c=curl*(k<.5?.35:k<1.5?.85:k<2.5?1.25:1.45),a=c*.6;vec4 e;
    vec3 b=vec3(cos(a),0.,sin(a))*L*.44;e=cap(u,b,r*1.12,r*.92);u-=b;a+=c;
    b=vec3(cos(a),0.,sin(a))*L*.32;e=mn(e,cap(u,b,r*.95,r*.78),.03);u-=b;a+=c*.7;
    b=vec3(cos(a),0.,sin(a))*L*.26;e=mn(e,cap(u,b,r*.80,r*.38),.03);
    e.xy=J[i]*e.xy;d=mn(d,e,.075);
  }
  // the further from the palm, the less it remembers being an arm
  float lose=smoothstep(-.35,-1.7,p.x),am=.010+.15*lose;vec3 w=p*vec3(3.1,5.3,4.7)+vec3(uT*.5,-uT*.37,uT*.29);
  vec3 sn=sin(w+1.7*sin(w.yzx*.6));d.w+=am*dot(sn,vec3(.45,.33,.3));d.xyz+=am*cos(w)*vec3(1.4,1.7,1.4);
  return d;
}
/* the drawing of the words, looked up by where you are on the palm: x and y from -1 to 1 */
float cell;
vec3 ink(vec2 q){vec2 a=abs(q);return a.x<.99&&a.y<.99?texture2D(uInk,vec2((cell+.5+.5*q.x)*.5,.5-.5*q.y)).rgb:vec3(0.);}
/* the words lie on the skin of the palm: blown out of the same film, seven sheets deep, gathered in from very near and very far */
vec4 words(vec2 f,float w,float hov,float right){
  float come=smoothstep(.155,.33,w),go=smoothstep(.68,.765,w),far=(1.-come)*(1.-come);cell=right;
  if(come<=0.||go>=1.)return vec4(0.);
  // where this line of sight meets the hollow of the hand
  vec3 a0=inn(vec3(0.,0.,4.)),dr=inn(vec3(f,0.))-a0;if(abs(dr.z)<.3)return vec4(0.);
  vec2 p=vec2(0.);for(int i=0;i<4;i++)p=a0.xy+dr.xy*((.095+.30*dot(p,p)-a0.z)/dr.z);
  vec2 pm=inn(vec3(uM,0.)).xy,m=(p-pm)*S;if(length(p)>1.2+far*3.)return vec4(0.);
  float pull=exp(-dot(m,m)*60.)*hov;
  p-=m/S*pull*.22;                                                                       // they swell toward whoever points
  p.y+=.007*sin(p.x*9.+uT*1.5)+hov*.008*sin(length(m)*34.-uT*7.)*exp(-length(m)*4.);
  vec2 o=vec2((p.x-.035)*sg,p.y);o.x/=.345;o.y/=.232*sqrt(max(1.-.50*o.x*o.x,.25));       // the rows bow with the edge of the palm
  if(max(abs(o.x),abs(o.y))>1.25+far*9.)return vec4(0.);
  o+=far*.9*(vec2(vn(f*5.+uT*.3),vn(f*5.+31.-uT*.3))-.5);
  vec3 c=vec3(0.);float al=0.;vec2 lean=(uM*.045+vec2(.022*sin(uT*.6),.050))*(1.+hov*.7);float busy=mix(.42,1.,min(far*3.,1.));
  for(int i=0;i<7;i++){
    float z=float(i)/6.,b=1.-z;vec2 q=(o+lean*b)*rot(far*(z-.5)*1.7);q/=exp(far*(z*2.6-.9))*(1.-b*.012);
    vec3 t=ink(q);float edge=t.r*(1.-smoothstep(.35,.95,t.b));vec3 fm=film(q.x*.42+q.y*.38+b*.42+right*.45+uT*.07);
    if(i<6){vec3 k=fm*(edge*.75+t.r*.10)*(.25+.75*z)*(1.+far)*busy;float a=t.r*.30;c=c*(1.-a)+k;al=al*(1.-a)+a;}
    else{                                              // the nearest one is glass, over a little darkness of its own
      float sh0=smoothstep(.02,.6,t.g)*.74*(1.-min(far*2.,1.));c*=1.-sh0;al=al*(1.-sh0)+sh0*.9;
      vec2 e=vec2(.007,0.);vec2 n=vec2(ink(q+e.xy).b-ink(q-e.xy).b,ink(q+e.yx).b-ink(q-e.yx).b);float dome=t.b;
      float lit=dot(n,normalize(vec2(-.35,.94))),run=pow(.5+.5*sin(q.x*3.-uT*1.7+q.y*2.),14.);
      // a front of the other kind of matter goes by: what was full is hollow, what was bright is its opposite
      float s=fract(uT*.085+right*.5)*5.-2.5,band=smoothstep(.06,.0,abs(q.x-s-q.y*.5)-.07);band=max(band,smoothstep(.030,.012,abs(length(m)-.05-.40*fract(uT*.45)))*hov*(1.-fract(uT*.45)));
      vec3 body=mix(fm,vec3(1.),.46)*(.84+.14*dome)+vec3(1.)*max(lit,0.)*.45+fm*run*.35;body=mix(body,film(q.x*.42+q.y*.38+.45+uT*.07)*.95,clamp(-lit*1.5,0.,.65));
      vec3 anti=(1.-fm)*(.12+.12*dome)+mix(vec3(1.),1.-fm,.25)*smoothstep(.85,.35,dome)*1.3;
      body=mix(body,anti,band);
      float r2=ink(q+vec2(.007+.008*hov+.02*band,0.)).r,b2=ink(q-vec2(.007+.008*hov+.02*band,0.)).r;
      float a=smoothstep(.15,.75,t.r)*(1.-.45*min(far,1.));c=c*(1.-a)+body*a+(vec3(1.,.16,.30)*r2+vec3(.10,.60,1.)*b2)*(1.-t.r)*.55;al=al*(1.-a)+a;
      float g=t.g;c+=film(q.x*.3+g*.6+uT*.06)*pow(.5+.5*cos(g*24.-uT*1.6),7.)*smoothstep(.02,.2,g)*smoothstep(.62,.30,g)*(.40+hov*.8);
    }
  }
  float sh=smoothstep(0.,.5,come)*(1.-go);return vec4(c,al)*sh;
}
void main(){
  vec2 f=bend(frame());float w=uFx.x,close=uPose.z,bl=uPose.w,age=uHov.z,lit=step(.0001,bl);vec3 c=vec3(0);float al=0.;S=uHov.w;
  vec2 mid=(uHands.xy+uHands.zw)*.5,away=(uHands.zw-uHands.xy)*vec2(.4,1.);
  float right=step(0.,dot(f-mid,away));sg=right>.5?-1.:1.;H=right>.5?uHands.zw:uHands.xy;float hov=right>.5?uHov.y:uHov.x;
  A=vec2(cos(uPose.x),sin(uPose.x));T=vec2(cos(uPose.y),sin(uPose.y));
  curl=mix(.27+.07*sin(uT*.6+right*2.)+hov*.22,.03,close);
  for(int i=0;i<4;i++){float k=float(i);J[i]=rot((k<.5?.20:k<1.5?.05:k<2.5?-.09:-.25)*mix(1.+.25*sin(uT*.45+k),.25,close));}
  vec3 own=right>.5?vec3(.34,.74,1.):vec3(1.,.66,.32),deep=right>.5?vec3(.26,.16,.95):vec3(.85,.16,.52);
  if(bl<.40){
    vec3 ro=vec3(0.,0.,4.),rd=normalize(vec3(f,-4.)),v=normalize(inn(ro+rd)-inn(ro)),s=vec3(0.),p;float near=9.,t=3.42,left=1.,was=99.,in_=0.,heart=0.,hit=0.,tw=t;vec4 g,o4=vec4(0.);
    for(int i=0;i<34;i++){
      p=inn(ro+rd*t);g=hand(p);near=min(near,max(g.w,0.)+2.*smoothstep(-.9,-2.6,p.x));
      float u=g.w<0.?g.w*15.:5.*(1.-exp(-g.w*2.9)),lo=floor(min(was,u)),hi=floor(max(was,u));
      if(was<90.&&hi>lo&&left>.02){                  // through a sheet, and it is the same kind of sheet as everywhere here
        float x=clamp((hi-was)/(u-was+1e-5),0.,1.);vec3 n=normalize(mix(o4.xyz,g.xyz,x)+1e-5);
        float cs=abs(dot(n,v)),fr=pow(1.-cs,2.4),wt=hi<-.5?.55:hi<.5?1.:(hi<1.5?.26:hi<2.5?.17:.10)*(1.+hov*1.9);
        wt*=smoothstep(-2.7,-.9,p.x)*(hi>.5?smoothstep(3.4,.4,length(p.xy)):1.);
        vec3 r=reflect(v,n),k=mix(film(cs*.9+hi*.27+p.x*.16+uT*.03),own,hi<.5?.58:.30)*vec3(1.06,.80,1.08)+vec3(.02,.0,.05);
        float key=pow(max(dot(r,normalize(vec3(.35,.7,.6))),0.),22.)*1.3+smoothstep(.09,0.,abs(r.x-.3*r.y))*.22;
        float al4=clamp((.05+.88*fr)*wt,0.,.94);s+=left*(al4*k*(.12+(abs(hi)<.5?3.1:1.6)*fr)+vec3(1.,.94,.88)*key*wt*.42);left*=1.-al4;
      }
      if(g.w<0.){float dt=(t-tw)/S;in_+=dt*smoothstep(-2.4,-.8,p.x);vec3 m=p-vec3(.02,0.,.06);heart+=dt*exp(-dot(m,m)*16.);if(hit<.5){hit=1.;
        vec3 far=normalize(v+g.xyz*.22);float neb=n3(far*5.+p*1.7+uT*.05)*n3(p*3.1-uT*.04);s+=left*(deep*neb*neb*.8+own*neb*neb*neb*.9+sky(far*1.4+p*.16,.30)*1.2)*smoothstep(-2.4,-.8,p.x);}}
      was=u;o4=g;tw=t;
      t+=S*(g.w>.55?(g.w-.46):g.w<0.?max(.05,-g.w*.8):.045+.62*g.w*smoothstep(.0,.12,g.w));if(t>4.72||left<.02||(g.w>1.1&&t>4.2))break;
    }
    c=s+own*heart*(2.+hov*1.6+close*1.5)+vec3(1.,.92,.84)*heart*heart*1.2;
       // it stands in its own shadow
    al=1.-left*exp(-in_*15.);al=max(al,.62*exp(-near*near*7.));
    // the gap between them does not like being so small
    vec2 o=f-mid;float r=length(o),arc=pow(n3(vec3(o/(r+1e-4)*2.2,r*5.-uT*2.)),4.);
    c+=(vec3(1.,.9,1.)*.012*close*close/(r*r+.012)+mix(vec3(1.,.6,.3),vec3(.4,.7,1.),step(0.,o.x))*arc*close*exp(-r*2.6)*1.6)*(1.-hit*.5);
    float come=smoothstep(.07,.24,w);c*=come;al*=come;
    vec4 say=words(f,w,hov,right);c=c*(1.-say.a)+say.rgb;al=al*(1.-say.a)+say.a;
  }
  // nothing is left of either but light
  if(lit>.5){
    vec2 o=f-vec2(0.,-.02);float r=length(o);vec2 u=o/(r+1e-4);
    float R=3.3*pow(bl,1.25)+.42*(1.-exp(-age*2.2)),x=r/max(R,.001);
    float spike=vn(u*5.+vec2(0.,bl*2.)),fine=vn(u*17.-bl*3.),bo=fbm(u*3.2+o*2.6/(R+.25)-vec2(uT*.10,bl*5.)),edge=x*(1.10-.42*spike*spike-.16*fine-.36*(bo-.45));
    float m=max(smoothstep(1.03,.90,edge),smoothstep(.75,1.,bl));
    vec3 fire=mix(vec3(1.35,1.18,.98),vec3(1.05,.44,.13),smoothstep(.02,.42,edge+.45*(bo-.4)));fire=mix(fire,vec3(.80,.10,.42),smoothstep(.55,.86,edge));fire=mix(fire,vec3(.22,.16,.95),smoothstep(.84,1.02,edge));
    float fil=n3(vec3(u*8.,x*3.-bl*9.-uT*.15));fire*=(.30+1.9*pow(bo,1.6))*(.55+.75*fil*fil+.5*exp(-x*7.));fire=mix(fire,vec3(1.7,1.55,1.30),smoothstep(.62,1.,bl));
    c=mix(c,fire,m);al=mix(al,1.,m);
    for(int i=0;i<3;i++){float k=float(i),q=R*(1.18+k*.24)+.02*sin(atan(u.y,u.x)*(5.+k*4.)+uT);c+=film(k*.3+r*.6)*exp(-abs(r-q)*(46.-k*9.))*(1.-smoothstep(.45,.8,bl))*(.75-k*.18);}
    c+=vec3(1.,.80,.58)*pow(spike,3.)*exp(-max(r-R,0.)*2.2)*(1.-bl)*.9;
    c+=vec3(1.5,1.3,1.15)*exp(-age*2.4)*(.30+.9*exp(-r*1.6))+film(r)*exp(-abs(r-age*1.9)*13.)*exp(-age*1.3)*.8;
  }
  c=c/(1.+max(c-.8,0.)*.5);
  gl_FragColor=vec4(c*uA,al*uA);
}`;
