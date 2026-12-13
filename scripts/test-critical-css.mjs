// Validate the built HTML and isolated critical CSS, not a fully styled page.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
const root = new URL('../dist/', import.meta.url);
const routes = ['', 'claims/', 'claims/MP-001/', 'research/', 'methodology/', 'sources/'];
const channel = Deno.env.get('PUS_BROWSER_CHANNEL');
const browser = await chromium.launch({ headless:true, ...(channel ? {channel} : {}) });
try {
  for (const route of routes) {
    const html = await Deno.readTextFile(new URL(route+'index.html',root));
    const matches = [...html.matchAll(/<style\b[^>]*\bdata-pus-critical(?:="[^"]*"|='[^']*'|=[^\s>]+)?[^>]*>([\s\S]*?)<\/style>/gi)];
    assert.equal(matches.length,1,route+' should have one critical layer');
    const css = matches[0][1], bytes = new TextEncoder().encode(css).length;
    assert.ok(bytes > 0 && bytes <= 5120, route+' critical CSS budget: '+bytes);
    assert.ok(matches[0].index < html.indexOf('</head>'), 'Critical layer must be in head');
    const head = html.slice(0,html.indexOf('</head>'));
    const external = head.search(/<link\b[^>]*\brel=["']?stylesheet\b/i);
    assert.ok(external < 0 || matches[0].index < external,'Critical layer must precede linked CSS');
    assert.equal(css.includes('.discovery-hero h1'), route === '', 'Homepage-only layout must not be repeated on other pages');
    console.log('CRITICAL CSS '+(route||'home')+' '+bytes+' bytes');
    for (const width of [390,1280]) for (const colorScheme of ['light','dark']) {
      const context=await browser.newContext({viewport:{width,height:844},colorScheme,javaScriptEnabled:false});
      try {
        const page=await context.newPage();
        // Keep only the critical layer and shared shell markup, so no asset can
        // mask a missing base declaration. Full-page fidelity remains in audit-ui.
        const header=html.match(/<header\b[^>]*class="site-header"[^>]*>[\s\S]*?<\/header>/i);
        assert.ok(header,'Missing shared header');
        await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body>'+header[0]+'<main class="main"><h1>Research</h1></main></body></html>');
        const result=await page.evaluate(()=>({
          bg:getComputedStyle(document.body).backgroundColor,
          margin:getComputedStyle(document.body).margin,
          grid:getComputedStyle(document.querySelector('.header-inner')).display,
          overflow:document.documentElement.scrollWidth>innerWidth+2,
          scheme:getComputedStyle(document.documentElement).colorScheme
        }));
        assert.equal(result.bg,colorScheme==='dark'?'rgb(16, 30, 43)':'rgb(245, 243, 236)');
        assert.equal(result.margin,'0px');
        assert.equal(result.grid,'grid');
        assert.equal(result.scheme,colorScheme);
        assert.equal(result.overflow,false,'Shared shell overflows at '+width);
      } finally {await context.close();}
    }
  }
} finally {await browser.close();}


// Inspect the actual compiled output rather than relying on source imports.
const prefix = '/Prophecy-under-Scrutiny/';
const attr = (tag, name) => tag.match(new RegExp('\\b'+name+'=(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))?.slice(1).find(x=>x!==undefined);
async function screenCssFor(html) {
  const head=html.slice(0,html.indexOf('</head>'));
  let css=[...head.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join('\n');
  let externalBytes=0;
  for (const tag of head.match(/<link\b[^>]*>/gi)??[]) {
    if (attr(tag,'rel')!=='stylesheet'||attr(tag,'media')==='print') continue;
    const href=attr(tag,'href');
    assert.ok(href?.startsWith(prefix),'Unexpected stylesheet URL '+href);
    const bytes=await Deno.readFile(new URL(href.slice(prefix.length),root));
    externalBytes+=bytes.length;
    css+='\n'+new TextDecoder().decode(bytes);
  }
  return {css,externalBytes};
}
const homeHtml=await Deno.readTextFile(new URL('index.html',root));
const claimHtml=await Deno.readTextFile(new URL('claims/MP-001/index.html',root));
const homeScreen=await screenCssFor(homeHtml), claimScreen=await screenCssFor(claimHtml);
for(const selector of ['.claim-table','.issue-detail','.criterion-qualification']) {
  assert.ok(!homeScreen.css.includes(selector),'Homepage unexpectedly includes '+selector);
  assert.ok(claimScreen.css.includes(selector),'Research page missing '+selector);
}
assert.ok(!homeHtml.includes('data-pus-print-css'),'Homepage should not load print CSS');
assert.ok(homeScreen.externalBytes<25000,'Homepage external screen CSS budget exceeded: '+homeScreen.externalBytes);
console.log('SCREEN CSS home '+homeScreen.externalBytes+' bytes; claim '+claimScreen.externalBytes+' bytes');
assert.ok(!claimScreen.css.includes('@page{'),'Print page declarations must not be in blocking CSS');
const printTag=(claimHtml.match(/<link\b[^>]*>/gi)??[]).find(tag=>tag.includes('data-pus-print-css'));
assert.ok(printTag,'Missing print stylesheet');
assert.equal(attr(printTag,'media'),'print');
const printHref=attr(printTag,'href');
assert.ok(/^\/Prophecy-under-Scrutiny\/_astro\/research-print\.[a-f0-9]{16}\.css$/.test(printHref),'Invalid fingerprinted print asset URL');
const manifest=JSON.parse(await Deno.readTextFile(new URL('research-cache-manifest.json',root)));
assert.ok(manifest.assets[printHref],'Print asset missing from service-worker manifest');
for(const route of ['claims/MP-001/','research/messianic-interim-096/','research/last-days-synthesis/']) {
  const html=await Deno.readTextFile(new URL(route+'index.html',root));
  assert.ok(html.includes('data-pus-print-css'),route+' missing print stylesheet');
}
// Hold the print resource indefinitely until FCP occurs, proving it is not
// screen-render blocking. Then release it and verify actual print styling.
const proofBrowser=await chromium.launch({headless:true,...(channel?{channel}:{})});
const context=await proofBrowser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',colorScheme:'dark'});
let releasePrint;
const printGate=new Promise(resolve=>{releasePrint=resolve;});
let printStarted=false,printCompleted=false;
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',avif:'image/avif',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'};
try {
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='https://pus.test'||!url.pathname.startsWith(prefix)){await route.abort();return;}
    const relative=url.pathname.slice(prefix.length)+(url.pathname.endsWith('/')?'index.html':'');
    const file=new URL(relative,root);
    if(!file.pathname.startsWith(root.pathname)){await route.abort();return;}
    if(url.pathname===printHref){printStarted=true;await printGate;}
    let bytes;
    try{bytes=await Deno.readFile(file);}catch{await route.fulfill({status:404,body:'Not found'});return;}
    await route.fulfill({status:200,contentType:types[file.pathname.split('.').pop()]??'application/octet-stream',body:Buffer.from(bytes)});
    if(url.pathname===printHref)printCompleted=true;
  });
  const page=await context.newPage();
  const requested=page.waitForRequest(r=>new URL(r.url()).pathname===printHref,{timeout:15000});
  await page.goto('https://pus.test'+prefix+'claims/MP-001/',{waitUntil:'commit'});
  await requested;
  await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0,undefined,{timeout:15000});
  assert.ok(printStarted&&!printCompleted,'FCP must occur while print CSS is still pending');
  assert.equal(await page.locator('.print-publication').isVisible(),false,'Print-only text leaked into screen layout');
  releasePrint();
  await page.waitForLoadState('load');
  await page.emulateMedia({media:'print'});
  await page.locator('.print-publication').waitFor({state:'visible'});
  assert.equal(await page.locator('.site-header').isVisible(),false,'Print header is not hidden');
  console.log('PRINT CSS non-blocking screen paint and print styling verified');
} finally {releasePrint();await context.close();await proofBrowser.close();}
