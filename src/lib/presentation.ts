import manifest from '../../data/collections.json';
export const groupLabel = (group: string) => manifest.collections.find(c=>c.key===group)?.claim_label ?? group;
const labels: Record<string,string> = {
  not_reviewed: 'Awaiting review', draft: 'Draft analysis', reviewed: 'Reviewed',
  not_assessed: 'Not assessed', not_demonstrated: 'Not demonstrated', not_established: 'Not established',
  partial: 'Partial correspondence', interpretive_extension: 'Interpretive extension', explicitly_supported: 'Explicitly supported'
};
export const label = (value: string) => labels[value] ?? value.replaceAll('_',' ').replace(/^./, c=>c.toUpperCase());
