import type {APIRoute} from 'astro';
import {sourceDirectory} from '../../../lib/source-directory';
import {sourceCatalog} from '../../../lib/source-catalog';
export const prerender=true;
export const GET:APIRoute=()=>new Response(JSON.stringify(sourceCatalog(sourceDirectory())),{headers:{'Content-Type':'application/json; charset=utf-8'}});
