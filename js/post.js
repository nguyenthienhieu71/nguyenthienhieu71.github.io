import { FIELD } from './seedfield.js';
// The camera. Scenes are drawn into a texture with room for light brighter than white;
// this file is what a lens and a strip of film then do to it, plus the hundred thousand sparks of the ending.
export const COPY = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

// keep only what is bright, softly
export const BRIGHT = `precision highp float;varying vec2 v;uniform sampler2D uTex;uniform vec2 uPx;
void main(){vec3 c=vec3(0);
  for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=min(texture2D(uTex,v+(vec2(x,y)*2.-1.)*uPx).rgb,vec3(6.));
  c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.15,l),1.);}`;

export const BLUR = `precision highp float;varying vec2 v;uniform sampler2D uTex;uniform vec2 uPx;
void main(){vec3 c=texture2D(uTex,v).rgb*.196;
  c+=(texture2D(uTex,v+uPx*1.41).rgb+texture2D(uTex,v-uPx*1.41).rgb)*.297;
  c+=(texture2D(uTex,v+uPx*3.29).rgb+texture2D(uTex,v-uPx*3.29).rgb)*.095;
  c+=(texture2D(uTex,v+uPx*5.2).rgb+texture2D(uTex,v-uPx*5.2).rgb)*.010;
  gl_FragColor=vec4(c,1.);}`;

// a wide smear along one line: the streak an anamorphic lens draws through a bright light
export const STREAK = `precision highp float;varying vec2 v;uniform sampler2D uTex;uniform vec2 uPx;
void main(){vec3 c=vec3(0);float s=0.;
  for(int i=-9;i<=9;i++){float f=float(i),w=exp(-f*f*.028);c+=texture2D(uTex,v+uPx*f*2.6).rgb*w;s+=w;}
  gl_FragColor=vec4(c/s,1.);}`;

export const LENS = `precision highp float;varying vec2 v;
uniform sampler2D uTex,uB1,uB2,uB3;uniform vec2 uRes,uF;uniform float uT,uVel,uWarp,uTint;uniform vec2 uGw;   // stretch now, and the most it gets to
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 asp=uRes/min(uRes.x,uRes.y),d=v-uF;float r=length(d*asp);
  // crossing a threshold pulls the whole picture toward the point you are falling into
  float w=uWarp*exp(-r*1.4);vec2 uv=v+d*(-.42*w)+vec2(-d.y,d.x)*w*.5;
  uv=.5+(uv-.5)*vec2(1.-uGw.x,1.+uGw.x)*(1.-uGw.y);   // a passing gravitational wave: wider, then taller
  vec2 dir=uv-uF;
  // speed smears light outward, and each colour a little differently
  float len=clamp(uVel,0.,1.4)*.085+uWarp*.12,ab=.0035+.014*uVel+.03*uWarp,j=h(gl_FragCoord.xy+uT)-.5;
  vec3 c=vec3(0),n=vec3(0);
  for(int i=0;i<9;i++){
    float k=(float(i)+j)/8.;vec3 wt=clamp(vec3(1.6-abs(k-.05)*2.2,1.6-abs(k-.5)*3.2,1.6-abs(k-.95)*2.2),0.,1.)+.02;
    vec2 q=uv-dir*(len*k+ab*(k-.5)*dot(d*asp,d*asp)*2.);
    c+=min(texture2D(uTex,clamp(q,.001,.999)).rgb,vec3(8.))*wt;n+=wt;
  }
  c/=n;
  c+=texture2D(uB1,uv).rgb*.26+texture2D(uB2,uv).rgb*.20;
  c+=texture2D(uB3,uv).rgb*mix(vec3(1.,.55,.32),vec3(.35,.6,1.),uTint)*.15;
  c*=1.-.34*smoothstep(.35,1.25,length((v-.5)*asp));
  vec3 x=max(c,0.);c=mix(x,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),.38);  // film shoulder, held back so black stays black
  float g=h(gl_FragCoord.xy*.73+fract(uT*7.31)*91.)-.5;
  c+=g*(.030+.03*sqrt(clamp(c.g,0.,1.)))*(.35+.65*smoothstep(.0,.05,max(c.r,max(c.g,c.b))));
  gl_FragColor=vec4(c,1.);
}`;

/* Every spark knows four places: where the blast throws it, its orbit in a galaxy,
   its seat in the name, and the sky it settles into. Scrolling only decides which one it believes in. */
export const SPARK_V = `precision highp float;
uniform float uE,uAge;uniform vec2 uTorch,uSeed;
attribute vec4 aR;attribute vec2 aW;uniform vec2 uRes,uC;uniform float uB,uT,uZoom,uDot;varying vec4 vC;
${FIELD}
float st(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
void main(){
  float z=aR.y*2.-1.,a=aR.x*6.28318,q=sqrt(1.-z*z);vec3 dir=vec3(cos(a)*q,sin(a)*q,z);
  float late=aR.w*.05;
  // thrown
  float e=1.-exp(-max(uB-.115,0.)*13.);
  vec3 A=dir*(.10+pow(aR.z,1.6)*2.1)*e;
  A+=.09*e*vec3(sin(dir.y*9.+uT*.5+aR.z*6.),sin(dir.z*8.+uT*.4),sin(dir.x*9.-uT*.45));
  // fallen into the web: matter moves toward where there was already slightly more of it (Zel'dovich, 1970)
  float webbed=step(.2,uE),dark=step(.15,fract(aR.w*91.37)),lump=0.,torch=0.;
  if(webbed>0.&&uB<.42){
    vec2 seat=(aR.xy-.5)*uRes/min(uRes.x,uRes.y)*1.3/uZoom;float grow=st(.42,.88,uE)*.98+.04;
    lump=lumps(seat+uSeed);A=vec3(seat+fallTo(seat+uSeed)*grow,(aR.z-.5)*.10);
    vec2 tq=uC+A.xy*uZoom-uTorch;torch=exp(-dot(tq,tq)*26.);
  }
  // in orbit
  float rad=.02+.86*pow(aR.z,.9),arm=floor(aR.x*2.999)*2.0944,loose=(fract(aR.x*31.7)+fract(aR.x*77.1)-1.);
  float th=arm-log(rad+.04)*2.3+loose*(.55+.25/(rad+.4))+uT*.16/(rad+.22);
  vec3 G=vec3(cos(th)*rad,(fract(aR.w*53.3)-.5)*(.05+.22*exp(-rad*7.)),sin(th)*rad);
  float ti=1.02+.10*sin(uT*.17),ct=cos(ti),sn=sin(ti);G.yz=vec2(ct*G.y+sn*G.z,-sn*G.y+ct*G.z);
  float ro=.35;G.xy=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*G.xy;
  // in the name, breathing
  vec3 W=vec3(aW,0.);W.xy+=.005*vec2(sin(uT*1.3+aW.y*14.),cos(uT*1.1+aW.x*11.));W.z=.05*sin(uT*.8+aW.x*5.);
  // at rest
  vec3 S=mix(G*1.35,dir*(.7+aR.z*1.3),step(.45,fract(aR.w*19.7)));
  float g=st(.29+late,.40+late,uB),w=st(.50+late,.60+late,uB),s=st(.73+late,.86+late,uB);
  vec3 P=mix(A,G,g);P=mix(P,W,w);P=mix(P,S,s);P.xy*=1.+uAge*1.2*s;
  float stir=sin(g*3.1416)*.16+sin(w*3.1416)*.24+sin(s*3.1416)*.34;
  P+=stir*vec3(sin(P.y*5.+aR.x*9.+uT*.7),cos(P.x*5.+aR.z*9.),sin(aR.w*20.+uT));
  float per=1.9/max(1.9+P.z,.25);
  vec2 pos=uC+P.xy*per*uZoom;gl_Position=vec4(pos*2.*min(uRes.x,uRes.y)/uRes,0.,1.);
  float big=pow(fract(aR.w*7.77),9.),tw=.7+.3*sin(uT*(1.+aR.z*4.)+aR.x*60.);
  gl_PointSize=clamp((1.05+big*4.2)*per*uDot,1.,14.);
  vec3 hot=mix(vec3(1.,.50,.20),vec3(1.,.90,.72),aR.z),gal=mix(vec3(1.,.80,.55),mix(vec3(.95,.38,.55),vec3(.45,.66,1.),fract(aR.w*3.3)),smoothstep(.05,.6,rad));
  vec3 nam=mix(vec3(1.,.62,.30),vec3(1.,.93,.80),clamp(aW.y*2.2+.55,0.,1.));
  vec3 c=mix(hot,gal,g);c=mix(c,nam,w);c=mix(c,gal,s);
  // most of it never shines at all; you only see it where you hold a light
  float ww=webbed*(1.-g),glow=mix(1.5+4.5*smoothstep(-.4,1.6,lump),torch*2.6,dark);
  c=mix(c,mix(mix(vec3(1.,.66,.36),vec3(.86,.92,1.),smoothstep(2.2,.2,lump)),vec3(.46,.30,1.),dark),ww);
  float red=s*uAge*smoothstep(.15,1.3,length(P.xy));c=mix(c,vec3(max(c.r,.8),c.g*.25,c.b*.14),red)*(1.-red*.3);
  float f=mix(1.,glow,ww)*(1.-st(.0,.10,uE)+st(.42,.62,uE))*smoothstep(.115,.14,uB)*mix(mix(.62,.40,g),mix(.34,.15,s),max(w,s));
  vC=vec4(c*tw*f*(1.+big*2.),1.);
}`;
export const SPARK_F = `precision highp float;varying vec4 vC;
void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(d));gl_FragColor=vec4(vC.rgb*a,0.);}`;
