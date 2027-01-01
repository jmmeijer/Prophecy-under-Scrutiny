export function compare(units, groups, boundaries) {
  const sources = new Map(units.flatMap(u=>u.ids.map(id=>[id,u])));
  const combined = groups.map(g=>g.steps.flat());
  const assigned = new Set(combined.flat());
  const singles = [...sources.keys()].filter(id=>!assigned.has(id)).map(id=>[id]);
  const outcomes = [...combined,...singles];
  const parts = new Map(boundaries.map(b=>[b.passage,b.parts]));
  const scenarios = ['P','PD','PDO','PDOR'].map(include=>{
    const selected = units.filter(u=>include.includes(u.type));
    const retained = outcomes.map(ids=>ids.filter(id=>include.includes(sources.get(id).type))).filter(ids=>ids.length);
    return {
      include,
      entries:selected.flatMap(u=>u.ids).length,
      outcomes:retained.length,
      passages:selected.length,
      sections:selected.reduce((sum,u)=>sum+(parts.get(u.passage)?.length??1),0)
    };
  });
  const crossings = groups.map((group,i)=>({
    name:group.name,
    ids:combined[i],
    sources:[...new Set(combined[i].map(id=>sources.get(id)))],
  })).filter(item=>item.sources.length>1);
  return {scenarios,crossings};
}
