import {citedBook,normalizeSearch} from './scripture-search.ts';
// Structural matching of explicitly recorded references, not a Bible canon or
// validation of chapter lengths, verse numbering, textual variants or fulfilment.
export type Span={book:string;start:number;end:number};
export function passageBook(value:string):string|null{
  const s=normalizeSearch(value);
  if(/^sirach(?:\s+\d|$)/.test(s))return 'sirach';
  if(/^wisdom(?: of solomon)?(?:\s+\d|$)/.test(s))return 'wisdom of solomon';
  return citedBook(s)||citedBook(s+' 1');
}
const singleChapter=new Set(['obadiah','philemon','2 john','3 john','jude']);
const point=(chapter:number,verse:number)=>chapter*10000+verse;
export function parsePassages(value:string):Span[]|null{
  const all:Span[]=[];
  // A semicolon starts a new explicitly named reference. Fail closed if any
  // segment is ambiguous; the complete original remains text-searchable.
  for(const segment of normalizeSearch(value).split(';')){
    const match=segment.trim().match(/^((?:[123]\s*)?[a-z][a-z .]*?)\s*(\d.*)$/);
    if(!match)return null;
    const book=passageBook(match[1].trim());
    if(!book)return null;
    let chapter:number|undefined,verseMode=false;
    for(const part of match[2].split(',')){
      const m=part.trim().match(/^(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/);
      if(!m)return null;
      const x=Number(m[1]),y=m[2]===undefined?undefined:Number(m[2]),z=m[3]===undefined?undefined:Number(m[3]),k=m[4]===undefined?undefined:Number(m[4]);
      if([x,y,z,k].some(n=>n!==undefined&&(!Number.isSafeInteger(n)||n<1||n>=10000)))return null;
      let start:number,end:number;
      if(y!==undefined){
        chapter=x;verseMode=true;start=point(x,y);
        end=z===undefined?start:k===undefined?point(x,z):point(z,k);
        if(k!==undefined)chapter=z;
      }else if(singleChapter.has(book)||verseMode){
        if(k!==undefined||(!singleChapter.has(book)&&chapter===undefined))return null;
        const c=chapter??1;start=point(c,x);end=point(c,z??x);
      }else{
        if(k!==undefined)return null;
        chapter=z??x;start=point(x,0);end=point(chapter,9999);
      }
      if(end<start)return null;
      all.push({book,start,end});
    }
  }
  return all.length?all:null;
}
export function overlaps(a:Span[],b:Span[]):boolean{
  return a.some(x=>b.some(y=>x.book===y.book&&x.start<=y.end&&y.start<=x.end));
}
export function matchesPassage(reference:string,query:string):boolean{
  const q=normalizeSearch(query);
  if(!q)return true;
  const parsed=parsePassages(q),citation=parsePassages(reference);
  if(parsed&&citation)return overlaps(parsed,citation);
  // Text fallback for incomplete or unrecognized references; not a claim of
  // verse-range overlap. No inference from broader contextual references.
  return normalizeSearch(reference).includes(q);
}
