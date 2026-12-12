// Conservative scripture-reference normalization. Displayed citations stay unchanged.
export function normalizeSearch(value:string):string {
  return value.normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015\u2212]/g,'-').replace(/\s*([:-])\s*/g,'$1').replace(/\s+/g,' ').trim();
}
// Explicit aliases only; do not guess an ambiguous abbreviation or infer verses
// contained within a cited range. Recognized queries match a cited reference prefix
// at a number boundary (e.g. Ps 22:1 must not match Psalm 22:16).
const books:Record<string,string[]> = {
  genesis:['gen','ge'], exodus:['exod','ex'], leviticus:['lev'], numbers:['num'], deuteronomy:['deut','dt'],
  joshua:['josh'], judges:['judg'], ruth:['ru'], '1 samuel':['1 sam','1 sm'], '2 samuel':['2 sam','2 sm'],
  '1 kings':['1 kgs','1 ki'], '2 kings':['2 kgs','2 ki'], '1 chronicles':['1 chr','1 chron'], '2 chronicles':['2 chr','2 chron'],
  ezra:['ezr'], nehemiah:['neh'], esther:['esth'], job:[], psalm:['psalms','ps','psa'], proverbs:['prov','pr'],
  ecclesiastes:['eccl','ecc'], 'song of songs':['song of solomon','song','sos'], isaiah:['isa'], jeremiah:['jer'],
  lamentations:['lam'], ezekiel:['ezek'], daniel:['dan'], hosea:['hos'], joel:[], amos:[], obadiah:['obad'],
  jonah:['jon'], micah:['mic'], nahum:['nah'], habakkuk:['hab'], zephaniah:['zeph'], haggai:['hag'],
  zechariah:['zech'], malachi:['mal'], matthew:['matt','mt'], mark:['mk'], luke:['lk'], john:['jn'],
  acts:[], romans:['rom'], '1 corinthians':['1 cor'], '2 corinthians':['2 cor'], galatians:['gal'],
  ephesians:['eph'], philippians:['phil'], colossians:['col'], '1 thessalonians':['1 thess'], '2 thessalonians':['2 thess'],
  '1 timothy':['1 tim'], '2 timothy':['2 tim'], titus:['tit'], philemon:['phlm'], hebrews:['heb'], james:['jas'],
  '1 peter':['1 pet','1 pt'], '2 peter':['2 pet','2 pt'], '1 john':['1 jn'], '2 john':['2 jn'], '3 john':['3 jn'],
  jude:[], revelation:['rev']
};
const bookKey=(s:string)=>s.replace(/[.\s]/g,'');
const aliases=new Map(Object.entries(books).flatMap(([name,variants])=>[name,...variants].map(alias=>[bookKey(alias),name] as const)));
function normalizeReference(value:string):string|null {
  const match=normalizeSearch(value).match(/^((?:[123]\s*)?[a-z][a-z .]*?)\s*(\d.*)$/);
  if(!match)return null;
  const book=aliases.get(bookKey(match[1]));
  return book?book+' '+match[2]:null;
}
// Match only explicitly identified cited books, never infer contextual passages.
export function citedBook(value:string):string|null {
  const normalized=normalizeReference(value);
  return normalized?.match(/^(.*?) \d/ )?.[1]??null;
}
export function bookLabel(book:string):string {
  if(book==='psalm')return 'Psalms';
  return book.replace(/\b[a-z]/g,c=>c.toUpperCase());
}
export function referenceQuery(value:string):string|null {
  const normalized=normalizeReference(value);
  return normalized&&/ \d+(?::\d+[a-z]?)?(?:-\d+(?::\d+[a-z]?)?)?$/.test(normalized)?normalized:null;
}
export function matchesReference(citation:string,query:string):boolean {
  const normalized=normalizeReference(citation);
  if(!normalized||!normalized.startsWith(query))return false;
  return !/\d/.test(normalized.charAt(query.length));
}
