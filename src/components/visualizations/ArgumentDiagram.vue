<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue';
import {renderArgument} from '../../lib/mermaid-argument';
import type {ArgumentFigure} from '../../types/visualization';
const props=defineProps<{figure:ArgumentFigure}>();
const svg=ref(''),ready=ref(false);
let observer:MutationObserver|undefined,media:MediaQueryList|undefined,revision=0;
async function draw(){
  const mine=++revision;const dark=document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&!!media?.matches);
  try{const result=await renderArgument(props.figure,dark);if(mine===revision){svg.value=result;ready.value=true;}}
  catch(error){if(mine===revision){ready.value=false;console.warn('Research argument diagram unavailable',error);}}
}
onMounted(()=>{media=matchMedia('(prefers-color-scheme: dark)');media.addEventListener('change',draw);observer=new MutationObserver(draw);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});void draw();});
onBeforeUnmount(()=>{revision++;observer?.disconnect();media?.removeEventListener('change',draw);});
</script>
<template><div class="argument-live" :data-ready="ready" :aria-hidden="!ready" role="img" :aria-label="figure.description" v-html="svg"></div></template>
