<script setup lang="ts">
import {ref,shallowRef} from 'vue';
import type {SourceCatalogEntry,SourceBacklinks} from '../lib/source-presentation';
import {roleName,sourceCitation,staticSourcePath} from '../lib/source-presentation';
import {versionedJsonPath} from '../lib/versioned-json-path';
import {plainCitation,type CitationFormat} from '../lib/citations';
import {downloadCitations} from '../lib/citation-tools';
const props=defineProps<{entry:SourceCatalogEntry;base:string;site:string;versioned:boolean}>();
const s=props.entry;
const citation=sourceCitation(s,props.base,props.site);
const backlinks=shallowRef<SourceBacklinks['claims']|null>(s.claimCount===0?[]:null);
const loading=ref(false),error=ref(false),citationStatus=ref(''),format=ref<CitationFormat>('csl');
async function loadBacklinks(){
 if(backlinks.value||loading.value)return;
 loading.value=true;error.value=false;
 try{
   const path=versionedJsonPath('sources/data/backlinks/'+encodeURIComponent(s.id)+'.json',props.versioned?s.detailVersion:'');
   const response=await fetch(props.base+path);
   if(!response.ok)throw Error('Unavailable');
   const value=await response.json() as SourceBacklinks;
   if(value.id!==s.id||!Array.isArray(value.claims)||value.claims.length!==s.claimCount)throw Error('Unexpected source data');
   backlinks.value=value.claims;
 }catch{error.value=true;}finally{loading.value=false;}
}
function toggle(event:Event){if((event.currentTarget as HTMLDetailsElement).open)void loadBacklinks();}
async function copy(){
 try{await navigator.clipboard.writeText(plainCitation(citation));citationStatus.value='Reference copied.';}
 catch{citationStatus.value='Copy unavailable. Select and copy the reference above.';}
}
function download(){try{downloadCitations([citation],format.value,citation.id);citationStatus.value='Citation download requested.';}catch{citationStatus.value='Download unavailable. You can copy the reference above.';}}
</script>
<template>
 <li :id="'source-'+s.id" :data-source-id="s.id" :data-role="s.role??'unrecorded'" :data-cited="s.claimCount?'cited':'uncited'" :data-claim-count="s.claimCount">
  <div class="source-record">
   <h3><a :href="s.url">{{s.title}}</a></h3>
   <p class="source-meta"><code>{{s.id}}</code><span v-if="s.publisher">{{s.publisher}}</span><span v-if="s.role">{{roleName(s.role)}}</span><span v-if="s.translation">{{s.translation}}</span></p>
   <p v-if="s.access_note" class="source-access"><strong>Recorded access note:</strong> {{s.access_note}}</p>
   <p v-if="s.collection" class="fineprint">Original inventory source · <a :href="base+'claims/?group='+s.collection.key">Browse {{s.collection.name}}</a> (inventory attribution, not evidence of fulfilment).</p>
   <p v-if="s.synthesis" class="fineprint"><a :href="base+'research/messianic-interim-096/#source-'+s.id">Referenced in the frozen Messianic synthesis</a></p>
   <details class="source-backlinks" @toggle="toggle" :data-backlinks-state="loading?'loading':error?'error':backlinks?'ready':'idle'">
    <summary>{{s.claimCount}} {{s.claimCount===1?'claim record':'claim records'}} with explicit references</summary>
    <p v-if="loading" role="status">Loading claim references…</p>
    <div v-else-if="error" class="source-error" role="alert"><p>Claim references could not be loaded. Reload for the current deployment or try again.</p><button type="button" class="text-button" @click="loadBacklinks">Retry references</button> · <a :href="staticSourcePath(s,base)">Open static entry</a></div>
    <template v-else-if="backlinks"><ul v-if="backlinks.length"><li v-for="c in backlinks" :key="c.id" :data-backlink-claim="c.id"><a :href="base+'claims/'+c.id+'/'">{{c.id}} · {{c.title}}</a><ul><li v-for="l in c.locations" :key="l.fragment+'|'+l.label"><a :href="base+'claims/'+c.id+'/#'+l.fragment">{{l.label}}</a></li></ul></li></ul><p v-else class="fineprint">No explicit source-ID references from claim research are recorded. The source may have another role in the project.</p></template>
   </details>
   <details class="citation-tools" :data-citation="JSON.stringify(citation)">
    <summary>Cite source</summary><div class="citation-body"><p class="citation-reference" data-citation-reference>{{plainCitation(citation)}}</p><p class="fineprint">Descriptive reference using recorded metadata only. Unrecorded authors and publication dates are omitted; verify bibliographic details before formal publication.</p>
    <div data-citation-controls><div class="citation-actions"><button type="button" class="button button--secondary" data-citation-action="copy" @click="copy">Copy reference</button><label class="citation-format-label">Export format <select data-citation-format v-model="format"><option value="csl">CSL JSON</option><option value="ris">RIS</option><option value="text">Plain text</option></select></label><button type="button" class="button button--secondary" data-citation-action="download" @click="download">Download citation</button></div><p class="citation-status" role="status" data-citation-status>{{citationStatus}}</p></div></div>
   </details>
   <a class="source-permalink" :href="'#source-'+s.id">Permanent source reference <span aria-hidden="true">¶</span></a>
  </div>
 </li>
</template>
