// A profile is a specific motor winding + prop + cell count, never a KV lookup.
// Test points from the original brand's public data. Never combine rows across models.
// "screenA" for a supplier-only pairing is a design allowance, NOT measured draw.
export const motors={
 mini:{kv:1480,g:19.6,prop:'gws40',dia:8,pitch:4,cells:3,esc:10,amps:7.1,gf:420,v:11.1,limit:11,seconds:15,url:'https://en.rcsunnysky.com/x-fixedwingseries/1098.html'},
 light:{kv:1260,g:46,prop:'gws8',dia:8,pitch:4.3,cells:3,esc:18,amps:9.6,gf:600,v:11.1,limit:15,seconds:30,trainer:500,url:'https://en.rcsunnysky.com/x-fixedwingseries/1100.html'},
 fast:{kv:1400,g:65,prop:'prop86',dia:8,pitch:6,cells:3,esc:30,screenA:12,url:'https://www.flyrobo.in/a2212_1400kv_brushless_motor_for_rc_airplane'},
 slow:{kv:1000,g:65,prop:'prop9',dia:9,pitch:5,cells:3,esc:30,screenA:10,limit:12,seconds:60,url:'https://www.flyrobo.in/a2212_1000kv_brushless_motor_for_rc_airplane'},
 cruise:{kv:980,g:57,prop:'apc9',dia:9,pitch:4.5,cells:3,esc:30,amps:12.2,gf:785,rpm:9308,rpmLimit:105000/9,v:11.1,limit:13,url:'https://en.rcsunnysky.com/x-fixedwingseries/38.html'},
 lift:{kv:900,g:108,prop:'apc12',dia:12,pitch:6,cells:3,esc:40,amps:30.5,gf:1940,rpmLimit:150000/12,v:12.5,limit:40,seconds:30,url:'https://en.rcsunnysky.com/x-fixedwingseries/1103.html'}
};
export const batteries={
 tiny:{g:45,mah:450,c:30,cells:3,plug:'XT30',size:[58,30,23],charge:.4},
 compact:{g:80,mah:850,c:30,cells:3,plug:'XT30',size:[65,32,26],charge:.8},
 pack15:{g:125,mah:1500,c:130,cells:3,plug:'XT60',size:[78,21.5,39],charge:.8},
 bonka:{g:179,mah:2200,c:35,cells:3,plug:'XT60',size:[110,36,32],charge:.8},
 // Old designs can be inspected but these packs have unconfirmed balance plugs.
 pack1:{g:196,mah:1000,c:35,cells:3,plug:'XT60UH'},
 pack2:{g:268,mah:2200,c:40,cells:3,plug:'XT60UH'}
};
export const escSpec={
 smallDrive:{g:25,a:30,min:2,max:3,bec:3,volts:5},
 medESC:{g:33,a:30,min:3,max:4,bec:5,volts:5},
 largeESC:{g:36,a:40,min:3,max:4,bec:5,volts:5}
};
export const servos={
 servo:{g:9,peak:.8,torque:1.8},
 metal:{g:13.4,peak:1,torque:1.8}
};
const receivers={basic:{channels:4,min:4,max:6.5},radio:{channels:6,min:4,max:8.4}};
export const wiresFor=pack=>batteries[pack].plug==='XT30'?'loom30':'wires';
export const chargerFor=pack=>pack==='tiny'?'adjustable':'charge';
export const propCount=motor=>motor==='fast'?1:2;
export const driveOptions={
 mini:['tiny'],light:['compact'],fast:['compact','pack15'],slow:['compact','pack15','bonka'],
 cruise:['compact','pack15','bonka'],lift:['pack15','bonka']
};
// Electrical limits are checked before price or AI ranking. Current margin is
// applied to the input side of the ESC and separately to the radio power rail.
export function electrical(p){
 const m=motors[p.motor],b=batteries[p.pack],e=escSpec[p.esc],s=servos[p.servo],r=receivers[p.radio];
 if(!m?.kv||!b?.charge||!e?.a||!s?.peak||!r?.channels||!driveOptions[p.motor].includes(p.pack))return null;
 if(p.prop!==m.prop||b.cells!==m.cells||b.cells<e.min||b.cells>e.max||e.a<m.esc)return null;
 if(![3,4].includes(p.count)||r.channels<4||e.volts<r.min||e.volts>r.max||e.volts!==5)return null;
 if(p.loom!==wiresFor(p.pack)||p.charger!==chargerFor(p.pack)||b.charge>b.mah/1000)return null;
 const amps=m.amps??m.screenA, escNeed=amps*1.25;
 const batteryA=b.mah*b.c/1000,loomA=b.plug==='XT30'?20:40;
 const becNeed=(p.count*s.peak+.15)*1.15;
 if(escNeed>e.a||escNeed>batteryA||escNeed>loomA||becNeed>e.bec||amps>m.limit||m.rpm>m.rpmLimit)return null;
 // Limit peak-load operation. 80% capacity / reference current is a sizing
 // check, not an endurance prediction or a motor run-time recommendation.
 const energyIndex=b.mah*.048/amps;
 if(energyIndex<2.4)return null;
 const watts=amps*(m.v||11.1);
 const massCap=Math.min(m.trainer||Infinity,m.gf?m.gf*.85/.65:Infinity,watts*1000/(m.gf?140:175));
 return {amps,escNeed,batteryA,loomA,becNeed,energyIndex,watts,massCap};
}
// Approximate hinge moment at 2x stall, a 0.5 normal-force coefficient,
// half control chord as lever, 1:1 linkage and 2x reserve. Requires load tests.
export function controlsNeeded(wing,mass,count){
 const {span,chord,hs,hc,finH,finC,cl,area}=wing;
 const qPa=4*(mass/1000)*9.80665/(cl*area/1e6);
 const moment=(w,c)=>qPa*.5*(w*c/1e6)*(c/2000)*2/.0980665;
 return Math.max(moment(span*(count===3?.70:.35),chord*.22),moment(hs,hc*.28),moment(finH,finC*.3));
}
export function fitted(p,wing){
 const power=electrical(p);
 if(!power||!Number.isFinite(p.mass)||p.mass<=0||p.mass>power.massCap)return false;
 if(p.electronics){
  const bom=p.electronics;
  if([p.motor,p.esc,p.loom,p.pack].some(id=>bom[id]!==1)||bom[p.prop]!==propCount(p.motor)||
     bom[p.servo]!==p.count||(bom.splitter||0)!==(p.count===4?1:0))return false;
 }
 const b=batteries[p.pack];
 if(b.size[1]+16>p.width||b.size[2]+16>p.height||b.size[0]+20>p.length*.34)return false;
 if(controlsNeeded(wing,p.mass,p.count)>servos[p.servo].torque*.6)return false;
 return true;
}
