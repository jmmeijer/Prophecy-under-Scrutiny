import type {Claim} from './claim-data';
export type Reference={reference:string;url:string};
export type ComparisonRecord={
  id:string;title:string;group:string;status:string;date:string|null;
  original:string|null;poster:string|null;
  prediction:Reference[];fulfilment:Reference[];context:Reference[];citationNote:string|null;
  findings:string[];conclusion:string|null;counterargument:string|null;
  assessment:{textual:string;fulfilment:string;evidence:string};
  review:{version:string;criteria:Record<string,{status:string;reason:string;source_ids:string[]}>}|null;
  issues:string[];sources:string[];
};
export function comparisonRecord(c:Claim):ComparisonRecord{
  return {
    id:c.id,title:c.title,group:c.source_group,status:c.research_status,date:c.reviewed_on??null,
    original:c.source_claim_summary??null,poster:c.poster_claim_summary??null,
    prediction:c.scripture_as_cited,fulfilment:c.fulfilment_scripture_as_cited??[],context:c.analysis?.biblical_context??[],
    citationNote:'citation_note' in c?c.citation_note??null:null,
    findings:c.analysis?.key_findings??[],conclusion:c.analysis?.conclusion??null,counterargument:c.analysis?.counterargument??null,
    assessment:{textual:c.assessment.textual_support,fulfilment:c.assessment.fulfilment,evidence:c.assessment.evidential_value},
    review:c.assessment.standard_review??null,issues:c.assessment.issues,sources:c.analysis?.source_ids??[]
  };
}
