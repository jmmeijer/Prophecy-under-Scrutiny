<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,shallowRef,nextTick} from 'vue';
import type {ComparisonRecord} from '../lib/claim-comparison';
import {label,groupLabel} from '../lib/presentation';
import {getIssue} from '../lib/issues';
import {normalizeSearch} from '../lib/scripture-search';
import {versionedJsonPath} from '../lib/versioned-json-path';
const props=defineProps<{choices:{id:string;title:string;version:string}[];criteria:{id:string;title:string;stage:string}[];base:string}>();
const left=ref(''),right=ref(''),leftFilter=ref(''),rightFilter=ref('');
const ready=ref(false),loading=ref(false),error=ref(''),notice=ref('');
const pair=shallowRef<ComparisonRecord[]>([]);
const resultHeading=ref<HTMLElement|null>(null);
let generation=0,controller:AbortController|undefined;
const known=new Set(props.choices.map(c=>c.id));
const valid=computed(()=>known.has(left.value)&&known.has(right.value)&&left.value!==right.value);
const options=(filter:string,selected:string)=>props.choices.filter(c=>c.id===selected||normalizeSearch(c.id+' '+c.title).includes(normalizeSearch(filter)));
const leftOptions=computed(()=>options(leftFilter.value,left.value));
const rightOptions=computed(()=>options(rightFilter.value,right.value));
const dimensions=[{key:'textual',title:'Textual support'},{key:'fulfilment',title:'Fulfilment'},{key:'evidence',title:'Evidential value'}] as const;
const roles=[{key:'prediction',title:'Claimant citations'},{key:'fulfilment',title:'Proposed fulfilment'},{key:'context',title:'Research context'}] as const;
const claimUrl=(id:string,fragment='')=>props.base+'claims/'+id+'/'+(fragment?'#'+fragment:'');
const sourceUrl=(id:string)=>props.base+'sources/#source-'+id;
const issueUrl=(id:string)=>props.base+'methodology/issues/#issue-'+id;
const reviewFor=(c:ComparisonRecord,id:string)=>c.review?.criteria[id];
function cancel(){generation++;controller?.abort();controller=undefined;loading.value=false;}
function write(){
 const url=new URL(location.href);
 for(const [key,value] of [['left',left.value],['right',right.value]]){if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);}
 if(url.href!==location.href)history.pushState(history.state,'',url);
}
async function load(focus=false){
 cancel();pair.value=[];error.value='';notice.value='';
 if(!left.value||!right.value)return;
 if(!valid.value){notice.value='Select two different claim records.';return;}
 const current=++generation;controller=new AbortController();const signal=controller.signal;loading.value=true;
 try{
   const records=await Promise.all([left.value,right.value].map(async id=>{
     const response=await fetch(props.base+versionedJsonPath('claims/compare/data/'+encodeURIComponent(id)+'.json',props.choices.find(c=>c.id===id)!.version),{signal});
     if(!response.ok)throw Error('Claim data unavailable');
     const record=await response.json() as ComparisonRecord;
     if(record.id!==id||!record.assessment||!Array.isArray(record.findings))throw Error('Invalid comparison record');
     return record;
   }));
   if(current!==generation)return;
   pair.value=records;
   if(focus){await nextTick();resultHeading.value?.focus({preventScroll:true});resultHeading.value?.scrollIntoView({block:'start',behavior:'instant'});}
 }catch(e){if(current===generation&&!signal.aborted)error.value='Comparison data could not be loaded. Retry, reload for the current deployment, or open the individual claim records.';}
 finally{if(current===generation)loading.value=false;}
}
function restore(){
 const params=new URLSearchParams(location.search);
 const l=params.get('left')??'',r=params.get('right')??'';
 left.value=known.has(l)?l:'';right.value=known.has(r)?r:'';
 leftFilter.value='';rightFilter.value='';
 void load();
 if((l&&!known.has(l))||(r&&!known.has(r)))notice.value='An unknown claim ID was supplied. Select a record from the inventory.';
}
function selectChanged(){cancel();pair.value=[];error.value='';notice.value='';}
function submit(){write();void load(true);}
function swap(){[left.value,right.value]=[right.value,left.value];[leftFilter.value,rightFilter.value]=[rightFilter.value,leftFilter.value];write();void load();}
function clear(){left.value='';right.value='';leftFilter.value='';rightFilter.value='';write();void load();}
onMounted(()=>{restore();ready.value=true;window.addEventListener('popstate',restore);});
onBeforeUnmount(()=>{cancel();window.removeEventListener('popstate',restore);});
</script>
<template>
 <div class="comparison-app" :data-ready="ready">
  <p class="research-note">Compare recorded research, not a combined score or a ranking of predictions. Shared scripture or issue tags do not establish causal dependence or independent evidence. These records match the deployment that served this page; reload the page to check for updated research.</p>
  <form class="comparison-controls" @submit.prevent="submit">
   <fieldset><legend>Select two claims</legend>
    <div class="comparison-pair">
     <div><label for="compare-left-filter">Find first claim</label><input id="compare-left-filter" v-model="leftFilter" type="search" placeholder="Claim ID or title"/>
      <label for="compare-left">First claim</label><select id="compare-left" v-model="left" @change="selectChanged"><option value="">Select a claim</option><option v-for="c in leftOptions" :key="c.id" :value="c.id">{{c.id}} — {{c.title}}</option></select>
     </div>
     <div><label for="compare-right-filter">Find second claim</label><input id="compare-right-filter" v-model="rightFilter" type="search" placeholder="Claim ID or title"/>
      <label for="compare-right">Second claim</label><select id="compare-right" v-model="right" @change="selectChanged"><option value="">Select a claim</option><option v-for="c in rightOptions" :key="c.id" :value="c.id">{{c.id}} — {{c.title}}</option></select>
     </div>
    </div>
   </fieldset>
   <div class="comparison-actions"><button class="button button--primary" :disabled="!valid||loading" type="submit">Compare claims</button><button type="button" class="button button--secondary" :disabled="!valid||loading" @click="swap">Swap claims</button><button type="button" class="text-button" @click="clear">Clear selection</button></div>
   <p v-if="left&&right&&left===right" class="fineprint">Choose two different claims.</p>
  </form>
  <p v-if="loading" role="status">Loading comparison…</p>
  <p v-if="notice" role="status">{{notice}}</p>
  <div v-if="error" role="alert"><p>{{error}}</p><button class="button button--secondary" @click="load()">Retry comparison</button><p><a v-if="left" :href="claimUrl(left)">{{left}}</a> · <a v-if="right" :href="claimUrl(right)">{{right}}</a></p></div>
  <p v-if="!loading&&!error&&!pair.length" class="fineprint">Select a first and second claim to begin. Share the resulting URL to return to the same selection.</p>
  <div v-if="pair.length===2" class="comparison-results" data-comparison-results>
   <h2 tabindex="-1" ref="resultHeading" id="comparison-results-heading">Comparison: {{pair[0].id}} and {{pair[1].id}}</h2>
   <div class="comparison-pair comparison-identities">
    <article v-for="c in pair" :key="c.id" :data-compared-claim="c.id">
     <p class="eyebrow">{{c.id}} · {{groupLabel(c.group)}}</p><h3><a :href="claimUrl(c.id)">{{c.title}}</a></h3>
     <p><span class="status-tag" :data-status="c.status">{{label(c.status)}}</span><span v-if="c.date" class="fineprint"> · Research recorded {{c.date}}</span></p>
     <p class="fineprint">{{c.review?'Evaluation standard v'+c.review.version:'No formal criterion review recorded'}}</p>
    </article>
   </div>
   <section class="comparison-section" id="compare-assessment"><h2>Evidence assessment</h2>
    <div v-for="dim in dimensions" :key="dim.key" class="comparison-topic" :data-dimension="dim.key"><h3>{{dim.title}}</h3>
     <div class="comparison-pair"><div v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><strong class="cell-id">{{c.id}}</strong><p :data-value="c.assessment[dim.key]">{{label(c.assessment[dim.key])}}</p></div></div>
    </div>
   </section>
   <section class="comparison-section" id="compare-scripture"><h2>Scripture references</h2>
    <div v-for="role in roles" :key="role.key" class="comparison-topic" :data-reference-role="role.key"><h3>{{role.title}}</h3><div class="comparison-pair">
     <div v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><strong class="cell-id">{{c.id}}</strong><ul v-if="c[role.key].length"><li v-for="(s,i) in c[role.key]" :key="i"><a :href="s.url" data-reference>{{s.reference}}</a></li></ul><p v-else class="fineprint">No references recorded.</p></div>
    </div></div>
    <div class="comparison-pair"><p v-for="c in pair" :key="c.id" class="fineprint"><strong>{{c.id}}:</strong> {{c.citationNote||'References reproduced as recorded.'}}</p></div>
   </section>
   <section class="comparison-section" id="compare-overview"><h2>Claimant's argument</h2><div class="comparison-pair">
    <article v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><h3>{{c.id}}</h3><p class="comparison-prose">{{c.original||'Original argument not yet reviewed.'}}</p><template v-if="c.poster"><h4>Poster’s additions</h4><p class="comparison-prose">{{c.poster}}</p></template><a :href="claimUrl(c.id,'overview')">Read original claim context →</a></article>
   </div></section>
   <section class="comparison-section" id="compare-findings"><h2>Key findings</h2><div class="comparison-pair">
    <article v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><h3>{{c.id}}</h3><ul v-if="c.findings.length"><li v-for="(f,i) in c.findings" :key="i" data-finding>{{f}}</li></ul><template v-else-if="c.conclusion"><p class="fineprint">Recorded conclusion · concise findings not available</p><p class="comparison-prose" data-fallback-conclusion>{{c.conclusion}}</p></template><p v-else class="fineprint">Research findings not recorded.</p><a :href="claimUrl(c.id,'key-findings')">Read full findings →</a></article>
   </div></section>
   <section class="comparison-section" id="compare-criteria"><h2>Criterion-by-criterion review</h2>
    <p class="fineprint">Recorded statuses and reasons, not a recalculation. Missing reviews and criteria are distinct from not satisfied. Check each review's version before comparing.</p>
    <div v-for="criterion in criteria" :key="criterion.id" class="comparison-topic" :data-compare-criterion="criterion.id">
     <h3><a :href="base+'methodology/#criterion-'+criterion.id">{{criterion.id}} · {{criterion.title}}</a></h3>
     <div class="comparison-pair"><div v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id">
      <strong class="cell-id">{{c.id}}</strong><p class="criterion-status" :data-status="reviewFor(c,criterion.id)?.status||'missing'">{{reviewFor(c,criterion.id)?label(reviewFor(c,criterion.id)!.status):'No criterion review recorded'}}</p>
      <details v-if="reviewFor(c,criterion.id)"><summary>Recorded reason and sources</summary><p class="comparison-prose">{{reviewFor(c,criterion.id)!.reason}}</p><ul v-if="reviewFor(c,criterion.id)!.source_ids.length"><li v-for="id in reviewFor(c,criterion.id)!.source_ids" :key="id"><a :href="sourceUrl(id)">{{id}}</a></li></ul><a :href="claimUrl(c.id,'criterion-'+criterion.id)">Read criterion in context →</a></details>
     </div></div>
    </div>
   </section>
   <section class="comparison-section" id="compare-issues"><h2>Recorded methodological issues</h2><div class="comparison-pair">
    <div v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><h3>{{c.id}}</h3><ul v-if="c.issues.length"><li v-for="id in c.issues" :key="id"><a :href="issueUrl(id)" :data-issue-id="id">{{getIssue(id).label}}</a></li></ul><p v-else class="fineprint">No issue tags recorded; this is not proof that no issues exist.</p></div>
   </div></section>
   <section class="comparison-section" id="compare-counterarguments"><h2>Counterarguments</h2><div class="comparison-pair">
    <article v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><h3>{{c.id}}</h3><p v-if="c.counterargument" class="comparison-prose">{{c.counterargument}}</p><p v-else class="fineprint">No counterargument recorded.</p><a v-if="c.counterargument" :href="claimUrl(c.id,'counterarguments')">Read in context →</a></article>
   </div></section>
   <section class="comparison-section" id="compare-sources"><h2>Research sources</h2><div class="comparison-pair">
    <div v-for="c in pair" :key="c.id" class="comparison-cell" :data-claim="c.id"><h3>{{c.id}}</h3><ul v-if="c.sources.length"><li v-for="id in c.sources" :key="id"><a :href="sourceUrl(id)" :data-source-id="id">{{id}}</a></li></ul><p v-else class="fineprint">No research sources recorded.</p><a v-if="c.sources.length" :href="claimUrl(c.id,'sources')">Full bibliography and research context →</a></div>
   </div></section>
  </div>
 </div>
</template>
<style scoped>
.comparison-app{max-width:var(--max);min-width:0}
.comparison-controls{background:var(--surface);border:var(--border-default);padding:var(--space-3);margin-block:var(--space-4)}
.comparison-controls fieldset{margin:0;padding:0;border:0;min-width:0}
.comparison-controls legend{font-weight:650;margin-bottom:var(--space-2)}
.comparison-controls label{display:block;color:var(--muted);font-size:var(--font-size-meta);font-weight:600;margin-block:var(--space-2) var(--space-1)}
.comparison-controls input,.comparison-controls select{display:block;width:100%;min-width:0;max-width:100%;min-height:var(--control-min-height);background:var(--bg);color:var(--text);border:var(--border-default);border-radius:var(--radius-control);padding:var(--space-2)}
.comparison-pair{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-2)}
.comparison-pair>*{min-width:0;overflow-wrap:anywhere}
.comparison-actions{display:flex;flex-wrap:wrap;gap:var(--space-2);margin-top:var(--space-3)}
.comparison-actions button:disabled{opacity:.65;cursor:default}
.comparison-results{margin-top:var(--space-6)}
.comparison-identities article,.comparison-cell{border:var(--border-default);background:var(--surface);padding:var(--space-3)}
.comparison-identities h3{margin-block:var(--space-1) var(--space-2)}
.comparison-identities p:last-child,.comparison-cell p:last-child{margin-bottom:0}
.comparison-section{border-top:var(--border-default);padding-block:var(--space-5,var(--space-4));margin-top:var(--space-4)}
.comparison-section h2{margin-bottom:var(--space-3)}
.comparison-topic{margin-block:var(--space-3)}
.comparison-topic h3{font-size:1.15rem;margin-bottom:var(--space-2)}
.cell-id{display:block;color:var(--muted);font-size:var(--font-size-meta);font-variant-numeric:tabular-nums}
.comparison-cell ul{padding-left:var(--space-4);margin-block:var(--space-2);font-size:var(--font-size-small)}
.comparison-cell .comparison-prose{white-space:pre-wrap;font:var(--font-size-article)/var(--line-article) var(--serif)}
.comparison-cell summary{cursor:pointer;color:var(--link);font-size:var(--font-size-small);font-weight:600;min-height:var(--control-min-height);padding-block:var(--space-2)}
.criterion-status{font-weight:650;margin-block:var(--space-1)}
@media(min-width:42em){.comparison-pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3)}}
</style>
