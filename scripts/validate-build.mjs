import assert from 'node:assert/strict';
import { readClaims } from './read-claims.mjs';
import {plainCitation,serializeCitations} from '../src/lib/citations.ts';
const dir=new URL('../data/visualizations/',import.meta.url);
let count=0;
for await(const entry of Deno.readDir(dir)){
  if(!entry.isFile||!entry.name.endsWith('.json'))continue;
  const record=JSON.parse(await Deno.readTextFile(new URL(entry.name,dir)));
  const html=await Deno.readTextFile(new URL('../dist/claims/'+record.claim_id+'/index.html',import.meta.url));
  for(const f of record.figures){
    const start=html.indexOf('id="'+f.id+'"');
    assert.ok(start>=0,'Missing figure: '+f.id);
    const end=html.indexOf('</figure>',start);assert.ok(end>start,'Unclosed figure: '+f.id);
    const chunk=html.slice(start,end);
    assert.ok(chunk.includes('data-figure-type="'+f.type+'"'),'Missing figure type: '+f.type);
    assert.ok(chunk.includes('figure-sources'),'Missing sources: '+f.id);
    if(f.type==='chart'){assert.ok(chunk.includes('chart-static')&&chunk.includes('<svg')&&chunk.includes('View underlying data'),'Missing static chart or data fallback');}
    if(f.type==='argument'){assert.ok(chunk.includes('argument-static')&&chunk.includes('Read the argument in text'),'Missing argument fallback');}
    count++;
  }
}
console.log('Verified '+count+' figures in generated claim pages.');

const standard=JSON.parse(await Deno.readTextFile(new URL('../data/evaluation-standard.json',import.meta.url)));
const methodology=await Deno.readTextFile(new URL('../dist/methodology/index.html',import.meta.url));
for(const c of standard.stages.flatMap(s=>s.criteria))assert.ok(methodology.includes('id="criterion-'+c.id+'"'),'Missing published criterion: '+c.id);
for(const id of Object.keys(standard.sources))assert.ok(methodology.includes('id="source-'+id+'"'),'Missing methodology reference: '+id);
for(const path of ['index.html','claims/LD-003/index.html','claims/LD-007/index.html']){const html=await Deno.readTextFile(new URL('../dist/'+path,import.meta.url));assert.ok(html.includes('methodology/#evaluation-standard'),'Missing prominent standard link: '+path);}
console.log('Verified public evaluation standard and prominent links.');

assert.ok(methodology.includes('id="conditional-prophecy"'),'Missing conditional prophecy discussion');
assert.ok(methodology.includes('standard-conditional-table'),'Missing conditional outcome table');

const issueRegistry=JSON.parse(await Deno.readTextFile(new URL('../data/methodological-issues.json',import.meta.url)));
const claims=(await readClaims()).claims;
const glossary=await Deno.readTextFile(new URL('../dist/methodology/issues/index.html',import.meta.url));
const explorer=await Deno.readTextFile(new URL('../dist/claims/index.html',import.meta.url));
const builtSprite=await Deno.readTextFile(new URL('../dist/assets/issue-icons.svg',import.meta.url));
for(const [id,i] of Object.entries(issueRegistry.issues)){
  assert.ok(glossary.includes('id="issue-'+id+'"'),'Missing glossary entry: '+id);
  assert.ok(builtSprite.includes('id="'+i.icon+'"'),'Missing built icon: '+i.icon);
}
for(const c of claims.filter(c=>c.assessment.issues.length)){
  const html=await Deno.readTextFile(new URL('../dist/claims/'+c.id+'/index.html',import.meta.url));
  for(const id of c.assessment.issues)assert.ok(html.includes('data-issue="'+id+'"'),'Missing static issue '+id+' in '+c.id);
  assert.ok(html.includes('id="identified-issues"'));
}
assert.ok(explorer.includes('id="claim-issue-category"')&&explorer.includes('id="claim-issue"'),'Missing issue filters');
assert.ok(methodology.includes('methodology/issues/'),'Missing glossary navigation');
console.log('Verified static issue glossary, filters and all tagged claim pages.');
const staticIndex=explorer.match(/<noscript>[\s\S]*?<\/noscript>/);
assert.ok(staticIndex,'Missing static inventory fallback');
assert.ok(staticIndex[0].includes('claims/directory/'),'No-JS static directory link missing');
assert.ok(!staticIndex[0].includes('claims/'+claims[0].id+'/'),'Duplicate inventory embedded in no-JS markup');
const inventory=JSON.parse(await Deno.readTextFile(new URL('../dist/claims/inventory.json',import.meta.url)));
assert.equal(inventory.version,1);
assert.deepEqual(inventory.records,claims.map(c=>({id:c.id,title:c.title,source_group:c.source_group,research_status:c.research_status,issues:c.assessment.issues,assessment:{textual:c.assessment.textual_support,fulfilment:c.assessment.fulfilment,evidence:c.assessment.evidential_value},scripture_as_cited:c.scripture_as_cited.map(({reference})=>({reference})),fulfilment_scripture_as_cited:(c.fulfilment_scripture_as_cited??[]).map(({reference})=>({reference}))})));
const directory=await Deno.readTextFile(new URL('../dist/claims/directory/index.html',import.meta.url));
for(const c of claims)assert.ok(directory.includes('claims/'+c.id+'/'),'Static directory missing '+c.id);
assert.ok(explorer.includes('class="claim-preview table-wrap"')||explorer.includes('claim-preview table-wrap'),'Missing static preview');
const byteLength=s=>new TextEncoder().encode(s??'').length;
const explorerBytes=byteLength(explorer);
const island=explorer.match(/<astro-island\b[^>]*>/);
const previewProps=island?.[0].match(/\bprops="([^"]*)"/)?.[1];
console.log('Claim explorer HTML: '+explorerBytes+' bytes; island props: '+byteLength(previewProps)+' bytes; no-JS fallback: '+byteLength(staticIndex[0])+' bytes; budget: 180000 bytes.');
assert.ok(island&&previewProps,'Missing hydration properties');
assert.ok(byteLength(previewProps)<8192,'Claim explorer hydration properties exceed 8 KiB');
assert.ok(explorerBytes<180000,'Claim explorer HTML budget exceeded: '+explorerBytes+' bytes (limit 180000)');
assert.equal([...explorer.matchAll(/<tr\b[^>]*data-claim-id=/g)].length,Math.min(25,claims.length),'SSR preview row count');
console.log('Verified complete static inventory fallback and compact versioned claim catalog.');

for(const c of claims.filter(c=>c.fulfilment_scripture_as_cited?.length)){
  const html=await Deno.readTextFile(new URL('../dist/claims/'+c.id+'/index.html',import.meta.url));
  assert.ok(html.includes('data-scripture-role="prediction"')&&html.includes('data-scripture-role="claimed-fulfilment"'),'Missing separate scripture roles: '+c.id);
}
console.log('Verified separate prediction and claimed fulfilment panels.');

const synthesis=await Deno.readTextFile(new URL('../dist/research/last-days-synthesis/index.html',import.meta.url));
for(const section of ['counting','outcomes','components','criteria','overlap','issues','conclusion'])assert.ok(synthesis.includes('id="'+section+'"'),'Missing synthesis section: '+section);
const researchIndex=await Deno.readTextFile(new URL('../dist/research/index.html',import.meta.url));
assert.ok(researchIndex.includes('research/last-days-synthesis/'),'Missing synthesis navigation');
console.log('Verified collection synthesis and research index link.');

for(const c of claims){
  const html=await Deno.readTextFile(new URL('../dist/claims/'+c.id+'/index.html',import.meta.url));
  const pos=id=>html.indexOf('id="'+id+'"');
  assert.ok(pos('overview')>=0&&pos('overview')<pos('scripture')&&pos('scripture')<pos('key-findings')&&pos('key-findings')<pos('assessment'),'Invalid top-level reading order: '+c.id);
  const contents=html.match(/<nav\b[^>]*aria-label="Claim sections"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(contents,'Missing claim contents: '+c.id);
  const links=[...contents[1].matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
  assert.ok(links.includes('key-findings')&&links.includes('assessment'),'Missing essential contents links: '+c.id);
  assert.equal(new Set(links).size,links.length,'Duplicate contents link: '+c.id);
  for(const id of links)assert.ok(pos(id)>=0,'Broken contents fragment '+id+' in '+c.id);
  if(c.assessment.standard_review){
    for(const criterion of standard.stages.flatMap(s=>s.criteria)){
      if(c.assessment.standard_review.criteria[criterion.id]){
        const id='criterion-'+criterion.id;
        assert.ok(pos(id)>=0&&html.includes('href="#'+id+'"'),'Missing criterion permalink: '+c.id+' '+id);
      }
    }
  }
  const mode=c.analysis?.key_findings?.length?'curated':c.analysis?.conclusion?'conclusion':'pending';
  assert.ok(html.includes('data-summary-mode="'+mode+'"'),'Incorrect summary fallback: '+c.id);
  if(c.analysis){
    assert.ok(pos('assessment')<pos('analysis')&&pos('analysis')<pos('counterarguments'),'Assessment must precede detailed research: '+c.id);
    if(c.analysis.biblical_context.length)assert.ok(pos('context-references')>pos('questions'),'Context must follow main article in DOM: '+c.id);
  }else assert.equal(pos('analysis'),-1,'Unassessed claim unexpectedly has analysis: '+c.id);
}
console.log('Verified reading order, summary fallback and contextual reference placement for all '+claims.length+' claims.');

// The separately generated public index must cover the current canonical inventory.
const researchIndexPath=new URL('../dist/claims/search-index.json',import.meta.url);
const researchIndexText=await Deno.readTextFile(researchIndexPath);
const researchTextIndex=JSON.parse(researchIndexText);
assert.equal(researchTextIndex.version,1);
assert.deepEqual(researchTextIndex.records.map(r=>r.id),claims.map(c=>c.id),'Research index inventory mismatch');
for(const [i,c] of claims.entries()){
  const sections=researchTextIndex.records[i].sections;
  const page=await Deno.readTextFile(new URL('../dist/claims/'+c.id+'/index.html',import.meta.url));
  for(const section of sections){
    assert.ok(typeof section.text==='string'&&section.text.trim(),'Empty research text '+c.id);
    assert.ok(page.includes('id="'+section.fragment+'"'),'Invalid research index section target '+c.id+' '+section.fragment);
  }
  const a=c.analysis??{};
  for(const field of ['text_summary','literary_historical_context','original_language','interpretation','empirical_verification','logical_analysis','counterargument','conclusion','key_findings','open_questions']){
    for(const value of Array.isArray(a[field])?a[field]:[a[field]])if(typeof value==='string'&&value.trim())assert.ok(sections.some(s=>s.text===value),'Missing research text '+c.id+' '+field);
  }
  for(const [id,criterion] of Object.entries(c.assessment.standard_review?.criteria??{})){
    assert.ok(sections.some(s=>s.fragment==='criterion-'+id&&s.text===criterion.reason),'Missing criterion reasoning '+c.id+' '+id);
  }
}
assert.ok(!explorer.includes('exclusive maternity'),'Full analysis text embedded in explorer HTML');
console.log('Verified public research search index: '+researchTextIndex.records.length+' claims, '+new TextEncoder().encode(researchIndexText).length+' uncompressed bytes.');

// Homepage counts are derived from canonical research statuses, not a success rate.
const homeHtml=await Deno.readTextFile(new URL('../dist/index.html',import.meta.url));
for(const key of ['all','not_reviewed','draft','reviewed']){
  const count=key==='all'?claims.length:claims.filter(c=>c.research_status===key).length;
  assert.ok(homeHtml.includes('data-progress-status="'+key+'" data-progress-count="'+count+'"'),'Homepage progress mismatch: '+key);
}
for(const key of new Set(claims.map(c=>c.source_group))){
  assert.ok(homeHtml.includes('data-collection="'+key+'"'),'Missing homepage collection '+key);
  assert.ok(homeHtml.includes('claims/?group='+key),'Missing homepage collection link '+key);
  const c=claims.find(c=>c.source_group===key&&c.analysis);
  if(c)assert.ok(homeHtml.includes('data-featured-claim="'+c.id+'"'),'Missing representative assessment '+c.id);
}
assert.ok(homeHtml.includes('id="home-search-query" name="q"'),'Missing native homepage search');
assert.ok(homeHtml.indexOf('id="collections-heading"')<homeHtml.indexOf('id="home-standard-title"'),'Discovery must precede methodology detail');
console.log('Verified homepage discovery links, data-derived progress and featured assessments.');

const interim=JSON.parse(await Deno.readTextFile(new URL('../data/research/messianic-interim-096.json',import.meta.url)));
const interimHtml=await Deno.readTextFile(new URL('../dist/research/messianic-interim-096/index.html',import.meta.url));
const snapshotIds=new Set(interim.scope.claim_ids),allIds=new Set(claims.map(c=>c.id));
const sourceRegistry=JSON.parse(await Deno.readTextFile(new URL('../data/sources.json',import.meta.url)));
const statusOrder=['satisfied','uncertain','not_satisfied'];
const denominator=interim.statistics.denominator;
assert.equal(interim.scope.assessed,96);assert.equal(interim.scope.total,356);assert.equal(interim.scope.unreviewed,260);
assert.equal((100*interim.scope.assessed/interim.scope.total).toFixed(1),'27.0');
assert.equal(snapshotIds.size,denominator);assert.equal(interim.scope.claim_ids.length,denominator);
for(const id of snapshotIds)assert.ok(allIds.has(id),'Unknown snapshot claim '+id);
for(const values of Object.values(interim.statistics.verdicts))assert.equal(Object.values(values).reduce((a,b)=>a+b,0),denominator);
assert.deepEqual(interim.statistics.criteria.map(c=>c.id),['P1','P2','P3','P4','F1','F2','E1','E2','E3']);
for(const c of interim.statistics.criteria){
  const ids=statusOrder.flatMap(s=>{assert.equal(c.claim_ids_by_status[s].length,c.counts[s]);return c.claim_ids_by_status[s];});
  assert.equal(ids.length,denominator);assert.equal(new Set(ids).size,denominator);
  assert.ok(ids.every(id=>snapshotIds.has(id)));
  assert.ok(interimHtml.includes('data-criterion="'+c.id+'"'));
}
for(const [id,expected] of Object.entries({F1:[2,38,56],F2:[1,19,76],E2:[0,48,48],E3:[0,0,96]}))assert.deepEqual(statusOrder.map(s=>interim.statistics.criteria.find(c=>c.id===id).counts[s]),expected);
assert.deepEqual([...interim.statistics.issues].sort((a,b)=>b.count-a.count).slice(0,3).map(i=>i.count),[94,81,72]);
for(const issue of interim.statistics.issues){
  assert.ok(issueRegistry.issues[issue.id]);assert.equal(issue.count,issue.claim_ids.length);
  assert.equal(new Set(issue.claim_ids).size,issue.count);assert.ok(issue.claim_ids.every(id=>snapshotIds.has(id)));
  assert.ok(interimHtml.includes('data-issue-row="'+issue.id+'"'));
}
assert.equal(interim.scope.book_counts.reduce((a,b)=>a+b.count,0),denominator);
for(const row of [...interim.findings,...interim.case_studies,...interim.counterarguments,...interim.overlap_examples.flatMap(e=>e.groups)]){
  assert.ok((row.claim_ids??row.ids).every(id=>snapshotIds.has(id)));
}
for(const id of new Set([...interim.case_studies,...interim.overlap_examples].flatMap(r=>r.source_ids))){
  assert.ok(sourceRegistry[id],'Missing source '+id);
  assert.ok(interimHtml.includes('id="source-'+id+'"'),'Missing synthesis source entry '+id);
  assert.ok(interimHtml.includes('href="#source-'+id+'"'),'Missing source drilldown '+id);
}
for(const id of ['summary','issues','criteria','coverage','findings','case-studies','overlap','counterarguments','limitations','conclusion','sources'])assert.ok(interimHtml.includes('id="'+id+'"'),'Missing synthesis section '+id);
assert.ok(interimHtml.includes(interim.basis_commit));assert.ok(interimHtml.includes('data-quality-status="proposed_not_performed"'));
assert.ok(researchIndex.includes('research/messianic-interim-096/'));
console.log('Verified frozen messianic synthesis counts, partitions, issue mappings, sources and routes.');

const ldRecords=claims.filter(c=>c.source_group==='last_days');
const ldReport=JSON.parse(await Deno.readTextFile(new URL('../data/research/last-days-synthesis.json',import.meta.url)));
for(const id of ['summary','counting','outcomes','components','criteria','coverage','overlap','issues','conclusion'])assert.ok(synthesis.includes('id="'+id+'"'),'Missing harmonized synthesis section '+id);
for(const row of [...ldReport.partial_cases,...ldReport.overlap_examples])for(const id of row.ids)assert.ok(ldRecords.some(c=>c.id===id),'Invalid Last Days report claim '+id);
for(const c of standard.stages.flatMap(s=>s.criteria))assert.ok(synthesis.includes('data-criterion="'+c.id+'"'),'Missing Last Days criterion '+c.id);
for(const id of new Set(ldRecords.flatMap(c=>c.assessment.issues)))assert.ok(synthesis.includes('data-issue-row="'+id+'"'),'Missing Last Days issue '+id);
assert.ok(synthesis.includes('Live collection coverage'));
console.log('Verified harmonized Last Days report anchors and memberships.');

const researchTotals=Object.fromEntries(['draft','reviewed','not_reviewed'].map(s=>[s,claims.filter(c=>c.research_status===s).length]));
for(const [s,n] of Object.entries(researchTotals))assert.ok(researchIndex.includes('data-total-status="'+s+'" data-count="'+n+'"'),'Research index status count '+s);
for(const key of new Set(claims.map(c=>c.source_group)))assert.ok(researchIndex.includes('data-collection-coverage="'+key+'"'),'Missing research coverage '+key);
for(const id of ['collection-reports','research-coverage','research-patterns','individual-research'])assert.ok(researchIndex.includes('id="'+id+'"'),'Missing research index section '+id);
assert.ok(!researchIndex.includes('Individual claim analyses</h2>'),'Duplicated inventory heading');
assert.ok(!researchIndex.includes('href="/Prophecy-under-Scrutiny/claims/MP-001/"'),'Research index duplicates individual records');
console.log('Verified synthesis-oriented research index and live coverage counts.');

const directoryHtml=await Deno.readTextFile(new URL('../dist/sources/index.html',import.meta.url));
const sourceCatalogData=JSON.parse(await Deno.readTextFile(new URL('../dist/sources/data/index.json',import.meta.url)));
assert.equal(sourceCatalogData.schemaVersion,1);
assert.deepEqual(sourceCatalogData.entries.map(s=>s.id).sort(),Object.keys(sourceRegistry).sort());
const staticSourcePages=new Map();
for(const entry of sourceCatalogData.entries){
  const id=entry.id,source=sourceRegistry[id];
  assert.ok(directoryHtml.includes('id="source-'+id+'"'),'Missing no-JS legacy source anchor '+id);
  for(const key of ['title','url','publisher','role','translation','access_note'])assert.equal(entry[key],source[key],'Registry field mismatch '+id+' '+key);
  assert.ok(!('claims' in entry),'Backlink payload in source index');
  assert.equal(entry.directoryPage,Math.floor(sourceCatalogData.entries.indexOf(entry)/25)+1);
  if(!staticSourcePages.has(entry.directoryPage))staticSourcePages.set(entry.directoryPage,await Deno.readTextFile(new URL('../dist/sources/directory/'+entry.directoryPage+'/index.html',import.meta.url)));
  assert.ok(staticSourcePages.get(entry.directoryPage).includes('data-source-id="'+id+'"'),'Missing static registry entry '+id);
  const detail=JSON.parse(await Deno.readTextFile(new URL('../dist/sources/data/backlinks/'+id+'.json',import.meta.url)));
  assert.equal(detail.id,id);assert.equal(detail.claims.length,entry.claimCount);
  assert.equal(new Set(detail.claims.map(c=>c.id)).size,entry.claimCount);
  for(const c of claims.filter(c=>c.analysis?.source_ids?.includes(id)||Object.values(c.assessment.standard_review?.criteria??{}).some(r=>r.source_ids?.includes(id))))assert.ok(detail.claims.some(l=>l.id===c.id),'Missing explicit claim backlink '+id+' '+c.id);
}
assert.ok(!directoryHtml.includes('data-backlink-claim='),'Initial source HTML contains backlink DOM');
assert.ok(new TextEncoder().encode(directoryHtml).length<500000,'Source initial HTML budget exceeded');
const sourceIndexBytes=(await Deno.stat(new URL('../dist/sources/data/index.json',import.meta.url))).size;
assert.ok(sourceIndexBytes<2*1024*1024,'Source catalog exceeds immutable-cache object budget');
console.log('Source catalog: '+sourceCatalogData.entries.length+' entries, '+sourceIndexBytes+' raw JSON bytes, '+new TextEncoder().encode(directoryHtml).length+' raw initial HTML bytes, '+staticSourcePages.size+' static pages.');
for(const id of ['original-lists','translation','foundations','photography'])assert.ok(directoryHtml.includes('id="'+id+'"'),'Missing source context '+id);
for(const c of claims.filter(c=>c.analysis)){
  const html=await Deno.readTextFile(new URL('../dist/claims/'+c.id+'/index.html',import.meta.url));
  for(const id of c.analysis.source_ids)assert.ok(html.includes('sources/#source-'+id),'Missing claim registry link '+c.id+' '+id);
}
console.log('Verified complete source directory and claim registry links.');

const citationFixture={id:'pus-test',title:'Recorded title & punctuation — example',url:'https://example.org/a?x=1&y=2',publisher:'Recorded publisher',note:'Access note.\nSecond line.',registryUrl:'https://example.org/sources/#source-test'};
assert.ok(plainCitation(citationFixture).includes(citationFixture.title));
const cslFixture=JSON.parse(serializeCitations([citationFixture],'csl'));
assert.equal(cslFixture[0].title,citationFixture.title);assert.equal(cslFixture[0].URL,citationFixture.url);
assert.equal(cslFixture[0].publisher,citationFixture.publisher);assert.ok(!('author' in cslFixture[0])&&!('issued' in cslFixture[0]));
assert.ok(cslFixture[0].note.includes('Access note. Second line.'));
const risFixture=serializeCitations([citationFixture],'ris');
assert.ok(risFixture.includes('TY  - GEN\r\n')&&risFixture.includes('UR  - '+citationFixture.url+'\r\n'));
assert.ok(!risFixture.includes('AU  - ')&&!risFixture.includes('PY  - '));
assert.ok(staticSourcePages.get(1).includes('data-citation=')&&directoryHtml.includes('id="source-export"'));
for(const path of ['claims/MP-001/index.html','research/messianic-interim-096/index.html','research/last-days-synthesis/index.html']){
  const html=await Deno.readTextFile(new URL('../dist/'+path,import.meta.url));
  assert.ok(html.includes('data-citation=')&&html.includes('data-citation-reference'),'Missing static citation '+path);
}
console.log('Verified descriptive citation serialization and static references.');

for(const path of ['claims/MP-001/index.html','claims/LD-003/index.html','research/messianic-interim-096/index.html','research/last-days-synthesis/index.html']){
  const html=await Deno.readTextFile(new URL('../dist/'+path,import.meta.url));
  assert.ok(html.includes('data-print-research')&&html.includes('print-publication')&&html.includes('print-url'),'Missing print controls or document attribution '+path);
}
console.log('Verified print controls and static publication attribution.');

const passageHtml=await Deno.readTextFile(new URL('../dist/claims/passages/index.html',import.meta.url));
assert.ok(passageHtml.includes('id="passage-directory"'));
const expectedPassages=new Set(claims.flatMap(c=>[...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[]),...(c.analysis?.biblical_context??[])].map(s=>s.reference)));
assert.equal((passageHtml.match(/ data-passage="/g)??[]).length,expectedPassages.size,'Recorded passage directory coverage');
const {parsePassages,matchesPassage}=await import('../src/lib/passage-search.ts');
for(const [citation,query,expected] of [
 ['Psalm 22:1–18','Ps 22:16',true],['Psalm 22:16','Psalm 22:1',false],
 ['Revelation 10:11-11:14','Rev 11:9',true],['2 Timothy 3:1, 13','2 Tim 3:8',false],
 ['2 Timothy 3:1, 13','2 Tim 3:13',true],['Psalm 23; John 10:1–18','John 10:9',true],
 ['Isaiah 40:10.','Isaiah 40:10.',true],['Zechariah 13:','Zechariah 13:',true],
 ['Jude 6','Jude 7',false],['Sirach 48:9–12','Sirach 48:10',true],
 ['Wisdom 2:12–20','Wisdom of Solomon 2:15',true]
])assert.equal(matchesPassage(citation,query),expected,citation+' vs '+query);
assert.equal(parsePassages('Zechariah 13:'),null);
console.log('Verified all recorded passage strings and conservative range matching.');

const comparisonHtml=await Deno.readTextFile(new URL('../dist/claims/compare/index.html',import.meta.url));
assert.ok(comparisonHtml.includes('id="compare-left"')&&comparisonHtml.includes('id="compare-right"'));
for(const c of claims){
  const comparison=JSON.parse(await Deno.readTextFile(new URL('../dist/claims/compare/data/'+c.id+'.json',import.meta.url)));
  assert.equal(comparison.id,c.id);assert.equal(comparison.title,c.title);assert.equal(comparison.status,c.research_status);
  assert.deepEqual(comparison.prediction,c.scripture_as_cited);assert.deepEqual(comparison.fulfilment,c.fulfilment_scripture_as_cited??[]);
  assert.deepEqual(comparison.context,c.analysis?.biblical_context??[]);
  assert.deepEqual(comparison.findings,c.analysis?.key_findings??[]);assert.equal(comparison.conclusion,c.analysis?.conclusion??null);
  assert.deepEqual(comparison.assessment,{textual:c.assessment.textual_support,fulfilment:c.assessment.fulfilment,evidence:c.assessment.evidential_value});
  assert.deepEqual(comparison.review,c.assessment.standard_review??null);
  assert.deepEqual(comparison.issues,c.assessment.issues);assert.deepEqual(comparison.sources,c.analysis?.source_ids??[]);
  assert.equal(comparison.counterargument,c.analysis?.counterargument??null);
  assert.equal(comparison.original,c.source_claim_summary??null);
  assert.equal(comparison.poster,c.poster_claim_summary??null);
}
console.log('Verified exact comparison projections for '+claims.length+' claim records.');

const relationshipsHtml=await Deno.readTextFile(new URL('../dist/claims/relationships/index.html',import.meta.url));
assert.ok(relationshipsHtml.includes('id="relationship-claim"'));
const relRefs=c=>[...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[]),...(c.analysis?.biblical_context??[])].map(r=>r.reference);
const relById=new Map(claims.map(c=>[c.id,c]));
for(const c of claims){
 const record=JSON.parse(await Deno.readTextFile(new URL('../dist/claims/relationships/data/'+c.id+'.json',import.meta.url)));
 assert.equal(record.id,c.id);assert.equal(record.title,c.title);
 const related=claims.filter(o=>o.id!==c.id&&(c.related_claims.includes(o.id)||o.related_claims.includes(c.id))).map(o=>o.id);
 assert.deepEqual(record.relationships.find(r=>r.kind==='related')?.claims.map(l=>l.id)??[],related);
 const expected=[...new Set(relRefs(c))].filter(ref=>claims.some(o=>o.id!==c.id&&relRefs(o).includes(ref))).sort();
 assert.deepEqual(record.relationships.filter(r=>r.kind==='passage').map(r=>r.title).sort(),expected);
 for(const r of record.relationships){
   assert.equal(new Set(r.claims.map(l=>l.id)).size,r.claims.length);
   for(const l of r.claims)assert.ok(relById.has(l.id)&&l.id!==c.id);
   if(r.kind==='passage')assert.deepEqual(r.claims.map(l=>l.id).sort(),claims.filter(o=>o.id!==c.id&&relRefs(o).includes(r.title)).map(o=>o.id).sort());
   if(r.kind==='source')assert.ok(sourceRegistry[r.key.slice(7)]);
 }
}
console.log('Verified recorded claim links, exact shared passage membership and registered source IDs.');

const cacheManifest=JSON.parse(await Deno.readTextFile(new URL('../dist/research-cache-manifest.json',import.meta.url)));
assert.equal(cacheManifest.scope,'/Prophecy-under-Scrutiny/');
const cacheHash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
for(const [path,entry] of Object.entries(cacheManifest.assets)){
  assert.ok(path.startsWith(cacheManifest.scope+'_astro/'),'Non-build cache asset');
  const bytes=await Deno.readFile(new URL('../dist/'+path.slice(cacheManifest.scope.length),import.meta.url));
  assert.equal(bytes.length,entry.size);assert.equal(await cacheHash(bytes),entry.sha256);
}
assert.ok(Object.keys(cacheManifest.assets).length>0);
const cachePaths=['claims/search-index.json','claims/inventory.json','sources/data/index.json',...claims.flatMap(c=>['claims/compare/data/'+c.id+'.json','claims/relationships/data/'+c.id+'.json']),...sourceCatalogData.entries.map(s=>'sources/data/backlinks/'+s.id+'.json')];
assert.equal(cacheManifest.versionedJsonCount,cachePaths.length);
let cacheAliasBytes=0;
const cachedPages=new Map(await Promise.all(['claims','claims/compare','claims/relationships','sources'].map(async path=>[path,await Deno.readTextFile(new URL('../dist/'+path+'/index.html',import.meta.url))])));
for(const path of cachePaths){
 const bytes=await Deno.readFile(new URL('../dist/'+path,import.meta.url)),hash=await cacheHash(bytes);
 const alias=await Deno.readFile(new URL('../dist/'+path.slice(0,-5)+'.'+hash+'.json',import.meta.url));
 assert.equal(await cacheHash(alias),hash,'Versioned JSON differs from canonical projection: '+path);
 cacheAliasBytes+=alias.length;
 const page=path.startsWith('sources/')?'sources':path.includes('/compare/')?'claims/compare':path.includes('/relationships/')?'claims/relationships':'claims';
 if(path.startsWith('sources/data/backlinks/'))assert.equal(sourceCatalogData.entries.find(s=>s.id===path.split('/').at(-1).slice(0,-5)).detailVersion,hash);
 else assert.ok(cachedPages.get(page).includes(hash),'Rendered page lacks matching data version: '+path);
}
assert.equal(cacheAliasBytes,cacheManifest.versionedJsonBytes);
const builtWorker=await Deno.readTextFile(new URL('../dist/research-sw.js',import.meta.url));
assert.ok(builtWorker.includes('const SCOPE="/Prophecy-under-Scrutiny/";'));
console.log('Verified '+cachePaths.length+' exact content-addressed research aliases and '+Object.keys(cacheManifest.assets).length+' fingerprinted assets.');

for(const size of [156,197]){
  const slug='messianic-interim-'+size;
  const report=JSON.parse(await Deno.readTextFile(new URL('../data/research/'+slug+'.json',import.meta.url)));
  const html=await Deno.readTextFile(new URL('../dist/research/'+slug+'/index.html',import.meta.url));
  assert.ok(researchIndex.includes('research/'+slug+'/')&&html.includes(report.basis_commit));
  const members=new Set(report.scope.claim_ids);
  assert.equal(members.size,size);
  for(const id of members)assert.ok(allIds.has(id));
  assert.equal(report.statistics.criteria.length,9);
  for(const c of report.statistics.criteria){
    const ids=Object.values(c.claim_ids_by_status).flat();
    assert.equal(ids.length,size);
    assert.deepEqual(new Set(ids),members);
    for(const [status,count] of Object.entries(c.counts))assert.equal(c.claim_ids_by_status[status].length,count);
  }
  for(const row of report.statistics.issues){
    assert.equal(new Set(row.claim_ids).size,row.count);
    assert.ok(row.claim_ids.every(id=>members.has(id)));
  }
  for(const row of [...report.findings,...report.counterarguments,...report.case_studies,...report.overlap_examples.flatMap(e=>e.groups),...report.reference_reuse.groups,...(report.source_reuse?.groups??[])]){
    for(const id of row.ids??row.claim_ids)assert.ok(members.has(id));
  }
  for(const entry of [...report.case_studies,...report.overlap_examples]){
    for(const key of entry.source_ids)assert.ok(sourceRegistry[key]&&html.includes('id="source-'+key+'"'));
  }
  if(size===197){
    assert.deepEqual(report.scope.claim_ids,Array.from({length:size},(_,i)=>'MP-'+String(i+1).padStart(3,'0')));
    const previous=JSON.parse(await Deno.readTextFile(new URL('../data/research/messianic-interim-156.json',import.meta.url)));
    assert.deepEqual(report.lineage.steps.map(row=>row.ancestor),['David','Jesse','Judah','Jacob','Isaac','Abraham','Adam and Eve']);
    for(const step of report.lineage.steps)assert.ok(step.claim_ids.every(id=>members.has(id)));
    const added=report.scope.claim_ids.filter(id=>!previous.scope.claim_ids.includes(id));
    assert.deepEqual(report.comparison.added_ids,added);
    for(const example of report.quotation_audit.examples)assert.ok(added.includes(example.id));
    for(const row of report.quality_review.sensitivity){
      const excluded=new Set(report.statistics.criteria.filter(c=>row.criteria.split(' ').includes(c.id)).flatMap(c=>c.claim_ids_by_status.not_satisfied));
      assert.deepEqual(row.claim_ids,report.scope.claim_ids.filter(id=>!excluded.has(id)));
    }
  }
}

const calibrationPage=await Deno.readTextFile(new URL('../dist/research/audit-252/index.html',import.meta.url));
assert.ok(researchIndex.includes('research/audit-252/'));
assert.equal((calibrationPage.match(/<details id="MP-/g)??[]).length,32);
assert.ok(calibrationPage.includes('223 / 288')&&calibrationPage.includes('MP-231'));

const fourth=JSON.parse(await Deno.readTextFile(new URL('../data/research/messianic-interim-252.json',import.meta.url)));
const frozen252=JSON.parse(await Deno.readTextFile(new URL('../data/research/audit-252.json',import.meta.url)));
const fourthHtml=await Deno.readTextFile(new URL('../dist/research/messianic-interim-252/index.html',import.meta.url));
assert.equal(fourth.basis_commit,frozen252.baseline);
assert.equal(fourth.evaluation_version,frozen252.standard);
assert.equal(frozen252.rows.length,fourth.scope.drafts);
assert.equal(new Set(frozen252.rows.map(r=>r.ref)).size,209);
assert.deepEqual(frozen252.criteria.map((_,j)=>frozen252.rows.filter(r=>r.scores[j]==='+').length),[64,248,19,14,27,1,0,0,1]);
assert.deepEqual(frozen252.rows.filter(r=>r.scores[0]==='+'&&r.scores[4]==='+').map(r=>r.id),['MP-231','MP-232']);
assert.deepEqual(frozen252.rows.filter(r=>r.scores.startsWith('++++')).map(r=>r.id),['MP-018','MP-051','MP-056','MP-190','MP-199']);
assert.equal(frozen252.rows.filter(r=>r.labels[1]==='not_demonstrated').length,251);
assert.deepEqual([0,4].map(i=>frozen252.rows.slice(197).filter(r=>r.scores[i]==='+').length),[27,13]);
assert.ok(researchIndex.includes('research/messianic-interim-252/')&&calibrationPage.includes('research/messianic-interim-252/'));
assert.ok(fourthHtml.includes('research/audit-252/')&&fourthHtml.includes(fourth.basis_commit));
for(const c of fourth.cases)assert.ok(fourthHtml.includes('id="'+c.id+'"'));
for(const row of frozen252.rows)assert.ok(fourthHtml.includes('claims/'+row.id+'/'));
assert.ok(methodology.includes('id="calibration"'));
