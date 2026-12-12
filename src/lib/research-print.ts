// Expand substantive research disclosures for printing, then restore their exact
// prior state. Leave navigation and optional claim-membership drilldowns alone.
export function initResearchPrint(){
  const controls=document.querySelectorAll<HTMLButtonElement>('[data-print-research]');
  for(const button of controls){button.hidden=false;button.addEventListener('click',()=>window.print());}
  const selector=['#criterion-review','.research-article details[data-issue]','.figure-data','#all-issues','#criterion-table','.print-expand','.citation-tools'].join(',');
  let saved:Map<HTMLDetailsElement,boolean>|null=null;
  function prepare(){
    if(saved)return;
    saved=new Map();
    for(const detail of document.querySelectorAll<HTMLDetailsElement>(selector)){
      saved.set(detail,detail.open);detail.open=true;
    }
  }
  function restore(){
    if(!saved)return;
    for(const [detail,wasOpen] of saved)detail.open=wasOpen;
    saved=null;
  }
  window.addEventListener('beforeprint',prepare);
  window.addEventListener('afterprint',restore);
}
