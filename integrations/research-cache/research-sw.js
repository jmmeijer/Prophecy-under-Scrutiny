// SCOPE and ASSETS are generated from the completed Astro build.
// No install-time precache, navigation fallback, skipWaiting or forced reload.
const CACHE='pus-immutable-v1:'+SCOPE;
const MAX_ENTRIES=32,MAX_BYTES=2*1024*1024;
let writes=Promise.resolve();
function eligibility(request){
 if(request.method!=='GET'||request.mode==='navigate'||request.headers.has('range')||request.headers.has('authorization')||request.cache==='no-store')return null;
 const u=new URL(request.url);
 if(u.origin!==self.location.origin||!u.pathname.startsWith(SCOPE)||u.search)return null;
 const asset=ASSETS[u.pathname];
 if(asset)return {sha256:asset.sha256,kind:'asset',size:asset.size};
 const path=u.pathname.slice(SCOPE.length);
 const m=path.match(/^claims\/(?:search-index|(?:compare|relationships)\/data\/[A-Z]{2}-\d+)\.([a-f0-9]{64})\.json$/);
 return m?{sha256:m[1],kind:'data'}:null;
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
     for(const request of await cache.keys())if(!eligibility(request))await cache.delete(request);
     await trim(cache,MAX_ENTRIES);
   }catch{}
 })());
});
async function respond(request,expected){
 let cache;
 try{cache=await caches.open(CACHE);const hit=await cache.match(request);if(hit)return hit;}catch{}
 const response=await fetch(request);
 if(response.status!==200||response.redirected||response.type!=='basic'||response.url!==request.url)return response;
 // Cache only small, public, complete responses. No stale HTML or mutable JSON.
 if(/\b(?:no-store|private)\b/i.test(response.headers.get('cache-control')??''))return response;
 if(expected.kind==='data'&&!/^application\/json\b/i.test(response.headers.get('content-type')??''))return response;
 if(Number(response.headers.get('content-length'))>MAX_BYTES)return response;
 try{
   const bytes=await response.clone().arrayBuffer();
   if(bytes.byteLength>MAX_BYTES)return response;
   const actual=hex(await crypto.subtle.digest('SHA-256',bytes));
   if(actual!==expected.sha256||(expected.size!==undefined&&bytes.byteLength!==expected.size)){
     // Do not hand a mismatched versioned research record to a Vue island.
     if(expected.kind==='data')return new Response('Research data version mismatch. Reload the page.',{status:502,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}});
     return response;
   }
   if(cache)try{await store(cache,request,response.clone());}catch{}
 }catch{} // unavailable storage or verification: normal network response
 return response;
}
self.addEventListener('fetch',event=>{
 const expected=eligibility(event.request);
 if(expected)event.respondWith(respond(event.request,expected));
});
