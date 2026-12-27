import {rank} from './ranker.js';
import {legacyPlan} from './legacy.js';
import {calculate,initial} from './flight.js';

// Price allowances in whole Indian rupees. Each code denotes a single unit or a named pack.
// A quote for one item is reused across all designs that specify the same item.
export const stock={
  aa:['Nippo Gold AA 1.5 V',19,'Transmitter cells. Check the count and type if you use your own transmitter'],
  plySheet:['3 mm Aeroply sheet',85,'12 × 6 in stock for local reinforcement. Verify grain, firewall and joint requirements against your plans'],
  prop86:['Gemfan 8 × 6 electric props',209,'Pack of two CCW nylon props. Confirm shaft fit, rotation, current and RPM rating'],
  prop9:['9 × 5 electric prop',69,'One spare included in quantity. Verify rotation, shaft fit and RPM rating'],
  foam5:['Depron · 5-sheet pack',2129,'Five 1,000 × 500 × 5 mm sheets. Full pack cost included'],
  pineKit:['Pine · 5 × 5 mm',650,'Five 1 m sticks. Check grain, joints and bending strength'],
  strongKit:['Pine · 10 × 10 mm',750,'Five 1 m sticks. Check joint strength and actual installed mass'],
  bonka:['Bonka 3S 2200 mAh LiPo',2459,'35C, XT60. Planning weight 179 g, verify with leads'],
  smallDrive:['SimonK 30 A ESC',418,'2–3S, 5 V / 3 A BEC. Check total servo current before use'],
  basic:['FlySky FS-i4X + FS-A6',2200,'Matched 2.4 GHz four-channel radio and receiver. REES52 lists prices before GST. Add applicable tax under extra costs'],
  pack15:['3S 1500 mAh LiPo',1550,'CNHL Black V2, XT60. Planning weight 125 g'],
  epp:['5 mm EPP foam pack',2450,'Five 1,000 × 600 mm sheets, 30 g/L. Flexible foam for the wing, tail and body'],
  tape:['Fibre tape · 1 m',16,'Wing seams and local reinforcement, priced by length'],
  rods:['Pushrod stock · 100 mm',10,'Two tail runs and aileron links, priced by length'],
  links:['Hardware set',160,'Control horns, clevises, guides and hinges'],
  bond:['Assembly supplies',210,'Foam-compatible adhesive, battery strap and fasteners'],
  fast:['A2212 1400 KV motor',450,'Brushless outrunner with mount and prop adapter'],
  slow:['A2212 1000 KV motor',470,'Brushless outrunner with mount and prop adapter'],
  smallESC:['30 A airplane ESC',850,'3S compatible, 5 V switching BEC rated at least 3 A'],
  medESC:['Hobbywing Skywalker 30 A V2',1550,'Regular 3–4S version with 5 V / 5 A switching BEC'],
  largeESC:['Hobbywing Skywalker 40 A V2',1900,'Regular 3–4S version with 5 V / 5 A switching BEC'],
  prop8:['8 × 4 in electric prop',100,'Standard tractor type, one spare included in quantity'],
  prop10:['10 × 4.5 in electric prop',120,'Standard tractor type, one spare included in quantity'],
  pack1:['3S 1000 mAh LiPo',1375,'GenXPower 35C, XT60UH. Seller estimate 196 g, confirm actual mass'],
  pack2:['3S 2200 mAh LiPo',1500,'GenXPower 40C, XT60UH. Seller estimate 268 g, confirm actual mass'],
  servo:['SG90 positional servo',140,'180° position control. REES52 lists prices before GST'],
  metal:['MG90S positional servo',250,'Metal gear, 5 V, standard angle'],
  wires:['Wiring pack',170,'Matching battery and motor connectors, heat shrink and leads'],
  splitter:['Aileron Y-lead',90,'Two matched wing servos on one receiver channel'],
  board:['5 mm Depron foam sheet',230,'1,000 × 500 mm, for the wing, fuselage and tail'],
  pine:['Straight-grain spruce strips',160,'Two 6 × 6 × 900 mm strips for wing reinforcement'],
  tube:['Carbon tube pair',650,'Two 6 mm OD × 4 mm ID × 1 m tubes for reinforcement'],
  joiner:['Plywood center brace stock',210,'3 mm birch ply for the two-panel wing joint'],
  ply:['Plywood offcuts',140,'3 mm birch ply for the firewall and local reinforcements'],
  hinges:['Linkage set',290,'Control horns, steel pushrods, clevises and hinges'],
  glue:['Adhesives and fasteners',280,'Foam-safe glue, packing tape, battery strap and screws'],
  wheels:['Landing gear set',320,'Two wheels, sprung wire, tail skid and mounting plate'],
  gear:['Reinforced landing gear set',470,'Larger wheels, wire legs, tailwheel and mounting hardware'],
  compactRadio:['FlySky FS-CT6B + FS-R6B',3800,'Matched 2.4 GHz six-channel set with setup cable, PC required for configuration'],
  radio:['FlySky FS-i6 + FS-iA6B',5850,'Matched 2.4 GHz six-channel set with on-radio setup'],
  cells:['Transmitter batteries',160,'One set of AA cells to suit the transmitter'],
  charge:['B3 AC balance charger',490,'For 2S/3S LiPo with a matching JST-XH balance plug and mains lead']
};
export function inputMoney(text,cap=9999999){
 const raw=String(text).trim().replace(/^₹\s*/,'');
 if(!/^(?:\d+|\d{1,2}(?:,\d\d)*,\d{3}|\d{1,3}(?:,\d{3})+)$/.test(raw))return null;
 const x=Number(raw.replace(/,/g,''));
 return Number.isSafeInteger(x)&&x>=1&&x<=cap?x:null
}
export function config(raw={}){
 const opts={budget:inputMoney(raw?.budget)||12000,reserve:[0,5,10,15,20].includes(raw?.reserve)?raw.reserve:10,
  owned:{},prices:{},quantities:{},extras:inputMoney(raw?.extras,999999)||0,
  payload:Number.isInteger(raw?.payload)&&raw.payload>=0&&raw.payload<=450?raw.payload:0,
  limit:Number.isInteger(raw?.limit)&&raw.limit>=900&&raw.limit<=1350?raw.limit:1350};
 for(const k of [...Object.keys(stock),'radioSet']){
  if(raw?.owned?.[k]===true)opts.owned[k]=true;
  if(Number.isSafeInteger(raw?.quantities?.[k])&&raw.quantities[k]>0)opts.quantities[k]=Math.min(999,raw.quantities[k]);
  if(stock[k]&&inputMoney(raw?.prices?.[k],999999))opts.prices[k]=inputMoney(raw.prices[k],999999)
 }
 return opts
}
export function quote(plan,opt){
 let full=0;
 const group=(name,items)=>{
  const lines=Object.entries(items).map(([id,qty])=>{
   const [title,base,desc]=stock[id];
   const price=opt.prices[id]??base;
   const ownedKey=id===plan.radio?'radioSet':id;
   const have=opt.owned[ownedKey]?qty:Math.min(qty,opt.quantities[ownedKey]||0);
   const owned=have===qty;
   full+=qty*price;
   return {id,qty,title,desc,price,owned,have,ownedKey,amount:(qty-have)*price}
  });
  return {name,lines,cost:lines.reduce((s,r)=>s+r.amount,0)}
 };
 const groups=[group('Electronics',plan.electronics),group('Materials & hardware',plan.materials),
  group('Radio & charging',{[plan.radio]:1,...(plan.aa?{aa:plan.aa}:{cells:1}),charge:1})];
 const subtotal=groups.reduce((s,g)=>s+g.cost,0),buffer=Math.ceil(subtotal*opt.reserve/100),total=subtotal+buffer+opt.extras;
 return {plan,groups,subtotal,buffer,total,extras:opt.extras,saved:full-subtotal,remaining:opt.budget-total}
}
export function airframe(q){
 const {name,span,chord,length,mass}=q.plan;
 return {...initial,name,span,chord,length,mass,sampleMass:true,parts:null,cg:null,thrust:null}
}
export function sizePlan(q){return calculate(airframe(q))}
export const references=[
 ['Four-channel radio · Indian Robo Store','https://indianrobostore.com/product/flysky-fs-i4x-24ghz-4ch-afhds-rc-transmitter-fs-a6-receiver'],
 ['EPP foam · Vortex RC','https://www.vortex-rc.com/product/5mm-epp-foam-sheets-1000x600-mm-white-30g-l/'],
 ['Radio sets · FlyRobo','https://www.flyrobo.in/Multirotor/transmitter-and-receiver'],
 ['Motors · FlyRobo','https://www.flyrobo.in/Multirotor/Multirotor_motor'],
 ['LiPo packs · Robokits India','https://robokits.co.in/genxpower-11.1v-lipo-batteries'],
 ['Servo prices · Robu','https://robu.in/product-category/towerpro-servo-motor/'],
 ['ESC · Fioparts','https://fioparts.com/products/hobbywing-skywalker-30a-v2-fixed-wing-esc'],
 ['ESC ratings · Hobbywing','https://www.hobbywing.com/en/uploads/file/20240717/5a1be20523d7d36fdb262dc7a1ee08c4.pdf'],
 ['Foam · Tanish RC','https://tanishrc.in/product/depron-sheets-premium-1000x500-x-5mm-lightweight-durable-for-rc-planes-aircraft-models/'],
 ['Spar stock · Vortex RC','https://www.vortex-rc.com/product/carbon-fiber-fibr-pultruded-tube-2-pcs-6mm-x-4mm-1000mm/'],
 ['Charger · UAV Marketplace','https://www.uavmarketplace.in/products/imax-b3-ac-pro-compact-balance-charger-for-2s-7-4v-3s-lipo/895789000060553038']
];

// A costing model for conventional, unswept foam trainers, not a motor test database.
// Geometry is searched independently from equipment. Mass allowances are grams.
const drive=[
 {motor:'fast',prop:'prop86',max:670,grams:78},
 {motor:'slow',prop:'prop9',max:1000,grams:78}
];
const packs=[['pack1',196,1000],['pack15',125,1500],['pack2',268,2200],['bonka',179,2200]];
const escs=[['smallDrive',25,0],['medESC',33,3],['largeESC',39,3.4]];
const controls=[['servo',3,27,0],['servo',4,36,2.8],['metal',4,54,5.6]];
const radios=[['basic',0],['compactRadio',1.8],['radio',4.3]];
const bases=[['foam5','pineKit',180,0],['foam5','strongKit',180,1.7],['foam5','tube',180,3.2],['epp','tube',150,6.1]];
export const catalog=[
 ['Power and controls',['fast','slow','prop86','prop9','smallDrive','medESC','largeESC','pack1','pack15','pack2','bonka','servo','metal','splitter','wires']],
 ['Materials and hardware',['board','foam5','epp','pineKit','strongKit','tube','plySheet','rods','links','bond','tape','wheels','gear']],
 ['Radio and charging',['basic','compactRadio','radio','aa','charge']]
];
export function historyQuote(raw){
 const opt=config(raw), old=legacyPlan(raw?.selected);
 if(old)return quote(old,opt);
 if(raw?.design && [2,3].includes(raw?.revision)){
  if(raw.revision===3)opt.prices=config({prices:raw.appliedPrices}).prices;
  const p=raw.design,valid=(o)=>o&&Object.entries(o).every(([k,v])=>Object.hasOwnProperty.call(stock,k)&&Number.isInteger(v)&&v>0&&v<500);
  if(valid(p.electronics)&&valid(p.materials)&&radios.some(([k])=>k===p.radio)&&
    ['span','length','width','height','mass','chord'].every(k=>Number.isFinite(p[k])&&p[k]>0&&p[k]<5000)){
   return quote({...p,name:'Trainer '+p.span},opt)
  }
 }
 return optimize(opt)
}
export function snapshot(q,opt,priced=opt){
 return {...config(opt),revision:3,design:{...q.plan},appliedPrices:{...priced.prices},rates:{...priced.rates}}
}
// The search is independent of the numeric budget. Keep the best design at each
// recorded spend, and reuse those comparisons while someone types the amount.
let cacheKey,frontier,recordsByCost;
function search(o){
 const costs={},held=o.quantities;
 for(const k in stock)costs[k]=o.blocked?.[k]?Infinity:(o.prices[k]??stock[k][1]);
 const cost=(k,n=1)=>o.owned[k]||(held[k]||0)>=n?0:(n-(held[k]||0))*costs[k];
 const eq=[];
 const fixed=cost('charge')+cost('wires')+cost('links')+cost('bond');
 const radioChoices=o.owned.radioSet?[['basic',0]]:radios;
 for(const {motor,prop,max,grams} of drive)for(const [pack,bg,mah] of packs)
 for(const [esc,eg,es] of escs)for(const [servo,count,sg,ss] of controls){
  if(count===4&&esc==='smallDrive')continue;
  if(motor==='fast'&&mah>1500)continue;
  if(motor==='slow'&&mah===1000)continue;
  const price=cost(motor)+cost(prop,prop==='prop86'?1:2)+cost(pack)+cost(esc)+cost(servo,count)+(count===4?cost('splitter'):0);
  const base=grams+bg+eg+sg+52+(count===4?6:0); // Receiver, wiring and linkages
  for(const [radio,rs] of radioChoices){
   eq.push({motor,prop,pack,esc,servo,count,radio,mah,base,max,
    price:fixed+price+cost('aa',radio==='compactRadio'?8:4)+(o.owned.radioSet?0:costs[radio]),
    utility:ss+es+rs+(motor==='slow'?1.4:0)})
  }
 }
 const records=new Map();
 for(let span=760;span<=o.limit;span+=10){
  const length=Math.round(span*.735/5)*5;
  const width=Math.max(58,Math.round(span*.065)),height=Math.round(span*.098);
  const brace=span>1000;
  const rods=Math.ceil((1.55*length+.52*span)/100);
  for(let chord=Math.max(150,5*Math.ceil(span/30));chord<=Math.min(255,span/4.4);chord+=5){
   const ar=span/chord,area=span*chord;
   const foam=(2.285*area+2*length*(width+height))/1e6; // Two wing skins, tail and box body
   const test=calculate({...initial,span,chord,length});
   if(test.vh<.3||test.vh>.85||test.vv<.02||test.vv>.09)continue;
   for(const [skin,spar,density,support] of bases){
    const carbon=spar==='tube';
    if((spar==='pineKit'&&span>900)||(spar==='strongKit'&&span>1200))continue;
    const sheets=Math.ceil(foam*1.22/(skin==='foam5'?.5:.6));
    const packsNeeded=Math.ceil(sheets/5);
    // A local per-sheet quote can replace the five-sheet pack when cheaper.
    const useSheets=skin==='foam5' && (o.prices.board||held.board||o.owned.board)
     && cost('board',sheets)<cost('foam5',packsNeeded);
    const material=useSheets?'board':skin,units=useSheets?sheets:packsNeeded;
    const tape=Math.ceil((span*4+length*2+chord*2)/1000)*(skin==='foam5'?1:2);
    const structure=foam*density+span*(carbon?.028:spar==='strongKit'?.095:.033)+tape*3+rods*1.6+47+(brace?17:0);
    const supplies=cost(material,units)+cost(spar)+cost('plySheet',brace?2:1)+cost('rods',rods)+cost('tape',tape);
    for(const kit of eq){
     if((kit.count===3&&span>970)||(kit.motor==='fast'&&span>1000))continue;
     const lightMass=structure+kit.base+o.payload;
     const gear=lightMass+49>790||span>1170?'gear':'wheels';
     const mass=Math.ceil(lightMass+(gear==='gear'?76:49));
     if(mass>kit.max||mass>test.maxMass||mass>area*.0045||mass>850&&kit.servo==='servo')continue;
     if(mass>760&&kit.pack==='pack15'||mass>670&&kit.pack==='pack1')continue;
     const subtotal=supplies+kit.price+cost(gear);
     if(!Number.isFinite(subtotal))continue;
     const total=subtotal+Math.ceil(subtotal*o.reserve/100)+o.extras;
     const loading=mass*10000/area,wcl=10*mass/test.maxMass;
     // Lower loading until diminishing returns, prefer moderate aspect ratio, control
     // authority, battery capacity per gram, and reinforcement. Never reward spend.
     const handling=20-1.09*Math.max(0,loading-26)-1.12*Math.max(0,wcl-6.4)-4.4*(ar-5.3)**2;
     const score=handling+support+kit.utility+Math.min(8,kit.mah/mass*2.6)+Math.min(1250,span)*.012;
     const prev=records.get(total);
     if(prev&&prev.score>=score)continue;
     records.set(total,{score,span,chord,length,width,height,units,tape,rods,brace,gear,skin:material,spar,mass,sheets,kit,foam,structure,total});
    }
   }
  }
 }
 let top=-Infinity;
 recordsByCost=Array.from(records.values()).sort((a,b)=>a.total-b.total);
 return recordsByCost.filter(x=>{
   if(x.score<=top)return false; top=x.score; return true
 })
}
function prepare(o){
 const key=JSON.stringify([o.limit,o.payload,o.reserve,o.owned,o.prices,o.quantities,o.blocked,o.extras]);
 if(key!==cacheKey){frontier=search(o);cacheKey=key}
}
export function optimize(o){
 prepare(o);
 if(!frontier.length)return null;
 let i=0;
 while(i+1<frontier.length&&frontier[i+1].total<=o.budget)i++;
 return {...assemble(frontier[i],o),next:frontier[i+1]?.total??null}
}
export function suggestions(o,weights){
 prepare(o);
 if(!recordsByCost.length)return [];
 const affordable=recordsByCost.filter(x=>x.total<=o.budget);
 if(!affordable.length)return [{...assemble(recordsByCost[0],o),label:'Lowest cost',count:0}];
 return rank(affordable,o.budget,weights).map(({record,label,features})=>({
  ...assemble(record,o),label,features,count:affordable.length
 }))
}
function assemble(record,o){
 const {span,chord,length,width,height,units,tape,rods,brace,gear,skin,spar,mass,sheets,kit,foam,structure,total}=record;
 const {motor,prop,esc,pack,servo,count,radio}=kit;
 const plan={name:'Trainer '+span,span,chord,length,width,height,mass,
  electronics:{[motor]:1,[esc]:1,[prop]:prop==='prop86'?1:2,[pack]:1,[servo]:count,...(count===4?{splitter:1}:{}),wires:1},
  materials:{[skin]:units,[spar]:1,plySheet:brace?2:1,links:1,rods,tape,bond:1,[gear]:1},radio,aa:radio==='compactRadio'?8:4,
  motor,prop,esc,pack,servo,count,skin,spar,brace,sheets,foam,structure,base:kit.base,gear,payload:o.payload};
 const q=quote(plan,o);
 if(total!==q.total)throw Error('Quote mismatch');
 return q
}

