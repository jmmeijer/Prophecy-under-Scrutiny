import type { APIRoute } from 'astro';
import data from '../../lib/claim-data';
import { buildClaimCatalog } from '../../lib/claim-catalog';
export const prerender=true;
export const GET:APIRoute=()=>new Response(JSON.stringify(buildClaimCatalog(data.claims)),{
  headers:{'Content-Type':'application/json; charset=utf-8'}
});
