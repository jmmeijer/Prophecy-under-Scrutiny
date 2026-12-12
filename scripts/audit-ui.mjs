import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readClaims } from './read-claims.mjs';

const root = new URL('../dist/', import.meta.url);
const output = new URL('../artifacts/ui-audit/', import.meta.url);
const prefix = '/Prophecy-under-Scrutiny/';
const mime = {html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',avif:'image/avif',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',woff:'font/woff',woff2:'font/woff2'};
await Deno.mkdir(output, {recursive:true});
const {claims} = await readClaims();
const pending = claims.find(c => c.source_group === 'messianic' && c.research_status === 'not_reviewed');
if (!pending) throw new Error('No unreviewed messianic claim available; update the audit fixture explicitly.');
const cases = [
  ['home',''], ['claims','claims/'],
  ['filtered','claims/?group=messianic'],
  ['assessment','claims/MP-001/'],
  ['figures','claims/LD-003/'],
  ['unreviewed','claims/'+pending.id+'/'],
  ['methodology','methodology/'],
  ['glossary','methodology/issues/'],
  ['research','research/'], ['sources','sources/']
];
const sizes = [{width:1440,height:900},{width:1280,height:800},{width:768,height:1024},{width:390,height:844},{width:320,height:800}];
const server = Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{}},async req=>{
  const path = new URL(req.url).pathname;
  if (!path.startsWith(prefix)) return new Response('Not found',{status:404});
  const relative = path.slice(prefix.length)+(path.endsWith('/')?'index.html':'');
  const file = new URL(relative,root);
  if (!file.pathname.startsWith(root.pathname)) return new Response('Not found',{status:404});
  try {return new Response(await Deno.readFile(file),{headers:{'content-type':mime[file.pathname.split('.').pop()]??'application/octet-stream'}});}
  catch {return new Response('Not found',{status:404});}
});
const origin = 'http://127.0.0.1:'+server.addr.port;
const report = {revision:Deno.env.get('AUDIT_REVISION')??'unspecified',head:Deno.env.get('AUDIT_PR_HEAD')??null,run:Deno.env.get('GITHUB_RUN_ID')??null,generatedAt:new Date().toISOString(),browser:null,unreviewedFixture:pending.id,captures:[],errors:[]};
let browser;
async function save(page,name) {
  await page.screenshot({path:new URL(name+'.png',output).pathname,animations:'disabled',caret:'hide',timeout:30000});
  return name+'.png';
}
async function inspectNavigation(page) {
  return page.evaluate(()=>{
    const header=document.querySelector('.site-header');
    const nav=header.querySelector('nav[aria-label="Main navigation"]');
    const bounds=nav.getBoundingClientRect();
    const links=[...nav.querySelectorAll('a')].map(a=>{
      const r=a.getBoundingClientRect();
      return {text:a.textContent.trim(),href:a.getAttribute('href'),active:a.dataset.active==='true',current:a.getAttribute('aria-current'),width:r.width,height:r.height,fullyVisible:r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1};
    });
    return {links,scrollWidth:nav.scrollWidth,clientWidth:nav.clientWidth,headerHeight:header.getBoundingClientRect().height,rootFontSize:parseFloat(getComputedStyle(document.documentElement).fontSize)};
  });
}
function verifyNavigation(navigation,path) {
  assert.deepEqual(navigation.links.map(x=>x.text),['Claims','Research','Methodology','Sources']);
  assert.ok(navigation.scrollWidth<=navigation.clientWidth+1,'Primary navigation scrolls horizontally');
  const route=path.split('?')[0];
  const routes=['claims/','research/','methodology/','sources/'];
  for(const [i,link] of navigation.links.entries()){
    assert.equal(link.href,prefix+routes[i]);
    assert.ok(link.fullyVisible,'Primary navigation clipped: '+link.text);
    assert.ok(link.height>=2.75*navigation.rootFontSize-1,'Primary navigation target too short: '+link.text);
    assert.equal(link.active,route.startsWith(routes[i]),'Incorrect section highlight');
    assert.equal(link.current,route===routes[i]?'page':null,'Incorrect current-page semantics');
  }
}
async function inspect(page) {
  return page.evaluate(()=>{
    // Limited contrast sampling: opaque text on a determinable flat background.
    // Skip images, gradients, transparency effects and other ambiguous cases.
    function rgb(v) {
      const match = v.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*([\d.]+))?\s*\)$/);
      return match ? [Number(match[1]),Number(match[2]),Number(match[3]),match[4]===undefined?1:Number(match[4])] : null;
    }
    function lum(c) {return c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
    const contrast = [], seen = new Set(); let sampled=0, skipped=0;
    for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,label,summary,th,td')) {
      const r=el.getBoundingClientRect(), s=getComputedStyle(el);
      if (!r.width||!r.height||s.visibility==='hidden'||!el.textContent.trim()) continue;
      if (!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())) continue;
      const fg=rgb(s.color); let bg=null, ambiguous=false;
      for(let node=el;node;node=node.parentElement){
        const st=getComputedStyle(node), c=rgb(st.backgroundColor);
        if(st.opacity!=='1'||st.backgroundImage!=='none'||st.filter!=='none'||st.mixBlendMode!=='normal'){ambiguous=true;break;}
        if(!bg&&c?.[3]===1) bg=c;
        else if(!bg&&c&&c[3]>0){ambiguous=true;break;}
        if(node.classList.contains('hero')){ambiguous=true;break;}
      }
      if(ambiguous||!fg||fg[3]!==1||!bg){skipped++;continue;}
      sampled++;
      const l1=lum(fg),l2=lum(bg),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
      const large=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.667&&parseInt(s.fontWeight)>=700);
      const threshold=large?3:4.5;
      if(ratio<threshold){
        const key=[el.tagName,el.className,s.color,bg.join(','),s.fontSize,s.fontWeight].join('|');
        if(!seen.has(key)){seen.add(key);contrast.push({element:el.tagName,className:String(el.className),text:el.textContent.trim().slice(0,100),foreground:s.color,background:bg,ratio:Number(ratio.toFixed(2)),threshold});}
      }
    }
    const width=document.documentElement.clientWidth,scrollWidth=document.documentElement.scrollWidth;
    return {width,scrollWidth,overflow:scrollWidth>width+2,title:document.title,h1Count:document.querySelectorAll('h1').length,mainCount:document.querySelectorAll('main').length,contrast:{sampled,skipped,flags:contrast.slice(0,30),distinctFlags:contrast.length}};
  });
}
try {
  const channel=Deno.env.get('PUS_BROWSER_CHANNEL');
  browser=await chromium.launch({headless:true,...(channel?{channel}:{})});
  report.browser=browser.version();
  for(const viewport of sizes) for(const colorScheme of ['light','dark']){
    const context=await browser.newContext({viewport,colorScheme,reducedMotion:'reduce',deviceScaleFactor:1});
    await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    try {
      for(const [name,path] of cases){
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        const key=viewport.width+'-'+colorScheme+'-'+name;
        try {
          const response=await page.goto(origin+prefix+path,{waitUntil:'load',timeout:45000});
          if(!response?.ok()) throw new Error('Page response: '+response?.status());
          await page.evaluate(()=>document.fonts.ready);
          if(name==='filtered'||name==='claims'){
            const expected=name==='filtered'?claims.filter(c=>c.source_group==='messianic').length:claims.length;
            await page.waitForFunction(n=>document.querySelectorAll('.claim-table tbody tr').length===n,expected,{timeout:30000});
          }
          const screen=await save(page,key);
          const navigation=await inspectNavigation(page);
          const entry={name,path,viewport,colorScheme,screen,...await inspect(page),navigation,keyboard:[],detailScreens:[],pageErrors:errors};
          verifyNavigation(navigation,path);
          for(let i=0;i<8;i++){
            await page.keyboard.press('Tab');
            entry.keyboard.push(await page.evaluate(()=>{
              const el=document.activeElement, r=el.getBoundingClientRect(),s=getComputedStyle(el);
              return {tag:el.tagName,id:el.id,label:(el.getAttribute('aria-label')||el.textContent||el.getAttribute('placeholder')||'').trim().slice(0,80),inViewport:r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth,outline:s.outlineStyle+' '+s.outlineWidth};
            }));
            if(i===0&&(viewport.width===1280||viewport.width===390)) entry.detailScreens.push(await save(page,key+'-first-focus'));
          }
          assert.deepEqual(entry.keyboard.slice(0,7).map(x=>x.label),['Skip to content','Prophecy Under Scrutiny home',colorScheme==='dark'?'Switch to light theme':'Switch to dark theme','Claims','Research','Methodology','Sources'],'Header keyboard order');
          assert.ok(entry.keyboard.slice(0,7).every(x=>x.inViewport&&x.outline==='solid 2px'),'Header keyboard focus missing or obscured');
          if(name==='assessment'||name==='figures'){
            await page.locator('#key-findings').scrollIntoViewIfNeeded();
            entry.detailScreens.push(await save(page,key+'-findings'));
          }
          if(name==='figures'){
            await page.locator('#ld003-connectivity').scrollIntoViewIfNeeded();
            await page.locator('#ld003-connectivity .chart-live[data-ready="true"] svg').waitFor({state:'visible',timeout:45000});
            entry.detailScreens.push(await save(page,key+'-chart'));
            await page.locator('#ld003-possibility').scrollIntoViewIfNeeded();
            await page.locator('#ld003-possibility .argument-live[data-ready="true"] svg').waitFor({state:'visible',timeout:45000});
            entry.detailScreens.push(await save(page,key+'-argument'));
          }
          report.captures.push(entry);
          console.log('AUDIT '+JSON.stringify({key,overflow:entry.overflow,width:entry.width,scrollWidth:entry.scrollWidth,contrastFlags:entry.contrast.distinctFlags,firstFocus:entry.keyboard[0],pageErrors:errors}));
          if(errors.length) report.errors.push({key,errors});
        } catch(e) {report.errors.push({key,error:String(e)});console.error('AUDIT ERROR '+key+' '+String(e));}
        finally {await page.close();}
      }
    } finally {await context.close();}
  }
  // Exercise actual navigation and skip-link activation, not only screenshots.
  for(const viewport of [{width:320,height:800},{width:1280,height:800}]){
    const context=await browser.newContext({viewport,colorScheme:'light',reducedMotion:'reduce'});
    try{
      const page=await context.newPage();
      await page.goto(origin+prefix);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.activeElement?.id==='main-content');
      await page.locator('#theme-toggle').click();
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Sources',exact:true}).click();
      await page.waitForURL('**/sources/');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark','Theme preference lost after navigation');
      assert.equal(await page.locator('.site-header nav a[aria-current=page]').innerText(),'Sources');
      console.log('NAVIGATION INTERACTION '+viewport.width+'px passed');
    }finally{await context.close();}
    const nojs=await browser.newContext({viewport,javaScriptEnabled:false,colorScheme:'dark'});
    try{
      const page=await nojs.newPage();await page.goto(origin+prefix);
      verifyNavigation(await inspectNavigation(page),'');
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Methodology',exact:true}).click();
      await page.waitForURL('**/methodology/');
      verifyNavigation(await inspectNavigation(page),'methodology/');
      console.log('NAVIGATION WITHOUT JAVASCRIPT '+viewport.width+'px passed');
    }finally{await nojs.close();}
  }
} finally {
  await browser?.close();
  await server.shutdown();
  await Deno.writeTextFile(new URL('report.json',output),JSON.stringify(report,null,2)+'\n');
  console.log('AUDIT SUMMARY '+JSON.stringify({revision:report.revision,head:report.head,browser:report.browser,captures:report.captures.length,expected:cases.length*sizes.length*2,overflow:report.captures.filter(x=>x.overflow).map(x=>[x.name,x.viewport.width,x.colorScheme]),contrastFlagged:report.captures.filter(x=>x.contrast.distinctFlags).length,errors:report.errors}));
}
if(report.errors.length||report.captures.length!==cases.length*sizes.length*2) throw new Error('Audit execution incomplete; inspect logs and partial artifacts.');
