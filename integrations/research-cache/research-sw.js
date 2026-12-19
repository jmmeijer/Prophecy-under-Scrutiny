// SCOPE, ASSETS and byte limits are generated from the completed Astro build.
// No install-time precache, navigation fallback, skipWaiting or forced reload.
const CACHE='pus-immutable-v1:'+SCOPE;
const MAX_ENTRIES=32;
let writes=Promise.resolve();
function eligibility(request){
 if(request.method!=='GET'||request.mode==='navigate'||request.headers.has('range')||request.headers.has('authorization')||request.cache==='no-store')return null;
 const u=new URL(request.url);
 if(u.origin!==self.location.origin||!u.pathname.startsWith(SCOPE)||u.search)return null;
 const asset=ASSETS[u.pathname];
 if(asset)return {sha256:asset.sha256,kind:'asset',size:asset.size};
 const path=u.pathname.slice(SCOPE.length);
 const m=path.match(/^(?:claims\/(?:search-index|inventory|(?:compare|relationships)\/data\/[A-Z]{2}-\d+)|sources\/data\/(?:index|backlinks\/[A-Za-z0-9_-]+))\.([a-f0-9]{64})\.json$/);
 return m?{sha256:m[1],kind:'data',limit:path.startsWith('claims/search-index.')?SEARCH_INDEX_MAX_BYTES:MAX_BYTES}:null;
}
// Internal cache keys also include the exact asset digest, so an accidental
// reuse of an asset filename in a later build cannot return old asset bytes.
function storageKey(request,expected){
 if(expected.kind==='data')return request;
 const u=new URL(request.url);u.searchParams.set('__pus_asset_sha256',expected.sha256);
 return new Request(u.href);
}
function retained(request){
 const u=new URL(request.url),hash=u.searchParams.get('__pus_asset_sha256');
 if(hash){
   if([...u.searchParams.keys()].length!==1)return false;
   u.search='';
   const expected=eligibility(new Request(u.href));
   return expected?.kind==='asset'&&expected.sha256===hash;
 }
 return eligibility(request)?.kind==='data';
}
const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
async function trim(cache,limit){
 const keys=await cache.keys();
 for(const key of keys.slice(0,Math.max(0,keys.length-limit)))await cache.delete(key);
}
function store(cache,request,response){
 // Serialize mutations so concurrent resources cannot overrun the entry bound.
 const job=writes.catch(()=>{}).then(async()=>{
   await cache.delete(request);
   await trim(cache,MAX_ENTRIES-1);
   await cache.put(request,response);
 });
 writes=job;
 return job;
}
self.addEventListener('activate',event=>{
 // Never delete another app's caches. Retain verified content-addressed data
 // and unchanged fingerprinted assets through normal worker upgrades.
 event.waitUntil((async()=>{
   try{
     const cache=await caches.open(CACHE);
     for(const request of await cache.keys())if(!retained(request))await cache.delete(request);
     await trim(cache,MAX_ENTRIES);
   }catch{}
 })());
});
async function respond(request,expected){
 let cache;
 const key=storageKey(request,expected);
 try{cache=await caches.open(CACHE);const hit=await cache.match(key);if(hit)return hit;}catch{}
 const response=await fetch(request);
 if(response.status!==200||response.redirected||response.type!=='basic'||response.url!==request.url)return response;
 // Cache only small, public, complete responses. No stale HTML or mutable JSON.
 if(/\b(?:no-store|private)\b/i.test(response.headers.get('cache-control')??''))return response;
 if(expected.kind==='data'&&!/^application\/json\b/i.test(response.headers.get('content-type')??''))return response;
 const limit=expected.limit??MAX_BYTES;
 if(Number(response.headers.get('content-length'))>limit)return response;
 try{
   const bytes=await response.clone().arrayBuffer();
   if(bytes.byteLength>limit)return response;
   const actual=hex(await crypto.subtle.digest('SHA-256',bytes));
   if(actual!==expected.sha256||(expected.size!==undefined&&bytes.byteLength!==expected.size)){
     // Do not hand a mismatched versioned research record to a Vue island.
     if(expected.kind==='data')return new Response('Research data version mismatch. Reload the page.',{status:502,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}});
     return response;
   }
   if(cache)try{await store(cache,key,response.clone());}catch{}
 }catch{} // unavailable storage or verification: normal network response
 return response;
}
self.addEventListener('fetch',event=>{
 const expected=eligibility(event.request);
 if(expected)event.respondWith(respond(event.request,expected));
});
