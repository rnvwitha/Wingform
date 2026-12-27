// Pairwise logistic ranking, using differences between two feasible designs.
// Synthetic starting comparisons, not flight-test data. Each row describes
// the preferred design minus the other, with all features scaled to [0,1].
// Features: price fit, trainer score, lighter wing loading, control options,
// airframe support, and fraction of the budget left.
const examples = [
 [1,0,0,0,0,-.08], [.4,.1,0,0,0,-.03], [.55,-.1,0,.3,0,-.04],
 [.75,-.2,0,0,.15,-.06], [.4,-.08,0,0,0,-.03],
 [-.2,.8,.2,0,0,.02], [-.35,.8,0,.5,0,.03], [-.1,.5,0,0,.5,.01],
 [.05,.45,.15,.2,.1,0], [0,.7,0,0,0,.1], [0,.1,.7,0,0,.02],
 [0,.1,0,.8,0,.03], [0,.1,0,0,.8,.03], [0,0,0,0,0,.3],
 [.3,0,-.1,0,0,-.02], [.2,0,0,-.1,0,-.02], [.25,0,0,0,-.1,-.02]
];
const dot=(w,x)=>w.reduce((sum,v,i)=>sum+v*x[i],0);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
function update(w,x,rate,reg){
 const error=1/(1+Math.exp(dot(w,x)));
 return w.map((v,i)=>clamp(v+rate*(error*x[i]-reg*v),-5,5));
}
function train(){
 let w=Array(6).fill(0);
 for(let epoch=0;epoch<70;epoch++){
  for(const x of examples)w=update(w,x,.14,.009);
 }
 return w;
}
const baseline=train();
const key='wingform-ranker-1';
export function preferences(){
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.length===6&&saved.every(n=>Number.isFinite(n)&&Math.abs(n)<=5))return saved;
 }catch{}
 return baseline.slice();
}
export function learnChoice(choice,others){
 let w=preferences();
 const rivals=others.filter(x=>x!==choice);
 for(const x of rivals)w=update(w,choice.map((v,i)=>v-x[i]),1.8/rivals.length,0);
 try{localStorage.setItem(key,JSON.stringify(w));return true}catch{return false}
}
export function resetPreferences(){
 try{localStorage.removeItem(key);return true}catch{return false}
}
export function rank(records,budget,weights=preferences()){
 const count=records.length;
 if(!count)return [];
 const closest=records[count-1];
 const measured=records.filter(x=>x.kit.spec.gf);
 const eligible=measured.length?measured:records;
 const best=eligible.reduce((a,b)=>a.score>=b.score?a:b);
 // Never trade more than six trainer-score points for a closer price.
 const pool=eligible.filter(x=>x.score>=best.score-6);
 const features=x=>[
  clamp(1-(budget-x.total)/Math.max(1,budget*.08)),
  clamp(1-(best.score-x.score)/6),
  clamp((45-x.mass*10000/(x.span*x.chord))/20),
  (x.kit.count===4?.5:0)+(x.kit.servo==='metal'?.5:0),
  (x.spar==='tube'?.6:x.spar==='strongKit'?.3:0)+(x.skin==='epp'?.4:0),
  clamp((budget-x.total)/Math.max(1,budget))
 ];
 const score=x=>dot(weights,features(x));
 let pick=pool[0],value=score(pick);
 for(const x of pool){
  const v=score(x);
  if(v>value){pick=x;value=v}
 }
 const choices=[];
 function add(x,label){
  if(x&&!choices.some(c=>c.record===x))choices.push({record:x,label,features:features(x)});
 }
 add(pick,'AI match');
 add(closest,'Closest cost');
 // The lower-cost option prioritizes the trainer score at a real saving.
 const cheaper=records.filter(x=>x.total<=pick.total-Math.max(100,.045*pick.total));
 if(cheaper.length)add(cheaper.reduce((a,b)=>a.score>=b.score?a:b),'Spend less');
 else if(records[0].total<pick.total)add(records[0],'Spend less');
 return choices;
}
