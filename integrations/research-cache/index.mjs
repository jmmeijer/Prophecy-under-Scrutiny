import {createHash} from 'node:crypto';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const maxBytes=2*1024*1024;
const searchIndexMaxBytes=4*1024*1024;
async function walk(dir){
 const files=[];
 for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=join(dir,entry.name);
   if(entry.isDirectory())files.push(...await walk(path));
   else if(entry.isFile())files.push(path);
 }
 return files.sort();
}
export default function researchCache(){
 let scope,assetDir;
 return {
   name:'pus-research-cache',
   hooks:{
     'astro:config:setup':({config,command,injectScript})=>{
       if(command!=='build')return;
       scope=config.base.replace(/\/$/,'')+'/';
       assetDir=config.build.assets;
       // No additional Vue island, eager network prefetch or development worker.
       // Defer installation until the current document has finished loading.
       injectScript('page','if("serviceWorker" in navigator && window.isSecureContext){const scope='+JSON.stringify(scope)+';const register=async()=>{try{const current=await navigator.serviceWorker.getRegistration(scope);if(current?.scope===new URL(scope,location.origin).href)return;await navigator.serviceWorker.register('+JSON.stringify(scope+'research-sw.js')+',{scope,updateViaCache:"none"});}catch{}};if(document.readyState==="complete")register();else window.addEventListener("load",register,{once:true});}');
     },
     'astro:build:done':async({dir,logger})=>{
       const out=fileURLToPath(dir),assets={};
       for(const file of await walk(join(out,assetDir))){
         const path=relative(out,file).split(sep).join('/');
         // Only fingerprinted Vite/Astro outputs, never mutable public assets.
         if(!/[.-][A-Za-z0-9_-]{8,}\.(?:m?js|css|avif|webp|png|jpe?g|svg|woff2?)$/.test(path))continue;
         const bytes=await readFile(file);
         if(bytes.length<=maxBytes)assets[scope+path]={sha256:digest(bytes),size:bytes.length};
       }
       if(!Object.keys(assets).length)throw Error('No eligible fingerprinted build assets');
       const jsonFiles=[join(out,'claims/search-index.json'),join(out,'claims/inventory.json'),join(out,'sources/data/index.json')];
       for(const file of await walk(join(out,'sources','data','backlinks'))){
         if(/[\\/][A-Za-z0-9_-]+\.json$/.test(file))jsonFiles.push(file);
       }
       for(const kind of ['compare','relationships']){
         for(const file of await walk(join(out,'claims',kind,'data'))){
           if(/[\\/][A-Z]{2}-\d+\.json$/.test(file))jsonFiles.push(file);
         }
       }
       let aliasBytes=0;
       for(const file of jsonFiles){
         const bytes=await readFile(file),version=digest(bytes);
         const limit=file===join(out,'claims/search-index.json')?searchIndexMaxBytes:maxBytes;
         if(bytes.length>limit)throw Error('Research cache budget exceeded for '+relative(out,file)+': '+bytes.length+' bytes (limit '+limit+')');
         await writeFile(file.slice(0,-5)+'.'+version+'.json',bytes);
         aliasBytes+=bytes.length;
       }
       const worker=await readFile(new URL('./research-sw.js',import.meta.url),'utf8');
       await writeFile(join(out,'research-sw.js'),'const SCOPE='+JSON.stringify(scope)+';\nconst ASSETS='+JSON.stringify(assets)+';\nconst MAX_BYTES='+maxBytes+';\nconst SEARCH_INDEX_MAX_BYTES='+searchIndexMaxBytes+';\n'+worker);
       await writeFile(join(out,'research-cache-manifest.json'),JSON.stringify({schemaVersion:1,scope,assets,versionedJsonCount:jsonFiles.length,versionedJsonBytes:aliasBytes}));
       logger.info('Research cache: '+Object.keys(assets).length+' fingerprinted assets, '+jsonFiles.length+' versioned JSON aliases ('+aliasBytes+' bytes). On-demand only.');
     }
   }
 };
}
