import { use, init } from 'echarts/core';
import { LineChart, BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import type { ChartFigure } from '../types/visualization';
use([LineChart,BarChart,GridComponent,TooltipComponent,SVGRenderer]);
export { init };
export function chartOptions(f:ChartFigure,dark:boolean,interactive:boolean,width=640):EChartsCoreOption{
  const text=dark?'#e7e5df':'#24394a',muted=dark?'#c2ccd1':'#52606b',line=dark?'#455868':'#d5d0c5',accent=dark?'#d4bd8e':'#2d5b7b';
  const base={animation:false,backgroundColor:'transparent',textStyle:{fontFamily:'system-ui, sans-serif',color:text},tooltip:{show:interactive,trigger:'axis',renderMode:'richText',confine:true},grid:{left: f.chart_type==='bar'?(width<440?112:158):56,right:22,top:32,bottom:f.chart_type==='bar'?58:40,containLabel:false}};
  const valueAxis={type:'value',min:0,axisLabel:{color:muted,fontSize:11},splitLine:{lineStyle:{color:line}},name:f.unit,nameTextStyle:{color:muted,fontSize:11},nameLocation:'end',nameGap:8};
  if(f.chart_type==='line')return {...base,
    xAxis:{type:'value',min:'dataMin',max:'dataMax',minInterval:1,axisLabel:{color:muted,fontSize:10,formatter:(n:number)=>String(n),hideOverlap:true},axisLine:{lineStyle:{color:line}},splitLine:{show:false}},
    yAxis:valueAxis,
    series:[{type:'line',data:f.points.map(p=>[p.x,p.value]),symbol:'circle',symbolSize:7,lineStyle:{width:2.5,color:accent},itemStyle:{color:accent}}]};
  return {...base,xAxis:{...valueAxis,nameLocation:'middle',nameGap:30},yAxis:{type:'category',inverse:true,data:f.points.map(p=>p.label),axisLabel:{color:text,fontSize:11,width:width<440?100:145,overflow:'break',interval:0},axisLine:{lineStyle:{color:line}},axisTick:{show:false}},
    series:[{type:'bar',data:f.points.map(p=>p.value),barMaxWidth:28,itemStyle:{color:accent,borderRadius:[0,2,2,0]}}]};
}
export const chartHeight=(f:ChartFigure)=>f.chart_type==='bar'?Math.max(230,f.points.length*58+80):300;
