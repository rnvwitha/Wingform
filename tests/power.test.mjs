import test from 'node:test';
import assert from 'node:assert/strict';
import {config,sizePlan,snapshot,historyQuote} from '../src/budget.js';
import {planBudget} from '../src/planner.js';
import {motors,escSpec,batteries,servos,controlsNeeded,electrical,fitted} from '../src/power.js';
const plan=opts=>planBudget(config({budget:25000,...opts}),true);
const pick=opts=>plan(opts).choices[0];

test('automatic selections cover the six windings, keeping non-round exact spans',()=>{
 const seen=new Set();
 for(const [limit,budget,kv] of [[750,15000,1480],[843,10000,1400],[843,12000,1260],
   [1000,10000,1000],[1473,20000,980],[2000,25000,900]]){
  const q=pick({limit,budget,exact:true});
  assert.ok(q.total<=budget);
  assert.equal(q.plan.span,limit);
  assert.equal(motors[q.plan.motor].kv,kv);
  seen.add(q.plan.motor);
 }
 assert.equal(seen.size,Object.keys(motors).length);
});

test('free user maximum, optional exact request and no silent relaxation',()=>{
 assert.equal(config().limit,null);
 for(const limit of [1,590,755,846,904,1377,1680,2051,999999999]){
  assert.equal(config({limit}).limit,limit);
  for(const q of plan({limit}).choices)assert.ok(q.plan.span<=limit);
 }
 assert.ok(pick({limit:10000000}));
 for(const limit of [1,580,2100,4001,999999999])assert.equal(pick({limit,exact:true}),undefined);
 assert.equal(pick({limit:810,payload:450}),undefined);
});

test('powered builds meet current, rail, cell, connector, control and loading constraints',()=>{
 for(const motor of Object.keys(motors)){
  const opt=config({motor,budget:27000});
  const result=plan(opt);
  assert.ok(result.choices.length);
  for(const q of result.choices){
   const p=q.plan,b=batteries[p.pack],m=motors[p.motor],e=escSpec[p.esc],wing=sizePlan(q);
   const a=electrical(p);
   assert.equal(p.motor,motor);
   assert.ok(fitted(p,wing));
   assert.equal(p.prop,m.prop);
   assert.equal(m.cells,b.cells);
   assert.ok(a.escNeed<=Math.min(a.batteryA,a.loomA,e.a));
   assert.ok(a.becNeed<=e.bec);
   assert.ok(p.mass<=wing.maxMass&&wing.loading<=45);
   assert.ok(controlsNeeded(wing,p.mass,p.count)<=.6*servos[p.servo].torque);
   if(m.gf)assert.ok(.85*m.gf>=.65*p.mass);
   const back=historyQuote(snapshot(q,opt,result.priced));
   assert.equal(back.total,q.total);
   assert.equal(back.groups[2].lines.at(-1).id,p.charger);
   assert.ok(!fitted({...p,width:10},wing));
   assert.ok(!fitted({...p,electronics:{...p.electronics,[p.prop]:0}},wing));
   assert.ok(!fitted({...p,mass:Math.ceil(a.massCap)+1},wing));
  }
 }
});

test('reject mismatched battery, wire, prop, charge mode, BEC, Y-lead and receiver',()=>{
 const m=pick({motor:'mini'}).plan;
 for(const edit of [{pack:'pack2'},{pack:'bonka'},{loom:'wires'},{prop:'gws8'},{charger:'charge'},
   {count:4,esc:'smallDrive'},{radio:'unknown'},{count:2},{esc:'toString'}]){
  assert.equal(electrical({...m,...edit}),null);
 }
 const q=pick({motor:'lift'});
 assert.equal(q.plan.esc,'largeESC');
 assert.equal(electrical({...q.plan,esc:'medESC'}),null);
 assert.equal(q.plan.count,4);
 assert.equal(fitted({...q.plan,electronics:{...q.plan.electronics,splitter:0}},sizePlan(q)),false);
});

test('the published data filter follows every choice and motor preference',()=>{
 assert.equal(pick({benchOnly:true,motor:'slow'}),undefined);
 for(const budget of [8000,10000,12000,15000,20000]){
  const choices=plan({benchOnly:true,budget}).choices;
  assert.ok(choices.length);
  for(const q of choices)assert.ok(motors[q.plan.motor].gf&&motors[q.plan.motor].amps);
  if(choices[0].remaining>=0)assert.ok(motors[pick({budget}).plan.motor].gf);
 }
});

test('analyzer geometry and mass floor are respected and CG stays a target',()=>{
 const base={limit:1000,exact:true,shape:{chord:230,length:711,mass:780},payload:20};
 const q=pick(base),d=sizePlan(q);
 assert.deepEqual([d.span,d.chord,d.length,d.target,d.cg,d.thrust],[1000,230,711,57.5,null,null]);
 assert.ok(d.mass>=800);
 assert.equal(pick({...base,shape:{...base.shape,mass:2100}}),undefined);
 assert.equal(pick({...base,shape:{...base.shape,chord:40}}),undefined);
});
