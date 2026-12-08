import assert from 'node:assert/strict';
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
