import {matchesPassage} from './passage-search';
export function initPassageExplorer(){
 const form=document.querySelector<HTMLFormElement>('#passage-controls'),list=document.querySelector<HTMLOListElement>('#passage-directory');
 if(!form||!list)return;
 const q=document.querySelector<HTMLInputElement>('#passage-query')!,book=document.querySelector<HTMLSelectElement>('#passage-book')!,role=document.querySelector<HTMLSelectElement>('#passage-role')!,size=document.querySelector<HTMLSelectElement>('#passage-size')!;
 const results=document.querySelector<HTMLElement>('#passage-results')!,empty=document.querySelector<HTMLElement>('#passage-empty')!,nav=document.querySelector<HTMLElement>('#passage-pages')!,prev=document.querySelector<HTMLButtonElement>('#passage-prev')!,next=document.querySelector<HTMLButtonElement>('#passage-next')!,number=document.querySelector<HTMLElement>('#passage-page-number')!;
 const rows=[...list.querySelectorAll<HTMLElement>(':scope > li')].map(el=>({el,reference:el.dataset.passage!,books:JSON.parse(el.dataset.books!) as string[],roles:[...el.querySelectorAll<HTMLElement>('[data-role]')].filter(s=>s.querySelector('[data-passage-claim]'))}));
 let page=1,editing=false;
 function write(mode:'push'|'replace'){
   const url=new URL(location.href);
   for(const [key,value,fallback] of [['q',q.value,''],['book',book.value,'all'],['role',role.value,'all'],['size',size.value,'25'],['page',String(page),'1']]){
     if(value===fallback)url.searchParams.delete(key);else url.searchParams.set(key,value);
   }
   if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](history.state,'',url);
 }
 function render(){
   const matching=rows.filter(r=>(book.value==='all'||r.books.includes(book.value))&&r.roles.some(s=>role.value==='all'||s.dataset.role===role.value)&&matchesPassage(r.reference,q.value));
   const perPage=Number(size.value),pages=Math.max(1,Math.ceil(matching.length/perPage));
   page=Math.min(Math.max(1,page),pages);
   const visible=new Set(matching.slice((page-1)*perPage,page*perPage));
   const ids=new Set<string>();
   for(const r of matching)for(const s of r.roles)if(role.value==='all'||s.dataset.role===role.value)for(const l of s.querySelectorAll<HTMLElement>('[data-passage-claim]'))ids.add(l.dataset.passageClaim!);
   for(const r of rows){
     r.el.hidden=!visible.has(r);
     if(!visible.has(r))continue;
     const rowIds=new Set<string>();
     for(const s of r.roles){
       s.hidden=role.value!=='all'&&s.dataset.role!==role.value;
       if(!s.hidden)for(const l of s.querySelectorAll<HTMLElement>('[data-passage-claim]'))rowIds.add(l.dataset.passageClaim!);
     }
     r.el.querySelector('.passage-count')!.textContent=rowIds.size+' distinct claim record(s) in selected roles';
   }
   results.textContent=matching.length?'Showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,matching.length)+' of '+matching.length+' recorded reference strings · '+ids.size+' distinct claim records':'No matching recorded passages';
   results.dataset.matching=String(matching.length);results.dataset.claims=String(ids.size);results.dataset.page=String(page);
   empty.hidden=matching.length!==0;nav.hidden=pages<=1;prev.disabled=page<=1;next.disabled=page>=pages;number.textContent='Page '+page+' of '+pages;
 }
 function focusResults(){results.focus({preventScroll:true});results.scrollIntoView({block:'start',behavior:'instant'});}
 function restore(){
   const params=new URLSearchParams(location.search);
   q.value=params.get('q')??'';
   for(const [el,key,fallback] of [[book,'book','all'],[role,'role','all'],[size,'size','25']] as const){const value=params.get(key);el.value=[...el.options].some(o=>o.value===value)?value!:fallback;}
   const n=Number(params.get('page'));page=Number.isSafeInteger(n)&&n>0?n:1;editing=false;render();write('replace');
 }
 form.hidden=false;
 form.addEventListener('submit',e=>{e.preventDefault();editing=false;page=1;render();write('push');focusResults();});
 q.addEventListener('input',()=>{page=1;render();write(editing?'replace':'push');editing=true;});
 q.addEventListener('blur',()=>{editing=false;});
 for(const el of [book,role,size])el.addEventListener('change',()=>{editing=false;page=1;render();write('push');});
 document.querySelector('#passage-clear')?.addEventListener('click',()=>{q.value='';book.value='all';role.value='all';page=1;editing=false;render();write('push');q.focus();});
 for(const [button,delta] of [[prev,-1],[next,1]] as const)button.addEventListener('click',()=>{page+=delta;editing=false;render();write('push');focusResults();});
 window.addEventListener('popstate',restore);restore();list.dataset.ready='true';
}
