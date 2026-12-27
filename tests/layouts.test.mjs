import test from 'node:test';
import assert from 'node:assert/strict';
import {planBudget} from '../src/planner.js';
import {config} from '../src/budget.js';
import {layouts,checkLayout,revised,geometry} from '../src/layouts.js';
import {motors} from '../src/power.js';
const search=(opts={})=>planBudget(config({goal:'cargo',explore:true,budget:19999,...opts}),true).choices;

test('five distinct single-motor plans include three nonstandard wing configurations',()=>{
 const results=search();
 assert.equal(results.length,5);
 assert.equal(new Set(results.map(q=>q.plan.cargo.type)).size,5);
 let last=Infinity;
 for(const q of results){
  const p=q.plan,c=p.cargo,f=c.flight,g=c.geometry;
  assert.ok(checkLayout(p));
  assert.equal(Object.keys(motors).reduce((sum,k)=>sum+(p.electronics[k]||0),0),1);
  assert.equal(c.balls*45,p.payload);
  assert.equal(p.mass,c.empty+p.payload);
  assert.ok(c.balls<=last&&p.mass<=c.max&&c.balls<=c.spaces);
  assert.ok(c.balls===c.spaces||p.mass+45>c.max);
  assert.ok(p.span<=1200&&c.empty<=1000&&c.required<=c.empty);
  assert.ok(f.watts<=f.available&&f.speed<=.8*f.pitchSpeed);
  assert.ok(g.center-c.rows*22.5>0&&g.center+c.rows*22.5<g.length);
  assert.ok(q.total<=19999);
  assert.equal(q.total,q.groups.flatMap(x=>x.lines).reduce((s,l)=>s+l.amount,0)+q.buffer+q.extras);
  assert.equal(p.materials.tube,layouts[g.id].spars);
  if(g.id==='swept')assert.ok(g.tip<g.root&&g.tail===0&&p.count===3&&!p.electronics.splitter&&p.radio==='radio');
  if(g.id==='tandem')assert.ok(g.aft>g.front+g.root);
  if(g.id==='bi')assert.equal(g.area,g.span*g.root*2);
  last=c.balls;
 }
});
test('computed lift at stall balances weight and useful power covers drag and climb',()=>{
 for(const {plan:p} of search()){
  const c=p.cargo,g=c.geometry,f=c.flight;
  const W=p.mass*.00980665;
  const lift=.5*1.225*f.stall**2*(g.area/1e6)*layouts[g.id].cl;
  assert.ok(Math.abs(lift-W)<1e-8);
  assert.ok(Math.abs(f.watts-(f.speed*f.drag+.6*W))<1e-8);
 }
});
test('changing comparison count does not tune results or cap capacity',()=>{
 assert.deepEqual(search({benchmark:1}),search({benchmark:999}));
 assert.ok(search({event:'open',budget:30000})[0].plan.cargo.balls>36);
 const {plan:p,total}=search()[0];
 assert.equal(total,15443);
 assert.equal(p.cargo.balls,36);
 assert.ok(p.cargo.flight.available-p.cargo.flight.watts<.1);
 assert.equal(revised(p,Math.ceil(p.cargo.empty*1.05),motors[p.motor].gf,.85).balls,29);
});
test('measurements, gross limit and rules tighten a selected plan',()=>{
 const p=search()[0].plan;
 assert.equal(revised(p,812,830).balls,0);
 assert.equal(revised(p,812,785,1,1250).balls,9);
 assert.equal(revised(p,1001,785).balls,0);
 assert.equal(revised(p,0,785),null);
 assert.equal(search({limit:1201,exact:true}).length,0);
 assert.equal(search({motor:'lift'}).length,0);
 assert.ok(search({limit:1171,exact:true}).every(q=>q.plan.span===1171));
 assert.ok(search({benchOnly:true}).every(q=>motors[q.plan.motor].gf));
 assert.equal(geometry('tandem',1200,490,710),null);
});
test('budget shortfall and changing reserve never inflate affordable capacity',()=>{
 let highest=0;
 for(let budget=8000;budget<25000;budget+=131){
  const choices=search({budget});
  if(choices[0].remaining<0){assert.equal(highest,0);continue}
  assert.ok(choices.every(q=>q.total<=budget));
  assert.ok(choices[0].plan.cargo.balls>=highest);
  highest=choices[0].plan.cargo.balls;
 }
 assert.ok(search({budget:12000,reserve:20})[0].remaining<0);
});
