// How everybody at the fair walks, winds up, strikes and answers to a hit: a piece of the drawing program for the crowd (src/fair.js puts it in front of its own). Nothing is imported here, so it can be loaded first.
// What it gets for each of them, besides what src/fair.js says: mo = hands (1 on his nose, -1 thrown up and out), one leg pulled up (- left, + right), where he looks (radians), how much he walks (0 stands, 1 goes);
// mp = the blow itself (0 to 1, after the wind-up), how far down he crouches, how far the top of him lags behind his feet, arms straight ahead.
// Every kind only says how its joints turn in this step; the bending is the same for all. u: how far into the step, imp: the thud of the foot, hold: a sway that rests at both ends, like a drawing.
export const HELP = `attribute vec4 mo,mp;vec2 tn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
`;
export const WALK = `if(uKind<3.5||(uKind>4.5&&uKind<5.5)||(uKind>11.5&&uKind<15.5)){
sq=1.;if(part>8.5)hd=1.;float G=mo.w,W=clamp(at,0.,1.),K=mp.x,C=mp.y,S=ph/3.14159,u=fract(S),cp=cos(ph),imp=exp(-u*6.)*G,hold=w*(1.5-.5*w*w),s=part<1.5?1.:-1.,arm=step(.5,part)*step(part,2.5),L=position.x<0.?-1.:1.,y0=position.y,hip=.6,sh=1.2,sx=.33,lean=0.,tilt=0.,squ=.02*sin(ph*.9)*(1.-G),roll=0.,nod=0.,a=0.,wide=0.,ly=0.,lz=0.,high=0.,fz=.42,fy=.33;
if(uKind<.5){lean=.05*G-.03;tilt=-.09*hold*G;squ-=.09*imp;roll=-.2*sin(ph-1.1)*(.35+.65*G);nod=.12*sin(ph*2.-.9)*G;a=.3+.32*sin(ph-1.+s*.5)*G+.06*sin(ph*.7+s);ly=L>0.?max(0.,-w)*.3:max(0.,w)*.03;lz=L*cp*.25;}
else if(uKind<1.5){hip=.12;sh=.78;sx=.4;float j=clamp((u-.24)/.62,0.,1.),b=sin(j*3.14159),d=mod(floor(S),2.)*2.-1.;high=.44*4.*j*(1.-j)*G;squ+=(-.24*exp(-pow((u-.1)/.1,2.))+.17*b)*G;tilt=-.2*d*b*G;lean=.12*G;a=-(.2+1.5*sin(j*3.14159-.8))*G;wide=.5*b*G;ly=.12*b;lz=L*d*.2*b;}
else if(uKind<2.5){hip=.5;sh=1.5;sx=.9;fy=.3;fz=.62;tilt=-.075*hold*G;lean=.1*G;squ-=.07*imp;ly=max(0.,-L*w)*.28;lz=L*cp*.27;a=.12+.5*sin(ph-.6+s*1.57)*G;nod=.16*sin(ph*2.-1.4)*G;roll=.14*sin(ph-1.4)*G;if(part<.5&&position.z>.1&&y0>.9){float j=sin(u*17.)*exp(-u*3.5)*G+.4*sin(ph)*(1.-G);q.y-=.07*j;q.z+=.05*j;}}
else if(uKind<3.5){hip=.3;sh=1.1;sx=.46;float b=sin(ph),f=smoothstep(1.3,0.,y0);high=.3+.15*sin(ph-1.2);squ=.09*b;q.xz*=1.+f*(.24*max(0.,-b)-.13*max(0.,b));q.x+=sin(ph*.8+y0*5.+position.z*2.)*.12*f;q.z-=f*f*(.16+.4*G);lean=.16*G;a=.35*sin(ph-1.+s*.4);roll=.08*sin(ph*.5);}
else if(uKind<5.5){hip=.5;sh=1.2;sx=.6;fz=.36;float b=sqrt(u);high=.17*sin(b*3.14159)*G;tilt=.15*w*G;roll=-.26*w*G;squ-=.07*imp;ly=max(0.,-L*w)*.34;lz=max(0.,-L*w)*.3-.06;a=-.25+.5*sin(ph-.7+s*1.57)*G;wide=.7*G;if(part<.5){vec3 c=vec3(0.,1.05,0.);q=c+(q-c)*(1.+W*(.4+.06*sin(uTime*16.))+.035*sin(ph*3.));}}
else if(uKind<12.5){hip=.4;sh=.86;sx=.36;tilt=-.12*hold*G;lean=.12*G+.42*mp.w;squ-=.05*imp;ly=max(0.,-L*w)*.22;lz=L*cp*.3-.25*mp.w;a=.5+.5*sin(ph*2.+s)*G;roll=.1*sin(ph*.5);nod=-.3*mp.w;}
else if(uKind<13.5){hip=.55;sh=1.3;sx=.4;fz=.4;float d=sin(ph*.5);tilt=.2*d*(1.-.5*d*d)*(1.-mp.w);squ-=.1*abs(d)*(1.-mp.w)+.05*imp;ly=max(0.,-L*w)*.18;lz=.05;q.x+=leg*L*.12*abs(d);a=-.35+.3*sin(ph*2.+s*1.57)*(1.-mp.w);wide=.75*(1.-mp.w);roll=-.18*d;}
else if(uKind<14.5){hip=.6;sh=1.15;sx=.36;tilt=.07*hold*G;lean=.16*G+.05;squ-=.07*imp;ly=max(0.,-L*w)*.1;lz=L*cp*.2;a=1.05+.16*sin(ph-1.)*G;nod=.22+.1*sin(ph*2.-1.);roll=.1*sin(ph-1.2);if(part>9.5){vec3 c=vec3(0.,1.66,.36);q=c+(q-c)*(1.+W*(.85+.12*sin(uTime*14.))+.06*sin(ph*2.)-.3*K);}if(part<.5){vec3 c=vec3(0.,1.,0.);q=c+(q-c)*(1.+.24*W-.1*K);}}
else{hip=.4;sh=.92;sx=.32;tilt=-.13*hold*G;squ+=.08*sin(u*3.14159)*G-.09*imp;high=.12*sin(u*3.14159)*G;lean=.2*G;ly=max(0.,-L*w)*.4;lz=max(0.,-L*w)*.28-max(0.,L*w)*.2;a=-1.9*G+.5*sin(ph*2.+s)*G;wide=.3*G;roll=.12*sin(ph*2.);}
if(arm>.5){float H=mp.w,m=max(C,abs(mo.y)),f=max(0.,-mo.x),n=max(0.,mo.x);a=mix(a,0.,H);wide*=1.-H;a=mix(a,uKind>13.5&&uKind<14.5?.1:-1.75-.2*s,W);a=mix(a,.8,K);a=mix(a,1.05,m);a-=f*.5*(1.+.5*sin(uTime*22.+s));wide=mix(wide,1.35,f);
vec2 v=tn(q.yz-vec2(sh,0.),a);q.y=sh+v.x;q.z=v.y;v=tn(vec2(q.x-s*sx,q.z),-s*wide);q.x=s*sx+v.x;q.z=v.y;
float k=smoothstep(.12,.6,length(position.yz-vec2(sh,0.)));q=mix(q,vec3(s*.1+(position.x-s*sx)*.75,uNeck+fy+(y0-sh)*.7,fz+.08+(position.z-.6)*.3),k*n);}
if(uHead>1.01&&hd>.5&&uKind>8.5){vec3 c=vec3(0.,uNeck,.1);q=c+(q-c)*uHead;}
if(hd>.5){vec2 v=tn(vec2(q.x,q.z),-mo.z);q.x=v.x;q.z=v.y;v=tn(q.yz-vec2(uNeck,0.),nod-.5*W+.55*K+.3*C);q.y=uNeck+v.x;q.z=v.y;v=tn(vec2(q.x,q.y-uNeck),roll);q.x=v.x;q.y=uNeck+v.y;}
if(leg>.5){float one=mo.y*L>0.?abs(mo.y):0.;q.y=q.y*(1.-.4*C)+ly*G*(1.-abs(mo.y))+one*.34;q.z+=lz*G*(1.-abs(mo.y))*smoothstep(hip+.1,0.,y0)+one*.24;}
else{float U=smoothstep(hip-.2,hip+.35,y0);vec2 v=tn(q.yz-vec2(hip,0.),(lean-.3*W+.5*K+.8*C)*U);q.y=hip+v.x-.26*C*U;q.z=v.y-mp.z*(y0-hip)*(y0-hip)*.5*U;}
q.y*=1.+squ;q.xz*=1.-squ*.7;q.xy=tn(q.xy,tilt*smoothstep(0.,.5,y0));q.y+=high;
if(uKind<3.5&&part>8.5&&abs(part-8.-mod(floor(ls.x/256.),4.))>.5)q=vec3(0.,uNeck,0.);
}else `;
