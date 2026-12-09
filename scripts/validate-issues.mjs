import assert from 'node:assert/strict';
export async function validateIssues(data){
  const registry=JSON.parse(await Deno.readTextFile(new URL('../data/methodological-issues.json',import.meta.url)));
  const sprite=await Deno.readTextFile(new URL('../public/assets/issue-icons.svg',import.meta.url));
  const symbols=[...sprite.matchAll(/<symbol id="([a-z0-9-]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(symbols).size,symbols.length,'Duplicate icon symbol');
  assert.match(registry.schema_version,/^\d+\.\d+\.\d+$/);
  const known=new Set(symbols);
  const luminance=hex=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
  const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  for(const [id,c] of Object.entries(registry.categories)){
    assert.match(id,/^[a-z][a-z0-9_]*$/);
    assert.ok(c.label&&c.description&&known.has(c.icon),'Invalid category: '+id);
    for(const mode of ['light','dark'])assert.match(c[mode],/^#[0-9a-f]{6}$/i);
    for(const bg of ['#f5f3ec','#fffdf8'])assert.ok(ratio(c.light,bg)>=4.5,'Light contrast: '+id);
    for(const bg of ['#101e2b','#162736'])assert.ok(ratio(c.dark,bg)>=4.5,'Dark contrast: '+id);
  }
  for(const [id,i] of Object.entries(registry.issues)){
    assert.match(id,/^[a-z][a-z0-9_]*$/);
    assert.ok(i.label&&i.description&&Object.hasOwn(registry.categories,i.category)&&known.has(i.icon),'Invalid issue: '+id);
  }
  for(const c of data.claims){
    assert.ok(Array.isArray(c.assessment.issues),'Missing issue list: '+c.id);
    assert.equal(new Set(c.assessment.issues).size,c.assessment.issues.length,'Duplicate issues: '+c.id);
    for(const id of c.assessment.issues)assert.ok(Object.hasOwn(registry.issues,id),'Unregistered issue '+id+' in '+c.id);
  }
  console.log('Validated '+Object.keys(registry.issues).length+' issue definitions, '+Object.keys(registry.categories).length+' categories and '+symbols.length+' icons.');
}
