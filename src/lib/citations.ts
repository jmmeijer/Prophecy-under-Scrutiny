// Export only metadata explicitly supplied by the research registry or page.
export interface CitationRecord {
  id:string;
  title:string;
  url:string;
  publisher?:string;
  note?:string;
  registryUrl?:string;
}
export type CitationFormat='text'|'csl'|'ris';
const line=(value:string)=>value.replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim();
const notes=(r:CitationRecord)=>[r.note&&line(r.note),r.registryUrl&&'Registry entry: '+r.registryUrl].filter(Boolean).join(' ');
export function plainCitation(r:CitationRecord):string {
  // A descriptive reference, not a purported APA/Chicago citation.
  return [line(r.title),r.publisher?line(r.publisher):'',r.url,notes(r)].filter(Boolean).join('\n');
}
export function serializeCitations(records:CitationRecord[],format:CitationFormat):string{
  if(format==='csl')return JSON.stringify(records.map(r=>({
    id:r.id,type:'document',title:r.title,URL:r.url,
    ...(r.publisher?{publisher:r.publisher}:{}),
    ...(notes(r)?{note:notes(r)}:{})
  })),null,2)+'\n';
  if(format==='ris')return records.map(r=>[
    'TY  - GEN','ID  - '+line(r.id),'TI  - '+line(r.title),
    ...(r.publisher?['PB  - '+line(r.publisher)]:[]),
    'UR  - '+line(r.url),...(notes(r)?['N1  - '+notes(r)]:[]),'ER  - '
  ].join('\r\n')).join('\r\n\r\n')+'\r\n';
  return records.map(plainCitation).join('\n\n---\n\n')+'\n';
}
export const citationFormats:Record<CitationFormat,{extension:string;mime:string}> = {
  text:{extension:'txt',mime:'text/plain;charset=utf-8'},
  csl:{extension:'json',mime:'application/json;charset=utf-8'},
  ris:{extension:'ris',mime:'application/x-research-info-systems;charset=utf-8'}
};
