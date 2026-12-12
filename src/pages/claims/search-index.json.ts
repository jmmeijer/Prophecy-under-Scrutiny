import type { APIRoute } from 'astro';
import data from '../../lib/claim-data';
import { buildResearchIndex } from '../../lib/research-search-index';

export const prerender=true;
export const GET:APIRoute=()=>new Response(JSON.stringify(buildResearchIndex(data.claims)),{
  headers:{'Content-Type':'application/json; charset=utf-8'}
});
