import assert from 'node:assert/strict';
import { readClaims } from './read-claims.mjs';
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
async function verifyResults(page,expectedIds,number=1,size=25){
  await page.waitForFunction(({ids,number,size})=>{
    const summary=document.querySelector('#claim-results');
    const actual=[...document.querySelectorAll('.claim-table tbody tr')].map(r=>r.dataset.claimId);
    return document.querySelector('.explorer')?.dataset.ready==='true'&&
      Number(summary?.dataset.matchingCount)===ids.length&&Number(summary?.dataset.page)===number&&Number(summary?.dataset.pageSize)===size&&
      JSON.stringify(actual)===JSON.stringify(ids.slice((number-1)*size,number*size));
  },{ids:expectedIds,number,size});
}
async function openFilters(page){
  const panel=page.locator('#claim-filter-panel');
  if(await panel.getAttribute('open')===null)await panel.locator('summary').click();
  assert.notEqual(await panel.getAttribute('open'),null);
}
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
    const context=await browser.newContext({serviceWorkers:'block',viewport,colorScheme:'light'});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    const homeClaims=(await readClaims()).claims;
    assert.equal(await page.locator('.home-collections .collection-entry').count(),3);
    for(const entry of await page.locator('.collection-entry').all()){
      const key=await entry.getAttribute('data-collection');
      const count=homeClaims.filter(c=>c.source_group===key).length;
      assert.equal(Number(await entry.locator('[data-collection-count]').getAttribute('data-collection-count')),count);
      assert.equal(new URL(await entry.getAttribute('href'),base).searchParams.get('group'),key);
    }
    for(const key of ['all','not_reviewed','draft','reviewed']){
      const count=key==='all'?homeClaims.length:homeClaims.filter(c=>c.research_status===key).length;
      assert.equal(Number(await page.locator('[data-progress-status="'+key+'"]').getAttribute('data-progress-count')),count);
    }
    const featuredIds=[...new Set(homeClaims.map(c=>c.source_group))].map(group=>homeClaims.find(c=>c.source_group===group&&c.analysis)?.id).filter(Boolean);
    assert.deepEqual(await page.locator('[data-featured-claim]').evaluateAll(els=>els.map(e=>e.dataset.featuredClaim)),featuredIds);
    assert.ok(await page.locator('.hero-credit a').isVisible());
    await noOverflow(page);
    await page.locator('#home-search-query').fill('MP-001');
    await page.getByRole('button',{name:'Search claims',exact:true}).click();
    await page.waitForURL(url=>url.pathname.endsWith('/claims/')&&url.searchParams.get('q')==='MP-001');
    await verifyResults(page,['MP-001']);
    await page.goto(base);
    await page.locator('[data-collection="messianic"]').click();
    await page.waitForURL('**/claims/?group=messianic');
    await verifyResults(page,homeClaims.filter(c=>c.source_group==='messianic').map(c=>c.id));
    await page.goto(base);
    console.log('Verified homepage discovery, counts, featured selection and search at '+viewport.width+'px.');

    // Frozen synthesis: exact data mapping, keyboard drilldowns, theme and back navigation.
    await page.goto(base+'research/');
    const researchClaims=(await readClaims()).claims;
    const researchAssessed=researchClaims.filter(c=>c.research_status==='draft'||c.research_status==='reviewed');
    assert.equal(await page.locator('[data-report]').count(),5);
    assert.equal(await page.locator('[data-report]').first().getAttribute('data-report'),'research/messianic-interim-252/');
    assert.equal(await page.locator('section[aria-labelledby="audit-reports"] a[href$="research/audit-252/"]').count(),1);
    assert.equal(await page.locator('main a[href*="/claims/MP-"],main a[href*="/claims/LD-"],main a[href*="/claims/FT-"]').count(),0,'Research duplicates individual inventory');
    assert.deepEqual(await page.locator('[data-report] time').evaluateAll(els=>els.map(e=>e.dateTime)),['2026-12-29','2026-12-20','2026-12-17','2026-12-12','2026-12-09']);
    for(const s of ['draft','reviewed','not_reviewed']){
      const link=page.locator('[data-total-status="'+s+'"]');
      assert.equal(Number(await link.getAttribute('data-count')),researchClaims.filter(c=>c.research_status===s).length);
      assert.equal(new URL(await link.getAttribute('href'),base).searchParams.get('status'),s);
    }
    for(const key of new Set(researchClaims.map(c=>c.source_group))){
      const row=page.locator('[data-collection-coverage="'+key+'"]');
      for(const s of ['draft','reviewed','not_reviewed']){
        const link=row.locator('[data-coverage-status="'+s+'"]');
        assert.equal(Number(await link.getAttribute('data-count')),researchClaims.filter(c=>c.source_group===key&&c.research_status===s).length);
        const url=new URL(await link.getAttribute('href'),base);
        assert.equal(url.searchParams.get('group'),key);
        assert.equal(url.searchParams.get('status'),s);
      }
    }
    const patterns=await page.locator('[data-pattern]').all();
    assert.equal(patterns.length,Math.min(10,new Set(researchAssessed.flatMap(c=>c.assessment.issues)).size));
    for(const row of patterns){
      const id=await row.getAttribute('data-pattern');
      assert.equal(Number(await row.getAttribute('data-count')),researchAssessed.filter(c=>c.assessment.issues.includes(id)).length);
      for(const link of await row.locator('[data-pattern-status]').all()){
        const s=await link.getAttribute('data-pattern-status');
        const url=new URL(await link.getAttribute('href'),base);
        assert.equal(url.searchParams.get('issue'),id);assert.equal(url.searchParams.get('status'),s);
        assert.equal(Number(await link.getAttribute('data-count')),researchAssessed.filter(c=>c.research_status===s&&c.assessment.issues.includes(id)).length);
      }
    }
    await page.locator('[data-collection-coverage="messianic"] [data-coverage-status="draft"]').click();
    await verifyResults(page,researchClaims.filter(c=>c.source_group==='messianic'&&c.research_status==='draft').map(c=>c.id));
    await page.goBack();await page.waitForURL('**/research/');
    const issueLink=page.locator('[data-pattern-status]').first();
    const url=new URL(await issueLink.getAttribute('href'),base);
    await issueLink.click();
    await verifyResults(page,researchClaims.filter(c=>c.research_status===url.searchParams.get('status')&&c.assessment.issues.includes(url.searchParams.get('issue'))).map(c=>c.id));
    await page.goBack();await page.waitForURL('**/research/');
    await noOverflow(page);
    console.log('Verified research index reports, live counts, filtered explorer links and Back at '+viewport.width+'px.');
    for(const size of [197,156]){
      await page.locator('h3 a[href$="research/messianic-interim-'+size+'/"]').click();
      await page.waitForURL('**/research/messianic-interim-'+size+'/');
      assert.equal(await page.locator('[data-measure]').count(),13);
      assert.equal(await page.locator('[data-measure="P1"] b').last().textContent(),size===197?'18.8%':'12.8%');
      const added=page.locator('[data-added]').last();
      await added.locator('summary').press('Enter');
      assert.equal(await added.locator('a:visible').count(),size===197?17:7);
      assert.equal(await page.locator('[data-quotations] li').count(),size===197?9:0);
      if(size===197){
        assert.deepEqual(await page.locator('[data-survivors]').evaluateAll(els=>els.map(el=>el.dataset.survivors)),['30','13','3','1']);
        const picker=page.locator('#ancestor');
        await picker.waitFor({state:'visible'});
        assert.equal(await page.locator('[data-result="follows"]').count(),6);
        await picker.selectOption({label:'Jesse'});
        assert.equal(await page.locator('[data-ancestor="David"]').getAttribute('data-result'),'open');
        assert.equal(await page.locator('[data-result="follows"]').count(),5);
        await picker.selectOption({label:'Adam and Eve'});
        assert.equal(await page.locator('[data-result="follows"]').count(),0);
        const last=page.locator('[data-survivors="1"]');
        await last.locator('summary').press('Enter');
        assert.equal(await last.locator('a:visible').textContent(),'MP-190');
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Snapshot overflow at '+viewport.width);
      await page.goBack();await page.waitForURL('**/research/');
    }
    await page.locator('h3 a[href$="research/messianic-interim-096/"]').click();
    await page.waitForURL('**/research/messianic-interim-096/');
    const snapshot=JSON.parse(await Deno.readTextFile(new URL('../data/research/messianic-interim-096.json',import.meta.url)));
    const statusOrder=['satisfied','uncertain','not_satisfied'];
    assert.equal(await page.locator('[data-coverage="assessed"]').innerText(),String(snapshot.scope.assessed));
    assert.deepEqual(await page.locator('.verdict-card').evaluateAll(rows=>rows.map(r=>Number(r.dataset.count))),[96,0,0,95]);
    assert.equal(await page.locator('[data-issue-row]:visible').count(),10);
    await page.locator('#all-issues summary').first().press('Enter');
    assert.equal(await page.locator('[data-issue-row]:visible').count(),snapshot.statistics.issues.length);
    for(const issue of snapshot.statistics.issues){
      const row=page.locator('[data-issue-row="'+issue.id+'"]');
      assert.equal(Number(await row.getAttribute('data-count')),issue.count);
      assert.deepEqual(await row.locator('.claim-links a').evaluateAll(els=>els.map(e=>e.textContent)),issue.claim_ids);
    }
    const firstIssue=page.locator('[data-issue-row]').first();
    await firstIssue.locator('summary').press('Enter');
    assert.ok(await firstIssue.locator('.claim-links a').first().isVisible());
    assert.equal(await firstIssue.locator('summary').evaluate(e=>document.activeElement===e),true);
    for(const c of snapshot.statistics.criteria){
      const row=page.locator('[data-criterion="'+c.id+'"]');
      assert.deepEqual(await row.locator('[data-status-count]').evaluateAll(els=>els.map(e=>[e.dataset.statusCount,Number(e.textContent)])),statusOrder.map(s=>[s,c.counts[s]]));
      assert.deepEqual(await row.locator('[data-segment]').evaluateAll(els=>els.map(e=>e.dataset.segment)),statusOrder.filter(s=>c.counts[s]>0));
      for(const s of statusOrder)assert.deepEqual(await row.locator('[data-membership="'+s+'"] a').evaluateAll(els=>els.map(e=>e.textContent)),c.claim_ids_by_status[s]);
    }
    assert.equal(await page.locator('[data-case]').count(),snapshot.case_studies.length);
    assert.equal(await page.locator('[data-overlap]').count(),snapshot.overlap_examples.length);
    for(const [i,e] of snapshot.overlap_examples.entries()){
      assert.deepEqual(await page.locator('[data-overlap="'+(i+1)+'"] .overlap-branches>li').evaluateAll(els=>els.map(e=>({label:e.querySelector('strong').textContent,claim_ids:[...e.querySelectorAll('a')].map(a=>a.textContent)}))),e.groups);
    }
    await page.locator('#criterion-table summary').press('Enter');
    assert.equal(await page.locator('#criterion-table tbody tr:visible').count(),9);
    await page.locator('[data-criterion="F1"] .criterion-drilldown summary').press('Enter');
    const drill=page.locator('[data-criterion="F1"] [data-membership="satisfied"] a').first();
    const href=await drill.getAttribute('href');
    await drill.press('Enter');
    await page.waitForURL(url=>url.pathname+url.hash===new URL(href,base).pathname+new URL(href,base).hash);
    assert.ok(await page.locator('#criterion-F1').isVisible());
    await page.goBack();
    await page.waitForURL('**/research/messianic-interim-096/');
    await page.goForward();
    await page.waitForURL(url=>url.hash==='#criterion-F1');
    await page.goBack();
    await page.locator('.case-study .source-links a').first().click();
    await page.waitForURL(url=>url.hash.startsWith('#source-'));
    assert.ok(await page.locator(new URL(page.url()).hash).isVisible());
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').press('Enter');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await noOverflow(page);
    await page.locator('#theme-toggle').press('Enter');
    await page.goto(base+'research/last-days-synthesis/');
    assert.ok(await page.locator('#outcomes').isVisible());
    const ldClaims=(await readClaims()).claims.filter(c=>c.source_group==='last_days');
    const ldReport=JSON.parse(await Deno.readTextFile(new URL('../data/research/last-days-synthesis.json',import.meta.url)));
    assert.equal(Number(await page.locator('[data-coverage="total"]').innerText()),ldClaims.length);
    for(const [name,key] of [['Textual support','textual_support'],['Fulfilment','fulfilment'],['Evidential value','evidential_value']]){
      const dimension=page.locator('[data-dimension="'+name+'"]');
      const values=await dimension.locator('[data-verdict-status]').evaluateAll(els=>Object.fromEntries(els.map(e=>[e.dataset.verdictStatus,Number(e.dataset.count)])));
      const expected=Object.fromEntries([...new Set(ldClaims.map(c=>c.assessment[key]))].map(s=>[s,ldClaims.filter(c=>c.assessment[key]===s).length]));
      assert.deepEqual(values,expected);
    }
    for(const row of await page.locator('[data-criterion]').all()){
      const id=await row.getAttribute('data-criterion');
      for(const s of statusOrder){
        const ids=ldClaims.filter(c=>c.assessment.standard_review?.criteria[id]?.status===s).map(c=>c.id);
        assert.equal(Number(await row.locator('[data-status-count="'+s+'"]').innerText()),ids.length);
        assert.deepEqual(await row.locator('[data-membership="'+s+'"] a').evaluateAll(els=>els.map(e=>e.textContent)),ids);
      }
    }
    const ldIssues=[...new Set(ldClaims.flatMap(c=>c.assessment.issues))];
    assert.equal(await page.locator('[data-issue-row]:visible').count(),Math.min(10,ldIssues.length));
    if(ldIssues.length>10)await page.locator('#all-issues summary').first().press('Enter');
    assert.equal(await page.locator('[data-issue-row]:visible').count(),ldIssues.length);
    for(const id of ldIssues)assert.deepEqual(await page.locator('[data-issue-row="'+id+'"] .claim-links a').evaluateAll(els=>els.map(e=>e.textContent)),ldClaims.filter(c=>c.assessment.issues.includes(id)).map(c=>c.id));
    assert.equal(await page.locator('[data-case]').count(),ldReport.partial_cases.length);
    for(const [i,e] of ldReport.overlap_examples.entries())assert.deepEqual(await page.locator('[data-overlap="'+(i+1)+'"] .claim-links a').evaluateAll(els=>els.map(e=>e.textContent)),e.ids);
    assert.equal(await page.locator('#coverage tbody td:first-of-type').evaluateAll(els=>els.reduce((sum,e)=>sum+Number(e.textContent),0)),ldClaims.length);
    await page.locator('#criterion-table summary').press('Enter');
    assert.equal(await page.locator('#criterion-table tbody tr:visible').count(),9);
    await page.locator('[data-criterion="F1"] .criterion-drilldown summary').press('Enter');
    const ldDrill=page.locator('[data-criterion="F1"] [data-membership="satisfied"] a').first();
    await ldDrill.press('Enter');await page.waitForURL(url=>url.hash==='#criterion-F1');
    assert.ok(await page.locator('#criterion-F1').isVisible());
    await page.goBack();await page.waitForURL('**/research/last-days-synthesis/');
    await noOverflow(page);
    console.log('Verified frozen messianic synthesis drilldowns and preserved Last Days route at '+viewport.width+'px.');
    await page.goto(base);

    await page.goto(base+'sources/');
    await page.waitForSelector('#source-directory[data-ready="true"]');
    const registryData=JSON.parse(await Deno.readTextFile(new URL('../data/sources.json',import.meta.url)));
    assert.equal(Number(await page.locator('#source-results').getAttribute('data-total')),Object.keys(registryData).length);
    assert.equal(await page.locator('[data-source-id]').count(),25);
    assert.equal(await page.locator('[data-backlink-claim]').count(),0,'Backlinks rendered before disclosure');
    assert.ok(await page.locator('body').evaluate(el=>el.querySelectorAll('*').length<2000),'Initial source DOM budget exceeded');
    assert.equal(await page.locator('[data-source-id]:visible').count(),25);
    await page.locator('#source-query').fill('science_growth');
    const sourceRow=page.locator('[data-source-id="science_growth"]');
    assert.ok(await sourceRow.isVisible());
    const researchRecords=(await readClaims()).claims;
    const directIds=researchRecords.filter(c=>c.analysis?.source_ids?.includes('science_growth')||Object.values(c.assessment.standard_review?.criteria??{}).some(r=>r.source_ids?.includes('science_growth'))).map(c=>c.id);
    assert.equal(await sourceRow.locator('.source-backlinks').getAttribute('data-backlinks-state'),'idle');
    await sourceRow.locator('.source-backlinks summary').press('Enter');
    await sourceRow.locator('.source-backlinks[data-backlinks-state="ready"]').waitFor();
    const backlinks=await sourceRow.locator('[data-backlink-claim]').evaluateAll(els=>els.map(e=>e.dataset.backlinkClaim));
    assert.ok(directIds.every(id=>backlinks.includes(id)));
    assert.equal(new Set(backlinks).size,backlinks.length);
    assert.equal(Number(await sourceRow.getAttribute('data-claim-count')),backlinks.length);
    assert.ok(await sourceRow.locator('[data-backlink-claim]').first().isVisible());
    await sourceRow.locator('a[href$="LD-001/#criterion-F1"]').click();
    await page.waitForURL(url=>url.hash==='#criterion-F1');
    assert.ok(await page.locator('#criterion-F1').isVisible());
    await page.goBack();await page.waitForURL(url=>url.pathname.endsWith('/sources/'));
    await page.goto(base+'sources/#source-science_growth');
    await page.waitForSelector('#source-directory[data-ready="true"]');
    assert.ok(await sourceRow.isVisible());
    await page.locator('#source-clear').click();
    await page.locator('#source-filters summary').press('Enter');
    await page.locator('#source-usage').selectOption('cited');
    assert.ok(await page.locator('[data-source-id]:visible').evaluateAll(els=>els.every(e=>Number(e.dataset.claimCount)>0)));
    await page.locator('#source-size').selectOption('50');
    assert.equal(await page.locator('[data-source-id]:visible').count(),50);
    assert.equal(await page.locator('[data-source-id]').count(),50);
    await page.locator('#source-next').click();
    assert.equal(await page.locator('#source-results').getAttribute('data-page'),'2');
    await page.goBack();
    assert.equal(await page.locator('#source-results').getAttribute('data-page'),'1');
    await page.locator('#source-query').fill('zzzz-unmatched-source-test');
    assert.ok(await page.locator('#source-empty').isVisible());
    await page.reload();await page.waitForSelector('#source-directory[data-ready="true"]');
    assert.ok(await page.locator('#source-empty').isVisible());
    await noOverflow(page);
    await page.route('**/sources/data/index.*.json',route=>route.fulfill({status:503,body:'Unavailable'}));
    await page.goto(base+'sources/');
    await page.getByRole('button',{name:'Retry source index'}).waitFor();
    assert.ok(await page.getByRole('link',{name:'Browse static directory'}).isVisible());
    await page.unroute('**/sources/data/index.*.json');
    await page.getByRole('button',{name:'Retry source index'}).click();
    await page.waitForSelector('#source-directory[data-ready="true"]');
    await page.route('**/sources/data/backlinks/science_growth.*.json',route=>route.fulfill({status:503,body:'Unavailable'}));
    await page.goto(base+'sources/#source-science_growth');
    await page.waitForSelector('#source-directory[data-ready="true"]');
    await sourceRow.locator('.source-backlinks summary').press('Enter');
    await sourceRow.getByRole('button',{name:'Retry references'}).waitFor();
    await page.unroute('**/sources/data/backlinks/science_growth.*.json');
    await sourceRow.getByRole('button',{name:'Retry references'}).click();
    await sourceRow.locator('.source-backlinks[data-backlinks-state="ready"]').waitFor();
    assert.ok(await sourceRow.locator('[data-backlink-claim]').first().isVisible());
    console.log('Verified source directory search, bounded DOM, lazy backlinks, failure/retry, pagination, anchors and history at '+viewport.width+'px.');
    // Citation tools: exact recorded fields, copy feedback, single and full matching exports.
    await page.goto(base+'sources/?q=science_growth');
    await page.waitForSelector('#source-directory[data-ready="true"]');
    const citationRow=page.locator('[data-source-id="science_growth"]');
    await citationRow.locator('.citation-tools summary').press('Enter');
    const citation= citationRow.locator('.citation-tools');
    const recorded=registryData.science_growth;
    assert.ok((await citation.locator('[data-citation-reference]').innerText()).includes(recorded.title));
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__testCitation=text;}}}));
    await citation.locator('[data-citation-action="copy"]').click();
    await citation.locator('[data-citation-status]').filter({hasText:'Reference copied.'}).waitFor();
    assert.ok((await page.evaluate(()=>window.__testCitation)).includes(recorded.url));
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Denied');}}}));
    await citation.locator('[data-citation-action="copy"]').click();
    await citation.locator('[data-citation-status]').filter({hasText:'Copy unavailable'}).waitFor();
    const [singleDownload]=await Promise.all([page.waitForEvent('download'),citation.locator('[data-citation-action="download"]').click()]);
    assert.equal(singleDownload.suggestedFilename(),'pus-source-science_growth.json');
    const single=JSON.parse(await Deno.readTextFile(await singleDownload.path()));
    assert.equal(single.length,1);assert.equal(single[0].title,recorded.title);assert.equal(single[0].URL,recorded.url);
    assert.ok(!('author' in single[0])&&!('issued' in single[0]));
    await citation.locator('[data-citation-format]').selectOption('ris');
    const [risDownload]=await Promise.all([page.waitForEvent('download'),citation.locator('[data-citation-action="download"]').click()]);
    const risText=await Deno.readTextFile(await risDownload.path());
    assert.ok(risText.includes('TI  - '+recorded.title)&&risText.includes('UR  - '+recorded.url));
    await page.locator('#source-clear').click();
    const [bulkDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#source-export-button').click()]);
    const exported=JSON.parse(await Deno.readTextFile(await bulkDownload.path()));
    assert.equal(exported.length,Object.keys(registryData).length);
    assert.equal(new Set(exported.map(r=>r.id)).size,exported.length);
    for(const entry of exported){const original=registryData[entry.id.slice('pus-source-'.length)];assert.equal(entry.title,original.title);assert.equal(entry.URL,original.url);assert.equal(entry.publisher,original.publisher);}
    await page.locator('#source-query').fill('zzzz-unmatched-source-test');
    assert.ok(await page.locator('#source-export-button').isDisabled());
    await page.goto(base+'claims/MP-001/');
    await page.locator('.citation-tools summary').press('Enter');
    assert.ok((await page.locator('[data-citation-reference]').innerText()).includes('MP-001'));
    assert.ok((await page.locator('[data-citation-reference]').innerText()).includes('Live claim record'));
    await noOverflow(page);
    await page.goto(base+'research/messianic-interim-096/');
    await page.locator('.citation-tools summary').press('Enter');
    assert.ok((await page.locator('[data-citation-reference]').innerText()).includes('Frozen research snapshot'));
    assert.ok((await page.locator('[data-citation-reference]').innerText()).includes('Basis commit:'));
    await noOverflow(page);
    console.log('Verified citation copying, failure fallback, CSL JSON/RIS and all-matching exports at '+viewport.width+'px.');

    await page.goto(base);

    await page.goto(base+'claims/passages/?q=Psalm+22%3A16');
    await page.waitForSelector('#passage-directory[data-ready="true"]');
    const passageRecords=(await readClaims()).claims;
    const recordedPassages=new Set(passageRecords.flatMap(c=>[...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[]),...(c.analysis?.biblical_context??[])].map(s=>s.reference)));
    assert.equal(await page.locator('[data-passage]').count(),recordedPassages.size);
    assert.ok(await page.locator('[data-passage]:visible').count()>0);
    const totalMatching=Number(await page.locator('#passage-results').getAttribute('data-matching'));
    await page.locator('#passage-role').selectOption('prediction');
    assert.ok(Number(await page.locator('#passage-results').getAttribute('data-matching'))<=totalMatching);
    assert.ok(await page.locator('[data-passage]:visible [data-role="prediction"]:visible').count()>0);
    assert.equal(await page.locator('[data-passage]:visible [data-role="context"]:visible').count(),0);
    await page.goBack();
    assert.equal(await page.locator('#passage-role').inputValue(),'all');
    await page.reload();await page.waitForSelector('#passage-directory[data-ready="true"]');
    assert.equal(await page.locator('#passage-query').inputValue(),'Psalm 22:16');
    await page.locator('#passage-clear').click();
    assert.equal(await page.locator('[data-passage]:visible').count(),25);
    await page.locator('#passage-next').click();
    assert.equal(await page.locator('#passage-results').getAttribute('data-page'),'2');
    await page.goBack();assert.equal(await page.locator('#passage-results').getAttribute('data-page'),'1');
    await page.locator('#passage-query').fill('zzzz-unmatched-passage');
    assert.ok(await page.locator('#passage-empty').isVisible());
    await page.goto(base+'claims/MP-001/');
    await page.locator('#scripture a[href*="claims/passages/"]').first().click();
    await page.waitForSelector('#passage-directory[data-ready="true"]');
    assert.ok(await page.locator('[data-passage]:visible [data-passage-claim="MP-001"]').count()>0);
    await noOverflow(page);
    console.log('Verified passage directory, role filtering, history and claim navigation at '+viewport.width+'px.');
    // Comparison uses exact canonical records and does not score missing criteria.
    await page.goto(base+'claims/MP-001/');
    await page.locator('a[href*="claims/compare/?left=MP-001"]').click();
    await page.waitForSelector('.comparison-app[data-ready="true"]');
    assert.equal(await page.locator('#compare-left').inputValue(),'MP-001');
    await page.locator('#compare-right-filter').fill('LD-001');
    await page.locator('#compare-right').selectOption('LD-001');
    await page.getByRole('button',{name:'Compare claims',exact:true}).click();
    await page.waitForSelector('[data-comparison-results]');
    const compareRecords=(await readClaims()).claims;
    const pairIds=['MP-001','LD-001'];
    assert.deepEqual(await page.locator('[data-compared-claim]').evaluateAll(els=>els.map(e=>e.dataset.comparedClaim)),pairIds);
    for(const id of pairIds){
      const c=compareRecords.find(c=>c.id===id);
      for(const [key,field] of [['textual','textual_support'],['fulfilment','fulfilment'],['evidence','evidential_value']]){
        assert.equal(await page.locator('[data-dimension="'+key+'"] [data-claim="'+id+'"] [data-value]').getAttribute('data-value'),c.assessment[field]);
      }
      for(const [role,refs] of [['prediction',c.scripture_as_cited],['fulfilment',c.fulfilment_scripture_as_cited??[]],['context',c.analysis?.biblical_context??[]]]){
        assert.deepEqual(await page.locator('[data-reference-role="'+role+'"] [data-claim="'+id+'"] [data-reference]').evaluateAll(els=>els.map(e=>e.textContent)),refs.map(r=>r.reference));
      }
      for(const criterion of ['P1','P2','P3','P4','F1','F2','E1','E2','E3'])assert.equal(await page.locator('[data-compare-criterion="'+criterion+'"] [data-claim="'+id+'"] .criterion-status').getAttribute('data-status'),c.assessment.standard_review?.criteria[criterion]?.status??'missing');
      assert.deepEqual(await page.locator('#compare-issues [data-claim="'+id+'"] [data-issue-id]').evaluateAll(els=>els.map(e=>e.dataset.issueId)),c.assessment.issues);
      assert.deepEqual(await page.locator('#compare-sources [data-claim="'+id+'"] [data-source-id]').evaluateAll(els=>els.map(e=>e.dataset.sourceId)),c.analysis?.source_ids??[]);
    }
    await page.locator('[data-compare-criterion="F1"] [data-claim="LD-001"] summary').press('Enter');
    assert.ok(await page.locator('[data-compare-criterion="F1"] [data-claim="LD-001"] a[href$="LD-001/#criterion-F1"]').isVisible());
    await noOverflow(page);
    await page.getByRole('button',{name:'Swap claims',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('[data-compared-claim]')?.dataset.comparedClaim==='LD-001');
    await page.goBack();await page.waitForFunction(()=>document.querySelector('[data-compared-claim]')?.dataset.comparedClaim==='MP-001');
    await page.reload();await page.waitForSelector('[data-comparison-results]');
    assert.equal(await page.locator('#compare-right').inputValue(),'LD-001');
    const pendingCompare=compareRecords.find(c=>c.research_status==='not_reviewed'&&!c.assessment.standard_review);
    await page.goto(base+'claims/compare/?left=MP-001&right='+pendingCompare.id);
    await page.waitForSelector('[data-comparison-results]');
    assert.equal(await page.locator('[data-compare-criterion] [data-claim="'+pendingCompare.id+'"] .criterion-status[data-status="missing"]').count(),9);
    await page.locator('#compare-right').selectOption('MP-001');
    assert.ok(await page.getByRole('button',{name:'Compare claims',exact:true}).isDisabled());
    await page.route('**/claims/compare/data/LD-001.*.json',route=>route.fulfill({status:503,body:'Unavailable'}));
    await page.goto(base+'claims/compare/?left=MP-001&right=LD-001');
    await page.locator('.comparison-app [role="alert"]').waitFor({state:'visible'});
    await page.unroute('**/claims/compare/data/LD-001.*.json');
    await page.getByRole('button',{name:'Retry comparison'}).click();await page.waitForSelector('[data-comparison-results]');
    await noOverflow(page);
    console.log('Verified claim comparison, exact roles/statuses, pending records, history and retry at '+viewport.width+'px.');
    await page.goto(base+'claims/LD-001/');
    await page.locator('a[href*="claims/relationships/?claim=LD-001"]').click();
    await page.waitForSelector('[data-relationship-results][data-root="LD-001"]');
    await page.locator('#relationship-kind').selectOption('passage');
    await page.locator('#relationship-edge').selectOption('passage:Daniel 12:4');
    assert.equal(await page.locator('[data-selected-edge]').getAttribute('data-selected-edge'),'passage:Daniel 12:4');
    assert.ok(await page.locator('[data-connected-claim="LD-002"]').isVisible());
    assert.ok(await page.locator('[data-graph-claim]').count()<=6);
    await page.locator('.relationship-directory summary').press('Enter');
    assert.equal(await page.locator('[data-relationship-key]:visible').count(),Number(await page.locator('#relationship-count').getAttribute('data-count')));
    await noOverflow(page);
    await page.reload();await page.waitForSelector('[data-selected-edge="passage:Daniel 12:4"]');
    await page.locator('[data-connected-claim="LD-002"] button').click();
    await page.waitForSelector('[data-relationship-results][data-root="LD-002"]');
    await page.goBack();await page.waitForSelector('[data-selected-edge="passage:Daniel 12:4"]');
    await page.locator('[data-connected-claim="LD-002"] a[href*="claims/compare/"]').click();
    await page.waitForSelector('[data-comparison-results]');
    assert.deepEqual(await page.locator('[data-compared-claim]').evaluateAll(els=>els.map(e=>e.dataset.comparedClaim)),['LD-001','LD-002']);
    await page.goto(base+'claims/relationships/?claim=LD-001&kind=source');
    await page.waitForSelector('[data-relationship-results]');
    assert.ok(Number(await page.locator('#relationship-count').getAttribute('data-count'))>0);
    await noOverflow(page);
    console.log('Verified relationship roles, focused graph, full list, recenter/history and comparison link at '+viewport.width+'px.');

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
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await noOverflow(page);
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').click();
    console.log('Verified evaluation standard navigation and layout at '+viewport.width+'px.');
    await page.goto(base+'methodology/issues/');
    assert.ok(await page.locator('#issue-circular_reasoning').isVisible(),'Glossary issue missing');
    assert.equal(await page.locator('.issue-category-nav a').count(),8);
    await page.locator('#issue-search').fill('circular reasoning');
    await page.waitForFunction(()=>document.querySelectorAll('[data-glossary-issue]:not([hidden])').length>=1&&document.querySelectorAll('[data-glossary-issue]:not([hidden])').length<document.querySelectorAll('[data-glossary-issue]').length);
    assert.ok(await page.locator('#issue-circular_reasoning').isVisible());
    await page.locator('#issue-circular_reasoning .glossary-count').click();
    await page.waitForURL('**/claims/?issue=circular_reasoning');
    await page.waitForFunction(()=>document.querySelector('#claim-issue')?.value==='circular_reasoning');
    const registry=JSON.parse(await Deno.readTextFile(new URL('../data/methodological-issues.json',import.meta.url)));
    const claims=(await readClaims()).claims;
    const expected=claims.filter(c=>c.assessment.issues.includes('circular_reasoning')).map(c=>c.id);
    assert.ok(expected.length>0);
    await verifyResults(page,expected);
    assert.equal(await page.locator('#claim-filter-panel').getAttribute('open')!==null,viewport.width>=1024);
    assert.equal(await page.locator('.active-filter[data-filter="issue"]').count(),1);
    await openFilters(page);
    await page.locator('#claim-issue-category').selectOption('measurement');
    await page.waitForFunction(()=>document.querySelector('#claim-issue')?.value==='all');
    const categoryIds=claims.filter(c=>c.assessment.issues.some(id=>registry.issues[id].category==='measurement')).map(c=>c.id);
    await verifyResults(page,categoryIds);
    assert.equal(new URL(page.url()).searchParams.get('category'),'measurement');
    assert.equal(new URL(page.url()).searchParams.has('issue'),false);
    await page.locator('.active-filter[data-filter="category"]').click();
    await verifyResults(page,claims.map(c=>c.id));
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'claim-filter-summary','Chip removal loses focus');
    assert.equal(new URL(page.url()).searchParams.has('category'),false);
    await page.goBack();await verifyResults(page,categoryIds);
    assert.equal(await page.locator('.active-filter[data-filter="category"]').count(),1);
    await page.locator('.clear-active-filters').click();
    await verifyResults(page,claims.map(c=>c.id));
    assert.equal(new URL(page.url()).search,'');
    await noOverflow(page);
    await page.goto(base+'claims/?group=messianic&mode=pages');
    const messianicIds=claims.filter(c=>c.source_group==='messianic').map(c=>c.id);
    await verifyResults(page,messianicIds);
    await page.locator('.claim-pagination button').last().click();
    await verifyResults(page,messianicIds,2);
    assert.equal(new URL(page.url()).searchParams.get('page'),'2');
    await page.goBack();await verifyResults(page,messianicIds);
    await page.goForward();await verifyResults(page,messianicIds,2);
    await page.reload();await verifyResults(page,messianicIds,2);
    await openFilters(page);
    await page.locator('#claim-page-size').selectOption('50');
    await verifyResults(page,messianicIds,1,50);
    assert.equal(new URL(page.url()).searchParams.get('size'),'50');
    assert.equal(new URL(page.url()).searchParams.has('page'),false);
    await openFilters(page);
    await page.locator('#claim-status').selectOption('draft');
    const draftIds=claims.filter(c=>c.source_group==='messianic'&&c.research_status==='draft').map(c=>c.id);
    await verifyResults(page,draftIds,1,50);
    await page.goBack();await verifyResults(page,messianicIds,1,50);
    const search=page.locator('#claim-search');
    await search.fill('Galatians 4:4-5');
    await page.waitForFunction(()=>[...document.querySelectorAll('.claim-table tbody tr')].some(r=>r.dataset.claimId==='MP-001')&&Number(document.querySelector('#claim-results')?.dataset.matchingCount)<356);
    const fullReferenceIds=await page.locator('.claim-table tbody tr').evaluateAll(rows=>rows.map(r=>r.dataset.claimId));
    await search.fill('Gal 4:4–5');
    await verifyResults(page,fullReferenceIds,1,50);
    assert.equal(new URL(page.url()).searchParams.get('q'),'Gal 4:4–5');
    await page.reload();await verifyResults(page,fullReferenceIds,1,50);
    await page.locator('#claim-search').fill('nonexistent-claim-fixture-xyz');
    await verifyResults(page,[],1,50);
    assert.ok(await page.locator('.empty-state').isVisible());
    await page.goto(base+'claims/?group=messianic&page=999999&size=50&status=invalid');
    await verifyResults(page,messianicIds,Math.ceil(messianicIds.length/50),50);
    assert.equal(new URL(page.url()).searchParams.has('status'),false);
    await noOverflow(page);
    console.log('Verified shareable search, exact paginated result membership, history and empty state at '+viewport.width+'px.');
    // Contextual option counts predict the exact results after selecting a facet.
    await page.goto(base+'claims/?group=messianic&book=psalm&mode=pages');
    const psalms=claims.filter(c=>c.source_group==='messianic'&&[...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[])].some(r=>/^psalms?\s*\d/i.test(r.reference)));
    const psalmIds=psalms.map(c=>c.id);
    assert.ok(psalmIds.length>0);
    await verifyResults(page,psalmIds);
    assert.equal(await page.locator('.active-filter[data-filter="book"]').count(),1);
    await openFilters(page);
    const countFor=async(id,value)=>Number(await page.locator('#claim-'+id+' option[value="'+value+'"]').getAttribute('data-count'));
    assert.equal(await countFor('status','all'),psalms.length);
    assert.equal(await countFor('status','draft'),psalms.filter(c=>c.research_status==='draft').length);
    assert.equal(await countFor('status','reviewed'),psalms.filter(c=>c.research_status==='reviewed').length);
    assert.equal(await countFor('textual','interpretive_extension'),psalms.filter(c=>c.assessment.textual_support==='interpretive_extension').length);
    assert.equal(await countFor('fulfilment','not_demonstrated'),psalms.filter(c=>c.assessment.fulfilment==='not_demonstrated').length);
    assert.equal(await countFor('evidence','not_established'),psalms.filter(c=>c.assessment.evidential_value==='not_established').length);
    await page.locator('#claim-textual').selectOption('interpretive_extension');
    const textual=psalms.filter(c=>c.assessment.textual_support==='interpretive_extension');
    await verifyResults(page,textual.map(c=>c.id));
    assert.equal(await countFor('fulfilment','not_demonstrated'),textual.filter(c=>c.assessment.fulfilment==='not_demonstrated').length);
    await page.locator('#claim-fulfilment').selectOption('not_demonstrated');
    const combined=textual.filter(c=>c.assessment.fulfilment==='not_demonstrated');
    await verifyResults(page,combined.map(c=>c.id));
    assert.equal(await countFor('evidence','not_established'),combined.filter(c=>c.assessment.evidential_value==='not_established').length);
    await page.locator('#claim-evidence').selectOption('not_established');
    const assessed=combined.filter(c=>c.assessment.evidential_value==='not_established');
    await verifyResults(page,assessed.map(c=>c.id));
    await page.reload();await verifyResults(page,assessed.map(c=>c.id));
    await page.locator('.active-filter[data-filter="evidence"]').click();
    await verifyResults(page,combined.map(c=>c.id));
    await page.goBack();await verifyResults(page,assessed.map(c=>c.id));
    await page.goto(base+'claims/?group=messianic&book=galatians');
    const galatians=claims.filter(c=>c.source_group==='messianic'&&[...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[])].some(r=>/^galatians\s*\d/i.test(r.reference)));
    await verifyResults(page,galatians.map(c=>c.id));
    assert.ok(galatians.some(c=>c.id==='MP-001'),'Book facet must include fulfilment passages');
    await page.goto(base+'claims/?group=messianic&book=invalid&textual=invalid&fulfilment=invalid&evidence=invalid');
    await verifyResults(page,messianicIds);
    for(const key of ['book','textual','fulfilment','evidence'])assert.equal(new URL(page.url()).searchParams.has(key),false);
    await noOverflow(page);
    console.log('Verified contextual counts, cited book roles, assessment facets and URL restoration at '+viewport.width+'px.');
    // Research text loads only on demand; keep exact inventory search semantics.
    let indexRequests=0;
    const trackIndex=req=>{if(/\/claims\/search-index\.[a-f0-9]{64}\.json$/.test(new URL(req.url()).pathname))indexRequests++;};
    page.on('request',trackIndex);
    await page.goto(base+'claims/?q=exclusive%20maternity');
    await verifyResults(page,[]);
    assert.equal(indexRequests,0,'Inventory search fetched research text');
    await page.locator('#claim-research-scope').check();
    const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015\u2212]/g,'-').replace(/\s*([:-])\s*/g,'$1').replace(/\s+/g,' ').trim();
    const researchIds=claims.filter(c=>{
      const a=c.analysis??{};
      const fields=[c.source_claim_summary,c.poster_claim_summary,a.text_summary,a.literary_historical_context,a.original_language,a.interpretation,a.empirical_verification,a.logical_analysis,a.counterargument,a.conclusion,...(a.key_findings??[]),...(a.open_questions??[]),...Object.values(c.assessment.standard_review?.criteria??{}).map(r=>r.reason)];
      return fields.some(s=>typeof s==='string'&&normalize(s).includes('exclusive maternity'));
    }).map(c=>c.id);
    assert.ok(researchIds.includes('MP-001'));
    await verifyResults(page,researchIds);
    assert.equal(indexRequests,1);
    assert.equal(new URL(page.url()).searchParams.get('scope'),'research');
    const counterargumentLink=page.locator('tr[data-claim-id="MP-001"] .research-match a[href$="#counterarguments"]');
    assert.ok(await counterargumentLink.isVisible(),'Research match must link to the matching section');
    await page.reload();await verifyResults(page,researchIds);
    await page.locator('#claim-research-scope').uncheck();
    await verifyResults(page,[]);
    await page.goBack();await verifyResults(page,researchIds);
    // Reference-shaped searches deliberately preserve citation-only results.
    await page.goto(base+'claims/?scope=research&q=Gal%204:4-5');
    await page.waitForFunction(()=>document.querySelector('.explorer')?.dataset.ready==='true'&&[...document.querySelectorAll('.claim-table tbody tr')].some(r=>r.dataset.claimId==='MP-001'));
    assert.equal(await page.locator('#claim-results').getAttribute('data-research-index'),'idle');
    // Simulate an unavailable index: do not claim zero results, and provide retry.
    await page.route('**/claims/search-index.*.json',route=>route.fulfill({status:503,body:'Unavailable'}));
    await page.goto(base+'claims/?scope=research&q=exclusive%20maternity');
    await page.getByRole('heading',{name:'Research search could not load'}).waitFor();
    assert.equal(await page.locator('#claim-results').getAttribute('data-matching-count'),null);
    await page.unroute('**/claims/search-index.*.json');
    await page.getByRole('button',{name:'Retry research search'}).click();
    await verifyResults(page,researchIds);
    await noOverflow(page);
    page.off('request',trackIndex);
    console.log('Verified lazy research search, match links, history, failure and retry at '+viewport.width+'px.');
    // Continuous browsing is default; auto batches never skip or duplicate rows.
    await page.goto(base+'claims/?group=messianic');
    await verifyResults(page,messianicIds);
    assert.equal(await page.locator('#claim-browsing-mode').inputValue(),'continuous');
    const loaded=async count=>page.waitForFunction(({ids,count})=>{
      const summary=document.querySelector('#claim-results');
      const actual=[...document.querySelectorAll('.claim-table tbody tr')].map(r=>r.dataset.claimId);
      return document.querySelector('.explorer')?.dataset.ready==='true'&&summary?.dataset.browsingMode==='continuous'&&Number(summary.dataset.matchingCount)===ids.length&&JSON.stringify(actual)===JSON.stringify(ids.slice(0,count));
    },{ids:messianicIds,count});
    const approachEnd=()=>page.locator('.claim-load-sentinel').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    for(const count of [50,75,100]){
      await approachEnd();
      await loaded(count);
    }
    assert.equal(await page.locator('.continuous-results-end').getAttribute('data-auto-stop'),'true');
    await approachEnd();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await loaded(100);
    assert.equal(new URL(page.url()).searchParams.get('loaded'),'100');
    // Explicit continuation from the stopping point restores focus to the first new result.
    await page.getByRole('button',{name:'Load 25 more claims'}).click();
    await loaded(125);
    assert.equal(await page.evaluate(()=>document.activeElement?.closest('tr')?.dataset.claimId),messianicIds[100]);
    await openFilters(page);
    await page.locator('#claim-auto-loading').uncheck();
    await approachEnd();
    await loaded(125);
    assert.equal(new URL(page.url()).searchParams.get('auto'),'0');
    // Return to a result below the initial batch, with the same row and viewport offset.
    const returning=page.locator('.claim-table tr[data-claim-id="'+messianicIds[110]+'"] .claim-title a[href$="/claims/'+messianicIds[110]+'/"]');
    await returning.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const rowOffset=await returning.evaluate(el=>el.closest('tr').getBoundingClientRect().top);
    await returning.click();
    await page.waitForURL('**/claims/'+messianicIds[110]+'/');
    await page.goBack();
    await loaded(125);
    await page.waitForFunction(({id,offset})=>{
      const row=document.querySelector('tr[data-claim-id="'+id+'"]');
      return row&&Math.abs(row.getBoundingClientRect().top-offset)<8;
    },{id:messianicIds[110],offset:rowOffset});
    await page.reload();await loaded(125);
    await openFilters(page);
    await page.locator('#claim-browsing-mode').selectOption('pages');
    await verifyResults(page,messianicIds);
    assert.equal(new URL(page.url()).searchParams.get('mode'),'pages');
    await page.locator('#claim-browsing-mode').selectOption('continuous');
    await loaded(25);
    await page.locator('#claim-filter-panel').getByRole('button',{name:'Done',exact:true}).click();
    assert.equal(await page.locator('#claim-filter-panel').getAttribute('open'),null);
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'claim-filter-summary');
    await page.locator('#claim-filter-summary').press('Enter');
    assert.notEqual(await page.locator('#claim-filter-panel').getAttribute('open'),null);
    await noOverflow(page);
    console.log('Verified continuous batches, stopping point, manual loading, return position and browsing-mode switch at '+viewport.width+'px.');
    await page.goto(base+'claims/MP-001/');
    assert.ok(await page.locator('#key-findings').isVisible());
    assert.ok(await page.locator('#assessment').isVisible());
    const layout=await page.evaluate(()=>{const article=document.querySelector('.research-article').getBoundingClientRect();const context=document.querySelector('#context-references').getBoundingClientRect();return {articleRight:article.right,articleBottom:article.bottom,contextLeft:context.left,contextTop:context.top};});
    if(viewport.width>850)assert.ok(layout.contextLeft>=layout.articleRight,'Context references must be beside the article on desktop');
    else assert.ok(layout.contextTop>=layout.articleBottom-1,'Context references must follow the article on mobile');
    await noOverflow(page);
    assert.ok(await page.locator('[data-scripture-role="prediction"]').getByText('Genesis 3:15').isVisible());
    assert.ok(await page.locator('[data-scripture-role="claimed-fulfilment"]').getByText('Galatians 4:4-5').isVisible());
    await noOverflow(page);
    // The section navigation is compact on mobile, persistent on spacious desktop.
    const contents=page.locator('#claim-contents');
    const spacious=viewport.width>=1120&&viewport.height>=512;
    if(spacious)await page.waitForFunction(()=>document.querySelector('#claim-contents').open);
    else{
      assert.equal(await contents.getAttribute('open'),null,'Mobile contents should start collapsed');
      await contents.locator('summary').click();
    }
    await contents.locator('a[href="#key-findings"]').click();
    await page.waitForURL('**/#key-findings');
    await page.waitForFunction(()=>{
      const target=document.querySelector('#key-findings').getBoundingClientRect();
      const header=document.querySelector('.site-header').getBoundingClientRect();
      return target.top>=Math.max(0,header.bottom)-1&&target.top<innerHeight;
    });
    if(spacious){
      await contents.locator('a[href="#analysis"]').click();
      await page.waitForURL('**/#analysis');
      await page.waitForFunction(()=>{
        const toc=document.querySelector('#claim-contents');
        const b=toc.getBoundingClientRect(),h=document.querySelector('.site-header').getBoundingClientRect();
        return getComputedStyle(toc).position==='sticky'&&b.top>=Math.max(0,h.bottom)-1&&b.top<innerHeight&&b.bottom<=innerHeight+1;
      });
    }
    assert.equal(await page.locator('.detail-sidebar .issue-badge-list').count(),0,'Duplicate issue preview remains');
    await noOverflow(page);
    const criterionClaim=claims.find(c=>c.assessment.standard_review&&Object.keys(c.assessment.standard_review.criteria).length);
    assert.ok(criterionClaim,'Criterion review fixture missing');
    const criterion=Object.keys(criterionClaim.assessment.standard_review.criteria)[0];
    await page.goto(base+'claims/'+criterionClaim.id+'/#criterion-'+criterion);
    await page.locator('#criterion-'+criterion).waitFor({state:'visible'});
    assert.notEqual(await page.locator('#criterion-review').getAttribute('open'),null,'Deep link did not open criterion review');
    await page.waitForFunction(id=>{
      const target=document.getElementById(id).getBoundingClientRect();
      const header=document.querySelector('.site-header').getBoundingClientRect();
      return target.top>=Math.max(0,header.bottom)-1&&target.top<innerHeight;
    },'criterion-'+criterion);
    await noOverflow(page);
    const pending=claims.find(c=>c.research_status==='not_reviewed');
    assert.ok(pending,'Pending claim fixture missing');
    await page.goto(base+'claims/'+pending.id+'/');
    assert.equal(await page.locator('#key-findings').getAttribute('data-summary-mode'),'pending');
    assert.equal(await page.locator('#claim-contents a[href="#analysis"]').count(),0);
    await noOverflow(page);
    console.log('Verified claim contents, criterion deep links and pending state at '+viewport.width+'px.');
    // Regression: summaries are not capped at three findings.
    const extendedSummary=claims.find(c=>c.id==='MP-049');
    assert.ok(extendedSummary.analysis.key_findings.length>3,'Regression fixture must exceed the former limit');
    await page.goto(base+'claims/MP-049/');
    const findingItems=page.locator('#key-findings .key-findings-list > li');
    assert.equal(await findingItems.count(),extendedSummary.analysis.key_findings.length,'All findings must render');
    assert.deepEqual(await findingItems.allTextContents(),extendedSummary.analysis.key_findings,'Finding text and order must be preserved');
    for(const item of await findingItems.all())assert.ok(await item.isVisible(),'Finding is hidden');
    await noOverflow(page);
    await page.goto(base+'claims/LD-018/');
    const issue=page.locator('details[data-issue="circular_reasoning"]');
    await issue.locator('summary').click();
    assert.ok(await issue.locator('.issue-detail-body').isVisible());
    const icon=issue.locator('svg use');
    assert.ok((await icon.getAttribute('href')).endsWith('#refresh-cw'));
    assert.ok(await issue.locator('.issue-icon').evaluate(el=>{const b=el.getBBox();return b.width>0&&b.height>0;}),'Icon did not render');
    const light=await issue.locator('summary .issue-icon').evaluate(el=>getComputedStyle(el).color);
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').click();
    const dark=await issue.locator('summary .issue-icon').evaluate(el=>getComputedStyle(el).color);
    assert.notEqual(light,dark,'Issue color should adapt to dark mode');
    await noOverflow(page);
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').click();
    await issue.locator('.issue-detail-body a').click();
    await page.waitForURL('**/methodology/issues/#issue-circular_reasoning');
    assert.ok(await page.locator('#issue-circular_reasoning').isVisible());
    await noOverflow(page);
    console.log('Verified issue filters, glossary, icon rendering and theme colors at '+viewport.width+'px.');
    await page.goto(base+'claims/LD-003/');
    assert.ok(await page.locator('#assessment a[href*="methodology/#criteria"]').isVisible(),'Claim assessment standard link missing');
    await ready(page,'ld003-connectivity','chart');
    await ready(page,'ld003-possibility','argument');
    await page.locator('#ld003-connectivity summary').click();assert.ok(await page.locator('#ld003-connectivity table').isVisible());
    await page.locator('#theme-toggle').focus();await page.locator('#theme-toggle').click();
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
  const nojs=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},javaScriptEnabled:false,colorScheme:'dark',reducedMotion:'reduce'});
  const staticPage=await nojs.newPage();
  await staticPage.goto(base+'sources/#source-science_growth');
  await staticPage.locator('#source-science_growth a').click();
  await staticPage.waitForURL(url=>url.pathname.includes('/sources/directory/')&&url.hash==='#source-science_growth');
  await staticPage.locator('#source-science_growth .citation-tools summary').press('Enter');
  assert.ok(await staticPage.locator('#source-science_growth [data-citation-reference]').isVisible());
  assert.equal(await staticPage.locator('#source-science_growth [data-citation-controls]').isVisible(),false);
  assert.ok(await staticPage.locator('#source-science_growth').isVisible());
  assert.equal(await staticPage.locator('#source-search').isVisible(),false);
  await staticPage.locator('#source-science_growth .source-backlinks summary').press('Enter');
  assert.ok(await staticPage.locator('#source-science_growth [data-backlink-claim]').first().isVisible());
  await staticPage.goto(base+'research/messianic-interim-096/');
  await staticPage.locator('[data-criterion="E3"] .criterion-drilldown summary').press('Enter');
  assert.equal(await staticPage.locator('[data-criterion="E3"] [data-membership="not_satisfied"] a:visible').count(),96);
  await staticPage.locator('#criterion-table summary').press('Enter');
  assert.equal(await staticPage.locator('#criterion-table tbody tr:visible').count(),9);
  await noOverflow(staticPage);
  await staticPage.goto(base);
  await staticPage.locator('#home-search-query').fill('MP-001');
  await staticPage.getByRole('button',{name:'Search claims',exact:true}).click();
  await staticPage.waitForURL(url=>url.pathname.endsWith('/claims/')&&url.searchParams.get('q')==='MP-001');
  assert.ok(await staticPage.locator('.static-claim-index').isVisible());
  await staticPage.goto(base+'claims/');
  const allClaims=(await readClaims()).claims;
  assert.equal(await staticPage.locator('.explorer').isVisible(),false,'Inert explorer visible without JavaScript');
  assert.equal(await staticPage.locator('.claim-preview tbody tr:visible').count(),25,'Static preview missing without JavaScript');
  await staticPage.locator('.static-claim-index a').click();
  await staticPage.waitForURL('**/claims/directory/');
  assert.equal(await staticPage.locator('.static-claim-index li a').count(),allClaims.length,'Complete no-JS inventory missing');
  assert.ok(await staticPage.locator('.static-claim-index li a').first().isVisible());
  await staticPage.goto(base+'claims/LD-003/');
  assert.ok(await staticPage.locator('#ld003-connectivity .chart-dark svg').isVisible(),'Static dark chart unavailable');
  assert.ok(await staticPage.locator('#ld003-possibility .argument-static').isVisible(),'Static argument unavailable');
  await staticPage.locator('#ld003-connectivity summary').click();assert.ok(await staticPage.locator('#ld003-connectivity table').isVisible());
  await noOverflow(staticPage);
  console.log('Verified static chart, argument and data table without JavaScript.');
  await staticPage.goto(base+'claims/MP-001/');
  const staticContents=staticPage.locator('#claim-contents');
  assert.equal(await staticContents.getAttribute('open'),null);
  await staticContents.locator('summary').press('Enter');
  assert.notEqual(await staticContents.getAttribute('open'),null);
  await staticContents.locator('a[href="#key-findings"]').press('Enter');
  await staticPage.waitForURL('**/#key-findings');
  await noOverflow(staticPage);
  console.log('Verified native claim contents without JavaScript.');
  // The normal-motion desktop/mobile tests above exercise real pointer clicks.
  // This no-script test also checks the native keyboard interaction without
  // depending on pointer stability during long-page fragment scrolling.
  await staticPage.goto(base+'claims/LD-018/#identified-issues');
  assert.equal(await staticPage.locator('html').evaluate(el=>getComputedStyle(el).scrollBehavior),'auto','Reduced-motion scrolling must be immediate');
  const staticIssue=staticPage.locator('details[data-issue="circular_reasoning"]');
  const staticSummary=staticIssue.locator('summary');
  const staticBody=staticIssue.locator('.issue-detail-body');
  await staticSummary.waitFor({state:'visible'});
  assert.equal(await staticIssue.getAttribute('open'),null,'Issue starts expanded unexpectedly');
  assert.equal(await staticBody.isVisible(),false,'Collapsed definition is visible');
  await staticSummary.press('Enter');
  await staticBody.waitFor({state:'visible'});
  assert.notEqual(await staticIssue.getAttribute('open'),null,'Native summary did not open without JavaScript');
  await staticSummary.press('Enter');
  await staticBody.waitFor({state:'hidden'});
  assert.equal(await staticIssue.getAttribute('open'),null,'Native summary did not close without JavaScript');
  await staticSummary.press('Enter');
  await staticBody.waitFor({state:'visible'});
  const staticLink=staticBody.locator('a');
  await Promise.all([
    staticPage.waitForURL('**/methodology/issues/#issue-circular_reasoning'),
    staticLink.press('Enter')
  ]);
  assert.ok(await staticPage.locator('#issue-circular_reasoning').isVisible(),'Static glossary unavailable');
  await noOverflow(staticPage);
  await staticPage.goto(base+'claims/passages/');
  assert.ok(await staticPage.locator('[data-passage]:visible').count()>25);
  assert.equal(await staticPage.locator('#passage-controls').isVisible(),false);
  await noOverflow(staticPage);
  await staticPage.goto(base+'claims/compare/');
  assert.equal(await staticPage.locator('.comparison-app').isVisible(),false);
  assert.ok(await staticPage.getByRole('link',{name:'complete claim inventory'}).isVisible());
  await noOverflow(staticPage);
  await staticPage.goto(base+'claims/relationships/');
  assert.equal(await staticPage.locator('.relationships-app').isVisible(),false);
  assert.ok(await staticPage.getByRole('link',{name:'source directory',exact:true}).isVisible());
  await noOverflow(staticPage);await nojs.close();
  // Print commands must preserve disclosure state, including on cancellation.
  const printContext=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:800},colorScheme:'dark'});
  try{
    const printPage=await printContext.newPage();
    await printPage.goto(base+'claims/LD-003/');
    await printPage.locator('[data-print-research]').waitFor({state:'visible'});
    const review=printPage.locator('#criterion-review');
    assert.equal(await review.getAttribute('open'),null);
    const before=await printPage.locator('details').evaluateAll(els=>els.map(e=>e.open));
    await printPage.evaluate(()=>{window.print=()=>{window.__printInvoked=true;window.dispatchEvent(new Event('beforeprint'));};});
    await printPage.locator('[data-print-research]').click();
    assert.equal(await printPage.evaluate(()=>window.__printInvoked),true);
    assert.ok(await review.locator('#criterion-P1').isVisible());
    await printPage.emulateMedia({media:'print'});
    assert.equal(await printPage.locator('.site-header').isVisible(),false);
    assert.equal(await printPage.locator('.claim-contents').isVisible(),false);
    assert.equal(await printPage.locator('.claim-detail-grid').evaluate(el=>getComputedStyle(el).display),'block');
    assert.equal(await printPage.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
    assert.ok(await printPage.locator('#ld003-connectivity .chart-light svg').isVisible());
    assert.equal(await printPage.locator('#ld003-connectivity .chart-dark').isVisible(),false);
    assert.ok(await printPage.locator('#ld003-connectivity table').isVisible());
    assert.ok(await printPage.locator('#ld003-possibility .argument-static').isVisible());
    assert.ok(await printPage.locator('#context-references').isVisible());
    assert.ok(await printPage.locator('[data-citation-reference]').isVisible());
    await printPage.emulateMedia({media:'screen'});
    await printPage.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    assert.deepEqual(await printPage.locator('details').evaluateAll(els=>els.map(e=>e.open)),before);
    for(const slug of ['messianic-interim-096','messianic-interim-156','messianic-interim-197','last-days-synthesis']){
      await printPage.goto(base+'research/'+slug+'/');
      await printPage.locator('[data-print-research]').waitFor({state:'visible'});
      const initial=await printPage.locator('details').evaluateAll(els=>els.map(e=>e.open));
      await printPage.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
      await printPage.emulateMedia({media:'print'});
      assert.equal(await printPage.locator('[data-criterion]:visible').count(),9);
      assert.equal(await printPage.locator('[data-issue-row]:visible').count(),await printPage.locator('[data-issue-row]').count());
      assert.equal(await printPage.locator('#criterion-table tbody tr:visible').count(),9);
      assert.equal(await printPage.locator('.criterion-drilldown:visible').count(),0);
      assert.ok(await printPage.locator('.verdict-distribution').first().isVisible());
      assert.ok(await printPage.locator('[data-citation-reference]').isVisible());
      assert.equal(await printPage.locator('.overlap-figure').first().isVisible(),true);
      assert.ok(await printPage.locator('.case-study').first().isVisible());
      await printPage.emulateMedia({media:'screen'});
      await printPage.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
      assert.deepEqual(await printPage.locator('details').evaluateAll(els=>els.map(e=>e.open)),initial);
    }
    console.log('Verified print media, light static figures, full issue/criterion counts and disclosure restoration.');
  }finally{await printContext.close();}

  console.log('Verified native keyboard expansion, collapse and glossary navigation without JavaScript.');
}finally{await browser?.close();await server.shutdown();}
