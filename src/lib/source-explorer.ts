import {downloadCitations,readCitation} from './citation-tools';
import type {CitationFormat} from './citations';
// Progressive enhancement: the complete static directory is present without JS.
export function initSourceExplorer(){
 const form=document.querySelector<HTMLFormElement>('#source-search');
 const list=document.querySelector<HTMLOListElement>('#source-directory');
 if(!form||!list)return;
 const q=document.querySelector<HTMLInputElement>('#source-query')!;
 const role=document.querySelector<HTMLSelectElement>('#source-role')!;
 const usage=document.querySelector<HTMLSelectElement>('#source-usage')!;
 const size=document.querySelector<HTMLSelectElement>('#source-size')!;
 const results=document.querySelector<HTMLElement>('#source-results')!;
 const empty=document.querySelector<HTMLElement>('#source-empty')!;
 const nav=document.querySelector<HTMLElement>('#source-pages')!;
 const prev=document.querySelector<HTMLButtonElement>('#source-prev')!;
 const next=document.querySelector<HTMLButtonElement>('#source-next')!;
 const pageNumber=document.querySelector<HTMLElement>('#source-page-number')!;
 const exportPanel=document.querySelector<HTMLElement>('#source-export')!;
 const exportButton=document.querySelector<HTMLButtonElement>('#source-export-button')!;
 const exportFormat=document.querySelector<HTMLSelectElement>('#source-export-format')!;
 const exportStatus=document.querySelector<HTMLElement>('#source-export-status')!;
 const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const entries=[...list.querySelectorAll<HTMLElement>(':scope > li')].map(el=>{
   // Only source metadata, not the associated claim titles.
   const heading=el.querySelector('h3')!;
   const text=[el.dataset.sourceId,heading.textContent,heading.querySelector('a')?.href,el.querySelector('.source-meta')?.textContent,el.querySelector('.source-access')?.textContent].join(' ');
   return {el,text:normalize(text)};
 });
 let page=1,editing=false;
 function matches(){return entries.filter(({el,text})=>(!q.value.trim()||text.includes(normalize(q.value)))&&(role.value==='all'||el.dataset.role===role.value)&&(usage.value==='all'||el.dataset.cited===usage.value));}
 function write(mode:'push'|'replace',hash=''){
   const url=new URL(location.href);
   for(const [key,value,defaultValue] of [['q',q.value,''],['role',role.value,'all'],['usage',usage.value,'all'],['size',size.value,'25'],['page',String(page),'1']]){
     if(value===defaultValue)url.searchParams.delete(key);else url.searchParams.set(key,value);
   }
   url.hash=hash;
   if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](history.state,'',url);
 }
 function render(){
   const matching=matches(),perPage=Number(size.value),pages=Math.max(1,Math.ceil(matching.length/perPage));
   page=Math.min(Math.max(1,page),pages);
   const visible=new Set(matching.slice((page-1)*perPage,page*perPage).map(e=>e.el));
   for(const {el} of entries)el.hidden=!visible.has(el);
   results.textContent=matching.length?'Showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,matching.length)+' of '+matching.length+' matching sources · '+entries.length+' registered':'0 matching sources · '+entries.length+' registered';
   results.dataset.matching=String(matching.length);
   results.dataset.page=String(page);
   empty.hidden=matching.length!==0;
   exportButton.disabled=matching.length===0;
   exportButton.textContent='Export '+matching.length+' matching '+(matching.length===1?'source':'sources');
   exportStatus.textContent='';
   nav.hidden=pages<=1;prev.disabled=page<=1;next.disabled=page>=pages;
   pageNumber.textContent='Page '+page+' of '+pages;
 }
 function focusResults(){results.focus({preventScroll:true});results.scrollIntoView({block:'start',behavior:'instant'});}
 function restore(){
   const params=new URLSearchParams(location.search);
   q.value=params.get('q')??'';
   const choose=(el:HTMLSelectElement,value:string|null,fallback:string)=>{el.value=[...el.options].some(o=>o.value===value)?value!:fallback;};
   choose(role,params.get('role'),'all');choose(usage,params.get('usage'),'all');choose(size,params.get('size'),'25');
   const n=Number(params.get('page'));page=Number.isSafeInteger(n)&&n>0?n:1;
   let target:HTMLElement|null=null;
   if(location.hash.startsWith('#source-')){
     try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch{}
   }
   if(target?.parentElement===list){
     let found=matches(),index=found.findIndex(e=>e.el===target);
     if(index<0){q.value='';role.value='all';usage.value='all';found=matches();index=found.findIndex(e=>e.el===target);}
     if(index>=0)page=Math.floor(index/Number(size.value))+1;
   }
   editing=false;render();write('replace',location.hash);
   if(target&&!target.hidden)requestAnimationFrame(()=>target?.scrollIntoView({block:'start',behavior:'instant'}));
 }
 form.hidden=false;exportPanel.hidden=false;
 exportButton.addEventListener('click',()=>{
   try{
     const records=matches().map(({el})=>readCitation(el.querySelector('[data-citation]')!));
     downloadCitations(records,exportFormat.value as CitationFormat,'pus-matching-sources');
     exportStatus.textContent='Download requested for '+records.length+' sources.';
   }catch{exportStatus.textContent='Export unavailable. Individual references can still be copied.';}
 });
 form.addEventListener('submit',e=>{e.preventDefault();editing=false;page=1;render();write('push');focusResults();});
 q.addEventListener('input',()=>{page=1;render();write(editing?'replace':'push');editing=true;});
 q.addEventListener('blur',()=>{editing=false;});
 for(const el of [role,usage,size])el.addEventListener('change',()=>{editing=false;page=1;render();write('push');});
 document.querySelector('#source-clear')?.addEventListener('click',()=>{q.value='';role.value='all';usage.value='all';page=1;editing=false;render();write('push');q.focus();});
 for(const [button,delta] of [[prev,-1],[next,1]] as const)button.addEventListener('click',()=>{page+=delta;editing=false;render();write('push');focusResults();});
 window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);
 restore();list.dataset.ready='true';
}
