import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=new URL('../dist/',import.meta.url),out=new URL('../artifacts/ui-audit/',import.meta.url);
const manifest=JSON.parse(await Deno.readTextFile(new URL('research-cache-manifest.json',root)));
const prefix=manifest.scope,counts=new Map(),sizes=new Map();
let update=false;
const fixtures=new Map();
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',avif:'image/avif',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',woff:'font/woff',woff2:'font/woff2'};
const server=Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{}},async req=>{
 const u=new URL(req.url),path=u.pathname;
 counts.set(path,(counts.get(path)??0)+1);
 if(path==='/outside.txt')return new Response('unrelated origin path',{headers:{'cache-control':'no-store'}});
 if(req.method!=='GET')return new Response('Method not allowed',{status:405});
 if(fixtures.has(path))return new Response(fixtures.get(path),{headers:{'content-type':'application/json','cache-control':'no-cache, max-age=0'}});
 if(!path.startsWith(prefix))return new Response('Not found',{status:404});
 // Synthetic mismatch fixture: a valid hash-shaped URL with the wrong body.
 if(path===prefix+'claims/search-index.'+'0'.repeat(64)+'.json')return new Response('{"invalid":true}',{headers:{'content-type':'application/json','cache-control':'no-cache'}});
 const relative=path.slice(prefix.length)+(path.endsWith('/')?'index.html':'');
 const file=new URL(relative,root);
 if(!file.pathname.startsWith(root.pathname))return new Response('Not found',{status:404});
 try{
   let bytes=await Deno.readFile(file);
   if(path===prefix+'research-sw.js'&&update)bytes=new TextEncoder().encode(new TextDecoder().decode(bytes)+'\n// lifecycle-test-update');
   sizes.set(path,bytes.length);
   const immutable=!!manifest.assets[path]||/\.[a-f0-9]{64}\.json$/.test(path);
   return new Response(bytes,{headers:{'content-type':mime[file.pathname.split('.').pop()]??'application/octet-stream','cache-control':immutable?'no-cache, max-age=0':'no-store'}});
 }catch{return new Response('Not found',{status:404,headers:{'cache-control':'no-store'}});}
});
const origin='http://127.0.0.1:'+server.addr.port,base=origin+prefix;
const report={schemaVersion:1,revision:Deno.env.get('AUDIT_REVISION')??null,head:Deno.env.get('AUDIT_PR_HEAD')??null,notes:['Chromium local HTTP, 390 CSS px; network counts from the server with no-cache responses for immutable resources. Repeated fetch timings are laboratory observations, not end-to-end mobile readiness. HTML and mutable JSON are not served from Cache Storage.'],browser:null,samples:[],checks:[],error:null};
let browser;
const number=path=>counts.get(path)??0;
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
const versioned=async path=>prefix+path.slice(0,-5)+'.'+await hash(await Deno.readFile(new URL(path,root)))+'.json';
try{
 const channel=Deno.env.get('PUS_BROWSER_CHANNEL');
 browser=await chromium.launch({headless:true,...(channel?{channel}:{})});
 report.browser=browser.version();
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);
 // A registration can expose its active worker during activation. Reload
 // only after activation completes, so the first controlled load is deterministic.
 report.startup='waiting for activation';
 await page.waitForFunction(async()=>(await navigator.serviceWorker.getRegistration())?.active?.state==='activated',undefined,{polling:100});
 assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistration()).scope),base);
 report.startup='waiting for page control';
 await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{polling:100});
 report.startup='controlled';
 const keys=()=>page.evaluate(async()=>{const cache=await caches.open('pus-immutable-v1:'+location.pathname.split('/').slice(0,2).join('/')+'/');return (await cache.keys()).map(r=>new URL(r.url).pathname);});
 const fetchMeasure=path=>page.evaluate(async path=>{const start=performance.now(),response=await fetch(path),bytes=await response.arrayBuffer();return {status:response.status,bytes:bytes.byteLength,ms:performance.now()-start};},path);
 const assets=Object.keys(manifest.assets);
 const asset=assets.find(p=>p.endsWith('.css'))??assets[0];
 const search=await versioned('claims/search-index.json');
 const relation=await versioned('claims/relationships/data/LD-001.json');
 // Clear only the project's own cache so first-request samples are genuinely cold.
 await page.evaluate(async()=>{await caches.delete('pus-immutable-v1:'+location.pathname.split('/').slice(0,2).join('/')+'/');});
 for(const [name,path] of [['generated asset',asset],['research index',search],['relationship data',relation]]){
   const before=number(path),cold=await fetchMeasure(path),middle=number(path),warm=await fetchMeasure(path),after=number(path);
   assert.equal(cold.status,200);assert.equal(warm.status,200);assert.equal(warm.bytes,cold.bytes);
   assert.equal(middle-before,1,'Cold request did not reach network: '+name);
   assert.equal(after-middle,0,'Warm request reached network: '+name);
   report.samples.push({name,path,cold,warm,coldNetworkRequests:middle-before,warmNetworkRequests:after-middle,avoidedBodyBytes:sizes.get(path)});
 }
 // Exercise the real Vue comparison island across full page navigations.
 const left=await versioned('claims/compare/data/MP-001.json'),right=await versioned('claims/compare/data/LD-001.json');
 const comparison=base+'claims/compare/?left=MP-001&right=LD-001';
 const before=[number(left),number(right)];
 await page.goto(comparison);await page.waitForSelector('[data-comparison-results]');
 const first=[number(left),number(right)];
 assert.deepEqual(first.map((n,i)=>n-before[i]),[1,1]);
 assert.ok((await keys()).includes(left)&&(await keys()).includes(right));
 await page.goto(base+'research/');await page.goto(comparison);await page.waitForSelector('[data-comparison-results]');
 assert.deepEqual([number(left),number(right)],first,'Vue repeat navigation downloaded unchanged data');
 report.checks.push('Actual Vue comparison uses and reuses pinned JSON versions');
 const sourceIndex=await versioned('sources/data/index.json'),sourceDetail=await versioned('sources/data/backlinks/science_growth.json');
 const sourcePath=base+'sources/#source-science_growth';
 const sourceBefore=[number(sourceIndex),number(sourceDetail)];
 await page.goto(sourcePath);await page.waitForSelector('#source-directory[data-ready="true"]');
 const coldSourceReady=await page.evaluate(()=>performance.now());
 assert.equal(number(sourceIndex)-sourceBefore[0],1);assert.equal(number(sourceDetail)-sourceBefore[1],0,'Backlink fetched before disclosure');
 await page.locator('#source-science_growth .source-backlinks summary').press('Enter');
 await page.locator('#source-science_growth .source-backlinks[data-backlinks-state="ready"]').waitFor();
 const sourceFirst=[number(sourceIndex),number(sourceDetail)];
 assert.deepEqual(sourceFirst.map((n,i)=>n-sourceBefore[i]),[1,1]);
 await page.goto(base+'research/');await page.goto(sourcePath);await page.waitForSelector('#source-directory[data-ready="true"]');
 const warmSourceReady=await page.evaluate(()=>performance.now());
 await page.locator('#source-science_growth .source-backlinks summary').press('Enter');
 await page.locator('#source-science_growth .source-backlinks[data-backlinks-state="ready"]').waitFor();
 assert.deepEqual([number(sourceIndex),number(sourceDetail)],sourceFirst,'Source catalog or opened backlink downloaded twice');
 report.sourceNavigation={profile:'local Chromium, 390 CSS px',coldReadinessMs:coldSourceReady,warmReadinessMs:warmSourceReady,sourceIndexBytes:sizes.get(sourceIndex),openedBacklinkBytes:sizes.get(sourceDetail),coldNetworkRequests:sourceFirst.map((n,i)=>n-sourceBefore[i]),warmNetworkRequests:[number(sourceIndex)-sourceFirst[0],number(sourceDetail)-sourceFirst[1]],avoidedBodyBytes:sizes.get(sourceIndex)+sizes.get(sourceDetail)};
 report.checks.push('Vue source catalog and on-demand backlinks reuse content-addressed cache');
 await page.goto(comparison);await page.waitForSelector('[data-comparison-results]');
 // Exercise the real claim explorer with the content-addressed lightweight inventory.
 const inventory=await versioned('claims/inventory.json');
 const invBefore=number(inventory), invUrl=base+'claims/?q=MP-001';
 await page.goto(invUrl);await page.waitForSelector('.explorer[data-ready="true"]');
 assert.equal(await page.locator('#claim-search').inputValue(),'MP-001');
 assert.equal(number(inventory)-invBefore,1);
 assert.ok((await keys()).includes(inventory));
 const invFirst=number(inventory);
 await page.goto(base+'research/');await page.goto(invUrl);await page.waitForSelector('.explorer[data-ready="true"]');
 assert.equal(number(inventory),invFirst,'Claim inventory downloaded twice');
 report.checks.push('Claim explorer uses and reuses pinned inventory JSON');
 // A separate uncached context proves that a failed inventory retains its SSR preview and static links.
 const failureContext=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 try{
   const failed=await failureContext.newPage();
   await failed.route('**/claims/inventory.*.json',r=>r.fulfill({status:503,body:'Unavailable'}));
   await failed.goto(invUrl);
   await failed.waitForSelector('.explorer[data-inventory-state="error"]');
   assert.equal(await failed.locator('.claim-preview .claim-table tbody tr:visible').count(),25);
   assert.equal(await failed.locator('.explorer .claim-table tbody tr').count(),0,'Duplicate interactive rows before inventory readiness');
   assert.equal(await failed.locator('#claim-results').getAttribute('data-matching-count'),null);
   assert.equal(await failed.locator('.explorer-controls').getAttribute('inert')!==null,true);
   const staticLink=failed.getByRole('link',{name:'Complete static inventory',exact:true});
   await staticLink.click();
   assert.ok(await failed.locator('.static-claim-index li a').count()>25);
   await failed.goBack();
   await failed.waitForSelector('.explorer[data-inventory-state="error"]');
   await failed.unroute('**/claims/inventory.*.json');
   await failed.getByRole('button',{name:'Retry inventory'}).click();
   await failed.waitForSelector('.explorer[data-ready="true"]');
   assert.equal(await failed.locator('#claim-search').inputValue(),'MP-001');
   assert.equal(await failed.locator('.claim-preview').count(),0,'Static preview remains after inventory readiness');
 }finally{await failureContext.close();}
 report.checks.push('Failed inventory preserves SSR preview, static directory and retry/deep link');
 await page.goto(comparison);await page.waitForSelector('[data-comparison-results]');
 const mutable=prefix+'claims/compare/data/MP-001.json';
 const n=number(mutable);await fetchMeasure(mutable);await fetchMeasure(mutable);
 assert.equal(number(mutable)-n,2,'Mutable JSON was intercepted');
 const html=prefix+'research/',h=number(html);await fetchMeasure(html);await fetchMeasure(html);
 assert.equal(number(html)-h,2,'HTML was intercepted');
 const other=number('/outside.txt');await fetchMeasure('/outside.txt');await fetchMeasure('/outside.txt');assert.equal(number('/outside.txt')-other,2);
 const bad=prefix+'claims/search-index.'+'0'.repeat(64)+'.json';
 assert.equal((await fetchMeasure(bad)).status,502);assert.equal((await fetchMeasure(bad)).status,502);assert.equal(number(bad),2);
 const missing=prefix+'claims/compare/data/MP-001.'+'1'.repeat(64)+'.json';
 assert.equal((await fetchMeasure(missing)).status,404);assert.equal((await fetchMeasure(missing)).status,404);assert.equal(number(missing),2);
 assert.ok(!(await keys()).some(p=>[mutable,html,'/outside.txt',bad,missing].includes(p)));
 assert.ok((await keys()).length<=32);
 report.checks.push('Mutable HTML/JSON, unrelated URLs, mismatched data and errors are not cached');
 // Exercise the index exception even on smaller builds. The same bytes must
 // bypass storage on ordinary JSON routes, and oversized indexes stay uncached.
 for(const [route,size,hits] of [['claims/search-index',2*1024*1024+1,1],['claims/inventory',2*1024*1024+1,2],['claims/search-index',4*1024*1024+1,2]]){
   const body=JSON.stringify('x'.repeat(size-2));
   const path=prefix+route+'.'+await hash(new TextEncoder().encode(body))+'.json';
   fixtures.set(path,body);
   for(let i=0;i<2;i++){
     const sample=await fetchMeasure(path);
     assert.equal(sample.status,200);
     assert.equal(sample.bytes,size);
   }
   assert.equal(number(path),hits,'Unexpected network count for '+route+' at '+size+' bytes');
   assert.equal((await keys()).includes(path),hits===1);
   fixtures.delete(path);
 }
 report.checks.push('Only the versioned research index can exceed 2 MiB, up to 4 MiB');
 // Fill past the real cache bound with synthetic, digest-correct test responses.
 // This does not alter any canonical research file or use the deployment network.
 for(let i=0;i<35;i++){
   const body=JSON.stringify({cacheTestFixture:i}),sha=await hash(new TextEncoder().encode(body));
   const path=prefix+'claims/search-index.'+sha+'.json';fixtures.set(path,body);
   assert.equal((await fetchMeasure(path)).status,200);
 }
 const bounded=await keys();
 assert.equal(bounded.length,32,'Entry bound failed under repeated insertions');
 assert.ok(!bounded.includes(asset),'FIFO should evict the earlier asset');
 report.checks.push('Verified the 32-entry FIFO bound with synthetic digest-correct responses');

 // A changed worker must wait while the current reader's controlled page exists.
 update=true;
 await page.evaluate(async()=>{const registration=await navigator.serviceWorker.getRegistration();await registration.update();});
 await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 assert.ok(page.url()===comparison);
 report.checks.push('Worker update waits; no forced activation or reader reload');
 assert.deepEqual(errors,[]);
 await context.close();
}catch(e){report.error=String(e);throw e;}
finally{
 await browser?.close();await server.shutdown();await Deno.mkdir(out,{recursive:true});
 await Deno.writeTextFile(new URL('cache-performance.json',out),JSON.stringify(report,null,2)+'\n');
 console.log('CACHE SUMMARY '+JSON.stringify(report));
}
