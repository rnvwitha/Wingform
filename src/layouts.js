// One tractor motor in every concept. Coefficients are explicit design assumptions,
// not airfoil polars or test results. No payload-count cutoff or trainer W/kg gate.
import {servos,electrical,motors} from './power.js';
export const layouts={
 pod:{name:'Wide-body monoplane',label:'Monoplane',cl:1.2,cd:.052,e:.75,body:.83,skin:.30,extra:0,spars:1,
  note:'One high wing over a wide cargo box. Check the wing carry-through and hatch clearance.'},
 boom:{name:'Twin-boom cargo pod',label:'Twin boom',cl:1.16,cd:.061,e:.72,body:.79,skin:.28,extra:38,spars:2,
  note:'A short central pod between two tail booms, with one motor in the nose. Check boom bending and tail alignment.'},
 bi:{name:'Single-motor biplane',label:'Biplane',cl:1.08,cd:.075,e:.64,body:.81,skin:.22,extra:46,spars:2,
  note:'Two equal wings at the same span. One pair of ailerons on the lower wing. Verify gap, incidence, bracing and interference.'},
 tandem:{name:'Tandem wing',label:'Tandem',cl:1.06,cd:.063,e:.66,body:.89,skin:.09,extra:32,spars:2,
  note:'Two lifting wings fore and aft. Use separate pitch and roll surfaces. Check load sharing, trim and which wing stalls first.'},
 swept:{name:'Swept flying wing',label:'Flying wing',cl:.94,cd:.045,e:.67,body:.63,skin:.10,extra:22,spars:1,
  note:'A tapered wing with a central pod, two elevons and a rudder. Verify transmitter mixing is allowed. Reflex, twist, CG and pitch stability need separate analysis.'}
};
export const testAssumptions={rho:1.225,eta:.43,climb:.6,speedFactor:1.3,thrustFraction:.70,pitchFraction:.8};
const gravity=9.80665;
const {rho,eta,climb,speedFactor,thrustFraction,pitchFraction}=testAssumptions;
const cache=new Map();
const preference=(a,b)=>b.cargo.balls-a.cargo.balls||Number(!!b.kit.spec.gf)-Number(!!a.kit.spec.gf)||a.total-b.total||b.margin-a.margin;
export function geometry(id,span,root,length){
 const t=layouts[id],tip=id==='swept'?Math.round(root*.52):root;
 const rear=id==='bi'||id==='tandem'?root:0;
 const area=span*((root+tip)/2+rear);
 const center=Math.round(length*(id==='tandem'?.50:id==='swept'?.48:.39));
 const sweep=id==='swept'?Math.round(.20*span):0;
 const tail=id==='swept'||id==='tandem'?0:Math.round(Math.sqrt(area*.19/3));
 const front=id==='tandem'?Math.round(.14*length):Math.round(center-(id==='swept'?.14*root+sweep*.36:.25*root));
 const aft=id==='tandem'?Math.round(2*center-front-root*.5):null;
 if(front<0||front+Math.max(root,tip+sweep)>length-tail-10||aft&&(aft+root>length||aft-front<root*1.35))return null;
 return {id,span,root,tip,rear,length,center,front,aft,sweep,tail,area,ar:span*span/area};
}
export function limits(g,kit,empty,comp){
 const t=layouts[g.id],m=kit.spec,S=g.area/1e6;
 const CL=t.cl/(speedFactor**2);
 // At fixed CL, drag and required dynamic pressure are linear in gross mass.
 const dragRatio=(t.cd+CL*CL/(Math.PI*t.e*g.ar))/CL;
 const vK=Math.sqrt(2*gravity/(rho*S*CL));
 const required=kg=>kg*gravity*(dragRatio*vK*Math.sqrt(kg)+climb);
 const available=kit.power.watts*eta;
 let low=0,high=available/(gravity*climb);
 for(let i=0;i<24;i++){
  const mid=(low+high)/2;
  if(required(mid)<=available)low=mid;else high=mid;
 }
 const rpm=m.rpm||m.kv*(m.v||11.1)*.75;
 const pitchSpeed=rpm*m.pitch*.0254/60;
 const capA=(pitchFraction*pitchSpeed/vK)**2*1000;
 // Approximate hinge moment at 1.6 Vs, 1:1 linkage, 0.5 normal coefficient,
 // a half-chord moment arm and a factor of two. Inspect all surfaces separately.
 const chord=g.id==='swept'?(g.root+g.tip)/2:g.root;
 const control=chord*(g.id==='swept'?.22:.18)/1000;
 const hinge=Math.max(.29*g.span/1000*control*control,3*g.tail/1000*(.28*g.tail/1000)**2);
 const torquePerKg=gravity*1.6**2/(t.cl*S)*.5*hinge/.0980665;
 const capT=1000*.6*servos[kit.servo].torque/torquePerKg;
 // Equivalent static thrust required at the design speed, including climb.
 const need=kg=>1000*kg*(dragRatio+climb/(vK*Math.sqrt(kg)))/thrustFraction;
 const staticCap=Math.min(m.gf||Infinity,comp?empty:Infinity);
 const a=dragRatio,b=climb/vK;
 const capF=Number.isFinite(staticCap)?1000*((Math.sqrt(b*b+4*a*staticCap*thrustFraction/1000)-b)/(2*a))**2:Infinity;
 const caps={'power in climb':low*1000,'propeller speed':capA,'control torque':capT,'available thrust':capF};
 const max=Math.floor(Math.min(...Object.values(caps)));
 return {caps,max,pitchSpeed,available,dragRatio,vK,torquePerKg,need,required};
}
export function flightAt(g,kit,empty,comp,balls){
 const h=limits(g,kit,empty,comp),kg=(empty+balls*45)/1000;
 const speed=h.vK*Math.sqrt(kg);
 return {speed,stall:speed/speedFactor,watts:h.required(kg),available:h.available,thrust:Math.ceil(h.need(kg)),pitchSpeed:h.pitchSpeed,
  drag:h.dragRatio*kg*gravity,torque:kg*h.torquePerKg,max:h.max};
}
export function checkLayout(plan){
 const c=plan.cargo,el=electrical(plan);
 return el&&plan.electronics[plan.motor]===1&&plan.mass===c.empty+c.balls*45&&plan.mass<=c.max&&c.balls<=c.spaces&&
  plan.electronics[plan.servo]===plan.count&&plan.electronics[plan.prop]>0&&plan.electronics[plan.loom]===1&&
  plan.electronics[plan.pack]===1&&plan.electronics[plan.esc]===1&&(plan.electronics.splitter||0)===(plan.count===4?1:0)&&
  c.flight.torque<=servos[plan.servo].torque*.6&&c.flight.watts<=c.flight.available;
}
function search(o,eq,cost,bases){
 const comp=o.event==='techfest',cap=Math.min(o.limit??Infinity,comp?1200:2000);
 if(cap<200||o.exact&&o.limit!==cap)return [];
 const rows=new Map(),spans=new Set([cap]);
 if(!o.exact)for(let s=200;s<cap;s+=25)spans.add(s);
 // Within identical component masses/loads only the cheapest kit can improve a result.
 const unique=new Map();
 for(const kit of eq){
  if(comp&&(kit.spec.gf>1000||kit.spec.dia>13))continue;
  const key=[kit.motor,kit.pack,kit.count,kit.servo,kit.esc,kit.count===3?kit.radio:''].join('/');
  if(!unique.has(key)||unique.get(key).price>kit.price)unique.set(key,kit);
 }
 for(const [id,t] of Object.entries(layouts)){
  const swept=id==='swept',two=id==='bi'||id==='tandem';
  const kits=[...unique.values()].filter(k=>swept?k.count===3&&(k.radio==='radio'||o.owned.radioSet):k.count===4);
  if(!kits.length)continue;
  for(const span of spans){
   const length=o.shape?.length??Math.round(span*t.body);
   if(length<150||length/span>.97||length/span<.52)continue;
   const fractions=two?[.13,.15,.17,.19,.21]:swept?[.27,.31,.35,.39,.43]:[.18,.21,.24,.27,.30,.33];
   const brace=span>1000,rods=Math.ceil((length*(swept?.7:1.6)+span*.62)/100);
   const spars=t.spars,ply=(brace?2:1)+(two||id==='boom'?1:0);
   for(const root of o.shape?[o.shape.chord]:fractions.map(x=>Math.round(span*x))){
    if(root<40||root/span<fractions[0]-.005||root/span>fractions[fractions.length-1]+.005)continue;
    const g=geometry(id,span,root,length);
    if(!g)continue;
    const possible=kits.filter(k=>k.spec.dia*25.4<=span*.35&&k.b.size[0]+20<=length*.34)
      .map(k=>[k,limits(g,k,1000,comp)]);
    if(!possible.length)continue;
    for(const [cols,layers] of [[2,1],[2,2],[3,2],[4,2],[4,3]]){
     const width=cols*45+20,height=layers*45+20;
     if(width>span*.23||height>length*.26)continue;
     const box=id==='boom'?length*.71:length;
     const foam=((2+t.skin)*g.area+2*box*(width+height))/1e6;
     for(const [skin,spar,density] of bases){
      if(spar!=='tube')continue;
      const sheets=Math.ceil(1.22*foam/(skin==='foam5'?.5:.6)),packs=Math.ceil(sheets/5);
      const loose=skin==='foam5'&&(o.prices.board||o.quantities.board||o.owned.board)&&cost('board',sheets)<cost(skin,packs);
      const material=loose?'board':skin,units=loose?sheets:packs;
      const tape=Math.ceil((span*(two?7:4)+length*2+root*2)/1000)*(skin==='foam5'?1:2);
      const raw=foam*density+span*.028*spars+tape*3+rods*1.6+47+(brace?17:0)+t.extra;
      const supplies=cost(material,units)+cost(spar,spars)+cost('plySheet',ply)+cost('rods',rods)+cost('tape',tape)+cost('tray')+cost('gear')+cost('bracing');
      if(!Number.isFinite(supplies))continue;
      for(const [kit,h] of possible){
       const n=Math.floor(Math.min(box*.47,2*(g.center-65-kit.b.size[0]),2*(box-g.center-35))/45);
       if(n<1)continue;
       const spaces=n*cols*layers,trayMass=14+spaces*2,structure=raw+trayMass;
       const empty=Math.ceil(Math.max(o.shape?.mass||0,structure+kit.base+76)+o.payload);
       if(comp&&(empty>1000||kit.spec.gf>empty))continue;
       if(h.max<empty+45)continue;
       const model=comp&&!kit.spec.gf?limits(g,kit,empty,comp):h;
       const balls=Math.min(spaces,Math.floor((model.max-empty)/45));
       if(balls<1)continue;
       const mass=empty+45*balls,margin=model.max-mass;
       const subtotal=supplies+kit.price,total=subtotal+Math.ceil(subtotal*o.reserve/100)+o.extras;
       const index=[id,balls,!!kit.spec.gf].join('/'),old=rows.get(index);
       if(old&&(old.total<total||old.total===total&&old.margin>=margin))continue;
       const reason=balls===spaces?'bay space':Object.keys(model.caps).reduce((a,b)=>model.caps[a]<model.caps[b]?a:b);
       const flight=flightAt(g,kit,empty,comp,balls);
       const cargo={type:id,geometry:g,balls,spaces,rows:n,cols,layers,empty,extra:o.payload,trayMass,center:g.center,
        max:model.max,event:o.event,reason,flight,required:flight.thrust};
       rows.set(index,{span,chord:root,length,width,height,units,tape,rods,brace,spars,ply,gear:'gear',skin:material,spar,mass,sheets,kit,foam,structure,total,cargo,margin});
      }
     }
    }
   }
  }
 }
 return [...rows.values()];
}
export function layoutChoices(o,eq,cost,bases){
 const key=JSON.stringify([o.event,o.limit,o.exact,o.shape,o.motor,o.benchOnly,o.payload,o.reserve,o.owned,o.prices,o.quantities,o.blocked,o.extras]);
 let records=cache.get(key);
 if(!records){
  records=search(o,eq,cost,bases);
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  cache.set(key,records);
 }
 const best=new Map();
 let minimum;
 for(const r of records){
  if(!minimum||r.total<minimum.total||r.total===minimum.total&&preference(r,minimum)<0)minimum=r;
  if(r.total<=o.budget&&(!best.has(r.cargo.type)||preference(r,best.get(r.cargo.type))<0))best.set(r.cargo.type,r);
 }
 if(!best.size)return minimum?[minimum]:[];
 const list=[...best.values()].sort(preference);
 const more=records.filter(r=>r.cargo.balls>list[0].cargo.balls).sort((a,b)=>a.total-b.total||preference(a,b))[0];
 if(more)list[0]={...list[0],nextStep:{balls:more.cargo.balls,total:more.total}};
 return list;
}

// Re-evaluate a chosen layout. Bench readings may tighten the original
// estimate. They cannot override control loads, battery limits or bay volume.
export function revised(plan,empty,thrust,usable=1,gross=Infinity){
 const c=plan.cargo,comp=c.event==='techfest';
 if(!Number.isFinite(empty)||empty<=0||!(thrust>0)||!(gross>0))return null;
 if(comp&&empty>1000)return {balls:0,issue:'Empty mass exceeds 1,000 g.'};
 if(comp&&thrust>empty)return {balls:0,issue:'Static thrust exceeds empty weight. Ball count cannot fix this rule.'};
 const kit={spec:{...motors[plan.motor],gf:thrust},servo:plan.servo,power:{watts:electrical(plan).watts*usable}};
 const h=limits(c.geometry,kit,empty,comp);
 return {balls:Math.max(0,Math.min(c.spaces,Math.floor((Math.min(h.max,gross)-empty)/45)))};
}
