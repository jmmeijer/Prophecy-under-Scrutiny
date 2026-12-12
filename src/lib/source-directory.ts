import data from './claim-data';
import {figuresFor} from './visualizations';
import interim from '../../data/research/messianic-interim-096.json';

type Location={fragment:string;label:string};
type Backlink={id:string;title:string;locations:Location[]};
export type RegistryEntry={title:string;url:string;publisher?:string;role?:string;access_note?:string;translation?:string};
const registry:Record<string,RegistryEntry>=data.sources;
export function sourceDirectory(){
  const links=new Map<string,Map<string,Backlink>>();
  function add(sourceId:string,claim:typeof data.claims[number],fragment:string,label:string){
    if(!registry[sourceId])throw Error('Unknown registered source: '+sourceId);
    if(!links.has(sourceId))links.set(sourceId,new Map());
    const claims=links.get(sourceId)!;
    if(!claims.has(claim.id))claims.set(claim.id,{id:claim.id,title:claim.title,locations:[]});
    const locations=claims.get(claim.id)!.locations;
    if(!locations.some(l=>l.fragment===fragment&&l.label===label))locations.push({fragment,label});
  }
  for(const claim of data.claims){
    for(const id of claim.analysis?.source_ids??[])add(id,claim,'sources','Research sources');
    for(const [criterion,r] of Object.entries(claim.assessment.standard_review?.criteria??{})){
      for(const id of r.source_ids??[])add(id,claim,'criterion-'+criterion,criterion+' evaluation');
    }
    const record=figuresFor(claim.id);
    for(const figure of record?.figures??[]){
      const ids=[...figure.source_ids,...(figure.type==='chart'?figure.points.flatMap(p=>p.source_ids??[]):figure.type==='timeline'?figure.events.flatMap(e=>e.source_ids??[]):[])];
      for(const id of new Set(ids))add(id,claim,figure.id,figure.title);
    }
    for(const [section,blocks] of Object.entries(record?.sections??{})){
      const fragment=section==='counterargument'?'counterarguments':section==='conclusion'?(claim.analysis?.key_findings?.length?'conclusion':'key-findings'):'analysis';
      for(const block of blocks??[])if(block.type==='quote')add(block.source_id,claim,fragment,'Quoted source');
    }
  }
  const synthesisIds=new Set([...interim.case_studies,...interim.overlap_examples].flatMap(c=>c.source_ids));
  return Object.entries(registry).map(([id,source])=>({
    id,...source,claims:[...(links.get(id)?.values()??[])],
    collection:data.collections.find(c=>c.source_id===id),
    synthesis:synthesisIds.has(id)
  })).sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
}
