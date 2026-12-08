import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const dist=new URL('../dist/',import.meta.url),prefix='/Prophecy-under-Scrutiny/';
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',avif:'image/avif',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',woff2:'font/woff2'};
const server=Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{}},async req=>{
  const path=new URL(req.url).pathname;
  if(!path.startsWith(prefix))return new Response('Not found',{status:404});
  const relative=path.slice(prefix.length)+(path.endsWith('/')?'index.html':'');
  const file=new URL(relative,dist);
  if(!file.pathname.startsWith(dist.pathname))return new Response('Not found',{status:404});
  try{return new Response(await Deno.readFile(file),{headers:{'content-type':mime[file.pathname.split('.').pop()]??'application/octet-stream'}});}
  catch{return new Response('Not found',{status:404});}
});
let browser;
const base='http://127.0.0.1:'+server.addr.port+prefix;
async function noOverflow(page){const over=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(over,false,'Page exceeds viewport width');}
async function ready(page,id,kind){
  const fig=page.locator('#'+id);await fig.scrollIntoViewIfNeeded();
  await fig.locator('.'+kind+'-live[data-ready="true"] svg').waitFor({state:'visible',timeout:45000});
  const fallback=fig.locator('.'+kind+'-static');
  assert.equal(await fallback.isVisible(),false,'Static duplicate is visible: '+id);
  await noOverflow(page);
  console.log('Hydrated '+id);
}
try{
  const channel=Deno.env.get('PUS_BROWSER_CHANNEL');
  browser=await chromium.launch({headless:true,...(channel?{channel}:{})});
  const errors=[];
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
    const context=await browser.newContext({viewport,colorScheme:'light'});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    const standardLink=page.locator('.home-standard a[href*="methodology/#evaluation-standard"]');
    assert.equal(await standardLink.count(),1,'Homepage evaluation standard link missing');
    await standardLink.click();
    await page.waitForURL('**/methodology/#evaluation-standard');
    assert.equal(await page.locator('.criterion').count(),9,'Nine evaluation criteria must be visible');
    await noOverflow(page);
    await page.locator('a[href="#criteria"]').first().click();
    await page.waitForURL('**/methodology/#criteria');
    assert.ok(await page.locator('#criterion-P1').isVisible());
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await noOverflow(page);
    await page.locator('#theme-toggle').click();
    console.log('Verified evaluation standard navigation and layout at '+viewport.width+'px.');
    await page.goto(base+'claims/LD-003/');
    assert.ok(await page.locator('#assessment a[href*="methodology/#criteria"]').isVisible(),'Claim assessment standard link missing');
    await ready(page,'ld003-connectivity','chart');
    await ready(page,'ld003-possibility','argument');
    await page.locator('#ld003-connectivity summary').click();assert.ok(await page.locator('#ld003-connectivity table').isVisible());
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await ready(page,'ld003-possibility','argument');
    await page.goto(base+'claims/LD-004/');
    await ready(page,'ld004-population','chart');
    await ready(page,'ld004-growth-rate','chart');
    await ready(page,'ld004-invalid-analogy','argument');
    await page.goto(base+'claims/LD-001/');
    await ready(page,'ld001-timing-circle','argument');
    await context.close();
    console.log('Verified interactive figures at '+viewport.width+'px in light and dark themes.');
  }
  assert.deepEqual(errors,[],'Browser page errors');
  const nojs=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false,colorScheme:'dark'});
  const staticPage=await nojs.newPage();await staticPage.goto(base+'claims/LD-003/');
  assert.ok(await staticPage.locator('#ld003-connectivity .chart-dark svg').isVisible(),'Static dark chart unavailable');
  assert.ok(await staticPage.locator('#ld003-possibility .argument-static').isVisible(),'Static argument unavailable');
  await staticPage.locator('#ld003-connectivity summary').click();assert.ok(await staticPage.locator('#ld003-connectivity table').isVisible());
  await noOverflow(staticPage);await nojs.close();
  console.log('Verified static chart, argument and data table without JavaScript.');
}finally{await browser?.close();await server.shutdown();}
