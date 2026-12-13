import type {APIRoute} from 'astro';
import {buildNeighborhoods} from '../../../../lib/evidence-relationships';
export const prerender=true;
export function getStaticPaths(){return buildNeighborhoods().map(record=>({params:{id:record.id},props:{record}}));}
export const GET:APIRoute=({props})=>new Response(JSON.stringify(props.record),{headers:{'Content-Type':'application/json; charset=utf-8'}});
