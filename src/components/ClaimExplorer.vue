<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { categories, issues, getIssue, categoryStyle } from '../lib/issues';
import { groupLabel, label } from '../lib/presentation';
import { normalizeSearch, referenceQuery, matchesReference, citedBook, bookLabel } from '../lib/scripture-search';
import manifest from '../../data/collections.json';
import type { ResearchIndex, ResearchSection } from '../lib/research-search-index';
import {versionedJsonPath} from '../lib/versioned-json-path';

type AssessmentFacet='textual'|'fulfilment'|'evidence';
import type { ClaimSummary as Claim, ClaimCatalog } from '../lib/claim-catalog';
type ExplorerState={q:string;scope:'inventory'|'research';group:string;status:string;sort:string;category:string;issue:string;book:string;textual:string;fulfilment:string;evidence:string;page:number;size:number;mode:'continuous'|'pages';loaded:number;auto:boolean};
const props=defineProps<{previewIds:string[];total:number;inventoryVersion:string;base:string;researchVersion:string}>();
const claims=shallowRef<Claim[]>([]);
const inventoryStatus=ref<'loading'|'ready'|'error'>('loading');
let inventoryController:AbortController|undefined;
const defaults=():ExplorerState=>({q:'',scope:'inventory',group:'all',status:'all',sort:'source',category:'all',issue:'all',book:'all',textual:'all',fulfilment:'all',evidence:'all',page:1,size:25,mode:'continuous',loaded:25,auto:true});
const state=ref(defaults());
const ready=ref(false);
const restoringPosition=ref(false);
const resultSummary=ref<HTMLElement|null>(null);
let searchEditing=false;
const batch=25, stoppingInterval=100;
const sentinel=ref<HTMLElement|null>(null);
let observer:IntersectionObserver|undefined;
let restoring=false;
let userScrolled=false;
let lastScrollY=0;
let lastAutoY=0;
let scrollFrame=0;
let restoreGeneration=0;
let stateRestoreGeneration=0;
const researchStatus=ref<'idle'|'loading'|'ready'|'error'>('idle');
type IndexedSection=ResearchSection&{normalized:string};
const researchIndex=shallowRef(new Map<string,IndexedSection[]>());
let indexRequest:Promise<void>|undefined;
const needsResearch=computed(()=>state.value.scope==='research'&&!!normalizeSearch(state.value.q)&&!referenceQuery(normalizeSearch(state.value.q)));
const searchUnavailable=computed(()=>needsResearch.value&&researchStatus.value!=='ready');
function ensureResearchIndex(){
  if(researchStatus.value==='ready')return Promise.resolve();
  if(indexRequest)return indexRequest;
  researchStatus.value='loading';
  indexRequest=(async()=>{
    try{
      const response=await fetch(props.base+versionedJsonPath('claims/search-index.json',props.researchVersion));
      if(!response.ok)throw new Error('Research search index unavailable');
      const data:ResearchIndex=await response.json();
      const ids=new Set(claims.value.map(c=>c.id));
      if(data.version!==1||!Array.isArray(data.records)||data.records.length!==ids.size)throw new Error('Research search index mismatch');
      const map=new Map<string,IndexedSection[]>();
      for(const record of data.records){
        if(!ids.has(record.id)||map.has(record.id)||!Array.isArray(record.sections))throw new Error('Invalid research record');
        for(const section of record.sections){
          if(typeof section.text!=='string'||typeof section.label!=='string'||typeof section.fragment!=='string'||!/^[a-zA-Z0-9-]+$/.test(section.fragment))throw new Error('Invalid research section');
        }
        map.set(record.id,record.sections.map(section=>({...section,normalized:normalizeSearch(section.text)})));
      }
      researchIndex.value=map;
      researchStatus.value='ready';
    }catch{
      researchStatus.value='error';
    }finally{
      indexRequest=undefined;
    }
  })();
  return indexRequest;
}
watch(needsResearch,needed=>{if(needed&&researchStatus.value==='idle')void ensureResearchIndex();});
function cancelPendingRestore(){
  ++stateRestoreGeneration;
  ++restoreGeneration;
  restoring=false;
  restoringPosition.value=false;
}
const researchMatches=computed(()=>{
  const matches=new Map<string,IndexedSection[]>();
  if(!needsResearch.value||researchStatus.value!=='ready')return matches;
  const q=normalizeSearch(state.value.q);
  for(const [id,sections] of researchIndex.value){
    const hits=sections.filter(section=>section.normalized.includes(q));
    if(hits.length)matches.set(id,hits);
  }
  return matches;
});
function matchedSections(id:string){
  const sections=researchMatches.value.get(id)??[];
  return [...new Map(sections.map(s=>[s.fragment+'|'+s.label,s])).values()];
}
const originalScrollRestoration=ref<ScrollRestoration>('auto');
const continuous=computed(()=>state.value.mode==='continuous');
const browsingMode=computed({get:()=>state.value.mode,set:(mode:ExplorerState['mode'])=>{
  searchEditing=false;
  apply({mode,page:1,loaded:batch});
}});
const autoLoading=computed({get:()=>state.value.auto,set:(auto:boolean)=>{
  searchEditing=false;
  state.value={...state.value,auto};
  userScrolled=false;
  writeUrl('push');
}});

type FacetKey='group'|'status'|'category'|'issue'|'book'|AssessmentFacet;
const assessmentDimensions:{key:AssessmentFacet;name:string}[]=[
  {key:'textual',name:'Textual support'},
  {key:'fulfilment',name:'Fulfilment'},
  {key:'evidence',name:'Evidential value'}
];
const filterDetails=ref<HTMLDetailsElement|null>(null);
const filterSummary=ref<HTMLElement|null>(null);
const activeFacets=computed(()=>{
  const s=state.value;
  const facets:{key:FacetKey;name:string;value:string}[]=[];
  if(s.group!=='all')facets.push({key:'group',name:'Collection',value:manifest.collections.find(c=>c.key===s.group)?.short_name??s.group});
  if(s.status!=='all')facets.push({key:'status',name:'Status',value:label(s.status)});
  if(s.category!=='all')facets.push({key:'category',name:'Issue category',value:categories[s.category].label});
  if(s.issue!=='all')facets.push({key:'issue',name:'Issue',value:getIssue(s.issue).label});
  if(s.book!=='all')facets.push({key:'book',name:'Cited book',value:bookLabel(s.book)});
  for(const d of assessmentDimensions)if(s[d.key]!=='all')facets.push({key:d.key,name:d.name,value:d.name+': '+label(s[d.key])});
  return facets;
});
async function removeFacet(key:FacetKey){
  searchEditing=false;
  apply({[key]:'all'});
  await nextTick();
  // Removing the focused chip must leave focus in a predictable place.
  filterSummary.value?.focus({preventScroll:true});
}
function closeFilters(){
  if(filterDetails.value)filterDetails.value.open=false;
  filterSummary.value?.focus({preventScroll:true});
}
let wideFilters:MediaQueryList|undefined;
function syncFilterLayout(){
  if(!filterDetails.value||!wideFilters)return;
  if(!wideFilters.matches&&filterDetails.value.contains(document.activeElement)&&document.activeElement!==filterSummary.value)return;
  filterDetails.value.open=wideFilters.matches;
}
function claimCategories(c:Claim){return [...new Set(c.issues.map(id=>getIssue(id).category))];}
const searchIndex=computed(()=>claims.value.map(c=>{
  const references=[...c.scripture_as_cited,...c.fulfilment_scripture_as_cited].map(s=>s.reference);
  const books=[...new Set(references.map(citedBook).filter((b):b is string=>b!==null))];
  return {claim:c,references,books,categories:claimCategories(c),haystack:normalizeSearch([c.id,c.title,...references,...c.issues.map(id=>getIssue(id).label)].join(' '))};
}));
const bookOptions=computed(()=>[...new Set(searchIndex.value.flatMap(entry=>entry.books))].sort((a,b)=>bookLabel(a).localeCompare(bookLabel(b))));
const assessmentOptions=computed(()=>Object.fromEntries(assessmentDimensions.map(d=>[d.key,[...new Set(claims.value.map(c=>c.assessment[d.key]))].sort((a,b)=>label(a).localeCompare(label(b)))])) as Record<AssessmentFacet,string[]>);
const queryMatches=computed(()=>{
  const q=normalizeSearch(state.value.q),scripture=referenceQuery(q);
  if(searchUnavailable.value)return [];
  return searchIndex.value.filter(({claim,references,haystack})=>!q||(scripture?references.some(r=>matchesReference(r,scripture)):haystack.includes(q)||researchMatches.value.has(claim.id)));
});
type Entry=(typeof searchIndex.value)[number];
function matchesFacets(entry:Entry,s:ExplorerState){
  const c=entry.claim;
  return (s.group==='all'||c.source_group===s.group)&&
    (s.status==='all'||c.research_status===s.status)&&
    (s.category==='all'||entry.categories.includes(s.category))&&
    (s.issue==='all'||c.issues.includes(s.issue))&&
    (s.book==='all'||entry.books.includes(s.book))&&
    assessmentDimensions.every(d=>s[d.key]==='all'||c.assessment[d.key]===s[d.key]);
}
// The candidate count predicts the actual selection, including the dependent
// issue reset when switching to an incompatible issue category.
function facetSelection(s:ExplorerState,key:FacetKey,value:string):ExplorerState {
  const next={...s,[key]:value};
  if(next.issue!=='all'&&next.category!=='all'&&getIssue(next.issue).category!==next.category)next.issue='all';
  return next;
}
type Option={value:string;name:string;count:number};
function options(key:FacetKey,allLabel:string,values:{value:string;name:string}[]):Option[]{
  return [{value:'all',name:allLabel},...values].map(option=>{
    const candidate=facetSelection(state.value,key,option.value);
    return {...option,count:ready.value?queryMatches.value.filter(entry=>matchesFacets(entry,candidate)).length:0};
  });
}
const facetOptions=computed<Record<FacetKey,Option[]>>(()=>({
  group:options('group','All claims',manifest.collections.map(g=>({value:g.key,name:g.short_name}))),
  status:options('status','All statuses',['not_reviewed','draft','reviewed'].map(value=>({value,name:label(value)}))),
  category:options('category','All categories',Object.entries(categories).map(([value,c])=>({value,name:c.label}))),
  issue:options('issue','All issues',Object.entries(issues).filter(([,i])=>state.value.category==='all'||i.category===state.value.category).sort(([,a],[,b])=>a.label.localeCompare(b.label)).map(([value,i])=>({value,name:i.label}))),
  book:options('book','All cited books',bookOptions.value.map(value=>({value,name:bookLabel(value)}))),
  textual:options('textual','Any textual support',assessmentOptions.value.textual.map(value=>({value,name:label(value)}))),
  fulfilment:options('fulfilment','Any fulfilment',assessmentOptions.value.fulfilment.map(value=>({value,name:label(value)}))),
  evidence:options('evidence','Any evidential value',assessmentOptions.value.evidence.map(value=>({value,name:label(value)})))
}));
const filtered=computed(()=>{
  const s=state.value;
  const result=queryMatches.value.filter(entry=>matchesFacets(entry,s)).map(entry=>entry.claim);
  if(s.sort==='title')result.sort((a,b)=>a.title.localeCompare(b.title));
  if(s.sort==='status'){const order:Record<string,number>={reviewed:0,draft:1,not_reviewed:2};result.sort((a,b)=>(order[a.research_status]??3)-(order[b.research_status]??3));}
  return result;
});
const pageCount=computed(()=>Math.max(1,Math.ceil(filtered.value.length/state.value.size)));
const currentPage=computed(()=>Math.min(Math.max(1,state.value.page),pageCount.value));
const visibleCount=computed(()=>Math.min(state.value.loaded,filtered.value.length));
const canLoadMore=computed(()=>continuous.value&&visibleCount.value<filtered.value.length);
const atStop=computed(()=>visibleCount.value>0&&visibleCount.value%stoppingInterval===0);
const canAutoLoad=computed(()=>canLoadMore.value&&state.value.auto&&!atStop.value);
const visibleClaims=computed(()=>continuous.value?filtered.value.slice(0,visibleCount.value):filtered.value.slice((currentPage.value-1)*state.value.size,currentPage.value*state.value.size));
const firstResult=computed(()=>filtered.value.length?(continuous.value?1:(currentPage.value-1)*state.value.size+1):0);
const lastResult=computed(()=>continuous.value?visibleCount.value:Math.min(currentPage.value*state.value.size,filtered.value.length));

function loadMore(automatic=false){
  if(!canLoadMore.value||restoring)return;
  if(automatic&&(!canAutoLoad.value||!userScrolled||window.scrollY<=lastAutoY))return;
  const before=visibleCount.value;
  state.value={...state.value,loaded:Math.min(state.value.loaded+batch,Math.ceil(filtered.value.length/batch)*batch)};
  lastAutoY=window.scrollY;
  userScrolled=false;
  writeUrl('replace');
  if(!automatic){
    nextTick(()=>{
      // Move only deliberate Load More activation to the newly appended results.
      const link=document.querySelector<HTMLAnchorElement>('.claim-table tbody tr:nth-child('+(before+1)+') .claim-title a');
      link?.focus({preventScroll:true});
      link?.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  }
}
function connectObserver(){
  observer?.disconnect();
  if(!sentinel.value||!canAutoLoad.value||!('IntersectionObserver' in window))return;
  observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting))loadMore(true);
  },{rootMargin:'0px 0px 240px 0px'});
  observer.observe(sentinel.value);
}
function onScroll(){
  if(restoring)return;
  const current=window.scrollY;
  if(current>lastScrollY)userScrolled=true;
  lastScrollY=current;
  if(scrollFrame)return;
  scrollFrame=requestAnimationFrame(()=>{
    scrollFrame=0;
    // The observer may have fired before the user's first downward movement.
    // Recheck the sentinel on scroll so that intersection alone never starts a cascade.
    if(sentinel.value&&canAutoLoad.value&&userScrolled&&sentinel.value.getBoundingClientRect().top<=innerHeight+240&&sentinel.value.getBoundingClientRect().bottom>=0)loadMore(true);
    savePosition();
  });
}
function positionKey(){return location.pathname+location.search+location.hash;}
function savePosition(){
  if(!ready.value||restoring)return;
  const row=[...document.querySelectorAll<HTMLElement>('.claim-table tbody tr')].find(el=>el.getBoundingClientRect().bottom>0&&el.getBoundingClientRect().top<innerHeight);
  try{
    history.replaceState({...history.state,pusExplorer:{url:positionKey(),y:window.scrollY,id:row?.dataset.claimId??null,offset:row?.getBoundingClientRect().top??0}},'',location.href);
  }catch{}
}
async function restorePosition(){
  const generation=++restoreGeneration;
  const saved=history.state?.pusExplorer;
  restoring=true;
  restoringPosition.value=true;
  await nextTick();
  // Wait for hydration and font layout before measuring an anchor row.
  await document.fonts.ready;
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  if(generation!==restoreGeneration)return;
  if(saved?.url===positionKey()&&Number.isFinite(saved.y)){
    const row=saved.id?[...document.querySelectorAll<HTMLElement>('.claim-table tbody tr')].find(el=>el.dataset.claimId===saved.id):null;
    const target=row&&Number.isFinite(saved.offset)?window.scrollY+row.getBoundingClientRect().top-saved.offset:saved.y;
    window.scrollTo({top:Math.max(0,target),behavior:'instant'});
  }
  lastScrollY=window.scrollY;
  lastAutoY=window.scrollY;
  userScrolled=false;
  restoring=false;
  restoringPosition.value=false;
  connectObserver();
}
watch([sentinel,canAutoLoad],()=>{if(ready.value&&!restoring)connectObserver();},{flush:'post'});

function writeUrl(mode:'push'|'replace'){
  if(!ready.value)return;
  const url=new URL(location.href),initial=defaults();
  for(const key of Object.keys(initial) as (keyof ExplorerState)[]){
    const value=state.value[key];
    if(key==='page'&&continuous.value||key==='size'&&continuous.value||key==='loaded'&&!continuous.value||key==='auto'&&!continuous.value||value===initial[key])url.searchParams.delete(key);
    else url.searchParams.set(key,key==='auto'?'0':String(value));
  }
  if(url.href!==location.href){
    if(mode==='push'){
      const old=history.state;
      // Preserve the prior entry's own scroll state; new filter entries start fresh.
      history.pushState({...old,pusExplorer:null},'',url);
    }else{
      const previous=history.state?.pusExplorer;
      history.replaceState({...history.state,pusExplorer:previous?{...previous,url:url.pathname+url.search+url.hash}:null},'',url);
    }
  }
}
function apply(patch:Partial<ExplorerState>,mode:'push'|'replace'='push'){
  cancelPendingRestore();
  const next={...state.value,...patch};
  if(!('page' in patch))next.page=1;
  if(!('loaded' in patch))next.loaded=batch;
  userScrolled=false;
  lastAutoY=window.scrollY;
  if(next.issue!=='all'&&next.category!=='all'&&getIssue(next.issue).category!==next.category)next.issue='all';
  state.value=next;
  if(!searchUnavailable.value&&state.value.page!==currentPage.value)state.value={...state.value,page:currentPage.value};
  writeUrl(mode);
}
function binding<K extends keyof ExplorerState>(key:K){
  return computed({get:()=>state.value[key],set:(value:ExplorerState[K])=>{
    searchEditing=false;
    apply({[key]:value} as Partial<ExplorerState>);
  }});
}
const scope=binding('scope'),group=binding('group'),status=binding('status'),sort=binding('sort'),category=binding('category'),issue=binding('issue'),size=binding('size'),book=binding('book'),textual=binding('textual'),fulfilment=binding('fulfilment'),evidence=binding('evidence');
const query=computed({get:()=>state.value.q,set:(value:string)=>{
  apply({q:value},searchEditing?'replace':'push');
  searchEditing=true;
}});
function endSearchEdit(){searchEditing=false;}
async function restore(){
  const generation=++stateRestoreGeneration;
  searchEditing=false;
  const p=new URLSearchParams(location.search),next=defaults();
  const g=p.get('group'),s=p.get('status'),o=p.get('sort'),cat=p.get('category'),i=p.get('issue'),page=p.get('page'),pageSize=p.get('size');
  // Explicit mode wins. Preserve old page/size links as conventional pagination.
  next.mode=p.get('mode')==='pages'||(p.get('mode')!=='continuous'&&(p.has('page')||p.has('size')))?'pages':'continuous';
  const loaded=p.get('loaded');
  if(loaded&&/^[1-9]\d*$/.test(loaded)&&Number.isSafeInteger(Number(loaded)))next.loaded=Math.max(batch,Math.ceil(Number(loaded)/batch)*batch);
  next.auto=p.get('auto')!=='0';
  next.q=p.get('q')??'';
  next.scope=p.get('scope')==='research'?'research':'inventory';
  if(g&&manifest.collections.some(c=>c.key===g))next.group=g;
  if(s&&['not_reviewed','draft','reviewed'].includes(s))next.status=s;
  if(o&&['title','status'].includes(o))next.sort=o;
  if(cat&&Object.hasOwn(categories,cat))next.category=cat;
  if(i&&Object.hasOwn(issues,i)){
    next.issue=i;
    if(next.category!=='all'&&getIssue(i).category!==next.category)next.category=getIssue(i).category;
  }
  const b=p.get('book');
  if(b&&bookOptions.value.includes(b))next.book=b;
  for(const d of assessmentDimensions){const value=p.get(d.key);if(value&&assessmentOptions.value[d.key].includes(value))next[d.key]=value;}
  if(page&&/^[1-9]\d*$/.test(page)&&Number.isSafeInteger(Number(page)))next.page=Number(page);
  if(pageSize==='50')next.size=50;
  state.value=next;
  if(needsResearch.value&&researchStatus.value!=='ready'){
    restoring=true;
    restoringPosition.value=true;
    await ensureResearchIndex();
    if(generation!==stateRestoreGeneration)return;
  }
  if(!searchUnavailable.value)state.value={...state.value,page:currentPage.value,loaded:Math.min(state.value.loaded,Math.max(batch,Math.ceil(filtered.value.length/batch)*batch))};
  searchEditing=false;
  userScrolled=false;
  writeUrl('replace');
  void restorePosition();
}
async function loadInventory(){
  inventoryController?.abort();
  const controller=new AbortController();
  inventoryController=controller;
  inventoryStatus.value='loading';
  try{
    const response=await fetch(props.base+versionedJsonPath('claims/inventory.json',props.inventoryVersion),{signal:controller.signal});
    if(!response.ok)throw Error('Claim inventory unavailable');
    const data:ClaimCatalog=await response.json();
    if(data.version!==1||!Array.isArray(data.records)||data.records.length!==props.total)throw Error('Inventory mismatch');
    const ids=new Set<string>();
    for(const c of data.records){
      if(!c||typeof c.id!=='string'||! /^[A-Z]{2}-\d+$/.test(c.id)||ids.has(c.id)||typeof c.title!=='string'||!manifest.collections.some(g=>g.key===c.source_group)||!['not_reviewed','draft','reviewed'].includes(c.research_status)||!Array.isArray(c.issues)||c.issues.some(i=>typeof i!=='string'||!Object.hasOwn(issues,i))||!c.assessment||!assessmentDimensions.every(d=>typeof c.assessment[d.key]==='string')||![c.scripture_as_cited,c.fulfilment_scripture_as_cited].every(list=>Array.isArray(list)&&list.every(s=>s&&typeof s.reference==='string')))throw Error('Invalid inventory record');
      ids.add(c.id);
    }
    if(props.previewIds.some((id,i)=>id!==data.records[i]?.id))throw Error('Inventory preview mismatch');
    if(controller.signal.aborted)return;
    claims.value=data.records;
    inventoryStatus.value='ready';
    restoringPosition.value=true;
    ready.value=true;
    const restoration=restore();
    await nextTick();
    // The static preview is not part of this Vue island; remove it only once
    // the replacement has rendered, so table queries never see duplicate rows.
    document.querySelector('.claim-explorer-shell > .claim-preview')?.remove();
    await restoration;
  }catch{
    if(!controller.signal.aborted){inventoryStatus.value='error';ready.value=false;}
  }
}
function restoreFromHistory(){if(ready.value)void restore();}
onMounted(()=>{
  originalScrollRestoration.value=history.scrollRestoration;
  history.scrollRestoration='manual';
  wideFilters=matchMedia('(min-width: 64em)');
  syncFilterLayout();
  wideFilters.addEventListener('change',syncFilterLayout);
  void loadInventory();
  window.addEventListener('popstate',restoreFromHistory);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('pagehide',savePosition);
});
onBeforeUnmount(()=>{
  inventoryController?.abort();
  window.removeEventListener('popstate',restoreFromHistory);
  window.removeEventListener('scroll',onScroll);
  window.removeEventListener('pagehide',savePosition);
  observer?.disconnect();
  wideFilters?.removeEventListener('change',syncFilterLayout);
  if(scrollFrame)cancelAnimationFrame(scrollFrame);
  history.scrollRestoration=originalScrollRestoration.value;
});
function clear(){
  cancelPendingRestore();
  searchEditing=false;
  state.value={...defaults(),mode:state.value.mode,auto:state.value.auto,scope:state.value.scope};
  userScrolled=false;
  lastAutoY=window.scrollY;
  writeUrl('push');
}
async function goToPage(page:number){
  if(page<1||page>pageCount.value||page===currentPage.value)return;
  searchEditing=false;
  apply({page});
  await nextTick();
  resultSummary.value?.focus({preventScroll:true});
  resultSummary.value?.scrollIntoView({block:'start',behavior:'instant'});
}
</script>
<template>
  <section class="explorer" aria-label="Claim search and results" :data-ready="ready&&!restoringPosition" :data-inventory-state="inventoryStatus">
    <div class="explorer-controls" :inert="!ready" :aria-disabled="!ready">
      <label for="claim-search" class="field-label">Search the inventory</label>
      <div class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="claim-search" v-model="query" @blur="endSearchEdit" @keydown.enter="endSearchEdit" type="search" :placeholder="scope==='research'?'Search claims and research text…':'Search title, scripture, ID or issue…'" /></div>
      <label class="research-search-scope"><input id="claim-research-scope" type="checkbox" :checked="scope==='research'" @change="scope=($event.target as HTMLInputElement).checked?'research':'inventory'" /> Include research text</label>
      <p v-if="scope==='research'" class="facet-note">Search includes published claim summaries, analysis, findings, counterarguments and criterion reasons. Scripture-reference searches still match the claimant’s cited passages.</p>
      <details ref="filterDetails" id="claim-filter-panel" class="claim-filter-panel">
        <summary ref="filterSummary" id="claim-filter-summary"><span>Filters &amp; sorting<span v-if="activeFacets.length"> ({{ activeFacets.length }})</span></span></summary>
        <div class="filter-panel-body">
          <div class="filter-grid">
            <label for="claim-group">Collection<select id="claim-group" v-model="group"><option v-for="o in ready ? facetOptions.group : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-status">Research status<select id="claim-status" v-model="status"><option v-for="o in ready ? facetOptions.status : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-book">Cited biblical book<select id="claim-book" v-model="book"><option v-for="o in ready ? facetOptions.book : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-issue-category">Issue category<select id="claim-issue-category" v-model="category"><option v-for="o in ready ? facetOptions.category : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-issue">Specific issue<select id="claim-issue" v-model="issue"><option v-for="o in ready ? facetOptions.issue : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-sort">Sort by<select id="claim-sort" v-model="sort"><option value="source">Source order</option><option value="title">Title A–Z</option><option value="status">Research status</option></select></label>
            <label for="claim-browsing-mode">Browse<select id="claim-browsing-mode" v-model="browsingMode"><option value="continuous">Continuous</option><option value="pages">Pages</option></select></label>
            <label v-if="!continuous" for="claim-page-size">Per page<select id="claim-page-size" v-model.number="size"><option :value="25">25</option><option :value="50">50</option></select></label>
            <label v-if="continuous" class="auto-loading-control"><input id="claim-auto-loading" v-model="autoLoading" type="checkbox" /> Automatic loading</label>
          </div>
          <fieldset class="assessment-filters">
            <legend>Evidence assessment</legend>
            <p class="facet-note">Three separate dimensions, not a combined score. Not assessed means research is pending for that dimension.</p>
            <div class="filter-grid">
            <label for="claim-textual">Textual support<select id="claim-textual" v-model="textual"><option v-for="o in ready ? facetOptions.textual : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-fulfilment">Fulfilment<select id="claim-fulfilment" v-model="fulfilment"><option v-for="o in ready ? facetOptions.fulfilment : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            <label for="claim-evidence">Evidential value<select id="claim-evidence" v-model="evidence"><option v-for="o in ready ? facetOptions.evidence : []" :key="o.value" :value="o.value" :data-count="!ready||searchUnavailable?undefined:o.count">{{ o.name }} ({{ !ready||searchUnavailable ? '—' : o.count }})</option></select></label>
            </div>
          </fieldset>
          <p class="facet-note">Counts reflect the current search and other filters. Zero-count choices remain available. Cited books include both the claimant’s original and proposed fulfilment passages.</p>
          <div class="filter-panel-actions">
            <a class="text-button" :href="base+'methodology/issues/'">Issue glossary →</a>
            <button type="button" class="button button--secondary" @click="closeFilters">Done</button>
          </div>
        </div>
      </details>
      <div v-if="activeFacets.length||query" class="active-filter-bar">
        <ul v-if="activeFacets.length" class="active-filter-list" aria-label="Active filters">
          <li v-for="facet in activeFacets" :key="facet.key">
            <button type="button" class="active-filter" :data-filter="facet.key" :aria-label="'Remove '+facet.name+': '+facet.value" @click="removeFacet(facet.key)"><span>{{ facet.value }}</span><span aria-hidden="true">×</span></button>
          </li>
        </ul>
        <button class="text-button clear-active-filters" type="button" @click="clear(); filterSummary?.focus({preventScroll:true})">Clear filters</button>
      </div>
    </div>
    <div class="explorer-result-bar">
      <p ref="resultSummary" id="claim-results" class="result-count" tabindex="-1" aria-live="polite" :data-matching-count="!ready||searchUnavailable?undefined:filtered.length" :data-research-index="researchStatus" :data-page="currentPage" :data-page-size="size" :data-browsing-mode="state.mode" :data-visible-count="ready?visibleClaims.length:previewIds.length">
        <template v-if="!ready">{{ inventoryStatus==='error'?'Inventory search unavailable — showing the first '+previewIds.length+' claims':'Showing the first '+previewIds.length+' claims · loading search…' }}</template>
        <template v-else-if="searchUnavailable">{{ researchStatus==='error'?'Research search unavailable':'Loading research search…' }}</template>
        <template v-else-if="filtered.length">Showing {{ firstResult }}–{{ lastResult }} of {{ filtered.length }} matching claims</template>
        <template v-else>No matching claims</template>
        <span class="inventory-count"> · {{ total }} total</span>
      </p>
    </div>
    <div v-if="inventoryStatus==='error'" class="empty-state" role="alert">
      <h2>Claim inventory could not load</h2><p>The preview below is still available. Retry, or use the complete static inventory.</p>
      <button class="button button--secondary" type="button" @click="loadInventory">Retry inventory</button>
      <a class="button button--secondary" :href="base+'claims/directory/'">Complete static inventory</a>
    </div>
    <div v-if="searchUnavailable" class="empty-state" :aria-busy="researchStatus!=='error'">
      <template v-if="researchStatus==='error'">
        <h2>Research search could not load</h2><p>No research-text results can be reported. Retry, or switch off Include research text to search the inventory.</p>
        <button class="button button--secondary" type="button" @click="restore()">Retry research search</button>
      </template>
      <p v-else>Loading the research index. Your search and filters will be applied when it is available.</p>
    </div>
    <div v-else-if="ready&&filtered.length" class="table-wrap">
      <table class="claim-table">
        <thead><tr><th scope="col">ID</th><th scope="col">Claim</th><th scope="col">Scripture</th><th scope="col">Category</th><th scope="col">Research status</th></tr></thead>
        <tbody>
          <tr v-for="claim in visibleClaims" :key="claim.id" :data-claim-id="claim.id">
            <td class="claim-id">{{ claim.id }}</td>
            <td class="claim-title"><a :href="base+'claims/'+claim.id+'/'">{{ claim.title }} <span aria-hidden="true" class="row-arrow">→</span></a><div v-if="matchedSections(claim.id).length" class="research-match"><span>Research matches:</span><ul><li v-for="section in matchedSections(claim.id)" :key="section.fragment+'|'+section.label"><a :href="base+'claims/'+claim.id+'/#'+section.fragment">{{ section.label }}</a></li></ul></div><div v-if="claim.issues.length" class="claim-issue-indicators"><a v-for="id in claimCategories(claim)" :key="id" class="claim-category-icon" :style="categoryStyle(id)" :href="base+'claims/'+claim.id+'/#identified-issues'" :aria-label="categories[id].label+' — view identified issues'" :title="categories[id].label"><svg class="issue-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use :href="base+'assets/issue-icons.svg#'+categories[id].icon"/></svg></a><span class="claim-issue-count">{{ claim.issues.length }} issues</span></div></td>
            <td class="claim-scripture">{{ claim.scripture_as_cited.map(s=>s.reference).join('; ') }}<small v-if="claim.fulfilment_scripture_as_cited.length" class="fineprint" style="display:block;margin-top:.35rem">Claimed fulfilment: {{ claim.fulfilment_scripture_as_cited.map(s=>s.reference).join('; ') }}</small></td>
            <td class="claim-group">{{ groupLabel(claim.source_group) }}</td>
            <td class="claim-status"><span class="status-tag" :data-status="claim.research_status">{{ label(claim.research_status) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else-if="ready" class="empty-state"><h2>No matching claims</h2><p>Try a different search term or clear your filters.</p><button class="button button--secondary" type="button" @click="clear(); filterSummary?.focus({preventScroll:true})">Clear filters</button></div>
    <div v-if="ready&&continuous&&filtered.length" class="continuous-results-end" :data-auto-stop="atStop">
      <div v-if="canLoadMore" ref="sentinel" class="claim-load-sentinel" aria-hidden="true"></div>
      <p v-if="!canLoadMore">All {{ filtered.length }} matching claims displayed.</p>
      <template v-else>
        <p v-if="atStop">Automatic loading pauses every {{ stoppingInterval }} results. Continue when you're ready.</p>
        <p v-else-if="autoLoading">More claims load as you scroll.</p>
        <button class="button button--secondary" type="button" @click="loadMore()">Load {{ Math.min(batch,filtered.length-visibleCount) }} more claims</button>
      </template>
    </div>
    <nav v-if="ready&&!continuous&&pageCount>1" class="claim-pagination" aria-label="Claim result pages">
      <button class="button button--secondary" type="button" :disabled="currentPage===1" @click="goToPage(currentPage-1)">Previous</button>
      <span>Page {{ currentPage }} of {{ pageCount }}</span>
      <button class="button button--secondary" type="button" :disabled="currentPage===pageCount" @click="goToPage(currentPage+1)">Next</button>
    </nav>
  </section>
</template>

<style scoped>
.research-search-scope { display:flex; align-items:center; gap:var(--space-2); min-height:var(--control-min-height); font-size:var(--font-size-meta); color:var(--text); }
.research-search-scope input { width:1.2rem; height:1.2rem; flex-shrink:0; accent-color:var(--link); }
.research-match { font-size:var(--font-size-meta); color:var(--muted); margin-top:var(--space-2); }
.research-match ul { display:flex; flex-wrap:wrap; gap:var(--space-1) var(--space-3); list-style:none; margin:var(--space-1) 0; padding:0; }
.research-match li { margin:0; }
.research-match a { font-size:inherit; font-weight:400; text-decoration:underline; }
.explorer-controls { padding:var(--space-3); }
.search-field { margin-bottom:var(--space-2); }
.search-field input { min-height:var(--control-min-height); }
.claim-filter-panel { border-top:var(--border-default); }
.claim-filter-panel summary { cursor:pointer; padding:var(--space-2) var(--space-1); min-height:var(--control-min-height); color:var(--text); font-weight:650; font-size:var(--font-size-meta); }
.filter-panel-body { padding-block:var(--space-2); }
.filter-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr)); gap:var(--space-3); align-items:end; }
.filter-grid label { display:block; min-width:0; color:var(--muted); font-size:var(--font-size-meta); font-weight:600; }
.filter-grid select { display:block; width:100%; min-width:0; max-width:100%; margin-top:var(--space-1); min-height:var(--control-min-height); padding:var(--space-2); border:var(--border-default); border-radius:var(--radius-control); color:var(--text); background:var(--bg); font-size:var(--font-size-small); }
.filter-grid .auto-loading-control { display:flex; align-items:center; gap:var(--space-2); min-height:var(--control-min-height); }
.auto-loading-control input { width:1.2rem; height:1.2rem; flex-shrink:0; accent-color:var(--link); }
.assessment-filters { border:0; border-top:var(--border-default); margin:var(--space-4) 0 0; padding:var(--space-2) 0 0; min-width:0; }
.assessment-filters legend { padding-right:var(--space-2); color:var(--text); font-size:var(--font-size-meta); font-weight:650; }
.facet-note { color:var(--muted); font-size:var(--font-size-meta); margin:var(--space-2) 0 var(--space-3); line-height:1.5; }
.filter-panel-actions { display:flex; align-items:center; justify-content:space-between; gap:var(--space-2); margin-top:var(--space-3); }
.active-filter-bar { display:flex; align-items:center; flex-wrap:wrap; gap:var(--space-1) var(--space-2); border-top:var(--border-default); padding-top:var(--space-2); }
.active-filter-list { display:flex; flex-wrap:wrap; gap:var(--space-1) var(--space-2); list-style:none; margin:0; padding:0; min-width:0; }
.active-filter-list li { margin:0; max-width:100%; min-width:0; }
.active-filter { display:inline-flex; align-items:center; gap:var(--space-2); min-height:var(--control-min-height); max-width:100%; padding:var(--space-1) var(--space-2); border:var(--border-default); border-radius:var(--radius-control); background:var(--soft); color:var(--text); font-size:var(--font-size-meta); text-align:left; overflow-wrap:anywhere; }
.active-filter:hover { text-decoration:underline; }
.active-filter span:last-child { font-size:1.15rem; flex-shrink:0; }
.clear-active-filters { min-height:var(--control-min-height); }
.continuous-results-end { text-align:center; padding:var(--space-6) var(--space-2); color:var(--muted); font-size:var(--font-size-meta); }
.claim-load-sentinel { height:1px; }
.explorer-result-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:var(--space-2) var(--space-4); margin-block:var(--space-3) var(--space-2); }
.explorer-result-bar .result-count { margin:0; flex:1 1 13rem; }
.inventory-count { white-space:nowrap; }
.claim-pagination { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:var(--space-3); padding-block:var(--space-6); font-size:var(--font-size-meta); }
.claim-pagination button:disabled { opacity:.65; cursor:default; }
@media(max-width:40em) { .filter-grid { grid-template-columns:minmax(0,1fr); } .explorer-controls { padding:var(--space-2); } }
@media(max-width:24em) { .claim-pagination { gap:var(--space-2); } .claim-pagination .button { padding-inline:var(--space-2); } }
</style>
