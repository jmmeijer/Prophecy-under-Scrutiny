import assert from 'node:assert/strict';
const dir=new URL('../data/visualizations/',import.meta.url);
let count=0;
for await(const entry of Deno.readDir(dir)){
  if(!entry.isFile||!entry.name.endsWith('.json'))continue;
  const record=JSON.parse(await Deno.readTextFile(new URL(entry.name,dir)));
  const html=await Deno.readTextFile(new URL('../dist/claims/'+record.claim_id+'/index.html',import.meta.url));
  for(const f of record.figures){
    assert.ok(html.includes('id="'+f.id+'"'),'Missing figure: '+f.id);
    assert.ok(html.includes('data-figure-type="'+f.type+'"'),'Missing figure type: '+f.type);
    if(f.type==='chart'){assert.ok(html.includes('chart-static')&&html.includes('View underlying data'),'Missing static chart or data fallback');}
    if(f.type==='argument'){assert.ok(html.includes('argument-static')&&html.includes('Read the argument in text'),'Missing argument fallback');}
    count++;
  }
}
console.log('Verified '+count+' figures in generated claim pages.');
