import assert from 'node:assert/strict';
const {units,rows,labels,links}=JSON.parse(await Deno.readTextFile(new URL('../data/research/audit-passages.json',import.meta.url)));
const ids=Array.from({length:356},(_,i)=>'MP-'+String(i+1).padStart(3,'0'));
assert.deepEqual(rows.map(r=>r.id),ids);
assert.deepEqual(units.flatMap(u=>u.ids),ids);
assert.equal(units.length,145);
assert.equal(units.filter(u=>u.ids.length>1).length,55);
for(const u of units) assert.ok(u.ids.length && u.passage && u.scope && u.finding && Object.hasOwn(labels,u.type));
for(const r of rows) assert.ok(r.title && r.source && r.target && ['partial','not_demonstrated','pending'].includes(r.grade));
for(const link of links) assert.ok(link.reason && link.ids.every(id=>ids.includes(id)));
function repeats(key){
 const groups=new Map();
 for(const row of rows) groups.set(key(row),[...(groups.get(key(row))||[]),row.id]);
 return [...groups.values()].filter(g=>g.length>1);
}
for(const [field,n,total] of [['source',48,141],['target',28,59]]){
 const groups=repeats(row=>row[field]);
 assert.equal(groups.length,n);
 assert.equal(groups.flat().length,total);
}
assert.deepEqual(repeats(r=>JSON.stringify([r.source,r.target])),[['MP-339','MP-340']]);
assert.deepEqual(units.find(u=>u.passage==='Zechariah 9:9-10').ids,ids.slice(322,328));

const {groups,reserved}=JSON.parse(await Deno.readTextFile(new URL('../data/research/audit-recount.json',import.meta.url)));
const steps=groups.flatMap(g=>g.steps);
const merged=steps.flat();
assert.equal(new Set(merged).size,merged.length,'Double deduction');
assert.equal(merged.length,50);
assert.equal(rows.length-merged.length+steps.length,330);
assert.equal(rows.length-merged.length+groups.length,323);
assert.deepEqual(groups[0].steps.map(s=>s.length),[2,1,1,1,5]);
assert.ok(steps.every(s=>s.length));
assert.ok(groups.every(g=>g.reason&&g.name&&g.steps.flat().length>1));
assert.ok(reserved.every(g=>g.reason&&g.ids.length>1));
const decisions=[...groups.map(g=>g.steps.flat()),...reserved.map(g=>g.ids)];
assert.ok(decisions.flat().every(id=>ids.includes(id)));
for(const repeat of repeats(r=>r.target)){
  assert.ok(decisions.some(d=>repeat.every(id=>d.includes(id))),repeat.join(' '));
}
