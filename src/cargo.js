import {initial,calculate} from './flight.js';
import {servos,controlsNeeded} from './power.js';

// All dimensions are mm. These are candidate rectangular-wing layouts, not
// measured airframes. A 45 mm cell allows 2 mm over a 43 mm ball.
export const ballGrams=45, pitch=45;
export const types={
 utility:{name:'High-wing utility',label:'Utility',aspect:[4.7,6],body:.735,width:68,height:84,bay:.32,extra:0,
  description:'Single-file tray under a high wing. The narrow body saves foam and leaves a simple centerline load path.'},
 freighter:{name:'Wide-body freighter',label:'Freighter',aspect:[4,4.9],body:.79,width:114,height:115,bay:.33,extra:22,
  description:'Broad wing and a box fuselage with two lanes and two levels. The extra storage costs weight and frontal area.'},
 sail:{name:'Shoulder-wing motor glider',label:'Glider',aspect:[6,7.6],body:.77,width:65,height:69,bay:.27,extra:8,
  description:'Longer, narrower wing and a low single-file tray. The slim fuselage trades cargo volume for a smaller frontal area.'}
};
export const typeName=(id,span)=>(types[id]?.name||'Trainer')+' '+span;
const cache=new Map();
const keys=Object.keys(types);
const rate=(k)=>k.spec.gf?1:0;
const better=(a,b)=>!b||a.balls>b.balls||(a.balls===b.balls&&
 (rate(a.kit)>rate(b.kit)||rate(a.kit)===rate(b.kit)&&(a.total<b.total||
 a.total===b.total&&a.margin>b.margin)));

export function cargoChoices(o,eq,cost,bases){
 const key=JSON.stringify([o.event,o.limit,o.exact,o.shape,o.motor,o.benchOnly,o.payload,o.reserve,o.owned,o.prices,o.quantities,o.blocked,o.extras]);
 let records=cache.get(key);
 if(!records){
  records=search(o,eq,cost,bases);
  if(cache.size>=5)cache.delete(cache.keys().next().value);
  cache.set(key,records);
 }
 const best=new Map();
 let minimum=null;
 for(const r of records){
  if(!minimum||r.total<minimum.total||r.total===minimum.total&&better(r,minimum))minimum=r;
  if(r.total<=o.budget&&better(r,best.get(r.type)))best.set(r.type,r);
 }
 if(!best.size)return minimum?[minimum]:[];
 const sorted=Array.from(best.values()).sort((a,b)=>better(a,b)?-1:better(b,a)?1:0);
 let next=null;
 for(const r of records)if(r.balls>sorted[0].balls&&(!next||r.total<next.total||r.total===next.total&&r.balls>next.balls))next=r;
 if(next)sorted[0]={...sorted[0],nextStep:{balls:next.balls,total:next.total}};
 return sorted;
}

function search(o,eq,cost,bases){
 const competition=o.event==='techfest';
 const cap=Math.min(o.limit??Infinity,competition?1200:2000);
 if(!eq.length||cap<200||o.exact&&o.limit!==cap)return [];
 const slots=new Map();
 const spans=new Set([cap]);
 if(!o.exact)for(let n=200;n<cap;n+=10)spans.add(n);
 // The maximum follows directly from mass ceilings and volume. The search
 // never loops over a user-specified number of balls.
 for(const type of keys){
  const t=types[type],width=t.width,height=t.height;
  const cols=Math.floor((width-18)/pitch),layers=Math.floor((height-18)/pitch);
  const kits=eq.filter(k=>k.b.size[1]+16<=width&&k.b.size[2]+16<=height&&
    (!competition||(k.spec.dia<=13&&(!k.spec.gf||k.spec.gf<=1000))));
  for(const span of spans){
   const length=o.shape?.length??Math.round(t.body*span);
   if(length<150||length/span<.6||length/span>.9)continue;
   const brace=span>1000,rods=Math.ceil((1.55*length+.52*span)/100);
   const [lo,hi]=t.aspect;
   const chords=new Set([Math.floor(span/lo),Math.ceil(span/hi)]);
   for(let c=Math.ceil(span/hi);c<=span/lo;c+=5)chords.add(c);
   for(const chord of o.shape?[o.shape.chord]:chords){
    if(span/chord<lo||span/chord>hi||chord<40)continue;
    const f=calculate({...initial,span,length,chord});
    const tailStart=length-Math.max(f.hc,f.finC);
    if(f.le+chord>=tailStart||f.vh<.3||f.vh>.85||f.vv<.02||f.vv>.09)continue;
    const center=f.le+f.target;
    const foam=(2*f.area+f.tailArea+f.vArea+2*length*(width+height))/1e6;
    const torque=[0,0,0,controlsNeeded(f,1000,3),controlsNeeded(f,1000,4)];
    const wingLimit=Math.min(f.maxMass,.0045*f.area);
    if(wingLimit<300+o.payload+ballGrams)continue;
    for(const [skin,spar,density] of bases){
     if((spar==='pineKit'&&span>900)||(spar==='strongKit'&&span>1200))continue;
     if(type==='sail'&&spar!=='tube')continue;
     const sheets=Math.ceil(foam*1.22/(skin==='foam5'?.5:.6)),packs=Math.ceil(sheets/5);
     const loose=skin==='foam5'&&(o.prices.board||o.quantities.board||o.owned.board)&&cost('board',sheets)<cost(skin,packs);
     const material=loose?'board':skin,units=loose?sheets:packs;
     const tape=Math.ceil((span*4+length*2+chord*2)/1000)*(skin==='foam5'?1:2);
     const rawStructure=foam*density+span*(spar==='tube'?.028:spar==='strongKit'?.095:.033)+tape*3+rods*1.6+47+(brace?17:0)+t.extra;
     const supplies=cost(material,units)+cost(spar)+cost('plySheet',brace?2:1)+cost('rods',rods)+cost('tape',tape)+cost('tray');
     if(!Number.isFinite(supplies))continue;
     for(const kit of kits){
      if(kit.count===3&&span>1000||kit.spec.dia*25.4>span*.35||kit.b.size[0]+20>length*.34)continue;
      // Keep the battery ahead of the tray and clear of the motor allowance.
      const usable=Math.min(t.bay*length,2*(center-45-kit.b.size[0]-20),2*(tailStart-20-center));
      const rows=Math.floor(usable/pitch);
      if(rows<1)continue;
      const spaces=rows*cols*layers;
      const trayMass=14+2*spaces,structure=rawStructure+trayMass;
      const torqueLimit=1000*servos[kit.servo].torque*.6/torque[kit.count];
      for(const gear of (span>1170?['gear']:['wheels','gear'])){
       const empty=Math.ceil(Math.max(o.shape?.mass||0,structure+kit.base+(gear==='gear'?76:49))+o.payload);
       if(competition&&(empty>1000||kit.spec.gf>empty))continue;
       const ratioLimit=competition?empty/.65:Infinity,gearLimit=gear==='gear'?Infinity:790;
       const max=Math.min(kit.max,wingLimit,torqueLimit,ratioLimit,gearLimit);
       const balls=Math.min(spaces,Math.floor((max-empty)/ballGrams));
       if(balls<1)continue;
       const mass=empty+balls*ballGrams;
       if(mass<f.maxMass*.15)continue;
       const subtotal=supplies+kit.price+cost(gear);
       if(!Number.isFinite(subtotal))continue;
       const total=subtotal+Math.ceil(subtotal*o.reserve/100)+o.extras;
       const index=type+'-'+balls+'-'+rate(kit),old=slots.get(index);
       const margin=max-mass;
       if(old&&(old.total<total||old.total===total&&old.margin>=margin))continue;
       const reasons=[];
       if(balls===spaces)reasons.push('bay space');
       if(mass+ballGrams>kit.max)reasons.push('power system');
       if(mass+ballGrams>wingLimit)reasons.push('wing loading');
       if(mass+ballGrams>torqueLimit)reasons.push('servo load');
       if(mass+ballGrams>gearLimit)reasons.push('landing gear');
       if(mass+ballGrams>ratioLimit)reasons.push('event thrust limit');
       const cargo={type,balls,rows,cols,layers,center,empty,extra:o.payload,spaces,trayMass,
        hardwareMax:Math.floor(Math.min(kit.max,wingLimit,torqueLimit,gearLimit)),max:Math.floor(max),event:o.event,reason:reasons.join(' + '),required:Math.ceil(.65*mass)};
       slots.set(index,{type,balls,margin,cargo,span,chord,length,width,height,units,tape,rods,brace,gear,
        skin:material,spar,mass,sheets,kit,foam,structure,total});
      }
     }
    }
   }
  }
 }
 return [...slots.values()];
}

// Recheck the selected hardware only. Actual static thrust is an additional
// limit and cannot remove an electrical, torque, stock or loading constraint.
export function recheck(c,empty,thrust){
 if(!Number.isFinite(empty)||empty<=0||!Number.isFinite(thrust)||thrust<=0)return null;
 if(c.event==='techfest'){
  if(empty>1000)return {balls:0,issue:'Empty weight exceeds the event limit.'};
  if(thrust>empty)return {balls:0,issue:'Static thrust exceeds empty weight. Adding golf balls cannot fix this rule.'};
 }
 const ceiling=Math.min(c.hardwareMax,thrust/.65);
 const balls=Math.max(0,Math.min(c.spaces,Math.floor((ceiling-empty+1e-8)/ballGrams)));
 return {balls,issue:balls?'':'No whole ball fits the remaining mass allowance.'};
}
