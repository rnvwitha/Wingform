// All model calculations use millimetres, grams and SI internally.
// Numerical screening thresholds are trainer-design heuristics, not flight limits.
export const initial={
 name:'High-wing trainer',span:1000,chord:230,length:711,mass:780,
 sampleMass:true,le:null,hs:null,hc:null,finH:null,finC:null,
 cg:null,thrust:null,cl:1.2,rho:1.225,parts:null
};
export const fields={
 span:['Wingspan','Straight distance between the two wingtips.',200,4000,10,400,2400,'dim'],
 chord:['Wing chord','Wing breadth from the front edge to the back, including the aileron. For a straight rectangular wing this is the same across the span.',40,1200,5,80,500,'dim'],
 length:['Fuselage length','Body length from the nose to the end of the tail, excluding the propeller.',150,3500,5,300,1900,'dim'],
 mass:['All-up weight','Total flight weight with the battery, radio gear and any payload. The example starts at 780 g. Weigh your finished model for a useful estimate.',10,25000,10,100,2500,'mass'],
 le:['Wing position','From the nose to the front edge of the wing. Auto uses 25% of fuselage length.',0,3500,1,0,1200,'dim'],
 cg:['Measured CG','Balance point measured back from the front edge of the wing. For a point ahead of it, enter a negative value.',-3500,3500,1,-50,500,'dim'],
 thrust:['Static thrust','Use tested static thrust for the exact motor, propeller and battery combination. Motor KV alone cannot determine thrust.',0,60000,10,0,3500,'force'],
 hs:['Tail span','Full width of the horizontal stabilizer, including both halves.',20,3500,1,50,1200,'dim'],
 hc:['Tail chord','Front-to-back width of the horizontal stabilizer including the elevator.',10,1000,1,30,500,'dim'],
 finH:['Fin height','Height of the vertical tail above the stabilizer.',10,1200,1,30,500,'dim'],
 finC:['Fin root chord','Length of the base of the vertical tail, including the rudder. Its tip is assumed to be half as long.',10,1200,1,30,500,'dim'],
 cl:['Maximum lift (CL max)','Assumed maximum lift coefficient of the entire wing. Use tested values if available.',.4,2.4,.05,.4,2.4,'ratio'],
 rho:['Air density','1.225 kg/m³ represents standard sea-level air. Hot weather and altitude typically lower density.',.5,1.5,.005,.5,1.5,'density']
}
export function fromParts(parts,le){
 const mass=parts.reduce((a,p)=>a+p.mass,0);
 const moment=parts.reduce((a,p)=>a+p.mass*p.x,0);
 return {mass,cg:mass>0?moment/mass-le:null}
}
export function calculate(s){
 const {span:B,length:L,chord:C}=s,area=B*C,ar=B/C;
 const le=s.le??Math.round(.25*L),sh=area*.2,sv=area*.085;
 const defaults={le:Math.round(.25*L),hs:Math.round(Math.sqrt(3*sh)),hc:Math.round(Math.sqrt(sh/3)),finH:Math.round(Math.sqrt(sv)),finC:Math.round(Math.sqrt(sv)/.75)};
 const hs=s.hs??defaults.hs,hc=s.hc??defaults.hc,finH=s.finH??defaults.finH,finC=s.finC??defaults.finC;
 const {mass,cg}=s.parts?fromParts(s.parts,le):s;
 const wingArea=area/10000, loading=mass/wingArea, wcl=(mass/28.349523125)/((area/92903.04)**1.5);
 const stall=Math.sqrt(2*(mass*.001)*9.80665/(s.rho*(area/1e6)*s.cl));
 const thrustRatio=s.thrust===null?null:s.thrust/mass;
 const arm=L-.75*hc-le-.25*C,tailArea=hs*hc,vArea=.75*finH*finC;
 const vh=arm*tailArea/(area*C),vv=(L-.75*finC-le-.25*C)*vArea/(area*B);
 const target=.25*C,maxCG=.30*C;
 return {...s,cg,mass,le,hs,hc,finH,finC,defaults,area,wingArea,ar,loading,wcl,stall,thrustRatio,arm,tailArea,vArea,vh,vv,target,maxCG,
 maxMass:10*28.349523125*(area/92903.04)**1.5,goalArea:92903.04*(mass/(10*28.349523125))**(2/3)}
}
export function assess(d,units){
 const {dim,weight,force,number}=units;
 const issues=[];
 const add=(severity,key,title,detail)=>issues.push({severity,key,title,detail});
 const {ar,length:L,span:B,chord:C,le,cg,mass,target,maxCG}=d;
 const gap=L-Math.max(d.hc,d.finC)-le-C;
 const newSpan=Math.ceil(Math.sqrt(d.goalArea*5)/5)*5;
 const wingOption=newSpan<=4000?' At this weight, try a wing with '+dim(newSpan)+' span and '+dim(newSpan/5)+' chord, then resize the body and tail to match.':' This weight needs a larger wing than the suggested layout supports.';
 if(Math.max(d.hc,d.finC)>=L)add(3,'tail','Tail exceeds the body length','The tail surfaces need more space than this fuselage allows. Check the units, then use Suggest sizes to match the wing, body and tail.');
 else if(le+C>=L||gap<=0)add(3,'airframe','Wing and tail overlap','The wing ends '+dim(le+C)+' from the nose. Leave space before the tail starts at '+dim(L-Math.max(d.hc,d.finC))+'. Lengthen the body, reduce chord or move the wing forward.');
 else if(L/B<.6||L/B>.9||le<.1*L||le>.42*L)add(2,'airframe','Review the fuselage proportions','For this type of trainer, try a body about '+dim(B*.7)+' long with the front of the wing about a quarter of the way back. Recheck the tail clearance and balance.');
 else add(0,'airframe','Fuselage proportions look reasonable','The body is '+number(100*L/B,1)+'% of the wingspan, with '+dim(gap)+' between the wing and tail.');
 if(ar<3.9||ar>9)add(ar<2.8||ar>14?3:2,'airframe',ar<3.9?'Wing is short and broad':'Wing is long and narrow','Aspect ratio is '+number(ar,2)+'. For a conventional trainer, try a chord near '+dim(B/5.5)+' at this span. '+(ar<3.9?'A wider span can reduce induced drag.':'Check spar stiffness and wing bending loads.'));
 else add(0,'airframe','Wing proportions look reasonable','An aspect ratio of '+number(ar,2)+' is within the 3.9–9 range used for this trainer check.');
 if(d.sampleMass)add(1,'airframe','Confirm the all-up weight','The example uses '+weight(mass)+'. Enter the weight of your complete plane with battery and payload to update loading and stall speed.');
 if(d.wcl>10)add(d.wcl>13?3:2,'airframe',d.sampleMass?'High loading at the sample weight':'High wing loading','For easier low-speed handling, aim for '+weight(Math.floor(d.maxMass))+' or less on this wing.'+(d.sampleMass?' Weigh your finished plane before changing the wing.':wingOption));
 else if(d.wcl<1.5)add(2,'airframe',d.sampleMass?'Sample weight is low for this wing':'Check the unusually low weight','Double-check weight and dimension units and include the battery, hardware and payload.');
 else add(0,'airframe',d.sampleMass?'Wing loading fits the example weight':'Wing loading suits a trainer','Cubic wing loading is '+number(d.wcl,2)+' oz/ft³. The suggested upper weight for this wing is '+weight(d.maxMass)+'.');
 if(cg==null)add(1,'balance','Check the center of gravity','Start by marking '+dim(target)+' back from the wing’s leading edge on both sides. Use the aircraft designer’s CG range when available. Enter the measured balance point or calculate it from parts.');
 else if(cg+le<0||cg+le>L||d.parts?.some(p=>p.x>L))add(3,'balance','Balance data is outside the fuselage','Check the distances and their reference point. Parts use the nose, while measured CG uses the wing’s leading edge.');
 else if(cg<target-.00001||cg>maxCG+.00001){
  const aft=cg>maxCG;
  const battery=d.parts?.find(p=>p.name.toLowerCase().includes('batter')&&p.mass>0);
  const shift=battery?Math.abs(cg-target)*mass/battery.mass:null;
  const travel=battery?(aft?battery.x:L-battery.x):0;
  add(aft||cg<.18*C?3:2,'balance',aft?'Tail-heavy for this layout':'Nose-heavy for this layout','CG is at '+number(cg/C*100,1)+'% of chord. Move the balance point '+dim(Math.abs(cg-target))+' '+(aft?'forward':'aft')+' toward the 25% mark. '+(battery&&shift<=travel?'Moving just the battery about '+dim(shift)+' '+(aft?'toward the nose':'toward the tail')+' would give that shift if it fits. ':'Reposition the battery or other components. ')+'Secure everything and measure again.')
 }else add(0,'balance','Balance falls in the starting range','CG is at '+number(cg/C*100,1)+'% of chord. Verify the model’s specified limits and physically check the balance with every payload change.');
 if(d.thrustRatio==null)add(1,'power','Confirm motor thrust','Look for static test data with your exact motor, propeller and battery. Use '+force(mass*.5)+' as a starting target for a powered trainer.');
 else if(d.thrustRatio<.5)add(d.thrustRatio<.3?3:2,'power','Low static thrust','The thrust-to-weight ratio is '+number(d.thrustRatio,2)+'. Look for at least '+force(mass*.5)+' of tested thrust or reduce the weight. Check motor, battery and ESC limits.');
 else add(0,'power','Static thrust meets the screening target','Thrust-to-weight ratio is '+number(d.thrustRatio,2)+'. Moving thrust, propeller pitch speed, drag and electrical limits still need checking.');
 if(d.vh<.3||d.vh>.85||d.tailArea/d.area<.14||d.tailArea/d.area>.30){
  add(d.vh<.2?3:2,'tail',d.vh<.3?'Horizontal tail has little leverage':'Review horizontal tail size','Horizontal tail volume is '+number(d.vh,2)+'. Try more space between the wing and tail if leverage is low. A starting tail size is '+dim(d.defaults.hs)+' × '+dim(d.defaults.hc)+'.')
 }else add(0,'tail','Horizontal tail proportions look reasonable','Tail area is '+number(d.tailArea/d.area*100,1)+'% of wing area. Tail volume is '+number(d.vh,2)+'.'+(d.hs===d.defaults.hs&&d.hc===d.defaults.hc?' Check the proposed dimensions against your build.':''));
 if(d.vv<.02||d.vv>.09||d.vArea/d.area<.05||d.vArea/d.area>.15)add(d.vv<.01?3:2,'tail','Review the vertical fin','Fin area is '+number(d.vArea/d.area*100,1)+'% of wing area. Try a height of '+dim(d.defaults.finH)+' and a root chord of '+dim(d.defaults.finC)+'. Recheck clearance and tail leverage.');
 else add(0,'tail','Fin proportions look reasonable','Fin area is '+number(d.vArea/d.area*100,1)+'% of wing area, assuming a tip chord half the length of the root.');
 const ranked=issues.sort((a,b)=>b.severity-a.severity);
 const status=ranked[0].severity;
 const missing=[d.sampleMass?'weight':null,cg===null?'CG':null,d.thrust===null?'thrust':null].filter(Boolean);
 const names=missing.length>1?missing.slice(0,-1).join(', ')+' and '+missing.at(-1):missing.join('');
 return {issues:ranked,status,headline:['Flight looks plausible','Promising design','Needs attention','Rework before flight'][status],
 summary:status>=2?ranked[0].title+'. See the report for suggested fixes.':status===1?'Basic proportions look good. Verify '+names+'.':'These estimates fit a trainer. Confirm the setup on the ground.'}
}

