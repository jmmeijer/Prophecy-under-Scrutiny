<script setup lang="ts">
import { computed, ref } from 'vue';
type Claim = {id:string;title:string;source_group:string;research_status:string;scripture_as_cited:{reference:string}[]};
const props = defineProps<{claims:Claim[];base:string}>();
const query=ref('');
const group=ref('all');
const status=ref('all');
const filtered=computed(()=>props.claims.filter(c=>(group.value==='all'||c.source_group===group.value)&&(status.value==='all'||c.research_status===status.value)&&[c.id,c.title,...c.scripture_as_cited.map(s=>s.reference)].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())));
</script>
<template>
  <div class="explorer">
    <label for="claim-search">Search claims or scripture</label>
    <input id="claim-search" v-model="query" type="search" placeholder="Daniel 12:4" />
    <label for="claim-group">Source group</label>
    <select id="claim-group" v-model="group">
      <option value="all">All claims</option>
      <option value="last_days">Last days</option>
      <option value="future">Future prophecy</option>
    </select>
    <label for="claim-status">Research status</label>
    <select id="claim-status" v-model="status">
      <option value="all">All statuses</option>
      <option value="not_reviewed">Awaiting review</option>
      <option value="draft">Draft analysis</option>
      <option value="reviewed">Reviewed</option>
    </select>
    <p aria-live="polite">{{ filtered.length }} of {{ claims.length }} entries</p>
    <ul class="claim-list">
      <li v-for="claim in filtered" :key="claim.id">
        <a :href="base + 'claims/' + claim.id + '/'">{{ claim.id }} — {{ claim.title }}</a>
        <p>{{ claim.scripture_as_cited.map(s=>s.reference).join('; ') }} · {{ claim.research_status.replaceAll('_',' ') }}</p>
      </li>
    </ul>
    <p v-if="!filtered.length">No matching claims.</p>
  </div>
</template>
