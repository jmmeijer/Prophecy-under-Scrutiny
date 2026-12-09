export const groupLabel = (group: string) => group === 'last_days' ? 'Last-days claim' : group === 'future' ? 'Future prediction' : group;
const labels: Record<string,string> = {
  not_reviewed: 'Awaiting review', draft: 'Draft analysis', reviewed: 'Reviewed',
  not_assessed: 'Not assessed', not_demonstrated: 'Not demonstrated', not_established: 'Not established',
  partial: 'Partial correspondence', interpretive_extension: 'Interpretive extension', explicitly_supported: 'Explicitly supported'
};
export const label = (value: string) => labels[value] ?? value.replaceAll('_',' ').replace(/^./, c=>c.toUpperCase());
