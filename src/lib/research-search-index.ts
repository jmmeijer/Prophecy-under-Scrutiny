// Build-time projection of public research text. No private data or inferred conclusions.
export type ResearchSection={label:string;fragment:string;text:string};
export type ResearchIndex={version:1;records:{id:string;sections:ResearchSection[]}[]};
type RecordInput={id:string;source_claim_summary?:unknown;poster_claim_summary?:unknown;analysis?:unknown;assessment?:unknown};
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const proseFields=[
  ['text_summary','Text summary','analysis'],
  ['literary_historical_context','Literary and historical context','analysis'],
  ['original_language','Original language','analysis'],
  ['interpretation','Interpretation','analysis'],
  ['empirical_verification','Empirical verification','analysis'],
  ['logical_analysis','Logical assessment','analysis'],
  ['counterargument','Counterarguments','counterarguments'],
  ['conclusion','Conclusion','conclusion'],
  ['key_findings','Key findings','key-findings'],
  ['open_questions','Open questions','questions']
] as const;
export function buildResearchIndex(claims:RecordInput[]):ResearchIndex {
  return {version:1,records:claims.map(claim=>{
    const sections:ResearchSection[]=[];
    const append=(label:string,fragment:string,value:unknown)=>{
      for(const text of Array.isArray(value)?value:[value]){
        if(typeof text==='string'&&text.trim())sections.push({label,fragment,text});
      }
    };
    append('Original claim summary','overview',claim.source_claim_summary);
    append('Poster’s additions','overview',claim.poster_claim_summary);
    const analysis=object(claim.analysis);
    for(const [key,label,fragment] of proseFields){
      const target=key==='conclusion'&&(!Array.isArray(analysis.key_findings)||!analysis.key_findings.length)?'key-findings':fragment;
      append(label,target,analysis[key]);
    }
    const review=object(object(claim.assessment).standard_review);
    for(const [id,criterion] of Object.entries(object(review.criteria))){
      append('Evaluation criterion '+id,'criterion-'+id,object(criterion).reason);
    }
    return {id:claim.id,sections};
  })};
}
