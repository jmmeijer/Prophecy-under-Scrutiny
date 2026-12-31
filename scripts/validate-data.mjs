import assert from 'node:assert/strict';
import { readClaims } from './read-claims.mjs';
const data=await readClaims();
assert.equal(data.translation,'NRSVUE');
assert.ok(Array.isArray(data.claims));
assert.equal(data.claims.length,data.collections.reduce((sum,c)=>sum+c.expected_count,0));
const groups=new Map(data.collections.map(c=>[c.key,c]));
const ids=new Set();
for(const c of data.claims){
  const group=groups.get(c.source_group);
  assert.ok(group,'Unknown group: '+c.source_group);
  assert.ok(Number.isInteger(c.source_number)&&c.source_number>=1&&c.source_number<=group.expected_count);
  assert.equal(c.id,group.id_prefix+'-'+String(c.source_number).padStart(3,'0'));
  assert.ok(!ids.has(c.id),'Duplicate ID: '+c.id); ids.add(c.id);
  assert.ok(c.title&&Array.isArray(c.scripture_as_cited)&&c.scripture_as_cited.length>0);
  assert.ok(data.sources[group.source_id]);
  if(group.requires_fulfilment_scripture) assert.ok(Array.isArray(c.fulfilment_scripture_as_cited)&&c.fulfilment_scripture_as_cited.length>0,'Missing claimed fulfilment passages: '+c.id);
  if(c.fulfilment_scripture_as_cited!==undefined) assert.ok(Array.isArray(c.fulfilment_scripture_as_cited));
  assert.ok(Array.isArray(c.related_claims));
  assert.ok(['not_reviewed','draft','reviewed'].includes(c.research_status));
  for(const s of [...c.scripture_as_cited,...(c.fulfilment_scripture_as_cited??[])]){
    assert.ok(s.reference); const url=new URL(s.url);
    assert.equal(url.origin,'https://www.biblegateway.com');
    assert.equal(url.searchParams.get('version'),'NRSVUE');
  }
  if(c.research_status==='not_reviewed'){
    assert.equal(c.analysis,null);
    for(const k of ['textual_support','fulfilment','evidential_value']) assert.equal(c.assessment[k],'not_assessed');
  }
  if(c.analysis){
    if(c.analysis.key_findings!==undefined){
      const findings=c.analysis.key_findings;
      assert.ok(Array.isArray(findings)&&findings.length>=1,'Expected at least one key finding: '+c.id);
      assert.ok(findings.every(f=>typeof f==='string'&&f.trim().length>0),'Invalid key finding: '+c.id);
    }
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

await import('./validate-audit-252.mjs');
await import('./validate-audit-356.mjs');
await import('./validate-audit-passages.mjs');
