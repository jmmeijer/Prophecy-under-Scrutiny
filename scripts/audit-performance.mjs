// Cold-context laboratory measurements, not real-user Core Web Vitals.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const root=new URL('../dist/',import.meta.url);
const output=new URL('../artifacts/ui-audit/',import.meta.url);
await Deno.mkdir(output,{recursive:true});
const prefix='/Prophecy-under-Scrutiny/';
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',avif:'image/avif',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',woff:'font/woff',woff2:'font/woff2'};
const routes=[
 ['home','','#home-search-query'],
 ['claims','claims/','.explorer[data-ready="true"]'],
 ['research','research/','#collection-reports'],
 ['claim','claims/MP-001/','#key-findings'],
 ['figures','claims/LD-003/','#key-findings'],
 ['sources','sources/','#source-directory[data-ready="true"]'],
 ['passages','claims/passages/?q=Psalm+22%3A16','#passage-directory[data-ready="true"]'],
 ['comparison','claims/compare/?left=MP-001&right=LD-001','[data-comparison-results]'],
 ['relationships','claims/relationships/?claim=LD-001&kind=passage&edge=passage%3ADaniel+12%3A4','[data-selected-edge="passage:Daniel 12:4"]'],
 ['messianic','research/messianic-interim-096/','#criteria'],
 ['last-days','research/last-days-synthesis/','#criteria']
];
const profiles=[
 {name:'desktop-local',viewport:{width:1280,height:800},latency:0,download:-1,upload:-1,cpu:1},
 {name:'mobile-constrained',viewport:{width:390,height:844},latency:150,download:500000,upload:125000,cpu:4}
];
const repeats=3;
const report={schemaVersion:1,revision:Deno.env.get('AUDIT_REVISION')??null,head:Deno.env.get('AUDIT_PR_HEAD')??null,run:Deno.env.get('GITHUB_RUN_ID')??null,generatedAt:new Date().toISOString(),browser:null,profiles,repeats,settleMs:750,notes:['Fresh Chromium context, service workers blocked, and disabled HTTP cache for every cold sample. Local uncompressed static HTTP server; network/CPU emulation is synthetic. Readiness is route-specific, not equivalent to LCP or user task completion. Paint and layout-shift values cover the observation window only, not a final field Core Web Vitals assessment. Long-task time is not INP. No third-party requests.'],samples:[],summary:[],staticOutputs:{},errors:[]};
const server=Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{}},async req=>{
 const path=new URL(req.url).pathname;
 if(!path.startsWith(prefix))return new Response('Not found',{status:404});
 const relative=path.slice(prefix.length)+(path.endsWith('/')?'index.html':'');
 const file=new URL(relative,root);
 if(!file.pathname.startsWith(root.pathname))return new Response('Not found',{status:404});
 try{return new Response(await Deno.readFile(file),{headers:{'content-type':mime[file.pathname.split('.').pop()]??'application/octet-stream','cache-control':'no-store'}});}
 catch{return new Response('Not found',{status:404});}
});
const origin='http://127.0.0.1:'+server.addr.port;
let browser;
const median=values=>{const a=values.filter(v=>typeof v==='number'&&Number.isFinite(v)).sort((a,b)=>a-b);return a.length?a[Math.floor(a.length/2)]:null;};
try{
 // Static bytes are exact build-output sizes; don't confuse them with gzip/CDN transfer.
 for(const [name,path] of routes){
   const relative=path.split('?')[0]+'index.html';
   report.staticOutputs[name]=(await Deno.stat(new URL(relative,root))).size;
 }
 report.staticOutputs.researchSearchIndex=(await Deno.stat(new URL('claims/search-index.json',root))).size;
 const channel=Deno.env.get('PUS_BROWSER_CHANNEL');
 browser=await chromium.launch({headless:true,...(channel?{channel}:{})});
 report.browser=browser.version();
 for(const profile of profiles)for(const [name,path,selector] of routes)for(let attempt=1;attempt<=repeats;attempt++){
   const context=await browser.newContext({serviceWorkers:'block',viewport:profile.viewport,deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce'});
   const blocked=[],httpErrors=[],pageErrors=[];
   try{
     await context.route('**/*',route=>{
       if(route.request().url().startsWith(origin+'/'))return route.continue();
       blocked.push(route.request().url());return route.abort();
     });
     const page=await context.newPage();
     page.on('pageerror',e=>pageErrors.push(e.message));
     page.on('response',r=>{if(r.status()>=400)httpErrors.push({url:r.url(),status:r.status()});});
     const cdp=await context.newCDPSession(page);
     await cdp.send('Network.enable');
     await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
     if(profile.latency)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.download,uploadThroughput:profile.upload});
     if(profile.cpu>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
     await page.addInitScript(()=>{
       performance.setResourceTimingBufferSize(2000);
       const observed={lcp:null,shifts:[],longTasks:[],supported:PerformanceObserver.supportedEntryTypes??[]};
       const collect=(type,callback)=>{
         if(!observed.supported.includes(type))return;
         const observer=new PerformanceObserver(list=>{for(const entry of list.getEntries())callback(entry);});
         observer.observe({type,buffered:true});
       };
       collect('largest-contentful-paint',e=>{observed.lcp=e.startTime;});
       collect('layout-shift',e=>{if(!e.hadRecentInput)observed.shifts.push({time:e.startTime,value:e.value});});
       collect('longtask',e=>observed.longTasks.push(e.duration));
       window.__pusPerformance=observed;
     });
     const response=await page.goto(origin+prefix+path,{waitUntil:'load',timeout:45000});
     assert.ok(response?.ok(),'Navigation HTTP failure');
     await page.locator(selector).first().waitFor({state:'visible',timeout:30000});
     await page.evaluate(()=>document.fonts.ready);
     const readinessMs=await page.evaluate(()=>performance.now());
     await page.waitForTimeout(report.settleMs);
     const metrics=await page.evaluate(()=>{
       const nav=performance.getEntriesByType('navigation')[0];
       const entries=performance.getEntriesByType('resource');
       const paints=Object.fromEntries(performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]));
       const observed=window.__pusPerformance;
       let cls=0,start=-Infinity,last=-Infinity,sum=0;
       for(const shift of observed.shifts){
         if(shift.time-last>=1000||shift.time-start>=5000){start=shift.time;sum=0;}
         sum+=shift.value;last=shift.time;cls=Math.max(cls,sum);
       }
       const bytesByType={};
       for(const entry of entries){
         const path=new URL(entry.name).pathname;
         const type=/\.(?:js|mjs)$/.test(path)?'js':/\.css$/.test(path)?'css':/\.json$/.test(path)?'json':/\.(?:png|jpg|jpeg|webp|avif|svg)$/.test(path)?'image':'other';
         const total=bytesByType[type]??={requests:0,transfer:0,decoded:0};
         total.requests++;total.transfer+=entry.transferSize;total.decoded+=entry.decodedBodySize;
       }
       return {navigation:{ttfbMs:nav.responseStart-nav.requestStart,domContentLoadedMs:nav.domContentLoadedEventEnd,loadMs:nav.loadEventEnd,htmlDecodedBytes:nav.decodedBodySize,htmlTransferBytes:nav.transferSize},fcpMs:paints['first-contentful-paint']??null,lcpCandidateMs:observed.lcp,clsObserved:observed.supported.includes('layout-shift')?cls:null,longTaskMs:observed.supported.includes('longtask')?observed.longTasks.reduce((s,n)=>s+n,0):null,resourceCount:entries.length,resourceTransferBytes:entries.reduce((s,e)=>s+e.transferSize,0),resourceDecodedBytes:entries.reduce((s,e)=>s+e.decodedBodySize,0),bytesByType,domElements:document.querySelectorAll('*').length,scrollOverflow:document.documentElement.scrollWidth>innerWidth+2,observationEndMs:performance.now()};
     });
     assert.equal(httpErrors.length,0,'Local resource HTTP errors: '+JSON.stringify(httpErrors));
     assert.equal(pageErrors.length,0,'Browser errors: '+pageErrors.join('; '));
     const sample={name,path,profile:profile.name,attempt,readinessMs,...metrics,blocked};
     report.samples.push(sample);
     console.log('PERF SAMPLE '+JSON.stringify(sample));
   }catch(e){report.errors.push({name,profile:profile.name,attempt,error:String(e),httpErrors,pageErrors,blocked});throw e;}
   finally{await context.close();}
 }
}finally{
 for(const profile of profiles)for(const [name] of routes){
   const rows=report.samples.filter(s=>s.name===name&&s.profile===profile.name);
   if(rows.length)report.summary.push({name,profile:profile.name,samples:rows.length,htmlBytes:report.staticOutputs[name],medianReadinessMs:median(rows.map(r=>r.readinessMs)),medianFcpMs:median(rows.map(r=>r.fcpMs)),medianLcpCandidateMs:median(rows.map(r=>r.lcpCandidateMs)),medianObservedCls:median(rows.map(r=>r.clsObserved)),medianLongTaskMs:median(rows.map(r=>r.longTaskMs)),medianDomElements:median(rows.map(r=>r.domElements)),medianTotalTransferBytes:median(rows.map(r=>r.navigation.htmlTransferBytes+r.resourceTransferBytes)),medianJsDecodedBytes:median(rows.map(r=>r.bytesByType.js?.decoded??0))});
 }
 await browser?.close();
 await server.shutdown();
 await Deno.writeTextFile(new URL('performance.json',output),JSON.stringify(report,null,2)+'\n');
 console.log('PERF SUMMARY '+JSON.stringify({revision:report.revision,head:report.head,browser:report.browser,samples:report.samples.length,expected:profiles.length*routes.length*repeats,errors:report.errors,staticOutputs:report.staticOutputs,summary:report.summary}));
}
assert.equal(report.samples.length,profiles.length*routes.length*repeats,'Incomplete measurement matrix');
