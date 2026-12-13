<script setup lang="ts">
import {computed,ref,shallowRef,onMounted,onBeforeUnmount,nextTick} from 'vue';
import type {SourceCatalog,SourceCatalogEntry} from '../lib/source-presentation';
import {roleName,sourceCitation} from '../lib/source-presentation';
import {versionedJsonPath} from '../lib/versioned-json-path';
import {downloadCitations} from '../lib/citation-tools';
import type {CitationFormat} from '../lib/citations';
import SourceEntry from './SourceEntry.vue';
const props=defineProps<{base:string;site:string;version:string;total:number}>();
const entries=shallowRef<SourceCatalogEntry[]>([]);
const ready=ref(false),loading=ref(false),error=ref(false);
const query=ref(''),role=ref('all'),usage=ref('all'),size=ref(25),page=ref(1);
const format=ref<CitationFormat>('csl'),exportStatus=ref('');
const queryInput=ref<HTMLInputElement|null>(null),result=ref<HTMLElement|null>(null);
let editing=false,controller:AbortController|undefined;
const normalize=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const index=computed(()=>entries.value.map(s=>({s,text:normalize([s.id,s.title,s.url,s.publisher,s.role&&roleName(s.role),s.translation,s.access_note].filter(Boolean).join(' '))})));
const roles=computed(()=>[...new Set(entries.value.map(s=>s.role).filter((r):r is string=>!!r))].sort((a,b)=>roleName(a).localeCompare(roleName(b))));
const matching=computed(()=>{const q=normalize(query.value);return index.value.filter(({s,text})=>(!q||text.includes(q))&&(role.value==='all'||(s.role??'unrecorded')===role.value)&&(usage.value==='all'||(s.claimCount?'cited':'uncited')===usage.value)).map(x=>x.s);});
const pages=computed(()=>Math.max(1,Math.ceil(matching.value.length/size.value)));
const visible=computed(()=>matching.value.slice((page.value-1)*size.value,page.value*size.value));
function write(mode:'push'|'replace',hash=''){
 const url=new URL(location.href);
 for(const [key,value,fallback] of [['q',query.value,''],['role',role.value,'all'],['usage',usage.value,'all'],['size',String(size.value),'25'],['page',String(page.value),'1']]){
  if(value===fallback)url.searchParams.delete(key);else url.searchParams.set(key,value);
 }
 url.hash=hash;
 if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](history.state,'',url);
}
function clamp(){page.value=Math.min(Math.max(1,page.value),pages.value);exportStatus.value='';}
async function restore(){
 if(!ready.value)return;
 const params=new URLSearchParams(location.search);
 query.value=params.get('q')??'';
 const r=params.get('role')??'all',u=params.get('usage')??'all';
 role.value=['all','unrecorded',...roles.value].includes(r)?r:'all';
 usage.value=['all','cited','uncited'].includes(u)?u:'all';size.value=params.get('size')==='50'?50:25;
 const n=Number(params.get('page'));page.value=Number.isSafeInteger(n)&&n>0?n:1;
 let target='';
 if(location.hash.startsWith('#source-'))try{target=decodeURIComponent(location.hash.slice(8));}catch{}
 if(target&&entries.value.some(s=>s.id===target)){
  let pos=matching.value.findIndex(s=>s.id===target);
  if(pos<0){query.value='';role.value='all';usage.value='all';pos=matching.value.findIndex(s=>s.id===target);}
  if(pos>=0)page.value=Math.floor(pos/size.value)+1;
 }
 editing=false;clamp();write('replace',location.hash);
 await nextTick();if(target)document.getElementById('source-'+target)?.scrollIntoView({block:'start',behavior:'instant'});
}
async function load(){
 controller?.abort();controller=new AbortController();const signal=controller.signal;
 loading.value=true;error.value=false;
 try{
  const path=versionedJsonPath('sources/data/index.json',props.version);
  const response=await fetch(props.base+path,{signal});
  if(!response.ok)throw Error('Unavailable');
  const data=await response.json() as SourceCatalog;
  if(data.schemaVersion!==1||!Array.isArray(data.entries)||data.entries.length!==props.total||new Set(data.entries.map(s=>s.id)).size!==props.total)throw Error('Unexpected source index');
  if(signal.aborted)return;
  entries.value=data.entries;ready.value=true;await restore();
 }catch{if(!signal.aborted)error.value=true;}
 finally{if(!signal.aborted)loading.value=false;}
}
function search(){page.value=1;clamp();write(editing?'replace':'push');editing=true;}
function changed(){editing=false;page.value=1;clamp();write('push');}
async function focusResults(){await nextTick();result.value?.focus({preventScroll:true});result.value?.scrollIntoView({block:'start',behavior:'instant'});}
function submit(){changed();void focusResults();}
function clear(){query.value='';role.value='all';usage.value='all';changed();queryInput.value?.focus();}
function step(delta:number){page.value+=delta;editing=false;clamp();write('push');void focusResults();}
function exportMatches(){try{downloadCitations(matching.value.map(s=>sourceCitation(s,props.base,props.site)),format.value,'pus-matching-sources');exportStatus.value='Download requested for '+matching.value.length+' sources.';}catch{exportStatus.value='Export unavailable. Individual references can still be copied.';}}
onMounted(()=>{window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);void load();});
onBeforeUnmount(()=>{controller?.abort();window.removeEventListener('popstate',restore);window.removeEventListener('hashchange',restore);});
</script>
<template>
 <div class="source-explorer-app">
  <form id="source-search" role="search" aria-label="Search registered sources" @submit.prevent="submit">
   <label for="source-query">Search title, publisher, URL, source ID or access note</label>
   <div class="source-search-input"><input ref="queryInput" id="source-query" type="search" name="q" placeholder="Search registered sources…" v-model="query" :disabled="!ready" @input="search" @blur="editing=false"/><button type="submit" class="button button--primary" :disabled="!ready">Search</button></div>
   <details id="source-filters"><summary>Filters</summary><div class="source-filter-grid">
    <label for="source-role">Recorded role<select id="source-role" name="role" v-model="role" :disabled="!ready" @change="changed"><option value="all">Any role</option><option value="unrecorded">No role recorded</option><option v-for="r in roles" :key="r" :value="r">{{roleName(r)}}</option></select></label>
    <label for="source-usage">Research references<select id="source-usage" name="usage" v-model="usage" :disabled="!ready" @change="changed"><option value="all">All sources</option><option value="cited">Referenced by claims</option><option value="uncited">No explicit claim references</option></select></label>
    <label for="source-size">Results per page<select id="source-size" name="size" v-model.number="size" :disabled="!ready" @change="changed"><option :value="25">25</option><option :value="50">50</option></select></label>
   </div></details><button id="source-clear" type="button" class="text-button" :disabled="!ready" @click="clear">Clear search and filters</button>
  </form>
  <p id="source-results" ref="result" tabindex="-1" aria-live="polite" :data-total="total" :data-matching="ready?matching.length:undefined" :data-page="page">{{ready?(matching.length?'Showing '+((page-1)*size+1)+'–'+Math.min(page*size,matching.length)+' of '+matching.length+' matching sources · '+total+' registered':'0 matching sources · '+total+' registered'):(error?'Source search unavailable':'Loading '+total+' registered sources…')}}</p>
  <div v-if="error" class="source-error" role="alert"><p>The bibliography index could not be loaded. Reload for the current deployment, try again, or use the static directory.</p><button type="button" class="button button--secondary" @click="load">Retry source index</button></div>
  <section id="source-export" class="citation-export" aria-label="Export matching sources" :hidden="!ready"><p class="fineprint">Export all matching sources across pages, using recorded metadata only.</p><div class="citation-export-actions"><label class="citation-format-label">Export format<select id="source-export-format" v-model="format"><option value="csl">CSL JSON</option><option value="ris">RIS</option><option value="text">Plain text</option></select></label><button type="button" class="button button--secondary" id="source-export-button" :disabled="!matching.length" @click="exportMatches">Export {{matching.length}} matching {{matching.length===1?'source':'sources'}}</button></div><p id="source-export-status" class="citation-status" role="status">{{exportStatus}}</p></section>
  <p id="source-empty" :hidden="!ready||matching.length!==0">No matching sources. Try different search terms or clear the filters.</p>
  <ol class="source-directory" id="source-directory" :data-ready="ready" :aria-busy="loading"><SourceEntry v-for="s in visible" :key="s.id" :entry="s" :base="base" :site="site" :versioned="!!version"/></ol>
  <nav id="source-pages" aria-label="Source result pages" :hidden="!ready||pages<=1"><button type="button" id="source-prev" class="button button--secondary" :disabled="page<=1" @click="step(-1)">Previous</button><span id="source-page-number">Page {{page}} of {{pages}}</span><button type="button" id="source-next" class="button button--secondary" :disabled="page>=pages" @click="step(1)">Next</button></nav>
 </div>
</template>
