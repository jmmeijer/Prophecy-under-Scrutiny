import type {ArgumentFigure} from '../types/visualization';
let sequence=0;
let queue:Promise<unknown>=Promise.resolve();
// Only generated syntax is accepted: node IDs and classes are controlled, labels are plain text.
const plain=(s:string)=>s.replace(/[\r\n]/g,' ').replace(/"/g,'”').replace(/[<>{}\[\]|#;&`\\]/g,c=>({'<':'‹','>':'›','{':'(', '}':')','[':'(',']':')','|':'／','#':'＃',';':',','&':'＆','`':'’','\\':'／'}[c]??' '));
export function graphSource(f:ArgumentFigure,dark:boolean){
  const ids=new Map(f.nodes.map((n,i)=>[n.id,'n'+i]));
  const lines=['flowchart TD'];
  const colors=dark?{normal:'#24394a',text:'#f5f3ec',border:'#82919a',invalid:'#512f34',error:'#efb7b7',alt:'#284650',gold:'#d4bd8e'}:{normal:'#f5f3ec',text:'#172b3b',border:'#82919a',invalid:'#f7e5e3',error:'#9b3838',alt:'#e0ebed',gold:'#846a3d'};
  lines.push('classDef premise fill:'+colors.normal+',stroke:'+colors.border+',color:'+colors.text);
  lines.push('classDef assumption fill:'+colors.normal+',stroke:'+colors.gold+',stroke-dasharray: 4 3,color:'+colors.text);
  lines.push('classDef conclusion fill:'+colors.normal+',stroke:'+colors.gold+',color:'+colors.text);
  lines.push('classDef invalid_conclusion fill:'+colors.invalid+',stroke:'+colors.error+',color:'+colors.text);
  lines.push('classDef alternative fill:'+colors.alt+',stroke:'+colors.border+',color:'+colors.text);
  for(const n of f.nodes){lines.push(ids.get(n.id)+'["'+plain(n.text)+'"]');lines.push('class '+ids.get(n.id)+' '+n.type);}
  for(const e of f.edges){const arrow=e.type==='invalid'||e.type==='assumes'?'-.->':'-->';const label=e.label??(e.type==='invalid'?'Does not follow':e.type==='circular'?'Presupposes':e.type==='assumes'?'Assumes':'Supports');lines.push(ids.get(e.from)+' '+arrow+'|'+plain(label)+'| '+ids.get(e.to));}
  return lines.join('\n');
}
export function renderArgument(f:ArgumentFigure,dark:boolean):Promise<string>{
  const task=queue.catch(()=>{}).then(async()=>{
    const {default:mermaid}=await import('mermaid');
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',htmlLabels:false,theme:'base',themeVariables:{fontFamily:'system-ui, sans-serif',fontSize:'14px',lineColor:dark?'#d4bd8e':'#846a3d',primaryTextColor:dark?'#f5f3ec':'#172b3b',edgeLabelBackground:dark?'#162736':'#fffdf8',background:dark?'#162736':'#fffdf8'},flowchart:{htmlLabels:false,useMaxWidth:true,wrappingWidth:190}});
    const {svg}=await mermaid.render('research-graph-'+(++sequence),graphSource(f,dark));
    return svg;
  });
  queue=task;return task;
}
