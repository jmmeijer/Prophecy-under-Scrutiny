import assert from 'node:assert/strict';
import {draw} from './draw-audit-252.mjs';
const read=async name=>JSON.parse(await Deno.readTextFile(new URL('../data/research/'+name+'.json',import.meta.url)));
const audit=await read('audit-252'), pass=await read('audit-252-pass');
const criteria=audit.criteria.map(c=>c.id);
assert.equal(criteria.join(' '),pass.order);
assert.equal(audit.rows.length,252);
assert.equal(pass.protocol,audit.protocol);
assert.equal(pass.grades.length,32);
const status={'+':'satisfied','?':'uncertain','-':'not_satisfied'};
const records=audit.rows.map((r,i)=>{
  assert.equal(r.id,'MP-'+String(i+1).padStart(3,'0'));
  assert.match(r.scores,/^[-?+]{9}$/);
  return {id:r.id,source_number:i+1,research_status:'draft',assessment:{issues:r.issues,standard_review:{version:audit.standard,criteria:Object.fromEntries(criteria.map((c,j)=>[c,{status:status[r.scores[j]]}]))}}};
});
assert.deepEqual(draw(records),audit.sample.map(({slot,id,stratum})=>({slot,id,stratum})));
const match=criteria.map(()=>0),matrix=Array.from({length:3},()=>[0,0,0]),changed=[];
let controls=0,controlMatch=0;
for(const [i,s] of audit.sample.entries()){
  const r=audit.rows.find(x=>x.id===s.id), p=pass.grades[i];
  assert.equal(s.slot,p.slot);
  assert.equal(s.priorReasons.length,9);
  assert.ok(p.reason && s.note);
  assert.match(p.scores,/^[-?+]{9}$/);
  assert.notEqual(p.scores,r.scores);
  assert.deepEqual(r.labels,['interpretive_extension','not_demonstrated','not_established']);
  assert.ok(['INN','IPN'].includes(p.labels));
  if(p.labels==='IPN')changed.push(s.id);
  if(s.stratum==='Random')controls++;
  for(const [j,c] of [...p.scores].entries()){
    matrix['-?+'.indexOf(r.scores[j])]['-?+'.indexOf(c)]++;
    if(c===r.scores[j]){match[j]++; if(s.stratum==='Random')controlMatch++;}
  }
}
assert.deepEqual([controls,controlMatch],[10,70]);
assert.deepEqual(match,[29,32,24,25,15,17,27,23,31]);
assert.deepEqual(changed,['MP-177','MP-231']);
assert.deepEqual(matrix,[[130,38,2],[7,39,11],[2,5,54]]);
assert.deepEqual(audit.rows.filter(x=>x.labels[1]==='partial').map(x=>x.id),['MP-251']);
console.log('Replayed frozen audit selection and checked 288 pairs.');
