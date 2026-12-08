import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../data/claims.json',import.meta.url),'utf8'));
assert.equal(data.translation,'NRSVUE');
assert.ok(Array.isArray(data.claims)&&data.claims.length>0);
const ids=new Set();
for(const c of data.claims){
  assert.ok(['last_days','future'].includes(c.source_group));
  assert.ok(Number.isInteger(c.source_number)&&c.source_number>=1&&c.source_number<=(c.source_group==='last_days'?28:119));
  assert.equal(c.id,(c.source_group==='last_days'?'LD':'FT')+'-'+String(c.source_number).padStart(3,'0'));
  assert.ok(!ids.has(c.id),'Duplicate ID: '+c.id); ids.add(c.id);
  assert.ok(c.title&&Array.isArray(c.scripture_as_cited));
  assert.ok(['not_reviewed','draft','reviewed'].includes(c.research_status));
  for(const s of c.scripture_as_cited){
    assert.ok(s.reference); const url=new URL(s.url);
    assert.equal(url.origin,'https://www.biblegateway.com');
    assert.equal(url.searchParams.get('version'),'NRSVUE');
  }
  if(c.research_status==='not_reviewed') for(const k of ['textual_support','fulfilment','evidential_value']) assert.equal(c.assessment[k],'not_assessed');
}
for(const c of data.claims) for(const id of c.related_claims??[]) assert.ok(ids.has(id),'Unknown related claim: '+id);
console.log('Validated '+ids.size+' claim records.');
