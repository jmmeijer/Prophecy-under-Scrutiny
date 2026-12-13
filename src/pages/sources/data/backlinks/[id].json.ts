import type {APIRoute} from 'astro';
import {sourceDirectory} from '../../../../lib/source-directory';
import {sourceBacklinks} from '../../../../lib/source-catalog';
export const prerender=true;
export function getStaticPaths(){return sourceDirectory().map(s=>({params:{id:s.id},props:{record:sourceBacklinks(s)}}));}
export const GET:APIRoute=({props})=>new Response(JSON.stringify(props.record),{headers:{'Content-Type':'application/json; charset=utf-8'}});
