export function screen(claims,old,pass){
 const keys='P1 P2 P3 P4 F1 F2 E1 E2 E3'.split(' ');
 const codes={satisfied:'+',not_satisfied:'-',uncertain:'?',not_applicable:'/'};
 const rows=claims.map(c=>({id:c.id,labels:[c.assessment.textual_support,c.assessment.fulfilment,c.assessment.evidential_value],scores:keys.map(k=>codes[c.assessment.standard_review.criteria[k].status]).join('')}));
 let seed=0xa727d2f7;
 function shuffle(input){
  const a=[...input];
  for(let i=a.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const j=Math.floor(seed/4294967296*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
 }
 const selected=new Map();
 function add(r,group){if(!selected.has(r.id))selected.set(r.id,group)}
 for(const r of rows)if(r.labels[1]==='partial')add(r,'Partial');
 for(const x of old.sample){
  const prior=old.rows.find(r=>r.id===x.id);
  if((prior.labels[1]==='partial')!==(pass.grades.find(g=>g.slot===x.slot).labels[1]==='P'))add(prior,'Audit 01 switch');
 }
 const pool=shuffle(rows.filter(r=>!selected.has(r.id)&&r.labels[1]==='not_demonstrated'));
 const priority=r=>[...r.scores.slice(0,6)].reduce((a,c)=>a+(c==='+'?2:c==='?'?1:0),0);
 for(const r of pool.slice(0,6))add(r,'Control');
 for(const r of pool.slice(6).sort((a,b)=>priority(b)-priority(a)).slice(0,10))add(r,'High support');
 const sample=shuffle([...selected]).map(([id,group],i)=>({slot:i+1,id,group}));
 return {rows,sample};
}
