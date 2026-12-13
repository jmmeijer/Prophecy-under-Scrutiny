// Shared build-time projection; no full research prose is included.
import type { Claim } from './claim-data';
export type ClaimSummary={assessment:Record<'textual'|'fulfilment'|'evidence',string>;id:string;title:string;source_group:string;research_status:string;scripture_as_cited:{reference:string}[];fulfilment_scripture_as_cited:{reference:string}[];issues:string[]};
export type ClaimCatalog={version:1;records:ClaimSummary[]};
export const CLAIM_PREVIEW_SIZE=25;
export function buildClaimCatalog(claims:Claim[]):ClaimCatalog {
  return {version:1,records:claims.map(({id,title,source_group,research_status,scripture_as_cited,fulfilment_scripture_as_cited,assessment})=>({id,title,source_group,research_status,issues:assessment.issues,assessment:{textual:assessment.textual_support,fulfilment:assessment.fulfilment,evidence:assessment.evidential_value},scripture_as_cited:scripture_as_cited.map(({reference})=>({reference})),fulfilment_scripture_as_cited:(fulfilment_scripture_as_cited??[]).map(({reference})=>({reference}))}))};
}
