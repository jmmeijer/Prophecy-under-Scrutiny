import assert from 'node:assert/strict';
const data=JSON.parse(await Deno.readTextFile(new URL('../data/claims.json',import.meta.url)));
assert.equal(data.translation,'NRSVUE');
assert.ok(Array.isArray(data.claims));
assert.equal(data.claims.filter(c=>c.source_group==='last_days').length,28);
assert.equal(data.claims.filter(c=>c.source_group==='future').length,119);
assert.equal(data.claims.length,147);
const ids=new Set();
for(const c of data.claims){
  assert.ok(['last_days','future'].includes(c.source_group));
  assert.ok(Number.isInteger(c.source_number)&&c.source_number>=1&&c.source_number<=(c.source_group==='last_days'?28:119));
  assert.equal(c.id,(c.source_group==='last_days'?'LD':'FT')+'-'+String(c.source_number).padStart(3,'0'));
  assert.ok(!ids.has(c.id),'Duplicate ID: '+c.id); ids.add(c.id);
  assert.ok(c.title&&Array.isArray(c.scripture_as_cited)&&c.scripture_as_cited.length>0);
  assert.ok(data.sources[c.source_group]);
  assert.ok(Array.isArray(c.related_claims));
  assert.ok(['not_reviewed','draft','reviewed'].includes(c.research_status));
  for(const s of c.scripture_as_cited){
    assert.ok(s.reference); const url=new URL(s.url);
    assert.equal(url.origin,'https://www.biblegateway.com');
    assert.equal(url.searchParams.get('version'),'NRSVUE');
  }
  if(c.research_status==='not_reviewed'){
    assert.equal(c.analysis,null);
    for(const k of ['textual_support','fulfilment','evidential_value']) assert.equal(c.assessment[k],'not_assessed');
  }
  if(c.analysis){
    assert.ok(Array.isArray(c.analysis.source_ids));
    for(const id of c.analysis.source_ids) assert.ok(data.sources[id],'Unknown source: '+id);
  }
}
for(const c of data.claims) for(const id of c.related_claims??[]) assert.ok(ids.has(id),'Unknown related claim: '+id);
console.log('Validated '+ids.size+' claim records.');

const {validateFigures}=await import('./validate-visualizations.mjs');
await validateFigures(data);

const {validateStandard}=await import('./validate-standard.mjs');
await validateStandard(data);

const {validateIssues}=await import('./validate-issues.mjs');
await validateIssues(data);
