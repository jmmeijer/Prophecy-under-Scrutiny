import registry from '../../data/methodological-issues.json';
export type IssueCategory = {label:string;icon:string;light:string;dark:string;description:string};
export type MethodologicalIssue = {label:string;category:string;icon:string;description:string};
export const categories:Record<string,IssueCategory> = registry.categories;
export const issues:Record<string,MethodologicalIssue> = registry.issues;
export function getIssue(id:string):MethodologicalIssue {
  const issue=issues[id];
  if(!issue) throw new Error('Unregistered methodological issue: '+id);
  return issue;
}
export function categoryStyle(id:string):string {
  const c=categories[id];
  return '--issue-light:'+c.light+';--issue-dark:'+c.dark;
}
export function issueCounts(claims:{assessment:{issues:string[]}}[]):Record<string,number>{
  const counts:Record<string,number>={};
  for(const claim of claims)for(const id of new Set(claim.assessment.issues))counts[id]=(counts[id]??0)+1;
  return counts;
}
