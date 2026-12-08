<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue';
import type {ChartFigure} from '../../types/visualization';
import {init,chartOptions,chartHeight} from '../../lib/chart-options';
const props=defineProps<{figure:ChartFigure}>();
const host=ref<HTMLElement|null>(null),ready=ref(false);
let chart:ReturnType<typeof init>|undefined,observer:ResizeObserver|undefined,themeObserver:MutationObserver|undefined,media:MediaQueryList|undefined;
const dark=()=>document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&!!media?.matches);
function refresh(){
  if(!host.value||!host.value.clientWidth)return;
  try{
    if(!chart)chart=init(host.value,undefined,{renderer:'svg'});
    chart.resize({width:host.value.clientWidth,height:chartHeight(props.figure)});
    chart.setOption(chartOptions(props.figure,dark(),true,host.value.clientWidth),true);
    ready.value=true;
  }catch(error){ready.value=false;chart?.dispose();chart=undefined;console.warn('Interactive research chart unavailable',error);}
}
onMounted(()=>{
  media=matchMedia('(prefers-color-scheme: dark)');media.addEventListener('change',refresh);
  themeObserver=new MutationObserver(refresh);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  if(host.value){observer=new ResizeObserver(refresh);observer.observe(host.value);}
  refresh();
});
onBeforeUnmount(()=>{observer?.disconnect();themeObserver?.disconnect();media?.removeEventListener('change',refresh);chart?.dispose();});
</script>
<template>
  <div ref="host" class="chart-live" :data-ready="ready" :style="{height:chartHeight(figure)+'px'}" :aria-hidden="!ready" role="img" :aria-label="figure.description"></div>
</template>
