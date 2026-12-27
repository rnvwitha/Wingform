import {motors} from './power.js';
import {resolved,feed,fresh,sources} from './retail.js';
import {suggestions,quote} from './budget.js';

// Price individual lines independently. A network failure is not a stock status.
// A confirmed unavailable listing is excluded unless the only possible result
// is a planning-only specification requiring a different supplier.
export function mixedPrices(opt,alternate=false){
 const built=resolved(opt,true);
 if(!opt.prices.board)built.rates.board='local';
 for(const id of Object.keys(sources)){
  if(opt.prices[id])continue;
  const item=feed.items[id];
  if(fresh(id)&&item.status==='ok'){
   built.prices[id]=item.price;
   built.rates[id]=item.at;
  }else if(item?.status==='out'){
   built.rates[id]='alternate';
   if(!alternate)built.blocked[id]=true;
  }else built.rates[id]='unverified';
 }
 return built;
}
function result(priced,mode){
 return {priced,choices:suggestions(priced),mode};
}
export function planBudget(opt,offline=false){
 if(offline||feed.busy)return result(resolved(opt,true),offline?'offline':'preview');
 // Compare all available lines, including local sheets, before maximizing payload.
 if(opt.goal==='cargo'){
  const blend=result(mixedPrices(opt),'mixed');
  return blend.choices.length?blend:result(mixedPrices(opt,true),'alternate');
 }
 // Prefer a complete affordable quote with verified catalogue items.
 const strict=result(resolved(opt),'checked');
 const first=strict.choices[0];
 if(first?.remaining>=0&&(opt.motor||motors[first.plan.motor].gf))return strict;
 const blend=result(mixedPrices(opt),'mixed');
 if(first?.remaining>=0){
  const other=blend.choices[0];
  return other?.remaining>=0&&motors[other.plan.motor].gf?blend:strict;
 }
 if(blend.choices.length){
  if(strict.choices.length&&strict.choices[0].total<=blend.choices[0].total&&blend.choices[0].remaining<0)return strict;
  return blend;
 }
 if(strict.choices.length)return strict;
 return result(mixedPrices(opt,true),'alternate');
}
export function estimatesUsed(q,rates){
 const lines=q.groups.flatMap(group=>group.lines).filter(line=>line.amount>0);
 return {
  absent:lines.filter(line=>rates[line.id]==='alternate'),
  estimated:lines.filter(line=>rates[line.id]==='unverified'),
  local:lines.some(line=>rates[line.id]==='local'),
  checked:lines.filter(line=>Number.isFinite(rates[line.id]))
 };
}
export function ownershipExamples(q,priced){
 if(q.remaining>=0)return [];
 const equipment=q.groups[2].lines.filter(x=>x.amount>0&&['radioSet','charge'].includes(x.ownedKey));
 return equipment.map(row=>{
  const owned={...priced.owned,[row.ownedKey]:true};
  const other=quote(q.plan,{...priced,owned});
  return {name:row.ownedKey==='radioSet'?'Radio + receiver':'Charger',total:other.total,saving:q.total-other.total};
 });
}
