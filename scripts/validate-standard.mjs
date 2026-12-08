import assert from 'node:assert/strict';
export async function validateStandard(data){
 const standard=JSON.parse(await Deno.readTextFile(new URL('../data/evaluation-standard.json',import.meta.url)));
 assert.match(standard.version,/^\d+\.\d+\.\d+$/);
 assert.equal(standard.stages.length,3);
 const criteria=standard.stages.flatMap(s=>s.criteria),ids=new Set(criteria.map(c=>c.id));
 assert.equal(criteria.length,9);assert.equal(ids.size,criteria.length);
 const validSources=standard.sources;
 for(const s of Object.values(validSources)){assert.ok(s.title&&s.note&&s.role);assert.equal(new URL(s.url).protocol,'https:');}
 for(const c of criteria){assert.ok(c.title&&c.question&&c.standard&&c.qualification);assert.ok(c.source_ids.length);for(const id of c.source_ids)assert.ok(Object.hasOwn(validSources,id),'Unknown standard source: '+id);}
 for(const id of [...standard.attribution.source_ids,...standard.attribution.christian_source_ids,...standard.biblical.map(b=>b.id),...standard.conditional_case.source_ids])assert.ok(Object.hasOwn(validSources,id),'Unknown standard source: '+id);
 for(const e of standard.examples)assert.ok(data.claims.some(c=>c.id===e.claim_id),'Unknown example claim');
 assert.equal(standard.conditional_case.columns.length,3);assert.ok(standard.conditional_case.rows.every(r=>r.length===3),'Conditional table row width');
 const statuses=new Set(standard.review.statuses.map(s=>s.id));
 for(const c of data.claims){
  const review=c.assessment.standard_review;
  if(c.research_status==='reviewed')assert.ok(review,'Reviewed claim requires a formal standard review: '+c.id);
  if(!review)continue;
  assert.ok(c.analysis,'Standard review requires analysis: '+c.id);
  assert.equal(review.version,standard.version,'Review version mismatch: '+c.id);
  assert.ok(review.criteria&&typeof review.criteria==='object'&&!Array.isArray(review.criteria));
  const entries=Object.entries(review.criteria);
  if(c.research_status==='reviewed')assert.deepEqual(entries.map(([id])=>id).sort(),[...ids].sort(),'Reviewed claim must assess every criterion: '+c.id);
  for(const [id,r] of entries){assert.ok(ids.has(id),'Unknown criterion: '+id);assert.ok(statuses.has(r.status),'Unknown criterion status');assert.ok(typeof r.reason==='string'&&r.reason.trim().length>0,'Missing criterion rationale');assert.ok(Array.isArray(r.source_ids),'Missing criterion sources');for(const sid of r.source_ids)assert.ok(c.analysis.source_ids.includes(sid)&&Object.hasOwn(data.sources,sid),'Unregistered criterion source: '+sid);}
 }
 console.log('Validated evaluation standard v'+standard.version+' ('+ids.size+' criteria).');
}
