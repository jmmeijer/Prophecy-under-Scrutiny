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
const fixture = pending ?? claims.find(c => c.id === 'MP-356');
assert.ok(fixture, 'Expected a pending claim or the final messianic record');
const cases = [
  ['home',''], ['claims','claims/'],
  ['filtered','claims/?group=messianic'],
  ['assessment','claims/MP-001/'],
  ['figures','claims/LD-003/'],
  [pending?'unreviewed':'final-claim','claims/'+fixture.id+'/'],
  ['methodology','methodology/'],
  ['glossary','methodology/issues/'],
  ['research','research/'], ['sources','sources/'], ['static-sources','sources/directory/1/'], ['passages','claims/passages/?q=Psalm+22%3A16'], ['comparison','claims/compare/?left=MP-001&right=LD-001'], ['relationships','claims/relationships/?claim=LD-001&kind=passage&edge=passage%3ADaniel+12%3A4'],
  ['boundaries','research/audit-boundaries/'], ['recount','research/audit-recount/'], ['passage-audit','research/audit-passages/'], ['classification-356','research/audit-356/'], ['calibration-252','research/audit-252/'], ['interim-252','research/messianic-interim-252/'],
  ['interim-197','research/messianic-interim-197/'], ['interim-156','research/messianic-interim-156/'],
  ['messianic-synthesis','research/messianic-interim-096/'], ['last-days-synthesis','research/last-days-synthesis/']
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
const report = {revision:Deno.env.get('AUDIT_REVISION')??'unspecified',head:Deno.env.get('AUDIT_PR_HEAD')??null,run:Deno.env.get('GITHUB_RUN_ID')??null,generatedAt:new Date().toISOString(),browser:null,unreviewedFixture:pending?.id??null,claimFixture:fixture.id,captures:[],errors:[]};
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
    const brand=header.querySelector('.brand').getBoundingClientRect();
    const button=header.querySelector('#theme-toggle');
    const theme=button.getBoundingClientRect();
    const rect=r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height});
    return {links,scrollWidth:nav.scrollWidth,clientWidth:nav.clientWidth,headerHeight:header.getBoundingClientRect().height,rootFontSize:parseFloat(getComputedStyle(document.documentElement).fontSize),compact:matchMedia('(max-width: 53.125em)').matches,viewportWidth:innerWidth,viewportHeight:innerHeight,brand:rect(brand),nav:rect(bounds),theme:button.hidden?null:rect(theme),themeBeforeNav:button.nextElementSibling===nav};
  });
}
function verifyNavigation(navigation,path,{themeAvailable=true}={}) {
  const {brand,nav,theme,compact,rootFontSize,viewportWidth,viewportHeight,themeBeforeNav}=navigation;
  assert.ok(brand.left>=-1&&brand.right<=viewportWidth+1,'Brand clipped');
  if(themeAvailable){
    assert.ok(theme,'Theme button unavailable');
    assert.ok(theme.width>=2.75*rootFontSize-1&&theme.height>=2.75*rootFontSize-1,'Theme target too small');
    assert.ok(theme.left>=0&&theme.right<=viewportWidth+1&&theme.top>=0&&theme.bottom<=viewportHeight+1,'Theme button clipped');
    assert.ok(brand.right<=theme.left+1,'Theme overlaps brand');
    assert.equal(themeBeforeNav,compact,'Theme DOM order does not match breakpoint');
    if(compact){
      assert.ok(nav.top>=Math.max(brand.bottom,theme.bottom)-1,'Mobile navigation must be below brand and theme');
      assert.ok(theme.right>=nav.right-1,'Mobile utility must be at the right edge');
    }else{
      assert.ok(brand.right<=nav.left+1&&nav.right<=theme.left+1,'Desktop order must be brand, navigation, utility');
      assert.ok(theme.top<nav.bottom&&theme.bottom>nav.top,'Desktop utility must share navigation row');
    }
  }else{
    assert.equal(theme,null,'Inert theme control must be hidden without JavaScript');
  }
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
    const context=await browser.newContext({serviceWorkers:'block',viewport,colorScheme,reducedMotion:'reduce',deviceScaleFactor:1});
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
            await page.waitForFunction(n=>document.querySelector('.explorer')?.dataset.ready==='true'&&document.querySelector('#claim-results')?.dataset.browsingMode==='continuous'&&Number(document.querySelector('#claim-results')?.dataset.matchingCount)===n&&document.querySelectorAll('.claim-table tbody tr').length===Math.min(n,25),expected,{timeout:30000});
          }
          const toggle=page.locator('#theme-toggle');
          const expectedIcon=colorScheme==='dark'?'sun':'moon';
          assert.equal(await toggle.getAttribute('data-next-theme'),colorScheme==='dark'?'light':'dark');
          assert.ok(await toggle.locator('[data-theme-icon="'+expectedIcon+'"]').isVisible(),'Wrong theme icon');
          assert.equal(await toggle.locator('[data-theme-icon="'+(expectedIcon==='sun'?'moon':'sun')+'"]').isVisible(),false,'Both theme icons visible');
          if(name==='claims'||name==='filtered'){
            const panel=page.locator('#claim-filter-panel');
            const wide=await page.evaluate(()=>matchMedia('(min-width: 64em)').matches);
            assert.equal(await panel.getAttribute('open')!==null,wide,'Filter initial layout incorrect');
            if(name==='filtered')assert.equal(await page.locator('.active-filter[data-filter="group"]').count(),1);
            assert.equal(await page.locator('#claim-results').getAttribute('data-research-index'),'idle','Ordinary inventory unexpectedly loaded research index');
            const matching=Number(await page.locator('#claim-results').getAttribute('data-matching-count'));
            for(const id of ['claim-status','claim-book','claim-textual','claim-fulfilment','claim-evidence']){
              const selected=page.locator('#'+id+' option[value="all"]');
              assert.equal(Number(await selected.getAttribute('data-count')),matching,'Incorrect all-facet count: '+id);
            }
          }
          if(name==='home'){
            const search=await page.locator('#home-search-query').boundingBox();
            assert.ok(search&&search.x>=0&&search.x+search.width<=viewport.width+1,'Homepage search clipped');
            assert.ok(search.y+search.height<=viewport.height+1,'Homepage search must be in the first viewport');
            assert.equal(await page.locator('.collection-entry').count(),3);
          }
          if(name==='research'){
            assert.deepEqual(await page.locator('[data-report]').evaluateAll(rows=>rows.map(row=>row.dataset.report)),[
              'research/messianic-interim-252/','research/messianic-interim-197/','research/messianic-interim-156/',
              'research/messianic-interim-096/','research/last-days-synthesis/'
            ]);
            assert.equal(await page.locator('[data-collection-coverage]').count(),3);
            assert.equal(await page.locator('main a[href*="/claims/MP-"],main a[href*="/claims/LD-"],main a[href*="/claims/FT-"]').count(),0);
            assert.ok(await page.evaluate(()=>document.querySelector('#collection-reports').getBoundingClientRect().top<document.querySelector('#research-coverage').getBoundingClientRect().top),'Reports must precede coverage');
          }
          if(name==='static-sources'){
            assert.equal(await page.locator('#static-source-directory [data-source-id]').count(),25);
            assert.ok(await page.locator('a[href$="sources/directory/2/"]').first().isVisible());
          }
          if(name==='sources'){
            await page.waitForSelector('#source-directory[data-ready="true"]');
            assert.equal(await page.locator('[data-source-id]').count(),25);
            assert.equal(await page.locator('[data-backlink-claim]').count(),0);
            assert.equal(await page.locator('[data-source-id]:visible').count(),25);
            assert.ok(await page.locator('#source-query').isVisible());
          }
          if(name==='passages'){
            await page.waitForSelector('#passage-directory[data-ready="true"]');
            assert.ok(await page.locator('#passage-query').isVisible());
            assert.ok(await page.locator('[data-passage]:visible').count()>0);
          }
          if(name==='comparison'){
            await page.waitForSelector('[data-comparison-results]');
            assert.equal(await page.locator('[data-compared-claim]').count(),2);
            assert.equal(await page.locator('[data-compare-criterion]').count(),9);
          }
          if(name==='relationships'){
            await page.waitForSelector('[data-selected-edge="passage:Daniel 12:4"]');
            assert.ok(await page.locator('[data-connected-claim="LD-002"]').isVisible());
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
          const themeLabel=colorScheme==='dark'?'Switch to light theme':'Switch to dark theme';
          const destinations=['Claims','Research','Methodology','Sources'];
          const expectedOrder=['Skip to content','Prophecy Under Scrutiny home',...(navigation.compact?[themeLabel,...destinations]:[...destinations,themeLabel])];
          assert.deepEqual(entry.keyboard.slice(0,7).map(x=>x.label),expectedOrder,'Header keyboard order');
          assert.ok(entry.keyboard.slice(0,7).every(x=>x.inViewport&&x.outline==='solid 2px'),'Header keyboard focus missing or obscured');
          if(name==='passage-audit'){
            const query=page.locator('#query');
            await query.fill('mp-328');
            const visible=page.locator('details.unit:visible');
            assert.equal(await visible.count(),1);
            assert.equal(await visible.getAttribute('id'),'unit-MP-323');
            await visible.locator('summary').click();
            assert.equal(await visible.locator('a[href*="/claims/MP-"]').count(),6);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded passage overflow');
            await visible.locator('summary').click();
            await query.fill('');
            assert.equal(await visible.count(),145);
            await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          }
          if(name==='boundaries'){
            assert.equal(await page.locator('details.case').count(),55);
            await page.locator('a[href="#case-MP-241"]').click();
            const poem=page.locator('#case-MP-241');
            await page.waitForSelector('#case-MP-241[open]');
            assert.equal(await poem.locator('a.tag').count(),39);
            assert.equal(await poem.locator('li').count(),5);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Boundary report overflow');
            await poem.locator('summary').click();
            await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          }
          if(name==='recount'||name==='calibration-252'||name==='interim-252'){
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Report overflow');
            const detail=page.locator('main article.calibration details').first();
            await detail.locator('summary').click();
            assert.ok(await detail.evaluate(el=>el.open));
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded report overflow');
            await detail.locator('summary').click();
            await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          }
          if(name==='relationships'){
            assert.ok(!entry.overflow,'Relationship explorer overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Relationship explorer contrast warning');
            if([320,390,1280].includes(viewport.width)){
              await page.locator('.relationship-figure').scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-graph'));
              await page.locator('.relationship-directory summary').press('Enter');
              assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Relationship list overflow');
            }
          }
          if(name==='comparison'){
            assert.ok(!entry.overflow,'Comparison overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Comparison contrast warning');
            if([320,390,1280].includes(viewport.width)){
              await page.locator('#compare-assessment').scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-assessment'));
              await page.locator('[data-compare-criterion="F1"] [data-claim="LD-001"] summary').press('Enter');
              entry.detailScreens.push(await save(page,key+'-criterion'));
              assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded comparison overflow');
            }
          }
          if(name==='passages'){
            assert.ok(!entry.overflow,'Passage directory overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Passage directory sampled contrast warning');
          }
          if(name==='static-sources'){
            assert.ok(!entry.overflow,'Static source directory overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Static source directory contrast warning');
          }
          if(name==='sources'){
            assert.ok(!entry.overflow,'Source directory overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Source directory sampled contrast warning');
            if([320,390,1280].includes(viewport.width)){
              await page.locator('#source-query').fill('science_growth');
              await page.locator('#source-science_growth .source-backlinks summary').press('Enter');
              await page.locator('#source-science_growth .source-backlinks[data-backlinks-state="ready"]').waitFor();
              await page.locator('#source-science_growth').scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-backlinks'));
              await page.locator('#source-science_growth .citation-tools summary').press('Enter');
              await page.locator('#source-science_growth .citation-tools').scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-citation'));
              assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded source references overflow');
            }
          }
          if(name==='research'){
            assert.ok(!entry.overflow,'Research index overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Research index contrast warning');
            if([320,390,1280].includes(viewport.width)){
              for(const section of ['research-coverage','research-patterns','individual-research']){
                await page.locator('#'+section).scrollIntoViewIfNeeded();
                entry.detailScreens.push(await save(page,key+'-'+section));
              }
            }
          }
          if(name==='home'&&[320,390,1280].includes(viewport.width)){
            await page.locator('#collections-heading').scrollIntoViewIfNeeded();
            entry.detailScreens.push(await save(page,key+'-collections'));
            await page.locator('#progress-heading').scrollIntoViewIfNeeded();
            entry.detailScreens.push(await save(page,key+'-progress'));
          }
          if((name==='claims'||name==='filtered')&&[320,390,1280].includes(viewport.width)){
            const panel=page.locator('#claim-filter-panel');
            if(await panel.getAttribute('open')===null)await panel.locator('summary').click();
            await panel.scrollIntoViewIfNeeded();
            entry.detailScreens.push(await save(page,key+'-filters-expanded'));
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded filters overflow');
          }
          if(['assessment','figures','unreviewed','final-claim'].includes(name)){
            const contents=page.locator('#claim-contents');
            const spacious=await page.evaluate(()=>matchMedia('(min-width: 70em) and (min-height: 32em)').matches);
            if(spacious)await page.waitForFunction(()=>document.querySelector('#claim-contents').open);
            else assert.equal(await contents.getAttribute('open'),null,'Compact claim contents unexpectedly expanded');
            if(!spacious)await contents.locator('summary').click();
            if([320,390,1280].includes(viewport.width)&&name==='assessment'){
              await contents.scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-contents'));
            }
            await contents.locator('a[href="#key-findings"]').click();
            await page.waitForURL('**/#key-findings');
            await page.waitForFunction(()=>{
              const t=document.querySelector('#key-findings').getBoundingClientRect();
              const h=document.querySelector('.site-header').getBoundingClientRect();
              return t.top>=Math.max(0,h.bottom)-1&&t.top<innerHeight;
            });
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Claim contents introduced horizontal overflow');
            if(name!=='unreviewed')entry.detailScreens.push(await save(page,key+'-findings'));
          }
          if(name==='interim-197'||name==='interim-156'||name==='messianic-synthesis'||name==='last-days-synthesis'){
            assert.equal(await page.locator('[data-issue-row]:visible').count(),Math.min(10,await page.locator('[data-issue-row]').count()));
            assert.equal(await page.locator('[data-criterion]').count(),9);
            const measurements=await page.evaluate(()=>{
              const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
              const lum=c=>c.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
              const ratio=(a,b)=>{const x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
              return [...document.querySelectorAll('#criteria .criterion-track [data-segment],#criteria .legend-swatch')].map(el=>{
                const figure=el.closest('.report-figure'),r=el.getBoundingClientRect();
                return {ratio:ratio(getComputedStyle(el).backgroundColor,getComputedStyle(figure).backgroundColor),width:r.width};
              });
            });
            assert.ok(measurements.every(m=>m.ratio>=3&&m.width>0),'Criterion color contrast or segment width');
            // A distinct hue alone is insufficient: use solid, striped and dotted
            // fills consistently in the legend and each nonzero chart segment.
            const encodings=await page.evaluate(()=>{
              const names=['satisfied','uncertain','not_satisfied'];
              return names.map(name=>{
                const swatch=document.querySelector('#criteria .legend-swatch.segment-'+name);
                const style=el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.backgroundImage,s.backgroundSize];};
                return {name,legend:style(swatch),segments:[...document.querySelectorAll('.criterion-track [data-segment="'+name+'"]')].map(style)};
              });
            });
            assert.equal(new Set(encodings.map(e=>e.legend[0])).size,3,'Criterion hues must differ');
            assert.equal(encodings[0].legend[1],'none','Satisfied must use solid fill');
            assert.ok(encodings[1].legend[1].startsWith('repeating-linear-gradient('),'Uncertain must use diagonal stripes');
            assert.ok(encodings[2].legend[1].startsWith('radial-gradient('),'Not satisfied must use dots');
            for(const encoding of encodings)for(const segment of encoding.segments)assert.deepEqual(segment,encoding.legend,'Legend/segment encoding mismatch: '+encoding.name);
            for(const section of ['issues','criteria','coverage','overlap']){
              await page.locator('#'+section).scrollIntoViewIfNeeded();
              entry.detailScreens.push(await save(page,key+'-'+section));
            }
            if(await page.locator('#all-issues').count())await page.locator('#all-issues summary').first().press('Enter');
            await page.locator('[data-criterion="F1"] .criterion-drilldown summary').press('Enter');
            await page.locator('#criterion-table summary').press('Enter');
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded synthesis overflow');
            const sizes=await page.locator('.criterion-drilldown summary,.issue-drilldown summary,.claim-links a:visible').evaluateAll(els=>els.filter(e=>e.getBoundingClientRect().height>0).map(e=>e.getBoundingClientRect().height));
            assert.ok(sizes.every(h=>h>=43),'Synthesis target smaller than 44px design target');
            assert.ok(!entry.overflow,'Synthesis page overflow');
            assert.equal(entry.contrast.distinctFlags,0,'Synthesis sampled contrast warning');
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
    const context=await browser.newContext({serviceWorkers:'block',viewport,colorScheme:'light',reducedMotion:'reduce'});
    try{
      const page=await context.newPage();
      await page.goto(origin+prefix);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.activeElement?.id==='main-content');
      await page.locator('#theme-toggle').focus();
      await page.locator('#theme-toggle').click();
      assert.ok(await page.locator('#theme-toggle [data-theme-icon="sun"]').isVisible());
      assert.equal(await page.locator('#theme-toggle [data-theme-icon="moon"]').isVisible(),false);
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Sources',exact:true}).click();
      await page.waitForURL('**/sources/');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark','Theme preference lost after navigation');
      assert.ok(await page.locator('#theme-toggle [data-theme-icon="sun"]').isVisible());
      await page.locator('#theme-toggle').focus();
      await page.locator('#theme-toggle').press('Enter');
      assert.ok(await page.locator('#theme-toggle [data-theme-icon="moon"]').isVisible());
      assert.equal(await page.locator('.site-header nav a[aria-current=page]').innerText(),'Sources');
      console.log('NAVIGATION INTERACTION '+viewport.width+'px passed');
    }finally{await context.close();}
    const nojs=await browser.newContext({serviceWorkers:'block',viewport,javaScriptEnabled:false,colorScheme:'dark'});
    try{
      const page=await nojs.newPage();await page.goto(origin+prefix);
      assert.equal(await page.locator('.site-header').evaluate(el=>getComputedStyle(el).position),'static');
      verifyNavigation(await inspectNavigation(page),'',{themeAvailable:false});
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Methodology',exact:true}).click();
      await page.waitForURL('**/methodology/');
      verifyNavigation(await inspectNavigation(page),'methodology/',{themeAvailable:false});
      console.log('NAVIGATION WITHOUT JAVASCRIPT '+viewport.width+'px passed');
    }finally{await nojs.close();}
  }
  // Partially persistent header: directional thresholds, focus and fragment safety.
  for(const viewport of [{width:320,height:800},{width:390,height:844},{width:1280,height:800}]){
    const context=await browser.newContext({serviceWorkers:'block',viewport,colorScheme:'light',reducedMotion:'reduce'});
    try{
      const page=await context.newPage();await page.goto(origin+prefix+'claims/MP-001/');
      const header=page.locator('.site-header');
      await page.waitForFunction(()=>document.documentElement.hasAttribute('data-sticky-header'));
      const visible=()=>page.waitForFunction(()=>{const h=document.querySelector('.site-header');return !h.hasAttribute('data-scroll-hidden')&&Math.abs(h.getBoundingClientRect().top)<2;});
      const hidden=()=>page.waitForFunction(()=>{const h=document.querySelector('.site-header');return h.hasAttribute('data-scroll-hidden')&&h.getBoundingClientRect().bottom<=1;});
      const move=async top=>{await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),top);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(null)))));};
      await visible();
      await move(700);await hidden();
      await save(page,viewport.width+'-light-header-scrolling-down');
      await move(696);await hidden(); // 4px upward: no flicker
      await move(680);await visible(); // cumulative 20px upward: reveal
      await save(page,viewport.width+'-light-header-scrolling-up');
      await move(740);await hidden();
      // Hidden header stays in the tab order and immediately reveals on focus.
      await page.locator('#theme-toggle').evaluate(el=>el.focus({preventScroll:true}));
      await visible();
      assert.equal(await page.evaluate(()=>document.activeElement?.id),'theme-toggle');
      await page.locator('#theme-toggle').press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      await page.locator('#theme-toggle').evaluate(el=>el.blur());
      await move(0);await visible();
      assert.equal(await header.evaluate(el=>getComputedStyle(el).transitionDuration),'0s','Reduced motion must disable header animation');
      await page.goto(origin+prefix+'claims/MP-001/#key-findings');
      await page.waitForFunction(()=>{
        const h=document.querySelector('.site-header').getBoundingClientRect(), t=document.querySelector('#key-findings').getBoundingClientRect();
        return scrollY>0 && t.top>=Math.max(0,h.bottom)-1 && t.top<innerHeight;
      });
      // Short viewports should retain a static, non-obscuring header.
      await page.setViewportSize({width:viewport.width,height:320});
      await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-sticky-header'));
      assert.equal(await header.evaluate(el=>getComputedStyle(el).position),'static');
      console.log('STICKY HEADER '+viewport.width+'px passed');
    }finally{await context.close();}
  }
  // Focus must survive responsive relocation of the same theme control.
  const responsive=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:900},colorScheme:'light',reducedMotion:'reduce'});
  try{
    const page=await responsive.newPage();await page.goto(origin+prefix);
    await page.locator('#theme-toggle').focus();
    for(const width of [850,851,390,1280]){
      await page.setViewportSize({width,height:900});
      await page.waitForFunction(()=>{const b=document.querySelector('#theme-toggle'),n=document.querySelector('.header-inner > nav');return (b.nextElementSibling===n)===matchMedia('(max-width: 53.125em)').matches;});
      verifyNavigation(await inspectNavigation(page),'');
      assert.equal(await page.evaluate(()=>document.activeElement?.id),'theme-toggle','Focus lost during responsive relocation');
      assert.equal(await page.locator('#theme-toggle').count(),1);
    }
    await page.locator('#theme-toggle').press('Enter');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.locator('#theme-toggle').press('Enter');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    console.log('NAVIGATION RESIZE AND FOCUS passed');
  }finally{await responsive.close();}
  // CSS root-font enlargement is a targeted header stress test, not a
  // substitute for manual browser zoom or complete text-only resize testing.
  for(const viewport of [{width:320,height:900},{width:390,height:900},{width:1280,height:900}]){
    const context=await browser.newContext({serviceWorkers:'block',viewport,colorScheme:'light',reducedMotion:'reduce'});
    try{
      const page=await context.newPage();await page.goto(origin+prefix);
      await page.addStyleTag({content:'html {font-size:200%}'});
      await page.evaluate(()=>document.fonts.ready);
      const navigation=await inspectNavigation(page);
      verifyNavigation(navigation,'');
      await save(page,viewport.width+'-light-header-enlarged-text');
      console.log('NAVIGATION ENLARGED TEXT '+viewport.width+'px passed');
    }finally{await context.close();}
  }

  // Actual paginated PDFs are separate from the 120 screen configurations.
  report.printDocuments=[];
  const printContext=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:900},colorScheme:'dark'});
  try{
    const page=await printContext.newPage();
    for(const [name,path] of [['claim','claims/MP-001/'],['figures','claims/LD-003/'],['messianic','research/messianic-interim-096/'],['last-days','research/last-days-synthesis/']]){
      await page.goto(origin+prefix+path);
      await page.locator('[data-print-research]').waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
      await page.emulateMedia({media:'print'});
      assert.equal(await page.locator('.site-header').isVisible(),false);
      assert.ok(await page.locator('[data-citation-reference]').isVisible());
      assert.ok(await page.locator('.print-url').isVisible());
      const file='print-'+name+'.pdf';
      const bytes=await page.pdf({path:new URL(file,output).pathname,format:'A4',printBackground:false,preferCSSPageSize:false,tagged:true});
      assert.ok(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-','Invalid PDF output');
      assert.ok(bytes.length>10000,'Unexpectedly small print output');
      report.printDocuments.push({name,file,bytes:bytes.length});
      await page.emulateMedia({media:'screen'});
      await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
      console.log('PRINT PDF '+name+' '+bytes.length+' bytes');
    }
  }finally{await printContext.close();}
} finally {
  await browser?.close();
  await server.shutdown();
  await Deno.writeTextFile(new URL('report.json',output),JSON.stringify(report,null,2)+'\n');
  console.log('AUDIT SUMMARY '+JSON.stringify({revision:report.revision,head:report.head,browser:report.browser,captures:report.captures.length,expected:cases.length*sizes.length*2,overflow:report.captures.filter(x=>x.overflow).map(x=>[x.name,x.viewport.width,x.colorScheme]),contrastFlagged:report.captures.filter(x=>x.contrast.distinctFlags).length,errors:report.errors}));
}
if(report.errors.length||report.captures.length!==cases.length*sizes.length*2) throw new Error('Audit execution incomplete; inspect logs and partial artifacts.');
