import {serializeCitations,citationFormats,type CitationFormat,type CitationRecord} from './citations';
export function readCitation(el:Element):CitationRecord{
  return JSON.parse((el as HTMLElement).dataset.citation??'{}') as CitationRecord;
}
export function downloadCitations(records:CitationRecord[],format:CitationFormat,name:string){
  const info=citationFormats[format];
  if(!info||!records.length)throw Error('No citations to export');
  const url=URL.createObjectURL(new Blob([serializeCitations(records,format)],{type:info.mime}));
  const link=document.createElement('a');
  link.href=url;link.download=name.replace(/[^a-zA-Z0-9_-]/g,'-')+'.'+info.extension;
  document.body.append(link);link.click();link.remove();
  // Give the browser time to consume the blob URL.
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function initCitationTools(){
  // Astro deduplicates this component script. Event delegation avoids hundreds
  // of individual listeners and leaves the static reference usable without JS.
  for(const el of document.querySelectorAll<HTMLElement>('[data-citation-controls]'))el.hidden=false;
  document.addEventListener('click',async event=>{
    const button=(event.target as Element|null)?.closest<HTMLButtonElement>('[data-citation-action]');
    if(!button)return;
    const root=button.closest<HTMLElement>('[data-citation]');
    if(!root)return;
    const status=root.querySelector<HTMLElement>('[data-citation-status]')!;
    const record=readCitation(root);
    try{
      if(button.dataset.citationAction==='copy'){
        await navigator.clipboard.writeText(serializeCitations([record],'text').trimEnd());
        status.textContent='Reference copied.';
      }else{
        const format=root.querySelector<HTMLSelectElement>('[data-citation-format]')!.value as CitationFormat;
        downloadCitations([record],format,record.id);
        status.textContent='Citation download requested.';
      }
    }catch{
      status.textContent=button.dataset.citationAction==='copy'?'Copy unavailable. Select and copy the reference above.':'Download unavailable. You can copy the reference above.';
    }
  });
}
