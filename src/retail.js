export const sources={
 "slow": {
  "url": "https://www.flyrobo.in/a2212_1000kv_brushless_motor_for_rc_airplane",
  "sku": "81",
  "index": 0
 },
 "medESC": {
  "url": "https://fioparts.com/products/hobbywing-skywalker-30a-v2-fixed-wing-esc",
  "sku": "HW-SKYWALKER-30A-V2",
  "index": 1
 },
 "pack1": {
  "url": "https://robokits.co.in/batteries-chargers/drone-batteries/genx-power-premium-lipo-battery/genxpower-11.1v-lipo-batteries/genx-11.1v-3s-1000mah-35c-70c-premium-lipo-lithium-polymer-battery",
  "sku": "RKI-4887",
  "index": 2
 },
 "servo": {
  "url": "https://rees52.com/products/sg90-9g-micro-servo-motor-180-degree-rotation",
  "sku": "MR001",
  "index": 3
 },
 "pineKit": {
  "url": "https://www.vortex-rc.com/product/pine-sticks-5-pcs/",
  "sku": "Pine04",
  "index": 4
 },
 "basic": {
  "url": "https://rees52.com/products/flysky-fs-i4x-4ch-transmitter-fs-a6-receiver-2-4ghz-afhds-r-c-radio-transmitter",
  "sku": "RS3048/RS9482",
  "index": 5
 },
 "prop9": {
  "url": "https://aeromodellingtutor.in/products/propeller-electric-9050",
  "sku": "/products/propeller-electric-9050#product",
  "index": 6
 },
 "foam5": {
  "url": "https://stemvolt.in/product/depron-sheet-1000mm-x-500mm-5mm/",
  "sku": "DRN-RC012",
  "index": 7
 },
 "fast": {
  "url": "https://www.flyrobo.in/a2212_1400kv_brushless_motor_for_rc_airplane",
  "sku": "82",
  "index": 8
 },
 "prop86": {
  "url": "https://fioparts.com/products/gemfan-8060-8x6-glass-fiber-nylon-electric-propeller",
  "sku": "GF-8060E-2P-CCW",
  "index": 9
 },
 "pack2": {
  "url": "https://robokits.co.in/batteries-chargers/drone-batteries/genx-power-premium-lipo-battery/genxpower-11.1v-lipo-batteries/genx-11.1v-3s-2200mah-40c-80c-premium-lipo-lithium-polymer-battery",
  "sku": "RKI-4889",
  "index": 10
 },
 "tube": {
  "url": "https://www.vortex-rc.com/product/carbon-fiber-fibr-pultruded-tube-2-pcs-6mm-x-4mm-1000mm/",
  "sku": "CF-007",
  "index": 11
 },
 "compactRadio": {
  "url": "https://www.flyrobo.in/flysky-fs-ct6b-2.4g-6ch-radio-set-system-with-rx-fs-r6b-receiver",
  "sku": "160",
  "index": 12
 },
 "largeESC": {
  "url": "https://fioparts.com/products/hobbywing-skywalker-40a-v2-fixed-wing-esc",
  "sku": "HW-SKYWALKER-40A-V2",
  "index": 13
 },
 "metal": {
  "url": "https://www.flyrobo.in/mg90s_metal_gear_micro_servo_for_rc_model",
  "sku": "31",
  "index": 14
 },
 "pack15": {
  "url": "https://fioparts.com/products/cnhl-black-series-v2-1500mah-3s-130c-lipo-battery",
  "sku": "CNHL-BLACKV2-1500MAH-3S",
  "index": 15
 },
 "epp": {
  "url": "https://www.vortex-rc.com/product/5mm-epp-foam-sheets-1000x600-mm-white-30g-l/",
  "sku": "EPP2-1000x600",
  "index": 16
 },
 "splitter": {
  "url": "https://www.flyrobo.in/1jr-male-2-futaba-female-y-type-servo-extension-wire-30cm",
  "sku": "1925",
  "index": 17
 },
 "radio": {
  "url": "https://www.flyrobo.in/flysky-fs-i6-2.4g-6ch-afhds-transmitter-with-fs-ia6b-receiver-for-rc-fpv-drone",
  "sku": "201",
  "index": 18
 },
 "charge": {
  "url": "https://www.flyrobo.in/imax-b3-lipo-balance-charger-for-2-3-cell-lipo-battery",
  "sku": "194",
  "index": 19
 },
 "bonka": {
  "url": "https://www.flyrobo.in/11.1v-2200mah-35c-3s1p-bonka-lipo-battery-bonka-high-capacity-lipo-battery",
  "sku": "2536",
  "index": 20
 },
 "smallDrive": {
  "url": "https://www.flyrobo.in/SimonK_30A_2-3S_Brushless_ESC_For_RC",
  "sku": "85",
  "index": 21
 },
 "strongKit": {
  "url": "https://www.vortex-rc.com/product/pine-sticks-5-pcs/",
  "sku": "Pine07",
  "index": 4
 },
 "aa": {
  "sku": "2224",
  "url": "https://www.flyrobo.in/nippo-gold-aa-battery-3dg",
  "index": 22
 },
 "plySheet": {
  "sku": "PLY-002-B",
  "url": "https://www.vortex-rc.com/product/3mm-aeroply-sheets/",
  "index": 23
 }
};

const seconds=1000;
export const maxAge=30*60*seconds;
const cache='wingform-shop-v1';
export const stores={'www.flyrobo.in':'FlyRobo','rees52.com':'REES52','fioparts.com':'Fioparts','robokits.co.in':'Robokits','www.vortex-rc.com':'Vortex RC','stemvolt.in':'StemVolt','aeromodellingtutor.in':'Aeromodelling Tutor'};
export const storeName=k=>stores[new URL(sources[k].url).hostname];
const ids=Object.keys(sources);
function amount(n){
 if(!/^\d{1,6}(\.\d{1,2})?$/.test(String(n))||+n<1)return null;
 return Math.ceil(Number(n))
}
function extract(html,id){
 const spec=sources[id];
 // WooCommerce publishes each purchasable size explicitly. Never take a price range.
 if(['epp','pineKit','strongKit','plySheet'].includes(id)){
  const attr=html.match(/data-product_variations=(["'])([\s\S]*?)\1/i);
  if(!attr||!/(?:₹|INR|&#8377;|&#x20b9;)/i.test(html))return;
  const items=JSON.parse(attr[2].replace(/&quot;|&#34;/g,'"').replace(/&#039;|&#39;/g,"'").replace(/&amp;/g,'&'));
  const v=items.find(x=>x.sku===spec.sku);
  if(!v||typeof v.is_in_stock!=='boolean')return;
  if(id==='plySheet'?v.attributes['attribute_pa_sheet-size']!=='12x6':id==='epp'?v.attributes['attribute_pa_sheet-size']!=='1000x600mm':
     v.attributes.attribute_pa_length!=='1000mm'||v.attributes.attribute_pa_size!==(id==='pineKit'?'5x5mm':'10x10mm'))return;
  if(!v.is_in_stock||v.is_on_backorder||!v.is_purchasable||!v.variation_is_active)return {status:'out'};
  return {status:'ok',price:amount(v.display_price)}
 }
 for(const match of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){
  let data;try{data=JSON.parse(match[1])}catch{continue}
  const nodes=Array.isArray(data)?data:(data?.['@graph']||[data]);
  for(const x of nodes){
   if(x?.['@type']!=='Product'||String(id==='prop9'?x['@id']:x.sku)!==spec.sku)continue;
   const o=Array.isArray(x.offers)?(x.offers.length===1?x.offers[0]:null):x.offers;
   if(!o||o['@type']!=='Offer'||o.priceCurrency!=='INR')continue;
   if(/\/(OutOfStock|SoldOut|PreOrder|Discontinued|BackOrder|PreSale)$/i.test(o.availability))return {status:'out'};
   if(!/\/InStock$/i.test(o.availability))return;
   if(o.priceValidUntil&&Date.parse(o.priceValidUntil+'T23:59:59+05:30')<Date.now())return;
   if(id==='prop9'&&!o.url?.includes('variant=45200323051708'))return;
   return {status:'ok',price:amount(o.price)}
  }
 }
}
export function parsePrice(body,id){
 try{
  if(!sources[id]||typeof body!=='string'||body.length>3000000)return null;
  const item=extract(body,id);
  if(item&&(item.status==='out'||item.price))return item
 }catch{}
 return null
}
function loadPrices(){
 const saved={};
 try{
  const val=JSON.parse(localStorage.getItem(cache));
  for(const k of ids){
   const v=val?.[k];
   if(v?.sku===sources[k].sku&&Number.isFinite(v.at)&&v.at<=Date.now()&&
     (v.status==='out'||(v.status==='ok'&&amount(v.price)===v.price)))saved[k]=v
  }
 }catch{}
 return saved
}
export const feed={items:loadPrices(),done:0,total:new Set(ids.map(k=>sources[k].index)).size,busy:false,last:0,failed:new Set()};
export const fresh=k=>!!feed.items[k]&&!feed.failed.has(k)&&Date.now()-feed.items[k].at>=0&&Date.now()-feed.items[k].at<maxAge;
export function resolved(opt,offline=false){
 const prices={...opt.prices},blocked={},rates=Object.fromEntries(Object.keys(opt.prices).map(k=>[k,'manual']));
 if(offline){
  const fallback={board:230,basic:2969,fast:458,slow:458,pack1:1375,pack2:1465,pack15:2799,servo:99,metal:249,charge:363,medESC:1799,largeESC:1899,compactRadio:3796,radio:6098,splitter:69};
  for(const k in fallback)if(!prices[k])prices[k]=fallback[k]
 }
 if(!offline&&!opt.prices.board)blocked.board=true;
 for(const id of ids){
  if(opt.prices[id]){rates[id]='manual';continue}
  if(offline)continue;
  const item=feed.items[id];
  if(item?.status==='out'){blocked[id]=true;continue}
  if(fresh(id)){
    prices[id]=item.price;rates[id]=item.at
  }else blocked[id]=true
 }
 return {...opt,prices,blocked,rates}
}
export function needsCheck(){
 return !feed.busy&&Date.now()-feed.last>60000&&ids.some(id=>!fresh(id))
}
export async function checkStores(progress=()=>{}){
 if(feed.busy)return;
 feed.busy=true;feed.done=0;feed.failed.clear();progress();
 const tasks=[...new Set(ids.map(k=>sources[k].index))];
 // Bound a full refresh on slow connections.
 const deadline=Date.now()+30000;
 async function worker(){
  while(tasks.length){
   const index=tasks.shift(),group=ids.filter(k=>sources[k].index===index);
   const remaining=deadline-Date.now();
   if(remaining<=0){
    for(const k of group)feed.failed.add(k);
    feed.done++;continue
   }
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.min(remaining,12000));
   let body='';
   try{
    const reply=await fetch(new URL('price/'+index,document.baseURI).href,{credentials:'omit',cache:'no-store',signal:controller.signal,redirect:'error'});
    if(reply.ok)body=await reply.text()
   }catch{}finally{clearTimeout(timer)}
   for(const k of group){
    const item=parsePrice(body,k);
    if(item)feed.items[k]={...item,at:Date.now(),sku:sources[k].sku};
    else feed.failed.add(k)
   }
   feed.done++;progress()
  }
 }
 try{await Promise.all([worker(),worker(),worker(),worker()])}
 finally{
   feed.busy=false;feed.last=Date.now();
   try{localStorage.setItem(cache,JSON.stringify(Object.fromEntries(Object.entries(feed.items).filter(([k])=>!feed.failed.has(k)))))}catch{}
   progress()
 }
}
