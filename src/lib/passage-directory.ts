import data from './claim-data';
import {passageBook,parsePassages} from './passage-search';
export const passageRoles=[{key:'prediction',label:'Claimant citation'},{key:'fulfilment',label:'Proposed fulfilment'},{key:'context',label:'Research context'}] as const;
export function passageDirectory(){
  const grouped=new Map<string,{reference:string;books:string[];parsed:boolean;links:{id:string;title:string;role:string;fragment:string;url:string}[]}>();
  for(const c of data.claims){
    for(const [role,records,fragment] of [['prediction',c.scripture_as_cited,'scripture'],['fulfilment',c.fulfilment_scripture_as_cited??[],'scripture'],['context',c.analysis?.biblical_context??[],'context-references']] as const){
      for(const s of records){
        const reference=s.reference,spans=parsePassages(reference),books=spans?[...new Set(spans.map(s=>s.book))]:[passageBook(reference)??'unrecognized'];
        if(!grouped.has(reference))grouped.set(reference,{reference,books,parsed:!!spans,links:[]});
        const entry=grouped.get(reference)!;
        if(!entry.links.some(l=>l.id===c.id&&l.role===role&&l.url===s.url))entry.links.push({id:c.id,title:c.title,role,fragment,url:s.url});
      }
    }
  }
  return [...grouped.values()].sort((a,b)=>a.reference.localeCompare(b.reference,undefined,{numeric:true}));
}
