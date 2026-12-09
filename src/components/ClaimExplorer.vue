<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { categories, issues, getIssue, categoryStyle } from '../lib/issues';
import { groupLabel, label } from '../lib/presentation';
import manifest from '../../data/collections.json';
type Claim={id:string;title:string;source_group:string;research_status:string;scripture_as_cited:{reference:string}[];fulfilment_scripture_as_cited:{reference:string}[];issues:string[]};
const props=defineProps<{claims:Claim[];base:string}>();
const query=ref(''),group=ref('all'),status=ref('all'),sort=ref('source'),category=ref('all'),issue=ref('all');
const categoryOptions=Object.entries(categories);
const issueOptions=computed(()=>Object.entries(issues).filter(([,i])=>category.value==='all'||i.category===category.value).sort(([,a],[,b])=>a.label.localeCompare(b.label)));
watch(category,()=>{if(issue.value!=='all'&&category.value!=='all'&&getIssue(issue.value).category!==category.value)issue.value='all';});
function claimCategories(c:Claim){return [...new Set(c.issues.map(id=>getIssue(id).category))];}
const groups=computed(()=>[{key:'all',name:'All claims',count:props.claims.length},...manifest.collections.map(g=>({key:g.key,name:g.short_name,count:props.claims.filter(c=>c.source_group===g.key).length}))]);
const filtered=computed(()=>{
  const q=query.value.trim().toLowerCase();
  const result=props.claims.filter(c=>(group.value==='all'||c.source_group===group.value)&&(status.value==='all'||c.research_status===status.value)&&(category.value==='all'||claimCategories(c).includes(category.value))&&(issue.value==='all'||c.issues.includes(issue.value))&&[c.id,c.title,...c.scripture_as_cited.map(s=>s.reference),...c.fulfilment_scripture_as_cited.map(s=>s.reference),...c.issues.map(id=>getIssue(id).label)].join(' ').toLowerCase().includes(q));
  if(sort.value==='title') result.sort((a,b)=>a.title.localeCompare(b.title));
  if(sort.value==='status') {const order:Record<string,number>={reviewed:0,draft:1,not_reviewed:2};result.sort((a,b)=>(order[a.research_status]??3)-(order[b.research_status]??3));}
  return result;
});
onMounted(()=>{const params=new URLSearchParams(location.search),g=params.get('group'),cat=params.get('category'),i=params.get('issue');if(g&&manifest.collections.some(c=>c.key===g))group.value=g;if(cat&&Object.hasOwn(categories,cat))category.value=cat;if(i&&Object.hasOwn(issues,i)){issue.value=i;if(category.value!=='all'&&getIssue(i).category!==category.value)category.value=getIssue(i).category;}});
function clear(){query.value='';group.value='all';status.value='all';sort.value='source';category.value='all';issue.value='all';}
</script>
<template>
  <section class="explorer" aria-label="Claim search and results">
    <div class="explorer-controls">
      <label for="claim-search" class="field-label">Search the inventory</label>
      <div class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="claim-search" v-model="query" type="search" placeholder="Search title, scripture, ID or issue…" /></div>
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
    <p class="result-count" aria-live="polite">{{ filtered.length }} of {{ claims.length }} claims</p>
    <div v-if="filtered.length" class="table-wrap">
      <table class="claim-table">
        <thead><tr><th scope="col">ID</th><th scope="col">Claim</th><th scope="col">Scripture</th><th scope="col">Category</th><th scope="col">Research status</th></tr></thead>
        <tbody>
          <tr v-for="claim in filtered" :key="claim.id">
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
  </section>
</template>
