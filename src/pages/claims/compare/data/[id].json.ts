import type {APIRoute} from 'astro';
import data from '../../../../lib/claim-data';
import {comparisonRecord} from '../../../../lib/claim-comparison';
export const prerender=true;
export function getStaticPaths(){
  return data.claims.map(c=>({params:{id:c.id},props:{record:comparisonRecord(c)}}));
}
export const GET:APIRoute=({props})=>new Response(JSON.stringify(props.record),{headers:{'Content-Type':'application/json; charset=utf-8'}});
