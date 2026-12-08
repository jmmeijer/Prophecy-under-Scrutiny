import type {FigureFile,SectionKey,ContentBlock} from '../types/visualization';
const records=import.meta.glob<FigureFile>('../../data/visualizations/*.json',{eager:true,import:'default'});
const index=new Map(Object.values(records).map(record=>[record.claim_id,record]));
export const figuresFor=(id:string)=>index.get(id);
export const splitParagraphs=(value:string)=>value.split(/\r?\n\s*\r?\n/).map(s=>s.trim()).filter(Boolean);
export function sectionBlocks(record:FigureFile|undefined,key:SectionKey,value:string):ContentBlock[]{
  const explicit=record?.sections?.[key];
  if(explicit)return explicit;
  return [...splitParagraphs(value).map((_,index)=>({type:'analysis_paragraph' as const,index})),...(record?.figures.filter(f=>f.section===key).map(f=>({type:'visualization' as const,ref:f.id}))??[])];
}
