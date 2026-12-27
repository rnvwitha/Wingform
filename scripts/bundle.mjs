import {readFileSync as read, writeFileSync as write, mkdirSync} from "node:fs";
import {buildSync} from 'esbuild';
import {createHash} from 'node:crypto';
const dist='src/';
const txt=f=>read(f,'utf8').replaceAll('\r\n','\n');
const data=(mime,f)=>'data:'+mime+';base64,'+read(f).toString('base64');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const printCss='@page{margin:14mm 12mm} @media print{*,*::before,*::after{print-color-adjust:exact;-webkit-print-color-adjust:exact}#mobile-report{display:none!important}#print-area{display:block!important;overflow-wrap:anywhere}#print-area h1{font-size:20pt}#print-area h2{font-size:16pt;color:#225fe6}#print-area h3{font-size:12pt}#print-area h1,#print-area h2,#print-area h3{break-after:avoid}#print-area .callout{break-inside:avoid}#print-area .key-val{font-size:10pt}#print-area .result-cell p{font-size:10pt;line-height:1.42}#print-area .key-val strong{color:#172338}}';
let css=txt(dist+'style.css').replace('max-height:90dvh','max-height:90vh;max-height:90dvh').replace('inset:2dvh 2vw','inset:2vh 2vw;inset:2dvh 2vw').replace(/url\((fonts\/[^)]+)\)/g,(_,p)=>'url('+data('font/woff',dist+p)+')')+
'\n.credits{font-size:.84rem}.credits pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;font:inherit}body{overscroll-behavior-y:none}button{-webkit-tap-highlight-color:transparent}html{-webkit-text-size-adjust:100%}@media (max-width:800px){.value{height:40px}input[type=range]{height:26px;margin-top:7px}.modal-content .textinput{font-size:16px}.view-controls button{min-height:31px}}'+printCss;
const base=txt(dist+'index.html').replace(/<link rel="preload".*\n/,'').replace('href="logo.svg"','href="'+data('image/svg+xml',dist+'logo.svg')+'"').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>');
for(const platform of ['windows','android']){
 const credits=[['Inter typeface',dist+'fonts/OFL.txt'],['Lucide icons',dist+'lucide-license.txt']];
 if(platform==='windows')credits.push(['Microsoft WebView2 loader','licenses/webview2/LICENSE.txt'],['Third-party notices','licenses/webview2/NOTICE.txt']);
 const notices='<details class="credits"><summary>Wingform 1.7 · Licenses</summary>'+credits.map(([name,f])=>'<h3>'+name+'</h3><pre>'+esc(txt(f))+'</pre>').join('')+'</details>';
 let js=txt(dist+'app.js').replaceAll('in this browser','on this device').replaceAll('from this browser','from this device').replaceAll('Browser storage','Local storage').replaceAll('Allow local storage to save your models here.','Check your available storage.').replace("+sources(),ok('Got it')",()=>"+sources()+"+JSON.stringify(notices)+",ok('Got it')");
 
 
 if(platform==='android'){
  js=js.replaceAll(' target="_blank" rel="noopener"',' rel="noreferrer"');
  js=js.replaceAll('close();window.print();report()', "location.href='wingform://print/'");
  js+=`
   window.wingformBack=()=>{
    if(dialog.open){dialog.close();return true}
    if($('stage').classList.contains('expanded')){$('expand').click();return true}
    return false
   };
   window.wingformPaper=()=>'<html><head><meta charset="utf-8"><style>'+document.querySelector('style').textContent+'</style></head><body>'+$('print-area').outerHTML+'</body></html>';
  `
 }
 js+=`
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!dialog.open){e.preventDefault();$('save').click()}});
 `;
 const code=buildSync({stdin:{contents:js,resolveDir:dist,sourcefile:'app.js'},bundle:true,platform:'browser',format:'iife',charset:'utf8',target:'chrome80',minify:false,write:false,legalComments:'inline'}).outputFiles[0].text.replace('missing.at(-1)','missing[missing.length-1]').replace(/<\/script/gi,'<\\/script');
 const hash=createHash('sha256').update(code).digest('base64');
 const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; style-src \'unsafe-inline\'; font-src data:; img-src data:; connect-src \'self\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">';
 const html=base.replace('<meta name="theme-color"',csp+'<meta name="theme-color"').replace('<script type="module" src="./app.js"></script>',()=>'<script>'+code+'</script>');
 if(html.includes('src="./')||html.includes('href="fonts/')||html.includes('url(fonts')||!html.includes('Wingform 1.7')) throw Error('Bundle incomplete');
 const where=platform==='android'?'mobile/assets':'win';
 mkdirSync(where,{recursive:true});write(where+'/index.html',html);
 console.log(platform,Buffer.byteLength(html),'bytes',hash)
}
