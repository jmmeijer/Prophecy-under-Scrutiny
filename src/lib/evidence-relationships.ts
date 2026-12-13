import data from './claim-data';
import {sourceDirectory} from './source-directory';
import {passageDirectory,passageRoles} from './passage-directory';
export type Link={id:string;title:string;labels:string[]};
export type Relationship={key:string;kind:'related'|'passage'|'source';title:string;labels:string[];target:string;claims:Link[]};
export type Neighborhood={id:string;title:string;relationships:Relationship[]};
const distinct=(values:string[])=>[...new Set(values)];
const roleLabel=(role:string)=>passageRoles.find(r=>r.key===role)?.label??role;
// Edges represent recorded links or exact shared identifiers only. No
// transitive edges, URL deduplication, or inferred causal relationships.
export function buildNeighborhoods():Neighborhood[]{
 const records=data.claims;
 const passages=passageDirectory(),sources=sourceDirectory();
 const neighborhoods=new Map(records.map(c=>[c.id,{id:c.id,title:c.title,relationships:[]} as Neighborhood]));
 for(const c of records){
   const links=records.filter(other=>other.id!==c.id&&(c.related_claims.includes(other.id)||other.related_claims.includes(c.id))).map(other=>({
     id:other.id,title:other.title,labels:[...(c.related_claims.includes(other.id)?['Listed by selected claim']:[]),...(other.related_claims.includes(c.id)?['Lists selected claim']:[])]
   }));
   if(links.length)neighborhoods.get(c.id)!.relationships.push({key:'related',kind:'related',title:'Recorded related claims',labels:['Explicit related-claim fields'],target:'claims/'+c.id+'/',claims:links});
 }
 for(const p of passages){
   const ids=distinct(p.links.map(l=>l.id));
   if(ids.length<2)continue;
   const byClaim=ids.map(id=>({id,title:p.links.find(l=>l.id===id)!.title,labels:distinct(p.links.filter(l=>l.id===id).map(l=>roleLabel(l.role)))}));
   for(const link of byClaim)neighborhoods.get(link.id)!.relationships.push({key:'passage:'+p.reference,kind:'passage',title:p.reference,labels:link.labels,target:'claims/passages/?'+new URLSearchParams({q:p.reference}).toString(),claims:byClaim.filter(l=>l.id!==link.id)});
 }
 for(const s of sources){
   if(s.claims.length<2)continue;
   const links=s.claims.map(c=>({id:c.id,title:c.title,labels:distinct(c.locations.map(l=>l.label))}));
   for(const link of links)neighborhoods.get(link.id)!.relationships.push({key:'source:'+s.id,kind:'source',title:s.title,labels:link.labels,target:'sources/#source-'+s.id,claims:links.filter(l=>l.id!==link.id)});
 }
 return [...neighborhoods.values()];
}
