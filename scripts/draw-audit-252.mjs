// Pure function. Use the records at the commit pinned in the protocol.
export function draw(records) {
  const pool = records.filter(r=>r.source_number<=252).sort((a,b)=>a.source_number-b.source_number);
  if(pool.length!==252 || pool.some((r,i)=>r.source_number!==i+1 || r.research_status!=='draft' || r.assessment.standard_review.version!=='1.2.0')) throw Error('Wrong baseline');
  let state=0x33bdbcf4;
  function shuffle(list) {
    for(let i=list.length-1;i>0;i--){
      state^=state<<13; state^=state>>>17; state^=state<<5;
      const j=Math.floor((state>>>0)/4294967296*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  const picked=new Map();
  function take(label,n,eligible) {
    const candidates=pool.filter(x=>!picked.has(x.id)&&eligible(x.assessment.standard_review.criteria,x.assessment.issues));
    for(const x of shuffle(candidates).slice(0,n))picked.set(x.id,label);
  }
  const yes=c=>c.status==='satisfied';
  take('Random',10,()=>true);
  take('Prediction',5,c=>[c.P1,c.P2,c.P3,c.P4].every(yes));
  take('Occurrence',5,c=>yes(c.F1)||yes(c.F2));
  take('Wording',4,(_,tags)=>tags.some(t=>['translation_dependency','textual_variant'].includes(t)));
  take('Weak controls',4,c=>[c.P1,c.P3,c.F2].every(k=>k.status==='not_satisfied'));
  take('Open questions',32-picked.size,c=>[c.P1,c.F1,c.F2].some(k=>k.status==='uncertain'));
  take('Reserve',32-picked.size,()=>true);
  if(picked.size!==32)throw Error('Incomplete draw');
  return shuffle([...picked]).map(([id,stratum],i)=>({slot:i+1,id,stratum}));
}
