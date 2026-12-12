<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { categories, issues, getIssue, categoryStyle } from '../lib/issues';
import { groupLabel, label } from '../lib/presentation';
import { normalizeSearch, referenceQuery, matchesReference } from '../lib/scripture-search';
import manifest from '../../data/collections.json';

type Claim={id:string;title:string;source_group:string;research_status:string;scripture_as_cited:{reference:string}[];fulfilment_scripture_as_cited:{reference:string}[];issues:string[]};
type ExplorerState={q:string;group:string;status:string;sort:string;category:string;issue:string;page:number;size:number};
const props=defineProps<{claims:Claim[];base:string}>();
const defaults=():ExplorerState=>({q:'',group:'all',status:'all',sort:'source',category:'all',issue:'all',page:1,size:25});
const state=ref(defaults());
const ready=ref(false);
const resultSummary=ref<HTMLElement|null>(null);
let searchEditing=false;

const categoryOptions=Object.entries(categories);
const issueOptions=computed(()=>Object.entries(issues).filter(([,i])=>state.value.category==='all'||i.category===state.value.category).sort(([,a],[,b])=>a.label.localeCompare(b.label)));
function claimCategories(c:Claim){return [...new Set(c.issues.map(id=>getIssue(id).category))];}
const groups=computed(()=>[{key:'all',name:'All claims',count:props.claims.length},...manifest.collections.map(g=>({key:g.key,name:g.short_name,count:props.claims.filter(c=>c.source_group===g.key).length}))]);
const searchIndex=computed(()=>props.claims.map(c=>{
  const references=[...c.scripture_as_cited,...c.fulfilment_scripture_as_cited].map(s=>s.reference);
  return {claim:c,references,haystack:normalizeSearch([c.id,c.title,...references,...c.issues.map(id=>getIssue(id).label)].join(' '))};
}));
const filtered=computed(()=>{
  const s=state.value;
  const q=normalizeSearch(s.q);
  const scripture=referenceQuery(q);
  const result=searchIndex.value.filter(({claim:c,references,haystack})=>
    (s.group==='all'||c.source_group===s.group)&&
    (s.status==='all'||c.research_status===s.status)&&
    (s.category==='all'||claimCategories(c).includes(s.category))&&
    (s.issue==='all'||c.issues.includes(s.issue))&&
    (!q||(scripture?references.some(r=>matchesReference(r,scripture)):haystack.includes(q)))
  ).map(entry=>entry.claim);
  if(s.sort==='title')result.sort((a,b)=>a.title.localeCompare(b.title));
  if(s.sort==='status'){const order:Record<string,number>={reviewed:0,draft:1,not_reviewed:2};result.sort((a,b)=>(order[a.research_status]??3)-(order[b.research_status]??3));}
  return result;
});
const pageCount=computed(()=>Math.max(1,Math.ceil(filtered.value.length/state.value.size)));
const currentPage=computed(()=>Math.min(Math.max(1,state.value.page),pageCount.value));
const visibleClaims=computed(()=>filtered.value.slice((currentPage.value-1)*state.value.size,currentPage.value*state.value.size));
const firstResult=computed(()=>filtered.value.length?(currentPage.value-1)*state.value.size+1:0);
const lastResult=computed(()=>Math.min(currentPage.value*state.value.size,filtered.value.length));

function writeUrl(mode:'push'|'replace'){
  if(!ready.value)return;
  const url=new URL(location.href),initial=defaults();
  for(const key of Object.keys(initial) as (keyof ExplorerState)[]){
    const value=state.value[key];
    if(value===initial[key])url.searchParams.delete(key);
    else url.searchParams.set(key,String(value));
  }
  if(url.href!==location.href){
    if(mode==='push')history.pushState(history.state,'',url);
    else history.replaceState(history.state,'',url);
  }
}
function apply(patch:Partial<ExplorerState>,mode:'push'|'replace'='push'){
  const next={...state.value,...patch};
  if(!('page' in patch))next.page=1;
  if(next.issue!=='all'&&next.category!=='all'&&getIssue(next.issue).category!==next.category)next.issue='all';
  state.value=next;
  if(state.value.page!==currentPage.value)state.value={...state.value,page:currentPage.value};
  writeUrl(mode);
}
function binding<K extends keyof ExplorerState>(key:K){
  return computed({get:()=>state.value[key],set:(value:ExplorerState[K])=>{
    searchEditing=false;
    apply({[key]:value} as Partial<ExplorerState>);
  }});
}
const group=binding('group'),status=binding('status'),sort=binding('sort'),category=binding('category'),issue=binding('issue'),size=binding('size');
const query=computed({get:()=>state.value.q,set:(value:string)=>{
  apply({q:value},searchEditing?'replace':'push');
  searchEditing=true;
}});
function endSearchEdit(){searchEditing=false;}
function restore(){
  const p=new URLSearchParams(location.search),next=defaults();
  const g=p.get('group'),s=p.get('status'),o=p.get('sort'),cat=p.get('category'),i=p.get('issue'),page=p.get('page'),pageSize=p.get('size');
  next.q=p.get('q')??'';
  if(g&&manifest.collections.some(c=>c.key===g))next.group=g;
  if(s&&['not_reviewed','draft','reviewed'].includes(s))next.status=s;
  if(o&&['title','status'].includes(o))next.sort=o;
  if(cat&&Object.hasOwn(categories,cat))next.category=cat;
  if(i&&Object.hasOwn(issues,i)){
    next.issue=i;
    if(next.category!=='all'&&getIssue(i).category!==next.category)next.category=getIssue(i).category;
  }
  if(page&&/^[1-9]\d*$/.test(page)&&Number.isSafeInteger(Number(page)))next.page=Number(page);
  if(pageSize==='50')next.size=50;
  state.value=next;
  state.value={...state.value,page:currentPage.value};
  searchEditing=false;
  writeUrl('replace');
}
onMounted(()=>{
  ready.value=true;
  restore();
  window.addEventListener('popstate',restore);
});
onBeforeUnmount(()=>window.removeEventListener('popstate',restore));
function clear(){
  searchEditing=false;
  state.value=defaults();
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
  <section class="explorer" aria-label="Claim search and results" :data-ready="ready">
    <div class="explorer-controls">
      <label for="claim-search" class="field-label">Search the inventory</label>
      <div class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="claim-search" v-model="query" @blur="endSearchEdit" @keydown.enter="endSearchEdit" type="search" placeholder="Search title, scripture, ID or issue…" /></div>
      <div class="filters">
        <div class="group-tabs" role="group" aria-label="Source group">
          <button v-for="g in groups" :key="g.key" type="button" :aria-pressed="group===g.key" :class="{active:group===g.key}" @click="group=g.key">{{ g.name }} <span>{{ g.count }}</span></button>
        </div>
        <div class="select-fields">
          <label for="claim-status">Status<select id="claim-status" v-model="status"><option value="all">All statuses</option><option value="not_reviewed">Awaiting review</option><option value="draft">Draft analysis</option><option value="reviewed">Reviewed</option></select></label>
          <label for="claim-sort">Sort by<select id="claim-sort" v-model="sort"><option value="source">Source order</option><option value="title">Title A–Z</option><option value="status">Research status</option></select></label>
          <button class="text-button" type="button" @click="clear">Clear filters</button>
        </div>
      </div>
      <div class="issue-filter-row select-fields">
        <label for="claim-issue-category">Issue category<select id="claim-issue-category" v-model="category"><option value="all">All categories</option><option v-for="[id,c] in categoryOptions" :key="id" :value="id">{{ c.label }}</option></select></label>
        <label for="claim-issue">Specific issue<select id="claim-issue" v-model="issue"><option value="all">All issues</option><option v-for="[id,i] in issueOptions" :key="id" :value="id">{{ i.label }}</option></select></label>
        <a class="text-button" :href="base+'methodology/issues/'">Issue glossary →</a>
      </div>
    </div>
    <div class="explorer-result-bar">
      <p ref="resultSummary" id="claim-results" class="result-count" tabindex="-1" aria-live="polite" :data-matching-count="filtered.length" :data-page="currentPage" :data-page-size="size">
        <template v-if="filtered.length">Showing {{ firstResult }}–{{ lastResult }} of {{ filtered.length }} matching claims</template>
        <template v-else>No matching claims</template>
        <span class="inventory-count"> · {{ claims.length }} total</span>
      </p>
      <label class="page-size-label" for="claim-page-size">Per page <select id="claim-page-size" v-model.number="size"><option :value="25">25</option><option :value="50">50</option></select></label>
    </div>
    <div v-if="filtered.length" class="table-wrap">
      <table class="claim-table">
        <thead><tr><th scope="col">ID</th><th scope="col">Claim</th><th scope="col">Scripture</th><th scope="col">Category</th><th scope="col">Research status</th></tr></thead>
        <tbody>
          <tr v-for="claim in visibleClaims" :key="claim.id" :data-claim-id="claim.id">
            <td class="claim-id">{{ claim.id }}</td>
            <td class="claim-title"><a :href="base+'claims/'+claim.id+'/'">{{ claim.title }} <span aria-hidden="true" class="row-arrow">→</span></a><div v-if="claim.issues.length" class="claim-issue-indicators"><a v-for="id in claimCategories(claim)" :key="id" class="claim-category-icon" :style="categoryStyle(id)" :href="base+'claims/'+claim.id+'/#identified-issues'" :aria-label="categories[id].label+' — view identified issues'" :title="categories[id].label"><svg class="issue-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use :href="base+'assets/issue-icons.svg#'+categories[id].icon"/></svg></a><span class="claim-issue-count">{{ claim.issues.length }} issues</span></div></td>
            <td class="claim-scripture">{{ claim.scripture_as_cited.map(s=>s.reference).join('; ') }}<small v-if="claim.fulfilment_scripture_as_cited.length" class="fineprint" style="display:block;margin-top:.35rem">Claimed fulfilment: {{ claim.fulfilment_scripture_as_cited.map(s=>s.reference).join('; ') }}</small></td>
            <td class="claim-group">{{ groupLabel(claim.source_group) }}</td>
            <td class="claim-status"><span class="status-tag" :data-status="claim.research_status">{{ label(claim.research_status) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-state"><h2>No matching claims</h2><p>Try a different search term or clear your filters.</p><button class="button button--secondary" type="button" @click="clear">Clear filters</button></div>
    <nav v-if="pageCount>1" class="claim-pagination" aria-label="Claim result pages">
      <button class="button button--secondary" type="button" :disabled="currentPage===1" @click="goToPage(currentPage-1)">Previous</button>
      <span>Page {{ currentPage }} of {{ pageCount }}</span>
      <button class="button button--secondary" type="button" :disabled="currentPage===pageCount" @click="goToPage(currentPage+1)">Next</button>
    </nav>
  </section>
</template>

<style scoped>
.explorer-result-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:var(--space-2) var(--space-4); margin-block:var(--space-4) var(--space-2); }
.explorer-result-bar .result-count { margin:0; flex:1 1 13rem; }
.inventory-count { white-space:nowrap; }
.page-size-label { display:flex; align-items:center; gap:var(--space-2); font-size:var(--font-size-meta); color:var(--muted); }
.page-size-label select { min-height:var(--control-min-height); padding:var(--space-1) var(--space-2); border:var(--border-default); border-radius:var(--radius-control); background:var(--bg); color:var(--text); }
.claim-pagination { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:var(--space-3); padding-block:var(--space-6); font-size:var(--font-size-meta); }
.claim-pagination button:disabled { opacity:.65; cursor:default; }
@media(max-width:24em) { .claim-pagination { gap:var(--space-2); } .claim-pagination .button { padding-inline:var(--space-2); } }
</style>
