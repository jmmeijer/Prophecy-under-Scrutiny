<script setup lang="ts">
import {computed,ref,shallowRef,onMounted,onBeforeUnmount} from 'vue';
import type {Neighborhood,Relationship} from '../lib/evidence-relationships';
import {normalizeSearch} from '../lib/scripture-search';
import {versionedJsonPath} from '../lib/versioned-json-path';
const props=defineProps<{choices:{id:string;title:string;version:string}[];base:string}>();
const known=new Set(props.choices.map(c=>c.id));
const selected=ref(''),filter=ref(''),kind=ref('all'),activeKey=ref('');
const ready=ref(false),loading=ref(false),error=ref(''),notice=ref('');
const record=shallowRef<Neighborhood|null>(null);
let generation=0,controller:AbortController|undefined;
const options=computed(()=>props.choices.filter(c=>c.id===selected.value||normalizeSearch(c.id+' '+c.title).includes(normalizeSearch(filter.value))));
const visible=computed(()=>record.value?.relationships.filter(r=>kind.value==='all'||r.kind===kind.value)??[]);
const active=computed(()=>visible.value.find(r=>r.key===activeKey.value)??visible.value[0]);
const graphLinks=computed(()=>active.value?.claims.slice(0,6)??[]);
const uniqueClaims=computed(()=>new Set(visible.value.flatMap(r=>r.claims.map(c=>c.id))).size);
const categories=[{key:'all',label:'All relationships'},{key:'related',label:'Recorded claim links'},{key:'passage',label:'Exact shared passages'},{key:'source',label:'Shared source IDs'}];
const kindLabel=(r:Relationship)=>categories.find(c=>c.key===r.kind)?.label??r.kind;
const claimUrl=(id:string)=>props.base+'claims/'+id+'/';
const compareUrl=(id:string)=>props.base+'claims/compare/?'+new URLSearchParams({left:record.value!.id,right:id});
function cancel(){generation++;controller?.abort();controller=undefined;loading.value=false;}
function write(){
 const url=new URL(location.href);
 for(const [key,value] of [['claim',selected.value],['kind',kind.value==='all'?'':kind.value],['edge',activeKey.value]]){
   if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
 }
 if(url.href!==location.href)history.pushState(history.state,'',url);
}
async function load(){
 cancel();record.value=null;error.value='';notice.value='';
 if(!known.has(selected.value))return;
 const id=selected.value,g=++generation;controller=new AbortController();const signal=controller.signal;loading.value=true;
 try{
   const response=await fetch(props.base+versionedJsonPath('claims/relationships/data/'+encodeURIComponent(id)+'.json',props.choices.find(c=>c.id===id)!.version),{signal});
   if(!response.ok)throw Error('Unavailable');
   const value=await response.json() as Neighborhood;
   if(value.id!==id||!Array.isArray(value.relationships))throw Error('Invalid data');
   if(g!==generation)return;
   record.value=value;
   if(!visible.value.some(r=>r.key===activeKey.value))activeKey.value=visible.value[0]?.key??'';
 }catch{if(g===generation&&!signal.aborted)error.value='Relationship data could not be loaded. Retry, reload for the current deployment, or open the individual claim.';}
 finally{if(g===generation)loading.value=false;}
}
function restore(){
 const params=new URLSearchParams(location.search),id=params.get('claim')??'';
 selected.value=known.has(id)?id:'';filter.value='';
 kind.value=categories.some(c=>c.key===params.get('kind'))?params.get('kind')!:'all';
 activeKey.value=params.get('edge')??'';
 void load();if(id&&!known.has(id))notice.value='Unknown claim ID. Select a claim from the inventory.';
}
function submit(){activeKey.value='';write();void load();}
function changeKind(){activeKey.value=visible.value[0]?.key??'';write();}
function selectRelationship(){write();}
function recenter(id:string){selected.value=id;filter.value='';kind.value='all';submit();}
function changed(){cancel();record.value=null;activeKey.value='';error.value='';notice.value='';}
onMounted(()=>{restore();ready.value=true;window.addEventListener('popstate',restore);});
onBeforeUnmount(()=>{cancel();window.removeEventListener('popstate',restore);});
</script>
<template>
 <div class="relationships-app" :data-ready="ready">
  <p class="research-note">A connection records a relationship in the inventory, not proof of fulfilment, literary dependence, causation or independent evidence. Shared passages mean identical recorded reference strings, not all overlapping verse ranges. Shared sources mean identical registry IDs, not independent publications. Original inventory attribution is excluded from shared research-source edges. Records match this page's deployment; reload to check for updates.</p>
  <form class="relationship-controls" @submit.prevent="submit">
   <label for="relationship-search">Find a claim</label><input id="relationship-search" type="search" v-model="filter" placeholder="Claim ID or title"/>
   <label for="relationship-claim">Selected claim</label><select id="relationship-claim" v-model="selected" @change="changed"><option value="">Select a claim</option><option v-for="c in options" :key="c.id" :value="c.id">{{c.id}} — {{c.title}}</option></select>
   <button class="button button--primary" :disabled="!selected||loading" type="submit">Explore relationships</button>
  </form>
  <p v-if="loading" role="status">Loading relationships…</p><p v-if="notice" role="status">{{notice}}</p>
  <div v-if="error" role="alert"><p>{{error}}</p><button class="button button--secondary" @click="load">Retry</button> · <a :href="claimUrl(selected)">Open claim</a></div>
  <p v-if="!record&&!loading&&!error" class="fineprint">Select a claim to explore its recorded connections.</p>
  <section v-if="record" data-relationship-results :data-root="record.id">
   <h2><a :href="claimUrl(record.id)">{{record.id}} · {{record.title}}</a></h2>
   <label for="relationship-kind">Relationship type</label><select id="relationship-kind" v-model="kind" @change="changeKind"><option v-for="c in categories" :key="c.key" :value="c.key">{{c.label}}</option></select>
   <p role="status" id="relationship-count" :data-count="visible.length" :data-claims="uniqueClaims">{{visible.length}} recorded relationship groups · {{uniqueClaims}} distinct other claims</p>
   <p v-if="!active">No recorded connections in this category. This does not establish that the claim is independent.</p>
   <template v-else>
    <label for="relationship-edge">Choose a relationship to visualize</label><select id="relationship-edge" v-model="activeKey" @change="selectRelationship"><option v-for="r in visible" :key="r.key" :value="r.key">{{r.title}} ({{r.claims.length}})</option></select>
    <figure class="relationship-figure" :data-edge="active.key">
     <figcaption>{{kindLabel(active)}} · focused view</figcaption>
     <div class="relationship-graph" aria-hidden="true">
      <div class="graph-node graph-root">{{record.id}}<span>{{record.title}}</span></div>
      <div class="graph-connector"></div>
      <div class="graph-node graph-evidence">{{active.title}}<span>{{active.labels.join(' · ')}}</span></div>
      <div class="graph-connector"></div>
      <ul class="graph-branches"><li v-for="c in graphLinks" :key="c.id" class="graph-node" :data-graph-claim="c.id">{{c.id}}<span>{{c.title}}</span></li></ul>
     </div>
     <p class="fineprint">Showing {{graphLinks.length}} of {{active.claims.length}} connected claims in the graph. The complete selected relationship is listed below.</p>
     <div class="relationship-selected" :data-selected-edge="active.key">
      <h3>{{active.title}}</h3><p><strong>Selected claim:</strong> {{active.labels.join(' · ')}}. <a :href="base+active.target">Open recorded reference</a></p>
      <ul class="relationship-links">
       <li v-for="c in active.claims" :key="c.id" :data-connected-claim="c.id"><a :href="claimUrl(c.id)">{{c.id}} · {{c.title}}</a><p class="fineprint">{{c.labels.join(' · ')}}</p><div class="relationship-actions"><button type="button" class="text-button" @click="recenter(c.id)">Explore {{c.id}}</button><a :href="compareUrl(c.id)">Compare claims</a></div></li>
      </ul>
     </div>
    </figure>
    <details class="relationship-directory"><summary>All {{visible.length}} relationship groups (text list)</summary>
     <ul><li v-for="r in visible" :key="r.key" :data-relationship-key="r.key"><strong>{{r.title}}</strong> · {{r.claims.length}} other claims <button type="button" class="text-button" @click="activeKey=r.key;selectRelationship()">Show relationship</button><ul><li v-for="c in r.claims" :key="c.id"><a :href="claimUrl(c.id)">{{c.id}} · {{c.title}}</a> <span class="fineprint">— {{c.labels.join(' · ')}}</span></li></ul></li></ul>
    </details>
   </template>
  </section>
 </div>
</template>
<style scoped>
.relationships-app{max-width:var(--width-prose);min-width:0}
.relationship-controls{background:var(--surface);border:var(--border-default);padding:var(--space-3);margin-block:var(--space-4)}
.relationships-app label{display:block;color:var(--muted);font-size:var(--font-size-meta);font-weight:600;margin-block:var(--space-2) var(--space-1)}
.relationships-app select,.relationships-app input{display:block;width:100%;min-width:0;max-width:100%;min-height:var(--control-min-height);background:var(--bg);color:var(--text);border:var(--border-default);border-radius:var(--radius-control);padding:var(--space-2);margin-bottom:var(--space-3)}
.relationship-controls button:disabled{opacity:.65;cursor:default}
.relationship-figure{background:var(--surface);border:var(--border-default);padding:var(--space-3);margin:var(--space-4) 0;overflow-wrap:anywhere;min-width:0}
.relationship-figure figcaption{font-weight:650;margin-bottom:var(--space-3)}
.relationship-graph{display:flex;flex-direction:column;align-items:flex-start}
.graph-node{min-width:0;max-width:100%;padding:var(--space-2);border:var(--border-default);background:var(--bg);font-weight:650;text-align:center;overflow-wrap:anywhere}
.graph-root,.graph-evidence{width:min(100%,25rem);border-top:2px solid var(--brass)}
.graph-node span{display:block;font-size:var(--font-size-meta);font-weight:400;color:var(--muted)}
.graph-connector{height:var(--space-4);border-left:2px solid var(--link);margin-left:var(--space-3)}
.graph-branches{width:calc(100% - var(--space-3));list-style:none;padding:0 0 0 var(--space-4);margin:0 0 0 var(--space-3);display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-2);border-left:2px solid var(--link)}
.graph-branches li{margin:0;position:relative}
.graph-branches li:before{content:'';position:absolute;top:50%;left:calc(-1 * var(--space-4));width:var(--space-4);border-top:2px solid var(--link)}
.relationship-selected{border-top:var(--border-default);padding-top:var(--space-3)}
.relationship-links{padding-left:0;list-style:none}
.relationship-links li{border-top:var(--border-default);padding-block:var(--space-2)}
.relationship-links p{margin-block:var(--space-1)}
.relationship-actions{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);font-size:var(--font-size-meta)}
.relationship-actions a,.relationship-actions button,.relationship-directory button{min-height:var(--control-min-height);display:inline-flex;align-items:center}
.relationship-directory summary{min-height:var(--control-min-height);cursor:pointer;color:var(--link);font-weight:650;padding-block:var(--space-2)}
.relationship-directory ul{overflow-wrap:anywhere;padding-left:var(--space-4)}

</style>
