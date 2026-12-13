import type {CitationRecord} from './citations';
export interface SourceCatalogEntry {
 id:string;title:string;url:string;publisher?:string;role?:string;translation?:string;access_note?:string;
 collection?:{key:string;name:string};synthesis:boolean;claimCount:number;detailVersion:string;directoryPage:number;
}
export interface SourceCatalog {schemaVersion:1;entries:SourceCatalogEntry[]}
export interface SourceBacklinks {id:string;claims:{id:string;title:string;locations:{fragment:string;label:string}[]}[]}
export const roleName=(value:string)=>value.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
export function sourceCitation(s:Pick<SourceCatalogEntry,'id'|'title'|'url'|'publisher'|'translation'|'role'|'access_note'>,base:string,site:string):CitationRecord{
 return {id:'pus-source-'+s.id,title:s.title,url:s.url,publisher:s.publisher,note:[s.translation&&'Recorded translation: '+s.translation,s.role&&'Recorded role: '+s.role,s.access_note&&'Recorded access note: '+s.access_note].filter(Boolean).join(' '),registryUrl:new URL(base+'sources/#source-'+s.id,site).href};
}
export const staticSourcePath=(s:Pick<SourceCatalogEntry,'directoryPage'|'id'>,base:string)=>base+'sources/directory/'+s.directoryPage+'/#source-'+s.id;
