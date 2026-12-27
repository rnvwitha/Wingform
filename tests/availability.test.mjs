import test from 'node:test';
import assert from 'node:assert/strict';
import {config,snapshot,historyQuote} from '../src/budget.js';
import {feed,sources,resolved,maxAge} from '../src/retail.js';
import {planBudget,estimatesUsed,ownershipExamples} from '../src/planner.js';

function populate(){
 feed.failed.clear(); feed.busy=false;
 const prices=resolved(config(),true).prices;
 feed.items=Object.fromEntries(Object.keys(sources).map(k=>[k,{status:'ok',price:prices[k]||490,at:Date.now()}]));
}

test('failed network and pending requests still show a complete estimate',()=>{
 for(const busy of [true,false]){
  feed.items={};feed.busy=busy;
  for(const budget of [8000,10000,12000]){
   const opt=config({budget});
   const {choices,priced,mode}=planBudget(opt);
   const q=choices[0];
   assert.equal(mode,busy?'preview':'mixed');
   assert.equal(q.groups.length,3);
   assert.ok(q.plan.motor&&q.plan.spar&&q.plan.span);
   assert.equal(estimatesUsed(q,priced.rates).checked.length,0);
   assert.equal(historyQuote(snapshot(q,opt,priced)).total,q.total);
   assert.equal(q.total+q.remaining,budget);
   if(budget===8000){
    assert.ok(q.total>budget);
    const radio=q.groups[2].lines[0].amount,net=q.subtotal-radio;
    assert.equal(ownershipExamples(q,priced)[0].total,net+Math.ceil(net*opt.reserve/100));
    assert.equal(opt.owned.radioSet,undefined);
   }else assert.ok(q.remaining>=0);
  }
 }
});

test('one failed price cannot remove every design or invalidate other quotes',()=>{
 for(const id of ['aa','charge','plySheet']){
  populate(); feed.failed.add(id);
  feed.items[id].price=98000;
  const {choices,priced}=planBudget(config({budget:12000}));
  const used=estimatesUsed(choices[0],priced.rates);
  assert.ok(used.checked.length>0);
  assert.ok(used.estimated.some(x=>x.id===id));
  assert.notEqual(priced.prices[id],98000);
  assert.ok(choices[0].total<=12000);
 }
});

test('expiry, manual quotes and genuine stock outages have different labels',()=>{
 populate();
 feed.items.charge.at=Date.now()-maxAge-1;
 assert.equal(planBudget(config()).priced.rates.charge,'unverified');
 feed.items.charge={status:'out',at:Date.now()};
 const swap=planBudget(config());
 assert.equal(swap.choices[0].plan.charger,'adjustable');
 assert.ok(!estimatesUsed(swap.choices[0],swap.priced.rates).absent.length);
 const outage=planBudget(config({motor:'fast'}));
 assert.equal(outage.mode,'alternate');
 assert.ok(estimatesUsed(outage.choices[0],outage.priced.rates).absent.some(x=>x.id==='charge'));
 const manual=planBudget(config({prices:{charge:415}}));
 assert.equal(manual.priced.rates.charge,'manual');
 assert.equal(manual.priced.prices.charge,415);
 const own=planBudget(config({owned:{charge:true}}));
 assert.ok(!estimatesUsed(own.choices[0],own.priced.rates).absent.length);
});

test('price recovery prefers a checked build and does not relax physical constraints',()=>{
 populate();
 const opt=config({budget:25000});
 feed.failed.add('aa');
 assert.equal(planBudget(opt).mode,'mixed');
 feed.failed.clear();
 assert.equal(planBudget(opt).mode,'checked');
 assert.equal(planBudget(config({limit:900,payload:450})).choices.length,0);
});
