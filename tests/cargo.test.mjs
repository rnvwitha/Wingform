import test from 'node:test';
import assert from 'node:assert/strict';
import {config,airframe,snapshot,historyQuote,sizePlan} from '../src/budget.js';
import {motors,fitted} from '../src/power.js';
import {types,recheck} from '../src/cargo.js';
import {planBudget} from '../src/planner.js';
const solve=(raw={})=>planBudget(config({goal:'cargo',...raw}),true);
const pick=opts=>solve(opts).choices[0];

test('open class exceeds the old ten-ball limit and has three distinct aircraft types',()=>{
 const options=solve({budget:24000,event:'open'}).choices;
 assert.equal(options.length,3);
 assert.equal(new Set(options.map(q=>q.plan.cargo.type)).size,3);
 assert.ok(options[0].plan.payload>450);
 for(const {plan:p} of options){
  const c=p.cargo;
  assert.ok(p.name.startsWith(types[c.type].name));
  assert.equal(p.payload,45*c.balls);
  assert.equal(p.mass,c.empty+p.payload);
  assert.ok(c.balls<=c.cols*c.rows*c.layers);
  assert.ok(c.cols*45+18<=p.width&&c.layers*45+18<=p.height);
  assert.ok(c.center-c.rows*22.5>0&&c.center+c.rows*22.5<p.length);
  assert.ok(p.mass<=c.max);
  assert.ok(p.mass+45>c.max||c.balls===c.spaces);
  assert.ok(c.reason.length>0);
 }
});

test('more money cannot decrease the maximum number of balls',()=>{
 for(const event of ['techfest','open']){
  let prev=0;
  for(let budget=7000;budget<=30000;budget+=137){
   const {choices}=solve({budget,event});
   const first=choices[0];
   if(first.total>budget){
    assert.equal(prev,0);
    assert.equal(choices.length,1);
    continue;
   }
   assert.ok(first.plan.cargo.balls>=prev);
   prev=first.plan.cargo.balls;
   for(const q of choices){
    assert.ok(q.total<=budget);
    assert.ok(q.plan.cargo.balls<=prev);
    assert.ok(fitted(q.plan,sizePlan(q)));
    assert.equal(q.remaining+q.total,budget);
    assert.ok(q.plan.materials.tray===1);
   }
  }
 }
});

test('preset screens span, empty mass, prop and thrust separately from loaded mass',()=>{
 for(const budget of [8000,10000,12000,16500,25000]){
  for(const {plan:p} of solve({budget,limit:5000}).choices){
   const c=p.cargo,m=motors[p.motor];
   assert.ok(p.span<=1200&&c.empty<=1000&&m.dia<=13);
   assert.ok(!m.gf||m.gf<=c.empty);
   assert.ok(c.required<=c.empty);
  }
 }
 assert.equal(pick({limit:1250,exact:true}),undefined);
 assert.equal(pick({motor:'lift'}),undefined);
 assert.equal(pick({limit:1197,exact:true,budget:20000}).plan.span,1197);
 assert.equal(pick({limit:1357,exact:true,budget:25000,event:'open'}).plan.span,1357);
 // A hypothetical higher-capacity installation isolates the empty-weight rule.
 const sample={event:'techfest',hardwareMax:1400,spaces:10};
 assert.equal(recheck(sample,950,900).balls,9);
 assert.equal(recheck(sample,1001,900).balls,0);
});

test('budget floor, next price step, owned hardware and published tests',()=>{
 const q=pick({budget:8000});
 assert.ok(q.remaining<0);
 assert.ok(pick({budget:8000,owned:{radioSet:true}}).remaining>=0);
 const current=pick({event:'open',budget:12000});
 const step=current.nextStep;
 assert.ok(step.total>12000);
 assert.ok(pick({event:'open',budget:step.total-1}).plan.cargo.balls<step.balls);
 assert.equal(pick({event:'open',budget:step.total}).plan.cargo.balls,step.balls);
 for(const alt of solve({benchOnly:true,budget:20000}).choices)assert.ok(motors[alt.plan.motor].gf);
});

test('measured thrust cannot be made compliant by adding balls',()=>{
 const c=pick().plan.cargo;
 assert.equal(recheck(c,563,570).balls,0);
 assert.equal(recheck(c,563,500).balls,4);
 assert.equal(recheck(c,563,420).balls,1);
 assert.equal(recheck(c,0,0),null);
 assert.equal(recheck(c,1001,800).balls,0);
});

test('custom weight is never clipped and stored reports preserve capacity and prices',()=>{
 assert.equal(config({payload:730}).payload,730);
 assert.equal(pick({payload:10000}),undefined);
 const opt=config({goal:'cargo',event:'open',budget:24000,payload:120,prices:{tray:280},extras:199});
 const {choices,priced}=planBudget(opt,true);
 const q=choices[0],saved=historyQuote(JSON.parse(JSON.stringify(snapshot(q,opt,priced))));
 assert.equal(q.plan.cargo.extra,120);
 assert.deepEqual(saved.plan.cargo,q.plan.cargo);
 assert.equal(q.total,saved.total);
 assert.equal(q.plan.name,saved.plan.name);
 assert.equal(airframe(q).mass,q.plan.cargo.empty+45*q.plan.cargo.balls);
 assert.equal(airframe(q).cg,null);
 assert.equal(airframe(q).thrust,null);
});
