import {layouts,revised} from './layouts.js';
import {types,ballGrams,pitch,recheck} from './cargo.js';
import {motors,batteries,escSpec,electrical,controlsNeeded,servos} from './power.js';
import {planBudget,estimatesUsed,ownershipExamples} from './planner.js';
import {learnChoice,resetPreferences} from './ranker.js';
import {sources as offers,feed,storeName,fresh,resolved,needsCheck,checkStores} from './retail.js';
import {stock,config,inputMoney,catalog,historyQuote,snapshot,airframe,sizePlan,references} from './budget.js';
let budgetDraft=null;
import {viewer} from './model.js';
import {calculate,initial,fields,assess,fromParts} from './flight.js';
import {icons} from './icons.js';
const $=id=>document.getElementById(id);
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="ico">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const escape=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state={...initial},d,assessment,imperial=false,group='airframe',toastTimer;
const number=(n,digits=1)=>n.toLocaleString('en-US',{maximumFractionDigits:digits});
const factor=type=>!imperial?1:({dim:25.4,mass:28.349523125,force:28.349523125,area:645.16,loading:28.349523125/9.290304,speed:1/2.23693629}[type]||1);
const unit=type=>(imperial?{dim:'in',mass:'oz',force:'ozf',area:'in²',loading:'oz/ft²',speed:'mph'}:{dim:'mm',mass:'g',force:'gf',area:'dm²',loading:'g/dm²',speed:'km/h'})[type]||({density:'kg/m³',ratio:''}[type]||'');
const nice=(v,type='dim',digits=imperial?2:1)=>number(v/factor(type),digits)+' '+unit(type);
const dim=v=>nice(v),weight=v=>nice(v,'mass'),force=v=>nice(v,'force');
const area=v=>number(imperial?v/645.16:v/1e4,2)+' '+unit('area');
const speed=v=>number(v*(imperial?2.23693629:3.6),1)+' '+unit('speed');
const load=v=>nice(v,'loading',1);
const inputValue=(n,type)=>n==null?'':Number((n/factor(type)).toFixed(type==='density'?3:imperial?3:2));
const view=viewer($('model'),dim);
const sections={
 airframe:['Airframe','Plane',['span','chord','length','mass']],
 balance:['Center of gravity','Crosshair',['le','cg']],
 power:['Power & flight','Zap',['thrust','cl','rho']],
 tail:['Tail surfaces','Layers',['hs','hc','finH','finC']]
};
function notify(text){
 clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,3300)
}
const info=(key,name)=>'<button type="button" class="help" data-info="'+key+'" aria-label="About '+name+'">'+icon('Info')+'</button>';
function field(key){
 const [name]=fields[key],type=fields[key][7],readonly=state.parts&&['mass','cg'].includes(key);
 const auto=state[key]==null&&d.defaults[key]!=null;
 const id='entry-'+key;
 const slider=key!=='thrust'&&key!=='cg';
 return '<div class="field" data-key="'+key+'"><div class="row"><div class="label"><label for="'+id+'">'+name+'</label>'+info(key,name)+(key==='mass'?'<span id="sample" class="sample">Sample</span>':'')+'</div><div class="value"><input id="'+id+'" aria-label="'+name+'" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="'+(auto?'Auto':'Add')+'" '+(readonly?'disabled':'')+'><span>'+unit(type)+'</span></div></div>'+
 (slider&&!readonly?'<input aria-label="Adjust '+name.toLowerCase()+'" type="range">':'')+
 '<div class="error-note" role="alert" hidden></div></div>'
}
function renderGroups(){
 const extra={
 airframe:state.parts?'<button class="plain textblue" data-parts>'+icon('Calculator')+'Weight from parts</button>':'',
 balance:'<p class="hint" id="balance-tip"></p>',
 power:'<p class="hint">Use thrust data for your exact setup. Adjust the air assumptions only if you have better values.</p>',
 tail:'<p class="hint">Suggested sizes follow the wing until edited. Include the movable surfaces.</p>'
 };
 const bottom={balance:'<div id="cg-graphic"></div><div class="small-row"><button class="secondary" data-parts>'+icon('Calculator')+(state.parts?'Edit parts':'Calculate from parts')+'</button>'+(state.parts?'<button id="manual" class="textblue">Use measured CG</button>':'')+'</div><button data-defaults="balance" class="textblue">Reset wing position</button>',
 power:'<div class="hint" id="power-tip"></div><button class="textblue" data-defaults="power">Reset air assumptions</button>',
 tail:'<button class="textblue" data-defaults="tail">'+icon('RotateCcw')+'Use suggested sizes</button>'};
 $('groups').innerHTML=Object.entries(sections).map(([key,[name,ico,keys]])=>'<section class="input-group"><button class="group-head" data-group="'+key+'" aria-expanded="'+(key===group)+'" aria-controls="panel-'+key+'">'+icon(ico)+name+icon('ChevronDown')+'</button><div class="controls" id="panel-'+key+'" '+(group===key?'':'hidden')+'>'+(extra[key]||'')+keys.map(field).join('')+(bottom[key]||'')+'</div></section>').join('');
 for(const row of $('groups').querySelectorAll('.field')){
  const k=row.dataset.key,[label,desc,min,max,step,lo,hi,type]=fields[k];
  const el=row.querySelector('input'),slider=row.querySelector('[type=range]'),box=el.parentElement,error=row.querySelector('.error-note');
  const emptyable=k==='cg'||k==='thrust'||k in d.defaults;
  function invalid(message){box.classList.toggle('error',!!message);el.setAttribute('aria-invalid',String(!!message));error.textContent=message||'';error.hidden=!message}
  const fmt=n=>inputValue(n,type);
  function change(){
   const typed=el.value.trim();let raw=/^-?\d{1,3}(,\d{3})+(\.\d*)?$/.test(typed)?typed.replace(/,/g,''):typed;
   const val=Number(raw)*factor(type);
   if(raw===''&&emptyable){state[k]=null}
   else if(!raw||!Number.isFinite(val)||val<min-.015||val>max+.015||!/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw)){
    invalid('Enter '+fmt(min)+' to '+fmt(max)+' '+unit(type));return false
   }else{state[k]=Math.max(min,Math.min(max,val));if(k==='mass')state.sampleMass=false}
   invalid();refresh(k);return true
  }
  el.onfocus=()=>el.select();
  el.oninput=change;
  el.onkeydown=e=>{
   if(e.key==='Enter'){if(k==='mass'&&state.sampleMass)change();el.blur()}
   if(e.key==='Escape'){el.value=fmt(d[k]);invalid();el.blur()}
  };
  el.onblur=()=>{if(!error.hidden){notify('Invalid '+label.toLowerCase()+'. The last valid value is shown.');invalid()}el.value=fmt(d[k])};
  if(slider)slider.oninput=()=>{
   state[k]=Number(slider.value);if(k==='mass')state.sampleMass=false;invalid();refresh()
  };
 }
 sync()
}
function sync(edit){
 if($('sample'))$('sample').hidden=!state.sampleMass;
 for(const row of $('groups').querySelectorAll('.field')){
  const k=row.dataset.key,[label,desc,min,max,step,lo,hi,type]=fields[k],val=d[k],slider=row.querySelector('input[type=range]');
  if(edit!==k)row.querySelector('input').value=inputValue(val,type);
  if(slider){
   slider.min=Math.min(lo,Math.floor(val/step)*step);slider.max=Math.max(hi,Math.ceil(val/step)*step);
   slider.step=['rho','cl'].includes(k)?step:1;slider.value=val;
   slider.style.setProperty('--pct',100*(val-slider.min)/(slider.max-slider.min)+'%');
   slider.setAttribute('aria-valuetext',inputValue(val,type)+' '+unit(type))
  }
 }
 if($('balance-tip')){
  $('balance-tip').innerHTML='Mark <strong>'+dim(d.target)+'</strong> behind the wing’s front edge. The starting range is '+dim(d.target)+' to '+dim(d.maxCG)+'.';
  $('cg-graphic').innerHTML=balanceChart();
  $('power-tip').textContent='Suggested minimum static thrust is '+force(.5*d.mass)+'. '+(d.thrust==null?'':'Your ratio is '+number(d.thrustRatio,2)+'.')
 }
}
function balanceChart(){
 return '<div class="balance-bar"><b></b>'+(d.cg==null?'':'<i style="left:'+Math.max(0,Math.min(100,d.cg/d.chord*100))+'%"></i>')+'</div><div class="between hint"><span>Leading edge</span><span>Trailing edge</span></div><p class="hint">'+(d.cg==null?'Green marks the target range.':'CG is '+dim(d.cg)+' from the leading edge ('+number(100*d.cg/d.chord,1)+'% of chord).')+'</p>'
}
function refresh(edit){
 d=calculate(state);
 assessment=assess(d,{dim,weight,force,number});
 $('plane-name').textContent=state.name;
 const {headline,status,summary}=assessment;
 $('headline').textContent=headline;$('summary').textContent=summary;
 $('result-mark').className=status===3?'bad':status===2?'warn':'';
 $('result-mark').innerHTML=icon(status===3?'CircleAlert':status===2?'TriangleAlert':'CircleCheck');
 $('mini-verdict').innerHTML=$('result-mark').innerHTML+headline;$('mini-verdict').className=$('result-mark').className;
 const results=[
 ['area','SquareDashed','Wing area',area(d.area)],
 ['loading','Weight','Wing loading',load(d.loading)],
 ['stall','Gauge','Est. stall speed',speed(d.stall)],
 ['target','Crosshair','Target CG',dim(d.target)]
 ];
 $('metrics').innerHTML=results.map(([key,ico,name,result])=>{
  const [value,u]=result.split(' ');
  return '<button class="metric" data-info="'+key+'"><span class="metric-label">'+icon(ico)+name+'</span><strong>'+value+'<span>'+u+'</span></strong></button>'
 }).join('');
 sync(edit);view.set(d);
}
function openGroup(key,scroll=false){
 group=key;
 $('groups').querySelectorAll('.group-head').forEach(b=>{const active=b.dataset.group===group;b.setAttribute('aria-expanded',active);$(b.getAttribute('aria-controls')).hidden=!active});
 if(scroll)$('inputs').scrollIntoView({behavior:'smooth',block:'start'})
}
$('units').onchange=e=>{imperial=e.target.value==='imperial';refresh();renderGroups()};
$('groups').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const {group:k,defaults}=b.dataset;
 if(k)openGroup(group===k?'':k);
 if(defaults){
  const keys=defaults==='balance'?['le']:defaults==='power'?['rho','cl']:sections.tail[2];
  for(const k of keys)state[k]=initial[k];refresh()
 }
 if(b.hasAttribute('data-parts'))partsDialog();
 if(b.id==='manual'){state.mass=d.mass;state.cg=null;state.parts=null;refresh();renderGroups()}
};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view.select(b.dataset.view));
$('zoom-in').onclick=()=>view.zoom(1);$('zoom-out').onclick=()=>view.zoom(-1);
$('measure').onclick=e=>e.currentTarget.setAttribute('aria-pressed',view.measure());
$('expand').onclick=()=>{
 const on=$('stage').classList.toggle('expanded'),b=$('expand');
 b.innerHTML=icon(on?'Minimize':'Maximize');b.title=on?'Exit expanded view':'Expand model';b.setAttribute('aria-label',b.title);
 if('inert' in document.body)for(const n of document.querySelectorAll('header,main>:not(#stage)'))n.inert=on;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('stage').classList.contains('expanded')&&!$('dialog').open)$('expand').click()});
$('home').onclick=()=>{openGroup('airframe');window.scrollTo({top:0,behavior:'smooth'})};
function resetModel(s){
 budgetDraft=s.build?config(s.build):null;state={...s};group='airframe';refresh();renderGroups();view.reset();window.scrollTo({top:0,behavior:'smooth'})
}
const dialog=$('dialog'),close=()=>dialog.close();
function modal(title,html,foot='',wide=false){
 dialog.className=wide?'wide':'';
 $('dialog-body').innerHTML='<div class="modal-head"><h2 id="dialog-title">'+escape(title)+'</h2><button type="button" data-close class="tool" aria-label="Close">'+icon('X')+'</button></div><div class="modal-content">'+html+'</div>'+(foot?'<div class="modal-foot">'+foot+'</div>':'');
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
const cancel='<button class="secondary" data-close>Cancel</button>';
const ok=(text,id='accept')=>'<button class="primary" id="'+id+'">'+text+'</button>';
dialog.addEventListener('click',e=>{if(e.target.closest('[data-close]')||e.target===dialog)close()});
function explain(k){
 const metrics={
  target:['Target center of gravity','Measure '+dim(d.target)+' back from the straight front edge of the wing. That’s a starting point at 25% chord, or '+dim(d.le+d.target)+' from the nose. The actual balance point depends on where the mass sits. Follow the designer’s CG range if you have one.'],
  area:['Wing area','Wingspan × chord gives '+area(d.area)+'. This includes the area across the fuselage. For a tapered or swept wing, this rectangular approximation does not apply.'],
  loading:['Wing loading',weight(d.mass)+' divided by '+area(d.area)+' gives '+load(d.loading)+'. A heavier plane on the same wing generally needs more speed to fly.'],
  stall:['Estimated stall speed','The estimate is '+speed(d.stall)+' in level, unaccelerated flight at maximum lift. This uses a maximum lift coefficient of '+number(d.cl,2)+' and air density of '+number(d.rho,3)+' kg/m³. Actual stalls depend on angle of attack, surface condition, turns and airflow. This is not a recommended flying speed.']
 };
 const [name,text]=fields[k]||metrics[k];
 modal(name,'<p>'+text+'</p>'+(k==='target'?balanceChart():'')+(d.sampleMass&&['mass','loading','stall'].includes(k)?'<div class="callout">The weight is an example. Enter your own all-up weight under Airframe.</div>':''),k==='target'?ok('Check balance'):k==='mass'&&d.sampleMass?ok('Confirm '+weight(d.mass)+' as measured'):ok('Got it'));
 $('accept').onclick=()=>{close();if(k==='target')openGroup('balance',true);if(k==='mass'&&d.sampleMass){state.sampleMass=false;refresh()}}
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-info]');if(b)explain(b.dataset.info)});
$('reset').onclick=()=>{
 modal('Reset design?','<p>Restore the high-wing example and discard unsaved changes. Your saved designs will stay available.</p>',cancel+ok('Reset design'));
 $('accept').onclick=()=>{close();resetModel(initial)}
};
refresh();renderGroups();


const row=(key,value)=>'<div class="key-val"><span>'+escape(key)+'</span><strong>'+escape(value)+'</strong></div>';
function sizeRows(f){
 return row('Wing chord',dim(f.chord))+row('Fuselage length',dim(f.length))+row('Wing leading edge from nose',dim(f.le))+row('Horizontal tail, span × chord',dim(f.hs)+' × '+dim(f.hc))+row('Fin, height × base',dim(f.finH)+' × '+dim(f.finC))+row('CG target behind wing front edge',dim(f.target))
}
$('suggest').onclick=()=>{
 modal('Suggest dimensions','<p>Start with your wingspan and let Wingform size a rectangular wing and conventional tail.</p><div style="margin-top:18px"><label for="sizeB">Wingspan ('+unit('dim')+')</label><input id="sizeB" class="textinput" inputmode="decimal" type="text" value="'+inputValue(d.span,'dim')+'"></div><label class="size-option"><input id="keepLength" type="checkbox"> Keep my fuselage length of '+dim(d.length)+'</label><div id="proposed"></div><p class="hint">Starting proportions only. Weight and thrust stay unchanged. Applying sizes resets manual tail dimensions, wing position and measured CG. Any component positions stay referenced to the nose.</p>',cancel+ok('Apply sizes'));
 let next;
 function preview(){
  const span=Number($('sizeB').value.trim())*factor('dim');
  const valid=Number.isFinite(span)&&span>=199.985&&span<=4000.015;
  $('accept').disabled=!valid;
  if(!valid){$('proposed').innerHTML='<p class="error-note">Use a span from '+dim(200)+' to '+dim(4000)+'.</p>';return}
  const B=Math.min(4000,Math.max(200,Math.round(span*100)/100)),C=Math.max(40,Math.round(B/5));
  next={...state,span:B,chord:C,length:$('keepLength').checked?d.length:Math.max(150,Math.round(B*.7)),le:null,cg:null,hs:null,hc:null,finH:null,finC:null};
  const f=calculate(next),check=assess(f,{dim,force,weight,number});
  $('proposed').innerHTML=sizeRows(f)+row('Suggested upper weight',weight(f.maxMass))+'<div class="callout">'+(check.status>=2?check.issues[0].title+'. '+check.issues[0].detail:'These sizes use a 5:1 wing aspect ratio. Check your real weight, tail clearance and balance after applying.')+'</div>'
 }
 $('sizeB').oninput=preview;$('keepLength').onchange=preview;preview();
 $('accept').onclick=()=>{close();resetModel(next);notify('Suggested dimensions applied')}
};
function partsDialog(){
 let parts=state.parts?state.parts.map(p=>({name:p.name,m:String(inputValue(p.mass,'mass')),x:String(inputValue(p.x,'dim'))})):['Airframe','Battery','Motor & prop','Electronics','Payload'].map(name=>({name,m:'',x:''}));
 modal('Calculate CG from parts','<p>Measure each part’s center from the nose toward the tail. Include everything once. Leave unused rows empty.</p><div class="parts" style="margin-top:20px"><span>Part</span><span>Mass ('+unit('mass')+')</span><span>From nose ('+unit('dim')+')</span><span></span></div><div id="partRows"></div><button id="partAdd" class="textblue">'+icon('Plus')+'Add part</button><div id="partTotals" aria-live="polite"></div><p class="hint">Applying replaces the all-up weight and measured CG with the totals from these parts. A model on a balance stand is the final check.</p>',cancel+ok('Use totals'),true);
 let totals;
 function recompute(){
  const active=parts.filter(p=>p.m!==''||p.x!=='');
  const entries=active.map(p=>({name:p.name.trim()||'Part',mass:Number(p.m)*factor('mass'),x:Math.min(d.length,Number(p.x)*factor('dim'))}));
  const {mass,cg}=fromParts(entries,d.le);
  const invalid=active.some((p,i)=>!/^([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(p.m.trim())||!/^([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(p.x.trim())||!Number.isFinite(entries[i].mass)||!Number.isFinite(entries[i].x)||entries[i].mass<=0||entries[i].x<0||Number(p.x)*factor('dim')>d.length+.015);
  $('accept').disabled=invalid||mass<10||mass>25000;
  $('partTotals').innerHTML=invalid?'<p class="callout">For every part in use, add a positive mass and a position between 0 and '+dim(d.length)+'.</p>':!mass?'<p class="hint">The total mass and balance point will appear here.</p>':mass<10||mass>25000?'<p class="callout">Total weight must be between '+weight(10)+' and '+weight(25000)+'.</p>':row('All-up weight',weight(mass))+row('CG from nose',dim(cg+d.le))+row('CG from leading edge',dim(cg)+' ('+number(cg/d.chord*100,1)+'%)')+row('Starting range',dim(d.target)+' to '+dim(d.maxCG));
  totals=entries
 }
 function draw(){
  $('partRows').innerHTML=parts.map((p,i)=>'<div class="parts">'+['name','m','x'].map((k,j)=>'<input class="textinput" data-row="'+i+'" data-field="'+k+'" aria-label="'+['Name','Mass','Position'][j]+' for part '+(i+1)+'" type="text" maxlength="'+(j?10:32)+'" value="'+escape(p[k])+'" '+(j?'inputmode="decimal" placeholder="–"':'placeholder="Part"')+'>').join('')+'<button data-remove="'+i+'" class="tool" aria-label="Remove part '+(i+1)+'">'+icon('X')+'</button></div>').join('');
  $('partAdd').disabled=parts.length>=32;recompute()
 }
 $('partRows').oninput=e=>{const {row,field}=e.target.dataset;parts[row][field]=e.target.value;recompute()};
 $('partRows').onclick=e=>{const b=e.target.closest('[data-remove]');if(b){parts.splice(+b.dataset.remove,1);draw()}};
 $('partAdd').onclick=()=>{parts.push({name:'',m:'',x:''});draw();$('partRows').lastElementChild.firstChild.focus()};
 $('accept').onclick=()=>{state.parts=totals;state.sampleMass=false;state.cg=null;close();refresh();renderGroups()};
 draw()
}
const storageKey='wingform-designs-v1';
function library(){
 const list=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(list)?list:[]
}
function nameDialog(saving){
 modal(saving?'Save design':'Rename design','<label for="projectName">Design name</label><input id="projectName" class="textinput" type="text" autocomplete="off" maxlength="46" value="'+escape(state.name)+'"><p class="hint">'+(saving?'Saves a new copy in this browser. Each saved version keeps its dimensions, balance and flight settings.':'Use a name you’ll recognize when you save your design.')+'</p><p class="error-note" id="storageError"></p>',cancel+ok(saving?'Save design':'Rename'));
 const el=$('projectName');el.focus();el.select();
 el.oninput=()=>{$('accept').disabled=!el.value.trim()};
 el.onkeydown=e=>{if(e.key==='Enter'&&el.value.trim())$('accept').click()};
 $('accept').onclick=()=>{
  const name=el.value.trim();if(!name)return;
  if(saving)try{
   const list=library();list.unshift({key:Date.now(),data:{...state,name},units:$('units').value});localStorage.setItem(storageKey,JSON.stringify(list))
  }catch{$('storageError').textContent='Browser storage is unavailable or full. Print a copy from Full report.';return}
  state.name=name;$('plane-name').textContent=name;close();if(saving)notify('Saved to My designs')
 }
}
$('rename').onclick=()=>nameDialog(false);
$('save').onclick=()=>nameDialog(true);
$('designs').onclick=function saved(){
 let designs;
 try{designs=library()}catch{modal('My designs','<p>Browser storage isn’t available. Allow local storage to save your models here.</p>');return}
 modal('My designs',designs.length?'<p class="hint">Saved in this browser. Opening a design replaces any unsaved inputs.</p><div class="design-list" style="margin-top:16px">'+designs.map(({key,data},i)=>{
  const cur=calculate(data);
  return '<div class="saved"><div><h4>'+escape(data.name)+'</h4><p class="hint">'+dim(data.span)+' span · '+weight(cur.mass)+(data.build?' · '+money(historyQuote(data.build)?.total??0):'')+'</p><p class="hint">'+escape(new Date(key).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}))+'</p></div><div><button class="secondary" data-open="'+i+'">Open</button><button class="tool danger" data-del="'+i+'" aria-label="Delete '+escape(data.name)+'">'+icon('Trash2')+'</button></div></div>'
 }).join('')+'</div>':'<h3>No saved designs yet</h3><p>Save a version to revisit it in this browser. Try another wing size or battery position and save a second version to compare.</p>',ok('Save current design'),true);
 $('accept').onclick=()=>nameDialog(true);
 dialog.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const item=designs[+b.dataset.open];$('units').value=item.units;imperial=item.units==='imperial';close();resetModel(item.data)});
 dialog.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
  const item=designs[+b.dataset.del];
  modal('Delete saved design?','<p>This removes “'+escape(item.data.name)+'” from this browser. The open model stays unchanged.</p>',cancel+ok('Delete copy'));
  $('accept').onclick=()=>{try{localStorage.setItem(storageKey,JSON.stringify(library().filter(v=>v.key!==item.key)));saved()}catch{modal('Storage unavailable','<p>The saved design could not be deleted.</p>')}}
 })
};
function checkList(){
 const fixes=assessment.issues.filter(v=>v.severity>1).length,unknown=assessment.issues.filter(v=>v.severity===1).length;
 const findings=[fixes?fixes+' design issue'+(fixes===1?'':'s'):'',unknown?unknown+' measurement'+(unknown===1?'':'s')+' to confirm':''].filter(Boolean);
 return '<h3>'+assessment.headline+'</h3><p class="hint">'+(findings.length?findings.join(' · '):'The estimates meet the trainer guidelines. Ground checks are still required.')+'</p>'+assessment.issues.map(({severity,key,title,detail})=>'<div class="result-cell"><div class="status-icon '+['','unknown','warn','bad'][severity]+'">'+icon(['Check','Info','TriangleAlert','CircleAlert'][severity])+'</div><div><h4>'+title+'</h4><p>'+detail+'</p>'+(severity?'<button class="textblue" data-edit="'+key+'">Edit '+sections[key][0].toLowerCase()+'</button>':'')+'</div></div>').join('')+'<div class="callout"><strong>Before flying</strong><br>Check actual balance, wing attachment, control directions and travel, radio range, failsafe and power limits with an experienced RC pilot. Estimates do not establish airworthiness.</div>'
}
function dimensions(){
 return '<h3>Airframe</h3>'+row('Wingspan',dim(d.span))+row('Chord',dim(d.chord))+row('Fuselage length',dim(d.length))+row('Wing position from nose',dim(d.le)+(d.le===d.defaults.le?' suggested':''))+row('Wing area',area(d.area))+row('Aspect ratio',number(d.ar,2)+' : 1')+row('Mean aerodynamic chord',dim(d.chord))+
 '<h3>Tail and controls</h3><p class="hint">Tail dimensions follow the wing until edited. Control sizes are starting estimates.</p>'+
 row('Horizontal stabilizer',dim(d.hs)+' × '+dim(d.hc))+row('Stabilizer area',area(d.tailArea))+row('Tail arm',dim(d.arm))+row('Horizontal tail volume',number(d.vh,3))+row('Vertical fin, height × root chord',dim(d.finH)+' × '+dim(d.finC))+row('Fin tip chord',dim(d.finC*.5))+row('Fin area',area(d.vArea))+row('Vertical tail volume',number(d.vv,3))+row('Ailerons, each span × chord',dim(d.span*.35)+' × '+dim(d.chord*.22))+row('Elevator chord',dim(d.hc*.28))+row('Rudder chord at base',dim(d.finC*.3))+
 '<h3>Center of gravity</h3>'+row('Target from leading edge',dim(d.target))+row('Target from nose',dim(d.le+d.target))+row('Starting range',dim(d.target)+' to '+dim(d.maxCG))+row(d.parts?'Calculated CG from leading edge':'Measured CG from leading edge',d.cg==null?'Not entered':dim(d.cg))+balanceChart()+
 (d.parts?'<h3>Mass and position from nose</h3>'+d.parts.map(p=>row(p.name,weight(p.mass)+' at '+dim(p.x))).join(''):'')
}
function performance(){
 const low=d.stall*Math.sqrt(d.cl/(d.cl*1.2)),high=d.stall*Math.sqrt(d.cl/(d.cl*.8));
 return '<h3>Weight and lift</h3>'+row('All-up weight',weight(d.mass)+(d.sampleMass?' (example)':''))+row('Wing loading',load(d.loading))+row('Cubic wing loading',number(d.wcl,2)+' oz/ft³')+row('Suggested upper weight for a trainer',weight(d.maxMass))+row('Estimated 1 g stall speed',speed(d.stall))+row('If maximum lift varies by ±20%',speed(low)+' to '+speed(high))+row('Assumed maximum lift coefficient',number(d.cl,2))+row('Assumed air density',number(d.rho,3)+' kg/m³')+
 '<p class="callout">Stall speed is a level-flight estimate. The sensitivity range shows the effect of varying one assumption. Turns, gusts, surface finish and low Reynolds numbers can change the real result.</p>'+
 '<h3>Propulsion</h3>'+row('Static thrust entered',d.thrust==null?'Unknown':force(d.thrust))+row('Static thrust-to-weight',d.thrust==null?'Unknown':number(d.thrustRatio,2)+' : 1')+row('Suggested minimum static thrust',force(.5*d.mass))+
 '<p class="hint" style="margin-top:14px">Static thrust alone cannot predict climb, takeoff distance, maximum speed or endurance. This check does not model the motor, propeller or battery.</p>'
}
function sources(){
 return '<details><summary>Equations and assumptions</summary><p>The wing is straight, rectangular and unswept. Wing area S = span × chord. Aspect ratio = span² / S. Wing loading = loaded mass / S. Cubic loading uses ounces divided by area in square feet raised to the power 1.5.</p><p>The estimated stall speed in m/s is √(2mg / (ρ S CLmax)), with mass in kg, S in m² and g = 9.80665 m/s². Defaults of 1.225 kg/m³ and CLmax 1.2 are assumptions. A specific airfoil needs test data at the appropriate Reynolds number.</p><p>CG from the nose = Σ(mass × position) / Σmass. Subtract the wing position to get CG behind the leading edge. The suggested mark is 25% chord. A measured CG is a fixed distance behind the leading edge until updated. Remeasure after moving the wing or any part.</p></details>'+
 '<details><summary>How the design checks work</summary><p>These are screening choices for a conventional trainer. A different aircraft type may work outside these bands. They do not predict static margin or dynamic stability.</p><ul><li>Span-to-chord ratio 3.9–9, body length 60–90% of span and wing front edge 10–42% of body length.</li><li>CG 25–30% of chord. Your plans and real balance checks take priority.</li><li>Cubic loading 1.5–10 oz/ft³ and a static thrust-to-weight ratio of at least 0.5.</li><li>Horizontal tail area 14–30% of wing area, volume 0.30–0.85. Fin area 5–15%, volume 0.02–0.09.</li></ul><p>Tail volume = tail area × arm / (wing area × chord for the horizontal tail, or wing area × span for the fin). Arm is measured between quarter chords. The tapered fin uses the root quarter chord as an approximation.</p><p>Suggested tail area is 20% of wing area with aspect ratio 3. Suggested fin area is 8.5%, with a half-width tip. Each aileron starts at 35% of span by 22% of chord. Elevator and rudder chords start at 28% and 30% of their parent chords.</p></details>'+
 '<details><summary>Reference reading</summary><p><a href="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/" target="_blank" rel="noopener">NASA Glenn · Lift equation</a></p><p><a href="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/aircraft-center-of-gravity/" target="_blank" rel="noopener">NASA Glenn · Aircraft center of gravity</a></p><p><a href="https://www.flitetest.com/blogs/articles/where-should-an-rc-airplane-center-of-gravity-be" target="_blank" rel="noopener">Flite Test · Balancing an RC airplane</a></p><p><a href="https://www.theampeer.org/e-basics/e-basics.pdf" target="_blank" rel="noopener">The Ampeer · Cubic wing loading</a></p><p><a href="https://mar-c.org/a/szz/library/files/27284#page=8" target="_blank" rel="noopener">Aero 101 for R/C Pilots · Tail volume</a></p></details>'
}
function guide(){
 modal('Using Wingform','<h3>Plan a build</h3><p>Open <b>Budget</b> and enter your available rupees. Choose <b>Max golf balls</b> to compare five single-motor layouts, or select Classic for the original three. Use Design report for nontraditional concepts. The rectangular analyzer remains separate. Select your competition and keep the extra fixed weight separate from the 45 g balls. The analyzer shows a generic model and reference checks. See the Budget report for the original payload estimate. The app checks stock and prices directly with Indian retailers when you open the planner. Use Refresh for a new check or Offline estimates for planning without store data. AI match ranks complete builds on this device. Compare the closest total or a cheaper option when available. The planner includes a reserve and any extra fees you enter. Optional limits let you include payload or cap the span. Mark equipment you have and adjust prices to match your suppliers. Applying a plan replaces the current measurements. Save the design to keep the original cost sheet in your report.</p><h3>Start with the wing</h3><p>Measure tip to tip for wingspan and front to back for chord. Enter the nose-to-tail body length. If you only know the span, use <b>Suggest sizes</b> for a first layout.</p><p>Enter the complete loaded weight. The starter design uses an example of '+weight(780)+'. Select any information icon or result to see what it means.</p><h3>Check the balance</h3><p>Open <b>Center of gravity</b>. Enter your measured CG or calculate it by weighing each part and entering its center from the nose. Use <b>Power &amp; flight</b> to add measured thrust. Review <b>Tail surfaces</b> for proposed sizes.</p><h3>Read the report</h3><p>The most important issue appears first. Change one measurement at a time to see what improves. <b>Save design</b> keeps each version in this browser.</p><div class="callout">Designed for conventional rectangular-wing aircraft. Analyzer thresholds use trainer assumptions. Flying wings, canards, swept wings and aerobatic designs need different stability analysis. The model illustrates your layout. Details such as body width, landing gear and propeller are illustrative.</div>'+sources(),ok('Got it'),true);
 $('accept').onclick=close
}
$('guide').onclick=guide;
$('report').onclick=function report(){
 modal('Flight report','<div class="tabs">'+['Checks','Dimensions','Performance',...(state.build?['Budget']:[])].map((s,i)=>'<button data-tab="'+i+'">'+s+'</button>').join('')+'</div><div id="report-content"></div>','<button id="print" class="secondary">'+icon('Printer')+'Print / PDF</button>'+ok('Done'),true);
 function draw(i){
  dialog.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('current',i===+b.dataset.tab);b.setAttribute('aria-pressed',i===+b.dataset.tab);b.onclick=()=>draw(+b.dataset.tab)});
  $('report-content').innerHTML=[checkList,dimensions,performance,buildSheet][i]()+sources();
  $('report-content').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{close();openGroup(b.dataset.edit,true)});
  dialog.scrollTop=0
 }
 draw(0);$('accept').onclick=close;
 $('print').onclick=()=>{
  $('print-area').innerHTML='<h1>Wingform · '+escape(d.name)+'</h1>'+checkList()+'<h2>Dimensions</h2>'+dimensions()+'<h2>Performance</h2>'+performance()+(state.build?buildSheet():'');
  close();window.print();report()
 }
};


$('mobile-report').onclick=()=>$('report').click();
new IntersectionObserver(entries=>{
 $('mobile-report').hidden=entries[0].boundingClientRect.bottom>0||entries[0].isIntersecting
}).observe(document.querySelector('.report-summary'));


// The planner keeps a separate draft. Only explicitly applying a quote changes the airplane.
const money=n=>'₹'+n.toLocaleString('en-IN');
const draftKey='wingform-planner-v1';
function readDraft(){
 if(budgetDraft)return config(budgetDraft);
 try{const draft=JSON.parse(localStorage.getItem(draftKey));return config({...draft,explore:draft?.explore!==false})}catch{return config({explore:true})}
}
function storeDraft(opt){
 budgetDraft=config(opt);
 try{localStorage.setItem(draftKey,JSON.stringify(budgetDraft))}catch{}
}
function cutList(q){
 const f=sizePlan(q),p=q.plan;
 const dims=(...vals)=>vals.map(dim).join(' × ');
 return '<h3>Wing and body</h3>'+row('Wing span × chord',dims(f.span,f.chord))+row('Wing area',area(f.area))+
 row('Fuselage length',dim(f.length))+row('Body width × height',dims(p.width,p.height))+
 row('Nose to wing leading edge',dim(f.le))+
 '<h3>Tail and controls</h3>'+row('Stabilizer span × chord',dims(f.hs,f.hc))+row('Fin height × root chord',dims(f.finH,f.finC))+
 row('Fin tip chord',dim(f.finC/2))+row('Each aileron',dims(.35*f.span,.22*f.chord))+row('Elevator chord',dim(.28*f.hc))+row('Rudder chord at base',dim(.3*f.finC))+
 '<h3>Balance and weight</h3>'+row('Starting CG behind leading edge',nice(f.target,'dim',imperial?3:2))+row('Starting CG from nose',nice(f.le+f.target,'dim',imperial?3:2))+(p.payload?row('Included payload',weight(p.payload)):'')+row('Estimated loaded weight',weight(f.mass))+row('Wing loading at target',load(f.loading))+
 '<p class="hint build-caution">These are starting dimensions for a rectangular wing. The 25% chord mark is a reference. Weigh and balance the actual plane with the battery and payload installed.</p>'
}
function buildSheet(){
 const opt=config(state.build),q=historyQuote(state.build);
 if(!q)return "<p>This build has no matching estimate.</p>";
 return '<h2>Build budget · '+q.plan.name+'</h2><p class="hint">Original estimate when applied. Later design changes may require different parts. All prices in INR.</p>'+
 '<p class="hint">'+ledger(q,state.build.rates)+'</p>'+row('Budget',money(opt.budget))+row('Parts to buy',money(q.subtotal))+row(opt.reserve+'% reserve',money(q.buffer))+row('Shipping and extra tax',money(q.extras))+row('Estimated total',money(q.total))+row('Remaining',money(q.remaining))+
 q.groups.map(g=>'<h3>'+g.name+' · '+money(g.cost)+'</h3>'+g.lines.map(r=>row(r.qty+' × '+(r.ownedKey==='radioSet'&&r.owned?'Compatible radio and receiver':r.title)+(r.owned?'':Number.isFinite(state.build.rates?.[r.id])&&offers[r.id]?' · '+storeName(r.id)+' · '+clock(state.build.rates[r.id]):state.build.rates?.[r.id]==='manual'?' · Your price':state.build.rates?.[r.id]==='alternate'?' · Estimate, alternate supplier needed':' · Estimate'),r.owned?'Owned':(r.have?r.have+' owned · ':'')+money(r.amount))).join('')).join('')+
 (q.plan.cargo?cargoDetails(q):'')+'<h3>Original dimensions</h3>'+cutList(q)+(q.plan.loom?powerPanel(q,true):'')
}
const costNotes=()=>`<div class="callout"><strong>Check before ordering</strong><br>Confirm the exact motor’s prop chart on 3S, current limits, BEC capacity for all servos, plug types and battery fit. Check spar strength and mounting with an experienced builder. A cost match cannot verify flight performance.</div>
 <details><summary>Price assumptions and references</summary>
 <p>Store prices use INR listings rounded up to whole rupees. Local supplies and offline prices are planning estimates. Some listings exclude tax. Confirm local stock, taxes and delivery. The reserve is rounded up to the next rupee. Workshop tools and setup computers are excluded.</p>
 <p>A radio set means a compatible transmitter and receiver. Transmitter batteries are counted separately. An owned line credits the units you marked. If the design changes, any additional units are costed separately. Single Depron sheets use your local quote or an editable estimate. Check that your supplier sells individual sheets. Tape and pushrod stock use length allowances. Check the minimum purchase size with your supplier.</p>
 <p>Reference pages open online. The planner prefers checked products and fills gaps with labelled estimates when needed. Offline mode uses estimates without stock checks.</p>
 ${references.map(([name,url])=>`<p><a href="${url}" target="_blank" rel="noopener">${name}</a></p>`).join('')}</details>`;
function priceEditor(opt,q,back,offline,focusSheet=false){
 const groups=catalog.map(([name,ids])=>({name,lines:ids.map(id=>({id,title:stock[id][0],price:opt.prices[id]??''}))}));
 const list=groups.flatMap(g=>g.lines);const baselines=resolved({...opt,prices:{}},offline);
 modal('Edit unit prices',`<p class="hint">Enter a local quote only to override a store or estimate. Clear the field to resume automatic pricing. A quote confirms you can source that part. Use whole rupees per item or pack.</p>
 ${groups.map(g=>`<h3>${g.name}</h3>${g.lines.map(r=>`<div class="editline"><label for="cost-${r.id}">${escape(r.title)}<small>${!offline&&offers[r.id]?fresh(r.id)&&feed.items[r.id].status==='ok'?storeName(r.id)+' '+money(feed.items[r.id].price):'No current store price':r.id==='board'&&!offline?'Local estimate '+money(stock.board[1])+' per sheet':'Estimate '+money(baselines.prices[r.id]??stock[r.id][1])}</small></label><input class="textinput" type="text" inputmode="numeric" id="cost-${r.id}" autocomplete="off" placeholder="Auto" value="${r.price}"></div>`).join('')}`).join('')}
 <button class="textblue build-caution" id="base-prices">Clear all local quotes</button>`,
 '<button id="prices-back" class="secondary">Back</button>'+ok('Save prices'),true);
 if(focusSheet){$('cost-board').focus();$('cost-board').scrollIntoView({block:'center'})}
 $('prices-back').onclick=back;
 $('base-prices').onclick=()=>{list.forEach(r=>$('cost-'+r.id).value='');$('base-prices').textContent='Quotes cleared · Save to confirm'};
 $('accept').onclick=()=>{
  const prices={...opt.prices};
  for(const r of list){
   const el=$('cost-'+r.id),n=inputMoney(el.value,999999);
   if(!el.value.trim()){delete prices[r.id];continue}
   if(n==null){
    el.setCustomValidity('Enter a whole price between ₹1 and ₹9,99,999.');
    el.oninput=()=>el.setCustomValidity('');el.focus();el.reportValidity();return
   }
   prices[r.id]=n
  }
  opt.prices=prices;storeDraft(opt);back()
 }
}
function costLines(q,rates){
 return `<div class="buyinfo"><span>Tick items you own in full.</span><button class="textblue" id="prices">Edit prices</button></div>`+
 q.groups.map(g=>`<div class="costgroup"><strong>${g.name}</strong><strong>${money(g.cost)}</strong></div>`+
 g.lines.map(r=>`<label class="partline ${r.owned?'in-stock':''}">
 <input type="checkbox" data-own="${r.ownedKey}" data-units="${r.qty}" aria-label="Already own ${escape(r.title)}" ${r.owned?'checked':''}>
 <span><b>${r.qty} × ${r.ownedKey==='radioSet'&&r.owned?'Your compatible radio + receiver':escape(r.title)}</b><small>${r.have&&!r.owned?r.have+' owned · ':''}${r.ownedKey==='radioSet'&&r.owned?'At least four channels, with compatible receiver and failsafe':escape(r.desc)}${r.qty>1?' · '+money(r.price)+' each':''}</small>${r.owned?'':proof(r.id,rates)}</span><strong>${r.owned?'Owned':money(r.amount)}</strong></label>`).join('')).join('')+
 row('Parts to buy',money(q.subtotal))+(q.saved?row('Already owned',money(q.saved)):'')+row('Reserve',money(q.buffer))+row('Shipping and extra tax',money(q.extras))+row('Total with reserve',money(q.total))
}
function drawing(f,p){
 const s=198/p.span,c=f.chord*s,w=p.width*s,l=f.length*s,y=f.le*s,t=f.hs*s,h=f.hc*s,b=y+c/4;
 return `<svg class="planview" aria-label="Top view of the recommended aircraft. The dot marks the starting balance point." viewBox="0 0 220 184" fill="none" role="img">
 <g transform="translate(110 21)" stroke="#3567b3" stroke-width="1.15" stroke-linejoin="round">
 <path d="M-99 -4v-9m0 5H99m0-5v9" stroke="#91afd6"/>
 <path d="M-99 0v${y+c+9}M99 0v${y+c+9}M0 -2V${l+9}" stroke-dasharray="2 4" stroke="#a4bde3"/>
 <path d="M-20 0h40" stroke-width="2.5" stroke-linecap="round"/>
 <rect x="${-t/2}" y="${l-h}" width="${t}" height="${h}" rx="3" fill="#c3ddff"/>
 <path d="M${-t/2} ${l-.28*h}h${t}" stroke="#799fd9"/>
 <path d="M-2 0L${-w/2} 8V${y+c}L-2.2 ${l}h4.4L${w/2} ${y+c}V8L2 0Z" fill="#fafcff"/>
 <rect x="-99" y="${y}" width="198" height="${c}" rx="3" fill="#d5e7ff"/>
 <path d="M-99 ${y+c*.78}h69v${c*.22}m129 ${-.22*c}h-69v${c*.22}" stroke="#78a0d6"/>
 <path d="M-83 ${y}v${c}M83 ${y}v${c}" stroke-width="8" stroke="#306cea"/>
 <path d="M0 ${l-h-5}v${h+5}" stroke-width="3.3" stroke-linecap="round"/>
 <path d="M-67 ${b}H67" stroke="#177868" stroke-dasharray="4 3"/>
 <circle cy="${b}" r="5" stroke="white" stroke-width="2" fill="#0a8264"/>
 </g></svg>`
}
const sheetName=p=>p.skin==='epp'?'EPP':'Depron';
const sparName=p=>p.spar==='tube'?'carbon tube':p.spar==='pineKit'?'5 mm pine':'10 mm pine';
function powerPanel(q,expanded=false){
 const p=q.plan,m=motors[p.motor],b=batteries[p.pack],e=escSpec[p.esc],a=electrical(p);
 if(!a)return '';
 const rated=m.limit?m.limit+' A'+(m.seconds?' · '+m.seconds+' s max':''):'Check exact winding';
 const torque=p.cargo?.flight?.torque??controlsNeeded(sizePlan(q),p.mass,p.count);
 const status=m.gf?'Published test point':'Thrust & current unverified';
 return `<details class="power-check" ${expanded?'open':''}><summary>Power checks · ${status}</summary>
 <h3>${stock[p.motor][0]}</h3>
 ${row('Prop and pack',stock[p.prop][0]+' · 3S')}
 ${m.gf?row('Published at '+m.v+' V',force(m.gf)+' · '+m.amps+' A'):'<p>Supplier pairing only. The '+a.amps+' A allowance is an assumption. Thrust and actual current are unknown.</p>'}
 ${row('Motor rating',rated)}
 ${row('Estimated weight / model ceiling',weight(p.mass)+' / '+weight(p.cargo?.flight?p.cargo.max:Math.floor(a.massCap)))}
 ${row('Target measured thrust', '≥ '+force(p.cargo?.flight?p.cargo.required:Math.ceil(.65*p.mass)))}
 ${row('ESC required / rated',number(a.escNeed,2)+' A / '+e.a+' A')}
 ${row('Pack rating / wiring allowance',number(a.batteryA,2)+' A / '+a.loomA+' A')}
 ${row('5 V BEC demand / rated',number(a.becNeed,2)+' A / '+e.bec+' A')}
 ${row('Hinge load / design allowance',number(torque,2)+' / '+number(servos[p.servo].torque*.6,2)+' kgf·cm')}
 ${row('Receiver', '4 PWM channels · 5 V')}
 ${p.cargo?.type==='swept'?row('Controls','2 elevons + rudder'):row('Ailerons',p.count===4?'2 servos + Y-lead':'1 central servo')}
 ${row('Main / balance plugs',b.plug+' / 4-pin JST-XH')}
 ${row('Pack envelope assumed',b.size.map(dim).join(' × '))}
 ${row('Charger requirement','3S LiPo · '+b.charge+' A')}
 <p>${m.amps>m.limit*.9?'<b>Near the motor rating. Check current on a fully charged pack before accepting this combination.</b> ':''}Allowances include 25% for input current and 15% for estimated receiver and servo demand. Check BEC cooling, full servo load, radio protocol, binding and failsafe. Confirm plugs, polarity, charger rating and actual pack dimensions, including leads.</p>
 <p>${m.gf?'The published point applies only to the listed test setup. Actual load can rise on a fully charged pack. ':''}Confirm the prop series, RPM limit, shaft, ground clearance and mount. Verify current and thrust with an experienced builder before flight. ${m.rpmLimit?'This screen assumes a prop limit of '+number(Math.floor(m.rpmLimit))+' rpm. Check the blade markings.':''}</p>
 <a href="${m.url}" target="_blank" rel="noopener">${m.gf?'Motor test data':'Supplier specifications'} ↗</a>
 </details>`
}
const ballText=n=>n+' '+(n===1?'ball':'balls');
function cargoDetails(q){
 const p=q.plan,c=p.cargo,t=types[c.type],m=motors[p.motor],comp=c.event==='techfest';
 const heavier=Math.ceil(c.empty*1.05);
 const stress=comp&&heavier>1000?0:Math.max(0,Math.min(c.spaces,Math.floor((Math.min(c.hardwareMax,comp?heavier/.65:Infinity)-heavier)/ballGrams)));
 return `<h3>${t.name} · ${ballText(c.balls)}</h3>
 <p>${t.description}</p>
 ${row('Without balls, including battery',weight(c.empty))}
 ${row(c.balls+' × 45 g',weight(p.payload))}
 ${row('Loaded mass',weight(p.mass))}
 ${row('Loaded mass ceiling',weight(c.max))}
 ${row('Mass margin',weight(c.max-p.mass))}
 ${row('Next ball blocked by',c.reason)}
 ${row('If 5% heavier without balls',ballText(stress))}
 <h3>Internal tray</h3>
 ${row('Available cells',c.rows+' long × '+c.cols+' wide × '+c.layers+' high')}
 ${row('Cell block, L × W × H',[c.rows,c.cols,c.layers].map(n=>dim(n*pitch)).join(' × '))}
 ${row('Tray allowance',weight(c.trayMass))}
 ${row('Target center from nose',nice(c.center,'dim',imperial?3:2))}
 <p>Each 45 mm cell allows for a 43 mm ball. Keep the load centered and secured inside through touchdown. Confirm the hatch, spar, wiring, tray supports and battery clear the bay. Measure CG both empty and loaded.</p>
 <h3>${comp?'Techfest preset':'Open class'}</h3>
 ${row('Thrust target',force(c.required)+(comp?' to '+force(c.empty):' or more'))}
 ${row('Reference thrust',m.gf?force(m.gf):'Unknown · test required')}
 ${comp?row('Span / limit',dim(p.span)+' / '+dim(1200))+row('Empty mass / limit',weight(c.empty)+' / '+weight(1000))+row('Prop diameter / limit',m.dia+' in / 13 in')+
 '<p>Based on your supplied rules. Check current event rules and verify static thrust at or below empty weight, a nonmetal propeller, 2.4 GHz radio, electric power, scratch build, no gyro, programmed assistance or FPV. A published test does not confirm your aircraft passes inspection.</p>':''}
 <p>Capacity is a screening estimate. A structural load test, a measured power check and a supervised flight assessment are still needed. The model does not score handling, elapsed time or landing quality.</p>`
}
function cargoSummary(q,top,over){
 const p=q.plan,c=p.cargo,t=types[c.type],n=q.nextStep;
 const evidence=motors[p.motor].gf?'Published motor test · verify installed thrust':'Provisional · thrust unverified';
 return `<section class="cargo-card">
 <div class="cargo-title">${over?'Outside budget':q===top?'Highest estimated load':'Alternative layout'} · ${c.event==='techfest'?'Techfest':'Open'}</div>
 <div class="cargo-hero"><strong>${ballText(c.balls)}</strong><b>${p.payload} g</b></div>
 <div class="cargo-name">${t.name}</div>
 <div class="cargo-scale" role="img" aria-label="${c.balls} balls at 45 grams each">${'<i></i>'.repeat(c.balls)}</div>
 <div class="cargo-metrics"><span>Empty<b>${weight(c.empty)}</b></span><span>Loaded<b>${weight(p.mass)}</b></span><span>Per ball<b>${money(Math.ceil(q.total/c.balls))}</b></span></div>
 <p>Next ball limited by <b>${c.reason}</b>.</p>
 <small>${evidence}</small></section>
 ${c.event==='techfest'&&motors[p.motor].gf>c.empty*.95?'<p class="short">The reference thrust is close to the empty-weight limit. Check the actual ratio before relying on this plan.</p>':''}
 ${n?`<p class="hint next-cost">${ballText(n.balls)} first fit at ${money(n.total)} · ${money(n.total-q.remaining-q.total)} above budget.</p>`:''}
 <details class="cargo-read"><summary>Tray, weight &amp; event checks</summary>${cargoDetails(q)}</details>
 <details class="cargo-read" id="measurements"><summary>Check your measured capacity</summary>
 <p>Enter the actual weight including the battery and tray, without balls, and the measured static thrust of this build. This check resets when you change plans.</p>
 <div class="limits"><div><label for="real-empty">Empty mass (g)</label><input class="textinput" inputmode="decimal" id="real-empty" placeholder="${c.empty} est."></div><div><label for="real-thrust">Thrust (gf)</label><input class="textinput" inputmode="decimal" id="real-thrust" placeholder="Measured"></div></div>
 <p id="real-result" role="status">Both measurements are required.</p></details>`
}
function layoutGraphic(p){
 const c=p.cargo,g=c.geometry,id=c.type,k=220/g.span,L=k*g.length,y=g.front*k,R=g.root*k,T=g.tip*k,D=g.sweep*k;
 const body=p.width*k,boom=id==='boom',tail=g.tail*k;
 const wing=(y0)=>`<path d="M0 ${y0}L110 ${y0+D}v${T}L0 ${y0+R}L-110 ${y0+D+T}v-${T}Z" fill="#c8defd"/>
 <path d="M-92 ${y0+D*.84}v${T}M92 ${y0+D*.84}v${T}" stroke-width="6" stroke="#356adc"/>`;
 return `<svg class="plan17" viewBox="0 0 264 ${L+46}" role="img" aria-label="${layouts[id].name} plan view, central bay shown in teal">
 <g transform="translate(132 26)" stroke="#345ea6" stroke-width="1.1" stroke-linejoin="round">
 <path d="M-110 0v${L}M110 0v${L}M0 -8v${L+16}" stroke="#94b3dd" stroke-dasharray="3 4"/>
 <path d="M-110 -10v-8m0 4h220m0-4v8" stroke="#7799cb" fill="none"/>
 ${boom?`<path d="M-${tail} ${y}V${L}M${tail} ${y}V${L}" stroke-width="3"/>`:''}
 ${tail?`<rect x="-${1.5*tail}" y="${L-tail}" width="${3*tail}" height="${tail}" rx="3" fill="#c7dcfa"/>`:''}
 ${id==='bi'?`<path d="M-108 ${y+6}h216v${R}h-216Z" fill="#99c3f7" stroke-dasharray="3 3"/>`:''}
 ${wing(y)}${g.aft?wing(g.aft*k):''}
 <path d="M-2 0H2L${body/2} 14V${(c.center+c.rows*22.5)*k}L3 ${boom?.71*L:L}H-3L-${body/2} ${(c.center+c.rows*22.5)*k}V14Z" fill="#fff"/>
 <path d="M-19 1H19" stroke-width="3" stroke-linecap="round"/>
 <rect x="-${c.cols*22.5*k}" y="${(c.center-c.rows*22.5)*k}" width="${c.cols*45*k}" height="${c.rows*45*k}" rx="2" fill="#88dac9" stroke="#097b70"/>
 </g></svg>`
}
function conceptDims(p){
 const c=p.cargo,g=c.geometry,t=layouts[c.type];
 return `<h3>${t.name}</h3><p>${t.note}</p>
 ${row('Span',dim(g.span))}${row('Root / tip chord',dim(g.root)+' / '+dim(g.tip))}
 ${row('Total reference area',area(g.area))}
 ${row('Nose to first wing',dim(g.front))}
 ${g.sweep?row('Tip setback',dim(g.sweep)):''}
 ${g.aft?row('Nose to second wing',dim(g.aft)):''}
 ${c.type==='bi'?row('Wing pair','Equal chords · gap to verify'):''}
 ${g.tail?row('Tailplane span × chord',dim(3*g.tail)+' × '+dim(g.tail)):''}
 ${row('Overall length',dim(g.length))}${row('Pod width × height',dim(p.width)+' × '+dim(p.height))}
 ${row('Tray grid',c.rows+' long × '+c.cols+' wide × '+c.layers+' high')}
 ${row('Tray envelope',[c.rows,c.cols,c.layers].map(v=>dim(v*45)).join(' × '))}
 ${row('Bay center from nose',dim(c.center))}
 ${row('Frame including tray',weight(p.structure))}${row('Power, controls and pack',weight(p.base))}${row('Gear',weight(76))}
 ${row('Other fixed mass',weight(c.extra))}${row('Without balls',weight(c.empty))}${row(ballText(c.balls),weight(p.payload))}${row('Total',weight(p.mass))}
 <p class="callout">Concept dimensions only. The bay center is a packaging assumption, not a CG target. Confirm trim, stability, control travel, spar clearance and secure retention through touchdown. Check balance empty and loaded with an experienced builder.</p>`
}
function conceptModel(p){
 const c=p.cargo,g=c.geometry,t=layouts[c.type],f=c.flight,m=motors[p.motor];
 return `<h3>Single-motor flight estimate</h3>
 <p>Each layout gets its own lift and drag assumptions. Wingform ranks each type by the number of whole 45 g balls it can carry in this model. Ties favor published motor tests, then cost and mass margin.</p>
 ${row('CL max / zero-lift drag',t.cl+' / '+t.cd)}${row('Effective span efficiency',t.e)}
 ${row('Estimated stall speed',speed(f.stall))}${row('Comparison speed · 1.3 × stall',speed(f.speed))}
 ${row('Drag at comparison speed',number(f.drag,2)+' N')}
 ${row('Useful power needed',number(f.watts,2)+' W')+row('Useful power assumed',number(f.available,2)+' W')}
 ${row('Estimated power margin',number(f.available-f.watts,2)+' W')}
 ${row('Thrust needed in model',force(f.thrust))}
 ${row('Published static point',m.gf?force(m.gf):'Unknown · conditional')}
 ${row('Pitch speed',speed(f.pitchSpeed)+(m.rpm?'':' est.'))}
 ${row('Hinge moment estimate',number(f.torque,2)+' kgf·cm')}
 ${row('First constraint',c.reason)}
 ${row('5% heavier, 15% less power',ballText(stressTest(p).balls))}
 <p>Check the load rating of the spar, airframe, wheels and tray. The search has no measured structural limit for these parts. Use Test your measurements to apply your own gross mass ceiling.</p>
 <p>Assumes 1.225 kg/m³ air, 0.6 m/s climb, 43% useful electrical-to-flight power and 70% of static thrust available. Speed must stay below 80% of pitch speed. Wing area sums both wings on tandem and biplane designs. These coefficients and propeller losses are provisional.</p>
 <p>${m.gf?'A static bench point is only a reference for this motor and propeller.':'This motor has no published thrust point here. The estimate assumes its current allowance and requires a measured thrust check.'} No takeoff distance, wing strength, stability or landing capability has been verified. No event score is predicted. See the source archive for equations and assumptions.</p>
 <p>${c.event==='techfest'?'Your supplied limits are 1,200 mm span, 1,000 g empty, 13 in prop and static thrust in gf no greater than empty mass in g. Verify actual equipment, radio rules and current event requirements.':'Open class omits event restrictions.'}</p>`
}
function stressTest(p){
 const c=p.cargo,m=motors[p.motor];
 return revised(p,Math.ceil(c.empty*1.05),m.gf||(c.event==='techfest'?c.empty:Infinity),.85);
}
function conceptPanel(q,top,over,o){
 const p=q.plan,c=p.cargo,t=layouts[c.type],m=motors[p.motor];
 const stress=stressTest(p);
 const next=q.nextStep;
 return `<section class="cargo-card">
 <div class="cargo-title">${over?'Over budget':q===top?'Highest model estimate':'Alternative'} · 1 motor</div>
 <div class="cargo-hero"><strong>${ballText(c.balls)}</strong><b>${p.payload} g</b></div>
 <div class="cargo-name">${t.name}</div>
 <div class="cargo-metrics"><span>Empty<b>${weight(c.empty)}</b></span><span>Loaded<b>${weight(p.mass)}</b></span><span>Bay fits<b>${c.spaces} balls</b></span></div>
 <p>Next ball limited by <b>${c.reason}</b>.</p>
 <small>${m.gf?'Published static motor test':'Conditional · thrust unknown'} · Flight unverified</small></section>
 <div class="stress17"><strong>${ballText(stress.balls)}</strong><span>if empty mass rises 5% and usable power falls 15%</span></div>
 ${next?`<p class="hint">${ballText(next.balls)} first fit the model at ${money(next.total)}.</p>`:''}
 ${o.benchmark?`<p class="hint" id="benchmark-note">Target · ${ballText(o.benchmark)} (${number(45*o.benchmark,0)} g). ${c.spaces<o.benchmark?'The bay is too small.':c.balls<o.benchmark?'There is space, but modeled capacity falls short.':over?'This build exceeds your budget.':'Within the model estimate.'}</p>`:''}
 ${c.flight.watts>c.flight.available*.95?`<p class="hint near-limit">Only ${number(c.flight.available-c.flight.watts,2)} W of modeled power to spare. Small changes in drag or efficiency could reduce capacity.</p>`:''}
 <div class="concept17">${layoutGraphic(p)}<div><b>${dim(p.span)} span</b><span>${dim(p.chord)} root chord</span><span>${area(c.geometry.area)} wing area</span><small>Teal · internal bay</small></div></div>
 <p class="hint">${t.note}</p>
 <details class="cargo-read"><summary>Test your measurements</summary><p>Use actual empty mass and static thrust for this setup. These fields reset on plan changes.</p>
 <div class="limits"><div><label for="real-empty">Empty mass (g)</label><input class="textinput" inputmode="decimal" id="real-empty"></div><div><label for="real-thrust">Thrust (gf)</label><input class="textinput" inputmode="decimal" id="real-thrust"></div></div>
 <label for="real-gross">Optional structural gross limit (g)</label><input class="textinput" inputmode="numeric" id="real-gross" placeholder="Unknown">
 <p role="status" id="real-result">Both measurements are required.</p></details>`
}

function matchPanel(choices,q,o){
 const p=q.plan,over=q.remaining<0,top=choices[0],other=q===top?choices[choices.length-1]:top;
 const compare=()=>{
  if(q===other)return '';
  const a=p,b=other.plan,diff=[];
  if(a.span!==b.span)diff.push('a '+dim(a.span)+' wing');
  if(a.count!==b.count)diff.push(a.count+' servos instead of '+b.count);
  if(a.servo!==b.servo)diff.push((a.servo==='metal'?'metal':'plastic')+' servo gears');
  if(a.pack!==b.pack)diff.push(stock[a.pack][0]);
  if(a.motor!==b.motor)diff.push(stock[a.motor][0]);
  if(a.esc!==b.esc)diff.push(stock[a.esc][0]);
  if(a.skin!==b.skin)diff.push(sheetName(a)+(a.skin==='board'?' by the sheet':' in a pack'));
  if(a.spar!==b.spar)diff.push(sparName(a)+' spars');
  if(a.radio!==b.radio)diff.push(stock[a.radio][0]);
  if(!diff.length)diff.push('a '+dim(a.chord)+' chord');
  return '<p class="difference"><b>'+money(Math.abs(q.total-other.total))+
   (q.total>other.total?' more':' less')+' than '+other.label+'</b> · '+diff.slice(0,3).join(' · ')+'</p>'
 };
 const caption=p.cargo?q.label:q===top?'AI match':q.label;
 const header=over?'Minimum estimate':caption+' · '+Math.floor(q.total/o.budget*100)+'% of budget';
 const line=(index,title,str)=>'<div class="kit-row"><div><span>'+title+'</span><b>'+str+'</b></div><strong>'+money(q.groups[index].cost)+'</strong></div>';
 const radio=q.groups[2].lines[0].owned?'Your radio and receiver':stock[p.radio][0];
 return (over?'':'<div class="match-choices '+(p.cargo?.flight?'layouts17':'')+'" role="group" aria-label="Compare builds">'+choices.map((x,i)=>
  '<button data-match="'+i+'" aria-pressed="'+(x===q)+'"><span>'+x.label+'</span>'+(p.cargo?'<b>'+ballText(x.plan.cargo.balls)+'</b>':'')+'<b>'+money(x.total)+'</b></button>').join('')+'</div>')+
  (p.cargo?.flight?conceptPanel(q,top,over,o):(p.cargo?cargoSummary(q,top,over):'')+overview(q,over,header))+
  '<div class="kit">'+line(0,'Electronics',stock[p.motor][0]+' · '+stock[p.esc][0]+' · '+stock[p.pack][0]+' · '+p.count+' × '+(p.servo==='metal'?'MG90S':'SG90')+' · '+stock[p.prop][0])+
  line(1,'Materials',p.sheets+' sheets of 5 mm '+sheetName(p)+' · '+sparName(p)+' reinforcement'+(p.brace?' · plywood joint':''))+
  line(2,'Radio &amp; charging',radio+' · '+(q.groups[2].lines[2].owned?'Your charger':stock[p.charger||'charge'][0]))+'</div>'+
  powerPanel(q)+(over||p.cargo?'':compare())+
  (!p.cargo&&q===top&&!over&&q.remaining>o.budget*.08?'<p class="hint">This match leaves room for incidental costs. Spending the full budget may mean a weaker match for your preferences.</p>':'')+
  (over&&!o.prices.board&&p.skin==='foam5'?'<button id="sheet-price" class="textblue">Have a local price per Depron sheet?</button>':'')
}
function overview(q,over,header){
 const p=q.plan,f=sizePlan(q);

 return `<div class="bestplan">
 ${drawing(f,p)}
 <div><div class="eyebrow ${over?'short':''}">${header}</div>
 <h3>${dim(f.span)} span</h3>
 <div class="planfacts"><span>Chord <b>${dim(f.chord)}</b></span><span>Body <b>${dim(f.length)}</b></span></div>
 <div class="balancespot">Initial CG ${nice(f.target,'dim',imperial?3:2)} behind leading edge</div></div></div>
`
}
function learningInfo(q,choices){
 return '<div class="learning"><h3>How AI match works</h3><p>Compared '+q.count.toLocaleString('en-IN')+' affordable cost '+(q.count===1?'option':'options')+'. A small ranking model runs on your device. It starts with synthetic comparison examples and learns from choices you explicitly save here. Preference training saves only the model weights.</p>'+
  (choices.length>1?'<button class="textblue" id="learn-pick">Prefer builds like this</button>':'')+
  '<button class="textblue" id="clear-pick">Reset preferences</button><small id="learn-message" role="status"></small></div>'
}
function whyBuild(q,o){
 const p=q.plan,f=sizePlan(q);
 if(p.cargo)return `<h3>How capacity is ranked</h3>
 <p>For each layout, Wingform compares whole 45 g balls that fit the internal tray and the remaining mass allowance. Wing loading, electrical limits, control torque, battery clearance and gear are checked before ranking. The search samples 10 mm span steps, your exact cap and approximately 5 mm chord steps within each layout.</p>
 <p>Most balls wins. Ties favor published motor data, then lower cost, then greater mass margin. Costs include the tray, reserve and entered fees. Golf balls and extra equipment are excluded from cost.</p>
 ${row('Wing loading',load(f.loading))}${row('Aspect ratio',number(f.ar,2))}${row('Loaded stall estimate',speed(f.stall))}
 ${row('Structure including tray',weight(p.structure))}${row('Power, battery and controls',weight(p.base))}${row('Landing gear',weight(p.gear==='gear'?76:49))}${row('Extra fixed mass',weight(p.cargo.extra))}
 ${o.shape?.mass?row('Analyzer empty mass floor',weight(o.shape.mass)):''}
 ${cargoDetails(q)}`;
 return `<h3>How this design was chosen</h3>
 <p>${o.shape?'Using your analyzer span, chord and body length. Tail, wing position and equipment are recalculated.':o.exact?'The span is fixed at '+dim(o.limit)+'.':'The search checks 10 mm span steps'+(o.limit?' and your maximum of '+dim(o.limit):'')+'.'} The planner checks proportions, tail volume, loading, battery space and control loads before ranking. Each half-wing needs a continuous spar. Current stock is 1 m per panel.</p>
 <p>${q.remaining<0?'The cheapest workable estimate is shown because your budget is below the minimum.':'AI match balances closeness to budget with the trainer score, wing loading, servos and reinforcement. Closest cost uses the highest available total under your limit, including an exact match. Spend less looks for a cheaper build with a strong trainer score. Identical results appear once.'}</p>
 ${row('Aspect ratio',number(f.ar,2))}${row('Wing loading',load(f.loading))}${row('Estimated stall speed',speed(f.stall))}
 <h3>Weight estimate</h3>
 ${row('Foam, spar and hardware',weight(p.structure))}${row('Power system, controls and wiring',weight(p.base))+row('Battery included above',weight(batteries[p.pack].g))}${row('Landing gear',weight(p.gear==='gear'?76:49))}${row('Extra payload',weight(p.payload))}${o.shape?.mass?row('Analyzer mass before extra payload',weight(o.shape.mass)):''}${row('Loaded weight, rounded up',weight(p.mass))}
 <p>Foam use is about ${number(p.foam,2)} m² before a 22% cutting allowance. This needs about ${p.sheets} sheets. Check the cutting layout before buying. Mass assumes 150 g/m² for EPP or 180 g/m² for Depron.</p>
 <h3>What if the weight changes?</h3>
 <p>At 10% above the estimate, wing loading rises to ${load(f.loading*1.1)} and estimated stall speed to ${speed(f.stall*Math.sqrt(1.1))}. This is a sensitivity check. Verify your finished weight, battery fit and actual CG.</p>
 <h3>Equipment assumptions</h3>
 <p>${p.count===3?'One central servo drives both ailerons.':'Two servos operate the ailerons via a Y-lead.'} The other two operate the rudder and elevator. ${p.spar==='tube'?'Carbon supports the wing.':'The pine spar allowance uses one-metre stock.'} ${p.brace?'Plan for a braced joint between the two wing panels.':''}</p>
 <p>Electronics are screened as a set. The motor score considers power per loaded mass and prop diameter relative to span. AI match prioritizes a documented prop test when one fits your constraints and budget. Other options may have less evidence. Open Power checks to see the margins and missing measurements.</p>
 <p>Extra money may leave the design unchanged because parts come in discrete sizes. The results only cover this parts library and its assumptions. The app cannot verify flight or structural safety.</p>`
}
const clock=ms=>new Date(ms).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function shopLink(id){
 const s=offers[id];
 return s?`<a href="${s.url}" target="_blank" rel="noopener" aria-label="Open ${escape(stock[id][0])} at ${storeName(id)}">${storeName(id)} ↗</a>`:''
}
function proof(id,rates){
 const v=rates?.[id];
 if(v==='alternate')return '<span class="estimated">Estimate · sold out at listed shop, find another supplier</span>';
 if(v==='unverified')return '<span class="estimated">Estimate · price and stock unverified</span>';
 if(v==='local')return '<span class="estimated">Estimate · check local single-sheet price</span>';
 if(Number.isFinite(v)&&offers[id])return `<span class="quoted">${shopLink(id)} · ${clock(v)}</span>`;
 return v==='manual'?'<span class="quoted">Your price</span>':'<span class="estimated">Estimate · edit locally</span>'
}
function coverage(q,rates){
 let live=0,other=0,manual=0;
 for(const r of q.groups.flatMap(g=>g.lines)){
  if(Number.isFinite(rates?.[r.id]))live+=r.amount;
  else if(rates?.[r.id]==='manual')manual+=r.amount;else other+=r.amount
 }
 return {live,other,manual}
}
function ledger(q,rates){
 const a=coverage(q,rates);
 return [a.live?'Store prices '+money(a.live):'',a.other?'Estimates '+money(a.other):'',a.manual?'Your prices '+money(a.manual):''].filter(Boolean).join(' · ')
}
function catalogView(opt,offline){
 const base=resolved({...opt,prices:{}},offline);
 return catalog.map(([group,keys])=>`<h3>${group}</h3>`+keys.map(k=>{
  const item=feed.items[k],current=fresh(k),manual=opt.prices[k];
  const status=k==='board'&&!offline&&!manual?'Check local price':!offers[k]?'Local supply':offline?'Offline':!current?(feed.failed.has(k)?'Check failed':'Not checked'):item.status==='out'?'Unavailable':'In stock';
  return `<div class="rate-row"><div><b>${escape(stock[k][0])}</b><small>${shopLink(k)} ${offers[k]?'· ':''}${status}${item&&!offline?' · '+clock(item.at):''}</small></div><div>${manual?money(manual):k==='board'&&!offline?money(stock.board[1]):offline||!offers[k]?money(base.prices[k]??stock[k][1]):current&&item.status==='ok'?money(item.price):item?.status==='out'?'—':money(resolved(opt,true).prices[k]??stock[k][1])}<small>${manual?'Your price':k==='board'&&!offline?'Local estimate':offline||!offers[k]?'Estimate':current&&item.status==='ok'?'Store':item?.status==='out'?'Excluded':'Estimate'}</small></div></div>`
 }).join('')).join('')
}
let redrawMarkets=null;
function runCheck(){
 checkStores(()=>redrawMarkets?.())
}
function marketInfo(offline){
 const ids=Object.keys(offers);
 const valid=ids.filter(k=>fresh(k)&&feed.items[k].status==='ok'),outs=ids.filter(k=>fresh(k)&&feed.items[k].status==='out');
 const stamp=valid.length?clock(Math.min(...valid.map(k=>feed.items[k].at))):'';
 const left=ids.length-valid.length-outs.length;
 return offline?'Using estimated costs and your own quotes':feed.busy?'Checking retailers… '+feed.done+' / '+feed.total:valid.length?
 valid.length+' prices · '+stamp+(outs.length?' · '+outs.length+' unavailable':'')+(left?' · '+left+' unchecked':''):'Stores unavailable · using estimates'
}
function priceNote(q,priced,mode){
 const {estimated,checked,absent,local}=estimatesUsed(q,priced.rates);
 const notes=[];
 if(!offers[q.plan.motor]&&!q.groups[0].lines[0].owned&&!priced.rates[q.plan.motor])notes.push('Motor price is a local estimate. Enter a supplier quote under Edit prices.');
 if(mode==='preview')notes.push('Preview using estimates while stores respond. Prices and parts may change.');
 if(absent.length)notes.push('Find another supplier for '+absent.map(x=>escape(x.title)).join(', ')+'. The listed shop has no stock. These costs are estimates.');
 if(estimated.length)notes.push(checked.length?
  'Using '+checked.length+' store prices and estimates for '+estimated.length+' unchecked '+(estimated.length===1?'item':'items')+'.':
  'Store prices could not be verified. This plan uses estimates and any prices you entered.');
 if(local)notes.push('Individual Depron sheets are estimated at '+money(priced.prices.board)+' each. Confirm the local price.');
 return notes.length?'<div class="price-note" role="status">'+notes.join(' ')+'</div>':'';
}
function ifOwned(q,priced){
 const items=ownershipExamples(q,priced);
 if(!items.length)return '';
 return '<div class="reuse"><b>If you already have compatible equipment</b>'+
  items.map(x=>'<div><span>'+x.name+'</span><strong>'+money(x.total)+' total</strong></div>').join('')+
  '<small>Each row shows one change to this build. Tick what you have above to recalculate.</small></div>'
}
function openBudget(){
 const opt=readDraft();let tab=0,offline=location.protocol==='file:';
 function open(){
  modal('Budget planner',`<div class="goals" role="group" aria-label="Planner objective">
   <button id="goal-trainer" aria-pressed="${opt.goal==='trainer'}">Trainer</button>
   <button id="goal-cargo" aria-pressed="${opt.goal==='cargo'}">Max golf balls</button>
  </div>
  <div class="budget-fields">
  <div><label for="limit">Build budget (INR)</label><div class="cash"><span>₹</span><input id="limit" inputmode="numeric" type="text" autocomplete="off" value="${opt.budget}"></div></div>
  <div><label for="reserve">Reserve</label><select id="reserve" class="textinput">${[0,5,10,15,20].map(n=>`<option value="${n}" ${opt.reserve===n?'selected':''}>${n}%</option>`).join('')}</select></div></div>
  <div class="span-options">
   <div><label for="maxwing">Max wingspan (mm)</label><input id="maxwing" class="textinput" type="text" inputmode="numeric" placeholder="No limit" value="${opt.limit??''}"></div>
   <div><label class="fit-toggle"><input type="checkbox" id="exact-span" ${opt.exact?'checked':''}>Exact span</label>
   <button type="button" id="copy-wing" class="textblue">Use analyzer wing</button></div>
  </div>
  <p id="span-note" class="hint"></p>
  <div class="rules" id="cargo-rules" ${opt.goal==='cargo'?'':'hidden'}>
   <label for="rules">Competition</label>
   <select class="textinput" id="rules"><option value="techfest">Techfest · your rules</option><option value="open" ${opt.event==='open'?'selected':''}>Open · equipment limits only</option></select>
   <p class="hint" id="event-note"></p>
   <div class="limits model-options">
   <div><label for="layout-mode">Single motor</label>
   <select class="textinput" id="layout-mode"><option value="explore">5 layouts</option><option value="classic" ${opt.explore?'':'selected'}>Classic 3</option></select></div>
   <div id="bench-field"><label for="ball-goal">Target balls</label><input id="ball-goal" class="textinput" type="text" inputmode="numeric" placeholder="Optional" value="${opt.benchmark||''}"></div></div>
   <p class="hint" id="mode-hint"></p>
  </div>
  <div class="market"><div><b id="price-status"></b><small id="feed-caption"></small></div><button class="secondary" id="refresh-rates">${icon('RotateCcw')} Refresh</button></div>
  <div class="cash-options"><button class="textblue" id="sources">All prices</button><button class="textblue" id="mode"></button></div>
  <div class="quickpick"><label><input type="checkbox" data-own="radioSet">I have a radio + receiver</label><label><input type="checkbox" data-own="charge">I have a charger</label></div>
  <details id="constraints" ${opt.payload||opt.extras||opt.motor||opt.benchOnly?'open':''}><summary>Motor, payload &amp; shipping</summary>
   <label for="motor-pick">Motor preference</label>
   <select id="motor-pick" class="textinput"><option value="">Automatic · match the build</option>${Object.entries(motors).map(([id,m])=>`<option value="${id}" ${opt.motor===id?'selected':''}>${stock[id][0]}${m.gf?'':' · verify'}</option>`).join('')}</select>
   <label class="fit-toggle"><input type="checkbox" id="bench-only" ${opt.benchOnly?'checked':''}>Only motors with published test data</label>
   <label for="extra"><span id="extra-label">Added payload (g, cost excluded)</span></label><input id="extra" class="textinput" type="text" inputmode="numeric" value="${opt.payload}">
   <label for="delivery">Shipping and any extra GST (₹)</label><input id="delivery" class="textinput" type="text" inputmode="numeric" value="${opt.extras}">
  </details>
  <div id="recommend"></div>`,'<div id="cash-left" aria-live="polite"></div>'+ok('Use in analyzer','use-build'),true);
  dialog.classList.add('planner');
  const panel=$('price-status');
  const renderInfo=()=>{
   panel.textContent=offline?'Offline estimates':feed.busy?'Checking prices':Object.keys(offers).some(k=>fresh(k)&&feed.items[k].status==='ok')?'Store price check':'Estimated prices';
   $('feed-caption').textContent=marketInfo(offline);
   $('mode').textContent=offline?'Use online prices':'Use offline estimates';
   $('refresh-rates').disabled=feed.busy||location.protocol==='file:';
   $('mode').disabled=location.protocol==='file:';
   $('sources').disabled=feed.busy&&!offline
  };
  redrawMarkets=()=>{
   if($('price-status')!==panel||!dialog.open)return;
   renderInfo();
   if(!offline&&(!feed.busy||!feed.done))draw()
  };
  $('refresh-rates').onclick=()=>{offline=false;runCheck()};
  $('mode').onclick=()=>{offline=!offline;renderInfo();if(!offline&&needsCheck())runCheck();else draw()};
  $('sources').onclick=()=>{
   modal('Price sources',`<p class="hint">Each check requests the listed product pages from your device. It sends no design or budget details. In-stock INR quotes are valid here for 30 minutes. Shipping and any extra GST must be entered separately.</p>
   <p class="hint">If a store does not respond, the planner can fill the gap with an estimate. Sold-out listings are excluded. A plan needing another supplier is labelled separately. Local quotes override the listed prices. Store links open in your browser.</p>${catalogView(opt,offline)}`,
   '<button class="secondary" id="editall">Edit prices</button>'+ok('Back'),true);
   $('editall').onclick=()=>priceEditor(opt,null,open,offline);$('accept').onclick=open
  };
  for(const id of ['limit','maxwing','extra','delivery']){
   $(id).onfocus=e=>e.target.select();$(id).oninput=draw
  }
  $('ball-goal').oninput=()=>draw();
  $('layout-mode').onchange=()=>{opt.explore=$('layout-mode').value==='explore';tab=0;draw()};
  $('goal-trainer').onclick=()=>{opt.goal='trainer';tab=0;draw()};
  $('goal-cargo').onclick=()=>{opt.goal='cargo';tab=0;draw()};
  $('rules').onchange=()=>{opt.event=$('rules').value;draw()};
  $('maxwing').oninput=()=>{opt.shape=null;draw()};
  $('exact-span').onchange=()=>{opt.shape=null;draw()};
  $('copy-wing').onclick=()=>{
   if(opt.shape){opt.shape=null;$('exact-span').checked=false;$('maxwing').value=''}
   else{
    $('maxwing').value=String(d.span);$('exact-span').checked=true;
    opt.shape={length:d.length,chord:d.chord,mass:state.sampleMass&&!state.parts?0:d.mass}
   }
   draw()
  };
  $('motor-pick').onchange=()=>{opt.motor=$('motor-pick').value;draw()};
  const syncMotor=()=>{
   opt.benchOnly=$('bench-only').checked;
   for(const el of $('motor-pick').options)el.disabled=!!(el.value&&opt.benchOnly&&!motors[el.value].gf);
   if(opt.benchOnly&&opt.motor&&!motors[opt.motor].gf)opt.motor=$('motor-pick').value=''
  };
  syncMotor();$('bench-only').onchange=()=>{syncMotor();draw()};
  $('reserve').onchange=()=>{opt.reserve=Number($('reserve').value);draw()};
  dialog.querySelectorAll('.quickpick input').forEach(el=>{
   el.checked=!!opt.owned[el.dataset.own];
   el.onchange=()=>{opt.owned[el.dataset.own]=el.checked;draw()}
  });
  renderInfo();
  if(!offline&&needsCheck())runCheck();else draw()
 }
 function draw(index=0){
  const choice=Number.isInteger(index)?index:0;
  const cargo=opt.goal==='cargo',comp=cargo&&opt.event==='techfest';
  $('goal-trainer').setAttribute('aria-pressed',!cargo);
  $('goal-cargo').setAttribute('aria-pressed',cargo);
  $('cargo-rules').hidden=!cargo;
  $('bench-field').hidden=!opt.explore;
  $('mode-hint').textContent=opt.explore?'Lift and drag model · Target is for comparison only.':'Original three layouts with trainer limits.';
  $('extra-label').textContent=cargo?'Extra fixed weight, excluding balls (g)':'Added payload (g, cost excluded)';
  $('event-note').textContent=comp?'45 g per ball · 1,200 mm span · 1,000 g empty · 13 in prop · thrust ≤ empty weight. Verify event rules.':'45 g per ball · 43 mm diameter · no event cap. Uses your span and the available hardware.';
  const n=inputMoney($('limit').value),target=$('recommend'),apply=$('use-build');
  const capText=$('maxwing').value.trim(),loadText=$('extra').value.trim();
  const cap=opt.shape?Number(capText):/^[0-9,]+$/.test(capText)?inputMoney(capText,Number.MAX_SAFE_INTEGER):null;
  opt.exact=$('exact-span').checked;
  $('copy-wing').textContent=opt.shape?'Clear analyzer wing':'Use analyzer wing';
  $('span-note').textContent=opt.shape?'Using '+dim(cap)+' × '+dim(opt.shape.chord)+' wing and '+dim(opt.shape.length)+' body. '+(opt.shape.mass?'Mass before extra payload ≥ '+weight(opt.shape.mass)+'. ':'')+'Tail, wing position and mass are recalculated.':cap>2000?'Your maximum is saved. Available spars cover 1 m per wing panel.':opt.exact?'Only this wingspan will be considered.':'';
  if(cargo&&opt.shape)$('span-note').textContent+=' Use the empty mass without balls.';
  if(comp&&cap>1200&&!opt.exact)$('span-note').textContent='Techfest limits the search to 1,200 mm. Choose Open to use your full maximum.';
  $('span-note').hidden=!$('span-note').textContent;
  const payload=loadText===''?0:/^[0-9]+$/.test(loadText)?Number(loadText):Infinity;
  apply.disabled=true;apply.onclick=null;apply.textContent='Use in analyzer';
  function warn(msg){
   $('cash-left').textContent='No estimate';
   target.innerHTML=`<p role="alert" class="short">${msg}</p>`
  }
  if(cargo&&opt.explore){
   const v=$('ball-goal').value.trim();
   if(v&&(!/^[0-9]+$/.test(v)||!Number.isSafeInteger(Number(v)*45)))return warn('Enter a whole ball count or leave the comparison blank.');
   opt.benchmark=Number(v);
  }
  if(!n)return warn('Enter a whole amount between ₹1 and ₹99,99,999.');
  if(!cap&&(capText||opt.exact))return warn('Enter a positive whole wingspan in mm or turn off Exact span and leave it blank.');
  if(!Number.isSafeInteger(payload))return warn('Enter a nonnegative whole weight in grams.');
  opt.budget=n;opt.limit=cap;opt.payload=payload;
  if(cargo&&payload)$('event-note').textContent+=' Includes '+weight(payload)+' of extra fixed weight.';
  const extras=$('delivery').value.trim();
  if(!/^[0-9]{0,6}$/.test(extras))return warn('Enter extra charges as whole rupees up to ₹9,99,999.');
  opt.extras=Number(extras);storeDraft(opt);
  if(comp&&opt.exact&&cap>1200)return warn('Your exact span exceeds the Techfest limit. Choose Open or turn off Exact span.');
  if(comp&&payload>=1000)return warn('Extra fixed weight alone reaches the event empty mass limit. Enter only equipment beyond the proposed build.');
  const {priced,choices,mode}=planBudget(opt,offline);
  const q=choices[choice]||choices[0];
  if(!q){
   if(opt.exact&&cap>2000)return warn('That exact span needs longer spars or a separately engineered joint. Current stock is 1 m per panel. Turn off Exact span to compare smaller wings.');
   if(cargo&&opt.explore&&comp&&opt.motor==='lift')return warn('The selected motor’s reference thrust exceeds the Techfest empty-mass limit. Choose Automatic or another motor.');
   if(cargo)return warn('No layout passed this screen with one 45 g ball. '+(opt.motor?'Try Automatic motor selection. ':'')+(opt.shape?'Clear the analyzer wing to search other layouts. ':'')+(comp?'Review the event limits and extra fixed weight. ':'Check wing size and fixed weight. ')+'More budget alone cannot resolve this.');
   return warn('No matching trainer in this catalogue. '+(opt.motor?'Try Automatic under Motor, payload &amp; shipping. ':'')+(opt.shape?'Check your wing proportions and loaded mass or clear the analyzer wing. ':opt.exact?'Turn off Exact span or review the payload. ':'Try a larger maximum or reduce payload. ')+'The budget alone cannot fix a physical mismatch.')
  }
  const p=q.plan,over=q.remaining<0;
  const status=over?(cargo?'0 balls · ':'')+money(-q.remaining)+' short':q.remaining===0?'Exact fit':money(q.remaining)+' left';
  $('cash-left').innerHTML=`<b>${money(q.total)}</b><small class="${over?'short':'under'}">${status}</small>`;
  apply.disabled=over;
  apply.textContent=over?'Over budget':'Use in analyzer';
  if(!over&&p.cargo?.flight)apply.textContent='Design report';
  const note=priceNote(q,priced,mode);
  target.innerHTML=`${over?'<p class="short budget-alert">Lowest build '+money(q.total)+' · '+money(-q.remaining)+' over budget</p>':''}
   ${matchPanel(choices,q,opt)}
   <details id="motor-compare"><summary>Compare motor options</summary><div id="motor-results"></div></details>
   ${note}
   ${ifOwned(q,priced)}
   <div class="spend" aria-hidden="true">${[...q.groups.map(g=>g.cost),q.buffer+q.extras].map(v=>`<i style="width:${v/Math.max(n,q.total)*100}%"></i>`).join('')}</div>
   <p class="hint">${money(q.subtotal)} in parts + ${money(q.buffer)} reserve${q.extras?" + "+money(q.extras)+" fees":""} · <b class="${over?'short':'under'}">${status}</b></p>
   <p class="hint breakdown">${ledger(q,priced.rates)}<br>${q.extras?'Extra charges included as entered.':'Shipping and extra GST excluded. Add them above.'}</p>
   <div class="tabs">${['Parts & costs','Dimensions','Why this build'].map((s,i)=>`<button data-section="${i}">${s}</button>`).join('')}</div>
   <div id="cost-detail"></div>${costNotes()}`;
  if(p.cargo){
   const checkActual=()=>{
    const empty=Number($('real-empty').value),thrust=Number($('real-thrust').value);
    const outcome=p.cargo.flight?revised(p,empty,thrust,1,$('real-gross').value?Number($('real-gross').value):Infinity):recheck(p.cargo,empty,thrust);
    $('real-result').textContent=!outcome?'Enter two positive measurements.':outcome.issue||
     'Revised estimate · '+ballText(outcome.balls)+' ('+outcome.balls*ballGrams+' g). Verify balance, current, strength and retention.'
   };
   if($('real-gross'))$('real-gross').oninput=checkActual;
   $('real-empty').oninput=checkActual;$('real-thrust').oninput=checkActual
  }
  const comparison=$('motor-compare');
  comparison.ontoggle=()=>{
   if(!comparison.open||comparison.dataset.ready||!comparison.isConnected)return;
   comparison.dataset.ready='1';
   const list=$('motor-results');
   list.innerHTML='<p class="hint">Best build for each motor using your constraints. Span and parts can change. Select a row to use it. Totals can include estimates.</p>'+
    Object.entries(motors).filter(([,m])=>!opt.benchOnly||m.gf).map(([id,m])=>{
     const pick=planBudget({...opt,motor:id},offline).choices[0];
     const hint=pick?(pick.plan.cargo?ballText(pick.plan.cargo.balls)+' · ':'')+dim(pick.plan.span)+' · '+weight(pick.plan.mass)+' · '+stock[m.prop][0]+' · '+(m.gf?'Test data':'Verify thrust'):'No fit with these constraints';
     return `<button type="button" data-motor="${id}" ${pick?'':'disabled'}><span>${stock[id][0]}<small>${hint}</small></span><b>${pick?money(pick.total):'—'}${pick?.remaining<0?'<small class="short">Over budget</small>':''}</b></button>`
    }).join('')+'<button type="button" data-motor="" class="textblue">Return to automatic matching</button>';
   list.querySelectorAll('[data-motor]').forEach(el=>el.onclick=()=>{
    opt.motor=$('motor-pick').value=el.dataset.motor;$('constraints').open=!!opt.motor;
    draw();$('recommend').scrollIntoView({block:'start'})
   })
  };
  target.querySelectorAll('[data-match]').forEach(el=>el.onclick=()=>{
   const y=dialog.scrollTop;draw(Number(el.dataset.match));dialog.scrollTop=y;
   target.querySelector('[aria-pressed="true"][data-match]')?.focus({preventScroll:true})
  });
  if($('sheet-price'))$('sheet-price').onclick=()=>priceEditor(opt,q,()=>open(),offline,true);
  const show=()=>{
   target.querySelectorAll('[data-section]').forEach(b=>{
    const on=tab===Number(b.dataset.section);b.classList.toggle('current',on);b.setAttribute('aria-pressed',on);
    b.onclick=()=>{tab=Number(b.dataset.section);show()}
   });
   $('cost-detail').innerHTML=tab===2?(p.cargo?.flight?conceptModel(p):whyBuild(q,opt)):tab===1?(p.cargo?.flight?conceptDims(p):cutList(q)):costLines(q,priced.rates);
   if(tab===2&&!over&&!p.cargo){
    $('cost-detail').insertAdjacentHTML('afterbegin',learningInfo(q,choices));
    if($('learn-pick'))$('learn-pick').onclick=()=>{
     const ok=learnChoice(q.features,choices.map(x=>x.features));
     $('learn-pick').disabled=ok;
     $('learn-message').textContent=ok?'Preference saved. It applies on the next search.':'Storage unavailable. Please enable local storage.'
    };
    $('clear-pick').onclick=()=>{
     const ok=resetPreferences();
     if($('learn-pick'))$('learn-pick').disabled=false;
     $('learn-message').textContent=ok?'Default preferences restored for the next search.':'Storage unavailable.'
    }
   }
   if(tab===0){
    $('prices').onclick=()=>priceEditor(opt,q,open,offline);
    if(Object.values(opt.owned).some(Boolean)||Object.values(opt.quantities).some(Boolean)){
     $('cost-detail').insertAdjacentHTML('beforeend','<button id="uncheck" class="textblue build-caution">Clear all owned items</button>');
     $('uncheck').onclick=()=>{opt.owned={};opt.quantities={};open()}
    }
    target.querySelectorAll('[data-own]').forEach(el=>{
     const key=el.dataset.own;
     el.onchange=()=>{
      if(key==='radioSet'||key==='charge'){
       opt.owned[key]=el.checked;
       dialog.querySelector('.quickpick [data-own="'+key+'"]').checked=el.checked
      }else{
       delete opt.owned[key];
       if(el.checked)opt.quantities[key]=Number(el.dataset.units);else delete opt.quantities[key]
      }
      const y=dialog.scrollTop;draw();dialog.scrollTop=y
     }
    })
   }
  };
  show();
  const expired=()=>!offline&&Object.keys(priced.rates).some(k=>Number.isFinite(priced.rates[k])&&(!fresh(k)||feed.items[k].at!==priced.rates[k]));
  apply.onclick=()=>{
   if(over)return;
   if(expired()){runCheck();return}
   if(p.cargo?.flight){
    const html=`<h2>${p.name} · ${ballText(p.cargo.balls)}</h2>
     <p>Single motor · Estimated concept · Flight unverified</p>${layoutGraphic(p)}
     ${row('Budget',money(opt.budget))}${row('Total',money(q.total))}<p>${ledger(q,priced.rates)}</p>${note}
     ${conceptDims(p)}${conceptModel(p)}${powerPanel(q,true)}
     ${q.groups.map(g=>'<h3>'+g.name+'</h3>'+g.lines.map(r=>row(r.qty+' × '+r.title,r.owned?'Owned':money(r.amount))).join('')).join('')}
     ${row('Reserve',money(q.buffer))}${row('Shipping and extra tax',money(q.extras))}`;
    const report=()=>{
     modal('Design report',html,'<button class="secondary" id="return-plan">Back</button>'+ok('Print / PDF','print-concept'),true);
     $('return-plan').onclick=()=>{open();draw(choice)};
     $('print-concept').onclick=()=>{
      $('print-area').innerHTML=html;
      close();window.print();report()
     }
    };
    report();return
   }
   modal('Load '+p.name+'?',`<p>This replaces unsaved measurements and component positions. Your saved designs stay available.</p>
    ${p.cargo?row('Golf balls included',ballText(p.cargo.balls)+' · '+weight(p.payload)):''}${row('Wing',dim(p.span)+' × '+dim(p.chord))}${row('Fuselage length',dim(p.length))}${row('Estimated loaded weight',weight(p.mass))}${row('Estimated cost',money(q.total))}
    ${note}<p class="hint build-caution">Add the actual loaded weight, balance and thrust before relying on the checks. Save the design to keep the cost sheet.</p>`,
    '<button class="secondary" id="return-plan">Back</button>'+ok('Load design'));
   $('return-plan').onclick=()=>{open();if(offline||!feed.busy)draw(choice)};
   $('accept').onclick=()=>{if(expired()){open();return}close();resetModel({...airframe(q),build:snapshot(q,opt,priced)});notify(p.name+' loaded · Budget in Full report')}
  }
 }
 open()
}
$('budget').onclick=openBudget;
setInterval(()=>{
 if(dialog.open&&$('price-status')&&Object.values(feed.items).some(v=>Date.now()-v.at<31*60*1000)&&needsCheck()&&$('mode').textContent==='Use offline estimates'&&!document.hidden)runCheck()
},60000);
