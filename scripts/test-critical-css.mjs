// Validate the built HTML and isolated critical CSS, not a fully styled page.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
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
