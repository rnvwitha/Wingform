// Orthographic aircraft renderer. Model axes in millimetres: aft, starboard, up.
// A small depth buffer makes the drawing work on devices without a WebGL context.
const TAU = Math.PI*2, {sin,cos,sqrt,abs,max,min,pow,round,floor}=Math;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const scale=(a,r)=>[a[0]*r,a[1]*r,a[2]*r];
const norm=a=>scale(a,1/(sqrt(dot(a,a))||1));
const add=(...pts)=>pts.reduce((a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(a,b,c)=>min(c,max(a,b));
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.fillStyle='#f3f6fa';c.fillRect(0,0,w,h);
 const box=(color,...r)=>{c.fillStyle=color;c.fillRect(...r)};
 const path=(color,...points)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill()};
 draw(c,box,path);
 return {w,h,tex:c.getImageData(0,0,w,h).data}
}
const white=0xf1f5fa, rubber=0x252a34, metal=0xadb7c5, graphite=0x343d4d;
function livery(accent){
 const blue=accent, navy='#123264', thin='#a2adbf', line='#5c6b81';
 const wing=paint(2000,900,(c,b,p)=>{
  for(const flip of [0,1]){
   c.save();if(flip){c.translate(2000,0);c.scale(-1,1)}
   p(blue,0,0,162,0,99,900,0,900);
   p(navy,182,0,228,0,165,900,119,900);
   p(blue,245,0,268,0,205,900,182,900);
   b('rgba(19,36,64,.2)',340,0,2.2,900);
   for(const x of [40,60,768,772,958,1041]) b('rgba(25,40,69,.18)',x,5,1.6,895);
   b('rgba(255,255,255,.6)',40,700,723,4);
   b(line,40,691,722,6);b(thin,40,698,725,3);
   for(const x of [38,759]) b(line,x,691,4,210);
   for(let x=70;x<756;x+=207){b('#8292a8',x,684,12,19);b('#ccd4de',x+2,686,8,15)}
   b('rgba(19,36,64,.16)',0,175,1000,3);
   for(let x=10;x<990;x+=27)b('rgba(19,36,64,.22)',x,169,2,3);
   b('rgba(19,36,64,.17)',0,18,1000,3);
   b('rgba(19,36,64,.4)',0,890,1000,10);
   for(let y of [155,630]){c.fillStyle='#57647a';c.beginPath();c.arc(974,y,6,0,TAU);c.fill()}
   c.restore()
  }
  c.fillStyle='#1a3459';c.font='bold 142px Arial, sans-serif';c.textAlign='center';
  c.save();c.translate(508,273);c.scale(1,-1.65);c.fillText('WF-01',0,0);c.restore();
  c.save();c.translate(1490,388);c.transform(1,0,-.19,-1.7,0,0);
  p(blue,-106,-55,112,-55,85,-23,-87,-23);
  p(blue,-78,-8,74,-8,48,24,-58,24);
  p(navy,-50,39,37,39,10,70,-30,70);c.restore()
 });
 const tail=paint(1600,600,(c,b,p)=>{
  for(let t=0;t<2;t++){
   c.save(); if(t){c.translate(1600,0);c.scale(-1,1)}
   p(blue,0,0,194,0,115,600,0,600);p(navy,219,0,263,0,184,600,140,600);
   b(line,13,427,790,7);b(line,22,426,4,180);
   c.restore()
  }
 });
 const fin=paint(800,800,(c,b,p)=>{
  b(blue,0,0,800,800);p(navy,0,0,800,0,800,555,0,260);
  p('#fafcff',0,332,800,575,800,638,0,389);p('#fafcff',0,440,800,679,800,700,0,476);
  b('rgba(7,20,60,.6)',553,0,7,800);b('rgba(255,255,255,.6)',560,0,3,800)
  c.save();c.translate(100,752);c.scale(1,-1);c.fillStyle='white';c.font='bold italic 185px Arial';c.fillText('01',0,157);c.restore()
 });
 const body=paint(2200,1100,(c,b,p)=>{
  b(blue,0,713,2200,390);
  p(navy,0,605,778,643,2200,470,2200,735,0,806);
  p(blue,0,548,832,617,2200,400,2200,448,805,632,0,584);
  p('#fff',0,686,770,691,2200,526,2200,549,730,701,0,702);
  b(blue,0,0,173,1100);b(navy,174,0,12,1100);
  b('rgba(20,40,78,.3)',377,0,3,1100);b('rgba(20,40,78,.21)',1008,0,3,1100)
  for(let y of [225,295,365,461,725,829])for(let x of [197,365,1021]){c.fillStyle='#728298';c.beginPath();c.arc(x,y,4,0,TAU);c.fill()}
  for(let i=0;i<4;i++)p('#313d52',240+i*26,420,254+i*26,420,223+i*26,531,209+i*26,531);
  for(let i=0;i<3;i++)p('#dce4ed',1168+i*47,632-i*6,1185+i*47,631-i*6,1140+i*47,703-i*5,1121+i*47,706-i*5);
 });
 return {wing,tail,fin,body,blue:parseInt(blue.slice(1),16)}
}
function build(d,m){
 const {length:L,span:B,chord:C,le,hs,hc,finH,finC}=d, pts=[],faces=[];
 function grid(width,height,at,mat,uv=(u,v)=>[u,v],shine=0,flip=1){
  const start=pts.length,row=width+1;
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
   const u=i/width,v=j/height,[s,t]=uv(u,v);
   pts.push({p:at(u,v),s,t,shine});
   if(i*j){const n=pts.length-1;faces.push([n-row-1,n-row,n,mat],[n-row-1,n,n-1,mat])}
  }
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
   const n=start+j*row+i,pt=pts[n];
   const a=sub(pts[n+(i<width?1:0)].p,pts[n-(i?1:0)].p),b=sub(pts[n+(j<height?row:0)].p,pts[n-(j?row:0)].p);
   pt.n=scale(norm(cross(a,b)),flip)
  }
 }
 function rod(a,b,r,mat,r2=r,n=12,gloss=.2){
  const h=norm(sub(b,a)),i=norm(cross(h,abs(h[2])<.85?[0,0,1]:[1,0,0])),k=cross(h,i);
  grid(1,n,(u,v)=>add(a,scale(sub(b,a),u),scale(i,mix(r,r2,u)*cos(v*TAU)),scale(k,mix(r,r2,u)*sin(v*TAU))),mat,undefined,gloss,-1)
 }
 function wheel(x,y,z,r){
  grid(32,16,(u,v)=>{
   const rr=r*(.77+.23*cos(TAU*v));
   return [x+rr*cos(TAU*u),y+.32*r*sin(TAU*v),z+rr*sin(TAU*u)]
  },rubber,undefined,.09,-1);
  for(const s of [-1,1]){
   const pt=a=>[x,y+s*r*a,z]
   rod(pt(0),pt(.25),r*.63,graphite,.56*r,24);
   rod(pt(.25),pt(.27),r*.56,metal,r*.28,24);
   rod(pt(.27),pt(.32),r*.28,graphite,0,22);
   rod(pt(.28),pt(.36),r*.13,white,0)
  }
 }
 // Mainplanes and tailplanes have rounded leading edges and a finite trailing edge.
 function foil(span,chord,x,z,thick,material,dihedral){
  const edge=(u,v)=>{
   const f=abs(v*2-1),tip=pow(max(0,(f-.962)/.038),2),w=.5-.5*cos(TAU*u);
   const profile=5*thick*(.2969*sqrt(w)-.126*w-.3516*w*w+.2843*w**3-.1036*w**4);
   const h=(u<.5?profile:-profile) + (thick>.08?.024:0)*sin(Math.PI*w);
   return [x+chord*(w*(1-.077*tip)+.045*tip),span*(v-.5),z+chord*h*(1-.28*tip)+f*dihedral]
  };
  grid(52,54,edge,material,(u,v)=>[v,.5-.5*cos(u*TAU)],.19,1);
  for(let j=0;j<2;j++){
   grid(26,1,(u,v)=>edge(v?1-u*.5:u*.5,j),m.blue,undefined,.1,j?1:-1)
  }
 }
 const cargo=d.build?.design?.cargo;
 const wingZ=L*(cargo?.type==='sail'?.052:.083);
 foil(B,C,le,wingZ,.117,m.wing,B*.017);
 foil(hs,hc,L-hc,L*.036,.067,m.tail,0);
 // Tapered vertical fin with a separate rudder hinge printed on both faces.
 for(const s of [-1,1]){
  grid(24,24,(u,v)=>{
   const f=1-.5*v-.068*pow(v,14);
   return [L-finC*(f*(1-u)+.034*v+.014*v**18),s*(.005+.02*sin(Math.PI*u))*(1-v**22)*finC,L*.036+v*finH]
  },m.fin,undefined,.1,-s)
 }
 grid(1,12,(u,v)=>[L-finC*(.034*v+.014*v**18),(.01*u-.005)*finC*(1-v**22),L*.036+v*finH],m.blue)
 // Fuselage stations: x, half width, bottom, top.
 const nose=clamp(.18,le/L,.4), mid=clamp(.38,(le+C*.61)/L,.54);
 const stations=[[.046,.032,-.032,.031],[.052,.041,-.041,.04],[.076,.053,-.047,.045],[.14,.059,-.052,.049],[nose*.72,.059,-.053,.050],[nose,.06,-.055,.084],[mid,.057,-.049,.083],[mid+.044,.052,-.041,.067],[.61,.039,-.026,.045],[.82,.024,.002,.041],[.97,.012,.017,.037],[1,.004,.026,.033]];
 if(cargo){
  const width=d.build.design.width/L,height=d.build.design.height/L;
  for(let j=2;j<stations.length-1;j++){
   stations[j][1]*=width/.12;
   stations[j][2]=.083+(stations[j][2]-.083)*height/.139;
   if(j>=4&&j<=6)stations[j][1]=width/2;
  }
 }
 const station=(i,v)=>{
  const [x,w,z0,z1]=stations[i],sq=t=>Math.sign(t)*pow(abs(t),i<2?.86:.57);
  return [x*L,w*L*sq(sin(v*TAU)),(z0+(z1-z0)*(.5+.5*sq(cos(v*TAU))))*L]
 }
 const N=stations.length-1;
 grid(N,64,(u,v)=>station(round(u*N),v),m.body,(u,v)=>[stations[round(u*N)][0],min(v,1-v)*2],.28)
 // Smoked wraparound glazing, split windscreen and cabin frames.
 function glass(a,b,v0,v1){
  const map=(u,v)=>{
   const q=mix(a,b,u),i=floor(q),t=q-i,k=mix(v0,v1,v);
   const p=add(scale(station(i,k),1-t),scale(station(i+1,k),t));
   p[1]*=1.019;p[2]+=.0017*L;
   return p
  }
  grid(14,18,map,0x25384c,undefined,.95)
 }
 for(const s of [1,-1]){
  glass(4.07,4.98,.004*s,.201*s);
  glass(5.014,5.5,.132*s,.238*s);glass(5.56,5.962,.133*s,.234*s);
  const p=(x,y,z)=>[x*L,y*L*s,z*L];
  rod(p(.279,.041,-.034),p(.259,.15,-.132),.0064*L,graphite);
  rod(p(.355,.033,-.04),p(.259,.15,-.132),.0048*L,metal);
  wheel(...p(.259,.151,-.129),L*.045);
  rod(p(.895,.01,.015),p(.948,.004,-.035),L*.0032,graphite);
  // wing lift struts
  if(cargo?.type!=='sail')rod(p(nose+.046,.054,-.037),[le+C*.36,s*B*.299,wingZ+B*.01],.0045*L,metal)
 }
 wheel(L*.944,0,-.04*L,.021*L);
 rod([.047*L,0,0],[.038*L,0,0],.033*L,graphite,.029*L,30)
 rod([.038*L,0,0],[.037*L,0,0],.029*L,graphite,0,30)
 const R=L*.162;
 for(const s of [-1,1]){
  const blade=(u,v)=>{
   const r=mix(.06,1,u),t=(v-.5)*2;
   const width=(.039+.074*sin(Math.PI*(r-.04))**.8)*sqrt(max(.001,1-r**18));
   const y=width*t-.066*r*r;
   return [L*.032+R*width*(t*(.64-r*.42)+.22*t*t),s*R*(r*.50+y*.866),s*R*(-r*.866+y*.5)]
  }
  grid(40,6,blade,0x202733,undefined,.21)
  for(const t of [.884,.929])grid(4,6,(u,v)=>add(blade(t+(t>.9?.058:.021)*u,v),[-L*.0008,0,0]),0xf6b334)
 }
 grid(16,32,(u,v)=>[L*.032*(1-cos(1.57*u)),L*.023*sin(1.57*u)*cos(TAU*v),L*.023*sin(1.57*u)*sin(TAU*v)],m.blue,undefined,.72,-1);
 return {pts,faces}
}

function raster(model,view,project,w,h,dpr){
 const data=new ImageData(w,h),buf=data.data,depth=new Float32Array(w*h).fill(-Infinity);
 const light=norm([-.42,-.34,.87]),half=norm(add(light,view));
 const verts=model.pts.map(pt=>{
  const xyz=project(pt.p),n=pt.n;
  const sky=max(0,n[2]),sun=max(0,dot(n,light)),ambient=clamp(.47,.638+.092*n[2]+.056*n[1]+.035*n[0]+.272*sun,1);
  const shine=pt.shine*pow(max(dot(n,half),0),24)*119;
  return [xyz[0]*dpr,xyz[1]*dpr,xyz[2],ambient,shine,pt.s,pt.t,sky]
 });
 for(const [a,b,c,m] of model.faces){
  const A=verts[a],B=verts[b],C=verts[c];
  const ax=A[0],ay=A[1],bx=B[0]-ax,by=B[1]-ay,cx=C[0]-ax,cy=C[1]-ay;
  const inv=1/(bx*cy-by*cx);
  if(!Number.isFinite(inv))continue;
  const i0=max(0,Math.ceil(min(ax,B[0],C[0]))),i1=min(w-1,floor(max(ax,B[0],C[0])));
  const j0=max(0,Math.ceil(min(ay,B[1],C[1]))),j1=min(h-1,floor(max(ay,B[1],C[1])));
  let r=m>>>16,g=m>>8&255,l=m&255;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const v=((i-ax)*cy-(j-ay)*cx)*inv,u=((j-ay)*bx-(i-ax)*by)*inv,t=1-v-u;
   if(v<-.00001||u<-.00001||t<-.00001)continue;
   const z=A[2]*t+B[2]*v+C[2]*u,index=j*w+i;
   if(z<=depth[index])continue;
   depth[index]=z;
   const f=t*A[3]+v*B[3]+u*C[3],shine=t*A[4]+v*B[4]+u*C[4],o=index*4;
   if(m.tex){
    const x=round((t*A[5]+v*B[5]+u*C[5])*(m.w-1)),y=round((t*A[6]+v*B[6]+u*C[6])*(m.h-1)),k=4*(x+y*m.w);
    r=m.tex[k];g=m.tex[k+1];l=m.tex[k+2]
   }
   buf[o]=r*f+shine;buf[o+1]=g*f+shine+(1-f)*7;buf[o+2]=l*f+shine+(1-f)*19;buf[o+3]=255;
  }
 }
 return data
}
export function viewer(root,format){
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),overlay=root.querySelector('svg');
 let aircraft,signature,colors,current,request,drag,last,show=true,zoom=1,previousImage;
 const iso=[51,24];let [az,el]=iso,mode='iso';
 const setMode=m=>{mode=m;root.parentElement.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===m))};
 const color='#2562dc';
 function draw(){
  request=null;if(!current)return;
  const w=root.clientWidth,h=root.clientHeight;
  if(!w||!h)return;
  const d=current,L=d.length,B=d.span,C=d.chord;
  const sig=[B,L,C,d.le,d.hs,d.hc,d.finH,d.finC];
  if(!colors)colors=livery(color);
  if(sig.join()!=signature){aircraft=build(d,colors);signature=sig.join()}
  const a=az*TAU/360,e=el*TAU/360,side=[cos(a),sin(a),0],down=[-sin(a)*sin(e),cos(a)*sin(e),-cos(e)],look=cross(side,down);
  const toPlane=p=>[dot(p,side),dot(p,down),dot(p,look)];
  const mobile=w<600;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  function bounds(p){
   const [x,y]=toPlane(p);x0=min(x,x0);x1=max(x,x1);y0=min(y,y0);y1=max(y,y1)
  }
  aircraft.pts.forEach(t=>bounds(t.p));
  const top=mode==='top',front=mode==='front';
  const dimensionLines=[];
  const z=L*.083+B*.017;
  function dimension(start,end,offset,value,at=.5,key=''){
   const p=add(start,offset),q=add(end,offset);
   dimensionLines.push({p,q,start,end,value,at,key});
   bounds(p);bounds(q)
  }
  if(mode==='iso'){
   dimension([d.le,-B*.5,z],[d.le,B*.5,z],[-d.le-L*.085,0,-z-.113*L],B,.32,'span');
   dimension([0,0,0],[L,0,0],[0,B*.54,-.113*L],L,.64,'length')
  }else if(top){
   dimension([d.le,-B/2,z],[d.le,B/2,z],[-d.le-.11*L,0,0],B,.5,'span');
   dimension([0,0,0],[L,0,0],[0,B*.575,0],L,.5,'length');
   dimension([d.le,-B/2,z],[d.le+C,-B/2,z],[0,-B*.068,0],C,.5,'chord')
  }else if(front){
   dimension([d.le,-B/2,z],[d.le,B/2,z],[0,0,-z-.26*L],B,.5,'span')
  }else if(mode==='side'){
   dimension([0,0,0],[L,0,0],[0,0,-L*.26],L,.5,'length');
   dimension([d.le,0,z],[d.le+C,0,z],[0,0,L*.1],C,.5,'chord')
  }
  const padT=mobile?57:(mode==='iso'?56:72),padB=mobile?56:(mode==='iso'?47:73);
  const fit=min(w*(mobile?.91:.91)/(x1-x0),(h-padT-padB)/(y1-y0));
  const factor=fit*zoom;
  const project=p=>{const [x,y,r]=toPlane(p);return [w/2+(x-.5*(x1+x0))*factor,(h+padT-padB)*.5+(y-.5*(y1+y0))*factor,r]};
  const painting=[signature,w,h,mode,zoom,az,el,!!drag].join('|');
  if(previousImage!==painting){
  previousImage=painting;
  const ratio=drag?1:min(3.2,max(2.4,devicePixelRatio),sqrt(4200000/(w*h)));
  canvas.width=round(w*ratio);canvas.height=round(h*ratio);
  const img=raster(aircraft,look,project,canvas.width,canvas.height,ratio);
  ctx.putImageData(img,0,0);
  // Shadow is a blurred contact projection below the model.
  const shadow=root.querySelector('.shadow');shadow.width=w;shadow.height=h;
  const sh=shadow.getContext('2d');
  if(!top&&el>4){
   sh.fillStyle='#3f5477';sh.globalAlpha=.17;sh.filter='blur('+max(5,14*factor)+'px)';
   const mark=(x,y,rx,ry)=>{
    const p=project([x,y,-L*.158]);sh.save();sh.translate(p[0],p[1]);sh.transform(side[0],down[0],side[1],down[1],0,0);
    sh.beginPath();sh.ellipse(0,0,max(1,rx*factor),max(1,ry*factor),0,0,TAU);sh.fill();sh.restore()
   };
   mark(L*.455,0,L*.5,L*.076);sh.globalAlpha=.103;mark(d.le+C*.48,0,C*.58,B*.48);mark(L*.9,0,d.hc*.54,d.hs*.48)
  }
  }
  let html='';
  const line=(p,q,color,extra='')=>'<path d="M'+p[0]+' '+p[1]+' L'+q[0]+' '+q[1]+'" fill="none" stroke="'+color+'" '+extra+'/>';
  const label=(x,y,txt,c,fill,border,small)=>{
   const size=small?12:(mobile?12:14),width=txt.length*size*.58+14,height=small?22:25;
   x=clamp(width*.5+4,x,w-width*.5-4);y=clamp(15,y,h-15);
   return '<g transform="translate('+x+' '+y+')"><rect x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'" rx="5" fill="'+fill+'" stroke="'+border+'"/><text y="0.6" text-anchor="middle" dominant-baseline="central" font-size="'+size+'" font-weight="600" fill="'+c+'">'+txt+'</text></g>'
  };
  if(show){
   for(const {p,q,start,end,value,at,key} of dimensionLines){
    const a=project(p),b=project(q),u=norm([b[0]-a[0],b[1]-a[1],0]),v=[-u[1],u[0],0],ink='#4b76b9';
    for(const [i,t,s] of [[a,start,1],[b,end,-1]]){
     html+=line(project(t),i,'#85a6d9','stroke-dasharray="4 3"');
     html+=line(add(i,scale(v,-5)),add(i,scale(v,5)),ink);
     const e=add(i,scale(u,8*s));
     html+='<path d="M'+i.slice(0,2)+' L'+add(e,scale(v,2.8)).slice(0,2)+' L'+add(e,scale(v,-2.8)).slice(0,2)+' Z" fill="'+ink+'"/>'
    }
    html+=line(a,b,ink,'stroke-width="1.2"');
    html+=label(mix(a[0],b[0],at),mix(a[1],b[1],at),format(value),'#225abb','#f3f8ff','#bcd1f1',false)
   }
   if(!front){
    const pos=d.cg??d.target;
    const p=project([d.le+pos,0,(pos<0||pos>C)?0:L*.083+.081*C]),x=p[0],y=p[1];
    let yy=top?y:y-(mobile?46:82),xx=top?x+min(w*.26,112):x+(mobile?21:37);
    if(mode==='side'){xx=x;yy=y+68}
    if(mode==='iso'){yy=max(mobile?66:56,yy);xx=x+(mobile?0:10)}
    const text=d.cg==null?'CG target':'CG';
    const tint='#e87919';
    html+=line(p,[xx,yy],tint,'stroke-width="1.5"')+label(xx,yy,text,'#a74a08','#fff7e8','#f5ba75',true);
    html+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="white" stroke="'+tint+'" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="5.3" fill="'+tint+'"/>';
   }
  }
  if(!mobile){
   const base=[49,h-41,0];
   for(const [name,index,color] of [['X',0,'#e16b60'],['Y',1,'#21a075'],['Z',2,'#3676e7']]){
    const vec=[side[index],down[index],0];if(dot(vec,vec)<.03)continue;
    const f=add(base,scale(vec,25)),t=add(base,scale(vec,39));
    html+=line(base,f,color,'stroke-width="2" stroke-linecap="round"')+'<text x="'+t[0]+'" y="'+t[1]+'" fill="'+color+'" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="central">'+name+'</text>'
   }
   html+='<circle cx="'+base[0]+'" cy="'+base[1]+'" r="3" fill="#64738b"/>';
  }
  overlay.setAttribute('viewBox','0 0 '+w+' '+h);overlay.innerHTML=html;
 }
 function refresh(){if(!request)request=requestAnimationFrame(draw)}
 function select(next){setMode(next);[az,el]=({iso,top:[90,90],side:[0,0],front:[90,0]})[next];zoom=1;refresh()}
 function rotate(dx,dy){az+=dx*.42;el=clamp(-72,el+dy*.38,89.98);setMode('orbit');refresh()}
 root.addEventListener('pointerdown',ev=>{
  if(ev.button!==0||drag)return;drag=ev.pointerId;last=[ev.clientX,ev.clientY];root.setPointerCapture(drag)
 });
 root.addEventListener('pointermove',ev=>{
  if(ev.pointerId!==drag)return;const {clientX:x,clientY:y}=ev;if(x!==last[0]||y!==last[1])rotate(x-last[0],y-last[1]);last=[x,y]
 });
 function release(){drag=null;refresh()}
 root.addEventListener('lostpointercapture',release);
 root.addEventListener('keydown',ev=>{
  const step={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14]}[ev.key];
  if(step){ev.preventDefault();rotate(...step)}
  if(ev.key==='Home')select('iso')
 });
 new ResizeObserver(refresh).observe(root);
 return {set(data){current=data;refresh()},select,measure(){show=!show;refresh();return show},zoom(dir){zoom=clamp(.5,zoom+dir*.15,2.35);refresh()},reset(){select('iso')}}
}

