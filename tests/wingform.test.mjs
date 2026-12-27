import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, calculate, fromParts } from '../src/flight.js';
import { config, inputMoney, optimize, sizePlan, historyQuote, snapshot } from '../src/budget.js';
import { parsePrice, resolved, sources } from '../src/retail.js';

test('rectangular wing reference values and unknown inputs', () => {
  const model = calculate(initial);
  assert.equal(model.wingArea, 23);
  assert.equal(model.target, 57.5);
  assert.equal(model.loading, 780 / 23);
  assert.equal(model.ar, 1000 / 230);
  assert.equal(model.cg, null);
  assert.equal(model.thrustRatio, null);
  assert.ok(Math.abs(model.stall - 6.727) < 0.01);
});

test('component moments place CG relative to the leading edge', () => {
  const parts = [{mass: 100, x: 200}, {mass: 300, x: 300}];
  assert.deepEqual(fromParts(parts, 220), {mass: 400, cg: 55});
});

test('Indian number formatting and invalid inputs', () => {
  assert.equal(inputMoney('₹1,20,000'), 120000);
  for (const raw of ['', '9,2', '-100', '₹', 0]) assert.equal(inputMoney(raw), null);
});

test('offline plans account for stock on hand, extras, reserves and span limits', () => {
  const shapes = new Set();
  for (let budget = 4000; budget <= 22000; budget += 100) {
    const raw = config({budget, extras: 265, limit: 1200, quantities: {servo: 2}});
    const options = resolved(raw, true);
    const quote = optimize(options);
    assert.ok(quote);
    const model = sizePlan(quote);
    assert.ok(model.span <= 1200);
    shapes.add([model.span, model.chord].join('x'));
    assert.equal(model.cg, null);
    const lines = quote.groups.flatMap(group => group.lines);
    const cost = lines.reduce((sum, line) => sum + line.price * (line.qty - line.have), 0);
    assert.equal(quote.total, cost + Math.ceil(cost * raw.reserve / 100) + 265);
    assert.equal(quote.remaining, budget - quote.total);
    assert.equal(historyQuote(snapshot(quote, raw, options)).total, quote.total);
  }
  assert.ok(shapes.size > 3);
});

test('retailer offers require matching item, currency and stock', () => {
  function offer(sku = sources.slow.sku, currency = 'INR', status = 'InStock') {
    const row = {'@type':'Product', sku, offers:{'@type':'Offer',price:'470.15',
      priceCurrency:currency, availability:'https://schema.org/' + status}};
    return parsePrice('<script type="application/ld+json">' + JSON.stringify(row) + '</script>', 'slow');
  }
  assert.deepEqual(offer(), {status:'ok',price:471});
  assert.equal(offer('different-sku'), null);
  assert.equal(offer(undefined, 'USD'), null);
  assert.equal(offer(undefined, 'INR', 'OutOfStock').status, 'out');
  assert.equal(parsePrice('<html>unavailable</html>', 'slow'), null);
});

import { suggestions } from '../src/budget.js';
import { learnChoice, preferences, resetPreferences } from '../src/ranker.js';

test('AI, nearest price and savings all honour the total budget and constraints', () => {
  const settings = [
    {},{reserve:15,extras:410,owned:{radioSet:true},quantities:{servo:2},limit:1190,payload:40},
    {reserve:0,extras:80,limit:1010,prices:{board:145,slow:500}}
  ];
  for (const raw of settings) {
    const basis=resolved(config({...raw,budget:1}),true);
    const floor=optimize(basis)?.total;
    assert.ok(floor);
    for (let budget=3000;budget<=26000;budget+=90) {
      const priced={...basis,budget};
      const options=suggestions(priced);
      assert.ok(options.length);
      if(budget<floor){
        assert.equal(options.length,1);
        assert.equal(options[0].label,'Lowest cost');
        assert.equal(options[0].total,floor);
        continue;
      }
      assert.equal(options[0].label,'AI match');
      assert.equal(new Set(options.map(q=>q.total)).size,options.length);
      for(const q of options){
        assert.ok(q.plan.span<=(priced.limit??Infinity));
        assert.ok(q.total<=budget);
        assert.equal(q.total+q.remaining,budget);
        assert.equal(q.total,q.subtotal+Math.ceil(q.subtotal*priced.reserve/100)+priced.extras);
        assert.equal(historyQuote(snapshot(q,priced,priced)).total,q.total);
        if(q.label==='Spend less')assert.ok(q.total<options[0].total);
        if(q.label==='Closest cost')assert.ok(q.total>options[0].total);
      }
    }
  }
});

test('exact cost remains available and unavailable items are excluded', () => {
  const priced=resolved(config({budget:13000}),true);
  const exactBudget=suggestions(priced)[0].total;
  const full=suggestions({...priced,budget:exactBudget});
  assert.ok(full.some(q=>q.total===exactBudget));
  const excluded={...priced,blocked:{board:true,metal:true}};
  for(const q of suggestions(excluded)){
    assert.ok(!q.plan.materials.board && !q.plan.electronics.metal);
  }
  assert.deepEqual(suggestions({...priced,blocked:{slow:true,fast:true,light:true,mini:true,cruise:true,lift:true}}),[]);
  assert.deepEqual(suggestions({...priced,limit:900,payload:450}),[]);
  assert.equal(resolved(config({}),false).blocked.board,true);
  assert.equal(resolved(config({prices:{board:188}}),false).rates.board,'manual');
});

test('pairwise learning changes the preference model locally and can be reset', () => {
  const data=new Map();
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  try{
    const initial=preferences(),opts=resolved(config({budget:14000}),true),picks=suggestions(opts);
    const cheaper=picks.find(q=>q.label==='Spend less');
    assert.ok(cheaper);
    assert.ok(learnChoice(cheaper.features,picks.map(q=>q.features)));
    assert.notDeepEqual(preferences(),initial);
    assert.equal(data.size,1);
    assert.ok(resetPreferences());
    assert.deepEqual(preferences(),initial);
  }finally{delete globalThis.localStorage}
});
