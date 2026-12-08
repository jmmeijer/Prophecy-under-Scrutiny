export type SectionKey = "text_summary" | "literary_historical_context" | "original_language" | "interpretation" | "empirical_verification" | "logical_analysis" | "counterargument" | "conclusion";
export type SourceRegistry = Record<string,{title:string;url:string}>;
export interface FigureBase { id:string; section:SectionKey; title:string; caption:string; description:string; source_ids:string[] }
export interface DataPoint {label:string;value:number;x?:number;note?:string;source_ids?:string[]}
export interface ChartFigure extends FigureBase {type:'chart';chart_type:'line'|'bar';unit:string;points:DataPoint[]}
export interface ArgumentNode {id:string;type:'premise'|'assumption'|'conclusion'|'invalid_conclusion'|'alternative';text:string}
export interface ArgumentEdge {from:string;to:string;type:'supports'|'assumes'|'invalid'|'circular';label?:string}
export interface ArgumentFigure extends FigureBase {type:'argument';nodes:ArgumentNode[];edges:ArgumentEdge[]}
export interface TimelineFigure extends FigureBase {type:'timeline';events:{date:string;text:string;source_ids?:string[]}[]}
export interface ComparisonFigure extends FigureBase {type:'comparison';columns:string[];rows:string[][]}
export interface ConceptFigure extends FigureBase {type:'concept';concept:'observer_distribution';panels:{title:string;text:string}[]}
export interface SummaryFigure extends FigureBase {type:'summary';items:{label:string;text:string;status?:'observed'|'uncertain'|'not_demonstrated'|'neutral'}[]}
export type Figure=ChartFigure|ArgumentFigure|TimelineFigure|ComparisonFigure|ConceptFigure|SummaryFigure;
export type ContentBlock={type:'analysis_paragraph';index:number}|{type:'heading'|'paragraph';text:string}|{type:'quote';text:string;source_id:string}|{type:'visualization';ref:string};
export interface FigureFile {schema_version:'1.0.0';claim_id:string;figures:Figure[];sections?:Partial<Record<SectionKey,ContentBlock[]>>}
