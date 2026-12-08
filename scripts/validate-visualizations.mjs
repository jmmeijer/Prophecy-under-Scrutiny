import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
const root=new URL('../data/visualizations/',import.meta.url);
const schema=JSON.parse(await Deno.readTextFile(new URL('../schemas/visualization.schema.json',import.meta.url)));
const validate=new Ajv2020({allErrors:true,strict:true}).compile(schema);
const split=value=>typeof value==='string'?value.split(/\r?\n\s*\r?\n/).map(s=>s.trim()).filter(Boolean):[];
export async function validateFigures(data){
  const claims=new Map(data.claims.map(c=>[c.id,c]));
  const allIds=new Set();let total=0,files=0;
  for await(const entry of Deno.readDir(root)){
    if(!entry.isFile||!entry.name.endsWith('.json'))continue;
    const record=JSON.parse(await Deno.readTextFile(new URL(entry.name,root)));
    assert.ok(validate(record),entry.name+': '+JSON.stringify(validate.errors));
    assert.equal(entry.name,record.claim_id+'.json','Figure filename must match claim');
    const claim=claims.get(record.claim_id);assert.ok(claim?.analysis,'Figures require an existing analysis: '+record.claim_id);
    const permitted=new Set(claim.analysis.source_ids);
    const checkSources=(ids,allowed=permitted)=>{for(const id of ids??[])assert.ok(Object.hasOwn(data.sources,id)&&allowed.has(id),'Unknown or unregistered figure source: '+id);};
    const figureMap=new Map();
    for(const f of record.figures){
      assert.ok(!allIds.has(f.id),'Duplicate figure ID: '+f.id);allIds.add(f.id);figureMap.set(f.id,f);total++;
      assert.ok(split(claim.analysis[f.section]).length,'Figure section has no prose: '+f.id);
      checkSources(f.source_ids);
      if(f.type==='argument'){
        const nodes=new Set(f.nodes.map(n=>n.id));assert.equal(nodes.size,f.nodes.length,'Duplicate argument node');
        for(const e of f.edges){assert.ok(nodes.has(e.from)&&nodes.has(e.to),'Unknown argument edge endpoint: '+f.id);}
      }
      if(f.type==='chart'){
        assert.ok(f.points.every(p=>Number.isFinite(p.value)&&p.value>=0),'Invalid chart data: '+f.id);
        assert.equal(new Set(f.points.map(p=>p.label)).size,f.points.length,'Duplicate chart labels');
        if(f.chart_type==='line')assert.ok(f.points.every((p,i)=>Number.isFinite(p.x)&&(i===0||p.x>f.points[i-1].x)),'Line chart requires increasing numeric x values');
        for(const p of f.points)checkSources(p.source_ids,new Set(f.source_ids));
      }
      if(f.type==='timeline')for(const e of f.events)checkSources(e.source_ids,new Set(f.source_ids));
      if(f.type==='comparison')for(const row of f.rows)assert.equal(row.length,f.columns.length,'Comparison row width: '+f.id);
    }
    for(const [key,blocks] of Object.entries(record.sections??{})){
      const paragraphs=split(claim.analysis[key]);assert.ok(paragraphs.length,'Explicit section has no original text: '+key);
      const indices=blocks.filter(b=>b.type==='analysis_paragraph').map(b=>b.index);
      assert.deepEqual(indices,paragraphs.map((_,i)=>i),'Explicit layout must preserve all original paragraphs in order: '+key);
      const refs=blocks.filter(b=>b.type==='visualization').map(b=>b.ref);
      assert.equal(new Set(refs).size,refs.length,'Duplicate figure placement: '+key);
      for(const id of refs)assert.equal(figureMap.get(id)?.section,key,'Invalid figure reference or section: '+id);
      assert.deepEqual([...refs].sort(),record.figures.filter(f=>f.section===key).map(f=>f.id).sort(),'Every figure in explicit section must appear once: '+key);
      for(const b of blocks)if(b.type==='quote')checkSources([b.source_id]);
    }
    files++;
  }
  console.log('Validated '+total+' figures across '+files+' claim files.');
}
