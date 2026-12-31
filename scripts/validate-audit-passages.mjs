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
