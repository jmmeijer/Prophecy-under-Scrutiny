import {sourceDirectory} from './source-directory';
import {dataVersion} from './data-version';
import type {SourceCatalog,SourceBacklinks} from './source-presentation';
export const DIRECTORY_SIZE=25;
export type SourceRow=ReturnType<typeof sourceDirectory>[number];
export function sourceBacklinks(s:SourceRow):SourceBacklinks{
 return {id:s.id,claims:s.claims};
}
export function sourceCatalog(rows:SourceRow[]):SourceCatalog{
 return {schemaVersion:1,entries:rows.map((s,i)=>({
  id:s.id,title:s.title,url:s.url,publisher:s.publisher,role:s.role,translation:s.translation,access_note:s.access_note,
  collection:s.collection?{key:s.collection.key,name:s.collection.name}:undefined,
  synthesis:s.synthesis,claimCount:s.claims.length,
  detailVersion:dataVersion(sourceBacklinks(s)),directoryPage:Math.floor(i/DIRECTORY_SIZE)+1
 }))};
}
